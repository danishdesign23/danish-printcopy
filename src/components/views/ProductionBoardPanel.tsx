import { useState } from 'react';
import {
  AlertCircle,
  Banknote,
  ChevronLeft,
  ChevronRight,
  Clock,
  MessageCircle,
  Pencil,
  Printer,
} from 'lucide-react';
import {
  buildWhatsAppNotaUrl,
  formatRupiah,
  getOrderPaymentState,
  getTodayIsoLocal,
} from '../../lib/formulas';
import {
  PRODUCTION_STATUSES,
  type OrderRecord,
  type ProductionStatus,
} from '../../lib/types';

interface ProductionBoardPanelProps {
  orders: OrderRecord[];
  onProductionStatusChange: (orderId: string, statusProduksi: ProductionStatus) => void;
  onEditOrder: (order: OrderRecord) => void;
  onPrintOrder: (order: OrderRecord) => void;
  onSettleOrder: (order: OrderRecord) => void;
}

const ACTIVE_COLUMNS: ProductionStatus[] = [
  'Antre',
  'Desain',
  'Cetak',
  'Finishing',
  'Siap Ambil',
];

const COLUMN_STYLES: Record<ProductionStatus, string> = {
  Antre: 'border-t-slate-500',
  Desain: 'border-t-blue-700',
  Cetak: 'border-t-amber-500',
  Finishing: 'border-t-purple-700',
  'Siap Ambil': 'border-t-teal-600',
  Selesai: 'border-t-emerald-600',
};

export function getDeadlineMeta(
  order: OrderRecord,
  todayIso: string
): { label: string; tone: 'overdue' | 'today' | 'upcoming' } | null {
  if (!order.deadline) return null;
  const done =
    order.statusProduksi === 'Selesai' ||
    order.statusBarang === 'Sudah Diambil' ||
    order.statusBarang === 'Sudah Dikirim';
  if (done) return { label: order.deadline, tone: 'upcoming' };
  if (order.deadline < todayIso) return { label: `Terlambat (${order.deadline})`, tone: 'overdue' };
  if (order.deadline === todayIso) return { label: 'Hari Ini', tone: 'today' };
  return { label: order.deadline, tone: 'upcoming' };
}

