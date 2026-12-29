import {
  AppDatabase,
  AsetMesinItem,
  BebanTetapItem,
  KatalogProdukItem,
  MonthlySheetData,
  PelangganItem,
  PenjualanItem,
  StokBahanItem,
  StoreIdentity,
} from '../types/bookkeeping';

export const STORE_IDENTITY: StoreIdentity = {
  nama: 'Danish Printcopy — Pembukuan Digital Printing & Fotocopy',
  namaPendek: 'Danish Printcopy',
  subjudul: 'Sistem Pembukuan Terintegrasi',
  alamat: 'Jl. Panembahan Senopati Purwodadi Purworejo',
  telepon: '085743746566 / 085333887197',
  instagram: '@danishprintcopy',
  tiktok: '@danishprintcopy',
  rekeningNama: 'Rinto Kusumo',
  rekeningBank: 'BRI',
  rekeningNomor: '685001015890536',
  qrisNmid: 'ID1025456533021',
};

export function getOrderPaidAndPiutang(item: { subTotal: number; metodeBayar: PenjualanItem['metodeBayar'] }) {
  const total = Number(item.subTotal) || 0;
  if (item.metodeBayar === 'Lunas Cash' || item.metodeBayar === 'Lunas Transfer') {
    return { paid: total, piutang: 0 };
  }
  if (item.metodeBayar === 'DP 75%') {
    const paid = Math.round(total * 0.75);
    return { paid, piutang: Math.max(0, total - paid) };
  }
  return { paid: 0, piutang: total };
}

export const INDONESIAN_MONTHS = [
  'JANUARI',
  'FEBRUARI',
  'MARET',
  'APRIL',
  'MEI',
  'JUNI',
  'JULI',
  'AGUSTUS',
  'SEPTEMBER',
  'OKTOBER',
  'NOVEMBER',
  'DESEMBER',
];

export const PERAWATAN_RATE = 0.005; // 0.5% -> Rp2.693.200 from Rp538.640.000
export const PENYUSUTAN_RATE = 0.015; // 1.5% -> Rp8.079.600 from Rp538.640.000

