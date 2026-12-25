import { useState } from 'react';
import { Check, Copy, Download, ExternalLink, QrCode, X } from 'lucide-react';
import { LOGO_URL, QRIS_URL, STORE_INFO } from '../../lib/brand';

interface QrisModalProps {
  open: boolean;
  onClose: () => void;
  onNotify?: (message: string, kind?: 'ok' | 'err') => void;
}

export function QrisModal({ open, onClose, onNotify }: QrisModalProps) {
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const handleCopyAccount = async () => {
    try {
      await navigator.clipboard.writeText(STORE_INFO.bankAccountNumber);
      setCopied(true);
      onNotify?.(`No. Rekening ${STORE_INFO.bankName} ${STORE_INFO.bankAccountNumber} disalin.`);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      onNotify?.('Tidak dapat menyalin otomatis. Salin manual: ' + STORE_INFO.bankAccountNumber, 'err');
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-slate-900/60 backdrop-blur-[1px] flex items-center justify-center p-4 overflow-y-auto no-print"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="qris-modal-title"
        className="bg-white border border-slate-200 rounded-xl w-full max-w-md overflow-hidden shadow-2xl my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-3.5 bg-[#1e3a8a] text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <QrCode className="w-5 h-5 shrink-0" />
            <div className="min-w-0">
              <h2 id="qris-modal-title" className="text-sm font-semibold truncate">
                Pembayaran QRIS Danish Printcopy
              </h2>
              <p className="text-[11px] text-blue-100 truncate">
                NMID: {STORE_INFO.qrisNmid}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup jendela QRIS"
            className="p-1.5 rounded hover:bg-white/10 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          {/* Always white background so mobile banking scanners read QR cleanly in dark mode */}
          <div className="qris-paper bg-white border border-slate-200 rounded-lg p-3 flex flex-col items-center">
            <img
              src={LOGO_URL}
              alt={STORE_INFO.name}
              className="h-8 w-auto object-contain mb-2"
            />
            <img
              src={QRIS_URL}
              alt="QRIS Danish Printcopy"
              className="w-full max-w-[300px] h-auto rounded-md border border-slate-100 object-contain"
            />
            <p className="mt-2 text-[11px] text-slate-600 text-center">
              Scan menggunakan semua aplikasi e-wallet &amp; mobile banking yang mendukung QRIS.
            </p>
          </div>

          {/* Bank Account Transfer Alternative */}
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-2">
            <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">
              Alternatif Transfer Bank
            </p>
            <p className="text-xs font-medium text-slate-900 leading-relaxed">
              {STORE_INFO.bankAccountLine}
            </p>
            <button
              type="button"
              onClick={handleCopyAccount}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium text-blue-900 bg-blue-50 border border-blue-200 rounded hover:bg-blue-100 transition-colors"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Nomor Disalin' : 'Salin No. Rekening'}</span>
            </button>
          </div>
        </div>

        {/* Footer actions */}
        <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <a
              href={QRIS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-100 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Buka Link QRIS</span>
            </a>
            <a
              href={QRIS_URL}
              download="QRIS-Danish-Printcopy.png"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-900 rounded-md hover:bg-blue-800 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Unduh</span>
            </a>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-100 transition-colors"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