export function ProductionBoardPanel({
  orders,
  onProductionStatusChange,
  onEditOrder,
  onPrintOrder,
  onSettleOrder,
}: ProductionBoardPanelProps) {
  const [showCompleted, setShowCompleted] = useState(false);
  const todayIso = getTodayIsoLocal();

  const resolveStage = (o: OrderRecord): ProductionStatus => {
    if (o.statusProduksi && PRODUCTION_STATUSES.includes(o.statusProduksi)) {
      return o.statusProduksi;
    }
    if (o.statusBarang === 'Sudah Diambil' || o.statusBarang === 'Sudah Dikirim') {
      return 'Selesai';
    }
    return 'Antre';
  };

  const completedOrders = orders.filter((o) => resolveStage(o) === 'Selesai');
  const columns = showCompleted ? [...ACTIVE_COLUMNS, 'Selesai' as ProductionStatus] : ACTIVE_COLUMNS;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <p className="text-xs text-slate-600">
          Geser kartu antar tahap produksi dengan tombol panah kiri/kanan. Deadline lewat tanggal ditandai merah otomatis.
        </p>
        <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={showCompleted}
            onChange={(e) => setShowCompleted(e.target.checked)}
            className="rounded border-slate-300 text-emerald-700 focus:ring-emerald-700"
          />
          <span>
            Tampilkan Selesai ({completedOrders.length})
          </span>
        </label>
      </div>

      <div className="overflow-x-auto sheet-scroll pb-2">
        <div
          className={`grid gap-3 min-w-[980px] ${
            showCompleted ? 'grid-cols-6' : 'grid-cols-5'
          }`}
        >
          {columns.map((stage) => {
            const stageIdx = PRODUCTION_STATUSES.indexOf(stage);
            const prevStage = stageIdx > 0 ? PRODUCTION_STATUSES[stageIdx - 1] : null;
            const nextStage =
              stageIdx < PRODUCTION_STATUSES.length - 1 ? PRODUCTION_STATUSES[stageIdx + 1] : null;

            const stageOrders = orders
              .filter((o) => resolveStage(o) === stage)
              .sort((a, b) => {
                const da = a.deadline || '9999-12-31';
                const db = b.deadline || '9999-12-31';
                return da.localeCompare(db) || b.tanggal.localeCompare(a.tanggal);
              });

            return (
              <div
                key={stage}
                className={`bg-slate-50 border border-slate-200 border-t-4 ${COLUMN_STYLES[stage]} rounded-lg flex flex-col min-h-[360px]`}
              >
                <div className="px-3 py-2.5 border-b border-slate-200 flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-900">{stage}</span>
                  <span className="font-mono tabular-nums text-[11px] font-semibold px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-700">
                    {stageOrders.length}
                  </span>
                </div>

                <div className="p-2.5 space-y-2.5 flex-1">
                  {stageOrders.length === 0 ? (
                    <p className="text-[11px] text-slate-400 text-center py-6">Tidak ada antrean</p>
                  ) : (
                    stageOrders.map((o) => {
                      const pay = getOrderPaymentState(o);
                      const dl = getDeadlineMeta(o, todayIso);
                      const waUrl = buildWhatsAppNotaUrl(o);

                      return (
                        <div
                          key={o.id}
                          className={`bg-white border rounded-md p-2.5 space-y-2 shadow-xs ${
                            dl?.tone === 'overdue'
                              ? 'border-red-300'
                              : dl?.tone === 'today'
                                ? 'border-amber-300'
                                : 'border-slate-200'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-1.5">
                            <div className="min-w-0">
                              <p className="font-mono text-[10.5px] font-semibold text-blue-900 truncate">
                                {o.noNota}
                              </p>
                              <p className="text-xs font-semibold text-slate-900 truncate">
                                {o.namaCustomer}
                              </p>
                            </div>
                            <span
                              className={`text-[10px] font-medium px-1.5 py-0.5 rounded shrink-0 ${
                                pay.isUnpaid
                                  ? 'bg-red-50 text-red-700 border border-red-200'
                                  : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              }`}
                            >
                              {pay.isUnpaid ? 'Piutang' : 'Lunas'}
                            </span>
                          </div>

                          <div className="text-[11px] text-slate-600">
                            <p className="line-clamp-2 font-medium text-slate-800">{o.namaProduk}</p>
                            {o.bahan && <p className="text-[10px] text-slate-500 truncate">{o.bahan}</p>}
                          </div>

                          {dl && (
                            <div
                              className={`inline-flex items-center gap-1 text-[10px] font-mono tabular-nums px-1.5 py-0.5 rounded ${
                                dl.tone === 'overdue'
                                  ? 'bg-red-50 text-red-700 font-semibold'
                                  : dl.tone === 'today'
                                    ? 'bg-amber-50 text-amber-800 font-semibold'
                                    : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {dl.tone === 'overdue' ? (
                                <AlertCircle className="w-3 h-3 shrink-0" />
                              ) : (
                                <Clock className="w-3 h-3 shrink-0" />
                              )}
                              <span>{dl.label}</span>
                            </div>
                          )}

                          <div className="flex items-center justify-between text-[11px] pt-1 border-t border-slate-100">
                            <span className="font-mono tabular-nums font-semibold text-slate-900">
                              {formatRupiah(o.subTotal)}
                            </span>
                            <div className="flex items-center gap-0.5">
                              {pay.isUnpaid && (
                                <button
                                  type="button"
                                  onClick={() => onSettleOrder(o)}
                                  title="Lunasi Tagihan"
                                  className="p-1 text-emerald-700 hover:bg-emerald-50 rounded"
                                >
                                  <Banknote className="w-3.5 h-3.5" />
                                </button>
                              )}
                              {waUrl && (
                                <a
                                  href={waUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title="Kirim WhatsApp"
                                  className="p-1 text-emerald-700 hover:bg-emerald-50 rounded"
                                >
                                  <MessageCircle className="w-3.5 h-3.5" />
                                </a>
                              )}
                              <button
                                type="button"
                                onClick={() => onPrintOrder(o)}
                                title="Cetak Nota"
                                className="p-1 text-slate-500 hover:text-blue-900 hover:bg-blue-50 rounded"
                              >
                                <Printer className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onEditOrder(o)}
                                title="Edit Order"
                                className="p-1 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-1 pt-0.5">
                            <button
                              type="button"
                              disabled={!prevStage}
                              onClick={() => prevStage && onProductionStatusChange(o.id, prevStage)}
                              title={prevStage ? `Mundur ke ${prevStage}` : 'Tahap pertama'}
                              className="inline-flex items-center gap-0.5 px-1.5 py-1 text-[10px] font-medium text-slate-600 bg-slate-100 rounded hover:bg-slate-200 disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
                            >
                              <ChevronLeft className="w-3 h-3" />
                              <span className="truncate max-w-[60px]">{prevStage || '-'}</span>
                            </button>
                            <button
                              type="button"
                              disabled={!nextStage}
                              onClick={() => nextStage && onProductionStatusChange(o.id, nextStage)}
                              title={nextStage ? `Lanjut ke ${nextStage}` : 'Tahap terakhir'}
                              className="inline-flex items-center gap-0.5 px-1.5 py-1 text-[10px] font-medium text-white bg-blue-900 rounded hover:bg-blue-800 disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
                            >
                              <span className="truncate max-w-[68px]">{nextStage || '-'}</span>
                              <ChevronRight className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
