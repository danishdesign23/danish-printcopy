import { AsetMesinItem, BebanTetapItem, StoreIdentity } from '../types/bookkeeping';
import { INITIAL_ASET_MESIN, STORE_IDENTITY, createDefaultBebanTetap } from '../data/initialData';

export interface GasBundleOptions {
  spreadsheetId: string;
  adminUsername?: string;
  store?: StoreIdentity;
  asetMesin?: AsetMesinItem[];
  bebanTetap?: BebanTetapItem[];
}

export function generateAppsScriptJson(): string {
  return JSON.stringify(
    {
      timeZone: 'Asia/Jakarta',
      dependencies: {},
      exceptionLogging: 'STACKDRIVER',
      runtimeVersion: 'V8',
      webapp: {
        executeAs: 'USER_DEPLOYING',
        access: 'ANYONE_ANONYMOUS',
      },
    },
    null,
    2
  );
}

export function generateCodeGs(options: GasBundleOptions): string {
  const sheetId = (options.spreadsheetId || 'GANTI_DENGAN_ID_SPREADSHEET_ANDA').trim();
  const adminUser = (options.adminUsername || 'admin').trim();
  const store = options.store || STORE_IDENTITY;
  const mesin = options.asetMesin && options.asetMesin.length > 0 ? options.asetMesin : INITIAL_ASET_MESIN;
  const beban = options.bebanTetap && options.bebanTetap.length > 0 ? options.bebanTetap : createDefaultBebanTetap();

  const mesinLiteral = JSON.stringify(
    mesin.map((m) => [m.namaMesin, m.harga, m.jumlah || 1, m.tanggalBeli || '', m.status || 'Aktif', m.umurEkonomisBulan || 60]),
    null,
    2
  );

  const bebanLiteral = JSON.stringify(
    beban.map((b) => [b.komponen, b.jumlah, b.keterangan || '', b.isAutoLinked || '']),
    null,
    2
  );

  return `/**
 * =====================================================================
 * ${store.nama}
 * ${store.subjudul}
 * Alamat     : ${store.alamat}
 * Telp./WA   : ${store.telepon}
 * Medsos     : Instagram ${store.instagram} | TikTok ${store.tiktok}
 * Rekening   : ${store.rekeningNama} - ${store.rekeningBank} ${store.rekeningNomor}
 * =====================================================================
 *
 * STRUKTUR TABEL SHEET BULANAN (PERTAHANKAN FORMAT EXISTING):
 * - B3:S3   -> Penjualan Digital (Baris 4-999, Total di Baris 1000)
 * - U3:AA3  -> Kas Harian        (Baris 4-99,  Total di Baris 100)
 * - AC3:AH3 -> Pembelian Bahan   (Baris 4-99,  Total di Baris 100)
 * - AJ3:AO3 -> Pembelian ATK     (Baris 4-99,  Total di Baris 100)
 * - AQ3:AR3 -> Aset Mesin        (25 Unit = Rp538.640.000, Total di AR30)
 * - AT3:AV3 -> Laporan Laba Rugi (Link otomatis ke Kas, HPP, Mesin, Beban)
 *
 * CARA PASANG CEPAT:
 * 1. Tempel ID Spreadsheet di CONFIG.SPREADSHEET_ID (atau kosongkan jika
 *    script dibuat langsung dari Google Sheets > Ekstensi > Apps Script).
 * 2. Jalankan fungsi inisialisasiSpreadsheetAwal() satu kali.
 * 3. Jalankan fungsi pasangTriggerBulanan() agar tab bulan baru dibuat
 *    otomatis setiap tanggal 1 jam 00:05 WIB.
 * 4. Klik Terapkan > Deployment baru > Aplikasi web > Akses: Siapa saja.
 */

const CONFIG = {
  SPREADSHEET_ID: '${sheetId}',
  STORE_NAME: '${store.nama}',
  STORE_SHORT: '${store.namaPendek}',
  STORE_SUBTITLE: '${store.subjudul}',
  STORE_ADDRESS: '${store.alamat}',
  STORE_PHONE: '${store.telepon}',
  STORE_IG: '${store.instagram}',
  STORE_TIKTOK: '${store.tiktok}',
  BANK_OWNER: '${store.rekeningNama}',
  BANK_NAME: '${store.rekeningBank}',
  BANK_ACCOUNT: '${store.rekeningNomor}',
  DEFAULT_ADMIN_USER: '${adminUser}',
  DEFAULT_ADMIN_PASS: 'danish123', // Ganti setelah login pertama di tab CONFIG_ADMIN
  PERAWATAN_RATE: 0.005, // 0,5% dari total aset mesin
  PENYUSUTAN_RATE: 0.015, // 1,5% dari total aset mesin
  TIMEZONE: 'Asia/Jakarta',
  MASTER_SHEETS: {
    KATALOG: 'MASTER_KATALOG',
    PELANGGAN: 'MASTER_PELANGGAN',
    STOK: 'MASTER_STOK',
    MESIN: 'MASTER_MESIN',
    CONFIG: 'CONFIG_ADMIN',
  },
};

const BULAN_ID = [
  'JANUARI', 'FEBRUARI', 'MARET', 'APRIL', 'MEI', 'JUNI',
  'JULI', 'AGUSTUS', 'SEPTEMBER', 'OKTOBER', 'NOVEMBER', 'DESEMBER',
];

// Pre-load 25 unit aset mesin = Rp538.640.000
const SEED_MESIN = ${mesinLiteral};

// Default Pos Beban Tetap (AT19:AV29) = Rp48.643.480
const SEED_BEBAN_TETAP = ${bebanLiteral};

// ========================= HELPER CORE ==============================

function getSpreadsheet_() {
  const id = (CONFIG.SPREADSHEET_ID || '').trim();
  if (id && id !== 'GANTI_DENGAN_ID_SPREADSHEET_ANDA') {
    return SpreadsheetApp.openById(id);
  }
  const active = SpreadsheetApp.getActiveSpreadsheet();
  if (!active) {
    throw new Error('SPREADSHEET_ID belum diisi. Masukkan ID Google Sheet pada CONFIG.SPREADSHEET_ID.');
  }
  return active;
}

function getNamaSheetBulan_(dateObj) {
  const d = dateObj || new Date();
  return BULAN_ID[d.getMonth()] + ' ' + d.getFullYear();
}

function hashPassword_(plain) {
  const salt = 'DANISH_PRINTCOPY_V1::';
  const raw = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + plain, Utilities.Charset.UTF_8);
  return raw.map(function(b) {
    const v = (b < 0 ? b + 256 : b).toString(16);
    return v.length === 1 ? '0' + v : v;
  }).join('');
}

function formatIsoDate_(val) {
  if (!val) return '';
  if (val instanceof Date) {
    return Utilities.formatDate(val, CONFIG.TIMEZONE, 'yyyy-MM-dd');
  }
  const s = String(val).trim();
  if (/^\\d{4}-\\d{2}-\\d{2}$/.test(s)) return s;
  const parsed = new Date(s);
  if (!isNaN(parsed.getTime())) {
    return Utilities.formatDate(parsed, CONFIG.TIMEZONE, 'yyyy-MM-dd');
  }
  return s;
}

function num_(v) {
  if (typeof v === 'number') return isFinite(v) ? v : 0;
  const cleaned = String(v || '').replace(/[^0-9.,-]/g, '').replace(/\\.(?=\\d{3}(\\D|$))/g, '').replace(',', '.');
  const n = parseFloat(cleaned);
  return isFinite(n) ? n : 0;
}

// ========================= MENU SPREADSHEET =========================

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Danish Printcopy')
    .addItem('Inisialisasi Database Awal', 'inisialisasiSpreadsheetAwal')
    .addItem('Buat Sheet Bulan Baru', 'buatSheetBulanBaruPrompt')
    .addItem('Perbaiki Rumus #ERROR! Semua Sheet', 'perbaikiRumusSemuaSheet')
    .addItem('Pasang Trigger Otomatis Bulanan', 'pasangTriggerBulanan')
    .addItem('Info URL Web App', 'tampilkanInfoWebApp')
    .addToUi();
}

function tampilkanInfoWebApp() {
  const url = ScriptApp.getService().getUrl() || 'Belum di-deploy. Klik Terapkan > Deployment baru > Aplikasi web.';
  SpreadsheetApp.getUi().alert('URL Aplikasi Web Danish Printcopy:\\n\\n' + url);
}

// ========================= WEB APP & AUTH ===========================

function doGet(e) {
  const page = (e && e.parameter && e.parameter.page) || 'login';
  const token = (e && e.parameter && e.parameter.token) || '';

  if (page === 'app' && isValidToken_(token)) {
    const tpl = HtmlService.createTemplateFromFile('Index');
    tpl.store = CONFIG;
    tpl.token = token;
    tpl.webAppUrl = ScriptApp.getService().getUrl() || '';
    return tpl.evaluate()
      .setTitle(CONFIG.STORE_NAME)
      .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
      .addMetaTag('viewport', 'width=device-width, initial-scale=1');
  }

  const loginTpl = HtmlService.createTemplateFromFile('Login');
  loginTpl.store = CONFIG;
  loginTpl.webAppUrl = ScriptApp.getService().getUrl() || '';
  return loginTpl.evaluate()
    .setTitle('Login Admin — ' + CONFIG.STORE_SHORT)
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

function isValidToken_(token) {
  if (!token) return false;
  const cache = CacheService.getScriptCache();
  return Boolean(cache.get('SES_' + token));
}

function requireAuth_(token) {
  if (!isValidToken_(token)) {
    throw new Error('SESSION_EXPIRED');
  }
}

function loginAdmin(username, password) {
  ensureConfigSheet_();
  const ss = getSpreadsheet_();
  const sh = ss.getSheetByName(CONFIG.MASTER_SHEETS.CONFIG);
  const rows = sh.getDataRange().getValues();
  const inputHash = hashPassword_(String(password || ''));
  const u = String(username || '').trim().toLowerCase();

  for (let i = 1; i < rows.length; i++) {
    const rowUser = String(rows[i][0] || '').trim().toLowerCase();
    const rowPassHash = String(rows[i][1] || '').trim();
    const rowRole = String(rows[i][2] || 'Admin');
    if (rowUser === u && rowPassHash === inputHash) {
      const token = Utilities.getUuid();
      CacheService.getScriptCache().put('SES_' + token, JSON.stringify({ user: rowUser, role: rowRole }), 21600); // 6 jam
      return { ok: true, token: token, user: rowUser, role: rowRole };
    }
  }
  return { ok: false, message: 'Username atau password salah.' };
}

function logoutAdmin(token) {
  if (token) CacheService.getScriptCache().remove('SES_' + token);
  return { ok: true };
}

function gantiPasswordAdmin(token, oldPass, newPass) {
  requireAuth_(token);
  const ss = getSpreadsheet_();
  const sh = ss.getSheetByName(CONFIG.MASTER_SHEETS.CONFIG);
  const data = sh.getDataRange().getValues();
  const oldHash = hashPassword_(String(oldPass || ''));
  for (let i = 1; i < data.length; i++) {
    if (String(data[i][1]) === oldHash) {
      sh.getRange(i + 1, 2).setValue(hashPassword_(String(newPass || '')));
      return { ok: true, message: 'Password admin berhasil diperbarui.' };
    }
  }
  return { ok: false, message: 'Password lama tidak sesuai.' };
}

// ==================== INISIALISASI & SHEET BULANAN ==================

function ensureConfigSheet_() {
  const ss = getSpreadsheet_();
  let sh = ss.getSheetByName(CONFIG.MASTER_SHEETS.CONFIG);
  if (!sh) {
    sh = ss.insertSheet(CONFIG.MASTER_SHEETS.CONFIG);
    sh.getRange(1, 1, 1, 4).setValues([['USERNAME', 'PASSWORD_SHA256', 'ROLE', 'DIBUAT_PADA']]).setFontWeight('bold');
    sh.appendRow([CONFIG.DEFAULT_ADMIN_USER, hashPassword_(CONFIG.DEFAULT_ADMIN_PASS), 'Super Admin', new Date()]);
  }
  return sh;
}

function inisialisasiSpreadsheetAwal() {
  const ss = getSpreadsheet_();
  ensureConfigSheet_();

  // 1. MASTER_MESIN (25 unit = Rp538.640.000)
  let shMesin = ss.getSheetByName(CONFIG.MASTER_SHEETS.MESIN);
  if (!shMesin) {
    shMesin = ss.insertSheet(CONFIG.MASTER_SHEETS.MESIN);
    shMesin.getRange(1, 1, 1, 7).setValues([['ID', 'NAMA MESIN', 'JUMLAH', 'HARGA/NILAI', 'TANGGAL BELI', 'STATUS', 'UMUR EKONOMIS (BLN)']]).setFontWeight('bold');
    const rows = SEED_MESIN.map(function(m, idx) {
      return ['MSN-' + String(idx + 1).padStart(2, '0'), m[0], m[2], m[1], m[3], m[4], m[5]];
    });
    shMesin.getRange(2, 1, rows.length, 7).setValues(rows);
    safeSetNumberFormat_(shMesin.getRange(2, 4, rows.length, 1), '"Rp"#,##0');
  }

  // 2. MASTER_KATALOG
  let shKat = ss.getSheetByName(CONFIG.MASTER_SHEETS.KATALOG);
  if (!shKat) {
    shKat = ss.insertSheet(CONFIG.MASTER_SHEETS.KATALOG);
    shKat.getRange(1, 1, 1, 7).setValues([['KODE', 'NAMA PRODUK', 'KATEGORI', 'BAHAN DEFAULT', 'SATUAN', 'HARGA SATUAN', 'ESTIMASI']]).setFontWeight('bold');
    const seedKat = [
      ['BNR-280', 'Spanduk / Banner Flexi 280gr', 'Banner & Outdoor', 'Flexi China 280gr', 'm²', 20000, '2 Jam'],
      ['BNR-340', 'Spanduk / Banner Flexi 340gr', 'Banner & Outdoor', 'Flexi China 340gr', 'm²', 28000, '2 Jam'],
      ['BNR-KOR', 'Banner Flexi Korea 440gr', 'Banner & Outdoor', 'Flexi Korea 440gr', 'm²', 45000, '3 Jam'],
      ['STK-VNL', 'Stiker Vinyl Meteran', 'Cutting & Sticker', 'Vinyl Ritrama', 'm²', 65000, '1 Hari'],
      ['A3-AP260', 'Print A3+ Art Carton 260gr', 'Digital A3+', 'Art Carton 260gr', 'Lembar', 5000, '30 Menit'],
      ['A3-STK', 'Stiker Chromo A3+ Kiss Cut', 'Cutting & Sticker', 'Chromo A3+', 'Lembar', 12000, '1 Jam'],
      ['FC-HVS', 'Fotocopy HVS A4 / F4', 'Fotocopy & Dokumen', 'HVS 70gr', 'Lembar', 300, 'Langsung'],
    ];
    shKat.getRange(2, 1, seedKat.length, 7).setValues(seedKat);
  }

  // 3. MASTER_PELANGGAN
  let shPel = ss.getSheetByName(CONFIG.MASTER_SHEETS.PELANGGAN);
  if (!shPel) {
    shPel = ss.insertSheet(CONFIG.MASTER_SHEETS.PELANGGAN);
    shPel.getRange(1, 1, 1, 7).setValues([['ID', 'NAMA CUSTOMER', 'NO. TELEPON', 'INSTANSI', 'ALAMAT', 'PLATFORM FAVORIT', 'CATATAN']]).setFontWeight('bold');
  }

  // 4. MASTER_STOK
  let shStok = ss.getSheetByName(CONFIG.MASTER_SHEETS.STOK);
  if (!shStok) {
    shStok = ss.insertSheet(CONFIG.MASTER_SHEETS.STOK);
    shStok.getRange(1, 1, 1, 9).setValues([['KODE', 'NAMA BAHAN', 'KATEGORI', 'STOK SAAT INI', 'STOK MIN', 'SATUAN', 'HARGA TERAKHIR', 'SUPPLIER UTAMA', 'UPDATE']]).setFontWeight('bold');
    const seedStok = [
      ['BHN-FLX280', 'Flexi China 280gr (Roll 3.2m x 70m)', 'Bahan Digital Printing', 2, 3, 'Roll', 1250000, 'Sumber Graphic Semarang', formatIsoDate_(new Date())],
      ['TNT-ALLW', 'Tinta Solvent Allwin C4 (CMYK Set)', 'Tinta & Toner', 1, 2, 'Set', 980000, 'Central Ink Yogyakarta', formatIsoDate_(new Date())],
      ['KRT-HVS70', 'Kertas HVS A4 70gr', 'Kertas', 18, 10, 'Rim', 47000, 'Grosir ATK Purworejo', formatIsoDate_(new Date())],
    ];
    shStok.getRange(2, 1, seedStok.length, 9).setValues(seedStok);
  }

  // 5. Sheet bulan aktif (persis dengan format Database_Aplikasi_fa73a7ea)
  const namaBulan = getNamaSheetBulan_(new Date());
  if (!ss.getSheetByName(namaBulan)) {
    buatSheetBulanBaru(namaBulan);
  }

  return { ok: true, sheetBulan: namaBulan };
}

function buatSheetBulanBaruPrompt() {
  const ui = SpreadsheetApp.getUi();
  const next = new Date();
  next.setMonth(next.getMonth() + 1);
  const defaultName = getNamaSheetBulan_(next);
  const res = ui.prompt('Buat Sheet Bulan Baru', 'Masukkan nama tab bulan (contoh: ' + defaultName + '):', ui.ButtonSet.OK_CANCEL);
  if (res.getSelectedButton() === ui.Button.OK) {
    const nama = res.getResponseText().trim() || defaultName;
    buatSheetBulanBaru(nama);
    ui.alert('Sheet "' + nama + '" berhasil dibuat dengan format dan rumus otomatis.');
  }
}

/**
 * Trigger otomatis setiap awal bulan (tanggal 1 jam 00:05 WIB)
 */
function buatSheetBulanOtomatis() {
  const namaBulan = getNamaSheetBulan_(new Date());
  const ss = getSpreadsheet_();
  if (!ss.getSheetByName(namaBulan)) {
    buatSheetBulanBaru(namaBulan);
  }
}

function pasangTriggerBulanan() {
  const triggers = ScriptApp.getProjectTriggers();
  triggers.forEach(function(t) {
    if (t.getHandlerFunction() === 'buatSheetBulanOtomatis') {
      ScriptApp.deleteTrigger(t);
    }
  });
  ScriptApp.newTrigger('buatSheetBulanOtomatis')
    .timeBased()
    .onMonthDay(1)
    .atHour(0)
    .nearMinute(5)
    .create();
  return { ok: true, message: 'Trigger otomatis awal bulan berhasil dipasang (setiap tgl 1 pukul 00:05 WIB).' };
}

/**
 * Membuat tab bulan baru dengan format & rumus IDENTIK dengan sheet existing
 */
function buatSheetBulanBaru(namaBulan) {
  const ss = getSpreadsheet_();
  const targetName = (namaBulan || getNamaSheetBulan_(new Date())).toUpperCase();
  const existing = ss.getSheetByName(targetName);
  if (existing) return existing;

  const sh = ss.insertSheet(targetName);

  // Header baris 1-2 judul identitas toko
  sh.getRange('B1:S1').merge().setValue(CONFIG.STORE_NAME + ' — ' + targetName).setFontWeight('bold').setFontSize(12);
  sh.getRange('B2:S2').merge().setValue(CONFIG.STORE_ADDRESS + ' | WA: ' + CONFIG.STORE_PHONE + ' | BRI: ' + CONFIG.BANK_ACCOUNT + ' a.n. ' + CONFIG.BANK_OWNER).setFontSize(9);

  // Baris 3 Header Tabel Existing (dipertahankan persis posisi kolomnya)
  sh.getRange('B3:S3').setValues([[
    'NO. NOTA', 'TANGGAL', 'NAMA CUSTOMER', 'NO. TELEPON', 'PLATFORM',
    'NAMA PRODUK', 'BAHAN', 'P (m)', 'L (m)', 'JUMLAH', 'TOTAL (m²)',
    'HARGA', 'TOTAL', 'FINISHING', 'DESAIN', 'SUB TOTAL', 'KETERANGAN', 'STATUS',
  ]]).setFontWeight('bold').setBackground('#1E56A0').setFontColor('#FFFFFF');

  sh.getRange('U3:AA3').setValues([[
    'TANGGAL', 'CASH DIGITAL', 'DEBIT DIGITAL', 'CASH FC', 'DEBIT FC', 'OUT', 'KETERANGAN',
  ]]).setFontWeight('bold').setBackground('#0F766E').setFontColor('#FFFFFF');

  sh.getRange('AC3:AH3').setValues([[
    'TANGGAL', 'NAMA BARANG', 'JUMLAH', 'HARGA', 'TOTAL', 'KETERANGAN',
  ]]).setFontWeight('bold').setBackground('#B45309').setFontColor('#FFFFFF');

  sh.getRange('AJ3:AO3').setValues([[
    'TANGGAL', 'NAMA BARANG', 'JUMLAH', 'HARGA', 'TOTAL', 'KETERANGAN',
  ]]).setFontWeight('bold').setBackground('#475569').setFontColor('#FFFFFF');

  sh.getRange('AQ3:AR3').setValues([['Unit Mesin', 'Harga']])
    .setFontWeight('bold').setBackground('#0F172A').setFontColor('#FFFFFF');

  sh.getRange('AT3:AV3').setValues([['Komponen', 'Jumlah (Rp)', 'Keterangan']])
    .setFontWeight('bold').setBackground('#0F172A').setFontColor('#FFFFFF');

  // Pasang seluruh rumus sesuai locale spreadsheet (otomatis ';' untuk Indonesia, ',' untuk US)
  applySheetFormulas_(sh, ss);

  // Pre-load Aset Mesin dari MASTER_MESIN (fallback SEED_MESIN)
  sinkronAsetMesinKeSheet_(sh);

  // Setup Blok Laporan Laba Rugi (AT4:AV34)
  sh.getRange('AT4:AV34').setValues([
    ['PENDAPATAN', '', ''],
    ['Pendapatan Cash Digital', '=V100', ''],
    ['Pendapatan Debit Digital', '=W100', ''],
    ['Pendapatan Cash FC', '=X100', ''],
    ['Pendapatan Debit FC', '=Y100', ''],
    ['Total Pendapatan Kotor', '=SUM(AU5:AU8)', ''],
    ['', '', ''],
    ['HARGA POKOK PENJUALAN (HPP)', '', ''],
    ['Pembelian Tinta, Bahan', '=AG100', ''],
    ['Pembelian ATK', '=AN100', ''],
    ['Total HPP', '=SUM(AU12:AU13)', ''],
    ['', '', ''],
    ['LABA KOTOR (Pendapatan - HPP)', '=AU9-AU14', ''],
    ['', '', ''],
    ['BEBAN OPERASIONAL (BIAYA)', '', ''],
    ['Gaji Karyawan', 19500000, ''],
    ['Sewa Tempat (Bulanan)', 4200000, '50000000 / 12'],
    ['Perawatan Mesin', '=AR31', 'Otomatis 0,5% aset'],
    ['Penyusutan Mesin', '=AR32', 'Otomatis 1,5% aset'],
    ['Listrik', 3000000, ''],
    ['Internet (Indihome)', 310800, ''],
    ['Iuran Sampah', 30000, ''],
    ['Tagihan Air', 150000, ''],
    ['Google Drive (Bulanan)', 53280, ''],
    ['Biaya Pemasaran/Video Tiktok', 1500000, ''],
    ['DEBIT BRI', 9126600, ''],
    ['', '', ''],
    ['Lain-lain (Operasional Harian)', '=Z100', ''],
    ['Total Beban', '=SUM(AU19:AU31)', ''],
    ['', '', ''],
    ['LABA BERSIH (Laba Kotor - Total Beban)', '=AU16-AU32', ''],
  ]);
  safeSetNumberFormat_(sh.getRange('AU5:AU34'), '"Rp"#,##0');
  sh.setFrozenRows(3);

  return sh;
}

function sinkronAsetMesinKeSheet_(targetSheet) {
  const ss = getSpreadsheet_();
  const shMesin = ss.getSheetByName(CONFIG.MASTER_SHEETS.MESIN);
  let rows = [];
  if (shMesin && shMesin.getLastRow() >= 2) {
    const data = shMesin.getRange(2, 2, shMesin.getLastRow() - 1, 3).getValues();
    rows = data.map(function(r) { return [r[0], num_(r[2])]; });
  } else {
    rows = SEED_MESIN.map(function(m) { return [m[0], m[1]]; });
  }

  targetSheet.getRange('AQ4:AR29').clearContent();
  if (rows.length > 0) {
    const maxRows = Math.min(rows.length, 26);
    targetSheet.getRange(4, 43, maxRows, 2).setValues(rows.slice(0, maxRows));
  }
  targetSheet.getRange('AQ30:AR32').setValues([
    ['TOTAL ASET MESIN', '=SUM(AR4:AR29)'],
    ['Perawatan Mesin', '=AR30*5/1000'],
    ['Penyusutan Mesin', '=AR30*15/1000'],
  ]);
  safeSetNumberFormat_(targetSheet.getRange('AR4:AR32'), '"Rp"#,##0');
}

/**
 * Aman untuk "typed column" / kolom tabel Google Sheets:
 * tidak melempar Exception jika kolom mengunci setNumberFormat().
 */
function safeSetNumberFormat_(range, fmt) {
  try {
    range.setNumberFormat(fmt);
  } catch (ignore) {
    // Abaikan jika kolom termasuk typed column di Google Sheets
  }
}

/**
 * Deteksi pemisah argumen formula sesuai locale Google Spreadsheet.
 * Menyertakan 'id' maupun legacy code 'in' (Indonesia) & negara desimal-koma.
 */
function getFormulaSep_(ss) {
  const loc = String((ss || getSpreadsheet_()).getSpreadsheetLocale() || '').toLowerCase();
  const semiPrefixes = [
    'id', 'in', 'de', 'fr', 'es', 'it', 'nl', 'pt', 'ru', 'pl', 'tr', 'vi',
    'sv', 'da', 'fi', 'no', 'nb', 'nn', 'cs', 'sk', 'hu', 'ro', 'bg',
    'el', 'uk', 'hr', 'sl', 'sr', 'et', 'lv', 'lt', 'ca', 'eu', 'gl',
  ];
  for (let i = 0; i < semiPrefixes.length; i++) {
    const p = semiPrefixes[i];
    if (loc === p || loc.indexOf(p + '_') === 0 || loc.indexOf(p + '-') === 0) {
      return ';';
    }
  }
  return ',';
}

/**
 * Tulis ulang seluruh rumus pada sheet bulanan.
 * Semua rumus bebas pemisah ','/';' dan bebas desimal titik,
 * serta aman dari error "kolom yang sedang diketik" (typed column).
 */
function applySheetFormulas_(sh, ss) {
  const totalRows = 996; // baris 4..999
  const fL = [];
  const fN = [];
  const fQ = [];
  for (let r = 4; r <= 999; r++) {
    // 100% bebas pemisah argumen ',' atau ';' — jalan di SEMUA locale Google Sheets!
    fL.push(['=N(I' + r + ')*N(J' + r + ')*N(K' + r + ')']);
    fN.push(['=(N(L' + r + ')+N(N(L' + r + ')=0)*N(K' + r + '))*N(M' + r + ')']);
    fQ.push(['=N(N' + r + ')+N(P' + r + ')']);
  }
  const rL = sh.getRange(4, 12, totalRows, 1);
  const rN = sh.getRange(4, 14, totalRows, 1);
  const rP = sh.getRange(4, 16, totalRows, 1);
  const rQ = sh.getRange(4, 17, totalRows, 1);
  rL.setFormulas(fL);
  rN.setFormulas(fN);
  rQ.setFormulas(fQ);
  safeSetNumberFormat_(rL, '0.00');
  safeSetNumberFormat_(rN, '"Rp"#,##0');
  safeSetNumberFormat_(rP, '"Rp"#,##0');
  safeSetNumberFormat_(rQ, '"Rp"#,##0');

  // Totals baris 1000 Penjualan Digital
  sh.getRange('G1000').setValue('TOTAL').setFontWeight('bold');
  const l1000 = sh.getRange('L1000').setFormula('=SUM(L4:L999)').setFontWeight('bold');
  const n1000 = sh.getRange('N1000').setFormula('=SUM(N4:N999)').setFontWeight('bold');
  const p1000 = sh.getRange('P1000').setFormula('=SUM(P4:P999)').setFontWeight('bold');
  const q1000 = sh.getRange('Q1000').setFormula('=SUM(Q4:Q999)').setFontWeight('bold');
  safeSetNumberFormat_(l1000, '0.00');
  safeSetNumberFormat_(n1000, '"Rp"#,##0');
  safeSetNumberFormat_(p1000, '"Rp"#,##0');
  safeSetNumberFormat_(q1000, '"Rp"#,##0');

  // Kas Harian Totals
  sh.getRange('U100').setValue('TOTAL').setFontWeight('bold');
  const vTot = sh.getRange('V100:Z100').setFormulas([['=SUM(V4:V99)', '=SUM(W4:W99)', '=SUM(X4:X99)', '=SUM(Y4:Y99)', '=SUM(Z4:Z99)']])
    .setFontWeight('bold');
  safeSetNumberFormat_(vTot, '"Rp"#,##0');
  safeSetNumberFormat_(sh.getRange('V4:Z99'), '"Rp"#,##0');

  // Pembelian Bahan & ATK (universal tanpa IF/koma)
  const fBahanTotal = [];
  const fAtkTotal = [];
  for (let r = 4; r <= 99; r++) {
    fBahanTotal.push(['=N(AE' + r + ')*N(AF' + r + ')']);
    fAtkTotal.push(['=N(AL' + r + ')*N(AM' + r + ')']);
  }
  const agRange = sh.getRange('AG4:AG99').setFormulas(fBahanTotal);
  safeSetNumberFormat_(agRange, '"Rp"#,##0');
  safeSetNumberFormat_(sh.getRange('AF4:AF99'), '"Rp"#,##0');
  sh.getRange('AC100').setValue('TOTAL').setFontWeight('bold');
  const ag100 = sh.getRange('AG100').setFormula('=SUM(AG4:AG99)').setFontWeight('bold');
  safeSetNumberFormat_(ag100, '"Rp"#,##0');

  const anRange = sh.getRange('AN4:AN99').setFormulas(fAtkTotal);
  safeSetNumberFormat_(anRange, '"Rp"#,##0');
  safeSetNumberFormat_(sh.getRange('AM4:AM99'), '"Rp"#,##0');
  sh.getRange('AJ100').setValue('TOTAL').setFontWeight('bold');
  const an100 = sh.getRange('AN100').setFormula('=SUM(AN4:AN99)').setFontWeight('bold');
  safeSetNumberFormat_(an100, '"Rp"#,##0');

  // Rumus Perawatan & Penyusutan Mesin bebas desimal titik (0,5% & 1,5%)
  if (String(sh.getRange('AQ30').getValue() || '').toUpperCase().indexOf('TOTAL') !== -1) {
    safeSetNumberFormat_(sh.getRange('AR30').setFormula('=SUM(AR4:AR29)'), '"Rp"#,##0');
    safeSetNumberFormat_(sh.getRange('AR31').setFormula('=AR30*5/1000'), '"Rp"#,##0');
    safeSetNumberFormat_(sh.getRange('AR32').setFormula('=AR30*15/1000'), '"Rp"#,##0');
  }
}

/**
 * Jalankan manual dari menu "Danish Printcopy > Perbaiki Rumus #ERROR! Semua Sheet"
 * untuk memperbaiki tab bulanan existing yang terlanjur menampilkan #ERROR!.
 */
function perbaikiRumusSemuaSheet() {
  const ss = getSpreadsheet_();
  const masterNames = [
    CONFIG.MASTER_SHEETS.KATALOG,
    CONFIG.MASTER_SHEETS.PELANGGAN,
    CONFIG.MASTER_SHEETS.STOK,
    CONFIG.MASTER_SHEETS.MESIN,
    CONFIG.MASTER_SHEETS.CONFIG,
    'CONFIG_TOKO',
  ];
  let fixedCount = 0;
  ss.getSheets().forEach(function(sh) {
    const name = sh.getName();
    if (masterNames.indexOf(name) !== -1) return;
    if (sh.getMaxColumns() < 42) return;
    const headerB3 = String(sh.getRange('B3').getValue() || '').toUpperCase();
    if (headerB3.indexOf('NOTA') !== -1 || headerB3.indexOf('NO.') !== -1) {
      applySheetFormulas_(sh, ss);
      fixedCount++;
    }
  });
  try {
    SpreadsheetApp.getUi().alert('Selesai! Rumus berhasil diperbaiki pada ' + fixedCount + ' sheet bulanan (locale: ' + ss.getSpreadsheetLocale() + ').');
  } catch (ignore) {}
  return fixedCount;
}

// ==================== API: DAFTAR SHEET & BUNDLE DATA ===============

function getDaftarSheetBulan(token) {
  requireAuth_(token);
  const ss = getSpreadsheet_();
  const masterNames = Object.values(CONFIG.MASTER_SHEETS);
  return ss.getSheets()
    .map(function(s) { return s.getName(); })
    .filter(function(n) { return masterNames.indexOf(n) === -1; });
}

function getAllDataBulan(token, namaSheet) {
  requireAuth_(token);
  const ss = getSpreadsheet_();
  const target = namaSheet || getNamaSheetBulan_(new Date());
  const sh = ss.getSheetByName(target) || buatSheetBulanBaru(target);

  // 1. Penjualan Digital B4:S999
  const rawPenj = sh.getRange('B4:S999').getValues();
  const penjualan = [];
  for (let i = 0; i < rawPenj.length; i++) {
    const r = rawPenj[i];
    if (!r[0] && !r[2] && !r[5]) continue;
    penjualan.push({
      sheetRow: i + 4,
      noNota: String(r[0] || ''),
      tanggal: formatIsoDate_(r[1]),
      namaCustomer: String(r[2] || ''),
      noTelepon: String(r[3] || ''),
      platform: String(r[4] || 'Offline Toko'),
      namaProduk: String(r[5] || ''),
      bahan: String(r[6] || ''),
      panjang: num_(r[7]),
      lebar: num_(r[8]),
      jumlah: num_(r[9]),
      totalM2: num_(r[10]),
      hargaSatuan: num_(r[11]),
      total: num_(r[12]),
      finishing: String(r[13] || ''),
      desain: num_(r[14]),
      subTotal: num_(r[15]),
      keterangan: String(r[16] || ''),
      status: String(r[17] || 'Masih Ditoko'),
    });
  }

  // 2. Kas Harian U4:AA99
  const rawKas = sh.getRange('U4:AA99').getValues();
  const kasHarian = [];
  for (let i = 0; i < rawKas.length; i++) {
    const r = rawKas[i];
    if (!r[0] && !r[1] && !r[2] && !r[3] && !r[4] && !r[5]) continue;
    kasHarian.push({
      sheetRow: i + 4,
      tanggal: formatIsoDate_(r[0]),
      cashDigital: num_(r[1]),
      debitDigital: num_(r[2]),
      cashFc: num_(r[3]),
      debitFc: num_(r[4]),
      out: num_(r[5]),
      keterangan: String(r[6] || ''),
    });
  }

  // 3. Pembelian Bahan AC4:AH99
  const rawBahan = sh.getRange('AC4:AH99').getValues();
  const pembelianBahan = [];
  for (let i = 0; i < rawBahan.length; i++) {
    const r = rawBahan[i];
    if (!r[0] && !r[1]) continue;
    pembelianBahan.push({
      sheetRow: i + 4,
      tanggal: formatIsoDate_(r[0]),
      namaBarang: String(r[1] || ''),
      jumlah: num_(r[2]),
      harga: num_(r[3]),
      total: num_(r[4]),
      keterangan: String(r[5] || ''),
    });
  }

  // 4. Pembelian ATK AJ4:AO99
  const rawAtk = sh.getRange('AJ4:AO99').getValues();
  const pembelianAtk = [];
  for (let i = 0; i < rawAtk.length; i++) {
    const r = rawAtk[i];
    if (!r[0] && !r[1]) continue;
    pembelianAtk.push({
      sheetRow: i + 4,
      tanggal: formatIsoDate_(r[0]),
      namaBarang: String(r[1] || ''),
      jumlah: num_(r[2]),
      harga: num_(r[3]),
      total: num_(r[4]),
      keterangan: String(r[5] || ''),
    });
  }

  // 5. Laba Rugi Beban Tetap AT19:AV29
  const rawBeban = sh.getRange('AT19:AV29').getValues();
  const bebanTetap = rawBeban.map(function(r, idx) {
    return {
      row: 19 + idx,
      komponen: String(r[0] || ''),
      jumlah: num_(r[1]),
      keterangan: String(r[2] || ''),
    };
  });

  return {
    sheetName: sh.getName(),
    penjualan: penjualan,
    kasHarian: kasHarian,
    pembelianBahan: pembelianBahan,
    pembelianAtk: pembelianAtk,
    bebanTetap: bebanTetap,
    asetMesin: getMasterMesin_(ss),
    katalog: getMasterKatalog_(ss),
    pelanggan: getMasterPelanggan_(ss),
    stok: getMasterStok_(ss),
  };
}

// ==================== API: PENJUALAN DIGITAL ========================

function findFirstEmptyRow_(sh, colLetter, startRow, endRow) {
  const vals = sh.getRange(colLetter + startRow + ':' + colLetter + endRow).getValues();
  for (let i = 0; i < vals.length; i++) {
    if (vals[i][0] === '' || vals[i][0] === null) return startRow + i;
  }
  throw new Error('Kapasitas baris di kolom ' + colLetter + ' penuh.');
}

function simpanOrderMultiItem(token, namaSheet, orderHeader, items) {
  requireAuth_(token);
  const ss = getSpreadsheet_();
  const sh = ss.getSheetByName(namaSheet) || buatSheetBulanBaru(namaSheet);
  const insertedRows = [];
  let grandTotal = 0;

  items.forEach(function(item) {
    const r = findFirstEmptyRow_(sh, 'B', 4, 999);
    const p = num_(item.panjang);
    const l = num_(item.lebar);
    const qty = num_(item.jumlah) || 1;
    const harga = num_(item.hargaSatuan);
    const desain = num_(item.desain);
    const m2 = (p > 0 && l > 0) ? (p * l * qty) : 0;
    const sub = Math.round((m2 > 0 ? m2 : qty) * harga) + desain;
    grandTotal += sub;

    sh.getRange(r, 2, 1, 9).setValues([[
      orderHeader.noNota,
      orderHeader.tanggal,
      orderHeader.namaCustomer,
      "'" + (orderHeader.noTelepon || ''),
      orderHeader.platform,
      item.namaProduk,
      item.bahan,
      p,
      l,
    ]]);
    sh.getRange(r, 11).setValue(qty);
    sh.getRange(r, 13).setValue(harga);
    sh.getRange(r, 15, 1, 2).setValues([[item.finishing || '', desain]]);
    sh.getRange(r, 18, 1, 2).setValues([[orderHeader.metodeBayar || orderHeader.keterangan || '', orderHeader.status || 'Masih Ditoko']]);
    insertedRows.push(r);
  });

  // Otomatis sinkron ke Kas Harian (U:AA) untuk Lunas Cash, Lunas Transfer, & DP 75%
  let kasRow = null;
  const metode = String(orderHeader.metodeBayar || '');
  if (metode === 'Lunas Cash' || metode === 'Lunas Transfer' || metode === 'DP 75%') {
    const paid = metode === 'DP 75%' ? Math.round(grandTotal * 0.75) : grandTotal;
    const isCash = metode === 'Lunas Cash' || (metode === 'DP 75%' && orderHeader.dpChannel === 'Cash');
    if (paid > 0) {
      kasRow = findFirstEmptyRow_(sh, 'U', 4, 99);
      const label = metode === 'DP 75%'
        ? 'DP 75% ' + orderHeader.namaCustomer + ' (' + (orderHeader.dpChannel || 'Transfer') + ') [' + orderHeader.noNota + ']'
        : metode + ' ' + orderHeader.namaCustomer + ' [' + orderHeader.noNota + ']';
      sh.getRange(kasRow, 21, 1, 7).setValues([[
        orderHeader.tanggal,
        isCash ? paid : 0,
        isCash ? 0 : paid,
        0,
        0,
        0,
        label,
      ]]);
    }
  }

  // Simpan otomatis ke MASTER_PELANGGAN jika belum ada
  tambahPelangganJikaBaru_(ss, orderHeader);
  return { ok: true, rows: insertedRows, kasRow: kasRow };
}

/**
 * Pelunasan Piutang (Belum Lunas / DP 75%) sekaligus mencatat sisa ke Kas Harian (U:AA)
 */
function lunasiNota(token, namaSheet, noNota, metodeBaru) {
  requireAuth_(token);
  const ss = getSpreadsheet_();
  const sh = ss.getSheetByName(namaSheet);
  if (!sh) throw new Error('Sheet tidak ditemukan.');
  const vals = sh.getRange('B4:S999').getValues();
  let sisa = 0;
  let customer = '';
  let updatedCount = 0;

  for (let i = 0; i < vals.length; i++) {
    const rowNo = 4 + i;
    if (String(vals[i][0]) === String(noNota)) {
      const subTotal = num_(vals[i][15]); // Kolom Q
      const metodeLama = String(vals[i][16] || ''); // Kolom R
      customer = customer || String(vals[i][2] || '');
      if (metodeLama === 'DP 75%') {
        sisa += Math.max(0, subTotal - Math.round(subTotal * 0.75));
      } else if (metodeLama.indexOf('Lunas') !== 0) {
        sisa += subTotal;
      }
      sh.getRange(rowNo, 18).setValue(metodeBaru);
      updatedCount++;
    }
  }

  let kasRow = null;
  if (sisa > 0) {
    kasRow = findFirstEmptyRow_(sh, 'U', 4, 99);
    const isCash = metodeBaru === 'Lunas Cash';
    const todayIso = Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyy-MM-dd');
    sh.getRange(kasRow, 21, 1, 7).setValues([[
      todayIso,
      isCash ? sisa : 0,
      isCash ? 0 : sisa,
      0,
      0,
      0,
      'Pelunasan ' + customer + ' (' + (isCash ? 'Cash' : 'Transfer') + ') [' + noNota + ']',
    ]]);
  }
  return { ok: true, updatedRows: updatedCount, sisaDibayar: sisa, kasRow: kasRow };
}

/**
 * Pengaturan Identitas Toko (tersimpan di tab CONFIG_TOKO)
 */
function ensureStoreConfigSheet_() {
  const ss = getSpreadsheet_();
  let sh = ss.getSheetByName('CONFIG_TOKO');
  if (!sh) {
    sh = ss.insertSheet('CONFIG_TOKO');
    sh.getRange(1, 1, 1, 2).setValues([['KEY', 'VALUE']]).setFontWeight('bold');
    const defaults = [
      ['nama', CONFIG.STORE_NAME],
      ['namaPendek', CONFIG.STORE_SHORT],
      ['subjudul', CONFIG.STORE_SUBTITLE],
      ['alamat', CONFIG.STORE_ADDRESS],
      ['telepon', CONFIG.STORE_PHONE],
      ['instagram', CONFIG.STORE_IG],
      ['tiktok', CONFIG.STORE_TIKTOK],
      ['rekeningBank', CONFIG.BANK_NAME],
      ['rekeningNama', CONFIG.BANK_OWNER],
      ['rekeningNomor', CONFIG.BANK_ACCOUNT],
      ['qrisNmid', '${store.qrisNmid || 'ID1025456533021'}'],
    ];
    sh.getRange(2, 1, defaults.length, 2).setValues(defaults);
  }
  return sh;
}

function getStoreConfig(token) {
  requireAuth_(token);
  const sh = ensureStoreConfigSheet_();
  const rows = sh.getRange(2, 1, Math.max(1, sh.getLastRow() - 1), 2).getValues();
  const cfg = {};
  rows.forEach(function(r) {
    if (r[0]) cfg[String(r[0])] = String(r[1] || '');
  });
  return { ok: true, config: cfg };
}

function saveStoreConfig(token, payload) {
  requireAuth_(token);
  const sh = ensureStoreConfigSheet_();
  const keys = Object.keys(payload || {});
  const data = keys.map(function(k) { return [k, String(payload[k] || '')]; });
  sh.getRange(2, 1, Math.max(1, sh.getLastRow() - 1), 2).clearContent();
  if (data.length > 0) {
    sh.getRange(2, 1, data.length, 2).setValues(data);
  }
  return { ok: true };
}

function updateOrderRow(token, namaSheet, sheetRow, payload) {
  requireAuth_(token);
  const ss = getSpreadsheet_();
  const sh = ss.getSheetByName(namaSheet);
  if (!sh) throw new Error('Sheet tidak ditemukan.');
  const r = Number(sheetRow);
  sh.getRange(r, 2, 1, 9).setValues([[
    payload.noNota, payload.tanggal, payload.namaCustomer, "'" + (payload.noTelepon || ''),
    payload.platform, payload.namaProduk, payload.bahan, num_(payload.panjang), num_(payload.lebar),
  ]]);
  sh.getRange(r, 11).setValue(num_(payload.jumlah));
  sh.getRange(r, 13).setValue(num_(payload.hargaSatuan));
  sh.getRange(r, 15, 1, 2).setValues([[payload.finishing || '', num_(payload.desain)]]);
  sh.getRange(r, 18, 1, 2).setValues([[payload.keterangan || payload.metodeBayar, payload.status || 'Masih Ditoko']]);
  return { ok: true, row: r };
}

/**
 * Hapus pesanan sekaligus menghapus/mengosongkan baris persis di Google Spreadsheet
 * Tanpa menggeser kolom Kas Harian, Bahan, ATK, Mesin, dan Laba Rugi!
 */
function hapusOrderRow(token, namaSheet, sheetRow) {
  requireAuth_(token);
  const ss = getSpreadsheet_();
  const sh = ss.getSheetByName(namaSheet);
  if (!sh) throw new Error('Sheet tidak ditemukan.');
  const r = Number(sheetRow);
  if (r < 4 || r > 999) throw new Error('Nomor baris tidak valid.');

  // Geser ke atas HANYA blok Penjualan Digital (B:S) agar blok lain tetap aman
  const lastRow = 999;
  sh.getRange(r, 2, 1, 18).clearContent();
  // Kembalikan rumus universal bebas #ERROR! di L, N, Q (tanpa pemisah ',' atau ';')
  sh.getRange(r, 12).setFormula('=N(I' + r + ')*N(J' + r + ')*N(K' + r + ')');
  sh.getRange(r, 14).setFormula('=(N(L' + r + ')+N(N(L' + r + ')=0)*N(K' + r + '))*N(M' + r + ')');
  sh.getRange(r, 17).setFormula('=N(N' + r + ')+N(P' + r + ')');
  return { ok: true, deletedRow: r };
}

// ==================== API: KAS HARIAN ===============================

function simpanKasHarian(token, namaSheet, payload) {
  requireAuth_(token);
  const ss = getSpreadsheet_();
  const sh = ss.getSheetByName(namaSheet) || buatSheetBulanBaru(namaSheet);
  const r = findFirstEmptyRow_(sh, 'U', 4, 99);
  sh.getRange(r, 21, 1, 7).setValues([[
    payload.tanggal,
    num_(payload.cashDigital),
    num_(payload.debitDigital),
    num_(payload.cashFc),
    num_(payload.debitFc),
    num_(payload.out),
    payload.keterangan || '',
  ]]);
  return { ok: true, row: r };
}

function hapusKasHarian(token, namaSheet, sheetRow) {
  requireAuth_(token);
  const ss = getSpreadsheet_();
  const sh = ss.getSheetByName(namaSheet);
  sh.getRange(Number(sheetRow), 21, 1, 7).clearContent();
  return { ok: true };
}

// ==================== API: PEMBELIAN BAHAN & ATK ====================

function simpanPembelian(token, namaSheet, tipe, payload) {
  requireAuth_(token);
  const ss = getSpreadsheet_();
  const sh = ss.getSheetByName(namaSheet) || buatSheetBulanBaru(namaSheet);
  const isBahan = tipe === 'bahan';
  const startCol = isBahan ? 29 : 36; // AC = 29, AJ = 36
  const colLetter = isBahan ? 'AC' : 'AJ';
  const r = findFirstEmptyRow_(sh, colLetter, 4, 99);
  const ket = (payload.supplier ? '[' + payload.supplier + '] ' : '') + (payload.keterangan || '');

  sh.getRange(r, startCol, 1, 4).setValues([[
    payload.tanggal, payload.namaBarang, num_(payload.jumlah), num_(payload.harga),
  ]]);
  sh.getRange(r, startCol + 5).setValue(ket);

  // Tambah stok otomatis di MASTER_STOK jika nama barang cocok
  updateStokOtomatis_(ss, payload.namaBarang, num_(payload.jumlah), num_(payload.harga), payload.supplier);
  return { ok: true, row: r };
}

function hapusPembelian(token, namaSheet, tipe, sheetRow) {
  requireAuth_(token);
  const ss = getSpreadsheet_();
  const sh = ss.getSheetByName(namaSheet);
  const isBahan = tipe === 'bahan';
  const startCol = isBahan ? 29 : 36;
  const r = Number(sheetRow);
  sh.getRange(r, startCol, 1, 4).clearContent();
  sh.getRange(r, startCol + 5).clearContent();
  return { ok: true };
}

// ==================== API: BEBAN TETAP LABA RUGI ====================

function updateBebanTetap(token, namaSheet, bebanList) {
  requireAuth_(token);
  const ss = getSpreadsheet_();
  const sh = ss.getSheetByName(namaSheet);
  if (!sh) throw new Error('Sheet tidak ditemukan.');
  bebanList.forEach(function(item) {
    if (item.row === 21 || item.row === 22) return; // Pertahankan rumus otomatis Perawatan & Penyusutan Mesin
    sh.getRange(item.row, 47).setValue(num_(item.jumlah));
    sh.getRange(item.row, 48).setValue(item.keterangan || '');
  });
  return { ok: true };
}

// ==================== API: MASTER MESIN, KATALOG, PELANGGAN, STOK ===

function getMasterMesin_(ss) {
  const sh = ss.getSheetByName(CONFIG.MASTER_SHEETS.MESIN);
  if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, 7).getValues().map(function(r, i) {
    return {
      row: i + 2, id: String(r[0]), namaMesin: String(r[1]), jumlah: num_(r[2]),
      harga: num_(r[3]), tanggalBeli: formatIsoDate_(r[4]), status: String(r[5]), umurEkonomisBulan: num_(r[6]),
    };
  });
}

function simpanAsetMesin(token, namaSheet, payload) {
  requireAuth_(token);
  const ss = getSpreadsheet_();
  const sh = ss.getSheetByName(CONFIG.MASTER_SHEETS.MESIN);
  if (payload.row) {
    sh.getRange(payload.row, 2, 1, 6).setValues([[
      payload.namaMesin, num_(payload.jumlah), num_(payload.harga),
      payload.tanggalBeli || '', payload.status || 'Aktif', num_(payload.umurEkonomisBulan) || 60,
    ]]);
  } else {
    sh.appendRow([
      'MSN-' + Utilities.getUuid().slice(0, 6).toUpperCase(),
      payload.namaMesin, num_(payload.jumlah), num_(payload.harga),
      payload.tanggalBeli || '', payload.status || 'Aktif', num_(payload.umurEkonomisBulan) || 60,
    ]);
  }
  const activeSh = ss.getSheetByName(namaSheet);
  if (activeSh) sinkronAsetMesinKeSheet_(activeSh);
  return { ok: true };
}

function hapusAsetMesin(token, namaSheet, row) {
  requireAuth_(token);
  const ss = getSpreadsheet_();
  const sh = ss.getSheetByName(CONFIG.MASTER_SHEETS.MESIN);
  sh.deleteRow(Number(row));
  const activeSh = ss.getSheetByName(namaSheet);
  if (activeSh) sinkronAsetMesinKeSheet_(activeSh);
  return { ok: true };
}

function getMasterKatalog_(ss) {
  const sh = ss.getSheetByName(CONFIG.MASTER_SHEETS.KATALOG);
  if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, 7).getValues().map(function(r, i) {
    return {
      row: i + 2, kode: String(r[0]), namaProduk: String(r[1]), kategori: String(r[2]),
      bahanDefault: String(r[3]), satuanHitung: String(r[4]), hargaSatuan: num_(r[5]), estimasiWaktu: String(r[6]),
    };
  });
}

function getMasterPelanggan_(ss) {
  const sh = ss.getSheetByName(CONFIG.MASTER_SHEETS.PELANGGAN);
  if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, 7).getValues().map(function(r, i) {
    return {
      row: i + 2, id: String(r[0]), nama: String(r[1]), telepon: String(r[2]),
      instansi: String(r[3]), alamat: String(r[4]), platformFavorit: String(r[5]), catatan: String(r[6]),
    };
  });
}

function tambahPelangganJikaBaru_(ss, orderHeader) {
  const sh = ss.getSheetByName(CONFIG.MASTER_SHEETS.PELANGGAN);
  if (!sh || !orderHeader.namaCustomer) return;
  const existing = sh.getLastRow() >= 2 ? sh.getRange(2, 2, sh.getLastRow() - 1, 1).getValues().flat() : [];
  const lower = existing.map(function(x) { return String(x || '').toLowerCase(); });
  if (lower.indexOf(String(orderHeader.namaCustomer).toLowerCase()) === -1) {
    sh.appendRow([
      'PLG-' + Utilities.getUuid().slice(0, 6).toUpperCase(),
      orderHeader.namaCustomer, "'" + (orderHeader.noTelepon || ''), '', '', orderHeader.platform || 'Offline Toko', '',
    ]);
  }
}

function getMasterStok_(ss) {
  const sh = ss.getSheetByName(CONFIG.MASTER_SHEETS.STOK);
  if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, 9).getValues().map(function(r, i) {
    return {
      row: i + 2, kode: String(r[0]), namaBahan: String(r[1]), kategori: String(r[2]),
      stokSaatIni: num_(r[3]), stokMinimum: num_(r[4]), satuan: String(r[5]),
      hargaBeliTerakhir: num_(r[6]), supplierUtama: String(r[7]), terakhirUpdate: formatIsoDate_(r[8]),
    };
  });
}

function updateStokOtomatis_(ss, namaBarang, qtyTambah, harga, supplier) {
  const sh = ss.getSheetByName(CONFIG.MASTER_SHEETS.STOK);
  if (!sh || sh.getLastRow() < 2) return;
  const rows = sh.getRange(2, 1, sh.getLastRow() - 1, 9).getValues();
  const target = String(namaBarang || '').trim().toLowerCase();
  for (let i = 0; i < rows.length; i++) {
    if (String(rows[i][1] || '').trim().toLowerCase() === target) {
      sh.getRange(i + 2, 4).setValue(num_(rows[i][3]) + num_(qtyTambah));
      if (harga > 0) sh.getRange(i + 2, 7).setValue(num_(harga));
      if (supplier) sh.getRange(i + 2, 8).setValue(supplier);
      sh.getRange(i + 2, 9).setValue(formatIsoDate_(new Date()));
      return;
    }
  }
}

// ============= ENDPOINT SINKRONISASI LANGSUNG (doPost) ===============

/**
 * Menerima data langsung dari Aplikasi Web Danish Printcopy via HTTP POST
 * (Content-Type: text/plain agar bebas blokir CORS preflight di browser).
 *
 * Opsional keamanan: Tambahkan Script Property bernama SYNC_KEY
 * di Project Settings > Script Properties jika ingin membatasi akses.
 */
function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function verifySyncKey_(incomingKey) {
  const expected = PropertiesService.getScriptProperties().getProperty('SYNC_KEY') || '';
  if (!expected) return true;
  return String(incomingKey || '').trim() === expected.trim();
}

function writeOrderInputRow_(sh, r, item) {
  const p = num_(item.panjang);
  const l = num_(item.lebar);
  const qty = num_(item.jumlah) || 1;
  const harga = num_(item.hargaSatuan);
  const desain = num_(item.desain);
  const noteStatus = [item.status || 'Masih Ditoko', item.statusProduksi ? 'Produksi: ' + item.statusProduksi : '']
    .filter(Boolean)
    .join(' | ');
  sh.getRange(r, 2, 1, 9).setValues([[
    item.noNota || '',
    item.tanggal || '',
    item.namaCustomer || '',
    "'" + (item.noTelepon || ''),
    item.platform || 'Offline Toko',
    item.namaProduk || '',
    item.bahan || '',
    p,
    l,
  ]]);
  sh.getRange(r, 11).setValue(qty);
  sh.getRange(r, 13).setValue(harga);
  sh.getRange(r, 15, 1, 2).setValues([[item.finishing || '', desain]]);
  sh.getRange(r, 18, 1, 2).setValues([[item.metodeBayar || '', noteStatus]]);
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse_({ ok: false, message: 'Body request kosong.' });
    }
    const body = JSON.parse(e.postData.contents);
    if (!verifySyncKey_(body.syncKey)) {
      return jsonResponse_({ ok: false, message: 'Kunci sinkronisasi (SYNC_KEY) tidak cocok.' });
    }

    const action = String(body.action || '');
    const ss = getSpreadsheet_();

    if (action === 'ping') {
      return jsonResponse_({
        ok: true,
        action: 'ping',
        spreadsheetName: ss.getName(),
        spreadsheetId: ss.getId(),
        time: new Date().toISOString(),
      });
    }

    lock.waitLock(15000);
    const sheetName = String(body.sheetName || '').trim();
    const sh = sheetName ? (ss.getSheetByName(sheetName) || buatSheetBulanBaru(sheetName)) : null;

    if (action === 'syncMonth') {
      if (!sh) return jsonResponse_({ ok: false, message: 'Nama sheet bulan tidak valid.' });

      const penjualan = Array.isArray(body.penjualan) ? body.penjualan : [];
      const kasHarian = Array.isArray(body.kasHarian) ? body.kasHarian : [];
      const pembelianBahan = Array.isArray(body.pembelianBahan) ? body.pembelianBahan : [];
      const pembelianAtk = Array.isArray(body.pembelianAtk) ? body.pembelianAtk : [];

      // Bersihkan hanya sel input (rumus di L, N, Q, AG, AN, AR, AT:AV tetap utuh)
      sh.getRange(4, 2, 996, 10).clearContent(); // B:K
      sh.getRange(4, 13, 996, 1).clearContent(); // M
      sh.getRange(4, 15, 996, 2).clearContent(); // O:P
      sh.getRange(4, 18, 996, 2).clearContent(); // R:S
      sh.getRange(4, 21, 96, 7).clearContent();  // U:AA
      sh.getRange(4, 29, 96, 4).clearContent();  // AC:AF
      sh.getRange(4, 34, 96, 1).clearContent();  // AH
      sh.getRange(4, 36, 96, 4).clearContent();  // AJ:AM
      sh.getRange(4, 41, 96, 1).clearContent();  // AO

      penjualan.slice(0, 996).forEach(function(it, idx) {
        writeOrderInputRow_(sh, 4 + idx, it);
      });

      if (kasHarian.length > 0) {
        const kasRows = kasHarian.slice(0, 96).map(function(k) {
          return [
            k.tanggal || '',
            num_(k.cashDigital),
            num_(k.debitDigital),
            num_(k.cashFc),
            num_(k.debitFc),
            num_(k.out),
            k.keterangan || '',
          ];
        });
        sh.getRange(4, 21, kasRows.length, 7).setValues(kasRows);
      }

      if (pembelianBahan.length > 0) {
        const bInput = pembelianBahan.slice(0, 96).map(function(b) {
          return [b.tanggal || '', b.namaBarang || '', num_(b.jumlah), num_(b.harga)];
        });
        const bKet = pembelianBahan.slice(0, 96).map(function(b) {
          return [(b.supplier ? '[' + b.supplier + '] ' : '') + (b.keterangan || '')];
        });
        sh.getRange(4, 29, bInput.length, 4).setValues(bInput);
        sh.getRange(4, 34, bKet.length, 1).setValues(bKet);
      }

      if (pembelianAtk.length > 0) {
        const aInput = pembelianAtk.slice(0, 96).map(function(a) {
          return [a.tanggal || '', a.namaBarang || '', num_(a.jumlah), num_(a.harga)];
        });
        const aKet = pembelianAtk.slice(0, 96).map(function(a) {
          return [(a.supplier ? '[' + a.supplier + '] ' : '') + (a.keterangan || '')];
        });
        sh.getRange(4, 36, aInput.length, 4).setValues(aInput);
        sh.getRange(4, 41, aKet.length, 1).setValues(aKet);
      }

      if (body.store && typeof body.store === 'object') {
        const cfgSh = ensureStoreConfigSheet_();
        const keys = Object.keys(body.store);
        if (keys.length > 0) {
          cfgSh.getRange(2, 1, Math.max(1, cfgSh.getLastRow() - 1), 2).clearContent();
          cfgSh.getRange(2, 1, keys.length, 2).setValues(
            keys.map(function(k) { return [k, String(body.store[k] || '')]; })
          );
        }
      }

      // Pastikan seluruh rumus bebas #ERROR! (otomatis sesuaikan pemisah locale id_ID vs en_US)
      applySheetFormulas_(sh, ss);

      return jsonResponse_({
        ok: true,
        action: 'syncMonth',
        sheetName: sh.getName(),
        syncedCounts: {
          penjualan: Math.min(penjualan.length, 996),
          kasHarian: Math.min(kasHarian.length, 96),
          pembelianBahan: Math.min(pembelianBahan.length, 96),
          pembelianAtk: Math.min(pembelianAtk.length, 96),
        },
        time: new Date().toISOString(),
      });
    }

    if (action === 'fixFormulas') {
      const count = perbaikiRumusSemuaSheet();
      return jsonResponse_({ ok: true, action: 'fixFormulas', fixedCount: count, time: new Date().toISOString() });
    }

    if (action === 'addOrders') {
      if (!sh) return jsonResponse_({ ok: false, message: 'Nama sheet bulan tidak valid.' });
      const orders = Array.isArray(body.orders) ? body.orders : [];
      orders.forEach(function(item) {
        const r = findFirstEmptyRow_(sh, 'B', 4, 999);
        writeOrderInputRow_(sh, r, item);
      });
      if (orders.length > 0) {
        tambahPelangganJikaBaru_(ss, orders[0]);
      }
      if (body.autoKas) {
        const k = body.autoKas;
        const kr = findFirstEmptyRow_(sh, 'U', 4, 99);
        sh.getRange(kr, 21, 1, 7).setValues([[
          k.tanggal || '',
          num_(k.cashDigital),
          num_(k.debitDigital),
          num_(k.cashFc),
          num_(k.debitFc),
          num_(k.out),
          k.keterangan || '',
        ]]);
      }
      return jsonResponse_({ ok: true, action: 'addOrders', sheetName: sh.getName(), time: new Date().toISOString() });
    }

    if (action === 'lunasiNota') {
      if (!sh) return jsonResponse_({ ok: false, message: 'Nama sheet bulan tidak valid.' });
      const noNota = String(body.noNota || '').trim();
      const metode = body.metode === 'Lunas Cash' ? 'Lunas Cash' : 'Lunas Transfer';
      const notaVals = sh.getRange(4, 2, 996, 1).getValues();
      const custVals = sh.getRange(4, 4, 996, 1).getValues();
      const subVals = sh.getRange(4, 17, 996, 1).getValues();
      const payVals = sh.getRange(4, 18, 996, 1).getValues();
      let sisa = 0;
      let customer = '';
      for (let i = 0; i < notaVals.length; i++) {
        if (String(notaVals[i][0] || '').trim() === noNota) {
          const oldMetode = String(payVals[i][0] || '').trim();
          const sub = num_(subVals[i][0]);
          if (oldMetode === 'Belum Lunas') sisa += sub;
          else if (oldMetode === 'DP 75%') sisa += Math.round(sub * 0.25);
          if (!customer) customer = String(custVals[i][0] || '');
          sh.getRange(4 + i, 18).setValue(metode);
        }
      }
      if (sisa > 0) {
        const kr = findFirstEmptyRow_(sh, 'U', 4, 99);
        const isCash = metode === 'Lunas Cash';
        sh.getRange(kr, 21, 1, 7).setValues([[
          formatIsoDate_(new Date()),
          isCash ? sisa : 0,
          isCash ? 0 : sisa,
          0,
          0,
          0,
          'Pelunasan ' + customer + ' (' + (isCash ? 'Cash' : 'Transfer') + ') [' + noNota + ']',
        ]]);
      }
      return jsonResponse_({ ok: true, action: 'lunasiNota', sheetName: sh.getName(), time: new Date().toISOString() });
    }

    if (action === 'addKas') {
      if (!sh) return jsonResponse_({ ok: false, message: 'Nama sheet bulan tidak valid.' });
      const rows = Array.isArray(body.rows) ? body.rows : [];
      rows.forEach(function(k) {
        const kr = findFirstEmptyRow_(sh, 'U', 4, 99);
        sh.getRange(kr, 21, 1, 7).setValues([[
          k.tanggal || '',
          num_(k.cashDigital),
          num_(k.debitDigital),
          num_(k.cashFc),
          num_(k.debitFc),
          num_(k.out),
          k.keterangan || '',
        ]]);
      });
      return jsonResponse_({ ok: true, action: 'addKas', sheetName: sh.getName(), time: new Date().toISOString() });
    }

    if (action === 'addPembelian') {
      if (!sh) return jsonResponse_({ ok: false, message: 'Nama sheet bulan tidak valid.' });
      const isBahan = body.tipe === 'bahan';
      const startCol = isBahan ? 29 : 36;
      const colLetter = isBahan ? 'AC' : 'AJ';
      const items = Array.isArray(body.items) ? body.items : [];
      items.forEach(function(item) {
        const r = findFirstEmptyRow_(sh, colLetter, 4, 99);
        const ket = (item.supplier ? '[' + item.supplier + '] ' : '') + (item.keterangan || '');
        sh.getRange(r, startCol, 1, 4).setValues([[
          item.tanggal || '', item.namaBarang || '', num_(item.jumlah), num_(item.harga),
        ]]);
        sh.getRange(r, startCol + 5).setValue(ket);
        updateStokOtomatis_(ss, item.namaBarang, num_(item.jumlah), num_(item.harga), item.supplier);
      });
      return jsonResponse_({ ok: true, action: 'addPembelian', sheetName: sh.getName(), time: new Date().toISOString() });
    }

    return jsonResponse_({ ok: false, message: 'Aksi tidak dikenali: ' + action });
  } catch (err) {
    return jsonResponse_({ ok: false, message: err && err.message ? err.message : String(err) });
  } finally {
    try { lock.releaseLock(); } catch (ignore) {}
  }
}
`;
}

