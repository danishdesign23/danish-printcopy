import type { FixedExpense, InventoryItem, MachineAsset, ProductCatalogItem } from './types';

export const DEFAULT_DATE_START = '2027-01-01';
export const DEFAULT_DATE_END = '2027-01-31';

export const DEFAULT_MACHINES: Array<{ unitMesin: string; harga: number }> = [
  { unitMesin: 'ALLWIN C4', harga: 265000000 },
  { unitMesin: 'XEROX C60', harga: 71000000 },
  { unitMesin: 'XEROX 3375', harga: 20000000 },
  { unitMesin: 'XEROX 5575', harga: 45000000 },
  { unitMesin: 'FC 6275', harga: 30000000 },
  { unitMesin: 'FC 4475', harga: 6500000 },
  { unitMesin: 'CUTTING SAGA', harga: 28000000 },
  { unitMesin: 'CUTTING RYNOTEC RC 60', harga: 8000000 },
  { unitMesin: 'CUTTING RYNOTEC RC 60', harga: 8000000 },
  { unitMesin: 'EPSON SC F130 SUBLIM', harga: 6100000 },
  { unitMesin: 'EPSON L3210', harga: 2345000 },
  { unitMesin: 'EPSON L3210', harga: 2345000 },
  { unitMesin: 'EPSON L1800 A3+', harga: 9000000 },
  { unitMesin: 'LAMINATING F4', harga: 950000 },
  { unitMesin: 'LAMINASI A3+ (2PCS)', harga: 3700000 },
  { unitMesin: 'MESIN POTONG A3+', harga: 2700000 },
  { unitMesin: 'MESIN POTONG A3+', harga: 2700000 },
  { unitMesin: 'MESIN PRESS KAOS 40 x 60', harga: 3000000 },
  { unitMesin: 'MESIN PRESS MUG', harga: 3500000 },
  { unitMesin: 'MESIN PRESS PIN 44/58', harga: 2500000 },
  { unitMesin: 'MESIN PLONG ID CARD', harga: 1800000 },
  { unitMesin: 'MESIN FINISHING BANNER', harga: 4000000 },
  { unitMesin: 'MESIN MATA AYAM BANNER', harga: 3750000 },
  { unitMesin: 'MESIN MATA AYAM BANNER', harga: 3750000 },
  { unitMesin: 'FINISHING LAIN-LAIN', harga: 5000000 },
];

export const DEFAULT_FIXED_EXPENSES: Array<{
  nama: string;
  jumlah: number;
  keterangan: string;
}> = [
  { nama: 'Gaji Karyawan', jumlah: 19500000, keterangan: '' },
  { nama: 'Sewa Tempat (Bulanan)', jumlah: 4200000, keterangan: '50000000 / 12' },
  { nama: 'Listrik', jumlah: 3000000, keterangan: '' },
  { nama: 'Internet (Indihome)', jumlah: 310800, keterangan: '' },
  { nama: 'Iuran Sampah', jumlah: 30000, keterangan: '' },
  { nama: 'Tagihan Air', jumlah: 150000, keterangan: '' },
  { nama: 'Google Drive (Bulanan)', jumlah: 53280, keterangan: '' },
  { nama: 'Biaya Pemasaran/Video Tiktok', jumlah: 1500000, keterangan: '' },
  { nama: 'DEBIT BRI', jumlah: 9126600, keterangan: '' },
];

export const DEFAULT_PRODUCTS: Array<{
  namaProduk: string;
  bahan: string;
  kategori: string;
  satuan: 'm2' | 'pcs';
  hargaDefault: number;
  finishingDefault: number;
  desainDefault: number;
}> = [
  {
    namaProduk: 'Banner / Spanduk Outdoor',
    bahan: 'Flexy China 280gr',
    kategori: 'Outdoor / Banner',
    satuan: 'm2',
    hargaDefault: 20000,
    finishingDefault: 0,
    desainDefault: 0,
  },
  {
    namaProduk: 'Banner / Spanduk Tebal',
    bahan: 'Flexy Korea 440gr',
    kategori: 'Outdoor / Banner',
    satuan: 'm2',
    hargaDefault: 45000,
    finishingDefault: 0,
    desainDefault: 0,
  },
  {
    namaProduk: 'X-Banner 60x160cm',
    bahan: 'Flexy 280gr + Rangka',
    kategori: 'Outdoor / Banner',
    satuan: 'pcs',
    hargaDefault: 65000,
    finishingDefault: 0,
    desainDefault: 0,
  },
  {
    namaProduk: 'Roll Up Banner 60x160cm',
    bahan: 'Albatros + Stand',
    kategori: 'Indoor / Sticker',
    satuan: 'pcs',
    hargaDefault: 215000,
    finishingDefault: 0,
    desainDefault: 0,
  },
  {
    namaProduk: 'Stiker Vinyl A3+',
    bahan: 'Vinyl Glossy/Doff',
    kategori: 'Indoor / Sticker',
    satuan: 'pcs',
    hargaDefault: 12000,
    finishingDefault: 0,
    desainDefault: 0,
  },
  {
    namaProduk: 'Stiker Chromo A3+ Kiss Cut',
    bahan: 'Chromo A3+',
    kategori: 'A3+ / Print Digital',
    satuan: 'pcs',
    hargaDefault: 10000,
    finishingDefault: 0,
    desainDefault: 0,
  },
  {
    namaProduk: 'Print A3+ Art Carton 260gr',
    bahan: 'Art Carton 260gr',
    kategori: 'A3+ / Print Digital',
    satuan: 'pcs',
    hargaDefault: 6000,
    finishingDefault: 0,
    desainDefault: 0,
  },
  {
    namaProduk: 'Kartu Nama (1 Box)',
    bahan: 'Art Carton 260gr (100 lbr)',
    kategori: 'A3+ / Print Digital',
    satuan: 'pcs',
    hargaDefault: 35000,
    finishingDefault: 0,
    desainDefault: 0,
  },
  {
    namaProduk: 'Mug Custom Sublim',
    bahan: 'Mug Keramik Coating',
    kategori: 'Merchandise / Sublim',
    satuan: 'pcs',
    hargaDefault: 25000,
    finishingDefault: 0,
    desainDefault: 0,
  },
  {
    namaProduk: 'Jilid Softcover / Spiral',
    bahan: 'Kertas HVS / Buffalo',
    kategori: 'Fotocopy / Jilid',
    satuan: 'pcs',
    hargaDefault: 15000,
    finishingDefault: 0,
    desainDefault: 0,
  },
];

