import { useEffect, useState, type FormEvent } from 'react';
import { FileDown, MessageCircle, Printer, QrCode, X } from 'lucide-react';
import { BrandSocialLinks } from '../BrandSocialLinks';
import { LOGO_URL, QRIS_URL, STORE_INFO } from '../../lib/brand';
import { exportOrderInvoicePdf } from '../../lib/pdfExport';
import {
  buildWhatsAppNotaUrl,
  calcHppTotal,
  formatM2,
  formatRupiah,
  getOrderLineItems,
  getOrderPaymentState,
} from '../../lib/formulas';
import {
  LIMITS,
  type FixedExpense,
  type FixedExpenseInput,
  type HppInput,
  type HppItem,
  type MachineAsset,
  type MachineInput,
  type OrderRecord,
} from '../../lib/types';

/* ---------- HPP Modal (Bahan / ATK) ---------- */
interface HppModalProps {
  open: boolean;
  variant: 'bahan' | 'atk';
  defaultDate: string;
  editingItem: HppItem | null;
  onClose: () => void;
  onSubmit: (input: HppInput) => Promise<void>;
}

export function HppModal({
  open,
  variant,
  defaultDate,
  editingItem,
  onClose,
  onSubmit,
}: HppModalProps) {
  const [tanggal, setTanggal] = useState(defaultDate);
  const [namaBarang, setNamaBarang] = useState('');
  const [jumlah, setJumlah] = useState('1');
  const [harga, setHarga] = useState('0');
  const [keterangan, setKeterangan] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editingItem) {
      setTanggal(editingItem.tanggal);
      setNamaBarang(editingItem.namaBarang);
      setJumlah(String(editingItem.jumlah || 1));
      setHarga(String(editingItem.harga || 0));
      setKeterangan(editingItem.keterangan);
    } else {
      setTanggal(defaultDate);
      setNamaBarang('');
      setJumlah('1');
      setHarga('0');
      setKeterangan('');
    }
  }, [open, editingItem, defaultDate]);

  if (!open) return null;

  const isBahan = variant === 'bahan';
  const total = calcHppTotal(Number(jumlah), Number(harga));

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!namaBarang.trim()) {
      setError('Nama barang wajib diisi.');
      return;
    }
    setSubmitting(true);
    try {
      await onSubmit({
        tanggal,
        namaBarang,
        jumlah: Number(jumlah) || 0,
        harga: Number(harga) || 0,
        keterangan,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan data.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        className="bg-white border border-slate-200 rounded-lg w-full max-w-md overflow-hidden shadow-xl"
      >
        <div
          className={`px-5 py-4 text-white flex items-center justify-between ${
            isBahan ? 'bg-[#b45309]' : 'bg-[#7c2d12]'
          }`}
        >
          <h2 className="text-base font-semibold">
            {editingItem ? 'Edit' : 'Input'} {isBahan ? 'HPP Bahan' : 'HPP ATK'}
          </h2>
          <button type="button" onClick={onClose} className="p-1.5 rounded hover:bg-white/10">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="p-3 text-xs text-red-800 bg-red-50 border border-red-200 rounded-md">
              {error}
            </div>
          )}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Tanggal</label>
            <input
              type="date"
              required
              value={tanggal}
              onChange={(e) => setTanggal(e.target.value)}
              className="w-full px-3 py-1.5 text-sm font-mono border border-slate-200 rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Nama Barang</label>
            <input
              type="text"
              required
              maxLength={LIMITS.maxProduct}
              value={namaBarang}
              onChange={(e) => setNamaBarang(e.target.value)}
              placeholder={isBahan ? 'Mis. Tinta Allwin Cyan 5L' : 'Mis. Kertas HVS A4 80gr'}
              className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-md"
            />
          </div>
          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Jumlah</label>
              <input
                type="number"
                min="0"
                step="any"
                value={jumlah}
                onChange={(e) => setJumlah(e.target.value)}
                className="w-full px-3 py-1.5 text-sm font-mono tabular-nums border border-slate-200 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Harga (Rp)</label>
              <input
                type="number"
                min="0"
                value={harga}
                onChange={(e) => setHarga(e.target.value)}
                className="w-full px-3 py-1.5 text-sm font-mono tabular-nums border border-slate-200 rounded-md"
              />
            </div>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-md p-3 flex items-center justify-between text-xs">
            <span className="text-slate-500">TOTAL (Jumlah × Harga)</span>
            <span className="font-mono tabular-nums font-semibold text-sm text-slate-900">
              {formatRupiah(total)}
            </span>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Keterangan</label>
            <input
              type="text"
              maxLength={LIMITS.maxNotes}
              value={keterangan}
              onChange={(e) => setKeterangan(e.target.value)}
              placeholder="Supplier / nomor nota belanja..."
              className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-md"
            />
          </div>
          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className={`px-4 py-2 text-xs font-medium text-white rounded-md disabled:opacity-60 ${
                isBahan ? 'bg-amber-700 hover:bg-amber-800' : 'bg-[#7c2d12] hover:bg-[#63240e]'
              }`}
            >
              {submitting ? 'Menyimpan...' : 'Simpan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ---------- Machine Asset Modal ---------- */
interface MachineModalProps {
  open: boolean;
  editingMachine: MachineAsset | null;
  nextSortOrder: number;
  onClose: () => void;
  onSubmit: (input: MachineInput) => Promise<void>;
}

export function MachineModal({
  open,
  editingMachine,
  nextSortOrder,
  onClose,
  onSubmit,
}: MachineModalProps) {
  const [unitMesin, setUnitMesin] = useState('');
  const [harga, setHarga] = useState('0');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editingMachine) {
      setUnitMesin(editingMachine.unitMesin);
      setHarga(String(editingMachine.harga || 0));
    } else {
      setUnitMesin('');
      setHarga('0');
    }
  }, [open, editingMachine]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!unitMesin.trim()) return;
    setSubmitting(true);
    try {
      await onSubmit({
        unitMesin,
        harga: Number(harga) || 0,
        sortOrder: editingMachine ? editingMachine.sortOrder : nextSortOrder,
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        className="bg-white border border-slate-200 rounded-lg w-full max-w-md overflow-hidden shadow-xl"
      >
        <div className="px-5 py-4 bg-[#334155] text-white flex items-center justify-between">
          <h2 className="text-base font-semibold">
            {editingMachine ? 'Edit Unit Mesin' : 'Tambah Unit Mesin'}
          </h2>
          <button type="button" onClick={onClose} className="p-1.5 rounded hover:bg-white/10">
            <X className="w-4 h-4" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Unit Mesin</label>
            <input
              type="text"
              required
              maxLength={LIMITS.maxMachineName}
              value={unitMesin}
              onChange={(e) => setUnitMesin(e.target.value)}
              placeholder="Mis. ALLWIN C4"
              className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Harga Aset (Rp)</label>
            <input
              type="number"
              min="0"
              required
              value={harga}
              onChange={(e) => setHarga(e.target.value)}
              className="w-full px-3 py-1.5 text-sm font-mono tabular-nums border border-slate-200 rounded-md"
            />
          </div>
          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-xs font-medium text-white bg-slate-800 rounded-md hover:bg-slate-900 disabled:opacity-60"
            >
              {submitting ? 'Menyimpan...' : 'Simpan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ---------- Fixed Expense Modal ---------- */
interface ExpenseModalProps {
  open: boolean;
  editingExpense: FixedExpense | null;
  nextSortOrder: number;
  onClose: () => void;
  onSubmit: (input: FixedExpenseInput) => Promise<void>;
}

export function ExpenseModal({
  open,
  editingExpense,
  nextSortOrder,
  onClose,
  onSubmit,
}: ExpenseModalProps) {
  const [nama, setNama] = useState('');
  const [jumlah, setJumlah] = useState('0');
  const [keterangan, setKeterangan] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editingExpense) {
      setNama(editingExpense.nama);
      setJumlah(String(editingExpense.jumlah || 0));
      setKeterangan(editingExpense.keterangan);
    } else {
      setNama('');
      setJumlah('0');
      setKeterangan('');
    }
  }, [open, editingExpense]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!nama.trim()) return;
    setSubmitting(true);
    try {
      await onSubmit({
        nama,
        jumlah: Number(jumlah) || 0,
        keterangan,
        sortOrder: editingExpense ? editingExpense.sortOrder : nextSortOrder,
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        className="bg-white border border-slate-200 rounded-lg w-full max-w-md overflow-hidden shadow-xl"
      >
        <div className="px-5 py-4 bg-[#0f172a] text-white flex items-center justify-between">
          <h2 className="text-base font-semibold">
            {editingExpense ? 'Edit Pos Beban Tetap' : 'Tambah Pos Beban Tetap'}
          </h2>
          <button type="button" onClick={onClose} className="p-1.5 rounded hover:bg-white/10">
            <X className="w-4 h-4" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Nama Beban</label>
            <input
              type="text"
              required
              maxLength={LIMITS.maxExpenseName}
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              placeholder="Mis. Gaji Karyawan"
              className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Jumlah (Rp)</label>
            <input
              type="number"
              min="0"
              required
              value={jumlah}
              onChange={(e) => setJumlah(e.target.value)}
              className="w-full px-3 py-1.5 text-sm font-mono tabular-nums border border-slate-200 rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Keterangan</label>
            <input
              type="text"
              maxLength={LIMITS.maxExpenseNotes}
              value={keterangan}
              onChange={(e) => setKeterangan(e.target.value)}
              placeholder="Mis. 50000000 / 12"
              className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-md"
            />
          </div>
          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 disabled:opacity-60"
            >
              {submitting ? 'Menyimpan...' : 'Simpan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ---------- Confirm Delete Modal ---------- */
interface ConfirmDeleteModalProps {
  open: boolean;
  title: string;
  description: string;
  onCancel: () => void;
  onConfirm: () => Promise<void>;
}

export function ConfirmDeleteModal({
  open,
  title,
  description,
  onCancel,
  onConfirm,
}: ConfirmDeleteModalProps) {
  const [busy, setBusy] = useState(false);
  if (!open) return null;

  const handleConfirm = async () => {
    setBusy(true);
    try {
      await onConfirm();
      onCancel();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4">
      <div
        role="alertdialog"
        aria-modal="true"
        className="bg-white border border-slate-200 rounded-lg max-w-sm w-full p-5 shadow-xl"
      >
        <h2 className="text-base font-semibold text-slate-900">{title}</h2>
        <p className="mt-1.5 text-sm text-slate-600">{description}</p>
        <div className="mt-5 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={handleConfirm}
            className="px-3.5 py-2 text-xs font-medium text-white bg-red-700 rounded-md hover:bg-red-800 disabled:opacity-60"
          >
            {busy ? 'Menghapus...' : 'Hapus'}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------- Printable Order Receipt Modal ---------- */
export interface StoreProfileDisplay {
  name: string;
  address: string;
  phoneDisplay: string;
  bankAccountLine: string;
  notaDisclaimer: string;
}

interface ReceiptModalProps {
  order: OrderRecord | null;
  storeProfile?: StoreProfileDisplay;
  onClose: () => void;
  onOpenQris?: () => void;
}

export function ReceiptModal({ order, storeProfile, onClose, onOpenQris }: ReceiptModalProps) {
  const [paperMode, setPaperMode] = useState<'invoice' | 'thermal80' | 'thermal58'>('invoice');

  useEffect(() => {
    if (!order) return;
    document.body.classList.add('printing-nota');
    return () => {
      document.body.classList.remove('printing-nota');
    };
  }, [order]);

  if (!order) return null;

  const store: StoreProfileDisplay = storeProfile ?? {
    name: STORE_INFO.name,
    address: STORE_INFO.address,
    phoneDisplay: STORE_INFO.phoneDisplay,
    bankAccountLine: STORE_INFO.bankAccountLine,
    notaDisclaimer: STORE_INFO.notaDisclaimer,
  };

  const lineItems = getOrderLineItems(order);
  const totalVolume = lineItems.reduce((s, it) => s + (it.totalM2 || 0), 0);
  const totalCetak = lineItems.reduce((s, it) => s + (it.total || 0), 0);
  const totalFinishing = lineItems.reduce((s, it) => s + (it.finishing || 0), 0);
  const totalDesain = lineItems.reduce((s, it) => s + (it.desain || 0), 0);
  const grandTotal = lineItems.reduce((s, it) => s + (it.subTotal || 0), 0);
  const payState = getOrderPaymentState({ ...order, subTotal: grandTotal });
  const waUrl = buildWhatsAppNotaUrl({ ...order, subTotal: grandTotal });

  const isThermal = paperMode === 'thermal80' || paperMode === 'thermal58';
  const isThermal58 = paperMode === 'thermal58';

  const handleDownloadPdf = () => {
    exportOrderInvoicePdf(
      { ...order, subTotal: grandTotal },
      store
    );
  };

  return (
    <div
      id="nota-print-root"
      className="fixed inset-0 z-[60] bg-slate-900/60 backdrop-blur-[1px] flex items-center justify-center p-4 overflow-y-auto nota-overlay-bg"
    >
      <div
        id="printable-nota"
        className={`bg-white border border-slate-200 rounded-lg w-full overflow-hidden shadow-2xl my-auto transition-all ${
          paperMode === 'thermal58'
            ? 'max-w-[260px] nota-thermal-58'
            : paperMode === 'thermal80'
              ? 'max-w-[340px] nota-thermal'
              : 'max-w-2xl'
        }`}
      >
        {/* Top control bar (hidden on print) */}
        <div className="px-5 py-3 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2 no-print">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-sm font-semibold text-slate-900">
              Nota {order.noNota}
            </h2>
            <div className="flex items-center gap-1 bg-slate-200/70 p-0.5 rounded-md">
              <button
                type="button"
                onClick={() => setPaperMode('invoice')}
                className={`px-2 py-1 text-xs font-medium rounded whitespace-nowrap transition-colors ${
                  paperMode === 'invoice'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                A4
              </button>
              <button
                type="button"
                onClick={() => setPaperMode('thermal80')}
                className={`px-2 py-1 text-xs font-medium rounded whitespace-nowrap transition-colors ${
                  paperMode === 'thermal80'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                80mm
              </button>
              <button
                type="button"
                onClick={() => setPaperMode('thermal58')}
                className={`px-2 py-1 text-xs font-medium rounded whitespace-nowrap transition-colors ${
                  paperMode === 'thermal58'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                58mm
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pratinjau nota"
            className="p-1 rounded hover:bg-slate-200/70 transition-colors"
          >
            <X className="w-4 h-4 text-slate-600" />
          </button>
        </div>

        {/* Printable Document Body */}
        {paperMode === 'invoice' ? (
          <div className="p-6 sm:p-8 text-sm space-y-5 bg-white nota-body-paper">
            {/* Store & Invoice Header */}
            <div className="border-b-2 border-slate-900 pb-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-col items-start">
                  <img
                    src={LOGO_URL}
                    alt={store.name}
                    className="h-9 w-auto object-contain"
                  />
                </div>
                <p className="text-[11px] text-slate-600 leading-snug pt-0.5">
                  {store.address}
                  <br />
                  Telp./WA{' '}
                  <span className="font-mono text-slate-700">{store.phoneDisplay}</span>
                </p>
                <div className="pt-0.5">
                  <BrandSocialLinks variant="nota" />
                </div>
              </div>
              <div className="sm:text-right text-xs space-y-0.5 shrink-0">
                <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  Nota Penjualan
                </p>
                <p className="font-mono text-sm font-bold text-slate-900">{order.noNota}</p>
                <p className="font-mono text-slate-600">Tanggal: {order.tanggal}</p>
              </div>
            </div>

            {/* Customer Meta */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-slate-50/70 border border-slate-200 rounded-md p-3.5">
              <div className="space-y-0.5">
                <span className="text-slate-500 block">Kepada Yth.</span>
                <span className="text-sm font-semibold text-slate-900">
                  {order.namaCustomer}
                </span>
                <span className="font-mono text-slate-600 block">
                  Telp: {order.noTelepon || '-'}
                </span>
              </div>
              <div className="sm:text-right space-y-0.5">
                <span className="text-slate-500 block">Platform · Status</span>
                <span className="font-medium text-slate-900 block">
                  {order.platform} · {order.status}
                </span>
                <span className="text-slate-600 block">
                  Jumlah Item: <strong className="font-mono">{lineItems.length}</strong> produk
                </span>
              </div>
            </div>

            {/* Itemized Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-900 text-white font-semibold">
                    <th className="py-2 px-2.5 w-8 text-center">No</th>
                    <th className="py-2 px-2.5">Produk &amp; Bahan</th>
                    <th className="py-2 px-2.5 text-right">Ukuran / Qty</th>
                    <th className="py-2 px-2.5 text-right">Harga</th>
                    <th className="py-2 px-2.5 text-right">Fin + Desain</th>
                    <th className="py-2 px-2.5 text-right">Subtotal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 border-b border-slate-300">
                  {lineItems.map((it, idx) => (
                    <tr key={`${it.namaProduk}-${idx}`}>
                      <td className="py-2.5 px-2.5 text-center font-mono text-slate-500 align-top">
                        {idx + 1}
                      </td>
                      <td className="py-2.5 px-2.5 align-top">
                        <p className="font-medium text-slate-900">{it.namaProduk}</p>
                        {it.bahan && (
                          <p className="text-[11px] text-slate-500 mt-0.5">Bahan: {it.bahan}</p>
                        )}
                      </td>
                      <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-slate-700 align-top whitespace-nowrap">
                        {it.totalM2 > 0 ? (
                          <>
                            <span>
                              {it.panjang}×{it.lebar}m × {it.jumlah}
                            </span>
                            <span className="block text-[11px] text-slate-500">
                              {formatM2(it.totalM2)} m²
                            </span>
                          </>
                        ) : (
                          <span>{it.jumlah} pcs</span>
                        )}
                      </td>
                      <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-slate-700 align-top whitespace-nowrap">
                        {formatRupiah(it.harga)}
                      </td>
                      <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-slate-600 align-top whitespace-nowrap">
                        {formatRupiah((it.finishing || 0) + (it.desain || 0))}
                      </td>
                      <td className="py-2.5 px-2.5 text-right font-mono tabular-nums font-semibold text-slate-900 align-top whitespace-nowrap">
                        {formatRupiah(it.subTotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Totals & Notes */}
            <div className="flex flex-col sm:flex-row justify-between gap-4 pt-1">
              <div className="text-xs text-slate-600 max-w-xs space-y-1">
                <p className="font-semibold text-slate-800">Catatan:</p>
                <p>{order.keterangan || `Terima kasih atas kepercayaan Anda mencetak di ${store.name}.`}</p>
                {totalVolume > 0 && (
                  <p className="font-mono text-slate-500 pt-1">
                    Total Volume Cetak: {formatM2(totalVolume)} m²
                  </p>
                )}
              </div>

              <div className="w-full sm:w-64 space-y-1.5 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Total Cetak</span>
                  <span className="font-mono tabular-nums">{formatRupiah(totalCetak)}</span>
                </div>
                {totalFinishing > 0 && (
                  <div className="flex justify-between text-slate-600">
                    <span>Total Finishing</span>
                    <span className="font-mono tabular-nums">{formatRupiah(totalFinishing)}</span>
                  </div>
                )}
                {totalDesain > 0 && (
                  <div className="flex justify-between text-slate-600">
                    <span>Total Desain</span>
                    <span className="font-mono tabular-nums">{formatRupiah(totalDesain)}</span>
                  </div>
                )}
                <div className="pt-2 mt-1 border-t-2 border-slate-900 flex justify-between items-baseline">
                  <span className="text-sm font-bold text-slate-900">TOTAL</span>
                  <span className="font-mono tabular-nums text-lg font-bold text-blue-900">
                    {formatRupiah(grandTotal)}
                  </span>
                </div>
                {payState.isUnpaid && (
                  <>
                    <div className="flex justify-between text-slate-600 pt-1">
                      <span>Dibayar / DP</span>
                      <span className="font-mono tabular-nums">
                        {formatRupiah(payState.jumlahBayar)}
                      </span>
                    </div>
                    <div className="flex justify-between font-bold text-red-700">
                      <span>Sisa Tagihan</span>
                      <span className="font-mono tabular-nums">
                        {formatRupiah(payState.sisaTagihan)}
                      </span>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Payment Information: Bank Transfer + QRIS */}
            <div className="bg-slate-50/70 border border-slate-200 rounded-md p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1 text-xs">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Informasi Pembayaran
                </p>
                <p className="font-semibold text-slate-900">
                  {store.bankAccountLine}
                </p>
                <p className="text-[11px] text-slate-600">
                  Atau scan QRIS {store.name} (NMID: {STORE_INFO.qrisNmid})
                </p>
                {onOpenQris && (
                  <button
                    type="button"
                    onClick={onOpenQris}
                    className="no-print mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-blue-900 hover:underline"
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    <span>Buka Link Pembayaran QRIS</span>
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={onOpenQris}
                title="Klik untuk perbesar QRIS"
                className="shrink-0 self-start sm:self-center bg-white border border-slate-200 rounded p-1 hover:border-blue-900 transition-colors cursor-pointer"
              >
                <img
                  src={QRIS_URL}
                  alt="QRIS Danish Printcopy"
                  className="w-16 h-20 object-contain"
                />
              </button>
            </div>

            {/* Attention Disclaimer */}
            <div className="bg-amber-50 border border-amber-200 rounded-md px-3.5 py-2 text-[11px] text-amber-900 leading-snug">
              <strong>{store.notaDisclaimer}</strong>
            </div>

            {/* Signatures */}
            <div className="pt-4 grid grid-cols-2 gap-8 text-center text-xs text-slate-600">
              <div>
                <p>Penerima,</p>
                <div className="h-12" />
                <p className="border-t border-slate-300 pt-1 mx-6">( {order.namaCustomer} )</p>
              </div>
              <div>
                <p>Hormat Kami,</p>
                <div className="h-12" />
                <p className="border-t border-slate-300 pt-1 mx-6 font-medium text-slate-800">
                  {store.name}
                </p>
              </div>
            </div>
          </div>
        ) : (
          /* Thermal 80mm / 58mm Receipt Layout */
          <div
            className={`font-mono text-slate-900 bg-white nota-body-paper ${
              isThermal58 ? 'p-3 text-[9.5px] space-y-2' : 'p-5 text-[11px] space-y-3'
            }`}
          >
            <div className="text-center border-b border-dashed border-slate-400 pb-2 space-y-0.5">
              <img
                src={LOGO_URL}
                alt={store.name}
                className={`${isThermal58 ? 'h-5' : 'h-7'} w-auto mx-auto object-contain`}
              />
              <p className={`${isThermal58 ? 'text-[8px]' : 'text-[9.5px]'} text-slate-600 leading-tight`}>
                {store.address}
              </p>
              <p className="text-[9.5px] text-slate-600">
                Telp./WA {store.phoneDisplay}
              </p>
              <p className="text-[9.5px] text-slate-600">
                IG &amp; TikTok: {STORE_INFO.instagramHandle}
              </p>
            </div>

            <div className="space-y-0.5 border-b border-dashed border-slate-400 pb-2 text-[10px]">
              <div className="flex justify-between">
                <span>Nota: {order.noNota}</span>
                <span>{order.tanggal}</span>
              </div>
              <div className="flex justify-between">
                <span className="truncate pr-2">Cust: {order.namaCustomer}</span>
                <span>{order.status}</span>
              </div>
              <div>
                <span>Telp: {order.noTelepon || '-'}</span>
              </div>
            </div>

            <div className="space-y-2 border-b border-dashed border-slate-400 pb-2.5">
              {lineItems.map((it, idx) => (
                <div key={`${it.namaProduk}-${idx}`} className="space-y-0.5">
                  <div className="flex justify-between font-semibold">
                    <span className="pr-2">{it.namaProduk}</span>
                    <span className="tabular-nums shrink-0">{formatRupiah(it.subTotal)}</span>
                  </div>
                  <div className="text-[10px] text-slate-600">
                    {it.bahan ? `${it.bahan} · ` : ''}
                    {it.totalM2 > 0
                      ? `${it.panjang}×${it.lebar}m × ${it.jumlah} (${formatM2(it.totalM2)}m²)`
                      : `${it.jumlah} pcs`}{' '}
                    × {formatRupiah(it.harga)}
                  </div>
                  {(it.finishing > 0 || it.desain > 0) && (
                    <div className="text-[10px] text-slate-600">
                      {it.finishing > 0 ? `Fin ${formatRupiah(it.finishing)}` : ''}
                      {it.finishing > 0 && it.desain > 0 ? ' · ' : ''}
                      {it.desain > 0 ? `Desain ${formatRupiah(it.desain)}` : ''}
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="space-y-1 text-[11px]">
              <div className="flex justify-between text-slate-600">
                <span>Total Cetak</span>
                <span className="tabular-nums">{formatRupiah(totalCetak)}</span>
              </div>
              {totalFinishing > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>Finishing</span>
                  <span className="tabular-nums">{formatRupiah(totalFinishing)}</span>
                </div>
              )}
              {totalDesain > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>Desain</span>
                  <span className="tabular-nums">{formatRupiah(totalDesain)}</span>
                </div>
              )}
              <div className="flex justify-between text-xs font-bold pt-1.5 border-t border-slate-900">
                <span>TOTAL</span>
                <span className="tabular-nums">{formatRupiah(grandTotal)}</span>
              </div>
              {payState.isUnpaid && (
                <>
                  <div className="flex justify-between text-[11px] text-slate-700">
                    <span>Dibayar/DP</span>
                    <span className="tabular-nums">{formatRupiah(payState.jumlahBayar)}</span>
                  </div>
                  <div className="flex justify-between text-[11px] font-bold">
                    <span>SISA</span>
                    <span className="tabular-nums">{formatRupiah(payState.sisaTagihan)}</span>
                  </div>
                </>
              )}
            </div>

            {order.keterangan && (
              <p className="text-[10px] text-slate-600 pt-1">Ket: {order.keterangan}</p>
            )}

            <div className="text-center pt-2 border-t border-dashed border-slate-400 text-[9.5px] text-slate-700 space-y-1.5">
              <p className="font-semibold leading-tight">{store.bankAccountLine}</p>
              <p className="text-slate-600 leading-tight border border-dashed border-slate-400 rounded p-1.5">
                {store.notaDisclaimer}
              </p>
              <p className="text-slate-600">Terima kasih atas kunjungan Anda!</p>
            </div>
          </div>
        )}

        {/* Footer action bar (hidden on print) */}
        <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 no-print">
          <div className="flex flex-wrap items-center gap-2">
            {waUrl && (
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-emerald-700 rounded-md hover:bg-emerald-800 whitespace-nowrap transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>Kirim WhatsApp</span>
              </a>
            )}
            {onOpenQris && (
              <button
                type="button"
                onClick={onOpenQris}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-gradient-to-r from-[#1e3a8a] to-[#b31e82] rounded-md hover:opacity-95 whitespace-nowrap transition-opacity cursor-pointer"
              >
                <QrCode className="w-3.5 h-3.5" />
                <span>Bayar QRIS</span>
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-100"
            >
              Tutup
            </button>
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-900 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 whitespace-nowrap transition-colors"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>PDF A4</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium text-white bg-blue-900 rounded-md hover:bg-blue-800 whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{isThermal ? `Cetak ${isThermal58 ? '58mm' : '80mm'}` : 'Cetak Nota'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