export function generateLoginHtml(options: GasBundleOptions): string {
  const store = options.store || STORE_IDENTITY;
  return `<!DOCTYPE html>
<html lang="id">
<head>
  <base target="_top">
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Login Admin — ${store.namaPendek}</title>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
      background: #F5F7FA;
      color: #0F172A;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
    }
    .shell {
      width: 100%;
      max-width: 960px;
      background: #FFFFFF;
      border: 1px solid #E2E6EC;
      border-radius: 12px;
      overflow: hidden;
      display: grid;
      grid-template-columns: 1.15fr 1fr;
    }
    @media (max-width: 760px) { .shell { grid-template-columns: 1fr; } }
    .brand {
      background: #0F172A;
      color: #F8FAFC;
      padding: 44px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 32px;
    }
    .brand h1 { font-size: 24px; font-weight: 700; line-height: 1.3; margin-bottom: 6px; }
    .brand .sub { font-size: 13px; color: #94A3B8; }
    .info { display: flex; flex-direction: column; gap: 12px; font-size: 13px; color: #CBD5E1; border-top: 1px solid #1E293B; padding-top: 24px; }
    .info strong { color: #FFFFFF; font-weight: 600; display: block; font-size: 11px; letter-spacing: 0.04em; color: #94A3B8; margin-bottom: 2px; }
    .bank { background: #1E293B; padding: 14px 16px; border-radius: 8px; border: 1px solid #334155; }
    .bank .num { font-family: 'Plus Jakarta Sans', system-ui, sans-serif; font-variant-numeric: tabular-nums; font-size: 16px; color: #FFFFFF; font-weight: 600; letter-spacing: 0.04em; margin-top: 4px; }
    .form-wrap { padding: 44px; display: flex; flex-direction: column; justify-content: center; }
    .form-wrap h2 { font-size: 20px; font-weight: 700; margin-bottom: 6px; }
    .form-wrap p { font-size: 13px; color: #64748B; margin-bottom: 24px; }
    label { display: block; font-size: 12px; font-weight: 600; color: #334155; margin-bottom: 6px; }
    input {
      width: 100%; padding: 10px 12px; border: 1px solid #CBD5E1; border-radius: 8px;
      font-size: 14px; margin-bottom: 16px; outline: none;
    }
    input:focus { border-color: #1E56A0; }
    button {
      width: 100%; padding: 11px 16px; background: #1E56A0; color: #FFFFFF;
      border: none; border-radius: 8px; font-size: 14px; font-weight: 600; cursor: pointer;
    }
    button:hover { background: #163F77; }
    button:disabled { opacity: 0.6; cursor: wait; }
    .err { color: #B91C1C; font-size: 12px; margin-bottom: 12px; display: none; }
    .note { margin-top: 16px; font-size: 12px; color: #64748B; border-top: 1px solid #E2E6EC; padding-top: 12px; }
  </style>
</head>
<body>
  <div class="shell">
    <div class="brand">
      <div>
        <h1><?= store.STORE_NAME ?></h1>
        <div class="sub"><?= store.STORE_SUBTITLE ?></div>
      </div>
      <div class="info">
        <div>
          <strong>Alamat</strong>
          <span><?= store.STORE_ADDRESS ?></span>
        </div>
        <div>
          <strong>Telp. / WhatsApp</strong>
          <span><?= store.STORE_PHONE ?></span>
        </div>
        <div>
          <strong>Media Sosial</strong>
          <span>Instagram <?= store.STORE_IG ?> | TikTok <?= store.STORE_TIKTOK ?></span>
        </div>
        <div class="bank">
          <strong>Info Rekening Pembayaran</strong>
          <div><?= store.BANK_OWNER ?> — <?= store.BANK_NAME ?></div>
          <div class="num"><?= store.BANK_ACCOUNT ?></div>
        </div>
      </div>
    </div>
    <div class="form-wrap">
      <h2>Login Admin</h2>
      <p>Masuk untuk mengelola pembukuan harian, laporan laba rugi, stok, dan aset mesin.</p>
      <div id="errBox" class="err"></div>
      <form id="loginForm">
        <label for="username">Username</label>
        <input id="username" type="text" required autocomplete="username" placeholder="admin">
        <label for="password">Password</label>
        <input id="password" type="password" required autocomplete="current-password" placeholder="Masukkan password">
        <button type="submit" id="btnSubmit">Masuk ke Pembukuan</button>
      </form>
      <div class="note">
        Akun awal: <code><?= store.DEFAULT_ADMIN_USER ?></code> / <code>danish123</code>. Segera ubah password di menu Pengaturan setelah login.
      </div>
    </div>
  </div>
  <script>
    const BASE_URL = '<?= webAppUrl ?>';
    document.getElementById('loginForm').addEventListener('submit', function(e) {
      e.preventDefault();
      const btn = document.getElementById('btnSubmit');
      const err = document.getElementById('errBox');
      err.style.display = 'none';
      btn.disabled = true;
      btn.textContent = 'Memverifikasi...';

      const u = document.getElementById('username').value.trim();
      const p = document.getElementById('password').value;

      google.script.run
        .withSuccessHandler(function(res) {
          if (res && res.ok) {
            window.top.location.href = BASE_URL + '?page=app&token=' + encodeURIComponent(res.token);
          } else {
            err.textContent = (res && res.message) || 'Login gagal.';
            err.style.display = 'block';
            btn.disabled = false;
            btn.textContent = 'Masuk ke Pembukuan';
          }
        })
        .withFailureHandler(function(error) {
          err.textContent = 'Terjadi kesalahan: ' + error.message;
          err.style.display = 'block';
          btn.disabled = false;
          btn.textContent = 'Masuk ke Pembukuan';
        })
        .loginAdmin(u, p);
    });
  </script>
</body>
</html>`;
}

