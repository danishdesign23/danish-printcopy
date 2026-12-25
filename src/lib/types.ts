export type Timestamp = string;

export interface LocalAdminAccount {
  id: string;
  displayName: string;
  email: string;
  passwordHash: string;
  salt: string;
  createdAt: string;
}

export interface LocalSessionUser {
  uid: string;
  displayName: string;
  email: string;
  provider: 'local_admin';
}

export type TabId =
  | 'dashboard'
  | 'orders'
  | 'cash'
  | 'hpp_bahan'
  | 'hpp_atk'
  | 'assets'
  | 'profit_loss'
  | 'catalog'
  | 'inventory'
  | 'customers'
  | 'settings';

export const PLATFORMS = [
  'Offline',
  'WhatsApp',
  'Instagram',
  'Tokopedia',
  'Shopee',
  'Lainnya',
] as const;

export type Platform = (typeof PLATFORMS)[number];

export const ORDER_STATUSES = [
  'Lunas Cash',
  'Lunas Transfer',
  'Belum Lunas',
  'DP 75%',
] as const;

export const LEGACY_ORDER_STATUSES = ['Lunas', 'DP', 'Pending', 'Proses', 'Selesai'] as const;

export type OrderStatus =
  | (typeof ORDER_STATUSES)[number]
  | (typeof LEGACY_ORDER_STATUSES)[number];

export function isPaidOrderStatus(status: string): boolean {
  return (
    status === 'Lunas Cash' ||
    status === 'Lunas Transfer' ||
    status === 'Lunas' ||
    status === 'Selesai'
  );
}

export const PICKUP_STATUSES = [
  'Masih Ditoko',
  'Sudah Diambil',
  'Sudah Dikirim',
] as const;

export type PickupStatus = (typeof PICKUP_STATUSES)[number];

export const PRODUCTION_STATUSES = [
  'Antre',
  'Desain',
  'Cetak',
  'Finishing',
  'Siap Ambil',
  'Selesai',
] as const;

export type ProductionStatus = (typeof PRODUCTION_STATUSES)[number];

export const PAYMENT_METHODS = [
  { value: 'cash_dig', label: 'Cash Digital' },
  { value: 'debit_dig', label: 'Debit Digital' },
  { value: 'cash_fc', label: 'Cash FC' },
  { value: 'debit_fc', label: 'Debit FC' },
  { value: 'none', label: 'Jangan catat dulu' },
] as const;

export type PaymentMethod = (typeof PAYMENT_METHODS)[number]['value'];

export interface OrderLineItem {
  namaProduk: string;
  bahan: string;
  panjang: number;
  lebar: number;
  jumlah: number;
  totalM2: number;
  harga: number;
  total: number;
  finishing: number;
  desain: number;
  subTotal: number;
}

export interface OrderLineItemInput {
  namaProduk: string;
  bahan: string;
  panjang: number;
  lebar: number;
  jumlah: number;
  harga: number;
  finishing: number;
  desain: number;
}