// Exact 25 machine rows from Database_Aplikasi_fa73a7ea (AQ4:AR28) = Rp538.640.000
export const INITIAL_ASET_MESIN: AsetMesinItem[] = [
  { id: 'm-01', namaMesin: 'ALLWIN C4', jumlah: 1, harga: 265000000, tanggalBeli: '2022-03-10', status: 'Aktif', umurEkonomisBulan: 60 },
  { id: 'm-02', namaMesin: 'XEROX C60', jumlah: 1, harga: 71000000, tanggalBeli: '2022-05-14', status: 'Aktif', umurEkonomisBulan: 60 },
  { id: 'm-03', namaMesin: 'XEROX 3375', jumlah: 1, harga: 20000000, tanggalBeli: '2021-11-02', status: 'Aktif', umurEkonomisBulan: 60 },
  { id: 'm-04', namaMesin: 'XEROX 5575', jumlah: 1, harga: 45000000, tanggalBeli: '2023-01-20', status: 'Aktif', umurEkonomisBulan: 60 },
  { id: 'm-05', namaMesin: 'FC 6275', jumlah: 1, harga: 30000000, tanggalBeli: '2021-08-18', status: 'Aktif', umurEkonomisBulan: 60 },
  { id: 'm-06', namaMesin: 'FC 4475', jumlah: 1, harga: 6500000, tanggalBeli: '2020-07-05', status: 'Aktif', umurEkonomisBulan: 60 },
  { id: 'm-07', namaMesin: 'CUTTING SAGA', jumlah: 1, harga: 28000000, tanggalBeli: '2023-04-12', status: 'Aktif', umurEkonomisBulan: 60 },
  { id: 'm-08', namaMesin: 'CUTTING RYNOTEC RC 60', jumlah: 1, harga: 8000000, tanggalBeli: '2022-09-01', status: 'Aktif', umurEkonomisBulan: 60 },
  { id: 'm-09', namaMesin: 'CUTTING RYNOTEC RC 60', jumlah: 1, harga: 8000000, tanggalBeli: '2023-06-15', status: 'Aktif', umurEkonomisBulan: 60 },
  { id: 'm-10', namaMesin: 'EPSON SC F130 SUBLIM', jumlah: 1, harga: 6100000, tanggalBeli: '2023-10-08', status: 'Aktif', umurEkonomisBulan: 48 },
  { id: 'm-11', namaMesin: 'EPSON L3210', jumlah: 1, harga: 2345000, tanggalBeli: '2024-01-12', status: 'Aktif', umurEkonomisBulan: 36 },
  { id: 'm-12', namaMesin: 'EPSON L3210', jumlah: 1, harga: 2345000, tanggalBeli: '2024-02-20', status: 'Aktif', umurEkonomisBulan: 36 },
  { id: 'm-13', namaMesin: 'EPSON L1800 A3+', jumlah: 1, harga: 9000000, tanggalBeli: '2022-11-15', status: 'Aktif', umurEkonomisBulan: 48 },
  { id: 'm-14', namaMesin: 'LAMINATING F4', jumlah: 1, harga: 950000, tanggalBeli: '2022-02-10', status: 'Aktif', umurEkonomisBulan: 36 },
  { id: 'm-15', namaMesin: 'LAMINASI A3+ (2PCS)', jumlah: 1, harga: 3700000, tanggalBeli: '2023-03-04', status: 'Aktif', umurEkonomisBulan: 48 },
  { id: 'm-16', namaMesin: 'MESIN POTONG A3+', jumlah: 1, harga: 2700000, tanggalBeli: '2022-06-22', status: 'Aktif', umurEkonomisBulan: 60 },
  { id: 'm-17', namaMesin: 'MESIN POTONG A3+', jumlah: 1, harga: 2700000, tanggalBeli: '2023-08-19', status: 'Aktif', umurEkonomisBulan: 60 },
  { id: 'm-18', namaMesin: 'MESIN PRESS KAOS 40 x 60', jumlah: 1, harga: 3000000, tanggalBeli: '2022-04-03', status: 'Aktif', umurEkonomisBulan: 48 },
  { id: 'm-19', namaMesin: 'MESIN PRESS MUG', jumlah: 1, harga: 3500000, tanggalBeli: '2022-04-03', status: 'Aktif', umurEkonomisBulan: 48 },
  { id: 'm-20', namaMesin: 'MESIN PRESS PIN 44/58', jumlah: 1, harga: 2500000, tanggalBeli: '2023-01-11', status: 'Aktif', umurEkonomisBulan: 48 },
  { id: 'm-21', namaMesin: 'MESIN PLONG ID CARD', jumlah: 1, harga: 1800000, tanggalBeli: '2022-12-09', status: 'Aktif', umurEkonomisBulan: 60 },
  { id: 'm-22', namaMesin: 'MESIN FINISHING BANNER', jumlah: 1, harga: 4000000, tanggalBeli: '2023-02-27', status: 'Aktif', umurEkonomisBulan: 60 },
  { id: 'm-23', namaMesin: 'MESIN MATA AYAM BANNER', jumlah: 1, harga: 3750000, tanggalBeli: '2022-10-14', status: 'Aktif', umurEkonomisBulan: 60 },
  { id: 'm-24', namaMesin: 'MESIN MATA AYAM BANNER', jumlah: 1, harga: 3750000, tanggalBeli: '2024-01-05', status: 'Aktif', umurEkonomisBulan: 60 },
  { id: 'm-25', namaMesin: 'FINISHING LAIN-LAIN', jumlah: 1, harga: 5000000, tanggalBeli: '2023-05-01', status: 'Aktif', umurEkonomisBulan: 60 },
];

