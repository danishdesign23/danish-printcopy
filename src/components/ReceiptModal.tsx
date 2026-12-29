import React, { useEffect, useState } from 'react';
import { Download, FileDown, MessageCircle, Printer, QrCode, X } from 'lucide-react';
import { PenjualanItem, StoreIdentity } from '../types/bookkeeping';
import {
  buildWhatsAppNotaUrl,
  formatDateId,
  formatRupiah,
  getOrderPaidAndPiutang,
} from '../data/initialData';
import { NotaPdfFormat, exportNotaPdf } from '../utils/exportNotaPdf';

interface ReceiptModalProps {
  order: PenjualanItem | null;
  relatedItems: PenjualanItem[];
  store: StoreIdentity;
  onClose: () => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({
  order,
  relatedItems,
  store,
  onClose,
}) => {
  const [showQris, setShowQris] = useState(false);
  const [pdfFormat, setPdfFormat] = useState<NotaPdfFormat>('a5');
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    if (!showQris) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowQris(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showQris]);

  if (!order) return null;

  const items = relatedItems.length > 0 ? relatedItems : [order];
  const grandTotal = items.reduce((sum, it) => sum + it.subTotal, 0);
  const { paid, piutang } = getOrderPaidAndPiutang({
    subTotal: grandTotal,
    metodeBayar: order.metodeBayar,
  });
  const waUrl = buildWhatsAppNotaUrl(order, store);
  const qrisNmid = store.qrisNmid || 'ID1025456533021';

  const handleExportPdf = async () => {
    setExporting(true);
    try {
      await exportNotaPdf(order, items, store, pdfFormat);
    } finally {
      setExporting(false);
    }
  };

