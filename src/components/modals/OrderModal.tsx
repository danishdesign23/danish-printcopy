import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Boxes, Plus, Printer, Trash2, X } from 'lucide-react';
import {
  calcOrderAggregate,
  calcOrderMetrics,
  formatM2,
  formatRupiah,
  getOrderLineItems,
  suggestOrderStockDeductions,
} from '../../lib/formulas';
import {
  isPaidOrderStatus,
  LIMITS,
  ORDER_STATUSES,
  PAYMENT_METHODS,
  PLATFORMS,
  PRODUCTION_STATUSES,
  type CustomerSummary,
  type InventoryItem,
  type OrderInput,
  type OrderLineItemInput,
  type OrderRecord,
  type OrderStatus,
  type OrderStockDeduction,
  type PaymentMethod,
  type Platform,
  type ProductCatalogItem,
  type ProductionStatus,
} from '../../lib/types';

interface DraftProductRow {
  key: string;
  namaProduk: string;
  bahan: string;
  panjang: string;
  lebar: string;
  jumlah: string;
  harga: string;
  finishing: string;
  desain: string;
}

function makeEmptyRow(): DraftProductRow {
  return {
    key: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    namaProduk: '',
    bahan: '',
    panjang: '0',
    lebar: '0',
    jumlah: '1',
    harga: '20000',
    finishing: '0',
    desain: '0',
  };
}

interface OrderModalProps {
  open: boolean;
  defaultDate: string;
  editingOrder: OrderRecord | null;
  catalogProducts: ProductCatalogItem[];
  inventoryItems?: InventoryItem[];
  customers: CustomerSummary[];
  onClose: () => void;
  onSubmit: (input: OrderInput, stockDeductions?: OrderStockDeduction[]) => Promise<void>;
  onPrintPreview: (draftOrder: OrderRecord) => void;
}

