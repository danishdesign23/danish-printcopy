import { useState, type FormEvent } from 'react';
import {
  BookOpen,
  Calculator,
  Eye,
  EyeOff,
  HardDrive,
  Layers,
  Lock,
  Printer,
  ShieldCheck,
  TrendingUp,
  UserPlus,
  Wallet,
} from 'lucide-react';
import { LOGO_URL, STORE_INFO } from '../lib/brand';
import { BrandSocialLinks } from './BrandSocialLinks';

interface AuthGateProps {
  hasAccount: boolean;
  onLogin: (params: { email: string; password: string }) => Promise<void>;
  onRegister: (params: { displayName: string; email: string; password: string }) => Promise<void>;
  onResetAdminAccount: () => void;
  signingIn: boolean;
  error: string;
}

const MODULES = [
  { icon: TrendingUp, name: 'Dashboard', desc: 'KPI, filter periode tanggal, dan grafik pendapatan.' },
  { icon: Printer, name: 'Order Digital', desc: '18 kolom lengkap dengan rumus m², total, dan cetak nota.' },
  { icon: Wallet, name: 'Kas Harian', desc: 'Cash/Debit Digital, Cash/Debit FC, dan pengeluaran OUT.' },
  { icon: Layers, name: 'HPP Bahan & ATK', desc: 'Catatan belanja tinta, media cetak, dan alat tulis.' },
  { icon: Calculator, name: 'Aset Mesin', desc: '25 unit mesin pre-loaded Rp538.640.000 otomatis.' },
  { icon: BookOpen, name: 'Laba Rugi', desc: 'Terhubung penuh ke Kas, HPP, Aset, dan 9 pos beban tetap.' },
];

