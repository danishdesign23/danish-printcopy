import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { formatRupiah } from '../../lib/formulas';
import { LIMITS, type CashEntry, type CashInput } from '../../lib/types';

interface CashModalProps {
  open: boolean;
  defaultDate: string;
  editingEntry: CashEntry | null;
  onClose: () => void;
  onSubmit: (input: CashInput) => Promise<void>;
}

export function CashModal({
  open,
  defaultDate,
  editingEntry,
  onClose,
  onSubmit,
}: CashModalProps) {
  const [tanggal, setTanggal] = useState(defaultDate);
  const [cashDigital, setCashDigital] = useState('0');
  const [debitDigital, setDebitDigital] = useState('0');
  const [cashFc, setCashFc] = useState('0');
  const [debitFc, setDebitFc] = useState('0');
  const [out, setOut] = useState('0');
  const [keterangan, setKeterangan] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editingEntry) {
      setTanggal(editingEntry.tanggal);
      setCashDigital(String(editingEntry.cashDigital || 0));
      setDebitDigital(String(editingEntry.debitDigital || 0));
      setCashFc(String(editingEntry.cashFc || 0));
      setDebitFc(String(editingEntry.debitFc || 0));
      setOut(String(editingEntry.out || 0));
      setKeterangan(editingEntry.keterangan);
    } else {
      setTanggal(defaultDate);
      setCashDigital('0');
      setDebitDigital('0');
      setCashFc('0');
      setDebitFc('0');
      setOut('0');
      setKeterangan('');
    }
  }, [open, editingEntry, defaultDate]);

  if (!open) return null;

  const totalMasuk =
    (Number(cashDigital) || 0) +
    (Number(debitDigital) || 0) +
    (Number(cashFc) || 0) +
    (Number(debitFc) || 0);
  const totalKeluar = Number(out) || 0;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await onSubmit({
        tanggal,
        cashDigital: Number(cashDigital) || 0,
        debitDigital: Number(debitDigital) || 0,
        cashFc: Number(cashFc) || 0,
        debitFc: Number(debitFc) || 0,
        out: Number(out) || 0,
        keterangan,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan kas harian.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="cash-modal-title"
        className="bg-white border border-slate-200 rounded-lg w-full max-w-lg max-h-[92vh] flex flex-col overflow-hidden shadow-xl"
      >
        <div className="px-5 py-4 bg-[#0f766e] text-white flex items-center justify-between">
          <div>
            <h2 id="cash-modal-title" className="text-base font-semibold">
              {editingEntry ? 'Edit Kas Harian' : 'Input Kas Harian'}
            </h2>
            <p className="text-xs text-teal-100 mt-0.5">
              Terhubung langsung ke Dashboard &amp; Laporan Laba Rugi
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

        <form onSubmit={handleSubmit} className="overflow-y-auto p-5 space-y-4">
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
              className="w-full px-3 py-1.5 text-sm font-mono border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Cash Digital (Rp)
              </label>
              <input
                type="number"
                min="0"
                value={cashDigital}
                onChange={(e) => setCashDigital(e.target.value)}
                className="w-full px-3 py-1.5 text-sm font-mono tabular-nums border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Debit Digital (Rp)
              </label>
              <input
                type="number"
                min="0"
                value={debitDigital}
                onChange={(e) => setDebitDigital(e.target.value)}
                className="w-full px-3 py-1.5 text-sm font-mono tabular-nums border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Cash FC (Rp)</label>
              <input
                type="number"
                min="0"
                value={cashFc}
                onChange={(e) => setCashFc(e.target.value)}
                className="w-full px-3 py-1.5 text-sm font-mono tabular-nums border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Debit FC (Rp)</label>
              <input
                type="number"
                min="0"
                value={debitFc}
                onChange={(e) => setDebitFc(e.target.value)}
                className="w-full px-3 py-1.5 text-sm font-mono tabular-nums border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              OUT / Operasional Harian (Rp)
            </label>
            <input
              type="number"
              min="0"
              value={out}
              onChange={(e) => setOut(e.target.value)}
              className="w-full px-3 py-1.5 text-sm font-mono tabular-nums border border-red-200 rounded-md focus:outline-none focus:ring-2 focus:ring-red-600/20 focus:border-red-600"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Keterangan</label>
            <input
              type="text"
              maxLength={LIMITS.maxNotes}
              value={keterangan}
              onChange={(e) => setKeterangan(e.target.value)}
              placeholder="Mis. Setoran harian / beli lakban"
              className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
            />
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-md p-3 flex items-center justify-between text-xs">
            <div>
              <span className="text-slate-500 block">Total Masuk</span>
              <span className="font-mono tabular-nums font-semibold text-teal-700 text-sm">
                {formatRupiah(totalMasuk)}
              </span>
            </div>
            <div className="text-right">
              <span className="text-slate-500 block">OUT</span>
              <span className="font-mono tabular-nums font-semibold text-red-700 text-sm">
                {formatRupiah(totalKeluar)}
              </span>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2.5">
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
              className="px-5 py-2 text-xs font-medium text-white bg-teal-700 rounded-md hover:bg-teal-800 disabled:opacity-60 transition-colors"
            >
              {submitting ? 'Menyimpan...' : editingEntry ? 'Simpan Perubahan' : 'Simpan Kas'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
