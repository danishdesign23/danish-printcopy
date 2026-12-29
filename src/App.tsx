import React, { useEffect, useMemo, useState } from 'react';
import { CloudUpload, Code2, Loader2, Menu, Plus, Trash2 } from 'lucide-react';
import {
  AppDatabase,
  AsetMesinItem,
  BebanTetapItem,
  KasHarianItem,
  KatalogProdukItem,
  ModuleKey,
  PelangganItem,
  PembelianItem,
  PenjualanItem,
  StokBahanItem,
  StoreIdentity,
} from './types/bookkeeping';
import {
  INITIAL_ASET_MESIN,
  STORE_IDENTITY,
  createEmptyMonth,
  createInitialDatabase,
  createSimulationMonthData,
  getNextMonthKey,
  getOrderPaidAndPiutang,
} from './data/initialData';
import {
  isValidGasWebAppUrl,
  pushKasToGas,
  pushLunasiToGas,
  pushOrdersToGas,
  pushPembelianToGas,
  syncMonthToGas,
} from './utils/gasSync';
import { LoginView } from './components/LoginView';
import { Sidebar } from './components/Sidebar';
import { DashboardView } from './components/DashboardView';
import { PenjualanView } from './components/PenjualanView';
import { KasHarianView } from './components/KasHarianView';
import { PembelianView } from './components/PembelianView';
import { AsetMesinView } from './components/AsetMesinView';
import { LabaRugiView } from './components/LabaRugiView';
import { KatalogView, PelangganView, StokView } from './components/MasterDataViews';
import { GasCodeView } from './components/GasCodeView';
import { PengaturanView } from './components/PengaturanView';
import { ReceiptModal } from './components/ReceiptModal';

const DB_STORAGE_KEY = 'danish_printcopy_db_v1';
const AUTH_STORAGE_KEY = 'danish_printcopy_auth_v1';

const MODULE_META: Record<ModuleKey, { title: string; subtitle: string }> = {
  dashboard: { title: 'Dashboard Keuangan', subtitle: 'Ringkasan pendapatan, HPP, laba bersih, dan aset mesin' },
  penjualan: { title: 'Penjualan Digital', subtitle: 'Transaksi harian multi-item terpetakan ke kolom B–S' },
  kas_harian: { title: 'Kas Harian', subtitle: 'Cash/Debit Digital & Fotocopy serta pengeluaran operasional (U–AA)' },
  pembelian_bahan: { title: 'Pembelian Bahan Digital Printing', subtitle: 'Tinta, banner, dan supplier terpetakan ke kolom AC–AH' },
  pembelian_atk: { title: 'Pembelian ATK', subtitle: 'Kertas, alat tulis, dan restok otomatis (AJ–AO)' },
  aset_mesin: { title: 'Aset Mesin', subtitle: '25 unit mesin awal senilai Rp538.640.000 (AQ–AR)' },
  laba_rugi: { title: 'Laporan Laba Rugi', subtitle: 'Laporan otomatis terhubung Kas, HPP, Mesin, dan beban tetap (AT–AV)' },
  katalog: { title: 'Katalog Produk', subtitle: 'Daftar harga acuan untuk input cepat penjualan digital' },
  pelanggan: { title: 'Data Pelanggan', subtitle: 'Database customer, instansi, dan kontak WhatsApp' },
  stok: { title: 'Stok Bahan & ATK', subtitle: 'Pantau persediaan dan peringatan batas minimum stok' },
  gas_code: { title: 'Kode Google Apps Script', subtitle: 'Code.gs, Login.html, Index.html, dan appsscript.json siap tempel' },
  pengaturan: { title: 'Pengaturan', subtitle: 'Profil toko, rekening/QRIS, backup & restore data, serta akun admin' },
};

