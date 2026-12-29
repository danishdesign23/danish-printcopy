export type ModuleKey =
  | 'dashboard'
  | 'penjualan'
  | 'kas_harian'
  | 'pembelian_atk'
  | 'pembelian_bahan'
  | 'aset_mesin'
  | 'laba_rugi'
  | 'katalog'
  | 'pelanggan'
  | 'stok'
  | 'gas_code'
  | 'pengaturan';

export type OrderPlatform = 'Offline Toko' | 'Whatsapp' | 'Inaproc' | 'Toko Ladang';
export type PaymentMethod = 'Lunas Cash' | 'Lunas Transfer' | 'Belum Lunas' | 'DP 75%';
export type OrderStatus = 'Masih Ditoko' | 'Sudah Diambil' | 'Sudah Dikirim';
export type ProductionStatus =
  | 'Antri'
  | 'Desain'
  | 'Cetak'
  | 'Finishing'
  | 'Siap Ambil'
  | 'Selesai';

export interface StoreIdentity {
  nama: string;
  namaPendek: string;
  subjudul: string;
  alamat: string;
  telepon: string;
  instagram: string;
  tiktok: string;
  rekeningNama: string;
  rekeningBank: string;
  rekeningNomor: string;
  qrisNmid?: string;
}

export interface PenjualanItem {
  id: string;
  sheetRow?: number; // Exact row reference in Google Spreadsheet (row >= 4)
  noNota: string;
  tanggal: string; // YYYY-MM-DD
  namaCustomer: string;
  noTelepon: string;
  platform: OrderPlatform;
  namaProduk: string;
  bahan: string;
  panjang: number; // P (m)
  lebar: number; // L (m)
  jumlah: number; // Qty
  totalM2: number; // P * L * Qty (0 if non-area)
  hargaSatuan: number;
  total: number; // (totalM2 > 0 ? totalM2 : jumlah) * hargaSatuan
  finishing: string;
  biayaFinishing: number;
  desain: number;
  subTotal: number; // total + biayaFinishing + desain
  metodeBayar: PaymentMethod;
  dpChannel?: 'Cash' | 'Transfer';
  status: OrderStatus;
  statusProduksi?: ProductionStatus;
  catatan: string;
}

export interface KasHarianItem {
  id: string;
  sheetRow?: number;
  tanggal: string; // YYYY-MM-DD
  cashDigital: number;
  debitDigital: number;
  cashFc: number;
  debitFc: number;
  out: number;
  keterangan: string;
  linkedNota?: string;
  linkedType?: 'penjualan' | 'pelunasan';
}

export interface PembelianItem {
  id: string;
  sheetRow?: number;
  tanggal: string; // YYYY-MM-DD
  namaBarang: string;
  supplier: string;
  jumlah: number;
  satuan: string;
  harga: number;
  total: number;
  keterangan: string;
}

export interface AsetMesinItem {
  id: string;
  namaMesin: string;
  jumlah: number;
  harga: number; // total value for this row (matches CSV AQ:AR)
  tanggalBeli: string;
  status: 'Aktif' | 'Perawatan' | 'Cadangan';
  umurEkonomisBulan: number;
}

export interface BebanTetapItem {
  id: string;
  komponen: string;
  jumlah: number;
  keterangan: string;
  isAutoLinked?: 'perawatan' | 'penyusutan';
}

export interface KatalogProdukItem {
  id: string;
  kode: string;
  namaProduk: string;
  kategori: 'Banner & Outdoor' | 'Digital A3+' | 'Fotocopy & Dokumen' | 'Merchandise' | 'Cutting & Sticker' | 'Finishing';
  bahanDefault: string;
  satuanHitung: 'm²' | 'Lembar' | 'Pcs' | 'Paket' | 'Rim';
  hargaSatuan: number;
  estimasiWaktu: string;
}

export interface PelangganItem {
  id: string;
  nama: string;
  telepon: string;
  instansi: string;
  alamat: string;
  platformFavorit: OrderPlatform;
  catatan: string;
}

export interface StokBahanItem {
  id: string;
  kode: string;
  namaBahan: string;
  kategori: 'Bahan Digital Printing' | 'Tinta & Toner' | 'Kertas' | 'ATK';
  stokSaatIni: number;
  stokMinimum: number;
  satuan: string;
  hargaBeliTerakhir: number;
  supplierUtama: string;
  terakhirUpdate: string;
}

export interface MonthlySheetData {
  key: string; // e.g. "2026-12"
  label: string; // e.g. "DESEMBER 2026"
  penjualan: PenjualanItem[];
  kasHarian: KasHarianItem[];
  pembelianBahan: PembelianItem[];
  pembelianAtk: PembelianItem[];
  bebanTetap: BebanTetapItem[];
}

export interface AppDatabase {
  spreadsheetUrl: string;
  spreadsheetId: string;
  gasWebAppUrl?: string;
  gasAutoSync?: boolean;
  gasSyncKey?: string;
  gasLastSyncedAt?: string;
  activeMonthKey: string;
  months: Record<string, MonthlySheetData>;
  asetMesin: AsetMesinItem[];
  katalog: KatalogProdukItem[];
  pelanggan: PelangganItem[];
  stok: StokBahanItem[];
  storeConfig?: StoreIdentity;
}