export function generateIndexHtml(options: GasBundleOptions): string {
  const store = options.store || STORE_IDENTITY;
  return `<!DOCTYPE html>
<html lang="id">
<head>
  <base target="_top">
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${store.nama}</title>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
  <script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.3/dist/chart.umd.min.js"></script>
  <style>
    :root { --ink:#0F172A; --muted:#64748B; --line:#E2E6EC; --bg:#F5F7FA; --brand:#1E56A0; --ok:#15803D; --warn:#B45309; --bad:#B91C1C; }
    * { box-sizing:border-box; margin:0; padding:0; }
    body { font-family:'Plus Jakarta Sans',system-ui,sans-serif; background:var(--bg); color:var(--ink); display:flex; min-height:100vh; }
    aside { width:260px; background:#0F172A; color:#E2E8F0; padding:20px 16px; display:flex; flex-direction:column; flex-shrink:0; }
    aside .title { font-size:15px; font-weight:700; color:#FFF; }
    aside .sub { font-size:11px; color:#94A3B8; margin-top:2px; }
    aside .addr { font-size:11px; color:#94A3B8; margin-top:10px; padding-bottom:14px; border-bottom:1px solid #1E293B; line-height:1.45; }
    nav { margin-top:14px; display:flex; flex-direction:column; gap:2px; flex:1; }
    nav button { text-align:left; background:transparent; border:none; color:#CBD5E1; padding:9px 12px; border-radius:6px; font-size:13px; cursor:pointer; }
    nav button:hover, nav button.active { background:#1E293B; color:#FFF; font-weight:600; }
    main { flex:1; padding:24px 28px; min-width:0; }
    .topbar { display:flex; justify-content:space-between; align-items:center; gap:12px; margin-bottom:20px; flex-wrap:wrap; }
    .topbar h1 { font-size:20px; font-weight:700; }
    .btn { padding:8px 14px; border-radius:7px; border:1px solid var(--line); background:#FFF; color:var(--ink); font-size:13px; font-weight:600; cursor:pointer; }
    .btn-primary { background:var(--brand); color:#FFF; border-color:var(--brand); }
    .grid-kpi { display:grid; grid-template-columns:repeat(4,1fr); gap:14px; margin-bottom:20px; }
    .card { background:#FFF; border:1px solid var(--line); border-radius:10px; padding:18px; }
    .kpi-label { font-size:12px; color:var(--muted); margin-bottom:6px; }
    .kpi-val { font-size:22px; font-weight:700; font-family:'Plus Jakarta Sans',system-ui,sans-serif; font-variant-numeric:tabular-nums; }
    table { width:100%; border-collapse:collapse; font-size:12px; }
    th, td { padding:9px 10px; border-bottom:1px solid var(--line); text-align:left; }
    th { font-size:11px; color:var(--muted); font-weight:600; background:#F8FAFC; }
    .num { text-align:right; font-family:'Plus Jakarta Sans',system-ui,sans-serif; font-variant-numeric:tabular-nums; }
    .form-grid { display:grid; grid-template-columns:repeat(4,1fr); gap:10px; margin-bottom:12px; }
    input, select { width:100%; padding:8px 10px; border:1px solid #CBD5E1; border-radius:6px; font-size:12px; }
    .section { display:none; }
    .section.active { display:block; }
    .bank-box { font-size:11px; background:#1E293B; padding:10px; border-radius:8px; margin-top:12px; color:#CBD5E1; }
    @media print { aside, .no-print { display:none !important; } main { padding:0; } }
    @media (max-width:900px) { .grid-kpi { grid-template-columns:repeat(2,1fr); } .form-grid { grid-template-columns:1fr 1fr; } }
  </style>
</head>
<body>
  <aside>
    <div>
      <div class="title"><?= store.STORE_SHORT ?></div>
      <div class="sub"><?= store.STORE_SUBTITLE ?></div>
      <div class="addr">
        <?= store.STORE_ADDRESS ?><br>
        WA: <?= store.STORE_PHONE ?><br>
        IG <?= store.STORE_IG ?> | TikTok <?= store.STORE_TIKTOK ?>
      </div>
    </div>
    <nav id="navMenu">
      <button class="active" data-tab="dashboard">Dashboard</button>
      <button data-tab="penjualan">Penjualan Digital</button>
      <button data-tab="kas">Kas Harian</button>
      <button data-tab="bahan">Pembelian Bahan</button>
      <button data-tab="atk">Pembelian ATK</button>
      <button data-tab="mesin">Aset Mesin (25 Unit)</button>
      <button data-tab="labarugi">Laporan Laba Rugi</button>
      <button data-tab="katalog">Katalog Produk</button>
      <button data-tab="pelanggan">Data Pelanggan</button>
      <button data-tab="stok">Stok Bahan</button>
    </nav>
    <div class="bank-box">
      <div style="color:#94A3B8;font-size:10px;">REKENING PEMBAYARAN</div>
      <strong style="color:#FFF;"><?= store.BANK_OWNER ?></strong><br>
      <?= store.BANK_NAME ?> <?= store.BANK_ACCOUNT ?>
    </div>
    <button class="btn" style="margin-top:10px;" onclick="logout()">Keluar</button>
  </aside>

  <main>
    <div class="topbar no-print">
      <h1 id="pageTitle">Dashboard Keuangan</h1>
      <div style="display:flex;gap:8px;align-items:center;">
        <select id="sheetSelector" style="width:auto;" onchange="loadData()"></select>
        <button class="btn" onclick="tambahBulanBaru()">+ Bulan Baru</button>
        <button class="btn btn-primary" onclick="loadData()">Muat Ulang</button>
      </div>
    </div>

    <div id="tab-dashboard" class="section active">
      <div class="grid-kpi">
        <div class="card"><div class="kpi-label">Total Pendapatan</div><div class="kpi-val" id="kpiRev">Rp0</div></div>
        <div class="card"><div class="kpi-label">Total HPP &amp; Beban</div><div class="kpi-val" id="kpiExp">Rp0</div></div>
        <div class="card"><div class="kpi-label">Laba Bersih</div><div class="kpi-val" id="kpiNet">Rp0</div></div>
        <div class="card"><div class="kpi-label">Total Order</div><div class="kpi-val" id="kpiOrd">0</div></div>
      </div>
      <div class="card">
        <h3 style="margin-bottom:12px;font-size:14px;">Ringkasan Pendapatan vs HPP &amp; Beban</h3>
        <canvas id="chartMain" height="90"></canvas>
      </div>
    </div>

    <div id="tab-penjualan" class="section">
      <div class="card" style="margin-bottom:16px;">
        <h3 style="font-size:14px;margin-bottom:12px;">Input Transaksi Penjualan Digital</h3>
        <div class="form-grid">
          <input id="pjNota" placeholder="No. Nota">
          <input id="pjTgl" type="date">
          <input id="pjCust" placeholder="Nama Customer">
          <input id="pjTelp" placeholder="No. Telepon / WA">
          <select id="pjPlat"><option>Offline Toko</option><option>Whatsapp</option><option>Inaproc</option><option>Toko Ladang</option></select>
          <input id="pjProd" placeholder="Nama Produk">
          <input id="pjBahan" placeholder="Jenis Bahan">
          <input id="pjP" type="number" step="0.01" placeholder="Panjang (m)">
          <input id="pjL" type="number" step="0.01" placeholder="Lebar (m)">
          <input id="pjQty" type="number" value="1" placeholder="Qty">
          <input id="pjHarga" type="number" placeholder="Harga Satuan">
          <input id="pjFin" placeholder="Finishing">
          <input id="pjDesain" type="number" value="0" placeholder="Biaya Desain">
          <select id="pjBayar"><option>Lunas Cash</option><option>Lunas Transfer</option><option>Belum Lunas</option><option>DP 75%</option></select>
          <select id="pjStatus"><option>Masih Ditoko</option><option>Sudah Diambil</option><option>Sudah Dikirim</option></select>
          <button class="btn btn-primary" onclick="simpanPenjualan()">Simpan Order</button>
        </div>
      </div>
      <div class="card" style="overflow:auto;">
        <table>
          <thead><tr><th>No. Nota</th><th>Tanggal</th><th>Customer</th><th>Produk</th><th>m²</th><th class="num">Sub Total</th><th>Bayar</th><th>Status</th><th>Aksi</th></tr></thead>
          <tbody id="tblPenjualan"></tbody>
        </table>
      </div>
    </div>

    <div id="tab-kas" class="section">
      <div class="card" style="margin-bottom:16px;">
        <h3 style="font-size:14px;margin-bottom:12px;">Input Kas Harian</h3>
        <div class="form-grid">
          <input id="kTgl" type="date">
          <input id="kCD" type="number" placeholder="Cash Digital">
          <input id="kDD" type="number" placeholder="Debit Digital">
          <input id="kCF" type="number" placeholder="Cash Fotocopy">
          <input id="kDF" type="number" placeholder="Debit Fotocopy">
          <input id="kOut" type="number" placeholder="OUT / Pengeluaran">
          <input id="kKet" placeholder="Keterangan">
          <button class="btn btn-primary" onclick="simpanKas()">Simpan Kas</button>
        </div>
      </div>
      <div class="card" style="overflow:auto;">
        <table>
          <thead><tr><th>Tanggal</th><th class="num">Cash Digital</th><th class="num">Debit Digital</th><th class="num">Cash FC</th><th class="num">Debit FC</th><th class="num">OUT</th><th>Keterangan</th></tr></thead>
          <tbody id="tblKas"></tbody>
        </table>
      </div>
    </div>

    <div id="tab-bahan" class="section"><div class="card" id="boxBahan"></div></div>
    <div id="tab-atk" class="section"><div class="card" id="boxAtk"></div></div>
    <div id="tab-mesin" class="section"><div class="card" id="boxMesin"></div></div>
    <div id="tab-labarugi" class="section"><div class="card" id="boxLabaRugi"></div></div>
    <div id="tab-katalog" class="section"><div class="card" id="boxKatalog"></div></div>
    <div id="tab-pelanggan" class="section"><div class="card" id="boxPelanggan"></div></div>
    <div id="tab-stok" class="section"><div class="card" id="boxStok"></div></div>
  </main>

  <script>
    const TOKEN = '<?= token ?>';
    const BASE_URL = '<?= webAppUrl ?>';
    let STATE = null;
    let chartInst = null;

    const rp = n => (n < 0 ? '-Rp' : 'Rp') + Math.abs(Math.round(n || 0)).toLocaleString('id-ID');
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

    document.querySelectorAll('#navMenu button').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#navMenu button').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
        btn.classList.add('active');
        document.getElementById('tab-' + btn.dataset.tab).classList.add('active');
        document.getElementById('pageTitle').textContent = btn.textContent;
      });
    });

    function init() {
      const today = new Date().toISOString().slice(0,10);
      document.getElementById('pjTgl').value = today;
      document.getElementById('kTgl').value = today;
      google.script.run.withSuccessHandler(list => {
        const sel = document.getElementById('sheetSelector');
        sel.innerHTML = list.map(n => '<option value="' + esc(n) + '">' + esc(n) + '</option>').join('');
        if (list.length) sel.value = list[list.length - 1];
        loadData();
      }).getDaftarSheetBulan(TOKEN);
    }

    function loadData() {
      const sheetName = document.getElementById('sheetSelector').value;
      google.script.run
        .withSuccessHandler(data => { STATE = data; renderAll(); })
        .withFailureHandler(err => {
          if (String(err.message).includes('SESSION_EXPIRED')) window.top.location.href = BASE_URL;
          else alert(err.message);
        })
        .getAllDataBulan(TOKEN, sheetName);
    }

    function renderAll() {
      if (!STATE) return;
      const rev = STATE.kasHarian.reduce((a,k) => a + k.cashDigital + k.debitDigital + k.cashFc + k.debitFc, 0);
      const out = STATE.kasHarian.reduce((a,k) => a + k.out, 0);
      const hppBahan = STATE.pembelianBahan.reduce((a,x) => a + x.total, 0);
      const hppAtk = STATE.pembelianAtk.reduce((a,x) => a + x.total, 0);
      const totalAset = STATE.asetMesin.reduce((a,m) => a + m.harga, 0);
      const perawatan = Math.round(totalAset * 0.005);
      const penyusutan = Math.round(totalAset * 0.015);
      const beban = STATE.bebanTetap.reduce((a,b,idx) => a + (idx === 2 ? perawatan : idx === 3 ? penyusutan : b.jumlah), 0) + out;
      const labaBersih = rev - (hppBahan + hppAtk) - beban;

      document.getElementById('kpiRev').textContent = rp(rev);
      document.getElementById('kpiExp').textContent = rp(hppBahan + hppAtk + beban);
      document.getElementById('kpiNet').textContent = rp(labaBersih);
      document.getElementById('kpiOrd').textContent = STATE.penjualan.length;

      if (chartInst) chartInst.destroy();
      chartInst = new Chart(document.getElementById('chartMain'), {
        type: 'bar',
        data: {
          labels: ['Pendapatan', 'HPP Bahan & ATK', 'Total Beban', 'Laba Bersih'],
          datasets: [{ label: STATE.sheetName, data: [rev, hppBahan + hppAtk, beban, labaBersih], backgroundColor: ['#1E56A0', '#B45309', '#64748B', labaBersih >= 0 ? '#15803D' : '#B91C1C'] }]
        },
        options: { responsive: true, plugins: { legend: { display: false } } }
      });

      document.getElementById('tblPenjualan').innerHTML = STATE.penjualan.map(p =>
        '<tr><td>' + esc(p.noNota) + '</td><td>' + esc(p.tanggal) + '</td><td>' + esc(p.namaCustomer) + '</td><td>' + esc(p.namaProduk) + '</td><td class="num">' + p.totalM2.toFixed(2) + '</td><td class="num">' + rp(p.subTotal) + '</td><td>' + esc(p.keterangan) + '</td><td>' + esc(p.status) + '</td><td><button class="btn" onclick="hapusOrder(' + p.sheetRow + ')">Hapus</button></td></tr>'
      ).join('') || '<tr><td colspan="9" style="color:#64748B;text-align:center;padding:20px;">Belum ada transaksi pada sheet ini.</td></tr>';

      document.getElementById('tblKas').innerHTML = STATE.kasHarian.map(k =>
        '<tr><td>' + esc(k.tanggal) + '</td><td class="num">' + rp(k.cashDigital) + '</td><td class="num">' + rp(k.debitDigital) + '</td><td class="num">' + rp(k.cashFc) + '</td><td class="num">' + rp(k.debitFc) + '</td><td class="num">' + rp(k.out) + '</td><td>' + esc(k.keterangan) + '</td></tr>'
      ).join('');

      document.getElementById('boxMesin').innerHTML = '<h3 style="margin-bottom:10px;">Aset Mesin (' + STATE.asetMesin.length + ' unit — Total ' + rp(totalAset) + ')</h3><table><thead><tr><th>Unit Mesin</th><th class="num">Nilai</th><th>Status</th></tr></thead><tbody>' +
        STATE.asetMesin.map(m => '<tr><td>' + esc(m.namaMesin) + '</td><td class="num">' + rp(m.harga) + '</td><td>' + esc(m.status) + '</td></tr>').join('') + '</tbody></table>';

      document.getElementById('boxLabaRugi').innerHTML = '<h3 style="margin-bottom:10px;">Laporan Laba Rugi — ' + esc(STATE.sheetName) + '</h3><table>' +
        '<tr><td>Total Pendapatan Kotor</td><td class="num">' + rp(rev) + '</td></tr>' +
        '<tr><td>Total HPP (Bahan + ATK)</td><td class="num">' + rp(hppBahan + hppAtk) + '</td></tr>' +
        '<tr><td><strong>Laba Kotor</strong></td><td class="num"><strong>' + rp(rev - hppBahan - hppAtk) + '</strong></td></tr>' +
        '<tr><td>Total Beban Operasional (incl. Perawatan &amp; Penyusutan)</td><td class="num">' + rp(beban) + '</td></tr>' +
        '<tr><td><strong>Laba Bersih</strong></td><td class="num"><strong>' + rp(labaBersih) + '</strong></td></tr></table>';

      document.getElementById('boxBahan').innerHTML = '<h3 style="margin-bottom:10px;">Pembelian Bahan Digital Printing</h3><table><thead><tr><th>Tanggal</th><th>Barang</th><th class="num">Qty</th><th class="num">Total</th><th>Keterangan</th></tr></thead><tbody>' +
        STATE.pembelianBahan.map(x => '<tr><td>' + esc(x.tanggal) + '</td><td>' + esc(x.namaBarang) + '</td><td class="num">' + x.jumlah + '</td><td class="num">' + rp(x.total) + '</td><td>' + esc(x.keterangan) + '</td></tr>').join('') + '</tbody></table>';

      document.getElementById('boxAtk').innerHTML = '<h3 style="margin-bottom:10px;">Pembelian ATK</h3><table><thead><tr><th>Tanggal</th><th>Barang</th><th class="num">Qty</th><th class="num">Total</th><th>Keterangan</th></tr></thead><tbody>' +
        STATE.pembelianAtk.map(x => '<tr><td>' + esc(x.tanggal) + '</td><td>' + esc(x.namaBarang) + '</td><td class="num">' + x.jumlah + '</td><td class="num">' + rp(x.total) + '</td><td>' + esc(x.keterangan) + '</td></tr>').join('') + '</tbody></table>';

      document.getElementById('boxKatalog').innerHTML = '<h3 style="margin-bottom:10px;">Katalog Produk</h3><table><thead><tr><th>Kode</th><th>Produk</th><th>Bahan</th><th class="num">Harga</th></tr></thead><tbody>' +
        STATE.katalog.map(x => '<tr><td>' + esc(x.kode) + '</td><td>' + esc(x.namaProduk) + '</td><td>' + esc(x.bahanDefault) + '</td><td class="num">' + rp(x.hargaSatuan) + '</td></tr>').join('') + '</tbody></table>';

      document.getElementById('boxPelanggan').innerHTML = '<h3 style="margin-bottom:10px;">Data Pelanggan</h3><table><thead><tr><th>Nama</th><th>Telepon</th><th>Platform</th></tr></thead><tbody>' +
        STATE.pelanggan.map(x => '<tr><td>' + esc(x.nama) + '</td><td>' + esc(x.telepon) + '</td><td>' + esc(x.platformFavorit) + '</td></tr>').join('') + '</tbody></table>';

      document.getElementById('boxStok').innerHTML = '<h3 style="margin-bottom:10px;">Stok Bahan &amp; ATK</h3><table><thead><tr><th>Bahan</th><th class="num">Stok</th><th class="num">Min</th><th>Status</th></tr></thead><tbody>' +
        STATE.stok.map(x => '<tr><td>' + esc(x.namaBahan) + '</td><td class="num">' + x.stokSaatIni + ' ' + esc(x.satuan) + '</td><td class="num">' + x.stokMinimum + '</td><td style="color:' + (x.stokSaatIni <= x.stokMinimum ? '#B91C1C' : '#15803D') + ';">' + (x.stokSaatIni <= x.stokMinimum ? 'Menipis' : 'Aman') + '</td></tr>').join('') + '</tbody></table>';
    }

    function simpanPenjualan() {
      const sheetName = document.getElementById('sheetSelector').value;
      const header = {
        noNota: document.getElementById('pjNota').value || 'DP-' + Date.now().toString().slice(-5),
        tanggal: document.getElementById('pjTgl').value,
        namaCustomer: document.getElementById('pjCust').value,
        noTelepon: document.getElementById('pjTelp').value,
        platform: document.getElementById('pjPlat').value,
        metodeBayar: document.getElementById('pjBayar').value,
        status: document.getElementById('pjStatus').value,
      };
      const items = [{
        namaProduk: document.getElementById('pjProd').value,
        bahan: document.getElementById('pjBahan').value,
        panjang: Number(document.getElementById('pjP').value) || 0,
        lebar: Number(document.getElementById('pjL').value) || 0,
        jumlah: Number(document.getElementById('pjQty').value) || 1,
        hargaSatuan: Number(document.getElementById('pjHarga').value) || 0,
        finishing: document.getElementById('pjFin').value,
        desain: Number(document.getElementById('pjDesain').value) || 0,
      }];
      google.script.run.withSuccessHandler(() => loadData()).simpanOrderMultiItem(TOKEN, sheetName, header, items);
    }

    function hapusOrder(row) {
      if (!confirm('Hapus pesanan di baris ' + row + ' dari Google Sheet?')) return;
      const sheetName = document.getElementById('sheetSelector').value;
      google.script.run.withSuccessHandler(() => loadData()).hapusOrderRow(TOKEN, sheetName, row);
    }

    function simpanKas() {
      const sheetName = document.getElementById('sheetSelector').value;
      const payload = {
        tanggal: document.getElementById('kTgl').value,
        cashDigital: Number(document.getElementById('kCD').value) || 0,
        debitDigital: Number(document.getElementById('kDD').value) || 0,
        cashFc: Number(document.getElementById('kCF').value) || 0,
        debitFc: Number(document.getElementById('kDF').value) || 0,
        out: Number(document.getElementById('kOut').value) || 0,
        keterangan: document.getElementById('kKet').value,
      };
      google.script.run.withSuccessHandler(() => loadData()).simpanKasHarian(TOKEN, sheetName, payload);
    }

    function tambahBulanBaru() {
      const nama = prompt('Nama tab bulan baru (contoh: JANUARI 2027):');
      if (!nama) return;
      google.script.run.withSuccessHandler(() => init()).buatSheetBulanBaru(nama);
    }

    function logout() {
      google.script.run.withSuccessHandler(() => { window.top.location.href = BASE_URL; }).logoutAdmin(TOKEN);
    }

    init();
  </script>
</body>
</html>`;
}
