import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  FileSpreadsheet,
  Plus,
  Trash2,
  Printer,
  MessageCircle,
  Pencil,
  Search,
  X,
} from 'lucide-react';
import {
  KatalogProdukItem,
  OrderPlatform,
  OrderStatus,
  PaymentMethod,
  PelangganItem,
  PenjualanItem,
  ProductionStatus,
  StoreIdentity,
} from '../types/bookkeeping';
import {
  buildWhatsAppNotaUrl,
  formatDateId,
  formatRupiah,
  getOrderPaidAndPiutang,
} from '../data/initialData';
import { exportPenjualanCsv } from '../utils/exportCsv';

interface PenjualanViewProps {
  items: PenjualanItem[];
  katalog: KatalogProdukItem[];
  pelanggan: PelangganItem[];
  store: StoreIdentity;
  monthKey: string;
  monthLabel: string;
  onAddItems: (newItems: PenjualanItem[]) => void;
  onUpdateItem: (item: PenjualanItem) => void;
  onDeleteItem: (item: PenjualanItem) => void;
  onLunasiNota: (noNota: string, metode: 'Lunas Cash' | 'Lunas Transfer') => void;
  onPrintNota: (order: PenjualanItem) => void;
}

interface DraftOrderLine {
  tempId: string;
  namaProduk: string;
  bahan: string;
  panjang: number;
  lebar: number;
  unitUkuran: 'm' | 'cm';
  jumlah: number;
  hargaSatuan: number;
  finishing: string;
  biayaFinishing: number;
  desain: number;
}

const PLATFORMS: OrderPlatform[] = ['Offline Toko', 'Whatsapp', 'Inaproc', 'Toko Ladang'];
const PAYMENT_METHODS: PaymentMethod[] = ['Lunas Cash', 'Lunas Transfer', 'Belum Lunas', 'DP 75%'];
const STATUSES: OrderStatus[] = ['Masih Ditoko', 'Sudah Diambil', 'Sudah Dikirim'];
const PRODUCTION_STATUSES: ProductionStatus[] = [
  'Antri',
  'Desain',
  'Cetak',
  'Finishing',
  'Siap Ambil',
  'Selesai',
];

const PRODUCTION_COLOR: Record<ProductionStatus, string> = {
  Antri: 'text-slate-600 bg-slate-50 border-slate-200',
  Desain: 'text-indigo-700 bg-indigo-50 border-indigo-200',
  Cetak: 'text-blue-700 bg-blue-50 border-blue-200',
  Finishing: 'text-amber-700 bg-amber-50 border-amber-200',
  'Siap Ambil': 'text-emerald-700 bg-emerald-50 border-emerald-200',
  Selesai: 'text-slate-500 bg-slate-100 border-slate-200',
};

const createEmptyLine = (): DraftOrderLine => ({
  tempId: `line-${Math.random().toString(36).slice(2, 8)}`,
  namaProduk: '',
  bahan: '',
  panjang: 0,
  lebar: 0,
  unitUkuran: 'm',
  jumlah: 1,
  hargaSatuan: 0,
  finishing: '',
  biayaFinishing: 0,
  desain: 0,
});

const computeLineTotals = (line: DraftOrderLine) => {
  const factor = line.unitUkuran === 'cm' ? 0.01 : 1;
  const pM = (Number(line.panjang) || 0) * factor;
  const lM = (Number(line.lebar) || 0) * factor;
  const m2 = pM > 0 && lM > 0 ? pM * lM * line.jumlah : 0;
  const total = Math.round((m2 > 0 ? m2 : line.jumlah) * line.hargaSatuan);
  const subTotal = total + (Number(line.biayaFinishing) || 0) + (Number(line.desain) || 0);
  return { pM, lM, totalM2: m2, total, subTotal };
};