export interface OrderRecord {
  id: string;
  ownerId: string;
  noNota: string;
  tanggal: string;
  namaCustomer: string;
  noTelepon: string;
  platform: Platform;
  namaProduk: string;
  bahan: string;
  panjang: number;
  lebar: number;
  jumlah: number;
  totalM2: number;
  harga: number;
  total: number;
  finishing: number;
  desain: number;
  subTotal: number;
  keterangan: string;
  status: OrderStatus;
  statusBarang?: PickupStatus;
  statusProduksi?: ProductionStatus;
  deadline?: string;
  paymentMethod: PaymentMethod;
  cashEntryId: string;
  items?: OrderLineItem[];
  jumlahBayar?: number;
  sisaTagihan?: number;
  pelunasanCashEntryId?: string;
  pelunasanTanggal?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface OrderInput {
  noNota: string;
  tanggal: string;
  namaCustomer: string;
  noTelepon: string;
  platform: Platform;
  namaProduk: string;
  bahan: string;
  panjang: number;
  lebar: number;
  jumlah: number;
  harga: number;
  finishing: number;
  desain: number;
  keterangan: string;
  status: OrderStatus;
  statusBarang?: PickupStatus;
  statusProduksi?: ProductionStatus;
  deadline?: string;
  paymentMethod: PaymentMethod;
  jumlahBayar?: number;
  items: OrderLineItemInput[];
}

export interface CashEntry {
  id: string;
  ownerId: string;
  tanggal: string;
  cashDigital: number;
  debitDigital: number;
  cashFc: number;
  debitFc: number;
  out: number;
  keterangan: string;
  orderRefId: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface CashInput {
  tanggal: string;
  cashDigital: number;
  debitDigital: number;
  cashFc: number;
  debitFc: number;
  out: number;
  keterangan: string;
}

export interface HppItem {
  id: string;
  ownerId: string;
  tanggal: string;
  namaBarang: string;
  jumlah: number;
  harga: number;
  total: number;
  keterangan: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface HppInput {
  tanggal: string;
  namaBarang: string;
  jumlah: number;
  harga: number;
  keterangan: string;
}

export interface MachineAsset {
  id: string;
  ownerId: string;
  unitMesin: string;
  harga: number;
  sortOrder: number;
  isDefault?: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface MachineInput {
  unitMesin: string;
  harga: number;
  sortOrder: number;
}

export interface FixedExpense {
  id: string;
  ownerId: string;
  nama: string;
  jumlah: number;
  keterangan: string;
  sortOrder: number;
  isDefault?: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface FixedExpenseInput {
  nama: string;
  jumlah: number;
  keterangan: string;
  sortOrder: number;
}

export interface DailyClosing {
  id: string;
  ownerId: string;
  tanggal: string;
  modalAwal: number;
  kasMasukTunaiSistem: number;
  kasKeluarSistem: number;
  saldoEkspektasi: number;
  uangFisik: number;
  selisih: number;
  namaKasir: string;
  catatan: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface DailyClosingInput {
  tanggal: string;
  modalAwal: number;
  kasMasukTunaiSistem: number;
  kasKeluarSistem: number;
  uangFisik: number;
  namaKasir: string;
  catatan: string;
}

export interface WorkspaceSettings {
  ownerId: string;
  tglAwal: string;
  tglAkhir: string;
  machinesCustomized: boolean;
  expensesCustomized: boolean;
  storeName?: string;
  storeAddress?: string;
  storePhone?: string;
  bankName?: string;
  bankAccountNumber?: string;
  bankAccountHolder?: string;
  notaDisclaimer?: string;
  monthlyRevenueTarget?: number;
  updatedAt?: Timestamp;
}

export const PRODUCT_CATEGORIES = [
  'Outdoor / Banner',
  'Indoor / Sticker',
  'A3+ / Print Digital',
  'Merchandise / Sublim',
  'Fotocopy / Jilid',
  'Lainnya',
] as const;

export const INVENTORY_UNITS = ['Roll', 'Liter', 'Rim', 'Pcs', 'Box', 'Lembar'] as const;

export interface ProductCatalogItem {
  id: string;
  ownerId: string;
  namaProduk: string;
  bahan: string;
  kategori: string;
  satuan: 'm2' | 'pcs';
  hargaDefault: number;
  finishingDefault: number;
  desainDefault: number;
  isDefault?: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface ProductCatalogInput {
  namaProduk: string;
  bahan: string;
  kategori: string;
  satuan: 'm2' | 'pcs';
  hargaDefault: number;
  finishingDefault: number;
  desainDefault: number;
}

export interface InventoryItem {
  id: string;
  ownerId: string;
  namaBahan: string;
  satuan: string;
  stokSaatIni: number;
  stokMinimum: number;
  hargaSatuan: number;
  supplier: string;
  keterangan: string;
  isDefault?: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface InventoryInput {
  namaBahan: string;
  satuan: string;
  stokSaatIni: number;
  stokMinimum: number;
  hargaSatuan: number;
  supplier: string;
  keterangan: string;
}

export interface OrderStockDeduction {
  inventoryId: string;
  quantity: number;
}

export interface CustomerSummary {
  key: string;
  namaCustomer: string;
  noTelepon: string;
  platform: Platform;
  totalOrders: number;
  totalBelanja: number;
  totalDibayar: number;
  totalPiutang: number;
  lastOrderDate: string;
  orders: OrderRecord[];
}

export interface SchemaLimits {
  readonly maxId: number;
  readonly maxNota: number;
  readonly maxCustomer: number;
  readonly maxPhone: number;
  readonly maxProduct: number;
  readonly maxBahan: number;
  readonly maxNotes: number;
  readonly maxExpenseNotes: number;
  readonly maxMachineName: number;
  readonly maxExpenseName: number;
  readonly maxCategory: number;
  readonly maxUnit: number;
  readonly maxSupplier: number;
}

export const LIMITS: SchemaLimits = {
  maxId: 128,
  maxNota: 40,
  maxCustomer: 120,
  maxPhone: 40,
  maxProduct: 160,
  maxBahan: 100,
  maxNotes: 400,
  maxExpenseNotes: 240,
  maxMachineName: 160,
  maxExpenseName: 160,
  maxCategory: 60,
  maxUnit: 24,
  maxSupplier: 120,
};

export const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
