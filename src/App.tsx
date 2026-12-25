import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  BookOpen,
  Boxes,
  Check,
  Copy,
  Cpu,
  Download,
  FileSpreadsheet,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Moon,
  Package,
  PenTool,
  Phone,
  Plus,
  QrCode,
  RotateCcw,
  Settings,
  Sun,
  Tag,
  Upload,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { AuthGate } from './components/AuthGate';
import { BrandSocialLinks } from './components/BrandSocialLinks';
import { ErrorBoundary } from './components/ErrorBoundary';
import { CashModal } from './components/modals/CashModal';
import { InventoryModal, ProductModal } from './components/modals/CatalogInventoryModals';
import { ImportOrdersModal } from './components/modals/ImportOrdersModal';
import { OrderModal } from './components/modals/OrderModal';
import { QrisModal } from './components/modals/QrisModal';
import { SettleOrderModal } from './components/modals/SettleOrderModal';
import {
  ConfirmDeleteModal,
  ExpenseModal,
  HppModal,
  MachineModal,
  ReceiptModal,
} from './components/modals/SimpleModals';
import { AssetsView } from './components/views/AssetsView';
import { CashView } from './components/views/CashView';
import { CatalogView } from './components/views/CatalogView';
import { CustomersView } from './components/views/CustomersView';
import { DashboardView } from './components/views/DashboardView';
import { HppView } from './components/views/HppView';
import { InventoryView } from './components/views/InventoryView';
import { OrdersView } from './components/views/OrdersView';
import { ProfitLossView } from './components/views/ProfitLossView';
import { SettingsView } from './components/views/SettingsView';
import { LOGO_URL, STORE_INFO } from './lib/brand';
import {
  buildDefaultFixedExpenses,
  buildDefaultInventory,
  buildDefaultMachines,
  buildDefaultProducts,
  DEFAULT_DATE_END,
  DEFAULT_DATE_START,
} from './lib/defaults';
import {
  changeAdminPassword,
  clearSession,
  getCurrentSession,
  hasAdminAccount,
  loginAdminAccount,
  registerAdminAccount,
  resetAdminAndLogout,
  updateAdminProfile,
} from './lib/localAuth';
import { subscribeLocalStore } from './lib/localStore';
import { buildCustomerSummaries, calcFinancialSummary, formatRupiah } from './lib/formulas';
import {
  adjustInventoryStock,
  bulkImportOrders,
  createCashEntry,
  createDailyClosing,
  createFixedExpense,
  createHppItem,
  createInventoryItem,
  createMachine,
  createOrderWithOptionalCash,
  createProductItem,
  deleteCashEntry,
  deleteDailyClosing,
  deleteFixedExpense,
  deleteHppItem,
  deleteInventoryItem,
  deleteMachine,
  deleteOrderRecord,
  deleteProductItem,
  loadWorkspaceSnapshot,
  materializeDefaultExpenses,
  materializeDefaultInventory,
  materializeDefaultMachines,
  materializeDefaultProducts,
  resetWorkspaceToDefaults,
  restoreWorkspaceBackup,
  saveWorkspaceSettings,
  settleOrderPayment,
  updateCashEntry,
  updateFixedExpense,
  updateHppItem,
  updateInventoryItem,
  updateMachine,
  updateOrderRecord,
  updateOrderPickupStatus,
  updateOrderProductionStatus,
  updateOrderStatus,
  updateProductItem,
  type WorkspaceBackupData,
} from './lib/repository';
import type {
  CashEntry,
  CashInput,
  DailyClosing,
  DailyClosingInput,
  FixedExpense,
  FixedExpenseInput,
  HppInput,
  HppItem,
  InventoryInput,
  InventoryItem,
  LocalSessionUser,
  MachineAsset,
  MachineInput,
  OrderInput,
  OrderRecord,
  OrderStatus,
  OrderStockDeduction,
  PaymentMethod,
  PickupStatus,
  ProductCatalogInput,
  ProductCatalogItem,
  ProductionStatus,
  TabId,
  WorkspaceSettings,
} from './lib/types';

const NAV_ITEMS: Array<{ id: TabId; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'orders', label: 'Order Digital', icon: FileSpreadsheet },
  { id: 'cash', label: 'Kas Harian', icon: Wallet },
  { id: 'catalog', label: 'Katalog Produk', icon: Tag },
  { id: 'inventory', label: 'Stok Bahan', icon: Boxes },
  { id: 'customers', label: 'Pelanggan', icon: Users },
  { id: 'hpp_bahan', label: 'HPP Bahan', icon: Package },
  { id: 'hpp_atk', label: 'HPP ATK', icon: PenTool },
  { id: 'assets', label: 'Aset Mesin', icon: Cpu },
  { id: 'profit_loss', label: 'Laba Rugi', icon: BookOpen },
  { id: 'settings', label: 'Pengaturan', icon: Settings },
];

const TAB_TITLES: Record<TabId, string> = {
  dashboard: 'Dashboard',
  orders: 'Order Digital',
  cash: 'Kas Harian',
  catalog: 'Katalog Produk',
  inventory: 'Stok Bahan',
  customers: 'Pelanggan',
  hpp_bahan: 'HPP Bahan',
  hpp_atk: 'HPP ATK',
  assets: 'Aset Mesin',
  profit_loss: 'Laba Rugi',
  settings: 'Pengaturan Toko & Data',
};

