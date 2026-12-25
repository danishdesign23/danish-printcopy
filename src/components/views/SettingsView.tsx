import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Download,
  HardDrive,
  KeyRound,
  RotateCcw,
  Save,
  ShieldCheck,
  Store,
  Target,
  Trash2,
  Upload,
} from 'lucide-react';
import { STORE_INFO } from '../../lib/brand';
import { formatRupiah } from '../../lib/formulas';
import { STORAGE_KEYS } from '../../lib/localStore';
import type { WorkspaceBackupData } from '../../lib/repository';
import type { LocalSessionUser, WorkspaceSettings } from '../../lib/types';

interface SettingsViewProps {
  user: LocalSessionUser;
  settings: WorkspaceSettings | null;
  backupSnapshot: WorkspaceBackupData;
  onSaveSettings: (
    next: Partial<
      Pick<
        WorkspaceSettings,
        | 'storeName'
        | 'storeAddress'
        | 'storePhone'
        | 'bankName'
        | 'bankAccountNumber'
        | 'bankAccountHolder'
        | 'notaDisclaimer'
        | 'monthlyRevenueTarget'
      >
    >
  ) => Promise<void>;
  onRestoreBackup: (data: WorkspaceBackupData) => Promise<void>;
  onResetDefaults: () => Promise<void>;
  onUpdateAdminProfile: (params: { displayName: string; email: string }) => void;
  onChangeAdminPassword: (params: { currentPassword: string; newPassword: string }) => Promise<void>;
  onNotify: (msg: string, kind?: 'ok' | 'err') => void;
}

