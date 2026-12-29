import React, { useEffect, useState } from 'react';
import { Check, KeyRound, RotateCcw, Save, Store } from 'lucide-react';
import { StoreIdentity } from '../types/bookkeeping';
import { STORE_IDENTITY } from '../data/initialData';
import {
  loadStoredAdminConfig,
  saveAdminCredentials,
  verifyAdminCredentials,
} from '../utils/adminAuth';

interface PengaturanViewProps {
  store: StoreIdentity;
  onSaveStore: (next: StoreIdentity) => void;
  currentUsername: string;
  onChangeUsername: (nextUsername: string) => void;
}

export const PengaturanView: React.FC<PengaturanViewProps> = ({
  store,
  onSaveStore,
  currentUsername,
  onChangeUsername,
}) => {
  const [form, setForm] = useState<StoreIdentity>(store);
  const [savedStoreToast, setSavedStoreToast] = useState(false);

  const [adminUser, setAdminUser] = useState(() => loadStoredAdminConfig()?.username || currentUsername || 'admin');
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSuccess, setAuthSuccess] = useState('');
  const [savingAuth, setSavingAuth] = useState(false);

  useEffect(() => {
    setForm(store);
  }, [store]);

  const handleSaveStore = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveStore({
      nama: form.nama.trim() || STORE_IDENTITY.nama,
      namaPendek: form.namaPendek.trim() || STORE_IDENTITY.namaPendek,
      subjudul: form.subjudul.trim() || STORE_IDENTITY.subjudul,
      alamat: form.alamat.trim(),
      telepon: form.telepon.trim(),
      instagram: form.instagram.trim(),
      tiktok: form.tiktok.trim(),
      rekeningBank: form.rekeningBank.trim(),
      rekeningNama: form.rekeningNama.trim(),
      rekeningNomor: form.rekeningNomor.trim(),
      qrisNmid: (form.qrisNmid || '').trim(),
    });
    setSavedStoreToast(true);
    window.setTimeout(() => setSavedStoreToast(false), 2200);
  };

  const handleResetStore = () => {
    setForm({ ...STORE_IDENTITY });
    onSaveStore({ ...STORE_IDENTITY });
    setSavedStoreToast(true);
    window.setTimeout(() => setSavedStoreToast(false), 2200);
  };

  const handleChangeAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthSuccess('');

    const cleanUser = adminUser.trim();
    if (!cleanUser) {
      setAuthError('Username admin tidak boleh kosong.');
      return;
    }
    if (!oldPassword) {
      setAuthError('Masukkan password saat ini untuk verifikasi.');
      return;
    }
    if (newPassword.length < 6) {
      setAuthError('Password baru minimal 6 karakter.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setAuthError('Konfirmasi password baru tidak cocok.');
      return;
    }

    setSavingAuth(true);
    try {
      const currentSavedUser = loadStoredAdminConfig()?.username || 'admin';
      const valid = await verifyAdminCredentials(currentSavedUser, oldPassword);
      if (!valid) {
        setAuthError('Password saat ini tidak sesuai.');
        return;
      }
      await saveAdminCredentials(cleanUser, newPassword);
      onChangeUsername(cleanUser);
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setAuthSuccess('Username & password admin berhasil diperbarui.');
    } finally {
      setSavingAuth(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Store Identity Card */}
      <form
        onSubmit={handleSaveStore}
        className="bg-white border border-[#E2E6EC] rounded-xl p-6 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#EFF4FB] text-[#1E56A0] flex items-center justify-center shrink-0">
              <Store className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Profil &amp; Identitas Toko</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Perubahan otomatis dipakai di Halaman Login, Sidebar, Nota/Struk PDF, Laporan Laba Rugi PDF, dan Kode Apps Script.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleResetStore}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Default
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="md:col-span-2">
            <label className="block font-semibold text-slate-700 mb-1">Nama Lengkap Usaha</label>
            <input
              type="text"
              required
              value={form.nama}
              onChange={(e) => setForm({ ...form, nama: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-md"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Nama Singkat (Header &amp; Nota)</label>
            <input
              type="text"
              required
              value={form.namaPendek}
              onChange={(e) => setForm({ ...form, namaPendek: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-md"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Subjudul Sistem</label>
            <input
              type="text"
              value={form.subjudul}
              onChange={(e) => setForm({ ...form, subjudul: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-md"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block font-semibold text-slate-700 mb-1">Alamat Usaha</label>
            <input
              type="text"
              required
              value={form.alamat}
              onChange={(e) => setForm({ ...form, alamat: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-md"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Telp. / WhatsApp</label>
            <input
              type="text"
              value={form.telepon}
              onChange={(e) => setForm({ ...form, telepon: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-md tabular-nums"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Instagram</label>
              <input
                type="text"
                value={form.instagram}
                onChange={(e) => setForm({ ...form, instagram: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">TikTok</label>
              <input
                type="text"
                value={form.tiktok}
                onChange={(e) => setForm({ ...form, tiktok: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
              />
            </div>
          </div>

          <div className="md:col-span-2 pt-3 border-t border-slate-100">
            <div className="text-xs font-bold text-slate-800 mb-3">Info Rekening &amp; QRIS Pembayaran</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nama Bank</label>
                <input
                  type="text"
                  value={form.rekeningBank}
                  onChange={(e) => setForm({ ...form, rekeningBank: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Atas Nama</label>
                <input
                  type="text"
                  value={form.rekeningNama}
                  onChange={(e) => setForm({ ...form, rekeningNama: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nomor Rekening</label>
                <input
                  type="text"
                  value={form.rekeningNomor}
                  onChange={(e) => setForm({ ...form, rekeningNomor: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-md tabular-nums"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">NMID QRIS</label>
                <input
                  type="text"
                  value={form.qrisNmid || ''}
                  onChange={(e) => setForm({ ...form, qrisNmid: e.target.value })}
                  placeholder="ID1025456533021"
                  className="w-full px-3 py-2 border border-slate-300 rounded-md tabular-nums"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
          {savedStoreToast && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
              <Check className="w-3.5 h-3.5" />
              Profil toko tersimpan
            </span>
          )}
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1E56A0] hover:bg-[#163F77] rounded-lg"
          >
            <Save className="w-3.5 h-3.5" />
            Simpan Profil Toko
          </button>
        </div>
      </form>

      {/* Admin Password Card */}
      <form
        onSubmit={handleChangeAuth}
        className="bg-white border border-[#E2E6EC] rounded-xl p-6 space-y-5"
      >
        <div className="flex items-start gap-3 pb-4 border-b border-slate-200">
          <div className="w-9 h-9 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
            <KeyRound className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">Ganti Username &amp; Password Admin</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Password disimpan terenkripsi SHA-256 di perangkat ini. Untuk versi Google Sheets, Anda juga dapat mengganti password melalui menu Pengaturan di Web App Apps Script.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Username Admin</label>
            <input
              type="text"
              required
              autoComplete="username"
              value={adminUser}
              onChange={(e) => setAdminUser(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-md"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Password Saat Ini</label>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={oldPassword}
              onChange={(e) => setOldPassword(e.target.value)}
              placeholder="Password lama (default: danish123)"
              className="w-full px-3 py-2 border border-slate-300 rounded-md"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Password Baru</label>
            <input
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimal 6 karakter"
              className="w-full px-3 py-2 border border-slate-300 rounded-md"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Konfirmasi Password Baru</label>
            <input
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Ulangi password baru"
              className="w-full px-3 py-2 border border-slate-300 rounded-md"
            />
          </div>
        </div>

        {authError && (
          <div role="alert" className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
            {authError}
          </div>
        )}
        {authSuccess && (
          <div role="status" className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2 flex items-center gap-1.5">
            <Check className="w-3.5 h-3.5" />
            {authSuccess}
          </div>
        )}

        <div className="flex justify-end pt-2 border-t border-slate-100">
          <button
            type="submit"
            disabled={savingAuth}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-60 rounded-lg"
          >
            <KeyRound className="w-3.5 h-3.5" />
            {savingAuth ? 'Menyimpan...' : 'Perbarui Password'}
          </button>
        </div>
      </form>
    </div>
  );
};