export const DEFAULT_INVENTORY: Array<{
  namaBahan: string;
  satuan: string;
  stokSaatIni: number;
  stokMinimum: number;
  hargaSatuan: number;
  supplier: string;
  keterangan: string;
}> = [
  {
    namaBahan: 'Flexy China 280gr (3,2m)',
    satuan: 'Roll',
    stokSaatIni: 4,
    stokMinimum: 2,
    hargaSatuan: 1150000,
    supplier: '',
    keterangan: 'Bahan spanduk outdoor utama',
  },
  {
    namaBahan: 'Flexy Korea 440gr (3,2m)',
    satuan: 'Roll',
    stokSaatIni: 1,
    stokMinimum: 2,
    hargaSatuan: 2100000,
    supplier: '',
    keterangan: 'Stok cadangan banner tebal',
  },
  {
    namaBahan: 'Tinta Allwin Solvent CMYK',
    satuan: 'Liter',
    stokSaatIni: 8,
    stokMinimum: 4,
    hargaSatuan: 185000,
    supplier: '',
    keterangan: 'Tinta mesin outdoor Allwin C4',
  },
  {
    namaBahan: 'Kertas HVS A4 80gr',
    satuan: 'Rim',
    stokSaatIni: 12,
    stokMinimum: 5,
    hargaSatuan: 52000,
    supplier: '',
    keterangan: 'Fotocopy & print dokumen',
  },
  {
    namaBahan: 'Art Carton 260gr A3+',
    satuan: 'Box',
    stokSaatIni: 2,
    stokMinimum: 2,
    hargaSatuan: 210000,
    supplier: '',
    keterangan: 'Cetak kartu nama & brosur',
  },
  {
    namaBahan: 'Stiker Vinyl Putih A3+',
    satuan: 'Box',
    stokSaatIni: 3,
    stokMinimum: 2,
    hargaSatuan: 275000,
    supplier: '',
    keterangan: 'Label produk tahan air',
  },
];

export function buildDefaultMachines(ownerId: string): MachineAsset[] {
  return DEFAULT_MACHINES.map((m, idx) => ({
    id: `default-machine-${idx + 1}`,
    ownerId,
    unitMesin: m.unitMesin,
    harga: m.harga,
    sortOrder: idx + 1,
    isDefault: true,
  }));
}

export function buildDefaultFixedExpenses(ownerId: string): FixedExpense[] {
  return DEFAULT_FIXED_EXPENSES.map((e, idx) => ({
    id: `default-expense-${idx + 1}`,
    ownerId,
    nama: e.nama,
    jumlah: e.jumlah,
    keterangan: e.keterangan,
    sortOrder: idx + 1,
    isDefault: true,
  }));
}

export function buildDefaultProducts(ownerId: string): ProductCatalogItem[] {
  return DEFAULT_PRODUCTS.map((p, idx) => ({
    id: `default-product-${idx + 1}`,
    ownerId,
    ...p,
    isDefault: true,
  }));
}

export function buildDefaultInventory(ownerId: string): InventoryItem[] {
  return DEFAULT_INVENTORY.map((item, idx) => ({
    id: `default-inv-${idx + 1}`,
    ownerId,
    ...item,
    isDefault: true,
  }));
}

export const APPS_SCRIPT_SNIPPET = `function onOpen(){SpreadsheetApp.getUi().createMenu('Danish Printcopy').addItem('Bangun / Reset Template Sheet','setupDanishPrintcopy').addItem('Form Input Order Baru','openOrderForm').addItem('Form Input Kas Harian','openCashForm').addToUi();}function getOrCreate(ss,name){var sh=ss.getSheetByName(name);if(!sh)sh=ss.insertSheet(name);sh.clear();sh.clearFormats();return sh;}function styleHead(sh,rng,bg){sh.getRange(rng).setBackground(bg||'#1e3a8a').setFontColor('#ffffff').setFontWeight('bold').setHorizontalAlignment('center');sh.setFrozenRows(1);}function setupDanishPrintcopy(){var ss=SpreadsheetApp.getActiveSpreadsheet();var q=String.fromCharCode(34);var dash=getOrCreate(ss,'Dashboard');var ord=getOrCreate(ss,'Order_Digital');var kas=getOrCreate(ss,'Kas_Harian');var bhn=getOrCreate(ss,'HPP_Bahan');var atk=getOrCreate(ss,'HPP_ATK');var ast=getOrCreate(ss,'Aset_Mesin');var pl=getOrCreate(ss,'Laba_Rugi');ord.getRange('A1:R1').setValues([['NO. NOTA','TANGGAL','NAMA CUSTOMER','NO. TELEPON','PLATFORM','NAMA PRODUK','BAHAN','P (m)','L (m)','JUMLAH','TOTAL (m²)','HARGA','TOTAL','FINISHING','DESAIN','SUB TOTAL','KETERANGAN','STATUS']]);styleHead(ord,'A1:R1','#1e3a8a');}`;
