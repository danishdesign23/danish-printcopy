import { useEffect, useState, type FormEvent } from 'react';
import { Banknote, X } from 'lucide-react';
import { formatRupiah, getOrderPaymentState } from '../../lib/formulas';
import { PAYMENT_METHODS, type OrderRecord, type PaymentMethod } from '../../lib/types';

interface SettleOrderModalProps {
  order: OrderRecord | null;
  defaultDate: string;
  onClose: () => void;
  onConfirm: (params: {
    order: OrderRecord;
    tanggal: string;
    paymentMethod: Exclude<PaymentMethod, 'none'>;
    amount: number;
  }) => Promise<void>;
}

const SETTLE_METHODS: Array<{ value: Exclude<PaymentMethod, 'none'>; label: string }> =
  PAYMENT_METHODS.filter((m) => m.value !== 'none').map((m) => ({
    value: m.value as Exclude<PaymentMethod, 'none'>,
    label: m.label,
  }));

export function SettleOrderModal({
  order,
  defaultDate,
  onClose,
  onConfirm,
}: SettleOrderModalProps) {
  const [tanggal, setTanggal] = useState(defaultDate);
  const [paymentMethod, setPaymentMethod] = useState<Exclude<PaymentMethod, 'none'>>('cash_dig');
  const [amount, setAmount] = useState('0');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!order) return;
    const pay = getOrderPaymentState(order);
    setError('');
    setTanggal(new Date().toISOString().slice(0, 10) || defaultDate);
    setPaymentMethod(order.paymentMethod !== 'none' ? order.paymentMethod : 'cash_dig');
    setAmount(String(pay.sisaTagihan));
  }, [order, defaultDate]);

  if (!order) return null;

  const pay = getOrderPaymentState(order);
  const numericAmount = Math.max(0, Math.round(Number(amount) || 0));
  const clampedAmount = Math.min(numericAmount, pay.sisaTagihan);
  const afterRemaining = Math.max(0, pay.sisaTagihan - clampedAmount);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (clampedAmount <= 0) {
      setError('Nominal pembayaran harus lebih dari Rp0.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      await onConfirm({
        order,
        tanggal,
        paymentMethod,
        amount: clampedAmount,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memproses pelunasan.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4 no-print">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="settle-modal-title"
        className="bg-white border border-slate-200 rounded-lg w-full max-w-md overflow-hidden shadow-xl"
      >
        <div className="px-5 py-4 bg-emerald-700 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Banknote className="w-5 h-5 shrink-0" />
            <div>
              <h2 id="settle-modal-title" className="text-base font-semibold">
                Pelunasan {order.noNota}
              </h2>
              <p className="text-xs text-emerald-100">{order.namaCustomer}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup form pelunasan"
            className="p-1.5 rounded hover:bg-white/10 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="p-3 text-xs text-red-800 bg-red-50 border border-red-200 rounded-md">
              {error}
            </div>
          )}

          <div className="bg-slate-50 border border-slate-200 rounded-md p-3.5 space-y-1.5 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-600">Total Nota</span>
              <span className="font-mono tabular-nums font-semibold text-slate-900">
                {formatRupiah(order.subTotal)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Sudah Dibayar / DP</span>
              <span className="font-mono tabular-nums text-emerald-700">
                {formatRupiah(pay.jumlahBayar)}
              </span>
            </div>
            <div className="pt-1.5 border-t border-slate-200 flex justify-between">
              <span className="font-semibold text-slate-900">Sisa Tagihan</span>
              <span className="font-mono tabular-nums font-bold text-red-700">
                {formatRupiah(pay.sisaTagihan)}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Tanggal Bayar</label>
              <input
                type="date"
                required
                value={tanggal}
                onChange={(e) => setTanggal(e.target.value)}
                className="w-full px-3 py-1.5 text-sm font-mono border border-slate-200 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Masuk ke Kas
              </label>
              <select
                value={paymentMethod}
                onChange={(e) =>
                  setPaymentMethod(e.target.value as Exclude<PaymentMethod, 'none'>)
                }
                className="w-full px-3 py-1.5 text-sm bg-white border border-slate-200 rounded-md"
              >
                {SETTLE_METHODS.map((pm) => (
                  <option key={pm.value} value={pm.value}>
                    {pm.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-medium text-slate-700">Nominal Pembayaran (Rp)</label>
              <button
                type="button"
                onClick={() => setAmount(String(pay.sisaTagihan))}
                className="text-[11px] font-medium text-blue-900 hover:underline"
              >
                Bayar Penuh ({formatRupiah(pay.sisaTagihan)})
              </button>
            </div>
            <input
              type="number"
              min="1"
              max={pay.sisaTagihan}
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-md"
            />
            <p className="text-[11px] text-slate-500 mt-1.5">
              {afterRemaining === 0 ? (
                <span className="text-emerald-700 font-medium">
                  Status order otomatis menjadi{' '}
                  {paymentMethod === 'cash_dig' || paymentMethod === 'cash_fc'
                    ? 'Lunas Cash'
                    : 'Lunas Transfer'}{' '}
                  &amp; tercatat di Kas Harian.
                </span>
              ) : (
                <>
                  Sisa tagihan setelah bayar:{' '}
                  <strong className="font-mono text-amber-700">
                    {formatRupiah(afterRemaining)}
                  </strong>{' '}
                  (status tetap {order.status === 'DP 75%' ? 'DP 75%' : 'Belum Lunas'}).
                </>
              )}
            </p>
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
              className="px-4 py-2 text-xs font-medium text-white bg-emerald-700 rounded-md hover:bg-emerald-800 disabled:opacity-60"
            >
              {submitting
                ? 'Memproses...'
                : afterRemaining === 0
                  ? 'Lunasi & Catat Kas'
                  : 'Simpan Cicilan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