export function SettingsView({
  user,
  settings,
  backupSnapshot,
  onSaveSettings,
  onRestoreBackup,
  onResetDefaults,
  onUpdateAdminProfile,
  onChangeAdminPassword,
  onNotify,
}: SettingsViewProps) {
  const [storeName, setStoreName] = useState(settings?.storeName || STORE_INFO.name);
  const [storeAddress, setStoreAddress] = useState(settings?.storeAddress || STORE_INFO.address);
  const [storePhone, setStorePhone] = useState(settings?.storePhone || STORE_INFO.phoneDisplay);
  const [bankName, setBankName] = useState(settings?.bankName || STORE_INFO.bankName);
  const [bankAccountNumber, setBankAccountNumber] = useState(
    settings?.bankAccountNumber || STORE_INFO.bankAccountNumber
  );
  const [bankAccountHolder, setBankAccountHolder] = useState(
    settings?.bankAccountHolder || STORE_INFO.bankAccountHolder
  );
  const [notaDisclaimer, setNotaDisclaimer] = useState(
    settings?.notaDisclaimer || STORE_INFO.notaDisclaimer
  );
  const [monthlyTargetInput, setMonthlyTargetInput] = useState(
    String(settings?.monthlyRevenueTarget ?? 0)
  );
  const [saving, setSaving] = useState(false);

  // Admin account management
  const [adminName, setAdminName] = useState(user.displayName);
  const [adminEmail, setAdminEmail] = useState(user.email);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [pendingBackup, setPendingBackup] = useState<WorkspaceBackupData | null>(null);
  const [restoring, setRestoring] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [resetting, setResetting] = useState(false);

  useEffect(() => {
    setStoreName(settings?.storeName || STORE_INFO.name);
    setStoreAddress(settings?.storeAddress || STORE_INFO.address);
    setStorePhone(settings?.storePhone || STORE_INFO.phoneDisplay);
    setBankName(settings?.bankName || STORE_INFO.bankName);
    setBankAccountNumber(settings?.bankAccountNumber || STORE_INFO.bankAccountNumber);
    setBankAccountHolder(settings?.bankAccountHolder || STORE_INFO.bankAccountHolder);
    setNotaDisclaimer(settings?.notaDisclaimer || STORE_INFO.notaDisclaimer);
    setMonthlyTargetInput(String(settings?.monthlyRevenueTarget ?? 0));
  }, [settings]);

  useEffect(() => {
    setAdminName(user.displayName);
    setAdminEmail(user.email);
  }, [user]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveSettings({
        storeName: storeName.trim() || STORE_INFO.name,
        storeAddress: storeAddress.trim() || STORE_INFO.address,
        storePhone: storePhone.trim() || STORE_INFO.phoneDisplay,
        bankName: bankName.trim() || STORE_INFO.bankName,
        bankAccountNumber: bankAccountNumber.trim() || STORE_INFO.bankAccountNumber,
        bankAccountHolder: bankAccountHolder.trim() || STORE_INFO.bankAccountHolder,
        notaDisclaimer: notaDisclaimer.trim() || STORE_INFO.notaDisclaimer,
        monthlyRevenueTarget: Math.max(0, Math.round(Number(monthlyTargetInput) || 0)),
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAdminProfile = (e: FormEvent) => {
    e.preventDefault();
    try {
      onUpdateAdminProfile({ displayName: adminName, email: adminEmail });
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal memperbarui profil admin.', 'err');
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    setChangingPassword(true);
    try {
      await onChangeAdminPassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal mengganti password.', 'err');
    } finally {
      setChangingPassword(false);
    }
  };

  const handleResetDefault = () => {
    setStoreName(STORE_INFO.name);
    setStoreAddress(STORE_INFO.address);
    setStorePhone(STORE_INFO.phoneDisplay);
    setBankName(STORE_INFO.bankName);
    setBankAccountNumber(STORE_INFO.bankAccountNumber);
    setBankAccountHolder(STORE_INFO.bankAccountHolder);
    setNotaDisclaimer(STORE_INFO.notaDisclaimer);
  };

  const handleDownloadBackup = () => {
    const json = JSON.stringify(backupSnapshot, null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateTag = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `backup-danish-printcopy-${dateTag}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onNotify(`Backup JSON berhasil diunduh (${dateTag}).`);
  };

  const handlePickFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as WorkspaceBackupData;
      if (!parsed || typeof parsed !== 'object') {
        onNotify('Format file backup JSON tidak valid.', 'err');
        return;
      }
      setPendingBackup(parsed);
    } catch {
      onNotify('Gagal membaca file JSON backup.', 'err');
    }
  };

  const handleConfirmRestore = async () => {
    if (!pendingBackup) return;
    setRestoring(true);
    try {
      await onRestoreBackup(pendingBackup);
      setPendingBackup(null);
    } finally {
      setRestoring(false);
    }
  };

  const handleConfirmResetWorkspace = async () => {
    setResetting(true);
    try {
      await onResetDefaults();
      setConfirmResetOpen(false);
    } finally {
      setResetting(false);
    }
  };

  const counts = {
    orders: backupSnapshot.orders?.length || 0,
    cashEntries: backupSnapshot.cashEntries?.length || 0,
    hppBahan: backupSnapshot.hppBahan?.length || 0,
    hppAtk: backupSnapshot.hppAtk?.length || 0,
    dailyClosings: backupSnapshot.dailyClosings?.length || 0,
    products: backupSnapshot.products?.length || 0,
    inventory: backupSnapshot.inventory?.length || 0,
  };

  return (
    <div className="space-y-5 max-w-4xl">
      {/* Store Profile Form */}
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="bg-white border border-slate-200 rounded-lg p-5 space-y-5"
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-3">
          <div className="flex items-start gap-2.5">
            <Store className="w-5 h-5 text-blue-900 mt-0.5 shrink-0" />
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Profil Toko, Rekening &amp; Nota
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Perubahan otomatis tampil di sidebar, nota A5/A4, dan struk thermal 80mm.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleResetDefault}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-600 bg-slate-100 rounded-md hover:bg-slate-200 whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Form</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Nama Toko</label>
            <input
              type="text"
              maxLength={120}
              value={storeName}
              onChange={(e) => setStoreName(e.target.value)}
              className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Nomor Telepon / WA
            </label>
            <input
              type="text"
              maxLength={80}
              value={storePhone}
              onChange={(e) => setStorePhone(e.target.value)}
              className="w-full px-3 py-1.5 text-sm font-mono border border-slate-200 rounded-md"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">Alamat Toko</label>
            <input
              type="text"
              maxLength={240}
              value={storeAddress}
              onChange={(e) => setStoreAddress(e.target.value)}
              className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Nama Bank</label>
            <input
              type="text"
              maxLength={40}
              value={bankName}
              onChange={(e) => setBankName(e.target.value)}
              className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Nomor Rekening</label>
            <input
              type="text"
              maxLength={60}
              value={bankAccountNumber}
              onChange={(e) => setBankAccountNumber(e.target.value)}
              className="w-full px-3 py-1.5 text-sm font-mono border border-slate-200 rounded-md"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Atas Nama Rekening
            </label>
            <input
              type="text"
              maxLength={120}
              value={bankAccountHolder}
              onChange={(e) => setBankAccountHolder(e.target.value)}
              className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-md"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Catatan Perhatian di Nota / Struk
            </label>
            <textarea
              rows={2}
              maxLength={400}
              value={notaDisclaimer}
              onChange={(e) => setNotaDisclaimer(e.target.value)}
              className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-md resize-none"
            />
          </div>
        </div>

        <div className="pt-3 border-t border-slate-200 space-y-2.5">
          <div className="flex items-center gap-2">
            <Target className="w-4 h-4 text-emerald-700" />
            <h3 className="text-sm font-semibold text-slate-900">Target Omzet Bulanan</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
            <input
              type="number"
              min="0"
              value={monthlyTargetInput}
              onChange={(e) => setMonthlyTargetInput(e.target.value)}
              placeholder="Contoh: 25000000"
              className="w-full px-3 py-1.5 text-sm font-mono tabular-nums border border-slate-200 rounded-md"
            />
            <p className="text-xs text-slate-500">
              {Number(monthlyTargetInput) > 0
                ? `Target aktif: ${formatRupiah(Number(monthlyTargetInput))} (tampil di Dashboard).`
                : 'Isi lebih dari Rp0 untuk menampilkan progress bar target di Dashboard.'}
            </p>
          </div>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-900 rounded-md hover:bg-blue-800 disabled:opacity-60 transition-colors"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'Menyimpan...' : 'Simpan Pengaturan'}</span>
          </button>
        </div>
      </form>

      {/* Backup, Restore & Reset (localStorage JSON) */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
        <div className="flex items-start gap-2.5">
          <HardDrive className="w-5 h-5 text-teal-700 mt-0.5 shrink-0" />
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Penyimpanan Lokal, Backup &amp; Restore Data (JSON)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Seluruh data disimpan persisten di <span className="font-mono">localStorage</span>{' '}
              browser Anda tanpa Firebase atau backend server. Unduh backup rutin untuk keamanan
              data.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="bg-slate-50 border border-slate-200 rounded-md p-2.5">
            <p className="text-slate-500">Order Digital</p>
            <p className="font-mono tabular-nums font-semibold text-slate-900 text-sm">
              {counts.orders}
            </p>
            <p className="font-mono text-[10px] text-slate-400 mt-0.5">{STORAGE_KEYS.orders}</p>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-md p-2.5">
            <p className="text-slate-500">Kas Harian</p>
            <p className="font-mono tabular-nums font-semibold text-slate-900 text-sm">
              {counts.cashEntries}
            </p>
            <p className="font-mono text-[10px] text-slate-400 mt-0.5">{STORAGE_KEYS.cashflow}</p>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-md p-2.5">
            <p className="text-slate-500">HPP Bahan + ATK</p>
            <p className="font-mono tabular-nums font-semibold text-slate-900 text-sm">
              {counts.hppBahan + counts.hppAtk}
            </p>
            <p className="font-mono text-[10px] text-slate-400 mt-0.5">dp_hpp_bahan / atk</p>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-md p-2.5">
            <p className="text-slate-500">Tutup Buku</p>
            <p className="font-mono tabular-nums font-semibold text-slate-900 text-sm">
              {counts.dailyClosings}
            </p>
            <p className="font-mono text-[10px] text-slate-400 mt-0.5">
              {STORAGE_KEYS.dailyClosings}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleDownloadBackup}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-teal-700 rounded-md hover:bg-teal-800 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Data JSON</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={(e) => void handlePickFile(e)}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Import Data JSON</span>
          </button>

          <button
            type="button"
            onClick={() => setConfirmResetOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-md hover:bg-red-100 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Reset Data ke Default</span>
          </button>
        </div>

        {pendingBackup && (
          <div className="bg-amber-50 border border-amber-200 rounded-md p-4 space-y-3">
            <div>
              <p className="text-xs font-semibold text-amber-900">
                Konfirmasi Import Data Backup
              </p>
              <p className="text-[11px] text-amber-800 mt-0.5">
                File berisi {pendingBackup.orders?.length || 0} order,{' '}
                {pendingBackup.cashEntries?.length || 0} kas harian,{' '}
                {(pendingBackup.hppBahan?.length || 0) + (pendingBackup.hppAtk?.length || 0)} item HPP,
                dan {pendingBackup.dailyClosings?.length || 0} tutup buku. Data dengan ID sama akan diperbarui.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={restoring}
                onClick={() => void handleConfirmRestore()}
                className="px-3.5 py-1.5 text-xs font-medium text-white bg-amber-700 rounded-md hover:bg-amber-800 disabled:opacity-60"
              >
                {restoring ? 'Memulihkan...' : 'Ya, Import Data'}
              </button>
              <button
                type="button"
                disabled={restoring}
                onClick={() => setPendingBackup(null)}
                className="px-3.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50"
              >
                Batal
              </button>
            </div>
          </div>
        )}

        {confirmResetOpen && (
          <div className="bg-red-50 border border-red-200 rounded-md p-4 space-y-3">
            <div>
              <p className="text-xs font-semibold text-red-900">
                Konfirmasi Reset Seluruh Data ke Default
              </p>
              <p className="text-[11px] text-red-800 mt-0.5">
                Semua Order Digital, Kas Harian, HPP Bahan/ATK, dan Tutup Buku di{' '}
                <span className="font-mono">localStorage</span> akan dihapus, serta Aset Mesin,
                Beban Tetap, Katalog Produk, Stok Bahan, dan Pengaturan Toko dikembalikan ke nilai
                bawaan. Akun login admin Anda tetap tersimpan.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={resetting}
                onClick={() => void handleConfirmResetWorkspace()}
                className="px-3.5 py-1.5 text-xs font-medium text-white bg-red-700 rounded-md hover:bg-red-800 disabled:opacity-60"
              >
                {resetting ? 'Mereset...' : 'Ya, Reset ke Default'}
              </button>
              <button
                type="button"
                disabled={resetting}
                onClick={() => setConfirmResetOpen(false)}
                className="px-3.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50"
              >
                Batal
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Local Admin Account Card */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-5">
        <div className="flex items-start gap-2.5 border-b border-slate-200 pb-3">
          <ShieldCheck className="w-5 h-5 text-blue-900 mt-0.5 shrink-0" />
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Akun Admin Lokal</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Kelola profil dan password login admin yang tersimpan ter-hash di{' '}
              <span className="font-mono">{STORAGE_KEYS.adminAccount}</span>.
            </p>
          </div>
        </div>

        <form onSubmit={handleSaveAdminProfile} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Nama Admin</label>
            <input
              type="text"
              required
              maxLength={80}
              value={adminName}
              onChange={(e) => setAdminName(e.target.value)}
              className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Email / Username
            </label>
            <input
              type="text"
              required
              maxLength={120}
              value={adminEmail}
              onChange={(e) => setAdminEmail(e.target.value)}
              className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-md"
            />
          </div>
          <div className="sm:col-span-2 flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-900 rounded-md hover:bg-blue-800 transition-colors"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Simpan Profil Admin</span>
            </button>
          </div>
        </form>

        <form
          onSubmit={(e) => void handleChangePassword(e)}
          className="pt-4 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-4"
        >
          <div className="sm:col-span-2 flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-slate-600" />
            <h3 className="text-xs font-semibold text-slate-900">Ubah Password Admin</h3>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Password Saat Ini
            </label>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Password Baru</label>
            <input
              type="password"
              required
              minLength={4}
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimal 4 karakter"
              className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-md"
            />
          </div>
          <div className="sm:col-span-2 flex justify-end">
            <button
              type="submit"
              disabled={changingPassword}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 disabled:opacity-60 transition-colors"
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>{changingPassword ? 'Mengubah...' : 'Ubah Password'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