export default function App() {
  const [authUser, setAuthUser] = useState<string | null>(() => {
    try {
      return localStorage.getItem(AUTH_STORAGE_KEY);
    } catch {
      return null;
    }
  });

  const [db, setDb] = useState<AppDatabase>(() => {
    try {
      const saved = localStorage.getItem(DB_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as AppDatabase;
        if (parsed && parsed.months && parsed.activeMonthKey && parsed.months[parsed.activeMonthKey]) {
          return parsed;
        }
      }
    } catch {
      // ignore corrupted storage
    }
    return createInitialDatabase();
  });

  const [activeModule, setActiveModule] = useState<ModuleKey>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [receiptOrder, setReceiptOrder] = useState<PenjualanItem | null>(null);
  const [pendingDeleteOrder, setPendingDeleteOrder] = useState<PenjualanItem | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(db));
    } catch {
      // ignore storage quota errors
    }
  }, [db]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((cur) => (cur === msg ? null : cur));
    }, 3000);
  };

  const monthKeys = useMemo(() => Object.keys(db.months).sort(), [db.months]);
  const monthLabels = useMemo(() => {
    const map: Record<string, string> = {};
    monthKeys.forEach((k) => {
      map[k] = db.months[k].label;
    });
    return map;
  }, [db.months, monthKeys]);

  const activeMonth = db.months[db.activeMonthKey];
  const lowStockCount = useMemo(
    () => db.stok.filter((s) => s.stokSaatIni <= s.stokMinimum).length,
    [db.stok]
  );

  const handleLogin = (username: string) => {
    setAuthUser(username);
    try {
      localStorage.setItem(AUTH_STORAGE_KEY, username);
    } catch {
      // ignore
    }
  };

  const handleLogout = () => {
    setAuthUser(null);
    try {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const updateActiveMonth = (updater: (m: typeof activeMonth) => typeof activeMonth) => {
    setDb((prev) => ({
      ...prev,
      months: {
        ...prev.months,
        [prev.activeMonthKey]: updater(prev.months[prev.activeMonthKey]),
      },
    }));
  };

  const handleCreateNextMonth = () => {
    const lastKey = monthKeys[monthKeys.length - 1] || db.activeMonthKey;
    const nextKey = getNextMonthKey(lastKey);
    if (db.months[nextKey]) {
      setDb((prev) => ({ ...prev, activeMonthKey: nextKey }));
      showToast(`Beralih ke sheet ${db.months[nextKey].label}.`);
      return;
    }
    const created = createEmptyMonth(nextKey);
    setDb((prev) => ({
      ...prev,
      activeMonthKey: nextKey,
      months: { ...prev.months, [nextKey]: created },
    }));
    showToast(`Sheet baru ${created.label} dibuat dengan format & beban tetap yang sama.`);
  };

  const handleLoadSimulation = () => {
    const sim = createSimulationMonthData(db.activeMonthKey);
    setDb((prev) => ({
      ...prev,
      months: { ...prev.months, [prev.activeMonthKey]: sim },
    }));
    showToast(`Contoh transaksi untuk ${sim.label} berhasil dimuat.`);
  };

  const activeStore: StoreIdentity = useMemo(
    () => ({ ...STORE_IDENTITY, ...(db.storeConfig || {}) }),
    [db.storeConfig]
  );

  const handleSaveStore = (nextStore: StoreIdentity) => {
    setDb((prev) => ({ ...prev, storeConfig: nextStore }));
    showToast('Profil & identitas toko berhasil disimpan.');
  };

  const handleRestoreDatabase = (nextDb: AppDatabase) => {
    setDb(nextDb);
    showToast('Seluruh data berhasil dipulihkan dari file backup.');
  };

  const gasWebAppUrl = db.gasWebAppUrl || '';
  const gasAutoSync = db.gasAutoSync !== false;
  const gasSyncKey = db.gasSyncKey || '';
  const canAutoSync = isValidGasWebAppUrl(gasWebAppUrl) && gasAutoSync;

  const handleChangeGasConfig = (patch: {
    gasWebAppUrl?: string;
    gasAutoSync?: boolean;
    gasSyncKey?: string;
  }) => {
    setDb((prev) => ({ ...prev, ...patch }));
  };

  const handleSyncActiveMonth = async () => {
    if (!isValidGasWebAppUrl(gasWebAppUrl)) {
      setActiveModule('gas_code');
      showToast('Tempel URL Web App (/exec) terlebih dahulu di halaman Kode Apps Script.');
      return;
    }
    setIsSyncing(true);
    try {
      const res = await syncMonthToGas(gasWebAppUrl, activeMonth, db.asetMesin, activeStore, gasSyncKey);
      const syncedAt = res.time || new Date().toISOString();
      setDb((prev) => ({ ...prev, gasLastSyncedAt: syncedAt }));
      showToast(`Sheet ${res.sheetName || activeMonth.label} berhasil disinkronkan ke Google Sheets.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal sinkronisasi ke Google Sheets.');
    } finally {
      setIsSyncing(false);
    }
  };

  const runAutoSync = (task: () => Promise<unknown>, okMessage: string) => {
    if (!canAutoSync) return;
    task()
      .then(() => {
        setDb((prev) => ({ ...prev, gasLastSyncedAt: new Date().toISOString() }));
        showToast(okMessage);
      })
      .catch((err) => {
        showToast(
          `Tersimpan lokal, gagal kirim ke Sheets: ${err instanceof Error ? err.message : 'Periksa URL /exec.'}`
        );
      });
  };

  // Penjualan handlers (with automatic Kas Harian & Piutang sync)
  const buildAutoKasFromOrder = (
    first: PenjualanItem,
    totalOrder: number,
    existingKas: KasHarianItem[]
  ): KasHarianItem | null => {
    const { paid } = getOrderPaidAndPiutang({
      subTotal: totalOrder,
      metodeBayar: first.metodeBayar,
    });
    if (paid <= 0) return null;
    const isCash =
      first.metodeBayar === 'Lunas Cash' ||
      (first.metodeBayar === 'DP 75%' && first.dpChannel === 'Cash');
    const kasRow = existingKas.length > 0 ? Math.max(...existingKas.map((x) => x.sheetRow || 3)) + 1 : 4;
    const ketLabel =
      first.metodeBayar === 'DP 75%'
        ? `DP 75% ${first.namaCustomer} (${first.dpChannel || 'Transfer'})`
        : `${first.metodeBayar} ${first.namaCustomer}`;
    return {
      id: `kas-auto-${Date.now()}`,
      sheetRow: kasRow,
      tanggal: first.tanggal,
      cashDigital: isCash ? paid : 0,
      debitDigital: isCash ? 0 : paid,
      cashFc: 0,
      debitFc: 0,
      out: 0,
      keterangan: ketLabel,
      linkedNota: first.noNota,
      linkedType: 'penjualan',
    };
  };

  const handleAddOrders = (newItems: PenjualanItem[]) => {
    const first = newItems[0];
    const orderTotal = newItems.reduce((s, it) => s + it.subTotal, 0);
    const previewAutoKas = first
      ? buildAutoKasFromOrder(first, orderTotal, activeMonth.kasHarian)
      : null;
    const kasAddedAmount = previewAutoKas
      ? previewAutoKas.cashDigital + previewAutoKas.debitDigital
      : 0;

    setDb((prev) => {
      const m = prev.months[prev.activeMonthKey];
      let nextPelanggan = prev.pelanggan;
      if (first && first.namaCustomer) {
        const exists = prev.pelanggan.some(
          (p) => p.nama.toLowerCase() === first.namaCustomer.toLowerCase()
        );
        if (!exists) {
          nextPelanggan = [
            ...prev.pelanggan,
            {
              id: `p-${Date.now()}`,
              nama: first.namaCustomer,
              telepon: first.noTelepon,
              instansi: '',
              alamat: '',
              platformFavorit: first.platform,
              catatan: 'Ditambahkan otomatis dari transaksi',
            },
          ];
        }
      }

      const autoKas = first ? buildAutoKasFromOrder(first, orderTotal, m.kasHarian) : null;

      return {
        ...prev,
        pelanggan: nextPelanggan,
        months: {
          ...prev.months,
          [prev.activeMonthKey]: {
            ...m,
            penjualan: [...m.penjualan, ...newItems],
            kasHarian: autoKas ? [...m.kasHarian, autoKas] : m.kasHarian,
          },
        },
      };
    });

    showToast(
      kasAddedAmount > 0
        ? `${newItems.length} item disimpan & otomatis masuk Kas Harian.`
        : `${newItems.length} item disimpan sebagai Piutang (Belum Lunas).`
    );

    runAutoSync(
      () => pushOrdersToGas(gasWebAppUrl, activeMonth.label, newItems, previewAutoKas, gasSyncKey),
      `Order ${first?.noNota || ''} otomatis terkirim ke Google Sheets.`
    );
  };

  const handleLunasiNota = (noNota: string, metode: 'Lunas Cash' | 'Lunas Transfer') => {
    let settledAmount = 0;
    setDb((prev) => {
      const m = prev.months[prev.activeMonthKey];
      const targetItems = m.penjualan.filter((p) => p.noNota === noNota);
      if (targetItems.length === 0) return prev;
      const sisa = targetItems.reduce((s, it) => s + getOrderPaidAndPiutang(it).piutang, 0);
      settledAmount = sisa;
      const first = targetItems[0];
      const isCash = metode === 'Lunas Cash';
      const today = new Date().toISOString().slice(0, 10);
      const kasRow = m.kasHarian.length > 0 ? Math.max(...m.kasHarian.map((x) => x.sheetRow || 3)) + 1 : 4;

      const updatedPenjualan = m.penjualan.map((p) =>
        p.noNota === noNota ? { ...p, metodeBayar: metode } : p
      );
      const settlementKas: KasHarianItem | null =
        sisa > 0
          ? {
              id: `kas-lunas-${Date.now()}`,
              sheetRow: kasRow,
              tanggal: today,
              cashDigital: isCash ? sisa : 0,
              debitDigital: isCash ? 0 : sisa,
              cashFc: 0,
              debitFc: 0,
              out: 0,
              keterangan: `Pelunasan ${first.namaCustomer} (${isCash ? 'Cash' : 'Transfer'})`,
              linkedNota: noNota,
              linkedType: 'pelunasan',
            }
          : null;

      return {
        ...prev,
        months: {
          ...prev.months,
          [prev.activeMonthKey]: {
            ...m,
            penjualan: updatedPenjualan,
            kasHarian: settlementKas ? [...m.kasHarian, settlementKas] : m.kasHarian,
          },
        },
      };
    });
    showToast(
      settledAmount > 0
        ? `Nota ${noNota} dilunasi (${metode}) & otomatis masuk Kas Harian.`
        : `Status nota ${noNota} diperbarui menjadi ${metode}.`
    );
    runAutoSync(
      () => pushLunasiToGas(gasWebAppUrl, activeMonth.label, noNota, metode, gasSyncKey),
      `Pelunasan ${noNota} otomatis terkirim ke Google Sheets.`
    );
  };

  const handleUpdateOrder = (updated: PenjualanItem) => {
    updateActiveMonth((m) => ({
      ...m,
      penjualan: m.penjualan.map((p) => (p.id === updated.id ? updated : p)),
    }));
    showToast(`Pesanan ${updated.noNota} diperbarui.`);
  };

  const handleConfirmDeleteOrder = () => {
    if (!pendingDeleteOrder) return;
    const target = pendingDeleteOrder;
    updateActiveMonth((m) => {
      const nextPenjualan = m.penjualan.filter((p) => p.id !== target.id);
      const stillHasNota = nextPenjualan.some((p) => p.noNota === target.noNota);
      const nextKas = stillHasNota
        ? m.kasHarian
        : m.kasHarian.filter((k) => k.linkedNota !== target.noNota);
      return {
        ...m,
        penjualan: nextPenjualan,
        kasHarian: nextKas,
      };
    });
    setPendingDeleteOrder(null);
    showToast(`Pesanan ${target.noNota} (baris #${target.sheetRow || '-'}) dihapus.`);
  };

  // Kas Harian handlers
  const handleAddKas = (rows: KasHarianItem[]) => {
    updateActiveMonth((m) => ({ ...m, kasHarian: [...m.kasHarian, ...rows] }));
    showToast(`${rows.length} baris kas harian dicatat.`);
    runAutoSync(
      () => pushKasToGas(gasWebAppUrl, activeMonth.label, rows, gasSyncKey),
      `${rows.length} baris Kas Harian terkirim ke Google Sheets.`
    );
  };

  const handleDeleteKas = (id: string) => {
    updateActiveMonth((m) => ({ ...m, kasHarian: m.kasHarian.filter((k) => k.id !== id) }));
    showToast('Baris kas harian dihapus.');
  };

  // Pembelian ATK & Bahan handlers (also auto-update stok)
  const applyRestock = (prevStok: StokBahanItem[], item: PembelianItem): StokBahanItem[] => {
    const idx = prevStok.findIndex(
      (s) => s.namaBahan.toLowerCase() === item.namaBarang.toLowerCase()
    );
    if (idx === -1) return prevStok;
    const next = [...prevStok];
    next[idx] = {
      ...next[idx],
      stokSaatIni: next[idx].stokSaatIni + item.jumlah,
      hargaBeliTerakhir: item.harga || next[idx].hargaBeliTerakhir,
      supplierUtama: item.supplier || next[idx].supplierUtama,
      terakhirUpdate: item.tanggal,
    };
    return next;
  };

  const handleAddPembelian = (mode: 'atk' | 'bahan', newItems: PembelianItem[]) => {
    if (newItems.length === 0) return;
    setDb((prev) => {
      const m = prev.months[prev.activeMonthKey];
      const nextStok = newItems.reduce((acc, item) => applyRestock(acc, item), prev.stok);
      return {
        ...prev,
        stok: nextStok,
        months: {
          ...prev.months,
          [prev.activeMonthKey]:
            mode === 'bahan'
              ? { ...m, pembelianBahan: [...m.pembelianBahan, ...newItems] }
              : { ...m, pembelianAtk: [...m.pembelianAtk, ...newItems] },
        },
      };
    });
    showToast(
      newItems.length === 1
        ? `Pembelian ${newItems[0].namaBarang} dicatat & terhubung ke Laba Rugi.`
        : `${newItems.length} item pembelian dicatat & terhubung ke Laba Rugi.`
    );
    runAutoSync(
      () => pushPembelianToGas(gasWebAppUrl, activeMonth.label, mode, newItems, gasSyncKey),
      `${newItems.length} item pembelian terkirim ke Google Sheets.`
    );
  };

  const handleDeletePembelian = (mode: 'atk' | 'bahan', id: string) => {
    updateActiveMonth((m) =>
      mode === 'bahan'
        ? { ...m, pembelianBahan: m.pembelianBahan.filter((x) => x.id !== id) }
        : { ...m, pembelianAtk: m.pembelianAtk.filter((x) => x.id !== id) }
    );
    showToast('Catatan pembelian dihapus.');
  };

  // Aset Mesin handlers
  const handleAddMesin = (item: AsetMesinItem) => {
    setDb((prev) => ({ ...prev, asetMesin: [...prev.asetMesin, item] }));
    showToast(`Mesin ${item.namaMesin} ditambahkan. Penyusutan otomatis diperbarui.`);
  };

  const handleUpdateMesin = (item: AsetMesinItem) => {
    setDb((prev) => ({
      ...prev,
      asetMesin: prev.asetMesin.map((m) => (m.id === item.id ? item : m)),
    }));
    showToast(`Aset ${item.namaMesin} diperbarui.`);
  };

  const handleDeleteMesin = (id: string) => {
    setDb((prev) => ({ ...prev, asetMesin: prev.asetMesin.filter((m) => m.id !== id) }));
    showToast('Aset mesin dihapus.');
  };

  const handleResetMesin = () => {
    setDb((prev) => ({ ...prev, asetMesin: INITIAL_ASET_MESIN.map((m) => ({ ...m })) }));
    showToast('25 unit mesin awal (Rp538.640.000) dimuat ulang.');
  };

  // Laba Rugi Fixed Expenses
  const handleUpdateBeban = (beban: BebanTetapItem[]) => {
    updateActiveMonth((m) => ({ ...m, bebanTetap: beban }));
  };

  // Master Data handlers
  const handleAddKatalog = (item: KatalogProdukItem) => {
    setDb((prev) => ({ ...prev, katalog: [...prev.katalog, item] }));
    showToast(`Produk ${item.namaProduk} ditambahkan.`);
  };
  const handleDeleteKatalog = (id: string) => {
    setDb((prev) => ({ ...prev, katalog: prev.katalog.filter((k) => k.id !== id) }));
  };

  const handleAddPelanggan = (item: PelangganItem) => {
    setDb((prev) => ({ ...prev, pelanggan: [...prev.pelanggan, item] }));
    showToast(`Pelanggan ${item.nama} disimpan.`);
  };
  const handleDeletePelanggan = (id: string) => {
    setDb((prev) => ({ ...prev, pelanggan: prev.pelanggan.filter((p) => p.id !== id) }));
  };

  const handleAddStok = (item: StokBahanItem) => {
    setDb((prev) => ({ ...prev, stok: [...prev.stok, item] }));
    showToast(`Item stok ${item.namaBahan} ditambahkan.`);
  };
  const handleAdjustStok = (id: string, delta: number) => {
    setDb((prev) => ({
      ...prev,
      stok: prev.stok.map((s) =>
        s.id === id
          ? {
              ...s,
              stokSaatIni: Math.max(0, s.stokSaatIni + delta),
              terakhirUpdate: new Date().toISOString().slice(0, 10),
            }
          : s
      ),
    }));
  };
  const handleDeleteStok = (id: string) => {
    setDb((prev) => ({ ...prev, stok: prev.stok.filter((s) => s.id !== id) }));
  };

  if (!authUser) {
    return <LoginView onLoginSuccess={handleLogin} store={activeStore} />;
  }

  const meta = MODULE_META[activeModule];
  const relatedReceiptItems = receiptOrder
    ? activeMonth.penjualan.filter((p) => p.noNota === receiptOrder.noNota)
    : [];

  return (
    <div className="min-h-screen bg-[#F5F7FA] flex">
      <Sidebar
        activeModule={activeModule}
        onSelectModule={setActiveModule}
        monthKeys={monthKeys}
        activeMonthKey={db.activeMonthKey}
        monthLabels={monthLabels}
        onSelectMonth={(key) => setDb((prev) => ({ ...prev, activeMonthKey: key }))}
        onCreateNextMonth={handleCreateNextMonth}
        lowStockCount={lowStockCount}
        store={activeStore}
        onLogout={handleLogout}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Workspace Header */}
        <header className="no-print sticky top-0 z-30 bg-white border-b border-[#E2E6EC] px-4 sm:px-7 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-1.5 text-slate-600 hover:bg-slate-100 rounded-md shrink-0"
              aria-label="Buka menu navigasi"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-slate-900 truncate">
                {meta.title}
              </h1>
              <p className="text-xs text-slate-500 truncate hidden sm:block">
                {meta.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={isSyncing}
              onClick={handleSyncActiveMonth}
              title={
                isValidGasWebAppUrl(gasWebAppUrl)
                  ? `Kirim & sinkronkan data ${activeMonth.label} ke Google Sheets`
                  : 'Atur URL Web App Google Apps Script untuk sinkronisasi langsung'
              }
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
            >
              {isSyncing ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <CloudUpload className="w-3.5 h-3.5" />
              )}
              <span className="hidden md:inline">
                {isSyncing ? 'Mengirim...' : 'Sinkronkan ke Sheets'}
              </span>
              <span className="md:hidden">Sync</span>
            </button>
            <button
              type="button"
              onClick={handleCreateNextMonth}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Bulan Baru
            </button>
            <button
              type="button"
              onClick={() => setActiveModule('gas_code')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                activeModule === 'gas_code'
                  ? 'bg-slate-900 text-white'
                  : 'bg-[#1E56A0] hover:bg-[#163F77] text-white'
              }`}
            >
              <Code2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Kode Apps Script</span>
              <span className="sm:hidden">GAS</span>
            </button>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 p-4 sm:p-7 max-w-[1440px] w-full mx-auto">
          {activeModule === 'dashboard' && (
            <DashboardView
              monthData={activeMonth}
              allMonths={monthKeys.map((k) => db.months[k])}
              asetMesin={db.asetMesin}
              stok={db.stok}
              onNavigate={setActiveModule}
              onSelectMonth={(key) => setDb((prev) => ({ ...prev, activeMonthKey: key }))}
              onCreateNextMonth={handleCreateNextMonth}
              onLoadSimulation={handleLoadSimulation}
            />
          )}

          {activeModule === 'penjualan' && (
            <PenjualanView
              items={activeMonth.penjualan}
              katalog={db.katalog}
              pelanggan={db.pelanggan}
              store={activeStore}
              monthKey={db.activeMonthKey}
              monthLabel={activeMonth.label}
              onAddItems={handleAddOrders}
              onUpdateItem={handleUpdateOrder}
              onDeleteItem={(item) => setPendingDeleteOrder(item)}
              onLunasiNota={handleLunasiNota}
              onPrintNota={(order) => setReceiptOrder(order)}
            />
          )}

          {activeModule === 'kas_harian' && (
            <KasHarianView
              items={activeMonth.kasHarian}
              monthKey={db.activeMonthKey}
              monthLabel={activeMonth.label}
              onAddItems={handleAddKas}
              onDeleteItem={handleDeleteKas}
            />
          )}

          {activeModule === 'pembelian_bahan' && (
            <PembelianView
              mode="bahan"
              items={activeMonth.pembelianBahan}
              stok={db.stok}
              monthKey={db.activeMonthKey}
              monthLabel={activeMonth.label}
              onAddItems={(newItems) => handleAddPembelian('bahan', newItems)}
              onDeleteItem={(id) => handleDeletePembelian('bahan', id)}
            />
          )}

          {activeModule === 'pembelian_atk' && (
            <PembelianView
              mode="atk"
              items={activeMonth.pembelianAtk}
              stok={db.stok}
              monthKey={db.activeMonthKey}
              monthLabel={activeMonth.label}
              onAddItems={(newItems) => handleAddPembelian('atk', newItems)}
              onDeleteItem={(id) => handleDeletePembelian('atk', id)}
            />
          )}

          {activeModule === 'aset_mesin' && (
            <AsetMesinView
              items={db.asetMesin}
              onAdd={handleAddMesin}
              onUpdate={handleUpdateMesin}
              onDelete={handleDeleteMesin}
              onResetDefault={handleResetMesin}
            />
          )}

          {activeModule === 'laba_rugi' && (
            <LabaRugiView
              monthData={activeMonth}
              asetMesin={db.asetMesin}
              store={activeStore}
              onUpdateBeban={handleUpdateBeban}
            />
          )}

          {activeModule === 'katalog' && (
            <KatalogView
              items={db.katalog}
              onAdd={handleAddKatalog}
              onDelete={handleDeleteKatalog}
            />
          )}

          {activeModule === 'pelanggan' && (
            <PelangganView
              items={db.pelanggan}
              onAdd={handleAddPelanggan}
              onDelete={handleDeletePelanggan}
            />
          )}

          {activeModule === 'stok' && (
            <StokView
              items={db.stok}
              onAdd={handleAddStok}
              onAdjustStok={handleAdjustStok}
              onDelete={handleDeleteStok}
            />
          )}

          {activeModule === 'gas_code' && (
            <GasCodeView
              spreadsheetUrl={db.spreadsheetUrl}
              onChangeSpreadsheetUrl={(url, id) =>
                setDb((prev) => ({ ...prev, spreadsheetUrl: url, spreadsheetId: id }))
              }
              gasWebAppUrl={gasWebAppUrl}
              gasAutoSync={gasAutoSync}
              gasSyncKey={gasSyncKey}
              gasLastSyncedAt={db.gasLastSyncedAt}
              isSyncing={isSyncing}
              activeMonthLabel={activeMonth.label}
              onChangeGasConfig={handleChangeGasConfig}
              onSyncActiveMonth={handleSyncActiveMonth}
              asetMesin={db.asetMesin}
              bebanTetap={activeMonth.bebanTetap}
              store={activeStore}
              defaultAdminUsername={authUser}
            />
          )}

          {activeModule === 'pengaturan' && (
            <PengaturanView
              store={activeStore}
              db={db}
              activeMonth={activeMonth}
              onSaveStore={handleSaveStore}
              onRestoreDatabase={handleRestoreDatabase}
              currentUsername={authUser}
              onChangeUsername={(u) => handleLogin(u)}
            />
          )}
        </main>
      </div>

      {/* Print Receipt Modal */}
      <ReceiptModal
        order={receiptOrder}
        relatedItems={relatedReceiptItems}
        store={activeStore}
        onClose={() => setReceiptOrder(null)}
      />

      {/* Delete Confirmation Modal (replaces window.confirm) */}
      {pendingDeleteOrder && (
        <div className="no-print fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 max-w-md w-full p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-red-50 flex items-center justify-center text-red-700 shrink-0">
                <Trash2 className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Hapus Pesanan &amp; Baris Spreadsheet?</h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Pesanan <strong>{pendingDeleteOrder.noNota}</strong> ({pendingDeleteOrder.namaProduk}) pada <strong>baris #{pendingDeleteOrder.sheetRow || '-'}</strong> akan dihapus. Pada versi Google Apps Script, baris yang sama di Google Sheets langsung dikosongkan tanpa menggeser kolom Kas/Laba Rugi.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPendingDeleteOrder(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteOrder}
                className="px-4 py-2 text-xs font-semibold text-white bg-red-700 hover:bg-red-800 rounded-lg"
              >
                Hapus Pesanan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Subtle Toast Notification */}
      {toast && (
        <div
          role="status"
          className="no-print fixed bottom-5 right-5 z-50 bg-[#0F172A] text-white text-xs font-medium px-4 py-2.5 rounded-lg border border-slate-700 shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