// Exact fixed operating expenses from Database_Aplikasi_fa73a7ea (AT19:AV29) = Rp48.643.480
export const createDefaultBebanTetap = (): BebanTetapItem[] => [
  { id: 'b-01', komponen: 'Gaji Karyawan', jumlah: 19500000, keterangan: 'Gaji bulanan tim' },
  { id: 'b-02', komponen: 'Sewa Tempat (Bulanan)', jumlah: 4200000, keterangan: '50000000 / 12' },
  { id: 'b-03', komponen: 'Perawatan Mesin', jumlah: 2693200, keterangan: 'Otomatis 0,5% total aset mesin', isAutoLinked: 'perawatan' },
  { id: 'b-04', komponen: 'Penyusutan Mesin', jumlah: 8079600, keterangan: 'Otomatis 1,5% total aset mesin', isAutoLinked: 'penyusutan' },
  { id: 'b-05', komponen: 'Listrik', jumlah: 3000000, keterangan: 'Tagihan PLN toko' },
  { id: 'b-06', komponen: 'Internet (Indihome)', jumlah: 310800, keterangan: 'Langganan bulanan' },
  { id: 'b-07', komponen: 'Iuran Sampah', jumlah: 30000, keterangan: 'Retribusi lingkungan' },
  { id: 'b-08', komponen: 'Tagihan Air', jumlah: 150000, keterangan: 'PDAM bulanan' },
  { id: 'b-09', komponen: 'Google Drive (Bulanan)', jumlah: 53280, keterangan: 'Penyimpanan cloud file desain' },
  { id: 'b-10', komponen: 'Biaya Pemasaran/Video Tiktok', jumlah: 1500000, keterangan: 'Konten & promosi digital' },
  { id: 'b-11', komponen: 'DEBIT BRI', jumlah: 9126600, keterangan: 'Angsuran mesin / bank' },
];

export const INITIAL_KATALOG: KatalogProdukItem[] = [
  { id: 'k-01', kode: 'BNR-280', namaProduk: 'Spanduk / Banner Flexi 280gr', kategori: 'Banner & Outdoor', bahanDefault: 'Flexi China 280gr', satuanHitung: 'm²', hargaSatuan: 20000, estimasiWaktu: '2 Jam' },
  { id: 'k-02', kode: 'BNR-340', namaProduk: 'Spanduk / Banner Flexi 340gr', kategori: 'Banner & Outdoor', bahanDefault: 'Flexi China 340gr', satuanHitung: 'm²', hargaSatuan: 28000, estimasiWaktu: '2 Jam' },
  { id: 'k-03', kode: 'BNR-KOR', namaProduk: 'Banner Flexi Korea 440gr', kategori: 'Banner & Outdoor', bahanDefault: 'Flexi Korea 440gr', satuanHitung: 'm²', hargaSatuan: 45000, estimasiWaktu: '3 Jam' },
  { id: 'k-04', kode: 'STK-VNL', namaProduk: 'Stiker Vinyl Meteran', kategori: 'Cutting & Sticker', bahanDefault: 'Vinyl Ritrama', satuanHitung: 'm²', hargaSatuan: 65000, estimasiWaktu: '1 Hari' },
  { id: 'k-05', kode: 'A3-AP260', namaProduk: 'Print A3+ Art Paper / Carton 260gr', kategori: 'Digital A3+', bahanDefault: 'Art Carton 260gr', satuanHitung: 'Lembar', hargaSatuan: 5000, estimasiWaktu: '30 Menit' },
  { id: 'k-06', kode: 'A3-STK', namaProduk: 'Stiker Chromo A3+ Kiss Cut', kategori: 'Cutting & Sticker', bahanDefault: 'Chromo A3+', satuanHitung: 'Lembar', hargaSatuan: 12000, estimasiWaktu: '1 Jam' },
  { id: 'k-07', kode: 'IDC-PVC', namaProduk: 'Cetak ID Card PVC 2 Sisi', kategori: 'Merchandise', bahanDefault: 'PVC Card 0.76mm', satuanHitung: 'Pcs', hargaSatuan: 10000, estimasiWaktu: '1 Hari' },
  { id: 'k-08', kode: 'MUG-PRT', namaProduk: 'Cetak Mug Custom Sublim', kategori: 'Merchandise', bahanDefault: 'Mug Coating Putih', satuanHitung: 'Pcs', hargaSatuan: 22000, estimasiWaktu: '1 Hari' },
  { id: 'k-09', kode: 'XBN-60', namaProduk: 'X-Banner 60x160 cm Lengkap', kategori: 'Banner & Outdoor', bahanDefault: 'Albatros / Flexi 340gr', satuanHitung: 'Paket', hargaSatuan: 85000, estimasiWaktu: '3 Jam' },
  { id: 'k-10', kode: 'FC-HVS', namaProduk: 'Fotocopy HVS A4 / F4', kategori: 'Fotocopy & Dokumen', bahanDefault: 'HVS 70gr', satuanHitung: 'Lembar', hargaSatuan: 300, estimasiWaktu: 'Langsung' },
];

