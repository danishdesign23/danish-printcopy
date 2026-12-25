import {
  DEFAULT_DATE_END,
  DEFAULT_DATE_START,
  DEFAULT_FIXED_EXPENSES,
  DEFAULT_INVENTORY,
  DEFAULT_MACHINES,
  DEFAULT_PRODUCTS,
} from './defaults';
import { calcHppTotal, calcOrderAggregate, getOrderPaymentState } from './formulas';
import {
  hasStorageKey,
  notifyLocalStore,
  readStorage,
  removeStorage,
  STORAGE_KEYS,
  writeStorage,
} from './localStore';
import {
  DATE_PATTERN,
  isPaidOrderStatus,
  LEGACY_ORDER_STATUSES,
  LIMITS,
  ORDER_STATUSES,
  PAYMENT_METHODS,
  PICKUP_STATUSES,
  PLATFORMS,
  PRODUCTION_STATUSES,
  type CashEntry,
  type CashInput,
  type DailyClosing,
  type DailyClosingInput,
  type FixedExpense,
  type FixedExpenseInput,
  type HppInput,
  type HppItem,
  type InventoryInput,
  type InventoryItem,
  type MachineAsset,
  type MachineInput,
  type OrderInput,
  type OrderLineItem,
  type OrderRecord,
  type OrderStatus,
  type OrderStockDeduction,
  type PaymentMethod,
  type PickupStatus,
  type ProductCatalogInput,
  type ProductCatalogItem,
  type ProductionStatus,
  type WorkspaceSettings,
} from './types';

function clampStr(val: string, maxLen: number): string {
  return String(val ?? '').trim().slice(0, maxLen);
}

function safeNonNeg(val: number, maxVal: number): number {
  const n = Number(val);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(n, maxVal);
}

function safeSigned(val: number, maxAbs: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return 0;
  return Math.max(-maxAbs, Math.min(maxAbs, Math.round(n)));
}

function ensureDate(val: string): string {
  const s = clampStr(val, 10);
  if (DATE_PATTERN.test(s)) return s;
  return new Date().toISOString().slice(0, 10);
}

function nowIso(): string {
  return new Date().toISOString();
}

function makeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now().toString(36)}-${rand}`.slice(0, LIMITS.maxId);
}

function sanitizeBackupId(raw: unknown, prefix: string): string {
  const s = String(raw ?? '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, LIMITS.maxId);
  return s || makeDocId(prefix);
}

export interface LocalWorkspaceSnapshot {
  orders: OrderRecord[];
  cashEntries: CashEntry[];
  hppBahan: HppItem[];
  hppAtk: HppItem[];
  machines: MachineAsset[];
  fixedExpenses: FixedExpense[];
  products: ProductCatalogItem[];
  inventory: InventoryItem[];
  dailyClosings: DailyClosing[];
  settings: WorkspaceSettings | null;
}

function getCurrentMonthRange(): { start: string; end: string } {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const lastDay = String(new Date(y, now.getMonth() + 1, 0).getDate()).padStart(2, '0');
  return { start: `${y}-${m}-01`, end: `${y}-${m}-${lastDay}` };
}

export function ensureInitialLocalStorageSeed(userId = 'default-owner'): void {
  const ts = nowIso();

  if (!hasStorageKey(STORAGE_KEYS.orders)) {
    writeStorage<OrderRecord[]>(STORAGE_KEYS.orders, []);
  }
  if (!hasStorageKey(STORAGE_KEYS.cashflow)) {
    writeStorage<CashEntry[]>(STORAGE_KEYS.cashflow, []);
  }
  if (!hasStorageKey(STORAGE_KEYS.hppBahan)) {
    writeStorage<HppItem[]>(STORAGE_KEYS.hppBahan, []);
  }
  if (!hasStorageKey(STORAGE_KEYS.hppAtk)) {
    writeStorage<HppItem[]>(STORAGE_KEYS.hppAtk, []);
  }
  if (!hasStorageKey(STORAGE_KEYS.dailyClosings)) {
    writeStorage<DailyClosing[]>(STORAGE_KEYS.dailyClosings, []);
  }
  if (!hasStorageKey(STORAGE_KEYS.assets)) {
    const seededMachines: MachineAsset[] = DEFAULT_MACHINES.map((m, idx) => ({
      id: `m-${String(idx + 1).padStart(2, '0')}`,
      ownerId: userId,
      unitMesin: clampStr(m.unitMesin, LIMITS.maxMachineName),
      harga: safeNonNeg(m.harga, 1000000000000),
      sortOrder: idx + 1,
      createdAt: ts,
      updatedAt: ts,
    }));
    writeStorage(STORAGE_KEYS.assets, seededMachines);
  }
  if (!hasStorageKey(STORAGE_KEYS.fixedCosts)) {
    const seededExpenses: FixedExpense[] = DEFAULT_FIXED_EXPENSES.map((e, idx) => ({
      id: `exp-${String(idx + 1).padStart(2, '0')}`,
      ownerId: userId,
      nama: clampStr(e.nama, LIMITS.maxExpenseName),
      jumlah: safeNonNeg(e.jumlah, 1000000000000),
      keterangan: clampStr(e.keterangan, LIMITS.maxExpenseNotes),
      sortOrder: idx + 1,
      createdAt: ts,
      updatedAt: ts,
    }));
    writeStorage(STORAGE_KEYS.fixedCosts, seededExpenses);
  }
  if (!hasStorageKey(STORAGE_KEYS.products)) {
    const seededProducts: ProductCatalogItem[] = DEFAULT_PRODUCTS.map((p, idx) => ({
      id: `prd-${String(idx + 1).padStart(2, '0')}`,
      ownerId: userId,
      namaProduk: clampStr(p.namaProduk, LIMITS.maxProduct),
      bahan: clampStr(p.bahan, LIMITS.maxBahan),
      kategori: clampStr(p.kategori, LIMITS.maxCategory),
      satuan: p.satuan === 'm2' ? 'm2' : 'pcs',
      hargaDefault: safeNonNeg(p.hargaDefault, 10000000000),
      finishingDefault: safeNonNeg(p.finishingDefault, 10000000000),
      desainDefault: safeNonNeg(p.desainDefault, 10000000000),
      createdAt: ts,
      updatedAt: ts,
    }));
    writeStorage(STORAGE_KEYS.products, seededProducts);
  }
  if (!hasStorageKey(STORAGE_KEYS.inventory)) {
    const seededInventory: InventoryItem[] = DEFAULT_INVENTORY.map((item, idx) => ({
      id: `inv-${String(idx + 1).padStart(2, '0')}`,
      ownerId: userId,
      namaBahan: clampStr(item.namaBahan, LIMITS.maxProduct),
      satuan: clampStr(item.satuan, LIMITS.maxUnit) || 'Pcs',
      stokSaatIni: safeNonNeg(item.stokSaatIni, 10000000),
      stokMinimum: safeNonNeg(item.stokMinimum, 10000000),
      hargaSatuan: safeNonNeg(item.hargaSatuan, 10000000000),
      supplier: clampStr(item.supplier, LIMITS.maxSupplier),
      keterangan: clampStr(item.keterangan, LIMITS.maxExpenseNotes),
      createdAt: ts,
      updatedAt: ts,
    }));
    writeStorage(STORAGE_KEYS.inventory, seededInventory);
  }
  if (!hasStorageKey(STORAGE_KEYS.settings)) {
    const { start, end } = getCurrentMonthRange();
    const seededSettings: WorkspaceSettings = {
      ownerId: userId,
      tglAwal: start,
      tglAkhir: end,
      machinesCustomized: true,
      expensesCustomized: true,
      updatedAt: ts,
    };
    writeStorage(STORAGE_KEYS.settings, seededSettings);
  }
}

export function loadWorkspaceSnapshot(): LocalWorkspaceSnapshot {
  ensureInitialLocalStorageSeed();

  const orders = readStorage<OrderRecord[]>(STORAGE_KEYS.orders, []);
  const cashEntries = readStorage<CashEntry[]>(STORAGE_KEYS.cashflow, []);
  const hppBahan = readStorage<HppItem[]>(STORAGE_KEYS.hppBahan, []);
  const hppAtk = readStorage<HppItem[]>(STORAGE_KEYS.hppAtk, []);
  const machines = readStorage<MachineAsset[]>(STORAGE_KEYS.assets, []).sort(
    (a, b) => (a.sortOrder || 0) - (b.sortOrder || 0)
  );
  const fixedExpenses = readStorage<FixedExpense[]>(STORAGE_KEYS.fixedCosts, []).sort(
    (a, b) => (a.sortOrder || 0) - (b.sortOrder || 0)
  );
  const products = readStorage<ProductCatalogItem[]>(STORAGE_KEYS.products, []).sort((a, b) =>
    (a.namaProduk || '').localeCompare(b.namaProduk || '')
  );
  const inventory = readStorage<InventoryItem[]>(STORAGE_KEYS.inventory, []).sort((a, b) =>
    (a.namaBahan || '').localeCompare(b.namaBahan || '')
  );
  const dailyClosings = readStorage<DailyClosing[]>(STORAGE_KEYS.dailyClosings, []).sort((a, b) =>
    (b.tanggal || '').localeCompare(a.tanggal || '')
  );
  const settings = readStorage<WorkspaceSettings | null>(STORAGE_KEYS.settings, null);

  return {
    orders: Array.isArray(orders) ? orders : [],
    cashEntries: Array.isArray(cashEntries) ? cashEntries : [],
    hppBahan: Array.isArray(hppBahan) ? hppBahan : [],
    hppAtk: Array.isArray(hppAtk) ? hppAtk : [],
    machines: Array.isArray(machines) ? machines : [],
    fixedExpenses: Array.isArray(fixedExpenses) ? fixedExpenses : [],
    products: Array.isArray(products) ? products : [],
    inventory: Array.isArray(inventory) ? inventory : [],
    dailyClosings: Array.isArray(dailyClosings) ? dailyClosings : [],
    settings: settings && typeof settings === 'object' ? settings : null,
  };
}

function readArray<T>(key: string): T[] {
  const val = readStorage<T[]>(key, []);
  return Array.isArray(val) ? val : [];
}

function sanitizeOrderItems(input: OrderInput): {
  items: OrderLineItem[];
  namaProdukSummary: string;
  bahanSummary: string;
  panjang: number;
  lebar: number;
  jumlah: number;
  totalM2: number;
  harga: number;
  total: number;
  finishing: number;
  desain: number;
  subTotal: number;
} {
  const rawList =
    Array.isArray(input.items) && input.items.length > 0
      ? input.items.slice(0, 30)
      : [
          {
            namaProduk: input.namaProduk,
            bahan: input.bahan,
            panjang: input.panjang,
            lebar: input.lebar,
            jumlah: input.jumlah,
            harga: input.harga,
            finishing: input.finishing,
            desain: input.desain,
          },
        ];

  const agg = calcOrderAggregate(rawList);
  const clampedItems: OrderLineItem[] = agg.items.map((it) => ({
    namaProduk: clampStr(it.namaProduk, LIMITS.maxProduct) || 'Order Cetak',
    bahan: clampStr(it.bahan, LIMITS.maxBahan),
    panjang: safeNonNeg(it.panjang, 10000),
    lebar: safeNonNeg(it.lebar, 10000),
    jumlah: safeNonNeg(it.jumlah, 1000000),
    totalM2: safeNonNeg(it.totalM2, 100000000),
    harga: safeNonNeg(it.harga, 10000000000),
    total: safeNonNeg(it.total, 1000000000000),
    finishing: safeNonNeg(it.finishing, 10000000000),
    desain: safeNonNeg(it.desain, 10000000000),
    subTotal: safeNonNeg(it.subTotal, 1000000000000),
  }));

  return {
    items: clampedItems,
    namaProdukSummary: clampStr(agg.namaProdukSummary, LIMITS.maxProduct) || 'Order Cetak',
    bahanSummary: clampStr(agg.bahanSummary, LIMITS.maxBahan),
    panjang: safeNonNeg(agg.panjang, 10000),
    lebar: safeNonNeg(agg.lebar, 10000),
    jumlah: safeNonNeg(agg.jumlah, 1000000),
    totalM2: safeNonNeg(agg.totalM2, 100000000),
    harga: safeNonNeg(agg.harga, 10000000000),
    total: safeNonNeg(agg.total, 1000000000000),
    finishing: safeNonNeg(agg.finishing, 10000000000),
    desain: safeNonNeg(agg.desain, 10000000000),
    subTotal: safeNonNeg(agg.subTotal, 1000000000000),
  };
}

/* ---------- Order Digital ---------- */
export async function createOrderWithOptionalCash(
  userId: string,
  input: OrderInput,
  existingOrders: OrderRecord[],
  stockOptions?: {
    deductions: OrderStockDeduction[];
    inventoryItems: InventoryItem[];
    inventoryCustomized: boolean;
  }
): Promise<{
  orderId: string;
  noNota: string;
  subTotal: number;
  cashCreated: boolean;
  stockDeductedCount: number;
}> {
  const orderId = makeDocId('ord');
  const agg = sanitizeOrderItems(input);
  const ts = nowIso();

  let noNota = clampStr(input.noNota, LIMITS.maxNota);
  if (!noNota) {
    let maxNum = 0;
    for (const o of existingOrders) {
      const m = /^DP-(\d+)$/i.exec(o.noNota.trim());
      if (m) maxNum = Math.max(maxNum, parseInt(m[1], 10));
    }
    noNota = `DP-${String(Math.max(maxNum + 1, existingOrders.length + 1)).padStart(4, '0')}`;
  }

  const tanggal = ensureDate(input.tanggal);
  const namaCustomer = clampStr(input.namaCustomer, LIMITS.maxCustomer) || 'Tanpa Nama';
  const platform = PLATFORMS.includes(input.platform) ? input.platform : 'Offline';
  const allValidStatuses: readonly string[] = [...ORDER_STATUSES, ...LEGACY_ORDER_STATUSES];
  const status: OrderStatus = allValidStatuses.includes(input.status)
    ? input.status
    : 'Belum Lunas';
  const validPayment = PAYMENT_METHODS.some((p) => p.value === input.paymentMethod)
    ? input.paymentMethod
    : 'none';

  const rawPay = isPaidOrderStatus(status)
    ? agg.subTotal
    : typeof input.jumlahBayar === 'number'
      ? input.jumlahBayar
      : status === 'DP 75%'
        ? Math.round(agg.subTotal * 0.75)
        : 0;
  const jumlahBayar = safeNonNeg(Math.min(Math.round(rawPay), agg.subTotal), 1000000000000);
  const sisaTagihan = Math.max(0, agg.subTotal - jumlahBayar);

  const shouldCreateCash = validPayment !== 'none' && jumlahBayar > 0;
  const cashEntryId = shouldCreateCash ? makeDocId('kas') : '';

  const orderDoc: OrderRecord = {
    id: orderId,
    ownerId: userId,
    noNota,
    tanggal,
    namaCustomer,
    noTelepon: clampStr(input.noTelepon, LIMITS.maxPhone),
    platform,
    namaProduk: agg.namaProdukSummary,
    bahan: agg.bahanSummary,
    panjang: agg.panjang,
    lebar: agg.lebar,
    jumlah: agg.jumlah,
    totalM2: agg.totalM2,
    harga: agg.harga,
    total: agg.total,
    finishing: agg.finishing,
    desain: agg.desain,
    subTotal: agg.subTotal,
    keterangan: clampStr(input.keterangan, LIMITS.maxNotes),
    status,
    statusBarang:
      input.statusBarang && PICKUP_STATUSES.includes(input.statusBarang)
        ? input.statusBarang
        : 'Masih Ditoko',
    statusProduksi:
      input.statusProduksi && PRODUCTION_STATUSES.includes(input.statusProduksi)
        ? input.statusProduksi
        : 'Antre',
    deadline: DATE_PATTERN.test(clampStr(input.deadline || '', 10))
      ? clampStr(input.deadline || '', 10)
      : '',
    paymentMethod: validPayment,
    cashEntryId,
    items: agg.items,
    jumlahBayar,
    sisaTagihan,
    createdAt: ts,
    updatedAt: ts,
  };

  const orders = readArray<OrderRecord>(STORAGE_KEYS.orders);
  orders.push(orderDoc);
  writeStorage(STORAGE_KEYS.orders, orders);

  if (shouldCreateCash) {
    const cashLabel =
      sisaTagihan > 0 ? `DP Nota ${noNota} - ${namaCustomer}` : `Nota ${noNota} - ${namaCustomer}`;
    const cashEntries = readArray<CashEntry>(STORAGE_KEYS.cashflow);
    cashEntries.push({
      id: cashEntryId,
      ownerId: userId,
      tanggal,
      cashDigital: validPayment === 'cash_dig' ? jumlahBayar : 0,
      debitDigital: validPayment === 'debit_dig' ? jumlahBayar : 0,
      cashFc: validPayment === 'cash_fc' ? jumlahBayar : 0,
      debitFc: validPayment === 'debit_fc' ? jumlahBayar : 0,
      out: 0,
      keterangan: clampStr(cashLabel, LIMITS.maxNotes),
      orderRefId: orderId,
      createdAt: ts,
      updatedAt: ts,
    });
    writeStorage(STORAGE_KEYS.cashflow, cashEntries);
  }

  let stockDeductedCount = 0;
  if (stockOptions && stockOptions.deductions.length > 0) {
    const deductMap = new Map<string, number>();
    for (const d of stockOptions.deductions) {
      const qty = safeNonNeg(d.quantity, 1000000);
      if (!d.inventoryId || qty <= 0) continue;
      deductMap.set(d.inventoryId, (deductMap.get(d.inventoryId) || 0) + qty);
    }

    if (deductMap.size > 0) {
      if (!stockOptions.inventoryCustomized) {
        const nextInventory: InventoryItem[] = stockOptions.inventoryItems.map((item, idx) => {
          const targetId = `inv-${String(idx + 1).padStart(2, '0')}`;
          const deductQty = deductMap.get(item.id) || 0;
          if (deductQty > 0) stockDeductedCount += 1;
          const nextStock = Math.max(
            0,
            Math.round((item.stokSaatIni - deductQty) * 100) / 100
          );
          return {
            id: targetId,
            ownerId: userId,
            namaBahan: clampStr(item.namaBahan, LIMITS.maxProduct) || 'Bahan',
            satuan: clampStr(item.satuan, LIMITS.maxUnit) || 'Roll',
            stokSaatIni: safeNonNeg(nextStock, 10000000),
            stokMinimum: safeNonNeg(item.stokMinimum, 10000000),
            hargaSatuan: safeNonNeg(item.hargaSatuan, 10000000000),
            supplier: clampStr(item.supplier, LIMITS.maxSupplier),
            keterangan: clampStr(item.keterangan, LIMITS.maxExpenseNotes),
            createdAt: ts,
            updatedAt: ts,
          };
        });
        writeStorage(STORAGE_KEYS.inventory, nextInventory);
      } else {
        const currentInv = readArray<InventoryItem>(STORAGE_KEYS.inventory);
        const nextInv = currentInv.map((item) => {
          const deductQty = deductMap.get(item.id);
          if (!deductQty) return item;
          stockDeductedCount += 1;
          const nextStock = Math.max(
            0,
            Math.round((item.stokSaatIni - deductQty) * 100) / 100
          );
          return {
            ...item,
            stokSaatIni: safeNonNeg(nextStock, 10000000),
            updatedAt: ts,
          };
        });
        writeStorage(STORAGE_KEYS.inventory, nextInv);
      }
    }
  }

  notifyLocalStore();
  return {
    orderId,
    noNota,
    subTotal: orderDoc.subTotal,
    cashCreated: shouldCreateCash,
    stockDeductedCount,
  };
}

export async function updateOrderRecord(
  _userId: string,
  order: OrderRecord,
  input: OrderInput
): Promise<void> {
  const agg = sanitizeOrderItems(input);
  const allValidStatuses: readonly string[] = [...ORDER_STATUSES, ...LEGACY_ORDER_STATUSES];
  const nextStatus: OrderStatus = allValidStatuses.includes(input.status)
    ? input.status
    : order.status;
  const prevPay = getOrderPaymentState(order);
  const rawPay = isPaidOrderStatus(nextStatus)
    ? agg.subTotal
    : typeof input.jumlahBayar === 'number'
      ? input.jumlahBayar
      : nextStatus === 'DP 75%'
        ? Math.round(agg.subTotal * 0.75)
        : prevPay.jumlahBayar;
  const jumlahBayar = safeNonNeg(Math.min(Math.round(rawPay), agg.subTotal), 1000000000000);
  const sisaTagihan = Math.max(0, agg.subTotal - jumlahBayar);
  const ts = nowIso();

  const orders = readArray<OrderRecord>(STORAGE_KEYS.orders).map((row) => {
    if (row.id !== order.id) return row;
    return {
      ...row,
      noNota: clampStr(input.noNota, LIMITS.maxNota) || row.noNota,
      tanggal: ensureDate(input.tanggal),
      namaCustomer: clampStr(input.namaCustomer, LIMITS.maxCustomer) || row.namaCustomer,
      noTelepon: clampStr(input.noTelepon, LIMITS.maxPhone),
      platform: PLATFORMS.includes(input.platform) ? input.platform : row.platform,
      namaProduk: agg.namaProdukSummary,
      bahan: agg.bahanSummary,
      panjang: agg.panjang,
      lebar: agg.lebar,
      jumlah: agg.jumlah,
      totalM2: agg.totalM2,
      harga: agg.harga,
      total: agg.total,
      finishing: agg.finishing,
      desain: agg.desain,
      subTotal: agg.subTotal,
      keterangan: clampStr(input.keterangan, LIMITS.maxNotes),
      status: nextStatus,
      ...(input.statusProduksi && PRODUCTION_STATUSES.includes(input.statusProduksi)
        ? { statusProduksi: input.statusProduksi }
        : {}),
      ...(typeof input.deadline === 'string'
        ? {
            deadline: DATE_PATTERN.test(clampStr(input.deadline, 10))
              ? clampStr(input.deadline, 10)
              : '',
          }
        : {}),
      paymentMethod: PAYMENT_METHODS.some((p) => p.value === input.paymentMethod)
        ? input.paymentMethod
        : row.paymentMethod,
      cashEntryId: row.cashEntryId || '',
      items: agg.items,
      jumlahBayar,
      sisaTagihan,
      updatedAt: ts,
    };
  });

  writeStorage(STORAGE_KEYS.orders, orders);
  notifyLocalStore();
}

export async function settleOrderPayment(
  userId: string,
  order: OrderRecord,
  params: { tanggal: string; paymentMethod: Exclude<PaymentMethod, 'none'>; amount: number }
): Promise<{ paidAmount: number; remaining: number }> {
  const current = getOrderPaymentState(order);
  const payAmount = safeNonNeg(Math.min(Math.round(params.amount), current.sisaTagihan), 1000000000000);
  if (payAmount <= 0) {
    return { paidAmount: 0, remaining: current.sisaTagihan };
  }

  const nextPaid = Math.min(order.subTotal, current.jumlahBayar + payAmount);
  const nextRemaining = Math.max(0, order.subTotal - nextPaid);
  const nextStatus: OrderStatus =
    nextRemaining === 0
      ? params.paymentMethod === 'cash_dig' || params.paymentMethod === 'cash_fc'
        ? 'Lunas Cash'
        : 'Lunas Transfer'
      : order.status === 'DP 75%'
        ? 'DP 75%'
        : 'Belum Lunas';
  const cashId = makeDocId('kas');
  const tanggal = ensureDate(params.tanggal);
  const ts = nowIso();

  const orders = readArray<OrderRecord>(STORAGE_KEYS.orders).map((row) =>
    row.id === order.id
      ? {
          ...row,
          status: nextStatus,
          jumlahBayar: nextPaid,
          sisaTagihan: nextRemaining,
          pelunasanCashEntryId: cashId,
          pelunasanTanggal: tanggal,
          updatedAt: ts,
        }
      : row
  );
  writeStorage(STORAGE_KEYS.orders, orders);

  const cashEntries = readArray<CashEntry>(STORAGE_KEYS.cashflow);
  cashEntries.push({
    id: cashId,
    ownerId: userId,
    tanggal,
    cashDigital: params.paymentMethod === 'cash_dig' ? payAmount : 0,
    debitDigital: params.paymentMethod === 'debit_dig' ? payAmount : 0,
    cashFc: params.paymentMethod === 'cash_fc' ? payAmount : 0,
    debitFc: params.paymentMethod === 'debit_fc' ? payAmount : 0,
    out: 0,
    keterangan: clampStr(
      `${nextRemaining === 0 ? 'Pelunasan' : 'Cicilan'} Nota ${order.noNota} - ${order.namaCustomer}`,
      LIMITS.maxNotes
    ),
    orderRefId: order.id,
    createdAt: ts,
    updatedAt: ts,
  });
  writeStorage(STORAGE_KEYS.cashflow, cashEntries);

  notifyLocalStore();
  return { paidAmount: payAmount, remaining: nextRemaining };
}

export async function updateOrderStatus(
  _userId: string,
  orderId: string,
  status: OrderStatus
): Promise<void> {
  const ts = nowIso();
  const orders = readArray<OrderRecord>(STORAGE_KEYS.orders).map((row) =>
    row.id === orderId ? { ...row, status, updatedAt: ts } : row
  );
  writeStorage(STORAGE_KEYS.orders, orders);
  notifyLocalStore();
}

export async function updateOrderPickupStatus(
  _userId: string,
  orderId: string,
  statusBarang: PickupStatus
): Promise<void> {
  const ts = nowIso();
  const nextVal: PickupStatus = PICKUP_STATUSES.includes(statusBarang)
    ? statusBarang
    : 'Masih Ditoko';
  const orders = readArray<OrderRecord>(STORAGE_KEYS.orders).map((row) =>
    row.id === orderId ? { ...row, statusBarang: nextVal, updatedAt: ts } : row
  );
  writeStorage(STORAGE_KEYS.orders, orders);
  notifyLocalStore();
}

export async function updateOrderProductionStatus(
  _userId: string,
  orderId: string,
  statusProduksi: ProductionStatus
): Promise<void> {
  const ts = nowIso();
  const nextVal: ProductionStatus = PRODUCTION_STATUSES.includes(statusProduksi)
    ? statusProduksi
    : 'Antre';
  const orders = readArray<OrderRecord>(STORAGE_KEYS.orders).map((row) =>
    row.id === orderId ? { ...row, statusProduksi: nextVal, updatedAt: ts } : row
  );
  writeStorage(STORAGE_KEYS.orders, orders);
  notifyLocalStore();
}

export async function deleteOrderRecord(_userId: string, orderId: string): Promise<void> {
  const orders = readArray<OrderRecord>(STORAGE_KEYS.orders).filter((row) => row.id !== orderId);
  writeStorage(STORAGE_KEYS.orders, orders);
  notifyLocalStore();
}

export async function bulkImportOrders(
  userId: string,
  inputs: OrderInput[],
  options: {
    createCashEntries?: boolean;
    onProgress?: (saved: number, total: number) => void;
  } = {}
): Promise<{ importedCount: number; cashCreatedCount: number }> {
  const allValidStatuses: readonly string[] = [...ORDER_STATUSES, ...LEGACY_ORDER_STATUSES];
  const orders = readArray<OrderRecord>(STORAGE_KEYS.orders);
  const cashEntries = readArray<CashEntry>(STORAGE_KEYS.cashflow);
  const ts = nowIso();
  let cashCreatedCount = 0;

  for (let i = 0; i < inputs.length; i++) {
    const input = inputs[i];
    const orderId = makeDocId(`imp${i}`);
    const agg = sanitizeOrderItems(input);
    const tanggal = ensureDate(input.tanggal);
    const noNota =
      clampStr(input.noNota, LIMITS.maxNota) ||
      `IMP-${tanggal.replace(/-/g, '')}-${String(i + 1).padStart(3, '0')}`;
    const namaCustomer = clampStr(input.namaCustomer, LIMITS.maxCustomer) || 'Umum / Walk-in';
    const platform = PLATFORMS.includes(input.platform) ? input.platform : 'Offline';
    const status: OrderStatus = allValidStatuses.includes(input.status)
      ? input.status
      : 'Belum Lunas';
    const validPayment: PaymentMethod = PAYMENT_METHODS.some((p) => p.value === input.paymentMethod)
      ? input.paymentMethod
      : 'none';

    const rawPay = isPaidOrderStatus(status)
      ? agg.subTotal
      : typeof input.jumlahBayar === 'number'
        ? input.jumlahBayar
        : status === 'DP 75%'
          ? Math.round(agg.subTotal * 0.75)
          : 0;
    const jumlahBayar = safeNonNeg(Math.min(Math.round(rawPay), agg.subTotal), 1000000000000);
    const sisaTagihan = Math.max(0, agg.subTotal - jumlahBayar);

    const shouldCreateCash = Boolean(
      options.createCashEntries && validPayment !== 'none' && jumlahBayar > 0
    );
    const cashEntryId = shouldCreateCash ? makeDocId(`kas${i}`) : '';

    orders.push({
      id: orderId,
      ownerId: userId,
      noNota,
      tanggal,
      namaCustomer,
      noTelepon: clampStr(input.noTelepon, LIMITS.maxPhone),
      platform,
      namaProduk: agg.namaProdukSummary,
      bahan: agg.bahanSummary,
      panjang: agg.panjang,
      lebar: agg.lebar,
      jumlah: agg.jumlah,
      totalM2: agg.totalM2,
      harga: agg.harga,
      total: agg.total,
      finishing: agg.finishing,
      desain: agg.desain,
      subTotal: agg.subTotal,
      keterangan: clampStr(input.keterangan, LIMITS.maxNotes),
      status,
      statusBarang:
        input.statusBarang && PICKUP_STATUSES.includes(input.statusBarang)
          ? input.statusBarang
          : 'Masih Ditoko',
      statusProduksi:
        input.statusProduksi && PRODUCTION_STATUSES.includes(input.statusProduksi)
          ? input.statusProduksi
          : 'Antre',
      deadline: DATE_PATTERN.test(clampStr(input.deadline || '', 10))
        ? clampStr(input.deadline || '', 10)
        : '',
      paymentMethod: validPayment,
      cashEntryId,
      items: agg.items,
      jumlahBayar,
      sisaTagihan,
      createdAt: ts,
      updatedAt: ts,
    });

    if (shouldCreateCash) {
      cashCreatedCount += 1;
      const cashLabel =
        sisaTagihan > 0 ? `DP Nota ${noNota} - ${namaCustomer}` : `Nota ${noNota} - ${namaCustomer}`;
      cashEntries.push({
        id: cashEntryId,
        ownerId: userId,
        tanggal,
        cashDigital: validPayment === 'cash_dig' ? jumlahBayar : 0,
        debitDigital: validPayment === 'debit_dig' ? jumlahBayar : 0,
        cashFc: validPayment === 'cash_fc' ? jumlahBayar : 0,
        debitFc: validPayment === 'debit_fc' ? jumlahBayar : 0,
        out: 0,
        keterangan: clampStr(cashLabel, LIMITS.maxNotes),
        orderRefId: orderId,
        createdAt: ts,
        updatedAt: ts,
      });
    }
  }

  writeStorage(STORAGE_KEYS.orders, orders);
  if (cashCreatedCount > 0) {
    writeStorage(STORAGE_KEYS.cashflow, cashEntries);
  }
  options.onProgress?.(inputs.length, inputs.length);
  notifyLocalStore();
  return { importedCount: inputs.length, cashCreatedCount };
}

/* ---------- Kas Harian ---------- */
export async function createCashEntry(userId: string, input: CashInput): Promise<void> {
  const ts = nowIso();
  const entries = readArray<CashEntry>(STORAGE_KEYS.cashflow);
  entries.push({
    id: makeDocId('kas'),
    ownerId: userId,
    tanggal: ensureDate(input.tanggal),
    cashDigital: safeNonNeg(input.cashDigital, 1000000000000),
    debitDigital: safeNonNeg(input.debitDigital, 1000000000000),
    cashFc: safeNonNeg(input.cashFc, 1000000000000),
    debitFc: safeNonNeg(input.debitFc, 1000000000000),
    out: safeNonNeg(input.out, 1000000000000),
    keterangan: clampStr(input.keterangan, LIMITS.maxNotes),
    orderRefId: '',
    createdAt: ts,
    updatedAt: ts,
  });
  writeStorage(STORAGE_KEYS.cashflow, entries);
  notifyLocalStore();
}

export async function updateCashEntry(
  _userId: string,
  cashId: string,
  input: CashInput,
  orderRefId = ''
): Promise<void> {
  const ts = nowIso();
  const entries = readArray<CashEntry>(STORAGE_KEYS.cashflow).map((row) =>
    row.id === cashId
      ? {
          ...row,
          tanggal: ensureDate(input.tanggal),
          cashDigital: safeNonNeg(input.cashDigital, 1000000000000),
          debitDigital: safeNonNeg(input.debitDigital, 1000000000000),
          cashFc: safeNonNeg(input.cashFc, 1000000000000),
          debitFc: safeNonNeg(input.debitFc, 1000000000000),
          out: safeNonNeg(input.out, 1000000000000),
          keterangan: clampStr(input.keterangan, LIMITS.maxNotes),
          orderRefId: clampStr(orderRefId, LIMITS.maxId),
          updatedAt: ts,
        }
      : row
  );
  writeStorage(STORAGE_KEYS.cashflow, entries);
  notifyLocalStore();
}

export async function deleteCashEntry(_userId: string, cashId: string): Promise<void> {
  const entries = readArray<CashEntry>(STORAGE_KEYS.cashflow).filter((row) => row.id !== cashId);
  writeStorage(STORAGE_KEYS.cashflow, entries);
  notifyLocalStore();
}

/* ---------- HPP Bahan & ATK ---------- */
function getHppKey(collectionName: 'hppBahan' | 'hppAtk'): string {
  return collectionName === 'hppBahan' ? STORAGE_KEYS.hppBahan : STORAGE_KEYS.hppAtk;
}

export async function createHppItem(
  userId: string,
  collectionName: 'hppBahan' | 'hppAtk',
  input: HppInput
): Promise<void> {
  const key = getHppKey(collectionName);
  const ts = nowIso();
  const total = calcHppTotal(input.jumlah, input.harga);
  const list = readArray<HppItem>(key);
  list.push({
    id: makeDocId(collectionName === 'hppBahan' ? 'bhn' : 'atk'),
    ownerId: userId,
    tanggal: ensureDate(input.tanggal),
    namaBarang: clampStr(input.namaBarang, LIMITS.maxProduct) || 'Barang',
    jumlah: safeNonNeg(input.jumlah, 1000000),
    harga: safeNonNeg(input.harga, 10000000000),
    total: safeNonNeg(total, 1000000000000),
    keterangan: clampStr(input.keterangan, LIMITS.maxNotes),
    createdAt: ts,
    updatedAt: ts,
  });
  writeStorage(key, list);
  notifyLocalStore();
}

export async function updateHppItem(
  _userId: string,
  collectionName: 'hppBahan' | 'hppAtk',
  itemId: string,
  input: HppInput
): Promise<void> {
  const key = getHppKey(collectionName);
  const ts = nowIso();
  const total = calcHppTotal(input.jumlah, input.harga);
  const list = readArray<HppItem>(key).map((row) =>
    row.id === itemId
      ? {
          ...row,
          tanggal: ensureDate(input.tanggal),
          namaBarang: clampStr(input.namaBarang, LIMITS.maxProduct) || 'Barang',
          jumlah: safeNonNeg(input.jumlah, 1000000),
          harga: safeNonNeg(input.harga, 10000000000),
          total: safeNonNeg(total, 1000000000000),
          keterangan: clampStr(input.keterangan, LIMITS.maxNotes),
          updatedAt: ts,
        }
      : row
  );
  writeStorage(key, list);
  notifyLocalStore();
}

export async function deleteHppItem(
  _userId: string,
  collectionName: 'hppBahan' | 'hppAtk',
  itemId: string
): Promise<void> {
  const key = getHppKey(collectionName);
  const list = readArray<HppItem>(key).filter((row) => row.id !== itemId);
  writeStorage(key, list);
  notifyLocalStore();
}

/* ---------- Pengaturan Workspace ---------- */
export async function saveWorkspaceSettings(
  userId: string,
  settings: Omit<WorkspaceSettings, 'ownerId' | 'updatedAt'>,
  _existsInCloud?: boolean
): Promise<void> {
  const existing = readStorage<WorkspaceSettings | null>(STORAGE_KEYS.settings, null);
  const merged: WorkspaceSettings = {
    ...(existing || {}),
    ownerId: userId,
    tglAwal: ensureDate(settings.tglAwal || existing?.tglAwal || DEFAULT_DATE_START),
    tglAkhir: ensureDate(settings.tglAkhir || existing?.tglAkhir || DEFAULT_DATE_END),
    machinesCustomized: Boolean(settings.machinesCustomized),
    expensesCustomized: Boolean(settings.expensesCustomized),
    updatedAt: nowIso(),
  };

  if (typeof settings.storeName === 'string') merged.storeName = clampStr(settings.storeName, 120);
  if (typeof settings.storeAddress === 'string')
    merged.storeAddress = clampStr(settings.storeAddress, 240);
  if (typeof settings.storePhone === 'string') merged.storePhone = clampStr(settings.storePhone, 80);
  if (typeof settings.bankName === 'string') merged.bankName = clampStr(settings.bankName, 40);
  if (typeof settings.bankAccountNumber === 'string')
    merged.bankAccountNumber = clampStr(settings.bankAccountNumber, 60);
  if (typeof settings.bankAccountHolder === 'string')
    merged.bankAccountHolder = clampStr(settings.bankAccountHolder, 120);
  if (typeof settings.notaDisclaimer === 'string')
    merged.notaDisclaimer = clampStr(settings.notaDisclaimer, 400);
  if (typeof settings.monthlyRevenueTarget === 'number') {
    merged.monthlyRevenueTarget = safeNonNeg(settings.monthlyRevenueTarget, 1000000000000);
  }

  writeStorage(STORAGE_KEYS.settings, merged);
  notifyLocalStore();
}

/* ---------- Aset Mesin ---------- */
export async function materializeDefaultMachines(
  userId: string,
  settings: Omit<WorkspaceSettings, 'ownerId' | 'updatedAt'>,
  _settingsExist?: boolean
): Promise<void> {
  const ts = nowIso();
  const list: MachineAsset[] = DEFAULT_MACHINES.map((m, idx) => ({
    id: `m-${String(idx + 1).padStart(2, '0')}`,
    ownerId: userId,
    unitMesin: clampStr(m.unitMesin, LIMITS.maxMachineName),
    harga: safeNonNeg(m.harga, 1000000000000),
    sortOrder: idx + 1,
    createdAt: ts,
    updatedAt: ts,
  }));
  writeStorage(STORAGE_KEYS.assets, list);
  await saveWorkspaceSettings(userId, { ...settings, machinesCustomized: true });
}

export async function createMachine(
  userId: string,
  input: MachineInput,
  currentMachines: MachineAsset[],
  settings: Omit<WorkspaceSettings, 'ownerId' | 'updatedAt'>,
  _settingsExist?: boolean
): Promise<void> {
  const ts = nowIso();
  let list = readArray<MachineAsset>(STORAGE_KEYS.assets);
  if (!settings.machinesCustomized && list.length === 0) {
    list = currentMachines
      .filter((m) => m.isDefault)
      .map((m, idx) => ({
        id: `m-${String(idx + 1).padStart(2, '0')}`,
        ownerId: userId,
        unitMesin: clampStr(m.unitMesin, LIMITS.maxMachineName),
        harga: safeNonNeg(m.harga, 1000000000000),
        sortOrder: m.sortOrder,
        createdAt: ts,
        updatedAt: ts,
      }));
  }
  list.push({
    id: makeDocId('msn'),
    ownerId: userId,
    unitMesin: clampStr(input.unitMesin, LIMITS.maxMachineName) || 'Unit Mesin',
    harga: safeNonNeg(input.harga, 1000000000000),
    sortOrder: safeNonNeg(input.sortOrder, 10000),
    createdAt: ts,
    updatedAt: ts,
  });
  writeStorage(STORAGE_KEYS.assets, list);
  if (!settings.machinesCustomized) {
    await saveWorkspaceSettings(userId, { ...settings, machinesCustomized: true });
  } else {
    notifyLocalStore();
  }
}

export async function updateMachine(
  _userId: string,
  machineId: string,
  input: MachineInput
): Promise<void> {
  const ts = nowIso();
  const list = readArray<MachineAsset>(STORAGE_KEYS.assets).map((row) =>
    row.id === machineId
      ? {
          ...row,
          unitMesin: clampStr(input.unitMesin, LIMITS.maxMachineName) || 'Unit Mesin',
          harga: safeNonNeg(input.harga, 1000000000000),
          sortOrder: safeNonNeg(input.sortOrder, 10000),
          updatedAt: ts,
        }
      : row
  );
  writeStorage(STORAGE_KEYS.assets, list);
  notifyLocalStore();
}

export async function deleteMachine(_userId: string, machineId: string): Promise<void> {
  const list = readArray<MachineAsset>(STORAGE_KEYS.assets).filter((row) => row.id !== machineId);
  writeStorage(STORAGE_KEYS.assets, list);
  notifyLocalStore();
}

/* ---------- Beban Tetap ---------- */
export async function materializeDefaultExpenses(
  userId: string,
  settings: Omit<WorkspaceSettings, 'ownerId' | 'updatedAt'>,
  _settingsExist?: boolean
): Promise<void> {
  const ts = nowIso();
  const list: FixedExpense[] = DEFAULT_FIXED_EXPENSES.map((e, idx) => ({
    id: `exp-${String(idx + 1).padStart(2, '0')}`,
    ownerId: userId,
    nama: clampStr(e.nama, LIMITS.maxExpenseName),
    jumlah: safeNonNeg(e.jumlah, 1000000000000),
    keterangan: clampStr(e.keterangan, LIMITS.maxExpenseNotes),
    sortOrder: idx + 1,
    createdAt: ts,
    updatedAt: ts,
  }));
  writeStorage(STORAGE_KEYS.fixedCosts, list);
  await saveWorkspaceSettings(userId, { ...settings, expensesCustomized: true });
}

export async function createFixedExpense(
  userId: string,
  input: FixedExpenseInput,
  currentExpenses: FixedExpense[],
  settings: Omit<WorkspaceSettings, 'ownerId' | 'updatedAt'>,
  _settingsExist?: boolean
): Promise<void> {
  const ts = nowIso();
  let list = readArray<FixedExpense>(STORAGE_KEYS.fixedCosts);
  if (!settings.expensesCustomized && list.length === 0) {
    list = currentExpenses
      .filter((e) => e.isDefault)
      .map((e, idx) => ({
        id: `exp-${String(idx + 1).padStart(2, '0')}`,
        ownerId: userId,
        nama: clampStr(e.nama, LIMITS.maxExpenseName),
        jumlah: safeNonNeg(e.jumlah, 1000000000000),
        keterangan: clampStr(e.keterangan, LIMITS.maxExpenseNotes),
        sortOrder: e.sortOrder,
        createdAt: ts,
        updatedAt: ts,
      }));
  }
  list.push({
    id: makeDocId('exp'),
    ownerId: userId,
    nama: clampStr(input.nama, LIMITS.maxExpenseName) || 'Beban Baru',
    jumlah: safeNonNeg(input.jumlah, 1000000000000),
    keterangan: clampStr(input.keterangan, LIMITS.maxExpenseNotes),
    sortOrder: safeNonNeg(input.sortOrder, 10000),
    createdAt: ts,
    updatedAt: ts,
  });
  writeStorage(STORAGE_KEYS.fixedCosts, list);
  if (!settings.expensesCustomized) {
    await saveWorkspaceSettings(userId, { ...settings, expensesCustomized: true });
  } else {
    notifyLocalStore();
  }
}

export async function updateFixedExpense(
  _userId: string,
  expenseId: string,
  input: FixedExpenseInput
): Promise<void> {
  const ts = nowIso();
  const list = readArray<FixedExpense>(STORAGE_KEYS.fixedCosts).map((row) =>
    row.id === expenseId
      ? {
          ...row,
          nama: clampStr(input.nama, LIMITS.maxExpenseName) || 'Beban',
          jumlah: safeNonNeg(input.jumlah, 1000000000000),
          keterangan: clampStr(input.keterangan, LIMITS.maxExpenseNotes),
          sortOrder: safeNonNeg(input.sortOrder, 10000),
          updatedAt: ts,
        }
      : row
  );
  writeStorage(STORAGE_KEYS.fixedCosts, list);
  notifyLocalStore();
}

export async function deleteFixedExpense(_userId: string, expenseId: string): Promise<void> {
  const list = readArray<FixedExpense>(STORAGE_KEYS.fixedCosts).filter(
    (row) => row.id !== expenseId
  );
  writeStorage(STORAGE_KEYS.fixedCosts, list);
  notifyLocalStore();
}

/* ---------- Katalog Produk & Harga ---------- */
export async function materializeDefaultProducts(userId: string): Promise<void> {
  const ts = nowIso();
  const list: ProductCatalogItem[] = DEFAULT_PRODUCTS.map((p, idx) => ({
    id: `prd-${String(idx + 1).padStart(2, '0')}`,
    ownerId: userId,
    namaProduk: clampStr(p.namaProduk, LIMITS.maxProduct),
    bahan: clampStr(p.bahan, LIMITS.maxBahan),
    kategori: clampStr(p.kategori, LIMITS.maxCategory),
    satuan: p.satuan === 'm2' ? 'm2' : 'pcs',
    hargaDefault: safeNonNeg(p.hargaDefault, 10000000000),
    finishingDefault: safeNonNeg(p.finishingDefault, 10000000000),
    desainDefault: safeNonNeg(p.desainDefault, 10000000000),
    createdAt: ts,
    updatedAt: ts,
  }));
  writeStorage(STORAGE_KEYS.products, list);
  notifyLocalStore();
}

export async function createProductItem(
  userId: string,
  input: ProductCatalogInput,
  seedDefaultsFirst = false
): Promise<void> {
  const ts = nowIso();
  let list = readArray<ProductCatalogItem>(STORAGE_KEYS.products);
  if (seedDefaultsFirst && list.length === 0) {
    list = DEFAULT_PRODUCTS.map((p, idx) => ({
      id: `prd-${String(idx + 1).padStart(2, '0')}`,
      ownerId: userId,
      namaProduk: clampStr(p.namaProduk, LIMITS.maxProduct),
      bahan: clampStr(p.bahan, LIMITS.maxBahan),
      kategori: clampStr(p.kategori, LIMITS.maxCategory),
      satuan: p.satuan === 'm2' ? 'm2' : 'pcs',
      hargaDefault: safeNonNeg(p.hargaDefault, 10000000000),
      finishingDefault: safeNonNeg(p.finishingDefault, 10000000000),
      desainDefault: safeNonNeg(p.desainDefault, 10000000000),
      createdAt: ts,
      updatedAt: ts,
    }));
  }
  list.push({
    id: makeDocId('prd'),
    ownerId: userId,
    namaProduk: clampStr(input.namaProduk, LIMITS.maxProduct) || 'Produk Cetak',
    bahan: clampStr(input.bahan, LIMITS.maxBahan),
    kategori: clampStr(input.kategori, LIMITS.maxCategory) || 'Lainnya',
    satuan: input.satuan === 'm2' ? 'm2' : 'pcs',
    hargaDefault: safeNonNeg(input.hargaDefault, 10000000000),
    finishingDefault: safeNonNeg(input.finishingDefault, 10000000000),
    desainDefault: safeNonNeg(input.desainDefault, 10000000000),
    createdAt: ts,
    updatedAt: ts,
  });
  writeStorage(STORAGE_KEYS.products, list);
  notifyLocalStore();
}

export async function updateProductItem(
  _userId: string,
  productId: string,
  input: ProductCatalogInput
): Promise<void> {
  const ts = nowIso();
  const list = readArray<ProductCatalogItem>(STORAGE_KEYS.products).map((row) =>
    row.id === productId
      ? {
          ...row,
          namaProduk: clampStr(input.namaProduk, LIMITS.maxProduct) || 'Produk Cetak',
          bahan: clampStr(input.bahan, LIMITS.maxBahan),
          kategori: clampStr(input.kategori, LIMITS.maxCategory) || 'Lainnya',
          satuan: input.satuan === 'm2' ? 'm2' : 'pcs',
          hargaDefault: safeNonNeg(input.hargaDefault, 10000000000),
          finishingDefault: safeNonNeg(input.finishingDefault, 10000000000),
          desainDefault: safeNonNeg(input.desainDefault, 10000000000),
          updatedAt: ts,
        }
      : row
  );
  writeStorage(STORAGE_KEYS.products, list);
  notifyLocalStore();
}

export async function deleteProductItem(_userId: string, productId: string): Promise<void> {
  const list = readArray<ProductCatalogItem>(STORAGE_KEYS.products).filter(
    (row) => row.id !== productId
  );
  writeStorage(STORAGE_KEYS.products, list);
  notifyLocalStore();
}

/* ---------- Manajemen Stok Bahan ---------- */
export async function materializeDefaultInventory(userId: string): Promise<void> {
  const ts = nowIso();
  const list: InventoryItem[] = DEFAULT_INVENTORY.map((item, idx) => ({
    id: `inv-${String(idx + 1).padStart(2, '0')}`,
    ownerId: userId,
    namaBahan: clampStr(item.namaBahan, LIMITS.maxProduct),
    satuan: clampStr(item.satuan, LIMITS.maxUnit) || 'Pcs',
    stokSaatIni: safeNonNeg(item.stokSaatIni, 10000000),
    stokMinimum: safeNonNeg(item.stokMinimum, 10000000),
    hargaSatuan: safeNonNeg(item.hargaSatuan, 10000000000),
    supplier: clampStr(item.supplier, LIMITS.maxSupplier),
    keterangan: clampStr(item.keterangan, LIMITS.maxExpenseNotes),
    createdAt: ts,
    updatedAt: ts,
  }));
  writeStorage(STORAGE_KEYS.inventory, list);
  notifyLocalStore();
}

export async function createInventoryItem(
  userId: string,
  input: InventoryInput,
  seedDefaultsFirst = false
): Promise<void> {
  const ts = nowIso();
  let list = readArray<InventoryItem>(STORAGE_KEYS.inventory);
  if (seedDefaultsFirst && list.length === 0) {
    list = DEFAULT_INVENTORY.map((item, idx) => ({
      id: `inv-${String(idx + 1).padStart(2, '0')}`,
      ownerId: userId,
      namaBahan: clampStr(item.namaBahan, LIMITS.maxProduct),
      satuan: clampStr(item.satuan, LIMITS.maxUnit) || 'Pcs',
      stokSaatIni: safeNonNeg(item.stokSaatIni, 10000000),
      stokMinimum: safeNonNeg(item.stokMinimum, 10000000),
      hargaSatuan: safeNonNeg(item.hargaSatuan, 10000000000),
      supplier: clampStr(item.supplier, LIMITS.maxSupplier),
      keterangan: clampStr(item.keterangan, LIMITS.maxExpenseNotes),
      createdAt: ts,
      updatedAt: ts,
    }));
  }
  list.push({
    id: makeDocId('inv'),
    ownerId: userId,
    namaBahan: clampStr(input.namaBahan, LIMITS.maxProduct) || 'Bahan Baku',
    satuan: clampStr(input.satuan, LIMITS.maxUnit) || 'Pcs',
    stokSaatIni: safeNonNeg(input.stokSaatIni, 10000000),
    stokMinimum: safeNonNeg(input.stokMinimum, 10000000),
    hargaSatuan: safeNonNeg(input.hargaSatuan, 10000000000),
    supplier: clampStr(input.supplier, LIMITS.maxSupplier),
    keterangan: clampStr(input.keterangan, LIMITS.maxExpenseNotes),
    createdAt: ts,
    updatedAt: ts,
  });
  writeStorage(STORAGE_KEYS.inventory, list);
  notifyLocalStore();
}

export async function updateInventoryItem(
  _userId: string,
  itemId: string,
  input: InventoryInput
): Promise<void> {
  const ts = nowIso();
  const list = readArray<InventoryItem>(STORAGE_KEYS.inventory).map((row) =>
    row.id === itemId
      ? {
          ...row,
          namaBahan: clampStr(input.namaBahan, LIMITS.maxProduct) || 'Bahan Baku',
          satuan: clampStr(input.satuan, LIMITS.maxUnit) || 'Pcs',
          stokSaatIni: safeNonNeg(input.stokSaatIni, 10000000),
          stokMinimum: safeNonNeg(input.stokMinimum, 10000000),
          hargaSatuan: safeNonNeg(input.hargaSatuan, 10000000000),
          supplier: clampStr(input.supplier, LIMITS.maxSupplier),
          keterangan: clampStr(input.keterangan, LIMITS.maxExpenseNotes),
          updatedAt: ts,
        }
      : row
  );
  writeStorage(STORAGE_KEYS.inventory, list);
  notifyLocalStore();
}

export async function adjustInventoryStock(
  _userId: string,
  itemId: string,
  nextStock: number
): Promise<void> {
  const ts = nowIso();
  const list = readArray<InventoryItem>(STORAGE_KEYS.inventory).map((row) =>
    row.id === itemId
      ? { ...row, stokSaatIni: safeNonNeg(nextStock, 10000000), updatedAt: ts }
      : row
  );
  writeStorage(STORAGE_KEYS.inventory, list);
  notifyLocalStore();
}

export async function deleteInventoryItem(_userId: string, itemId: string): Promise<void> {
  const list = readArray<InventoryItem>(STORAGE_KEYS.inventory).filter(
    (row) => row.id !== itemId
  );
  writeStorage(STORAGE_KEYS.inventory, list);
  notifyLocalStore();
}

/* ---------- Tutup Buku / Rekonsiliasi Kasir ---------- */
export async function createDailyClosing(
  userId: string,
  input: DailyClosingInput
): Promise<void> {
  const ts = nowIso();
  const modalAwal = safeNonNeg(input.modalAwal, 1000000000000);
  const kasMasukTunaiSistem = safeNonNeg(input.kasMasukTunaiSistem, 1000000000000);
  const kasKeluarSistem = safeNonNeg(input.kasKeluarSistem, 1000000000000);
  const saldoEkspektasi = safeSigned(
    modalAwal + kasMasukTunaiSistem - kasKeluarSistem,
    1000000000000
  );
  const uangFisik = safeNonNeg(input.uangFisik, 1000000000000);
  const selisih = safeSigned(uangFisik - saldoEkspektasi, 1000000000000);

  const list = readArray<DailyClosing>(STORAGE_KEYS.dailyClosings);
  list.push({
    id: makeDocId('cls'),
    ownerId: userId,
    tanggal: ensureDate(input.tanggal),
    modalAwal,
    kasMasukTunaiSistem,
    kasKeluarSistem,
    saldoEkspektasi,
    uangFisik,
    selisih,
    namaKasir: clampStr(input.namaKasir, 120) || 'Kasir',
    catatan: clampStr(input.catatan, LIMITS.maxNotes),
    createdAt: ts,
    updatedAt: ts,
  });
  writeStorage(STORAGE_KEYS.dailyClosings, list);
  notifyLocalStore();
}

export async function deleteDailyClosing(_userId: string, closingId: string): Promise<void> {
  const list = readArray<DailyClosing>(STORAGE_KEYS.dailyClosings).filter(
    (row) => row.id !== closingId
  );
  writeStorage(STORAGE_KEYS.dailyClosings, list);
  notifyLocalStore();
}

/* ---------- Backup, Restore & Reset JSON ---------- */
export interface WorkspaceBackupData {
  version: number;
  exportedAt: string;
  orders?: Array<Omit<OrderRecord, 'createdAt' | 'updatedAt'>>;
  cashEntries?: Array<Omit<CashEntry, 'createdAt' | 'updatedAt'>>;
  hppBahan?: Array<Omit<HppItem, 'createdAt' | 'updatedAt'>>;
  hppAtk?: Array<Omit<HppItem, 'createdAt' | 'updatedAt'>>;
  machines?: Array<Omit<MachineAsset, 'createdAt' | 'updatedAt'>>;
  fixedExpenses?: Array<Omit<FixedExpense, 'createdAt' | 'updatedAt'>>;
  products?: Array<Omit<ProductCatalogItem, 'createdAt' | 'updatedAt'>>;
  inventory?: Array<Omit<InventoryItem, 'createdAt' | 'updatedAt'>>;
  dailyClosings?: Array<Omit<DailyClosing, 'createdAt' | 'updatedAt'>>;
  settings?: Partial<WorkspaceSettings> | null;
}

function upsertById<T extends { id: string }>(existing: T[], incoming: T[]): T[] {
  const map = new Map<string, T>();
  for (const row of existing) map.set(row.id, row);
  for (const row of incoming) map.set(row.id, row);
  return Array.from(map.values());
}

export async function restoreWorkspaceBackup(
  userId: string,
  backup: WorkspaceBackupData,
  _settingsExist?: boolean
): Promise<{ restoredCount: number }> {
  const ts = nowIso();
  const allValidStatuses: readonly string[] = [...ORDER_STATUSES, ...LEGACY_ORDER_STATUSES];
  let restoredCount = 0;

  // Support both canonical backup fields and optional dp_* aliases
  const raw = backup as WorkspaceBackupData & Record<string, unknown>;
  const rawOrders = (backup.orders || (raw.dp_orders as WorkspaceBackupData['orders'])) || [];
  const rawCash =
    (backup.cashEntries || (raw.dp_cashflow as WorkspaceBackupData['cashEntries'])) || [];
  const rawHppBahan =
    (backup.hppBahan ||
      (raw.dp_hpp_bahan as WorkspaceBackupData['hppBahan']) ||
      (raw.dp_hpp as WorkspaceBackupData['hppBahan'])) ||
    [];
  const rawHppAtk = (backup.hppAtk || (raw.dp_hpp_atk as WorkspaceBackupData['hppAtk'])) || [];
  const rawMachines =
    (backup.machines || (raw.dp_assets as WorkspaceBackupData['machines'])) || [];
  const rawExpenses =
    (backup.fixedExpenses || (raw.dp_fixed_costs as WorkspaceBackupData['fixedExpenses'])) || [];
  const rawProducts =
    (backup.products || (raw.dp_products as WorkspaceBackupData['products'])) || [];
  const rawInventory =
    (backup.inventory || (raw.dp_inventory as WorkspaceBackupData['inventory'])) || [];
  const rawClosings =
    (backup.dailyClosings ||
      (raw.dp_daily_closings as WorkspaceBackupData['dailyClosings'])) ||
    [];

  if (rawOrders.length > 0) {
    const incoming: OrderRecord[] = rawOrders.map((o) => {
      const id = sanitizeBackupId(o.id, 'ord');
      const status: OrderStatus = allValidStatuses.includes(o.status) ? o.status : 'Belum Lunas';
      const paymentMethod: PaymentMethod = PAYMENT_METHODS.some((p) => p.value === o.paymentMethod)
        ? o.paymentMethod
        : 'none';
      const rec: OrderRecord = {
        id,
        ownerId: userId,
        noNota: clampStr(o.noNota, LIMITS.maxNota) || `DP-${id.slice(-4)}`,
        tanggal: ensureDate(o.tanggal),
        namaCustomer: clampStr(o.namaCustomer, LIMITS.maxCustomer) || 'Tanpa Nama',
        noTelepon: clampStr(o.noTelepon, LIMITS.maxPhone),
        platform: PLATFORMS.includes(o.platform) ? o.platform : 'Offline',
        namaProduk: clampStr(o.namaProduk, LIMITS.maxProduct) || 'Order Cetak',
        bahan: clampStr(o.bahan, LIMITS.maxBahan),
        panjang: safeNonNeg(o.panjang, 10000),
        lebar: safeNonNeg(o.lebar, 10000),
        jumlah: safeNonNeg(o.jumlah, 1000000),
        totalM2: safeNonNeg(o.totalM2, 100000000),
        harga: safeNonNeg(o.harga, 10000000000),
        total: safeNonNeg(o.total, 1000000000000),
        finishing: safeNonNeg(o.finishing, 10000000000),
        desain: safeNonNeg(o.desain, 10000000000),
        subTotal: safeNonNeg(o.subTotal, 1000000000000),
        keterangan: clampStr(o.keterangan, LIMITS.maxNotes),
        status,
        statusBarang:
          o.statusBarang && PICKUP_STATUSES.includes(o.statusBarang)
            ? o.statusBarang
            : 'Masih Ditoko',
        statusProduksi:
          o.statusProduksi && PRODUCTION_STATUSES.includes(o.statusProduksi)
            ? o.statusProduksi
            : 'Antre',
        deadline: DATE_PATTERN.test(clampStr(o.deadline || '', 10))
          ? clampStr(o.deadline || '', 10)
          : '',
        paymentMethod,
        cashEntryId: clampStr(o.cashEntryId || '', LIMITS.maxId),
        jumlahBayar: safeNonNeg(o.jumlahBayar ?? 0, 1000000000000),
        sisaTagihan: safeNonNeg(o.sisaTagihan ?? 0, 1000000000000),
        createdAt: ts,
        updatedAt: ts,
      };
      if (Array.isArray(o.items) && o.items.length > 0) rec.items = o.items.slice(0, 30);
      if (o.pelunasanCashEntryId) {
        rec.pelunasanCashEntryId = clampStr(o.pelunasanCashEntryId, LIMITS.maxId);
      }
      if (o.pelunasanTanggal && DATE_PATTERN.test(o.pelunasanTanggal)) {
        rec.pelunasanTanggal = o.pelunasanTanggal;
      }
      return rec;
    });
    writeStorage(
      STORAGE_KEYS.orders,
      upsertById(readArray<OrderRecord>(STORAGE_KEYS.orders), incoming)
    );
    restoredCount += incoming.length;
  }

  if (rawCash.length > 0) {
    const incoming: CashEntry[] = rawCash.map((c) => ({
      id: sanitizeBackupId(c.id, 'kas'),
      ownerId: userId,
      tanggal: ensureDate(c.tanggal),
      cashDigital: safeNonNeg(c.cashDigital, 1000000000000),
      debitDigital: safeNonNeg(c.debitDigital, 1000000000000),
      cashFc: safeNonNeg(c.cashFc, 1000000000000),
      debitFc: safeNonNeg(c.debitFc, 1000000000000),
      out: safeNonNeg(c.out, 1000000000000),
      keterangan: clampStr(c.keterangan, LIMITS.maxNotes),
      orderRefId: clampStr(c.orderRefId || '', LIMITS.maxId),
      createdAt: ts,
      updatedAt: ts,
    }));
    writeStorage(
      STORAGE_KEYS.cashflow,
      upsertById(readArray<CashEntry>(STORAGE_KEYS.cashflow), incoming)
    );
    restoredCount += incoming.length;
  }

  if (rawHppBahan.length > 0) {
    const incoming: HppItem[] = rawHppBahan.map((item) => ({
      id: sanitizeBackupId(item.id, 'bhn'),
      ownerId: userId,
      tanggal: ensureDate(item.tanggal),
      namaBarang: clampStr(item.namaBarang, LIMITS.maxProduct) || 'Bahan',
      jumlah: safeNonNeg(item.jumlah, 1000000),
      harga: safeNonNeg(item.harga, 10000000000),
      total: safeNonNeg(item.total, 1000000000000),
      keterangan: clampStr(item.keterangan, LIMITS.maxNotes),
      createdAt: ts,
      updatedAt: ts,
    }));
    writeStorage(
      STORAGE_KEYS.hppBahan,
      upsertById(readArray<HppItem>(STORAGE_KEYS.hppBahan), incoming)
    );
    restoredCount += incoming.length;
  }

  if (rawHppAtk.length > 0) {
    const incoming: HppItem[] = rawHppAtk.map((item) => ({
      id: sanitizeBackupId(item.id, 'atk'),
      ownerId: userId,
      tanggal: ensureDate(item.tanggal),
      namaBarang: clampStr(item.namaBarang, LIMITS.maxProduct) || 'ATK',
      jumlah: safeNonNeg(item.jumlah, 1000000),
      harga: safeNonNeg(item.harga, 10000000000),
      total: safeNonNeg(item.total, 1000000000000),
      keterangan: clampStr(item.keterangan, LIMITS.maxNotes),
      createdAt: ts,
      updatedAt: ts,
    }));
    writeStorage(
      STORAGE_KEYS.hppAtk,
      upsertById(readArray<HppItem>(STORAGE_KEYS.hppAtk), incoming)
    );
    restoredCount += incoming.length;
  }

  const customMachines = rawMachines.filter((m) => !m.isDefault);
  if (customMachines.length > 0) {
    const incoming: MachineAsset[] = customMachines.map((m) => ({
      id: sanitizeBackupId(m.id, 'm'),
      ownerId: userId,
      unitMesin: clampStr(m.unitMesin, LIMITS.maxMachineName) || 'Mesin',
      harga: safeNonNeg(m.harga, 1000000000000),
      sortOrder: safeNonNeg(m.sortOrder, 10000),
      createdAt: ts,
      updatedAt: ts,
    }));
    writeStorage(
      STORAGE_KEYS.assets,
      upsertById(readArray<MachineAsset>(STORAGE_KEYS.assets), incoming)
    );
    restoredCount += incoming.length;
  }

  const customExpenses = rawExpenses.filter((e) => !e.isDefault);
  if (customExpenses.length > 0) {
    const incoming: FixedExpense[] = customExpenses.map((e) => ({
      id: sanitizeBackupId(e.id, 'exp'),
      ownerId: userId,
      nama: clampStr(e.nama, LIMITS.maxExpenseName) || 'Beban',
      jumlah: safeNonNeg(e.jumlah, 1000000000000),
      keterangan: clampStr(e.keterangan, LIMITS.maxExpenseNotes),
      sortOrder: safeNonNeg(e.sortOrder, 10000),
      createdAt: ts,
      updatedAt: ts,
    }));
    writeStorage(
      STORAGE_KEYS.fixedCosts,
      upsertById(readArray<FixedExpense>(STORAGE_KEYS.fixedCosts), incoming)
    );
    restoredCount += incoming.length;
  }

  const customProducts = rawProducts.filter((p) => !p.isDefault);
  if (customProducts.length > 0) {
    const incoming: ProductCatalogItem[] = customProducts.map((p) => ({
      id: sanitizeBackupId(p.id, 'prd'),
      ownerId: userId,
      namaProduk: clampStr(p.namaProduk, LIMITS.maxProduct) || 'Produk',
      bahan: clampStr(p.bahan, LIMITS.maxBahan),
      kategori: clampStr(p.kategori, LIMITS.maxCategory) || 'Lainnya',
      satuan: p.satuan === 'm2' ? 'm2' : 'pcs',
      hargaDefault: safeNonNeg(p.hargaDefault, 10000000000),
      finishingDefault: safeNonNeg(p.finishingDefault, 10000000000),
      desainDefault: safeNonNeg(p.desainDefault, 10000000000),
      createdAt: ts,
      updatedAt: ts,
    }));
    writeStorage(
      STORAGE_KEYS.products,
      upsertById(readArray<ProductCatalogItem>(STORAGE_KEYS.products), incoming)
    );
    restoredCount += incoming.length;
  }

  const customInventory = rawInventory.filter((inv) => !inv.isDefault);
  if (customInventory.length > 0) {
    const incoming: InventoryItem[] = customInventory.map((inv) => ({
      id: sanitizeBackupId(inv.id, 'inv'),
      ownerId: userId,
      namaBahan: clampStr(inv.namaBahan, LIMITS.maxProduct) || 'Bahan',
      satuan: clampStr(inv.satuan, LIMITS.maxUnit) || 'Pcs',
      stokSaatIni: safeNonNeg(inv.stokSaatIni, 10000000),
      stokMinimum: safeNonNeg(inv.stokMinimum, 10000000),
      hargaSatuan: safeNonNeg(inv.hargaSatuan, 10000000000),
      supplier: clampStr(inv.supplier, LIMITS.maxSupplier),
      keterangan: clampStr(inv.keterangan, LIMITS.maxExpenseNotes),
      createdAt: ts,
      updatedAt: ts,
    }));
    writeStorage(
      STORAGE_KEYS.inventory,
      upsertById(readArray<InventoryItem>(STORAGE_KEYS.inventory), incoming)
    );
    restoredCount += incoming.length;
  }

  if (rawClosings.length > 0) {
    const incoming: DailyClosing[] = rawClosings.map((cls) => {
      const modalAwal = safeNonNeg(cls.modalAwal, 1000000000000);
      const kasMasukTunaiSistem = safeNonNeg(cls.kasMasukTunaiSistem, 1000000000000);
      const kasKeluarSistem = safeNonNeg(cls.kasKeluarSistem, 1000000000000);
      const saldoEkspektasi = safeSigned(
        modalAwal + kasMasukTunaiSistem - kasKeluarSistem,
        1000000000000
      );
      const uangFisik = safeNonNeg(cls.uangFisik, 1000000000000);
      const selisih = safeSigned(uangFisik - saldoEkspektasi, 1000000000000);
      return {
        id: sanitizeBackupId(cls.id, 'cls'),
        ownerId: userId,
        tanggal: ensureDate(cls.tanggal),
        modalAwal,
        kasMasukTunaiSistem,
        kasKeluarSistem,
        saldoEkspektasi,
        uangFisik,
        selisih,
        namaKasir: clampStr(cls.namaKasir, 120) || 'Kasir',
        catatan: clampStr(cls.catatan, LIMITS.maxNotes),
        createdAt: ts,
        updatedAt: ts,
      };
    });
    writeStorage(
      STORAGE_KEYS.dailyClosings,
      upsertById(readArray<DailyClosing>(STORAGE_KEYS.dailyClosings), incoming)
    );
    restoredCount += incoming.length;
  }

  if (backup.settings) {
    await saveWorkspaceSettings(userId, {
      tglAwal: ensureDate(backup.settings.tglAwal || DEFAULT_DATE_START),
      tglAkhir: ensureDate(backup.settings.tglAkhir || DEFAULT_DATE_END),
      machinesCustomized: Boolean(backup.settings.machinesCustomized || customMachines.length > 0),
      expensesCustomized: Boolean(backup.settings.expensesCustomized || customExpenses.length > 0),
      storeName: backup.settings.storeName,
      storeAddress: backup.settings.storeAddress,
      storePhone: backup.settings.storePhone,
      bankName: backup.settings.bankName,
      bankAccountNumber: backup.settings.bankAccountNumber,
      bankAccountHolder: backup.settings.bankAccountHolder,
      notaDisclaimer: backup.settings.notaDisclaimer,
      monthlyRevenueTarget: backup.settings.monthlyRevenueTarget,
    });
  } else {
    notifyLocalStore();
  }

  return { restoredCount };
}

export async function resetWorkspaceToDefaults(): Promise<void> {
  removeStorage(STORAGE_KEYS.orders);
  removeStorage(STORAGE_KEYS.cashflow);
  removeStorage(STORAGE_KEYS.hppBahan);
  removeStorage(STORAGE_KEYS.hppAtk);
  removeStorage(STORAGE_KEYS.assets);
  removeStorage(STORAGE_KEYS.fixedCosts);
  removeStorage(STORAGE_KEYS.products);
  removeStorage(STORAGE_KEYS.inventory);
  removeStorage(STORAGE_KEYS.dailyClosings);
  removeStorage(STORAGE_KEYS.settings);
  ensureInitialLocalStorageSeed();
  notifyLocalStore();
}