export const PenjualanView: React.FC<PenjualanViewProps> = ({
  items,
  katalog,
  pelanggan,
  store,
  monthKey,
  monthLabel,
  onAddItems,
  onUpdateItem,
  onDeleteItem,
  onLunasiNota,
  onPrintNota,
}) => {
  const todayDefault = `${monthKey}-01` > new Date().toISOString().slice(0, 10)
    ? `${monthKey}-01`
    : new Date().toISOString().slice(0, 10);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingSheetRow, setEditingSheetRow] = useState<number | undefined>(undefined);
  const [search, setSearch] = useState('');
  const [filterPlatform, setFilterPlatform] = useState<string>('Semua');
  const [filterStatus, setFilterStatus] = useState<string>('Semua');
  const [filterProduksi, setFilterProduksi] = useState<string>('Semua');
  const [filterBayar, setFilterBayar] = useState<string>('Semua');
  const [settlingNota, setSettlingNota] = useState<{
    noNota: string;
    namaCustomer: string;
    sisa: number;
    total: number;
  } | null>(null);

  const nextNotaNumber = useMemo(() => {
    const clean = monthKey.replace('-', '');
    const seq = String(new Set(items.map((x) => x.noNota)).size + 1).padStart(3, '0');
    return `DP-${clean}-${seq}`;
  }, [items, monthKey]);

  const [header, setHeader] = useState({
    noNota: '',
    tanggal: todayDefault,
    namaCustomer: '',
    noTelepon: '',
    platform: 'Offline Toko' as OrderPlatform,
    metodeBayar: 'Lunas Cash' as PaymentMethod,
    dpChannel: 'Transfer' as 'Cash' | 'Transfer',
    status: 'Masih Ditoko' as OrderStatus,
    statusProduksi: 'Antri' as ProductionStatus,
    catatan: '',
  });

  const [lines, setLines] = useState<DraftOrderLine[]>([createEmptyLine()]);

  const openNewForm = () => {
    setEditingId(null);
    setEditingSheetRow(undefined);
    setHeader({
      noNota: nextNotaNumber,
      tanggal: todayDefault,
      namaCustomer: '',
      noTelepon: '',
      platform: 'Offline Toko',
      metodeBayar: 'Lunas Cash',
      dpChannel: 'Transfer',
      status: 'Masih Ditoko',
      statusProduksi: 'Antri',
      catatan: '',
    });
    setLines([createEmptyLine()]);
    setShowForm(true);
  };

  const openEditForm = (item: PenjualanItem) => {
    setEditingId(item.id);
    setEditingSheetRow(item.sheetRow);
    setHeader({
      noNota: item.noNota,
      tanggal: item.tanggal,
      namaCustomer: item.namaCustomer,
      noTelepon: item.noTelepon,
      platform: item.platform,
      metodeBayar: item.metodeBayar,
      dpChannel: item.dpChannel || 'Transfer',
      status: item.status,
      statusProduksi: item.statusProduksi || 'Antri',
      catatan: item.catatan,
    });
    setLines([
      {
        tempId: item.id,
        namaProduk: item.namaProduk,
        bahan: item.bahan,
        panjang: item.panjang,
        lebar: item.lebar,
        unitUkuran: 'm',
        jumlah: item.jumlah,
        hargaSatuan: item.hargaSatuan,
        finishing: item.finishing,
        biayaFinishing: item.biayaFinishing,
        desain: item.desain,
      },
    ]);
    setShowForm(true);
  };

  const handleSelectCustomerPreset = (nama: string) => {
    const found = pelanggan.find((p) => p.nama === nama);
    if (found) {
      setHeader((h) => ({
        ...h,
        namaCustomer: found.nama,
        noTelepon: found.telepon,
        platform: found.platformFavorit,
      }));
    } else {
      setHeader((h) => ({ ...h, namaCustomer: nama }));
    }
  };

  const handleSelectProductPreset = (tempId: string, namaProduk: string) => {
    const found = katalog.find((k) => k.namaProduk === namaProduk);
    setLines((prev) =>
      prev.map((l) => {
        if (l.tempId !== tempId) return l;
        if (!found) return { ...l, namaProduk };
        return {
          ...l,
          namaProduk: found.namaProduk,
          bahan: found.bahanDefault,
          hargaSatuan: found.hargaSatuan,
          panjang: found.satuanHitung === 'm²' ? 1 : 0,
          lebar: found.satuanHitung === 'm²' ? 1 : 0,
        };
      })
    );
  };

  const updateLine = (tempId: string, patch: Partial<DraftOrderLine>) => {
    setLines((prev) => prev.map((l) => (l.tempId === tempId ? { ...l, ...patch } : l)));
  };

  const draftGrandTotal = lines.reduce((sum, l) => sum + computeLineTotals(l).subTotal, 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!header.namaCustomer.trim()) return;
    const validLines = lines.filter((l) => l.namaProduk.trim());
    if (validLines.length === 0) return;

    if (editingId) {
      const l = validLines[0];
      const calc = computeLineTotals(l);
      onUpdateItem({
        id: editingId,
        sheetRow: editingSheetRow,
        noNota: header.noNota.trim() || nextNotaNumber,
        tanggal: header.tanggal,
        namaCustomer: header.namaCustomer.trim(),
        noTelepon: header.noTelepon.trim(),
        platform: header.platform,
        namaProduk: l.namaProduk.trim(),
        bahan: l.bahan.trim(),
        panjang: Number(calc.pM.toFixed(3)) || 0,
        lebar: Number(calc.lM.toFixed(3)) || 0,
        jumlah: Number(l.jumlah) || 1,
        totalM2: calc.totalM2,
        hargaSatuan: Number(l.hargaSatuan) || 0,
        total: calc.total,
        finishing: l.finishing.trim(),
        biayaFinishing: Number(l.biayaFinishing) || 0,
        desain: Number(l.desain) || 0,
        subTotal: calc.subTotal,
        metodeBayar: header.metodeBayar,
        dpChannel: header.metodeBayar === 'DP 75%' ? header.dpChannel : undefined,
        status: header.status,
        statusProduksi: header.statusProduksi,
        catatan: header.catatan.trim(),
      });
    } else {
      const startRow = items.length > 0 ? Math.max(...items.map((x) => x.sheetRow || 3)) + 1 : 4;
      const newRecords: PenjualanItem[] = validLines.map((l, idx) => {
        const calc = computeLineTotals(l);
        return {
          id: `pj-${Date.now()}-${idx}`,
          sheetRow: startRow + idx,
          noNota: header.noNota.trim() || nextNotaNumber,
          tanggal: header.tanggal,
          namaCustomer: header.namaCustomer.trim(),
          noTelepon: header.noTelepon.trim(),
          platform: header.platform,
          namaProduk: l.namaProduk.trim(),
          bahan: l.bahan.trim(),
          panjang: Number(calc.pM.toFixed(3)) || 0,
          lebar: Number(calc.lM.toFixed(3)) || 0,
          jumlah: Number(l.jumlah) || 1,
          totalM2: calc.totalM2,
          hargaSatuan: Number(l.hargaSatuan) || 0,
          total: calc.total,
          finishing: l.finishing.trim(),
          biayaFinishing: Number(l.biayaFinishing) || 0,
          desain: Number(l.desain) || 0,
          subTotal: calc.subTotal,
          metodeBayar: header.metodeBayar,
          dpChannel: header.metodeBayar === 'DP 75%' ? header.dpChannel : undefined,
          status: header.status,
          statusProduksi: header.statusProduksi,
          catatan: header.catatan.trim(),
        };
      });
      onAddItems(newRecords);
    }

    setShowForm(false);
    setEditingId(null);
  };

  const paymentStats = useMemo(() => {
    let totalOrder = 0;
    let totalMasuk = 0;
    let totalPiutang = 0;
    const piutangNotas = new Set<string>();
    items.forEach((it) => {
      totalOrder += it.subTotal;
      const { paid, piutang } = getOrderPaidAndPiutang(it);
      totalMasuk += paid;
      totalPiutang += piutang;
      if (piutang > 0) piutangNotas.add(it.noNota);
    });
    return { totalOrder, totalMasuk, totalPiutang, piutangCount: piutangNotas.size };
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((it) => {
      if (filterPlatform !== 'Semua' && it.platform !== filterPlatform) return false;
      if (filterStatus !== 'Semua' && it.status !== filterStatus) return false;
      if (filterProduksi !== 'Semua' && (it.statusProduksi || 'Antri') !== filterProduksi) return false;
      if (filterBayar === 'Lunas' && !it.metodeBayar.startsWith('Lunas')) return false;
      if (filterBayar === 'Piutang' && it.metodeBayar.startsWith('Lunas')) return false;
      if (filterBayar === 'DP 75%' && it.metodeBayar !== 'DP 75%') return false;
      if (filterBayar === 'Belum Lunas' && it.metodeBayar !== 'Belum Lunas') return false;
      if (!q) return true;
      return (
        it.noNota.toLowerCase().includes(q) ||
        it.namaCustomer.toLowerCase().includes(q) ||
        it.namaProduk.toLowerCase().includes(q) ||
        it.bahan.toLowerCase().includes(q)
      );
    });
  }, [items, search, filterPlatform, filterStatus, filterProduksi, filterBayar]);

  const totalM2Sum = filteredItems.reduce((s, it) => s + it.totalM2, 0);
  const totalNominalSum = filteredItems.reduce((s, it) => s + it.subTotal, 0);

  const openSettleModal = (item: PenjualanItem) => {
    const sameNota = items.filter((x) => x.noNota === item.noNota);
    const total = sameNota.reduce((s, x) => s + x.subTotal, 0);
    const sisa = sameNota.reduce((s, x) => s + getOrderPaidAndPiutang(x).piutang, 0);
    setSettlingNota({
      noNota: item.noNota,
      namaCustomer: item.namaCustomer,
      sisa,
      total,
    });
  };

  const draftPaymentPreview = getOrderPaidAndPiutang({
    subTotal: draftGrandTotal,
    metodeBayar: header.metodeBayar,
  });

  return (
    <div className="space-y-5">
      {/* Sales & Receivables Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="bg-white border border-[#E2E6EC] rounded-xl px-4 py-3.5">
          <div className="text-[11px] font-medium text-slate-500">Total Penjualan Bulan Ini</div>
          <div className="text-lg font-bold text-slate-900 mt-0.5 tabular-nums">
            {formatRupiah(paymentStats.totalOrder)}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {new Set(items.map((x) => x.noNota)).size} nota · {items.length} baris item
          </div>
        </div>
        <div className="bg-white border border-[#E2E6EC] rounded-xl px-4 py-3.5">
          <div className="text-[11px] font-medium text-slate-500">Sudah Masuk Kas Harian</div>
          <div className="text-lg font-bold text-emerald-700 mt-0.5 tabular-nums">
            {formatRupiah(paymentStats.totalMasuk)}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            Otomatis tercatat dari Cash, Transfer &amp; DP 75%
          </div>
        </div>
        <button
          type="button"
          onClick={() => setFilterBayar((cur) => (cur === 'Piutang' ? 'Semua' : 'Piutang'))}
          className={`text-left border rounded-xl px-4 py-3.5 transition-colors ${
            paymentStats.totalPiutang > 0
              ? filterBayar === 'Piutang'
                ? 'bg-amber-50 border-amber-400'
                : 'bg-amber-50/60 border-amber-200 hover:border-amber-400'
              : 'bg-white border-[#E2E6EC]'
          }`}
        >
          <div className="text-[11px] font-medium text-slate-600 flex items-center justify-between gap-2">
            <span>Piutang Belum Tertagih</span>
            {paymentStats.piutangCount > 0 && (
              <span className="text-[10px] font-semibold text-amber-800">
                {filterBayar === 'Piutang' ? 'Filter aktif' : 'Klik untuk filter'}
              </span>
            )}
          </div>
          <div className={`text-lg font-bold mt-0.5 tabular-nums ${paymentStats.totalPiutang > 0 ? 'text-amber-800' : 'text-slate-900'}`}>
            {formatRupiah(paymentStats.totalPiutang)}
          </div>
          <div className="text-[11px] text-slate-600 mt-0.5">
            {paymentStats.piutangCount} nota Belum Lunas / DP 75%
          </div>
        </button>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nota, customer, produk..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#1E56A0]"
            />
          </div>
          <select
            value={filterBayar}
            onChange={(e) => setFilterBayar(e.target.value)}
            className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
          >
            <option value="Semua">Semua Pembayaran</option>
            <option value="Piutang">Piutang (Belum Lunas + DP)</option>
            <option value="Belum Lunas">Belum Lunas</option>
            <option value="DP 75%">DP 75%</option>
            <option value="Lunas">Lunas</option>
          </select>
          <select
            value={filterPlatform}
            onChange={(e) => setFilterPlatform(e.target.value)}
            className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
          >
            <option value="Semua">Semua Platform</option>
            {PLATFORMS.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
          <select
            value={filterProduksi}
            onChange={(e) => setFilterProduksi(e.target.value)}
            className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
          >
            <option value="Semua">Semua Produksi</option>
            {PRODUCTION_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
          >
            <option value="Semua">Semua Status</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={filteredItems.length === 0}
            onClick={() => exportPenjualanCsv(filteredItems, monthLabel)}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Ekspor CSV
          </button>
          <button
            type="button"
            onClick={openNewForm}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1E56A0] hover:bg-[#163F77] rounded-lg transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Tambah Transaksi
          </button>
        </div>
      </div>

      {/* Collapsible Form (New Multi-Item or Edit) */}
      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white border border-[#E2E6EC] rounded-xl p-5 space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                {editingId ? `Edit Pesanan (${header.noNota})` : 'Input Transaksi Penjualan Digital'}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Terpetakan otomatis ke kolom B–S pada Google Spreadsheet (rumus m², Total, Sub Total otomatis).
              </p>
            </div>
            <button type="button" onClick={() => setShowForm(false)} className="p-1 text-slate-400 hover:text-slate-700">
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Header Order */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">No. Nota</label>
              <input
                type="text"
                required
                value={header.noNota}
                onChange={(e) => setHeader({ ...header, noNota: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Tanggal</label>
              <input
                type="date"
                required
                value={header.tanggal}
                onChange={(e) => setHeader({ ...header, tanggal: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Nama Customer</label>
              <input
                list="customer-presets"
                required
                value={header.namaCustomer}
                onChange={(e) => handleSelectCustomerPreset(e.target.value)}
                placeholder="Nama / Instansi"
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
              />
              <datalist id="customer-presets">
                {pelanggan.map((p) => (
                  <option key={p.id} value={p.nama} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">No. Telepon / WA</label>
              <input
                type="text"
                value={header.noTelepon}
                onChange={(e) => setHeader({ ...header, noTelepon: e.target.value })}
                placeholder="08xxxxxxxxxx"
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Platform</label>
              <select
                value={header.platform}
                onChange={(e) => setHeader({ ...header, platform: e.target.value as OrderPlatform })}
                className="w-full px-3 py-2 border border-slate-300 rounded-md bg-white"
              >
                {PLATFORMS.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Metode Bayar</label>
              <select
                value={header.metodeBayar}
                onChange={(e) => setHeader({ ...header, metodeBayar: e.target.value as PaymentMethod })}
                className="w-full px-3 py-2 border border-slate-300 rounded-md bg-white"
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>
            {header.metodeBayar === 'DP 75%' && (
              <div>
                <label className="block font-semibold text-slate-700 mb-1">DP Masuk Via</label>
                <select
                  value={header.dpChannel}
                  onChange={(e) => setHeader({ ...header, dpChannel: e.target.value as 'Cash' | 'Transfer' })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-md bg-white"
                >
                  <option value="Transfer">Transfer (Debit Digital)</option>
                  <option value="Cash">Cash (Cash Digital)</option>
                </select>
              </div>
            )}
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Status Ambil</label>
              <select
                value={header.status}
                onChange={(e) => setHeader({ ...header, status: e.target.value as OrderStatus })}
                className="w-full px-3 py-2 border border-slate-300 rounded-md bg-white"
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Status Produksi</label>
              <select
                value={header.statusProduksi}
                onChange={(e) => setHeader({ ...header, statusProduksi: e.target.value as ProductionStatus })}
                className="w-full px-3 py-2 border border-slate-300 rounded-md bg-white"
              >
                {PRODUCTION_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Catatan</label>
              <input
                type="text"
                value={header.catatan}
                onChange={(e) => setHeader({ ...header, catatan: e.target.value })}
                placeholder="Catatan pengerjaan / SPJ"
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
              />
            </div>
          </div>

          {/* Multi-Item Order Lines */}
          <div className="space-y-3 pt-2 border-t border-slate-200">
            <div className="flex items-center justify-between">
              <div className="text-xs font-bold text-slate-800">Daftar Item Produk</div>
              {!editingId && (
                <button
                  type="button"
                  onClick={() => setLines((prev) => [...prev, createEmptyLine()])}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E56A0] hover:underline"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Tambah Item Produk
                </button>
              )}
            </div>

            <datalist id="katalog-presets">
              {katalog.map((k) => (
                <option key={k.id} value={k.namaProduk} />
              ))}
            </datalist>

            <div className="space-y-3">
              {lines.map((line, index) => {
                const calc = computeLineTotals(line);
                return (
                  <div key={line.tempId} className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-3 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-slate-700">Item {index + 1}</span>
                        {katalog.length > 0 && (
                          <select
                            value=""
                            onChange={(e) => {
                              if (e.target.value) handleSelectProductPreset(line.tempId, e.target.value);
                            }}
                            className="px-2 py-1 text-[11px] bg-white border border-slate-300 rounded-md text-slate-700"
                          >
                            <option value="">Tarik dari Katalog...</option>
                            {katalog.map((k) => (
                              <option key={k.id} value={k.namaProduk}>
                                {k.namaProduk} ({formatRupiah(k.hargaSatuan)}/{k.satuanHitung})
                              </option>
                            ))}
                          </select>
                        )}
                        <div className="inline-flex items-center border border-slate-300 rounded-md overflow-hidden bg-white text-[11px]">
                          <button
                            type="button"
                            onClick={() => updateLine(line.tempId, { unitUkuran: 'm' })}
                            className={`px-2 py-0.5 font-medium ${line.unitUkuran === 'm' ? 'bg-[#1E56A0] text-white' : 'text-slate-600'}`}
                          >
                            Meter
                          </button>
                          <button
                            type="button"
                            onClick={() => updateLine(line.tempId, { unitUkuran: 'cm' })}
                            className={`px-2 py-0.5 font-medium ${line.unitUkuran === 'cm' ? 'bg-[#1E56A0] text-white' : 'text-slate-600'}`}
                          >
                            cm
                          </button>
                        </div>
                      </div>
                      {lines.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setLines((prev) => prev.filter((x) => x.tempId !== line.tempId))}
                          className="text-red-700 hover:underline text-[11px] font-medium"
                        >
                          Hapus item
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
                      <div className="col-span-2">
                        <label className="block text-[11px] text-slate-600 mb-1">Nama Produk</label>
                        <input
                          list="katalog-presets"
                          required
                          value={line.namaProduk}
                          onChange={(e) => handleSelectProductPreset(line.tempId, e.target.value)}
                          placeholder="Pilih / ketik produk"
                          className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-md"
                        />
                      </div>
                      <div className="col-span-2">
                        <label className="block text-[11px] text-slate-600 mb-1">Jenis Bahan</label>
                        <input
                          type="text"
                          value={line.bahan}
                          onChange={(e) => updateLine(line.tempId, { bahan: e.target.value })}
                          placeholder="Flexi 280 / Art Carton"
                          className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-md"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-600 mb-1">P ({line.unitUkuran})</label>
                        <input
                          type="number"
                          step={line.unitUkuran === 'cm' ? '1' : '0.01'}
                          min="0"
                          value={line.panjang}
                          onChange={(e) => updateLine(line.tempId, { panjang: Number(e.target.value) })}
                          className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-md text-right"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-600 mb-1">L ({line.unitUkuran})</label>
                        <input
                          type="number"
                          step={line.unitUkuran === 'cm' ? '1' : '0.01'}
                          min="0"
                          value={line.lebar}
                          onChange={(e) => updateLine(line.tempId, { lebar: Number(e.target.value) })}
                          className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-md text-right"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-600 mb-1">Qty</label>
                        <input
                          type="number"
                          min="1"
                          required
                          value={line.jumlah}
                          onChange={(e) => updateLine(line.tempId, { jumlah: Number(e.target.value) })}
                          className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-md text-right"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-600 mb-1">Harga Satuan</label>
                        <input
                          type="number"
                          min="0"
                          required
                          value={line.hargaSatuan}
                          onChange={(e) => updateLine(line.tempId, { hargaSatuan: Number(e.target.value) })}
                          className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-md text-right"
                        />
                      </div>
                      <div className="col-span-2">
                        <label className="block text-[11px] text-slate-600 mb-1">Finishing</label>
                        <input
                          type="text"
                          value={line.finishing}
                          onChange={(e) => updateLine(line.tempId, { finishing: e.target.value })}
                          placeholder="Mata ayam / potong / laminasi"
                          className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-md"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-600 mb-1">Biaya Finishing</label>
                        <input
                          type="number"
                          min="0"
                          value={line.biayaFinishing}
                          onChange={(e) => updateLine(line.tempId, { biayaFinishing: Number(e.target.value) })}
                          className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-md text-right"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-600 mb-1">Biaya Desain</label>
                        <input
                          type="number"
                          min="0"
                          value={line.desain}
                          onChange={(e) => updateLine(line.tempId, { desain: Number(e.target.value) })}
                          className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-md text-right"
                        />
                      </div>
                      <div className="col-span-2 sm:col-span-4 flex items-end justify-end gap-5 text-right">
                        <div>
                          <div className="text-[11px] text-slate-500">Total m²</div>
                          <div className="font-semibold text-slate-900 tabular-nums">
                            {calc.totalM2.toFixed(2)} m²
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] text-slate-500">Sub Total</div>
                          <div className="text-sm font-bold text-[#1E56A0] tabular-nums">
                            {formatRupiah(calc.subTotal)}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-200">
            <div className="space-y-0.5 text-sm text-slate-700">
              <div>
                Total Order ({lines.length} item):{' '}
                <span className="font-bold text-slate-900 tabular-nums">
                  {formatRupiah(draftGrandTotal)}
                </span>
              </div>
              {!editingId && (
                <div className="text-[11px] text-slate-500 tabular-nums">
                  {draftPaymentPreview.paid > 0
                    ? `Masuk Kas Harian otomatis: ${formatRupiah(draftPaymentPreview.paid)}`
                    : 'Belum masuk Kas Harian'}
                  {draftPaymentPreview.piutang > 0
                    ? ` · Sisa piutang: ${formatRupiah(draftPaymentPreview.piutang)}`
                    : ''}
                </div>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-5 py-2 text-xs font-semibold text-white bg-[#1E56A0] hover:bg-[#163F77] rounded-lg"
              >
                {editingId ? 'Simpan Perubahan' : 'Simpan Order'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Orders Table */}
      <div className="bg-white border border-[#E2E6EC] rounded-xl overflow-hidden">
        <div className="overflow-x-auto thin-scroll">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <th className="px-3.5 py-3 text-left font-semibold whitespace-nowrap">No. Nota</th>
                <th className="px-3 py-3 text-left font-semibold whitespace-nowrap">Tanggal</th>
                <th className="px-3 py-3 text-left font-semibold whitespace-nowrap">Customer / Platform</th>
                <th className="px-3 py-3 text-left font-semibold whitespace-nowrap">Produk &amp; Bahan</th>
                <th className="px-3 py-3 text-right font-semibold whitespace-nowrap">m² / Qty</th>
                <th className="px-3 py-3 text-right font-semibold whitespace-nowrap">Sub Total</th>
                <th className="px-3 py-3 text-left font-semibold whitespace-nowrap">Bayar &amp; Status</th>
                <th className="px-3.5 py-3 text-right font-semibold whitespace-nowrap">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-slate-500">
                    Belum ada transaksi penjualan digital yang cocok. Klik <strong>Tambah Transaksi</strong> untuk mencatat order baru.
                  </td>
                </tr>
              ) : (
                filteredItems.map((it) => {
                  const isPaid = it.metodeBayar.startsWith('Lunas');
                  const isUnpaid = it.metodeBayar === 'Belum Lunas';
                  const { piutang } = getOrderPaidAndPiutang(it);
                  return (
                    <tr key={it.id} className="hover:bg-slate-50/70">
                      <td className="px-3.5 py-3 whitespace-nowrap">
                        <div className="font-semibold text-slate-900 tabular-nums">{it.noNota}</div>
                        <div className="text-[11px] text-slate-400">Baris #{it.sheetRow || '-'}</div>
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap text-slate-700 tabular-nums">
                        {formatDateId(it.tanggal)}
                      </td>
                      <td className="px-3 py-3">
                        <div className="font-semibold text-slate-900 whitespace-nowrap">{it.namaCustomer}</div>
                        <div className="text-[11px] text-slate-500 whitespace-nowrap">
                          {it.platform} {it.noTelepon ? `· ${it.noTelepon}` : ''}
                        </div>
                      </td>
                      <td className="px-3 py-3 min-w-[200px]">
                        <div className="font-medium text-slate-900">{it.namaProduk}</div>
                        <div className="text-[11px] text-slate-500">
                          {it.bahan}
                          {it.finishing ? ` · ${it.finishing}` : ''}
                        </div>
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums whitespace-nowrap">
                        <div className="text-slate-900">{it.totalM2 > 0 ? `${it.totalM2.toFixed(2)} m²` : '-'}</div>
                        <div className="text-[11px] text-slate-500">Qty {it.jumlah}</div>
                      </td>
                      <td className="px-3 py-3 text-right font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                        <div>{formatRupiah(it.subTotal)}</div>
                        {(it.desain > 0 || it.biayaFinishing > 0) && (
                          <div className="text-[11px] font-normal text-slate-500">
                            incl. fin/desain
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <div className={`font-semibold ${isPaid ? 'text-emerald-700' : isUnpaid ? 'text-red-700' : 'text-amber-700'}`}>
                          {it.metodeBayar}
                        </div>
                        {piutang > 0 ? (
                          <div className="text-[11px] font-medium text-amber-800 tabular-nums">
                            Sisa {formatRupiah(piutang)}
                          </div>
                        ) : (
                          <div className="text-[11px] text-slate-500">{it.status}</div>
                        )}
                        <div className="mt-1">
                          <select
                            aria-label={`Status produksi ${it.noNota}`}
                            value={it.statusProduksi || 'Antri'}
                            onChange={(e) =>
                              onUpdateItem({
                                ...it,
                                statusProduksi: e.target.value as ProductionStatus,
                              })
                            }
                            className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border cursor-pointer ${
                              PRODUCTION_COLOR[it.statusProduksi || 'Antri']
                            }`}
                          >
                            {PRODUCTION_STATUSES.map((st) => (
                              <option key={st} value={st}>{st}</option>
                            ))}
                          </select>
                        </div>
                      </td>
                      <td className="px-3.5 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          {piutang > 0 && (
                            <button
                              type="button"
                              onClick={() => openSettleModal(it)}
                              title="Lunasi sisa piutang & catat ke Kas Harian"
                              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-md mr-0.5"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Lunasi
                            </button>
                          )}
                          <a
                            href={buildWhatsAppNotaUrl(it, store)}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Kirim Nota ke WhatsApp Customer"
                            className="p-1.5 text-emerald-700 hover:bg-emerald-50 rounded-md"
                          >
                            <MessageCircle className="w-4 h-4" />
                          </a>
                          <button
                            type="button"
                            onClick={() => onPrintNota(it)}
                            title="Cetak Nota / Export PDF / Struk Thermal"
                            className="p-1.5 text-[#1E56A0] hover:bg-blue-50 rounded-md"
                          >
                            <Printer className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditForm(it)}
                            title="Edit Order"
                            className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-md"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteItem(it)}
                            title={`Hapus pesanan & baris #${it.sheetRow || ''} di Google Sheets`}
                            className="p-1.5 text-red-700 hover:bg-red-50 rounded-md"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
            {filteredItems.length > 0 && (
              <tfoot>
                <tr className="bg-slate-50 border-t border-slate-200 font-semibold text-slate-900">
                  <td colSpan={4} className="px-3.5 py-3">
                    Total ({filteredItems.length} baris order)
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums">
                    {totalM2Sum.toFixed(2)} m²
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums">
                    {formatRupiah(totalNominalSum)}
                  </td>
                  <td colSpan={2} />
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {/* Lunasi Piutang Modal */}
      {settlingNota && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setSettlingNota(null)}
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-xl border border-slate-200 max-w-sm w-full p-5 space-y-4 shadow-xl"
          >
            <div>
              <h3 className="text-sm font-bold text-slate-900">Pelunasan Nota {settlingNota.noNota}</h3>
              <p className="text-xs text-slate-600 mt-1">
                Customer: <strong>{settlingNota.namaCustomer}</strong>
              </p>
              <div className="mt-3 bg-amber-50 border border-amber-200 rounded-lg px-3.5 py-2.5 text-xs flex items-center justify-between">
                <span className="text-amber-900">Sisa Piutang Dibayar</span>
                <span className="font-bold text-amber-900 text-sm tabular-nums">
                  {formatRupiah(settlingNota.sisa)}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mt-2">
                Nominal sisa akan otomatis dicatat masuk ke Kas Harian dan status nota menjadi Lunas.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  onLunasiNota(settlingNota.noNota, 'Lunas Cash');
                  setSettlingNota(null);
                }}
                className="py-2.5 px-3 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg"
              >
                Lunas Cash
              </button>
              <button
                type="button"
                onClick={() => {
                  onLunasiNota(settlingNota.noNota, 'Lunas Transfer');
                  setSettlingNota(null);
                }}
                className="py-2.5 px-3 text-xs font-semibold text-white bg-[#1E56A0] hover:bg-[#163F77] rounded-lg"
              >
                Lunas Transfer
              </button>
            </div>

            <button
              type="button"
              onClick={() => setSettlingNota(null)}
              className="w-full py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
            >
              Batal
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