export const INITIAL_STOK: StokBahanItem[] = [
  { id: 's-01', kode: 'BHN-FLX280', namaBahan: 'Flexi China 280gr (Roll 3.2m x 70m)', kategori: 'Bahan Digital Printing', stokSaatIni: 2, stokMinimum: 3, satuan: 'Roll', hargaBeliTerakhir: 1250000, supplierUtama: 'Sumber Graphic Semarang', terakhirUpdate: '2026-12-20' },
  { id: 's-02', kode: 'BHN-FLX340', namaBahan: 'Flexi China 340gr (Roll 3.2m x 50m)', kategori: 'Bahan Digital Printing', stokSaatIni: 4, stokMinimum: 2, satuan: 'Roll', hargaBeliTerakhir: 1450000, supplierUtama: 'Sumber Graphic Semarang', terakhirUpdate: '2026-12-18' },
  { id: 's-03', kode: 'TNT-ALLW', namaBahan: 'Tinta Solvent Allwin C4 (CMYK Set)', kategori: 'Tinta & Toner', stokSaatIni: 1, stokMinimum: 2, satuan: 'Set', hargaBeliTerakhir: 980000, supplierUtama: 'Central Ink Yogyakarta', terakhirUpdate: '2026-12-22' },
  { id: 's-04', kode: 'KRT-AC260', namaBahan: 'Art Carton 260gr A3+', kategori: 'Kertas', stokSaatIni: 3, stokMinimum: 5, satuan: 'Rim', hargaBeliTerakhir: 295000, supplierUtama: 'Toko Kertas Mandiri', terakhirUpdate: '2026-12-21' },
  { id: 's-05', kode: 'KRT-HVS70', namaBahan: 'Kertas HVS A4 70gr', kategori: 'Kertas', stokSaatIni: 18, stokMinimum: 10, satuan: 'Rim', hargaBeliTerakhir: 47000, supplierUtama: 'Grosir ATK Purworejo', terakhirUpdate: '2026-12-26' },
  { id: 's-06', kode: 'KRT-HVF4', namaBahan: 'Kertas HVS F4 70gr', kategori: 'Kertas', stokSaatIni: 14, stokMinimum: 8, satuan: 'Rim', hargaBeliTerakhir: 52000, supplierUtama: 'Grosir ATK Purworejo', terakhirUpdate: '2026-12-26' },
  { id: 's-07', kode: 'ATK-MATA', namaBahan: 'Mata Ayam Banner (Pack 500pcs)', kategori: 'ATK', stokSaatIni: 2, stokMinimum: 4, satuan: 'Pack', hargaBeliTerakhir: 65000, supplierUtama: 'Sumber Graphic Semarang', terakhirUpdate: '2026-12-15' },
  { id: 's-08', kode: 'STK-CHR', namaBahan: 'Stiker Chromo A3+ (Pack 100 lbr)', kategori: 'Bahan Digital Printing', stokSaatIni: 6, stokMinimum: 3, satuan: 'Pack', hargaBeliTerakhir: 135000, supplierUtama: 'Central Ink Yogyakarta', terakhirUpdate: '2026-12-24' },
];

export const INITIAL_PELANGGAN: PelangganItem[] = [
  { id: 'p-01', nama: 'SDN Purwodadi 1', telepon: '081234567801', instansi: 'Sekolah Dasar', alamat: 'Purwodadi, Purworejo', platformFavorit: 'Inaproc', catatan: 'Sering cetak banner acara & buku soal' },
  { id: 'p-02', nama: 'Budi Santoso', telepon: '085612340098', instansi: 'UMKM Bakso Berkah', alamat: 'Jl. Brigjen Katamso', platformFavorit: 'Whatsapp', catatan: 'Order spanduk dan stiker kemasan' },
  { id: 'p-03', nama: 'Kantor Desa Bragolan', telepon: '081398765432', instansi: 'Pemerintahan Desa', alamat: 'Bragolan, Purwodadi', platformFavorit: 'Toko Ladang', catatan: 'Pembayaran via transfer / SPJ' },
];

export function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  return `${INDONESIAN_MONTHS[(m - 1) % 12]} ${y}`;
}

export function getNextMonthKey(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  if (m === 12) return `${y + 1}-01`;
  return `${y}-${String(m + 1).padStart(2, '0')}`;
}