export function AuthGate({
  hasAccount,
  onLogin,
  onRegister,
  onResetAdminAccount,
  signingIn,
  error,
}: AuthGateProps) {
  const [mode, setMode] = useState<'login' | 'setup'>(hasAccount ? 'login' : 'setup');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState('');
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const isSetup = mode === 'setup' || !hasAccount;
  const shownError = localError || error;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError('');
    if (isSetup) {
      if (!displayName.trim()) {
        setLocalError('Nama admin wajib diisi.');
        return;
      }
      if (!email.trim()) {
        setLocalError('Email atau username admin wajib diisi.');
        return;
      }
      if (password.length < 4) {
        setLocalError('Password minimal 4 karakter.');
        return;
      }
      if (password !== confirmPassword) {
        setLocalError('Konfirmasi password tidak sama.');
        return;
      }
      await onRegister({ displayName, email, password });
    } else {
      await onLogin({ email, password });
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 sm:p-6">
      <div className="max-w-4xl w-full grid grid-cols-1 lg:grid-cols-12 bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
        {/* Left info column */}
        <div className="lg:col-span-7 p-7 sm:p-8 lg:p-10 border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium text-blue-900">Sistem Pembukuan Terintegrasi</p>
            <div className="mt-2.5 flex flex-col items-start">
              <div className="inline-flex items-center rounded-md dark:bg-white dark:px-3 dark:py-2">
                <img
                  src={LOGO_URL}
                  alt={STORE_INFO.name}
                  className="h-10 sm:h-11 w-auto object-contain"
                />
              </div>
            </div>
            <p className="mt-3 text-sm text-slate-600 leading-relaxed max-w-md">
              Aplikasi pembukuan digital printing dan fotocopy dengan modul terhubung otomatis
              serta penyimpanan lokal browser (<span className="font-mono text-xs">localStorage</span>)
              beserta fitur Export &amp; Import backup JSON.
            </p>

            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5">
              {MODULES.map((mod) => {
                const Icon = mod.icon;
                return (
                  <div key={mod.name} className="flex items-start gap-3">
                    <div className="p-2 rounded-md bg-slate-100 text-slate-700 shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <h2 className="text-sm font-semibold text-slate-900">{mod.name}</h2>
                      <p className="text-xs text-slate-500 mt-0.5 leading-snug">{mod.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-8 pt-5 border-t border-slate-100 space-y-2 text-xs text-slate-500">
            <p>
              {STORE_INFO.address} · Telp./WA{' '}
              <span className="font-mono text-slate-700">{STORE_INFO.phoneDisplay}</span>
            </p>
            <BrandSocialLinks variant="light" />
            <p className="text-[11px]">{STORE_INFO.bankAccountLine}</p>
          </div>
        </div>

        {/* Right local admin login column */}
        <div className="lg:col-span-5 p-7 sm:p-8 lg:p-10 bg-slate-50/60 flex flex-col justify-center">
          <div className="flex items-center gap-2 text-blue-900">
            {isSetup ? <UserPlus className="w-5 h-5" /> : <ShieldCheck className="w-5 h-5" />}
            <h2 className="text-lg font-semibold text-slate-900">
              {isSetup ? 'Atur Akun Admin' : 'Login Admin'}
            </h2>
          </div>
          <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
            {isSetup
              ? 'Buat akun admin lokal pertama kali untuk mengunci akses pembukuan Danish Printcopy di perangkat ini.'
              : 'Masuk dengan akun admin lokal Anda untuk membuka pembukuan Danish Printcopy.'}
          </p>

          {shownError && (
            <div className="mt-4 p-3 text-xs text-red-800 bg-red-50 border border-red-200 rounded-md">
              {shownError}
            </div>
          )}

          <form onSubmit={(e) => void handleSubmit(e)} className="mt-5 space-y-3.5">
            {isSetup && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nama Admin
                </label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Contoh: Admin Danish"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-900/20 focus:border-blue-900"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Email / Username Admin
              </label>
              <input
                type="text"
                required
                maxLength={120}
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@danishprintcopy.id"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-900/20 focus:border-blue-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete={isSetup ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={isSetup ? 'Minimal 4 karakter' : 'Masukkan password'}
                  className="w-full pl-3 pr-9 py-2 text-sm bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-900/20 focus:border-blue-900"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {isSetup && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Konfirmasi Password
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Ulangi password"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-900/20 focus:border-blue-900"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={signingIn}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#1e3a8a] rounded-md hover:bg-blue-800 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {isSetup ? <UserPlus className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
              <span>
                {signingIn
                  ? 'Memproses...'
                  : isSetup
                    ? 'Simpan & Masuk Dashboard'
                    : 'Masuk sebagai Admin'}
              </span>
            </button>
          </form>

          {hasAccount && !isSetup && (
            <div className="mt-3 text-center">
              <button
                type="button"
                onClick={() => setConfirmResetOpen(true)}
                className="text-[11px] font-medium text-slate-500 hover:text-blue-900 underline cursor-pointer"
              >
                Lupa password? Reset akun admin lokal
              </button>
            </div>
          )}

          {confirmResetOpen && (
            <div className="mt-3 p-3 bg-amber-50 border border-amber-200 rounded-md space-y-2">
              <p className="text-[11px] text-amber-900 leading-snug">
                Reset hanya akan menghapus akun login lokal agar Anda dapat membuat password baru.
                Seluruh data pembukuan tetap aman di browser.
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onResetAdminAccount();
                    setConfirmResetOpen(false);
                    setMode('setup');
                    setPassword('');
                    setConfirmPassword('');
                    setLocalError('');
                  }}
                  className="px-2.5 py-1 text-[11px] font-medium text-white bg-amber-700 rounded hover:bg-amber-800"
                >
                  Ya, Reset Akun Login
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmResetOpen(false)}
                  className="px-2.5 py-1 text-[11px] font-medium text-slate-700 bg-white border border-slate-200 rounded hover:bg-slate-50"
                >
                  Batal
                </button>
              </div>
            </div>
          )}

          <div className="mt-5 p-3 rounded-md bg-white border border-slate-200 flex items-start gap-2 text-[11px] text-slate-500 leading-relaxed">
            <HardDrive className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
            <span>
              Mode <strong className="text-slate-700">100% LocalStorage</strong> aktif tanpa
              Firebase atau backend server. Password disimpan ter-hash lokal di browser; login
              Google tidak aktif pada mode tanpa server ini.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
