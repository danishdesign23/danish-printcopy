import React, { useEffect, useState } from 'react';
import { Download, Eye, EyeOff, Lock, Printer, QrCode, X } from 'lucide-react';
import { StoreIdentity } from '../types/bookkeeping';
import { STORE_IDENTITY } from '../data/initialData';
import { loadStoredAdminConfig, verifyAdminCredentials } from '../utils/adminAuth';

interface LoginViewProps {
  onLoginSuccess: (username: string) => void;
  store?: StoreIdentity;
}

export const LoginView: React.FC<LoginViewProps> = ({ onLoginSuccess, store = STORE_IDENTITY }) => {
  const [username, setUsername] = useState(() => loadStoredAdminConfig()?.username || 'admin');
  const [password, setPassword] = useState(() => (loadStoredAdminConfig() ? '' : 'danish123'));
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [showQris, setShowQris] = useState(false);

  useEffect(() => {
    if (!showQris) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowQris(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showQris]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const u = username.trim().toLowerCase();
    if (!u || !password) {
      setError('Username dan password wajib diisi.');
      return;
    }
    const ok = await verifyAdminCredentials(u, password);
    if (ok) {
      onLoginSuccess(username.trim());
      return;
    }
    setError(
      loadStoredAdminConfig()
        ? 'Username atau password tidak sesuai.'
        : 'Username atau password tidak sesuai. Gunakan admin / danish123.'
    );
  };

  return (
    <div className="min-h-screen bg-[#F5F7FA] flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-[1000px] bg-white border border-[#E2E6EC] rounded-xl overflow-hidden grid grid-cols-1 md:grid-cols-12 items-stretch">
        {/* Left: Complete Danish Printcopy Identity */}
        <section className="relative overflow-hidden md:col-span-7 bg-[#0F172A] text-slate-100 p-8 sm:p-11 flex flex-col justify-between gap-8">
          <img
            src="/assets/aistudio/Screenshot_2026-12-22_at_21-00-25_80ecf657918558eeef8da3ee4cef326e4517d34e6c69d950.jpg__JPEG_Image_3840___2160_pixels____Scaled__44___fdb523d4.png"
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-b from-slate-950/70 via-slate-950/55 to-slate-950/85 pointer-events-none"
          />

          <div className="relative z-10 space-y-4">
            <div className="inline-flex items-center gap-2.5 text-slate-100 text-xs font-medium tracking-wide">
              <Printer className="w-4 h-4 text-sky-300" />
              <span>{store.subjudul}</span>
            </div>
            <h1 className="m-0">
              <img
                src="/assets/aistudio/logo_danish_4_6933e59b.png"
                alt={store.nama}
                className="w-[175px] h-[100px] object-contain object-left block"
              />
            </h1>
            <p className="text-sm text-slate-100 leading-relaxed max-w-md">
              Pencatatan transaksi harian, kas digital &amp; fotocopy, pembelian bahan dan ATK, aset mesin, laporan laba rugi otomatis, serta kode Google Apps Script terintegrasi Google Sheets.
            </p>
          </div>

          <div className="relative z-10 border-t border-white/20 pt-6 space-y-4 text-sm">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className="text-xs text-slate-200 mb-1">Alamat Usaha</div>
                <div className="text-white leading-snug">{store.alamat}</div>
              </div>
              <div>
                <div className="text-xs text-slate-200 mb-1">Telp. / WhatsApp</div>
                <div className="text-white tabular-nums">{store.telepon}</div>
              </div>
            </div>

            <div>
              <div className="text-xs text-slate-200 mb-1">Media Sosial</div>
              <div className="flex flex-wrap items-center gap-2.5 text-white">
                <span className="inline-flex items-center gap-2">
                  <svg
                    className="w-4 h-4 shrink-0 text-white"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    role="img"
                    aria-label="Instagram"
                  >
                    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                  </svg>
                  <svg
                    className="w-4 h-4 shrink-0 text-white"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    role="img"
                    aria-label="TikTok"
                  >
                    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.27 6.27 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.73a8.19 8.19 0 0 0 4.76 1.52V6.79a4.85 4.85 0 0 1-1-.1z" />
                  </svg>
                </span>
                <span>{store.instagram}</span>
              </div>
            </div>

            <div className="bg-slate-950/60 backdrop-blur-sm border border-white/20 rounded-lg px-4 py-3.5">
              <div className="text-xs text-slate-200 mb-1">Info Rekening Pembayaran</div>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="font-semibold text-white">
                  {store.rekeningNama} — {store.rekeningBank}
                </span>
                <span className="text-base font-semibold text-sky-300 tracking-wide tabular-nums">
                  {store.rekeningNomor}
                </span>
              </div>
              <div className="mt-3 pt-2.5 border-t border-white/15 flex items-center justify-between gap-2">
                <span className="text-xs text-slate-200 tabular-nums">
                  Pembayaran QRIS (NMID: {store.qrisNmid || 'ID1025456533021'})
                </span>
                <button
                  type="button"
                  onClick={() => setShowQris(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-300 hover:text-white transition-colors shrink-0"
                >
                  <QrCode className="w-4 h-4" />
                  <span>Lihat QRIS Pembayaran</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Right: Admin Login Form */}
        <section className="md:col-span-5 p-8 sm:p-11 flex flex-col justify-center bg-white">
          <div className="mb-7">
            <div className="w-10 h-10 rounded-lg bg-[#EFF4FB] flex items-center justify-center text-[#1E56A0] mb-4">
              <Lock className="w-5 h-5" />
            </div>
            <h2 className="text-xl font-bold text-slate-900">Login Admin</h2>
            <p className="text-sm text-slate-500 mt-1">
              Masuk untuk mengakses seluruh modul pembukuan &amp; ekspor kode Google Apps Script.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="admin-username" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Username Admin
              </label>
              <input
                id="admin-username"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="admin"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E56A0]/20 focus:border-[#1E56A0]"
              />
            </div>

            <div>
              <label htmlFor="admin-password" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  id="admin-password"
                  type={showPass ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password"
                  className="w-full pl-3.5 pr-10 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1E56A0]/20 focus:border-[#1E56A0]"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  aria-label="Tampilkan password"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div role="alert" className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="w-full py-2.5 px-4 bg-[#1E56A0] hover:bg-[#163F77] text-white text-sm font-semibold rounded-lg transition-colors"
            >
              Masuk ke Sistem Pembukuan
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-200 text-xs text-slate-500 leading-relaxed">
            Akses demo siap pakai:{' '}
            <span className="font-mono text-slate-700 font-medium">admin</span>
            <span className="mx-1.5">/</span>
            <span className="font-mono text-slate-700 font-medium">danish123</span>.
            Pada versi Google Apps Script, password disimpan terenkripsi SHA-256 di tab{' '}
            <span className="font-mono text-slate-700">CONFIG_ADMIN</span>.
          </div>
        </section>
      </div>

      {showQris && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="QRIS Pembayaran Danish Printcopy"
          onClick={() => setShowQris(false)}
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xl"
          >
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">QRIS Pembayaran</h3>
                <p className="text-xs text-slate-500 tabular-nums">
                  {store.namaPendek.toUpperCase()} — NMID: {store.qrisNmid || 'ID1025456533021'}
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
                alt="QRIS Pembayaran Danish Printcopy"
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