export function createEmptyMonth(monthKey: string): MonthlySheetData {
  return {
    key: monthKey,
    label: formatMonthLabel(monthKey),
    penjualan: [],
    kasHarian: [],
    pembelianBahan: [],
    pembelianAtk: [],
    bebanTetap: createDefaultBebanTetap(),
  };
}

export function getCurrentMonthKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export function createInitialDatabase(): AppDatabase {
  const currentKey = '2026-12';
  return {
    spreadsheetUrl: '',
    spreadsheetId: 'GANTI_DENGAN_ID_SPREADSHEET_ANDA',
    activeMonthKey: currentKey,
    months: {
      [currentKey]: createEmptyMonth(currentKey),
    },
    asetMesin: INITIAL_ASET_MESIN.map((m) => ({ ...m })),
    katalog: INITIAL_KATALOG.map((k) => ({ ...k })),
    pelanggan: INITIAL_PELANGGAN.map((p) => ({ ...p })),
    stok: INITIAL_STOK.map((s) => ({ ...s })),
  };
}

export function createSimulationMonthData(monthKey: string): MonthlySheetData {
  const [y, m] = monthKey.split('-');
  const d = (day: number) => `${y}-${m}-${String(day).padStart(2, '0')}`;

  const penjualan: PenjualanItem[] = [
    {
      id: 'sim-p1',
      sheetRow: 4,
      noNota: `DP-${y}${m}-001`,
      tanggal: d(2),
      namaCustomer: 'SDN Purwodadi 1',
      noTelepon: '081234567801',
      platform: 'Inaproc',
      namaProduk: 'Spanduk Kegiatan Sekolah',
      bahan: 'Flexi China 340gr',
      panjang: 4,
      lebar: 1.5,
      jumlah: 2,
      totalM2: 12,
      hargaSatuan: 28000,
      total: 336000,
      finishing: 'Mata Ayam Keliling',
      biayaFinishing: 20000,
      desain: 35000,
      subTotal: 391000,
      metodeBayar: 'Lunas Transfer',
      status: 'Sudah Diambil',
      catatan: 'Invoice SPJ terlampir',
    },
    {
      id: 'sim-p2',
      sheetRow: 5,
      noNota: `DP-${y}${m}-002`,
      tanggal: d(5),
      namaCustomer: 'Budi Santoso',
      noTelepon: '085612340098',
      platform: 'Whatsapp',
      namaProduk: 'Stiker Chromo A3+ Kiss Cut',
      bahan: 'Chromo A3+',
      panjang: 0,
      lebar: 0,
      jumlah: 45,
      totalM2: 0,
      hargaSatuan: 12000,
      total: 540000,
      finishing: 'Cutting Pola Bulat',
      biayaFinishing: 0,
      desain: 25000,
      subTotal: 565000,
      metodeBayar: 'Lunas Cash',
      status: 'Sudah Diambil',
      catatan: 'Kemasan cup bakso',
    },
    {
      id: 'sim-p3',
      sheetRow: 6,
      noNota: `DP-${y}${m}-003`,
      tanggal: d(10),
      namaCustomer: 'Kantor Desa Bragolan',
      noTelepon: '081398765432',
      platform: 'Toko Ladang',
      namaProduk: 'Banner Baliho APBDes',
      bahan: 'Flexi Korea 440gr',
      panjang: 3,
      lebar: 2,
      jumlah: 3,
      totalM2: 18,
      hargaSatuan: 45000,
      total: 810000,
      finishing: 'Lipat Pas & Selongsong',
      biayaFinishing: 30000,
      desain: 50000,
      subTotal: 890000,
      metodeBayar: 'DP 75%',
      status: 'Masih Ditoko',
      catatan: 'Sisa pelunasan saat diambil',
    },
    {
      id: 'sim-p4',
      sheetRow: 7,
      noNota: `DP-${y}${m}-004`,
      tanggal: d(15),
      namaCustomer: 'CV Maju Jaya Teknik',
      noTelepon: '082133445566',
      platform: 'Offline Toko',
      namaProduk: 'Cetak ID Card PVC 2 Sisi',
      bahan: 'PVC Card 0.76mm',
      panjang: 0,
      lebar: 0,
      jumlah: 120,
      totalM2: 0,
      hargaSatuan: 10000,
      total: 1200000,
      finishing: 'Tali Lanyard Polos',
      biayaFinishing: 180000,
      desain: 50000,
      subTotal: 1430000,
      metodeBayar: 'Belum Lunas',
      status: 'Sudah Dikirim',
      catatan: 'Jatuh tempo 7 hari',
    },
    {
      id: 'sim-p5',
      sheetRow: 8,
      noNota: `DP-${y}${m}-005`,
      tanggal: d(22),
      namaCustomer: 'Panitia Pengajian Akbar',
      noTelepon: '087855661122',
      platform: 'Whatsapp',
      namaProduk: 'Banner Panggung Utama',
      bahan: 'Flexi China 280gr',
      panjang: 6,
      lebar: 3,
      jumlah: 2,
      totalM2: 36,
      hargaSatuan: 20000,
      total: 720000,
      finishing: 'Mata Ayam Tiap 50cm',
      biayaFinishing: 40000,
      desain: 50000,
      subTotal: 810000,
      metodeBayar: 'Lunas Transfer',
      status: 'Sudah Diambil',
      catatan: 'Transfer ke BRI Rinto Kusumo',
    },
  ];

  return {
    key: monthKey,
    label: formatMonthLabel(monthKey),
    penjualan,
    kasHarian: [
      { id: 'sim-k1', sheetRow: 4, tanggal: d(2), cashDigital: 3850000, debitDigital: 4200000, cashFc: 1450000, debitFc: 620000, out: 185000, keterangan: 'Operasional harian & konsumsi lembur' },
      { id: 'sim-k2', sheetRow: 5, tanggal: d(5), cashDigital: 4120000, debitDigital: 5890000, cashFc: 1680000, debitFc: 840000, out: 250000, keterangan: 'BBM kurir & lakban packing' },
      { id: 'sim-k3', sheetRow: 6, tanggal: d(10), cashDigital: 5250000, debitDigital: 6400000, cashFc: 1920000, debitFc: 710000, out: 310000, keterangan: 'Servis kecil cutter & kebersihan' },
      { id: 'sim-k4', sheetRow: 7, tanggal: d(15), cashDigital: 4980000, debitDigital: 7150000, cashFc: 1750000, debitFc: 980000, out: 420000, keterangan: 'Ongkir paket bahan & galon' },
      { id: 'sim-k5', sheetRow: 8, tanggal: d(22), cashDigital: 6340000, debitDigital: 8920000, cashFc: 2150000, debitFc: 1120000, out: 195000, keterangan: 'Biaya operasional minggu ke-4' },
    ],
    pembelianBahan: [
      { id: 'sim-pb1', sheetRow: 4, tanggal: d(3), namaBarang: 'Flexi China 280gr (Roll 3.2m x 70m)', supplier: 'Sumber Graphic Semarang', jumlah: 3, satuan: 'Roll', harga: 1250000, total: 3750000, keterangan: 'SJ-SG-4412 / Transfer BRI' },
      { id: 'sim-pb2', sheetRow: 5, tanggal: d(11), namaBarang: 'Tinta Solvent Allwin C4 (CMYK Set)', supplier: 'Central Ink Yogyakarta', jumlah: 2, satuan: 'Set', harga: 980000, total: 1960000, keterangan: 'INV-CI-882 / Lunas' },
      { id: 'sim-pb3', sheetRow: 6, tanggal: d(18), namaBarang: 'Flexi China 340gr (Roll 3.2m x 50m)', supplier: 'Sumber Graphic Semarang', jumlah: 2, satuan: 'Roll', harga: 1450000, total: 2900000, keterangan: 'SJ-SG-4490 / Tempo 14 hari' },
    ],
    pembelianAtk: [
      { id: 'sim-pa1', sheetRow: 4, tanggal: d(4), namaBarang: 'Kertas HVS A4 70gr', supplier: 'Grosir ATK Purworejo', jumlah: 15, satuan: 'Rim', harga: 47000, total: 705000, keterangan: 'Stok fotocopy bulanan' },
      { id: 'sim-pa2', sheetRow: 5, tanggal: d(12), namaBarang: 'Art Carton 260gr A3+', supplier: 'Toko Kertas Mandiri', jumlah: 4, satuan: 'Rim', harga: 295000, total: 1180000, keterangan: 'Kebutuhan cetak sertifikat & undangan' },
      { id: 'sim-pa3', sheetRow: 6, tanggal: d(20), namaBarang: 'Mata Ayam Banner (Pack 500pcs)', supplier: 'Sumber Graphic Semarang', jumlah: 5, satuan: 'Pack', harga: 65000, total: 325000, keterangan: 'Restok finishing banner' },
    ],
    bebanTetap: createDefaultBebanTetap(),
  };
}