export function OrderModal({
  open,
  defaultDate,
  editingOrder,
  catalogProducts,
  inventoryItems = [],
  customers,
  onClose,
  onSubmit,
  onPrintPreview,
}: OrderModalProps) {
  const [tanggal, setTanggal] = useState(defaultDate);
  const [noNota, setNoNota] = useState('');
  const [namaCustomer, setNamaCustomer] = useState('');
  const [noTelepon, setNoTelepon] = useState('');
  const [platform, setPlatform] = useState<Platform>('Offline');
  const [rows, setRows] = useState<DraftProductRow[]>([makeEmptyRow()]);
  const [status, setStatus] = useState<OrderStatus>('Lunas Cash');
  const [statusProduksi, setStatusProduksi] = useState<ProductionStatus>('Antre');
  const [deadline, setDeadline] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash_dig');
  const [jumlahBayarInput, setJumlahBayarInput] = useState('0');
  const [keterangan, setKeterangan] = useState('');
  const [autoDeductStock, setAutoDeductStock] = useState(true);
  const [stockOverrides, setStockOverrides] = useState<Record<string, string>>({});
  const [excludedStockIds, setExcludedStockIds] = useState<string[]>([]);
  const [manualStockIds, setManualStockIds] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setAutoDeductStock(true);
    setStockOverrides({});
    setExcludedStockIds([]);
    setManualStockIds([]);
    if (editingOrder) {
      setTanggal(editingOrder.tanggal);
      setNoNota(editingOrder.noNota);
      setNamaCustomer(editingOrder.namaCustomer);
      setNoTelepon(editingOrder.noTelepon);
      setPlatform(editingOrder.platform);
      const existingItems = getOrderLineItems(editingOrder);
      setRows(
        existingItems.map((it, idx) => ({
          key: `edit-${idx}-${Date.now().toString(36)}`,
          namaProduk: it.namaProduk,
          bahan: it.bahan,
          panjang: String(it.panjang || 0),
          lebar: String(it.lebar || 0),
          jumlah: String(it.jumlah || 1),
          harga: String(it.harga || 0),
          finishing: String(it.finishing || 0),
          desain: String(it.desain || 0),
        }))
      );
      const rawStatus = editingOrder.status;
      const mappedStatus: OrderStatus = (ORDER_STATUSES as readonly string[]).includes(rawStatus)
        ? rawStatus
        : isPaidOrderStatus(rawStatus)
          ? editingOrder.paymentMethod === 'debit_dig' || editingOrder.paymentMethod === 'debit_fc'
            ? 'Lunas Transfer'
            : 'Lunas Cash'
          : rawStatus === 'DP'
            ? 'DP 75%'
            : 'Belum Lunas';
      setStatus(mappedStatus);
      setStatusProduksi(
        editingOrder.statusProduksi && PRODUCTION_STATUSES.includes(editingOrder.statusProduksi)
          ? editingOrder.statusProduksi
          : editingOrder.statusBarang === 'Sudah Diambil' ||
              editingOrder.statusBarang === 'Sudah Dikirim'
            ? 'Selesai'
            : 'Antre'
      );
      setDeadline(editingOrder.deadline || '');
      setPaymentMethod(editingOrder.paymentMethod);
      setJumlahBayarInput(
        String(
          typeof editingOrder.jumlahBayar === 'number'
            ? editingOrder.jumlahBayar
            : isPaidOrderStatus(editingOrder.status)
              ? editingOrder.subTotal
              : mappedStatus === 'DP 75%'
                ? Math.round(editingOrder.subTotal * 0.75)
                : 0
        )
      );
      setKeterangan(editingOrder.keterangan);
    } else {
      setTanggal(defaultDate);
      setNoNota('');
      setNamaCustomer('');
      setNoTelepon('');
      setPlatform('Offline');
      setRows([makeEmptyRow()]);
      setStatus('Lunas Cash');
      setStatusProduksi('Antre');
      setDeadline('');
      setPaymentMethod('cash_dig');
      setJumlahBayarInput('0');
      setKeterangan('');
    }
  }, [open, editingOrder, defaultDate]);

  const parsedItems: OrderLineItemInput[] = useMemo(
    () =>
      rows.map((r) => ({
        namaProduk: r.namaProduk,
        bahan: r.bahan,
        panjang: Number(r.panjang) || 0,
        lebar: Number(r.lebar) || 0,
        jumlah: Number(r.jumlah) || 0,
        harga: Number(r.harga) || 0,
        finishing: Number(r.finishing) || 0,
        desain: Number(r.desain) || 0,
      })),
    [rows]
  );

  const suggestedDeductions = useMemo(() => {
    if (!open || editingOrder || inventoryItems.length === 0) return [];
    return suggestOrderStockDeductions(parsedItems, inventoryItems);
  }, [open, editingOrder, inventoryItems, parsedItems]);

  const effectiveStockRows = useMemo(() => {
    if (!open || editingOrder || inventoryItems.length === 0) return [];
    const byId = new Map<string, number>();
    for (const d of suggestedDeductions) {
      if (excludedStockIds.includes(d.inventoryId)) continue;
      byId.set(d.inventoryId, d.quantity);
    }
    for (const id of manualStockIds) {
      if (!byId.has(id)) byId.set(id, 1);
    }
    return Array.from(byId.entries())
      .map(([inventoryId, suggestedQty]) => {
        const inv = inventoryItems.find((i) => i.id === inventoryId);
        if (!inv) return null;
        const rawOverride = stockOverrides[inventoryId];
        const qty =
          rawOverride !== undefined ? Math.max(0, Number(rawOverride) || 0) : suggestedQty;
        const nextStock = Math.max(0, Math.round((inv.stokSaatIni - qty) * 100) / 100);
        return {
          inv,
          qty,
          inputValue: rawOverride !== undefined ? rawOverride : String(suggestedQty),
          nextStock,
          isManual:
            manualStockIds.includes(inventoryId) &&
            !suggestedDeductions.some((s) => s.inventoryId === inventoryId),
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
  }, [open, editingOrder, inventoryItems, suggestedDeductions, excludedStockIds, manualStockIds, stockOverrides]);

  if (!open) return null;

  const agg = calcOrderAggregate(parsedItems);

  const updateRow = (key: string, field: keyof Omit<DraftProductRow, 'key'>, value: string) => {
    setRows((prev) => prev.map((r) => (r.key === key ? { ...r, [field]: value } : r)));
  };

  const addRow = () => {
    if (rows.length >= 30) {
      setError('Maksimal 30 produk dalam satu nota order.');
      return;
    }
    setError('');
    setRows((prev) => [...prev, makeEmptyRow()]);
  };

  const removeRow = (key: string) => {
    if (rows.length <= 1) return;
    setRows((prev) => prev.filter((r) => r.key !== key));
  };

  const isPartialStatus = !isPaidOrderStatus(status);
  const effectiveJumlahBayar = isPaidOrderStatus(status)
    ? agg.subTotal
    : Math.max(0, Math.min(agg.subTotal, Math.round(Number(jumlahBayarInput) || 0)));
  const effectiveSisaTagihan = Math.max(0, agg.subTotal - effectiveJumlahBayar);

  const applyCatalogProduct = (rowKey: string, productId: string) => {
    const product = catalogProducts.find((p) => p.id === productId);
    if (!product) return;
    setRows((prev) =>
      prev.map((r) =>
        r.key === rowKey
          ? {
              ...r,
              namaProduk: product.namaProduk,
              bahan: product.bahan,
              panjang: product.satuan === 'm2' ? (Number(r.panjang) > 0 ? r.panjang : '1') : '0',
              lebar: product.satuan === 'm2' ? (Number(r.lebar) > 0 ? r.lebar : '1') : '0',
              harga: String(product.hargaDefault || 0),
              finishing: String(product.finishingDefault || 0),
              desain: String(product.desainDefault || 0),
            }
          : r
      )
    );
  };

  const handleCustomerNameChange = (value: string) => {
    setNamaCustomer(value);
    const match = customers.find(
      (c) => c.namaCustomer.toLowerCase() === value.trim().toLowerCase()
    );
    if (match) {
      if (!noTelepon && match.noTelepon) setNoTelepon(match.noTelepon);
      setPlatform(match.platform);
    }
  };

  const handlePrintLayoutNota = () => {
    const draftOrder: OrderRecord = {
      id: editingOrder?.id || 'draft-nota',
      ownerId: editingOrder?.ownerId || 'draft',
      noNota: noNota.trim() || 'DRAF-NOTA',
      tanggal,
      namaCustomer: namaCustomer.trim() || 'Umum / Walk-in',
      noTelepon: noTelepon.trim(),
      platform,
      namaProduk: agg.namaProdukSummary,
      bahan: agg.bahanSummary,
      panjang: agg.panjang,
      lebar: agg.lebar,
      jumlah: agg.jumlah,
      totalM2: agg.totalM2,
      harga: agg.harga,
      total: agg.total,
      finishing: agg.finishing,
      desain: agg.desain,
      subTotal: agg.subTotal,
      keterangan: keterangan.trim(),
      status,
      statusProduksi,
      deadline,
      paymentMethod,
      cashEntryId: editingOrder?.cashEntryId || '',
      jumlahBayar: effectiveJumlahBayar,
      sisaTagihan: effectiveSisaTagihan,
      items: agg.items.map((it) => ({
        ...it,
        namaProduk: it.namaProduk || 'Item Cetak',
      })),
    };
    onPrintPreview(draftOrder);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!namaCustomer.trim()) {
      setError('Nama customer wajib diisi.');
      return;
    }
    const emptyIdx = rows.findIndex((r) => !r.namaProduk.trim());
    if (emptyIdx !== -1) {
      setError(`Nama produk pada baris #${emptyIdx + 1} wajib diisi.`);
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      await onSubmit({
        tanggal,
        noNota,
        namaCustomer,
        noTelepon,
        platform,
        namaProduk: agg.namaProdukSummary,
        bahan: agg.bahanSummary,
        panjang: agg.panjang,
        lebar: agg.lebar,
        jumlah: agg.jumlah,
        harga: agg.harga,
        finishing: agg.finishing,
        desain: agg.desain,
        status,
        statusProduksi,
        deadline,
        paymentMethod,
        jumlahBayar: effectiveJumlahBayar,
        keterangan,
        items: parsedItems,
      }, !editingOrder && autoDeductStock ? effectiveStockRows.filter((r) => r.qty > 0).map((r) => ({ inventoryId: r.inv.id, quantity: r.qty })) : undefined);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan order.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4 no-print">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="order-modal-title"
        className="bg-white border border-slate-200 rounded-lg w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden shadow-xl"
      >
        <div className="px-5 py-4 bg-[#1e3a8a] text-white flex items-center justify-between shrink-0">
          <div>
            <h2 id="order-modal-title" className="text-base font-semibold">
              {editingOrder ? `Edit Order ${editingOrder.noNota}` : 'Input Order Digital Baru'}
            </h2>
            <p className="text-xs text-blue-100 mt-0.5">
              Tambahkan satu atau beberapa produk dalam satu nota · rumus m² &amp; total otomatis
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup form"
            className="p-1.5 rounded hover:bg-white/10 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-5 space-y-5 flex-1">
          {error && (
            <div className="p-3 text-xs text-red-800 bg-red-50 border border-red-200 rounded-md">
              {error}
            </div>
          )}

          {/* Header metadata */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Tanggal</label>
              <input
                type="date"
                required
                value={tanggal}
                onChange={(e) => setTanggal(e.target.value)}
                className="w-full px-3 py-1.5 text-sm font-mono border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-900/20 focus:border-blue-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                No. Nota (kosong = otomatis)
              </label>
              <input
                type="text"
                maxLength={LIMITS.maxNota}
                value={noNota}
                onChange={(e) => setNoNota(e.target.value)}
                placeholder="DP-0001"
                className="w-full px-3 py-1.5 text-sm font-mono border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-900/20 focus:border-blue-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Platform</label>
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value as Platform)}
                className="w-full px-3 py-1.5 text-sm bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-900/20 focus:border-blue-900"
              >
                {PLATFORMS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Nama Customer</label>
              <input
                type="text"
                required
                list="danish-customers-list"
                maxLength={LIMITS.maxCustomer}
                value={namaCustomer}
                onChange={(e) => handleCustomerNameChange(e.target.value)}
                placeholder="Mis. Budi Santoso"
                className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-900/20 focus:border-blue-900"
              />
              {customers.length > 0 && (
                <datalist id="danish-customers-list">
                  {customers.map((c) => (
                    <option key={c.key} value={c.namaCustomer}>
                      {c.noTelepon ? `${c.noTelepon} · ` : ''}
                      {c.totalOrders} order
                    </option>
                  ))}
                </datalist>
              )}
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">No. Telepon</label>
              <input
                type="text"
                maxLength={LIMITS.maxPhone}
                value={noTelepon}
                onChange={(e) => setNoTelepon(e.target.value)}
                placeholder="0812xxxxxxxx"
                className="w-full px-3 py-1.5 text-sm font-mono border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-900/20 focus:border-blue-900"
              />
            </div>
          </div>

          {/* Multi-Product Section */}
          <div className="space-y-3 pt-2 border-t border-slate-200">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Daftar Produk ({rows.length})
                </h3>
                <p className="text-[11px] text-slate-500">
                  Isi P dan L dalam meter untuk hitung otomatis per m², atau isi 0 untuk hitung per pcs
                </p>
              </div>
              <button
                type="button"
                onClick={addRow}
                disabled={rows.length >= 30}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-900 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 disabled:opacity-50 whitespace-nowrap transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Produk</span>
              </button>
            </div>

            <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg overflow-hidden">
              {rows.map((row, idx) => {
                const m = calcOrderMetrics(
                  Number(row.panjang),
                  Number(row.lebar),
                  Number(row.jumlah),
                  Number(row.harga),
                  Number(row.finishing),
                  Number(row.desain)
                );
                return (
                  <div key={row.key} className="p-4 bg-white space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-xs font-semibold text-slate-700">
                        Produk #{idx + 1}
                      </span>
                      <div className="flex items-center gap-3 text-xs">
                        <span className="text-slate-500 font-mono tabular-nums">
                          {formatM2(m.totalM2)} m² · Subtotal:{' '}
                          <strong className="text-slate-900">{formatRupiah(m.subTotal)}</strong>
                        </span>
                        {rows.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeRow(row.key)}
                            title={`Hapus produk #${idx + 1}`}
                            className="inline-flex items-center gap-1 text-red-700 hover:text-red-900 font-medium transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Hapus</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {catalogProducts.length > 0 && (
                      <div>
                        <label className="block text-[11px] font-medium text-blue-900 mb-1">
                          Pilih Cepat dari Katalog Produk
                        </label>
                        <select
                          defaultValue=""
                          onChange={(e) => {
                            if (e.target.value) applyCatalogProduct(row.key, e.target.value);
                            e.target.value = '';
                          }}
                          className="w-full px-2.5 py-1.5 text-xs bg-blue-50 border border-blue-200 rounded-md text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-900/20"
                        >
                          <option value="">-- Pilih preset produk &amp; harga --</option>
                          {catalogProducts.map((prod) => (
                            <option key={prod.id} value={prod.id}>
                              {prod.namaProduk} ({prod.bahan || prod.kategori}) —{' '}
                              {formatRupiah(prod.hargaDefault)}/{prod.satuan}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">
                          Nama Produk
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={LIMITS.maxProduct}
                          value={row.namaProduk}
                          onChange={(e) => updateRow(row.key, 'namaProduk', e.target.value)}
                          placeholder="Mis. Banner Spanduk / Stiker Vinyl"
                          className="w-full px-2.5 py-1.5 text-sm border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-900/20 focus:border-blue-900"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">
                          Bahan
                        </label>
                        <input
                          type="text"
                          maxLength={LIMITS.maxBahan}
                          value={row.bahan}
                          onChange={(e) => updateRow(row.key, 'bahan', e.target.value)}
                          placeholder="Mis. Flexy China 280gr / Art Carton"
                          className="w-full px-2.5 py-1.5 text-sm border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-900/20 focus:border-blue-900"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">
                          P (m)
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={row.panjang}
                          onChange={(e) => updateRow(row.key, 'panjang', e.target.value)}
                          className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-900/20 focus:border-blue-900"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">
                          L (m)
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={row.lebar}
                          onChange={(e) => updateRow(row.key, 'lebar', e.target.value)}
                          className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-900/20 focus:border-blue-900"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">
                          Jumlah
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="1"
                          value={row.jumlah}
                          onChange={(e) => updateRow(row.key, 'jumlah', e.target.value)}
                          className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-900/20 focus:border-blue-900"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">
                          Harga (Rp)
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={row.harga}
                          onChange={(e) => updateRow(row.key, 'harga', e.target.value)}
                          className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-900/20 focus:border-blue-900"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">
                          Finishing (Rp)
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={row.finishing}
                          onChange={(e) => updateRow(row.key, 'finishing', e.target.value)}
                          className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-900/20 focus:border-blue-900"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">
                          Desain (Rp)
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={row.desain}
                          onChange={(e) => updateRow(row.key, 'desain', e.target.value)}
                          className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-900/20 focus:border-blue-900"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Aggregate Live Formula Preview */}
          <div className="bg-slate-50 border border-slate-200 rounded-md p-3.5 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div>
              <span className="text-slate-500 block">TOTAL (m²)</span>
              <span className="font-mono tabular-nums text-sm font-semibold text-slate-900 mt-0.5 block">
                {formatM2(agg.totalM2)} m²
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">TOTAL CETAK</span>
              <span className="font-mono tabular-nums text-sm font-semibold text-slate-900 mt-0.5 block">
                {formatRupiah(agg.total)}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">FINISHING + DESAIN</span>
              <span className="font-mono tabular-nums text-sm font-semibold text-slate-900 mt-0.5 block">
                {formatRupiah(agg.finishing + agg.desain)}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">SUB TOTAL NOTA</span>
              <span className="font-mono tabular-nums text-base font-semibold text-blue-900 mt-0.5 block">
                {formatRupiah(agg.subTotal)}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
              <select
                value={status}
                onChange={(e) => {
                  const next = e.target.value as OrderStatus;
                  setStatus(next);
                  if (next === 'DP 75%') {
                    setJumlahBayarInput(String(Math.round(agg.subTotal * 0.75)));
                  } else if (next === 'Belum Lunas') {
                    setJumlahBayarInput('0');
                  } else if (next === 'Lunas Cash' && !editingOrder) {
                    setPaymentMethod('cash_dig');
                  } else if (next === 'Lunas Transfer' && !editingOrder) {
                    setPaymentMethod('debit_dig');
                  }
                }}
                className="w-full px-3 py-1.5 text-sm bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-900/20 focus:border-blue-900"
              >
                {ORDER_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {editingOrder ? 'Metode Pembayaran' : 'Catat ke Kas Harian'}
              </label>
              <select
                value={paymentMethod}
                disabled={Boolean(editingOrder)}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="w-full px-3 py-1.5 text-sm bg-white border border-slate-200 rounded-md disabled:bg-slate-100 disabled:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-900/20 focus:border-blue-900"
              >
                {PAYMENT_METHODS.map((pm) => (
                  <option key={pm.value} value={pm.value}>
                    {pm.label}
                  </option>
                ))}
              </select>
              {!editingOrder && paymentMethod !== 'none' && (
                <p className="text-[11px] text-teal-700 mt-1">
                  {effectiveSisaTagihan > 0
                    ? `Mencatat DP sebesar ${formatRupiah(effectiveJumlahBayar)} ke Kas Harian.`
                    : 'Otomatis membuat baris pemasukan lunas di Kas Harian.'}
                </p>
              )}
            </div>
          </div>

          {isPartialStatus && (
            <div className="bg-amber-50 border border-amber-200 rounded-md p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium text-amber-800">
                    Nominal Bayar / DP (Rp)
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setJumlahBayarInput(String(Math.round(agg.subTotal * 0.5)))}
                      className="text-[11px] font-medium text-blue-900 hover:underline"
                    >
                      DP 50%
                    </button>
                    <button
                      type="button"
                      onClick={() => setJumlahBayarInput(String(Math.round(agg.subTotal * 0.75)))}
                      className="text-[11px] font-medium text-blue-900 hover:underline"
                    >
                      DP 75%
                    </button>
                  </div>
                </div>
                <input
                  type="number"
                  min="0"
                  max={agg.subTotal}
                  value={jumlahBayarInput}
                  onChange={(e) => setJumlahBayarInput(e.target.value)}
                  className="w-full px-3 py-1.5 text-sm font-mono tabular-nums bg-white border border-amber-200 rounded-md"
                />
              </div>
              <div className="text-xs sm:text-right">
                <span className="text-amber-800 block">Sisa Tagihan (Piutang)</span>
                <span className="font-mono tabular-nums text-base font-bold text-red-700 mt-0.5 block">
                  {formatRupiah(effectiveSisaTagihan)}
                </span>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Status Produksi
              </label>
              <select
                value={statusProduksi}
                onChange={(e) => setStatusProduksi(e.target.value as ProductionStatus)}
                className="w-full px-3 py-1.5 text-sm bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-900/20 focus:border-blue-900"
              >
                {PRODUCTION_STATUSES.map((ps) => (
                  <option key={ps} value={ps}>
                    {ps}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Target Selesai / Deadline (Opsional)
              </label>
              <input
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full px-3 py-1.5 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-900/20 focus:border-blue-900"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Keterangan</label>
            <input
              type="text"
              maxLength={LIMITS.maxNotes}
              value={keterangan}
              onChange={(e) => setKeterangan(e.target.value)}
              placeholder="Catatan tambahan pesanan atau finishing..."
              className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-900/20 focus:border-blue-900"
            />
          </div>

          {!editingOrder && inventoryItems.length > 0 && (
            <div className="bg-slate-50 border border-slate-200 rounded-md p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={autoDeductStock}
                    onChange={(e) => setAutoDeductStock(e.target.checked)}
                    className="rounded border-slate-300 text-blue-900 focus:ring-blue-900"
                  />
                  <Boxes className="w-3.5 h-3.5 text-blue-900" />
                  <span>Kurangi stok bahan otomatis saat order disimpan</span>
                </label>
                {autoDeductStock && (
                  <select
                    aria-label="Tambah bahan stok manual"
                    defaultValue=""
                    onChange={(e) => {
                      const val = e.target.value;
                      if (!val) return;
                      setExcludedStockIds((prev) => prev.filter((id) => id !== val));
                      setManualStockIds((prev) => (prev.includes(val) ? prev : [...prev, val]));
                      e.target.value = '';
                    }}
                    className="px-2 py-1 text-[11px] bg-white border border-slate-200 rounded text-slate-700"
                  >
                    <option value="">+ Tambah bahan stok</option>
                    {inventoryItems
                      .filter((it) => !effectiveStockRows.some((r) => r.inv.id === it.id))
                      .map((it) => (
                        <option key={it.id} value={it.id}>
                          {it.namaBahan} ({it.stokSaatIni} {it.satuan})
                        </option>
                      ))}
                  </select>
                )}
              </div>

              {autoDeductStock && effectiveStockRows.length === 0 && (
                <p className="text-[11px] text-slate-500">
                  Belum ada bahan stok yang cocok otomatis dengan teks bahan di atas. Anda tetap bisa memilih bahan manual lewat menu di kanan.
                </p>
              )}

              {autoDeductStock && effectiveStockRows.length > 0 && (
                <div className="divide-y divide-slate-200 border border-slate-200 rounded bg-white">
                  {effectiveStockRows.map((row) => {
                    const isLow = row.nextStock <= row.inv.stokMinimum;
                    return (
                      <div
                        key={row.inv.id}
                        className="px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="font-medium text-slate-900 truncate">
                            {row.inv.namaBahan}
                          </p>
                          <p className="text-[11px] text-slate-500 font-mono tabular-nums">
                            Stok: {row.inv.stokSaatIni} →{' '}
                            <span
                              className={
                                isLow ? 'text-red-700 font-semibold' : 'text-emerald-700 font-semibold'
                              }
                            >
                              {row.nextStock} {row.inv.satuan}
                            </span>
                            {row.nextStock === 0
                              ? ' (Habis)'
                              : isLow
                                ? ' (Menipis)'
                                : ''}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="text-[11px] text-slate-500">-</span>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            aria-label={`Jumlah pengurangan ${row.inv.namaBahan}`}
                            value={row.inputValue}
                            onChange={(e) =>
                              setStockOverrides((prev) => ({
                                ...prev,
                                [row.inv.id]: e.target.value,
                              }))
                            }
                            className="w-20 px-2 py-1 text-xs font-mono tabular-nums text-right border border-slate-200 rounded"
                          />
                          <span className="text-[11px] text-slate-600 w-10 truncate">
                            {row.inv.satuan}
                          </span>
                          <button
                            type="button"
                            title="Jangan kurangi bahan ini"
                            onClick={() => {
                              setExcludedStockIds((prev) =>
                                prev.includes(row.inv.id) ? prev : [...prev, row.inv.id]
                              );
                              setManualStockIds((prev) => prev.filter((id) => id !== row.inv.id));
                            }}
                            className="p-1 text-slate-400 hover:text-red-700 rounded transition-colors"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          <div className="pt-3 border-t border-slate-200 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2.5">
            <button
              type="button"
              onClick={handlePrintLayoutNota}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-800 bg-slate-100 border border-slate-200 rounded-md hover:bg-slate-200/80 whitespace-nowrap transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Layout Nota</span>
            </button>

            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 text-xs font-medium text-white bg-blue-900 rounded-md hover:bg-blue-800 disabled:opacity-60 transition-colors"
              >
                {submitting ? 'Menyimpan...' : editingOrder ? 'Simpan Perubahan' : 'Simpan Order'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