function WorkspaceApp() {
  const [user, setUser] = useState<LocalSessionUser | null>(() => getCurrentSession());
  const [accountExists, setAccountExists] = useState<boolean>(() => hasAdminAccount());
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState('');
  const sidebarImportRef = useRef<HTMLInputElement | null>(null);

  const [activeTab, setActiveTab] = useState<TabId>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Theme preference (persisted locally)
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      return localStorage.getItem('danish-theme') === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem('danish-theme', next);
      } catch {
        // Ignore storage errors in restricted contexts
      }
      document.documentElement.classList.toggle('dark', next === 'dark');
      return next;
    });
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  // LocalStorage state
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [cashEntries, setCashEntries] = useState<CashEntry[]>([]);
  const [hppBahan, setHppBahan] = useState<HppItem[]>([]);
  const [hppAtk, setHppAtk] = useState<HppItem[]>([]);
  const [cloudMachines, setCloudMachines] = useState<MachineAsset[]>([]);
  const [cloudExpenses, setCloudExpenses] = useState<FixedExpense[]>([]);
  const [cloudProducts, setCloudProducts] = useState<ProductCatalogItem[]>([]);
  const [cloudInventory, setCloudInventory] = useState<InventoryItem[]>([]);
  const [dailyClosings, setDailyClosings] = useState<DailyClosing[]>([]);
  const [settings, setSettings] = useState<WorkspaceSettings | null>(null);
  const [settingsExist, setSettingsExist] = useState(false);
  const [loadingData, setLoadingData] = useState(false);

  // Local date filter mirrors settings doc for zero-latency updates
  const [tglAwal, setTglAwal] = useState(DEFAULT_DATE_START);
  const [tglAkhir, setTglAkhir] = useState(DEFAULT_DATE_END);

  // Toast feedback
  const [toast, setToast] = useState<{ message: string; kind: 'ok' | 'err' } | null>(null);
  const showToast = useCallback((message: string, kind: 'ok' | 'err' = 'ok') => {
    setToast({ message, kind });
    setTimeout(() => setToast(null), 3600);
  }, []);

  // Modals state
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState<OrderRecord | null>(null);
  const [printOrder, setPrintOrder] = useState<OrderRecord | null>(null);
  const [settleOrder, setSettleOrder] = useState<OrderRecord | null>(null);

  const [cashModalOpen, setCashModalOpen] = useState(false);
  const [editingCash, setEditingCash] = useState<CashEntry | null>(null);

  const [hppModalOpen, setHppModalOpen] = useState(false);
  const [hppVariant, setHppVariant] = useState<'bahan' | 'atk'>('bahan');
  const [editingHpp, setEditingHpp] = useState<HppItem | null>(null);

  const [machineModalOpen, setMachineModalOpen] = useState(false);
  const [editingMachine, setEditingMachine] = useState<MachineAsset | null>(null);

  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<FixedExpense | null>(null);

  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductCatalogItem | null>(null);

  const [inventoryModalOpen, setInventoryModalOpen] = useState(false);
  const [editingInventory, setEditingInventory] = useState<InventoryItem | null>(null);

  const [qrisModalOpen, setQrisModalOpen] = useState(false);
  const [copiedRek, setCopiedRek] = useState(false);

  const [savingDefaults, setSavingDefaults] = useState(false);

  const [confirmDelete, setConfirmDelete] = useState<{
    title: string;
    description: string;
    action: () => Promise<void>;
  } | null>(null);

  const effectiveStoreProfile = useMemo(() => {
    const bankName = settings?.bankName?.trim() || STORE_INFO.bankName;
    const bankAccountNumber =
      settings?.bankAccountNumber?.trim() || STORE_INFO.bankAccountNumber;
    const bankAccountHolder =
      settings?.bankAccountHolder?.trim() || STORE_INFO.bankAccountHolder;
    return {
      name: settings?.storeName?.trim() || STORE_INFO.name,
      address: settings?.storeAddress?.trim() || STORE_INFO.address,
      phoneDisplay: settings?.storePhone?.trim() || STORE_INFO.phoneDisplay,
      bankName,
      bankAccountNumber,
      bankAccountHolder,
      bankAccountLine: `No. Rekening atas nama ${bankAccountHolder} - ${bankName} ${bankAccountNumber}`,
      notaDisclaimer: settings?.notaDisclaimer?.trim() || STORE_INFO.notaDisclaimer,
    };
  }, [settings]);

  const handleCopyRek = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(effectiveStoreProfile.bankAccountNumber);
      setCopiedRek(true);
      showToast(
        `No. Rekening ${effectiveStoreProfile.bankName} ${effectiveStoreProfile.bankAccountNumber} disalin.`
      );
      setTimeout(() => setCopiedRek(false), 2000);
    } catch {
      showToast(`Salin manual: ${effectiveStoreProfile.bankAccountNumber}`, 'err');
    }
  }, [showToast, effectiveStoreProfile]);

  const uid = user?.uid;

  const hydrateFromLocalStorage = useCallback(() => {
    const snap = loadWorkspaceSnapshot();
    setOrders(snap.orders);
    setCashEntries(snap.cashEntries);
    setHppBahan(snap.hppBahan);
    setHppAtk(snap.hppAtk);
    setCloudMachines(snap.machines);
    setCloudExpenses(snap.fixedExpenses);
    setCloudProducts(snap.products);
    setCloudInventory(snap.inventory);
    setDailyClosings(snap.dailyClosings);
    if (snap.settings) {
      setSettings(snap.settings);
      setSettingsExist(true);
      if (snap.settings.tglAwal) setTglAwal(snap.settings.tglAwal);
      if (snap.settings.tglAkhir) setTglAkhir(snap.settings.tglAkhir);
    } else {
      setSettings(null);
      setSettingsExist(false);
      setTglAwal(DEFAULT_DATE_START);
      setTglAkhir(DEFAULT_DATE_END);
    }
    setLoadingData(false);
  }, []);

  // Reactive localStorage sync across mutations and browser tabs
  useEffect(() => {
    if (!uid) return;
    hydrateFromLocalStorage();
    const unsubLocal = subscribeLocalStore(hydrateFromLocalStorage);
    const onStorageEvent = () => hydrateFromLocalStorage();
    window.addEventListener('storage', onStorageEvent);
    return () => {
      unsubLocal();
      window.removeEventListener('storage', onStorageEvent);
    };
  }, [uid, hydrateFromLocalStorage]);

  const machinesCustomized = Boolean(settings?.machinesCustomized || cloudMachines.length > 0);
  const expensesCustomized = Boolean(settings?.expensesCustomized || cloudExpenses.length > 0);
  const productsCustomized = cloudProducts.length > 0;
  const inventoryCustomized = cloudInventory.length > 0;

  const effectiveMachines = useMemo(() => {
    if (machinesCustomized) return cloudMachines;
    return buildDefaultMachines(uid || 'default');
  }, [machinesCustomized, cloudMachines, uid]);

  const effectiveExpenses = useMemo(() => {
    if (expensesCustomized) return cloudExpenses;
    return buildDefaultFixedExpenses(uid || 'default');
  }, [expensesCustomized, cloudExpenses, uid]);

  const effectiveProducts = useMemo(() => {
    if (productsCustomized) return cloudProducts;
    return buildDefaultProducts(uid || 'default');
  }, [productsCustomized, cloudProducts, uid]);

  const effectiveInventory = useMemo(() => {
    if (inventoryCustomized) return cloudInventory;
    return buildDefaultInventory(uid || 'default');
  }, [inventoryCustomized, cloudInventory, uid]);

  const customers = useMemo(() => buildCustomerSummaries(orders), [orders]);

  const lowStockCount = useMemo(
    () => effectiveInventory.filter((item) => item.stokSaatIni <= item.stokMinimum).length,
    [effectiveInventory]
  );

  const currentSettingsPayload = useMemo(
    () => ({
      tglAwal,
      tglAkhir,
      machinesCustomized,
      expensesCustomized,
    }),
    [tglAwal, tglAkhir, machinesCustomized, expensesCustomized]
  );

  const summary = useMemo(
    () =>
      calcFinancialSummary({
        orders,
        cashEntries,
        hppBahan,
        hppAtk,
        machines: effectiveMachines,
        fixedExpenses: effectiveExpenses,
        tglAwal,
        tglAkhir,
      }),
    [orders, cashEntries, hppBahan, hppAtk, effectiveMachines, effectiveExpenses, tglAwal, tglAkhir]
  );

  // Local Admin Auth handlers
  const handleAdminLogin = async (params: { email: string; password: string }) => {
    setSigningIn(true);
    setAuthError('');
    try {
      const session = await loginAdminAccount(params);
      setUser(session);
      setAccountExists(true);
      showToast(`Selamat datang, ${session.displayName}.`);
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Gagal masuk. Periksa email dan password Anda.'
      );
    } finally {
      setSigningIn(false);
    }
  };

  const handleAdminRegister = async (params: {
    displayName: string;
    email: string;
    password: string;
  }) => {
    setSigningIn(true);
    setAuthError('');
    try {
      const session = await registerAdminAccount(params);
      setUser(session);
      setAccountExists(true);
      showToast('Akun admin lokal berhasil dibuat.');
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Gagal membuat akun admin lokal.'
      );
    } finally {
      setSigningIn(false);
    }
  };

  const handleResetAdminAccount = () => {
    resetAdminAndLogout();
    setUser(null);
    setAccountExists(false);
    setAuthError('');
  };

  const handleUpdateAdminProfile = (params: { displayName: string; email: string }) => {
    const updated = updateAdminProfile(params);
    setUser(updated);
    showToast('Profil admin lokal diperbarui.');
  };

  const handleChangeAdminPassword = async (params: {
    currentPassword: string;
    newPassword: string;
  }) => {
    await changeAdminPassword(params);
    showToast('Password admin lokal berhasil diubah.');
  };

  const handleSignOut = () => {
    clearSession();
    setUser(null);
    setAuthError('');
  };

  const handleChangeDateRange = async (awal: string, akhir: string) => {
    setTglAwal(awal);
    setTglAkhir(akhir);
    if (!uid) return;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(awal) || !/^\d{4}-\d{2}-\d{2}$/.test(akhir)) return;
    try {
      await saveWorkspaceSettings(
        uid,
        {
          tglAwal: awal,
          tglAkhir: akhir,
          machinesCustomized,
          expensesCustomized,
          storeName: settings?.storeName,
          storeAddress: settings?.storeAddress,
          storePhone: settings?.storePhone,
          bankName: settings?.bankName,
          bankAccountNumber: settings?.bankAccountNumber,
          bankAccountHolder: settings?.bankAccountHolder,
          notaDisclaimer: settings?.notaDisclaimer,
          monthlyRevenueTarget: settings?.monthlyRevenueTarget,
        },
        settingsExist
      );
    } catch {
      showToast('Gagal menyimpan filter periode.', 'err');
    }
  };

  const handleSaveStoreSettings = async (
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
  ) => {
    if (!uid) return;
    await saveWorkspaceSettings(
      uid,
      {
        tglAwal,
        tglAkhir,
        machinesCustomized,
        expensesCustomized,
        ...next,
      },
      settingsExist
    );
    showToast('Pengaturan toko & target omzet disimpan.');
  };

  const backupSnapshot = useMemo<WorkspaceBackupData>(() => {
    const stripTs = <T extends { createdAt?: unknown; updatedAt?: unknown }>(rows: T[]) =>
      rows.map(({ createdAt: _c, updatedAt: _u, ...rest }) => rest);
    return {
      version: 1,
      exportedAt: new Date().toISOString(),
      orders: stripTs(orders),
      cashEntries: stripTs(cashEntries),
      hppBahan: stripTs(hppBahan),
      hppAtk: stripTs(hppAtk),
      machines: stripTs(cloudMachines),
      fixedExpenses: stripTs(cloudExpenses),
      products: stripTs(cloudProducts),
      inventory: stripTs(cloudInventory),
      dailyClosings: stripTs(dailyClosings),
      settings: settings
        ? {
            tglAwal: settings.tglAwal,
            tglAkhir: settings.tglAkhir,
            machinesCustomized: settings.machinesCustomized,
            expensesCustomized: settings.expensesCustomized,
            storeName: settings.storeName,
            storeAddress: settings.storeAddress,
            storePhone: settings.storePhone,
            bankName: settings.bankName,
            bankAccountNumber: settings.bankAccountNumber,
            bankAccountHolder: settings.bankAccountHolder,
            notaDisclaimer: settings.notaDisclaimer,
            monthlyRevenueTarget: settings.monthlyRevenueTarget,
          }
        : null,
    };
  }, [
    orders,
    cashEntries,
    hppBahan,
    hppAtk,
    cloudMachines,
    cloudExpenses,
    cloudProducts,
    cloudInventory,
    dailyClosings,
    settings,
  ]);

  const handleRestoreBackup = async (data: WorkspaceBackupData) => {
    if (!uid) return;
    const res = await restoreWorkspaceBackup(uid, data, settingsExist);
    showToast(`Berhasil memulihkan ${res.restoredCount} data dari backup JSON.`);
  };

  const handleResetDefaults = async () => {
    await resetWorkspaceToDefaults();
    showToast('Seluruh data berhasil direset ke nilai default.');
  };

  const handleExportJsonQuick = useCallback(() => {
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
    showToast(`Backup JSON diunduh (${dateTag}).`);
  }, [backupSnapshot, showToast]);

  const handleSidebarImportPick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as WorkspaceBackupData;
      if (!parsed || typeof parsed !== 'object') {
        showToast('Format file backup JSON tidak valid.', 'err');
        return;
      }
      setConfirmDelete({
        title: 'Import Backup Data JSON?',
        description: `File berisi ${parsed.orders?.length || 0} order, ${
          parsed.cashEntries?.length || 0
        } kas harian, dan ${(parsed.hppBahan?.length || 0) + (parsed.hppAtk?.length || 0)} item HPP. Data dengan ID sama akan diperbarui.`,
        action: async () => {
          await handleRestoreBackup(parsed);
        },
      });
    } catch {
      showToast('Gagal membaca file JSON backup.', 'err');
    }
  };

  const handleCreateClosing = async (input: DailyClosingInput) => {
    if (!uid) return;
    await createDailyClosing(uid, input);
    showToast(`Tutup buku tanggal ${input.tanggal} tersimpan.`);
  };

  const handleSubmitOrder = async (
    input: OrderInput,
    stockDeductions?: OrderStockDeduction[]
  ) => {
    if (!uid) return;
    if (editingOrder) {
      await updateOrderRecord(uid, editingOrder, input);
      showToast(`Order ${editingOrder.noNota} diperbarui.`);
    } else {
      const res = await createOrderWithOptionalCash(
        uid,
        input,
        orders,
        stockDeductions && stockDeductions.length > 0
          ? {
              deductions: stockDeductions,
              inventoryItems: effectiveInventory,
              inventoryCustomized,
            }
          : undefined
      );
      const extras: string[] = [];
      if (res.cashCreated) extras.push('tercatat ke Kas Harian');
      if (res.stockDeductedCount > 0) extras.push(`stok ${res.stockDeductedCount} bahan dikurangi`);
      showToast(
        `Order ${res.noNota} tersimpan (${formatRupiah(res.subTotal)})${
          extras.length > 0 ? ` & ${extras.join(' + ')}.` : '.'
        }`
      );
    }
  };

  const handleBulkImportOrders = async (
    inputs: OrderInput[],
    options: {
      createCashEntries: boolean;
      onProgress: (saved: number, total: number) => void;
    }
  ) => {
    if (!uid) return { importedCount: 0, cashCreatedCount: 0 };
    const res = await bulkImportOrders(uid, inputs, options);
    showToast(
      `Berhasil mengimpor ${res.importedCount} order${
        res.cashCreatedCount > 0 ? ` & ${res.cashCreatedCount} catatan kas.` : '.'
      }`
    );
    return res;
  };

  const handleOrderStatusChange = async (orderId: string, status: OrderStatus) => {
    if (!uid) return;
    await updateOrderStatus(uid, orderId, status);
    showToast(`Status order diubah menjadi ${status}.`);
  };

  const handleOrderPickupStatusChange = async (orderId: string, statusBarang: PickupStatus) => {
    if (!uid) return;
    await updateOrderPickupStatus(uid, orderId, statusBarang);
    showToast(`Keterangan barang diubah menjadi ${statusBarang}.`);
  };

  const handleOrderProductionStatusChange = async (
    orderId: string,
    statusProduksi: ProductionStatus
  ) => {
    if (!uid) return;
    await updateOrderProductionStatus(uid, orderId, statusProduksi);
    showToast(`Status produksi diubah menjadi ${statusProduksi}.`);
  };

  const handleSubmitCash = async (input: CashInput) => {
    if (!uid) return;
    if (editingCash) {
      await updateCashEntry(uid, editingCash.id, input, editingCash.orderRefId);
      showToast('Catatan kas harian diperbarui.');
    } else {
      await createCashEntry(uid, input);
      showToast('Kas harian tersimpan.');
    }
  };

  const handleSubmitHpp = async (input: HppInput) => {
    if (!uid) return;
    const col = hppVariant === 'bahan' ? 'hppBahan' : 'hppAtk';
    if (editingHpp) {
      await updateHppItem(uid, col, editingHpp.id, input);
      showToast(`Data ${hppVariant === 'bahan' ? 'HPP Bahan' : 'HPP ATK'} diperbarui.`);
    } else {
      await createHppItem(uid, col, input);
      showToast(`Data ${hppVariant === 'bahan' ? 'HPP Bahan' : 'HPP ATK'} tersimpan.`);
    }
  };

  const handleSaveDefaultMachines = async () => {
    if (!uid) return;
    setSavingDefaults(true);
    try {
      await materializeDefaultMachines(uid, currentSettingsPayload, settingsExist);
      showToast('25 unit mesin default berhasil disimpan ke penyimpanan lokal.');
    } finally {
      setSavingDefaults(false);
    }
  };

  const handleSubmitMachine = async (input: MachineInput) => {
    if (!uid) return;
    if (editingMachine && !editingMachine.isDefault) {
      await updateMachine(uid, editingMachine.id, input);
      showToast('Unit mesin diperbarui.');
    } else if (editingMachine && editingMachine.isDefault) {
      setSavingDefaults(true);
      try {
        await materializeDefaultMachines(uid, currentSettingsPayload, settingsExist);
        const matchIdx = effectiveMachines.findIndex((m) => m.id === editingMachine.id);
        const targetId = `m-${String(matchIdx + 1).padStart(2, '0')}`;
        await updateMachine(uid, targetId, input);
        showToast('Unit mesin disimpan dan diperbarui.');
      } finally {
        setSavingDefaults(false);
      }
    } else {
      await createMachine(uid, input, effectiveMachines, currentSettingsPayload, settingsExist);
      showToast('Unit mesin baru ditambahkan.');
    }
  };

  const handleSaveDefaultExpenses = async () => {
    if (!uid) return;
    setSavingDefaults(true);
    try {
      await materializeDefaultExpenses(uid, currentSettingsPayload, settingsExist);
      showToast('9 pos beban tetap berhasil disimpan ke penyimpanan lokal.');
    } finally {
      setSavingDefaults(false);
    }
  };

  const handleSubmitExpense = async (input: FixedExpenseInput) => {
    if (!uid) return;
    if (editingExpense && !editingExpense.isDefault) {
      await updateFixedExpense(uid, editingExpense.id, input);
      showToast('Pos beban tetap diperbarui.');
    } else if (editingExpense && editingExpense.isDefault) {
      setSavingDefaults(true);
      try {
        await materializeDefaultExpenses(uid, currentSettingsPayload, settingsExist);
        const matchIdx = effectiveExpenses.findIndex((e) => e.id === editingExpense.id);
        const targetId = `exp-${String(matchIdx + 1).padStart(2, '0')}`;
        await updateFixedExpense(uid, targetId, input);
        showToast('Pos beban tetap disimpan dan diperbarui.');
      } finally {
        setSavingDefaults(false);
      }
    } else {
      await createFixedExpense(
        uid,
        input,
        effectiveExpenses,
        currentSettingsPayload,
        settingsExist
      );
      showToast('Pos beban tetap baru ditambahkan.');
    }
  };

  const handleSettleOrder = async (params: {
    order: OrderRecord;
    tanggal: string;
    paymentMethod: Exclude<PaymentMethod, 'none'>;
    amount: number;
  }) => {
    if (!uid) return;
    const res = await settleOrderPayment(uid, params.order, {
      tanggal: params.tanggal,
      paymentMethod: params.paymentMethod,
      amount: params.amount,
    });
    if (res.remaining === 0) {
      showToast(
        `Order ${params.order.noNota} lunas (${formatRupiah(res.paidAmount)}) & tercatat di Kas Harian.`
      );
    } else {
      showToast(
        `Cicilan ${formatRupiah(res.paidAmount)} untuk ${params.order.noNota} tersimpan. Sisa ${formatRupiah(
          res.remaining
        )}.`
      );
    }
  };

  const handleSaveDefaultProducts = async () => {
    if (!uid) return;
    setSavingDefaults(true);
    try {
      await materializeDefaultProducts(uid);
      showToast('Preset katalog produk berhasil disimpan ke penyimpanan lokal.');
    } finally {
      setSavingDefaults(false);
    }
  };

  const handleSubmitProduct = async (input: ProductCatalogInput) => {
    if (!uid) return;
    if (editingProduct && !editingProduct.isDefault) {
      await updateProductItem(uid, editingProduct.id, input);
      showToast(`Produk "${input.namaProduk}" diperbarui.`);
    } else if (editingProduct && editingProduct.isDefault) {
      setSavingDefaults(true);
      try {
        await materializeDefaultProducts(uid);
        const matchIdx = effectiveProducts.findIndex((p) => p.id === editingProduct.id);
        const targetId = `prd-${String(matchIdx + 1).padStart(2, '0')}`;
        await updateProductItem(uid, targetId, input);
        showToast(`Produk "${input.namaProduk}" disimpan dan diperbarui.`);
      } finally {
        setSavingDefaults(false);
      }
    } else {
      await createProductItem(uid, input, !productsCustomized);
      showToast(`Produk "${input.namaProduk}" ditambahkan ke katalog.`);
    }
  };

  const handleSaveDefaultInventory = async () => {
    if (!uid) return;
    setSavingDefaults(true);
    try {
      await materializeDefaultInventory(uid);
      showToast('Daftar stok bahan default berhasil disimpan ke penyimpanan lokal.');
    } finally {
      setSavingDefaults(false);
    }
  };

  const handleSubmitInventory = async (input: InventoryInput) => {
    if (!uid) return;
    if (editingInventory && !editingInventory.isDefault) {
      await updateInventoryItem(uid, editingInventory.id, input);
      showToast(`Stok "${input.namaBahan}" diperbarui.`);
    } else if (editingInventory && editingInventory.isDefault) {
      setSavingDefaults(true);
      try {
        await materializeDefaultInventory(uid);
        const matchIdx = effectiveInventory.findIndex((i) => i.id === editingInventory.id);
        const targetId = `inv-${String(matchIdx + 1).padStart(2, '0')}`;
        await updateInventoryItem(uid, targetId, input);
        showToast(`Stok "${input.namaBahan}" disimpan dan diperbarui.`);
      } finally {
        setSavingDefaults(false);
      }
    } else {
      await createInventoryItem(uid, input, !inventoryCustomized);
      showToast(`Bahan "${input.namaBahan}" ditambahkan ke daftar stok.`);
    }
  };

  const handleQuickAdjustStock = async (item: InventoryItem, delta: number) => {
    if (!uid) return;
    const nextStock = Math.max(0, Math.round((item.stokSaatIni + delta) * 100) / 100);
    if (item.isDefault) {
      setSavingDefaults(true);
      try {
        await materializeDefaultInventory(uid);
        const matchIdx = effectiveInventory.findIndex((i) => i.id === item.id);
        const targetId = `inv-${String(matchIdx + 1).padStart(2, '0')}`;
        await adjustInventoryStock(uid, targetId, nextStock);
        showToast(`Stok ${item.namaBahan}: ${nextStock} ${item.satuan}.`);
      } finally {
        setSavingDefaults(false);
      }
    } else {
      await adjustInventoryStock(uid, item.id, nextStock);
      showToast(`Stok ${item.namaBahan}: ${nextStock} ${item.satuan}.`);
    }
  };

  const openNewOrder = () => {
    setEditingOrder(null);
    setOrderModalOpen(true);
  };

  const openNewCash = () => {
    setEditingCash(null);
    setCashModalOpen(true);
  };

  if (!user) {
    return (
      <AuthGate
        hasAccount={accountExists}
        onLogin={handleAdminLogin}
        onRegister={handleAdminRegister}
        onResetAdminAccount={handleResetAdminAccount}
        signingIn={signingIn}
        error={authError}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden no-print"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Left Sidebar Navigation */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-[#0f172a] text-slate-200 flex flex-col overflow-hidden transition-transform duration-200 lg:translate-x-0 lg:relative lg:shrink-0 no-print ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <img
          src="/assets/aistudio/Screenshot_2026-12-22_at_21-00-25_80ecf657918558eeef8da3ee4cef326e4517d34e6c69d950.jpg__JPEG_Image_3840___2160_pixels____Scaled__44___fdb523d4.png"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-50 pointer-events-none select-none"
        />

        <div className="relative z-10 px-4 py-3.5 flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="inline-flex items-center">
              <img
                src={LOGO_URL}
                alt={STORE_INFO.name}
                className="w-[250px] h-[50px] object-contain select-none"
              />
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1 rounded text-slate-200 hover:text-white"
            aria-label="Tutup navigasi"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="relative z-10 flex-1 flex flex-col overflow-hidden">
          <nav className="flex-1 overflow-y-auto">
            <div className="px-3 py-4 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setSidebarOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium whitespace-nowrap transition-colors ${
                      active
                        ? 'bg-blue-900 text-white'
                        : 'text-slate-100 hover:text-white hover:bg-slate-900/70'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="flex-1 text-left">{item.label}</span>
                    {item.id === 'inventory' && lowStockCount > 0 && (
                      <span className="font-mono text-[11px] font-semibold text-amber-300">
                        ({lowStockCount})
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </nav>

          {/* Store Info, Social Links, Bank Account & QRIS Payment */}
          <div className="relative z-10 px-3.5 py-3 space-y-2.5 text-[10.5px] leading-snug text-slate-100">
            <div className="space-y-1">
              <p className="flex items-start gap-1.5 text-slate-100">
                <MapPin className="w-3 h-3 text-pink-400 shrink-0 mt-0.5" />
                <span>{effectiveStoreProfile.address}</span>
              </p>
              <p className="flex items-start gap-1.5 text-slate-100">
                <Phone className="w-3 h-3 text-sky-400 shrink-0 mt-0.5" />
                <span>
                  Telp./WA{' '}
                  <span className="font-mono">{effectiveStoreProfile.phoneDisplay}</span>
                </span>
              </p>
            </div>

            <BrandSocialLinks variant="sidebar" />

            <div className="rounded-md border border-slate-700/80 bg-slate-900/65 p-2 space-y-1.5 backdrop-blur-[1px]">
              <div className="flex items-start justify-between gap-1.5">
                <p className="text-[10px] text-slate-100 leading-snug">
                  {effectiveStoreProfile.bankAccountLine}
                </p>
                <button
                  type="button"
                  onClick={handleCopyRek}
                  title="Salin Nomor Rekening"
                  aria-label="Salin Nomor Rekening"
                  className="p-1 text-slate-200 hover:text-white hover:bg-slate-700 rounded shrink-0 transition-colors"
                >
                  {copiedRek ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                </button>
              </div>
              <button
                type="button"
                onClick={() => setQrisModalOpen(true)}
                className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold text-white bg-gradient-to-r from-[#1e3a8a] to-[#b31e82] rounded hover:opacity-95 transition-opacity cursor-pointer"
              >
                <QrCode className="w-3.5 h-3.5 shrink-0" />
                <span>QRIS Danish Printcopy</span>
              </button>
            </div>
          </div>
        </div>

        <div className="relative z-10 p-3.5 border-t border-slate-800/80 bg-slate-900/45 space-y-2.5">
          {/* Quick Backup / Restore / Reset JSON in Sidebar */}
          <input
            ref={sidebarImportRef}
            type="file"
            accept="application/json,.json"
            onChange={(e) => void handleSidebarImportPick(e)}
            className="hidden"
          />
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={handleExportJsonQuick}
              title="Export Data ke JSON"
              className="flex items-center justify-center gap-1 px-1.5 py-1.5 text-[10px] font-medium text-teal-200 bg-teal-950/60 border border-teal-800/70 rounded hover:bg-teal-900/70 transition-colors cursor-pointer"
            >
              <Download className="w-3 h-3 shrink-0" />
              <span>Export</span>
            </button>
            <button
              type="button"
              onClick={() => sidebarImportRef.current?.click()}
              title="Import Data dari JSON"
              className="flex items-center justify-center gap-1 px-1.5 py-1.5 text-[10px] font-medium text-sky-200 bg-sky-950/60 border border-sky-800/70 rounded hover:bg-sky-900/70 transition-colors cursor-pointer"
            >
              <Upload className="w-3 h-3 shrink-0" />
              <span>Import</span>
            </button>
            <button
              type="button"
              onClick={() =>
                setConfirmDelete({
                  title: 'Reset Seluruh Data ke Default?',
                  description:
                    'Semua Order Digital, Kas Harian, HPP, dan Tutup Buku akan dikosongkan, serta Aset/Beban/Katalog/Stok dikembalikan ke default. Akun login admin tetap aman.',
                  action: async () => {
                    await handleResetDefaults();
                  },
                })
              }
              title="Reset Data ke Default"
              className="flex items-center justify-center gap-1 px-1.5 py-1.5 text-[10px] font-medium text-rose-200 bg-rose-950/60 border border-rose-800/70 rounded hover:bg-rose-900/70 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3 shrink-0" />
              <span>Reset</span>
            </button>
          </div>

          <div className="min-w-0">
            <p className="text-xs font-medium text-white truncate">
              {user.displayName || 'Admin'}
            </p>
            <p className="text-[11px] text-slate-400 truncate">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            className="w-full flex items-center justify-center gap-2 px-3 py-1.5 text-xs font-medium text-slate-300 border border-slate-700 rounded-md hover:bg-slate-800 hover:text-white transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Keluar</span>
          </button>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="h-14 bg-white border-b border-slate-200 px-4 lg:px-6 flex items-center justify-between gap-4 sticky top-0 z-20 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md"
              aria-label="Buka menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-400 hidden sm:inline whitespace-nowrap">Pembukuan</span>
              <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
                /
              </span>
              <h1 className="font-semibold text-slate-900 truncate whitespace-nowrap">
                {TAB_TITLES[activeTab]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              title={theme === 'dark' ? 'Ganti ke tema terang' : 'Ganti ke tema gelap'}
              aria-label={theme === 'dark' ? 'Ganti ke tema terang' : 'Ganti ke tema gelap'}
              className="p-1.5 text-slate-600 bg-white border border-slate-200 rounded-md hover:bg-slate-100 transition-colors"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={openNewOrder}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-[#1e3a8a] rounded-md hover:bg-blue-800 whitespace-nowrap transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Input Order Baru</span>
            </button>
          </div>
        </header>

        {/* Workspace Viewport */}
        <main className="flex-1 p-4 lg:p-6 max-w-[1440px] w-full mx-auto">
          {loadingData ? (
            <div className="space-y-4">
              <div className="h-14 bg-slate-200/70 rounded-lg animate-pulse" />
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="h-28 bg-slate-200/70 rounded-lg animate-pulse" />
                ))}
              </div>
              <div className="h-72 bg-slate-200/70 rounded-lg animate-pulse" />
            </div>
          ) : (
            <>
              {activeTab === 'dashboard' && (
                <DashboardView
                  summary={summary}
                  allOrders={orders}
                  inventoryItems={effectiveInventory}
                  monthlyRevenueTarget={settings?.monthlyRevenueTarget || 0}
                  tglAwal={tglAwal}
                  tglAkhir={tglAkhir}
                  onChangeDateRange={handleChangeDateRange}
                  onOpenOrderModal={openNewOrder}
                  onOpenCashModal={openNewCash}
                  onSettleOrder={setSettleOrder}
                  onNavigate={setActiveTab}
                />
              )}
              {activeTab === 'orders' && (
                <OrdersView
                  orders={orders}
                  tglAwal={tglAwal}
                  tglAkhir={tglAkhir}
                  onAddOrder={openNewOrder}
                  onOpenImport={() => setImportModalOpen(true)}
                  onEditOrder={(order) => {
                    setEditingOrder(order);
                    setOrderModalOpen(true);
                  }}
                  onDeleteOrder={(order) =>
                    setConfirmDelete({
                      title: `Hapus Order ${order.noNota}?`,
                      description: `Order milik ${order.namaCustomer} (${formatRupiah(
                        order.subTotal
                      )}) akan dihapus permanen dari Order Digital.`,
                      action: async () => {
                        await deleteOrderRecord(uid!, order.id);
                        showToast(`Order ${order.noNota} dihapus.`);
                      },
                    })
                  }
                  onStatusChange={handleOrderStatusChange}
                  onPickupStatusChange={handleOrderPickupStatusChange}
                  onProductionStatusChange={handleOrderProductionStatusChange}
                  onPrintOrder={(order) => setPrintOrder(order)}
                  onSettleOrder={setSettleOrder}
                />
              )}
              {activeTab === 'cash' && (
                <CashView
                  entries={cashEntries}
                  orders={orders}
                  hppBahan={hppBahan}
                  hppAtk={hppAtk}
                  closings={dailyClosings}
                  tglAwal={tglAwal}
                  tglAkhir={tglAkhir}
                  preparedBy={user.displayName || user.email || undefined}
                  onAddCash={openNewCash}
                  onEditCash={(entry) => {
                    setEditingCash(entry);
                    setCashModalOpen(true);
                  }}
                  onDeleteCash={(entry) =>
                    setConfirmDelete({
                      title: 'Hapus Baris Kas Harian?',
                      description: `Data kas tanggal ${entry.tanggal} (${entry.keterangan || 'tanpa keterangan'}) akan dihapus permanen.`,
                      action: async () => {
                        await deleteCashEntry(uid!, entry.id);
                        showToast('Baris kas harian dihapus.');
                      },
                    })
                  }
                  onCreateClosing={handleCreateClosing}
                  onDeleteClosing={(cls) =>
                    setConfirmDelete({
                      title: `Hapus Tutup Buku ${cls.tanggal}?`,
                      description: `Catatan rekonsiliasi laci kasir oleh ${cls.namaKasir} akan dihapus permanen.`,
                      action: async () => {
                        await deleteDailyClosing(uid!, cls.id);
                        showToast('Catatan tutup buku dihapus.');
                      },
                    })
                  }
                  onNotify={showToast}
                />
              )}
              {activeTab === 'catalog' && (
                <CatalogView
                  products={effectiveProducts}
                  isCustomized={productsCustomized}
                  savingDefaults={savingDefaults}
                  onSaveDefaultsToCloud={handleSaveDefaultProducts}
                  onAddProduct={() => {
                    setEditingProduct(null);
                    setProductModalOpen(true);
                  }}
                  onEditProduct={(product) => {
                    setEditingProduct(product);
                    setProductModalOpen(true);
                  }}
                  onDeleteProduct={(product) =>
                    setConfirmDelete({
                      title: `Hapus "${product.namaProduk}"?`,
                      description: `Produk katalog ini (${formatRupiah(
                        product.hargaDefault
                      )}) akan dihapus dari daftar harga.`,
                      action: async () => {
                        await deleteProductItem(uid!, product.id);
                        showToast(`Produk "${product.namaProduk}" dihapus.`);
                      },
                    })
                  }
                />
              )}
              {activeTab === 'inventory' && (
                <InventoryView
                  items={effectiveInventory}
                  isCustomized={inventoryCustomized}
                  savingDefaults={savingDefaults}
                  onSaveDefaultsToCloud={handleSaveDefaultInventory}
                  onAddItem={() => {
                    setEditingInventory(null);
                    setInventoryModalOpen(true);
                  }}
                  onEditItem={(item) => {
                    setEditingInventory(item);
                    setInventoryModalOpen(true);
                  }}
                  onDeleteItem={(item) =>
                    setConfirmDelete({
                      title: `Hapus "${item.namaBahan}"?`,
                      description: `Item stok bahan (${item.stokSaatIni} ${item.satuan}) akan dihapus permanen.`,
                      action: async () => {
                        await deleteInventoryItem(uid!, item.id);
                        showToast(`Bahan "${item.namaBahan}" dihapus.`);
                      },
                    })
                  }
                  onQuickAdjustStock={handleQuickAdjustStock}
                />
              )}
              {activeTab === 'customers' && (
                <CustomersView
                  customers={customers}
                  onPrintOrder={(order) => setPrintOrder(order)}
                  onSettleOrder={setSettleOrder}
                />
              )}
              {activeTab === 'hpp_bahan' && (
                <HppView
                  variant="bahan"
                  items={hppBahan}
                  tglAwal={tglAwal}
                  tglAkhir={tglAkhir}
                  onAdd={() => {
                    setHppVariant('bahan');
                    setEditingHpp(null);
                    setHppModalOpen(true);
                  }}
                  onEdit={(item) => {
                    setHppVariant('bahan');
                    setEditingHpp(item);
                    setHppModalOpen(true);
                  }}
                  onDelete={(item) =>
                    setConfirmDelete({
                      title: `Hapus ${item.namaBarang}?`,
                      description: `Item HPP Bahan senilai ${formatRupiah(
                        item.total
                      )} akan dihapus permanen.`,
                      action: async () => {
                        await deleteHppItem(uid!, 'hppBahan', item.id);
                        showToast('Item HPP Bahan dihapus.');
                      },
                    })
                  }
                />
              )}
              {activeTab === 'hpp_atk' && (
                <HppView
                  variant="atk"
                  items={hppAtk}
                  tglAwal={tglAwal}
                  tglAkhir={tglAkhir}
                  onAdd={() => {
                    setHppVariant('atk');
                    setEditingHpp(null);
                    setHppModalOpen(true);
                  }}
                  onEdit={(item) => {
                    setHppVariant('atk');
                    setEditingHpp(item);
                    setHppModalOpen(true);
                  }}
                  onDelete={(item) =>
                    setConfirmDelete({
                      title: `Hapus ${item.namaBarang}?`,
                      description: `Item HPP ATK senilai ${formatRupiah(
                        item.total
                      )} akan dihapus permanen.`,
                      action: async () => {
                        await deleteHppItem(uid!, 'hppAtk', item.id);
                        showToast('Item HPP ATK dihapus.');
                      },
                    })
                  }
                />
              )}
              {activeTab === 'assets' && (
                <AssetsView
                  machines={effectiveMachines}
                  isCustomized={machinesCustomized}
                  savingDefaults={savingDefaults}
                  onSaveDefaultsToCloud={handleSaveDefaultMachines}
                  onAddMachine={() => {
                    setEditingMachine(null);
                    setMachineModalOpen(true);
                  }}
                  onEditMachine={(machine) => {
                    setEditingMachine(machine);
                    setMachineModalOpen(true);
                  }}
                  onDeleteMachine={(machine) =>
                    setConfirmDelete({
                      title: `Hapus ${machine.unitMesin}?`,
                      description: `Aset senilai ${formatRupiah(
                        machine.harga
                      )} akan dihapus dari daftar mesin.`,
                      action: async () => {
                        await deleteMachine(uid!, machine.id);
                        showToast(`${machine.unitMesin} dihapus.`);
                      },
                    })
                  }
                />
              )}
              {activeTab === 'profit_loss' && (
                <ProfitLossView
                  summary={summary}
                  cashEntries={cashEntries}
                  hppBahan={hppBahan}
                  hppAtk={hppAtk}
                  fixedExpenses={effectiveExpenses}
                  machines={effectiveMachines}
                  expensesCustomized={expensesCustomized}
                  tglAwal={tglAwal}
                  tglAkhir={tglAkhir}
                  preparedBy={user.displayName || user.email || undefined}
                  onNotify={showToast}
                  savingDefaults={savingDefaults}
                  onSaveDefaultsToCloud={handleSaveDefaultExpenses}
                  onAddExpense={() => {
                    setEditingExpense(null);
                    setExpenseModalOpen(true);
                  }}
                  onEditExpense={(expense) => {
                    setEditingExpense(expense);
                    setExpenseModalOpen(true);
                  }}
                  onDeleteExpense={(expense) =>
                    setConfirmDelete({
                      title: `Hapus pos "${expense.nama}"?`,
                      description: `Beban tetap sebesar ${formatRupiah(
                        expense.jumlah
                      )} akan dihapus dari perhitungan Laba Rugi.`,
                      action: async () => {
                        await deleteFixedExpense(uid!, expense.id);
                        showToast(`Pos "${expense.nama}" dihapus.`);
                      },
                    })
                  }
                />
              )}
              {activeTab === 'settings' && (
                <SettingsView
                  user={user}
                  settings={settings}
                  backupSnapshot={backupSnapshot}
                  onSaveSettings={handleSaveStoreSettings}
                  onRestoreBackup={handleRestoreBackup}
                  onResetDefaults={handleResetDefaults}
                  onUpdateAdminProfile={handleUpdateAdminProfile}
                  onChangeAdminPassword={handleChangeAdminPassword}
                  onNotify={showToast}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Modals */}
      <OrderModal
        open={orderModalOpen}
        defaultDate={tglAwal}
        editingOrder={editingOrder}
        catalogProducts={effectiveProducts}
        inventoryItems={effectiveInventory}
        customers={customers}
        onClose={() => setOrderModalOpen(false)}
        onSubmit={handleSubmitOrder}
        onPrintPreview={(draft) => setPrintOrder(draft)}
      />

      <ImportOrdersModal
        open={importModalOpen}
        existingOrders={orders}
        onClose={() => setImportModalOpen(false)}
        onImport={handleBulkImportOrders}
      />

      <SettleOrderModal
        order={settleOrder}
        defaultDate={tglAwal}
        onClose={() => setSettleOrder(null)}
        onConfirm={handleSettleOrder}
      />

      <CashModal
        open={cashModalOpen}
        defaultDate={tglAwal}
        editingEntry={editingCash}
        onClose={() => setCashModalOpen(false)}
        onSubmit={handleSubmitCash}
      />

      <HppModal
        open={hppModalOpen}
        variant={hppVariant}
        defaultDate={tglAwal}
        editingItem={editingHpp}
        onClose={() => setHppModalOpen(false)}
        onSubmit={handleSubmitHpp}
      />

      <MachineModal
        open={machineModalOpen}
        editingMachine={editingMachine}
        nextSortOrder={effectiveMachines.length + 1}
        onClose={() => setMachineModalOpen(false)}
        onSubmit={handleSubmitMachine}
      />

      <ExpenseModal
        open={expenseModalOpen}
        editingExpense={editingExpense}
        nextSortOrder={effectiveExpenses.length + 1}
        onClose={() => setExpenseModalOpen(false)}
        onSubmit={handleSubmitExpense}
      />

      <ProductModal
        open={productModalOpen}
        editingProduct={editingProduct}
        onClose={() => setProductModalOpen(false)}
        onSubmit={handleSubmitProduct}
      />

      <InventoryModal
        open={inventoryModalOpen}
        editingItem={editingInventory}
        onClose={() => setInventoryModalOpen(false)}
        onSubmit={handleSubmitInventory}
      />

      <ConfirmDeleteModal
        open={Boolean(confirmDelete)}
        title={confirmDelete?.title || ''}
        description={confirmDelete?.description || ''}
        onCancel={() => setConfirmDelete(null)}
        onConfirm={async () => {
          if (confirmDelete) await confirmDelete.action();
        }}
      />

      <ReceiptModal
        order={printOrder}
        storeProfile={effectiveStoreProfile}
        onClose={() => setPrintOrder(null)}
        onOpenQris={() => setQrisModalOpen(true)}
      />

      <QrisModal
        open={qrisModalOpen}
        onClose={() => setQrisModalOpen(false)}
        onNotify={showToast}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-md text-xs font-medium shadow-lg border no-print ${
            toast.kind === 'err'
              ? 'bg-red-900 text-white border-red-800'
              : 'bg-slate-900 text-white border-slate-800'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <WorkspaceApp />
    </ErrorBoundary>
  );
}