export function formatRupiah(value: number): string {
  const num = Number.isFinite(value) ? Math.round(value) : 0;
  const absFormatted = Math.abs(num).toLocaleString('id-ID');
  return num < 0 ? `-Rp${absFormatted}` : `Rp${absFormatted}`;
}

export function formatShortRupiah(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 1_000_000_000) return `${sign}${(abs / 1_000_000_000).toFixed(1)} M`;
  if (abs >= 1_000_000) return `${sign}${(abs / 1_000_000).toFixed(1)} jt`;
  if (abs >= 1_000) return `${sign}${(abs / 1_000).toFixed(0)} rb`;
  return `${sign}${abs}`;
}

export function formatDateId(dateStr: string): string {
  if (!dateStr) return '-';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function normalizeWaPhone(phone: string): string {
  const digits = (phone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  if (digits.startsWith('62')) return digits;
  return `62${digits}`;
}

export function buildWhatsAppNotaUrl(order: PenjualanItem, store: StoreIdentity = STORE_IDENTITY): string {
  const phone = normalizeWaPhone(order.noTelepon);
  const dimensi = order.panjang > 0 && order.lebar > 0
    ? `${order.panjang}m x ${order.lebar}m (${order.totalM2.toFixed(2)} m²)`
    : `${order.jumlah} pcs/unit`;

  const message = [
    `*NOTA TRANSAKSI — ${store.namaPendek.toUpperCase()}*`,
    `${store.alamat}`,
    `WA: ${store.telepon}`,
    `--------------------------------`,
    `No. Nota : ${order.noNota}`,
    `Tanggal  : ${formatDateId(order.tanggal)}`,
    `Customer : ${order.namaCustomer}`,
    `Platform : ${order.platform}`,
    `--------------------------------`,
    `Produk   : ${order.namaProduk}`,
    `Bahan    : ${order.bahan}`,
    `Ukuran   : ${dimensi}`,
    `Qty      : ${order.jumlah}`,
    `Total    : ${formatRupiah(order.total)}`,
    order.finishing ? `Finishing: ${order.finishing}${order.biayaFinishing > 0 ? ` (${formatRupiah(order.biayaFinishing)})` : ''}` : '',
    order.desain > 0 ? `Desain   : ${formatRupiah(order.desain)}` : '',
    `*SUBTOTAL : ${formatRupiah(order.subTotal)}*`,
    `Pembayaran: ${order.metodeBayar}`,
    `Status   : ${order.status}`,
    order.statusProduksi ? `Produksi : ${order.statusProduksi}` : '',
    order.statusProduksi === 'Siap Ambil'
      ? `Info     : Pesanan Anda sudah *SIAP DIAMBIL* di toko.`
      : '',
    order.catatan ? `Catatan  : ${order.catatan}` : '',
    `--------------------------------`,
    `Rekening Pembayaran:`,
    `${store.rekeningBank} - ${store.rekeningNomor}`,
    `a.n. ${store.rekeningNama}`,
    `--------------------------------`,
    `Terima kasih telah mencetak di ${store.namaPendek}.`,
    `IG: ${store.instagram} | TikTok: ${store.tiktok}`,
  ].filter(Boolean).join('\n');

  const encoded = encodeURIComponent(message);
  return phone ? `https://wa.me/${phone}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
}

export function extractSpreadsheetId(input: string): string {
  const trimmed = (input || '').trim();
  if (!trimmed) return '';
  const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (match && match[1]) return match[1];
  return trimmed;
}

export function calculateMachineTotals(asetMesin: AsetMesinItem[]) {
  const totalUnit = asetMesin.reduce((acc, m) => acc + (Number(m.jumlah) || 0), 0);
  const totalAset = asetMesin.reduce((acc, m) => acc + (Number(m.harga) || 0), 0);
  const perawatan = Math.round(totalAset * PERAWATAN_RATE);
  const penyusutan = Math.round(totalAset * PENYUSUTAN_RATE);
  return { totalUnit, totalAset, perawatan, penyusutan };
}