  const isThermal = pdfFormat !== 'a5';

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 overflow-y-auto">
      <div
        className={`print-sheet w-full bg-white rounded-xl border border-slate-200 overflow-hidden my-auto transition-all ${
          pdfFormat === 'thermal58'
            ? 'max-w-[340px]'
            : pdfFormat === 'thermal80'
            ? 'max-w-[420px]'
            : 'max-w-[720px]'
        }`}
      >
        {/* Toolbar (hidden on print) */}
        <div className="no-print flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-1 bg-slate-200/70 p-0.5 rounded-lg text-[11px] font-semibold">
            {([
              ['a5', 'Nota A5'],
              ['thermal80', '80mm'],
              ['thermal58', '58mm'],
            ] as Array<[NotaPdfFormat, string]>).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setPdfFormat(key)}
                className={`px-2.5 py-1 rounded-md transition-colors whitespace-nowrap ${
                  pdfFormat === key
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-md transition-colors whitespace-nowrap"
              title="Kirim Nota ke WhatsApp"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">WA</span>
            </a>
            <button
              type="button"
              onClick={handleExportPdf}
              disabled={exporting}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 rounded-md transition-colors whitespace-nowrap"
            >
              <FileDown className="w-3.5 h-3.5" />
              {exporting ? 'PDF...' : 'Ekspor PDF'}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-[#1E56A0] hover:bg-[#163F77] rounded-md transition-colors whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              Cetak
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup"
              className="p-1.5 text-slate-500 hover:text-slate-800 rounded-md"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Invoice Body */}
        {isThermal ? (
          <div className={`p-5 text-slate-900 ${pdfFormat === 'thermal58' ? 'text-[11px]' : 'text-xs'}`}>
            <div className="text-center pb-3 border-b border-dashed border-slate-400">
              <img
                src="/assets/aistudio/logo_danish_d34d6b53.png"
                alt={store.namaPendek}
                className="w-[125px] h-[48px] object-contain mx-auto block"
              />
              <p className="text-slate-600 mt-1">Digital Printing &amp; Fotocopy</p>
              <p className="text-slate-600 leading-snug">{store.alamat}</p>
              <p className="text-slate-600 tabular-nums">WA: {store.telepon}</p>
            </div>

            <div className="py-2.5 border-b border-dashed border-slate-400 space-y-1">
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Nota</span>
                <span className="font-bold tabular-nums">{order.noNota}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Tanggal</span>
                <span className="tabular-nums">{formatDateId(order.tanggal)}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Customer</span>
                <span className="font-medium text-right">{order.namaCustomer}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Bayar</span>
                <span className="font-semibold">{order.metodeBayar}</span>
              </div>
            </div>

            <div className="py-2.5 border-b border-dashed border-slate-400 space-y-2">
              {items.map((it) => (
                <div key={it.id}>
                  <div className="font-semibold text-slate-900">{it.namaProduk}</div>
                  {it.panjang > 0 && it.lebar > 0 && (
                    <div className="text-[10px] text-slate-500">
                      {it.panjang}×{it.lebar}m ({it.totalM2.toFixed(2)} m²) · {it.bahan}
                    </div>
                  )}
                  <div className="flex justify-between gap-2 tabular-nums">
                    <span className="text-slate-600">
                      {it.jumlah} × {formatRupiah(it.hargaSatuan)}
                    </span>
                    <span className="font-semibold">{formatRupiah(it.subTotal)}</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="py-2.5 border-b border-dashed border-slate-400 space-y-1 tabular-nums">
              <div className="flex justify-between font-bold text-sm">
                <span>TOTAL</span>
                <span>{formatRupiah(grandTotal)}</span>
              </div>
              <div className="flex justify-between text-slate-700">
                <span>Sudah Dibayar</span>
                <span className="font-semibold">{formatRupiah(paid)}</span>
              </div>
              {piutang > 0 ? (
                <div className="flex justify-between font-bold text-red-700">
                  <span>Sisa Piutang</span>
                  <span>{formatRupiah(piutang)}</span>
                </div>
              ) : (
                <div className="flex justify-between font-semibold text-emerald-700">
                  <span>Status</span>
                  <span>LUNAS</span>
                </div>
              )}
            </div>

            <div className="pt-3 text-center space-y-1 text-slate-600">
              <div>Transfer {store.rekeningBank} — <strong className="text-slate-900 tabular-nums">{store.rekeningNomor}</strong></div>
              <div>a.n. {store.rekeningNama}</div>
              <div className="tabular-nums">QRIS NMID: {qrisNmid}</div>
              <button
                type="button"
                onClick={() => setShowQris(true)}
                className="no-print mt-1 inline-flex items-center gap-1 font-semibold text-[#1E56A0] hover:text-[#163F77]"
              >
                <QrCode className="w-3.5 h-3.5" />
                <span>Lihat QRIS Pembayaran</span>
              </button>
              <p className="pt-2 text-slate-500">Terima kasih · IG {store.instagram}</p>
            </div>
          </div>
        ) : (
          <div className="p-7 sm:p-9 text-slate-900">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b-2 border-slate-900">
              <div>
                <h2 className="m-0 mb-1.5">
                  <img
                    src="/assets/aistudio/logo_danish_d34d6b53.png"
                    alt={store.namaPendek}
                    className="w-[150px] h-[60px] object-contain object-left block"
                  />
                </h2>
                <p className="text-xs font-medium text-slate-600 mt-0.5">
                  Digital Printing &amp; Fotocopy
                </p>
                <p className="text-xs text-slate-600 mt-2">{store.alamat}</p>
                <p className="text-xs text-slate-600 tabular-nums">
                  Telp./WA: {store.telepon}
                </p>
                <p className="text-xs text-slate-500">
                  Instagram {store.instagram} · TikTok {store.tiktok}
                </p>
              </div>
              <div className="sm:text-right shrink-0">
                <div className="text-xs text-slate-500">Nota Transaksi</div>
                <div className="text-base font-bold text-slate-900 mt-0.5 tabular-nums">
                  {order.noNota}
                </div>
                <div className="text-xs text-slate-600 mt-1 tabular-nums">
                  Tanggal: {formatDateId(order.tanggal)}
                </div>
                <div className="text-xs text-slate-600">Platform: {order.platform}</div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-4 border-b border-slate-200 text-xs">
              <div>
                <div className="text-slate-500 mb-0.5">Customer</div>
                <div className="font-semibold text-sm text-slate-900">{order.namaCustomer}</div>
                <div className="text-slate-600 tabular-nums">{order.noTelepon || '-'}</div>
              </div>
              <div className="sm:text-right">
                <div className="text-slate-500 mb-0.5">Status Pembayaran &amp; Order</div>
                <div className="font-semibold text-sm text-slate-900">{order.metodeBayar}</div>
                <div className="text-slate-600">{order.status}</div>
              </div>
            </div>

            <table className="w-full text-xs mt-5">
              <thead>
                <tr className="border-b border-slate-300 text-slate-600">
                  <th className="py-2 text-left font-semibold">Produk / Bahan</th>
                  <th className="py-2 text-right font-semibold">Ukuran</th>
                  <th className="py-2 text-right font-semibold">Qty</th>
                  <th className="py-2 text-right font-semibold">Harga</th>
                  <th className="py-2 text-right font-semibold">Desain</th>
                  <th className="py-2 text-right font-semibold">Sub Total</th>
                </tr>
              </thead>
              <tbody>
                {items.map((it) => (
                  <tr key={it.id} className="border-b border-slate-200 align-top">
                    <td className="py-3 pr-2">
                      <div className="font-semibold text-slate-900">{it.namaProduk}</div>
                      <div className="text-slate-500 mt-0.5">
                        {it.bahan}
                        {it.finishing ? ` · Finishing: ${it.finishing}` : ''}
                        {it.biayaFinishing > 0 ? ` (${formatRupiah(it.biayaFinishing)})` : ''}
                      </div>
                    </td>
                    <td className="py-3 text-right tabular-nums text-slate-700 whitespace-nowrap">
                      {it.panjang > 0 && it.lebar > 0
                        ? `${it.panjang}×${it.lebar}m (${it.totalM2.toFixed(2)}m²)`
                        : '-'}
                    </td>
                    <td className="py-3 text-right tabular-nums">{it.jumlah}</td>
                    <td className="py-3 text-right tabular-nums whitespace-nowrap">
                      {formatRupiah(it.hargaSatuan)}
                    </td>
                    <td className="py-3 text-right tabular-nums whitespace-nowrap">
                      {formatRupiah(it.desain)}
                    </td>
                    <td className="py-3 text-right font-semibold tabular-nums whitespace-nowrap">
                      {formatRupiah(it.subTotal)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="mt-5 flex flex-col sm:flex-row justify-between gap-6 items-start">
              <div className="bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-xs max-w-xs w-full">
                <div className="text-slate-500 font-medium mb-1">Transfer Pembayaran</div>
                <div className="font-bold text-slate-900 tabular-nums">
                  {store.rekeningBank} — {store.rekeningNomor}
                </div>
                <div className="text-slate-700 mt-0.5">a.n. {store.rekeningNama}</div>
                <div className="mt-2 pt-2 border-t border-slate-200 flex items-center justify-between gap-2">
                  <span className="text-slate-600 tabular-nums">QRIS NMID: {qrisNmid}</span>
                  <button
                    type="button"
                    onClick={() => setShowQris(true)}
                    className="no-print inline-flex items-center gap-1 font-semibold text-[#1E56A0] hover:text-[#163F77] transition-colors shrink-0"
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    <span>Lihat QRIS Pembayaran</span>
                  </button>
                </div>
                {order.catatan && (
                  <div className="mt-2 pt-2 border-t border-slate-200 text-slate-600">
                    Catatan: {order.catatan}
                  </div>
                )}
              </div>

              <div className="w-full sm:w-60 space-y-1.5 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Jumlah Item</span>
                  <span className="tabular-nums">{items.length} baris</span>
                </div>
                <div className="flex justify-between items-baseline pt-2 border-t-2 border-slate-900 text-sm">
                  <span className="font-bold text-slate-900">Total Tagihan</span>
                  <span className="text-base font-bold text-slate-900 tabular-nums">
                    {formatRupiah(grandTotal)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-700">
                  <span>Sudah Dibayar</span>
                  <span className="font-semibold tabular-nums">{formatRupiah(paid)}</span>
                </div>
                {piutang > 0 ? (
                  <div className="flex justify-between font-bold text-red-700 pt-1">
                    <span>Sisa Piutang</span>
                    <span className="tabular-nums">{formatRupiah(piutang)}</span>
                  </div>
                ) : (
                  <div className="flex justify-between font-semibold text-emerald-700 pt-1">
                    <span>Status Pembayaran</span>
                    <span>LUNAS</span>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-8 pt-4 border-t border-dashed border-slate-300 text-center text-xs text-slate-500">
              Terima kasih telah mempercayakan kebutuhan cetak Anda di {store.namaPendek}.
            </div>
          </div>
        )}
      </div>

      {showQris && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`QRIS Pembayaran ${store.namaPendek}`}
          onClick={() => setShowQris(false)}
          className="no-print fixed inset-0 z-[60] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xl"
          >
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">QRIS Pembayaran</h3>
                <p className="text-xs text-slate-500 tabular-nums">
                  {store.namaPendek.toUpperCase()} — NMID: {qrisNmid}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowQris(false)}
                aria-label="Tutup QRIS"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 bg-slate-50 flex items-center justify-center">
              <img
                src="/assets/aistudio/Qris_Danish_Printcopy_3485d0f5.png"
                alt={`QRIS Pembayaran ${store.namaPendek}`}
                className="w-full max-h-[65vh] object-contain rounded-lg bg-white border border-slate-200"
              />
            </div>
            <div className="px-5 py-3.5 border-t border-slate-200 flex items-center justify-end gap-2">
              <a
                href="/assets/aistudio/Qris_Danish_Printcopy_3485d0f5.png"
                download="QRIS-Danish-Printcopy.png"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#1E56A0] hover:bg-[#163F77] text-white transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Unduh QRIS</span>
              </a>
              <button
                type="button"
                onClick={() => setShowQris(false)}
                className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-100 transition-colors"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
