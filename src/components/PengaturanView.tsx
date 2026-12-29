import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  DatabaseBackup,
  Download,
  FileSpreadsheet,
  KeyRound,
  RotateCcw,
  Save,
  Store,
  Upload,
} from 'lucide-react';
import { AppDatabase, MonthlySheetData, StoreIdentity } from '../types/bookkeeping';
import { STORE_IDENTITY } from '../data/initialData';
import {
  loadStoredAdminConfig,
  saveAdminCredentials,
  verifyAdminCredentials,
} from '../utils/adminAuth';
import {
  ParsedBackupResult,
  exportFullDatabaseBackupJson,
  exportKasHarianCsv,
  exportLabaRugiCsv,
  exportPembelianCsv,
  exportPenjualanCsv,
  parseDatabaseBackupJson,
} from '../utils/exportCsv';

interface PengaturanViewProps {
  store: StoreIdentity;
  db: AppDatabase;
  activeMonth: MonthlySheetData;
  onSaveStore: (next: StoreIdentity) => void;
  onRestoreDatabase: (nextDb: AppDatabase) => void;
  currentUsername: string;
  onChangeUsername: (nextUsername: string) => void;
}

export const PengaturanView: React.FC<PengaturanViewProps> = ({
  store,
  db,
  activeMonth,
  onSaveStore,
  onRestoreDatabase,
  currentUsername,
  onChangeUsername,
}) => {
  const [form, setForm] = useState<StoreIdentity>(store);
  const [savedStoreToast, setSavedStoreToast] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [pendingRestore, setPendingRestore] = useState<ParsedBackupResult | null>(null);
  const [backupError, setBackupError] = useState('');
  const [backupSuccess, setBackupSuccess] = useState('');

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

  const handleSelectBackupFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setBackupError('');
    setBackupSuccess('');
    setPendingRestore(null);
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseDatabaseBackupJson(text);
      setPendingRestore(parsed);
    } catch (err) {
      setBackupError(err instanceof Error ? err.message : 'Gagal membaca file backup.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleConfirmRestore = () => {
    if (!pendingRestore) return;
    onRestoreDatabase(pendingRestore.db);
    setBackupSuccess(
      `Data berhasil dipulihkan (${pendingRestore.monthCount} bulan, ${pendingRestore.orderCount} baris penjualan).`
    );
    setPendingRestore(null);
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

      {/* Backup, Restore & Excel CSV Export Card */}
      <div className="bg-white border border-[#E2E6EC] rounded-xl p-6 space-y-5">
        <div className="flex items-start gap-3 pb-4 border-b border-slate-200">
          <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <DatabaseBackup className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">Backup, Restore &amp; Ekspor Excel CSV</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Unduh cadangan penuh seluruh bulan, aset mesin, katalog, pelanggan, dan stok dalam format JSON, atau ekspor laporan bulan aktif ({activeMonth.label}) ke CSV untuk Microsoft Excel.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              exportFullDatabaseBackupJson(db);
              setBackupError('');
              setBackupSuccess('File backup penuh (.json) berhasil diunduh.');
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1E56A0] hover:bg-[#163F77] rounded-lg"
          >
            <Download className="w-3.5 h-3.5" />
            Unduh Backup Lengkap (.json)
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleSelectBackupFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg"
          >
            <Upload className="w-3.5 h-3.5" />
            Pulihkan dari File Backup
          </button>
        </div>

        {pendingRestore && (
          <div className="bg-amber-50 border border-amber-300 rounded-lg p-4 text-xs text-amber-950 space-y-3">
            <div>
              <strong>Konfirmasi Restore Data:</strong> File backup berisi{' '}
              <strong>{pendingRestore.monthCount} bulan</strong> dan{' '}
              <strong>{pendingRestore.orderCount} baris penjualan</strong>
              {pendingRestore.exportedAt ? ` (dibuat ${pendingRestore.exportedAt.slice(0, 10)})` : ''}.
              Seluruh data lokal saat ini akan diganti dengan isi backup tersebut.
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleConfirmRestore}
                className="px-3.5 py-1.5 font-semibold text-white bg-amber-700 hover:bg-amber-800 rounded-md"
              >
                Ya, Pulihkan Data
              </button>
              <button
                type="button"
                onClick={() => setPendingRestore(null)}
                className="px-3.5 py-1.5 font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md"
              >
                Batal
              </button>
            </div>
          </div>
        )}

        {backupError && (
          <div role="alert" className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
            {backupError}
          </div>
        )}
        {backupSuccess && (
          <div role="status" className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2 flex items-center gap-1.5">
            <Check className="w-3.5 h-3.5" />
            {backupSuccess}
          </div>
        )}

        <div className="pt-3 border-t border-slate-100 space-y-2.5">
          <div className="text-xs font-bold text-slate-800">
            Ekspor Cepat CSV (Bulan Aktif: {activeMonth.label})
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
            <button
              type="button"
              onClick={() => exportPenjualanCsv(activeMonth.penjualan, activeMonth.label)}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Penjualan
            </button>
            <button
              type="button"
              onClick={() => exportKasHarianCsv(activeMonth.kasHarian, activeMonth.label)}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Kas Harian
            </button>
            <button
              type="button"
              onClick={() => exportPembelianCsv('bahan', activeMonth.pembelianBahan, activeMonth.label)}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Pembelian Bahan
            </button>
            <button
              type="button"
              onClick={() => exportPembelianCsv('atk', activeMonth.pembelianAtk, activeMonth.label)}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Pembelian ATK
            </button>
            <button
              type="button"
              onClick={() => exportLabaRugiCsv(activeMonth, db.asetMesin)}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Laba Rugi
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
