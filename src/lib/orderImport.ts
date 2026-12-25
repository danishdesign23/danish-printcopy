import * as XLSX from 'xlsx';
import { calcOrderMetrics, exportToCsv } from './formulas';
import {
  isPaidOrderStatus,
  LIMITS,
  PLATFORMS,
  type OrderInput,
  type OrderRecord,
  type OrderStatus,
  type PaymentMethod,
  type PickupStatus,
  type Platform,
  type ProductionStatus,
} from './types';

export const IMPORT_YEARS = ['2021', '2022', '2023', '2024', '2025', '2026'] as const;
export type ImportYear = (typeof IMPORT_YEARS)[number];

export interface ParsedImportRow {
  rowNumber: number;
  tanggal: string;
  year: string;
  noNota: string;
  input: OrderInput;
  subTotal: number;
  statusWarning?: string;
  skipReason?: 'outside_year' | 'invalid_date' | 'duplicate_nota' | 'missing_product';
  isDuplicateNota: boolean;
}

export interface ParsedImportResult {
  fileName: string;
  sheetName: string;
  totalRawRows: number;
  rows: ParsedImportRow[];
  detectedColumns: string[];
}

const MONTH_MAP: Record<string, string> = {
  jan: '01',
  januari: '01',
  january: '01',
  feb: '02',
  februari: '02',
  february: '02',
  mar: '03',
  maret: '03',
  march: '03',
  apr: '04',
  april: '04',
  mei: '05',
  may: '05',
  jun: '06',
  juni: '06',
  june: '06',
  jul: '07',
  juli: '07',
  july: '07',
  agu: '08',
  ags: '08',
  agustus: '08',
  aug: '08',
  august: '08',
  sep: '09',
  sept: '09',
  september: '09',
  okt: '10',
  oktober: '10',
  oct: '10',
  october: '10',
  nov: '11',
  nop: '11',
  november: '11',
  des: '12',
  desember: '12',
  dec: '12',
  december: '12',
};

function normalizeHeader(h: string): string {
  return String(h || '')
    .toLowerCase()
    .replace(/²/g, '2')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function isValidYmd(y: number, m: number, d: number): boolean {
  if (y < 1990 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function parseFlexibleDate(raw: unknown): string {
  if (raw === null || raw === undefined || raw === '') return '';

  // JS Date object (when SheetJS cellDates: true)
  if (raw instanceof Date && !Number.isNaN(raw.getTime())) {
    const y = raw.getFullYear();
    const m = raw.getMonth() + 1;
    const d = raw.getDate();
    return isValidYmd(y, m, d) ? `${y}-${pad2(m)}-${pad2(d)}` : '';
  }

  // Excel serial date number
  if (typeof raw === 'number' && raw > 20000 && raw < 80000) {
    const parsed = XLSX.SSF.parse_date_code(raw);
    if (parsed && isValidYmd(parsed.y, parsed.m, parsed.d)) {
      return `${parsed.y}-${pad2(parsed.m)}-${pad2(parsed.d)}`;
    }
  }

  const s = String(raw).trim();
  if (!s) return '';

  // Numeric string Excel serial
  if (/^\d{5}(\.\d+)?$/.test(s)) {
    const num = Number(s);
    if (num > 20000 && num < 80000) {
      const parsed = XLSX.SSF.parse_date_code(num);
      if (parsed && isValidYmd(parsed.y, parsed.m, parsed.d)) {
        return `${parsed.y}-${pad2(parsed.m)}-${pad2(parsed.d)}`;
      }
    }
  }

  // YYYY-MM-DD or YYYY/MM/DD
  let match = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/.exec(s);
  if (match) {
    const y = Number(match[1]);
    const m = Number(match[2]);
    const d = Number(match[3]);
    return isValidYmd(y, m, d) ? `${y}-${pad2(m)}-${pad2(d)}` : '';
  }

  // DD/MM/YYYY or DD-MM-YYYY (Indonesian default)
  match = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/.exec(s);
  if (match) {
    let d = Number(match[1]);
    let m = Number(match[2]);
    const y = Number(match[3]);
    // Swap if unmistakably MM/DD/YYYY (second number > 12)
    if (m > 12 && d <= 12) {
      const tmp = d;
      d = m;
      m = tmp;
    }
    return isValidYmd(y, m, d) ? `${y}-${pad2(m)}-${pad2(d)}` : '';
  }

  // DD/MM/YY
  match = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2})$/.exec(s);
  if (match) {
    const d = Number(match[1]);
    const m = Number(match[2]);
    const y = 2000 + Number(match[3]);
    return isValidYmd(y, m, d) ? `${y}-${pad2(m)}-${pad2(d)}` : '';
  }

  // DD MMM YYYY (e.g. "12 Jan 2024", "5 Mei 2023")
  match = /^(\d{1,2})\s+([a-zA-Z]+)\s+(\d{4})$/.exec(s);
  if (match) {
    const d = Number(match[1]);
    const monStr = MONTH_MAP[match[2].toLowerCase()];
    const y = Number(match[3]);
    if (monStr) {
      const m = Number(monStr);
      return isValidYmd(y, m, d) ? `${y}-${pad2(m)}-${pad2(d)}` : '';
    }
  }

  return '';
}

export function parseFlexibleNumber(raw: unknown): number {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? raw : 0;
  }
  if (raw === null || raw === undefined) return 0;
  let s = String(raw).trim();
  if (!s) return 0;

  // Strip currency label & spaces
  s = s.replace(/rp\.?/gi, '').replace(/\s+/g, '');

  const hasComma = s.includes(',');
  const hasDot = s.includes('.');

  if (hasComma && hasDot) {
    // Whichever appears last is the decimal separator
    if (s.lastIndexOf(',') > s.lastIndexOf('.')) {
      s = s.replace(/\./g, '').replace(',', '.');
    } else {
      s = s.replace(/,/g, '');
    }
  } else if (hasDot && !hasComma) {
    // If pattern looks like Indonesian thousands (e.g. 1.500.000 or 25.000), remove dots
    if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) {
      s = s.replace(/\./g, '');
    }
  } else if (hasComma && !hasDot) {
    // If pattern looks like thousands (e.g. 1,500,000 or 25,000), remove commas; otherwise decimal comma
    if (/^-?\d{1,3}(,\d{3})+$/.test(s)) {
      s = s.replace(/,/g, '');
    } else {
      s = s.replace(',', '.');
    }
  }

  const num = Number(s);
  return Number.isFinite(num) ? num : 0;
}

function mapPlatform(raw: string): Platform {
  const s = raw.trim().toLowerCase();
  if (!s) return 'Offline';
  const exact = PLATFORMS.find((p) => p.toLowerCase() === s);
  if (exact) return exact;
  if (s.includes('wa') || s.includes('whats')) return 'WhatsApp';
  if (s.includes('ig') || s.includes('insta')) return 'Instagram';
  if (s.includes('tokped') || s.includes('tokopedia')) return 'Tokopedia';
  if (s.includes('shopee')) return 'Shopee';
  if (s.includes('off') || s.includes('toko') || s.includes('walk')) return 'Offline';
  return 'Lainnya';
}

function mapStatus(raw: string): OrderStatus {
  const s = raw.trim().toLowerCase();
  if (!s) return 'Lunas Cash';
  if (s === 'lunas cash' || s === 'cash' || s === 'tunai') return 'Lunas Cash';
  if (
    s === 'lunas transfer' ||
    s.includes('transfer') ||
    s.includes('qris') ||
    s.includes('debit') ||
    s.includes('tf')
  ) {
    return 'Lunas Transfer';
  }
  if (s.includes('lunas') || s === 'paid' || s === 'selesai') return 'Lunas Cash';
  if (s.includes('dp')) return 'DP 75%';
  if (
    s.includes('belum') ||
    s.includes('pending') ||
    s.includes('utang') ||
    s.includes('piutang') ||
    s.includes('proses')
  ) {
    return 'Belum Lunas';
  }
  return 'Belum Lunas';
}

function mapPickupStatus(raw: string): PickupStatus {
  const s = raw.trim().toLowerCase();
  if (s.includes('kirim')) return 'Sudah Dikirim';
  if (s.includes('ambil') || s.includes('selesai')) return 'Sudah Diambil';
  return 'Masih Ditoko';
}

function mapProductionStatus(raw: string, pickup: PickupStatus): ProductionStatus {
  const s = raw.trim().toLowerCase();
  if (s.includes('selesai') || s.includes('done')) return 'Selesai';
  if (s.includes('siap')) return 'Siap Ambil';
  if (s.includes('finish')) return 'Finishing';
  if (s.includes('cetak') || s.includes('print')) return 'Cetak';
  if (s.includes('desain') || s.includes('design')) return 'Desain';
  if (s.includes('antre') || s.includes('antri')) return 'Antre';
  if (pickup === 'Sudah Diambil' || pickup === 'Sudah Dikirim') return 'Selesai';
  return 'Antre';
}

function mapPaymentMethod(status: OrderStatus): PaymentMethod {
  if (status === 'Lunas Transfer') return 'debit_dig';
  if (status === 'Lunas Cash' || status === 'DP 75%') return 'cash_dig';
  return 'none';
}

type FieldKey =
  | 'noNota'
  | 'tanggal'
  | 'namaCustomer'
  | 'noTelepon'
  | 'platform'
  | 'namaProduk'
  | 'bahan'
  | 'panjang'
  | 'lebar'
  | 'jumlah'
  | 'harga'
  | 'total'
  | 'finishing'
  | 'desain'
  | 'subTotal'
  | 'keterangan'
  | 'status'
  | 'statusBarang'
  | 'statusProduksi'
  | 'deadline'
  | 'jumlahBayar';

const HEADER_ALIASES: Record<FieldKey, string[]> = {
  noNota: ['no nota', 'nonota', 'nota', 'no invoice', 'invoice', 'nomor nota', 'kode nota', 'no'],
  tanggal: ['tanggal', 'tgl', 'date', 'tanggal order', 'tgl order'],
  namaCustomer: [
    'nama customer',
    'customer',
    'pelanggan',
    'nama pelanggan',
    'klien',
    'nama klien',
    'pembeli',
    'nama',
  ],
  noTelepon: [
    'no telepon',
    'telepon',
    'telp',
    'no telp',
    'no hp',
    'hp',
    'wa',
    'whatsapp',
    'no wa',
    'phone',
  ],
  platform: ['platform', 'channel', 'sumber', 'asal order', 'order via'],
  namaProduk: [
    'nama produk',
    'produk',
    'item',
    'nama item',
    'pekerjaan',
    'jenis order',
    'order',
    'uraian',
  ],
  bahan: ['bahan', 'material', 'jenis bahan'],
  panjang: ['p m', 'p', 'panjang', 'panjang m', 'length'],
  lebar: ['l m', 'l', 'lebar', 'lebar m', 'width'],
  jumlah: ['jumlah', 'qty', 'quantity', 'banyak', 'pcs'],
  harga: ['harga', 'harga satuan', 'tarif', 'price'],
  total: ['total', 'total cetak', 'jumlah harga'],
  finishing: ['finishing', 'biaya finishing', 'fin'],
  desain: ['desain', 'design', 'biaya desain'],
  subTotal: ['sub total', 'subtotal', 'grand total', 'total bayar', 'total harga', 'omzet'],
  keterangan: ['keterangan', 'catatan', 'notes', 'note', 'ket'],
  status: ['status', 'status bayar', 'status pembayaran', 'pembayaran', 'ket bayar'],
  statusBarang: [
    'keterangan barang',
    'status barang',
    'pengambilan',
    'ambil',
    'status ambil',
  ],
  statusProduksi: ['status produksi', 'produksi', 'tahap', 'tahap produksi'],
  deadline: ['deadline', 'target selesai', 'tgl selesai', 'estimasi selesai', 'jatuh tempo'],
  jumlahBayar: ['jumlah bayar', 'dibayar', 'dp', 'nominal dp', 'bayar'],
};

function buildColumnMap(headers: string[]): Partial<Record<FieldKey, number>> {
  const normalized = headers.map(normalizeHeader);
  const map: Partial<Record<FieldKey, number>> = {};

  (Object.keys(HEADER_ALIASES) as FieldKey[]).forEach((field) => {
    const aliases = HEADER_ALIASES[field];
    // Prefer exact match first
    let foundIdx = normalized.findIndex((h) => aliases.includes(h));
    if (foundIdx === -1) {
      foundIdx = normalized.findIndex(
        (h) => h.length >= 2 && aliases.some((a) => a.length >= 4 && h.includes(a))
      );
    }
    if (foundIdx !== -1) {
      map[field] = foundIdx;
    }
  });

  return map;
}

export async function parseOrderImportFile(
  file: File,
  existingOrders: OrderRecord[]
): Promise<ParsedImportResult> {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array', cellDates: true });
  const sheetName = wb.SheetNames[0];
  if (!sheetName) {
    throw new Error('File Excel/CSV tidak memiliki sheet data.');
  }
  const sheet = wb.Sheets[sheetName];
  const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    defval: '',
    blankrows: false,
  });

  if (matrix.length < 2) {
    throw new Error('File kosong atau hanya berisi baris judul kolom.');
  }

  // Find header row in first 5 rows (skip title banners if present)
  let headerRowIdx = 0;
  let bestScore = -1;
  for (let i = 0; i < Math.min(5, matrix.length); i++) {
    const rowStrings = (matrix[i] || []).map((c) => String(c ?? ''));
    const candidateMap = buildColumnMap(rowStrings);
    const score = Object.keys(candidateMap).length;
    if (score > bestScore) {
      bestScore = score;
      headerRowIdx = i;
    }
  }

  const headers = (matrix[headerRowIdx] || []).map((c) => String(c ?? '').trim());
  const colMap = buildColumnMap(headers);
  const detectedColumns = Object.keys(colMap);

  if (colMap.tanggal === undefined && colMap.namaProduk === undefined && colMap.namaCustomer === undefined) {
    throw new Error(
      'Kolom tidak dikenali. Pastikan baris judul memuat minimal Tanggal, Nama Customer, dan Nama Produk (atau gunakan template).'
    );
  }

  const existingNotas = new Set(
    existingOrders.map((o) => o.noNota.trim().toLowerCase()).filter(Boolean)
  );
  const seenNotasInFile = new Set<string>();

  const getCell = (row: unknown[], field: FieldKey): unknown => {
    const idx = colMap[field];
    if (idx === undefined) return '';
    return row[idx] ?? '';
  };

  const rows: ParsedImportRow[] = [];
  let autoSeq = 0;

  for (let r = headerRowIdx + 1; r < matrix.length; r++) {
    const rawRow = matrix[r] || [];
    const hasAnyValue = rawRow.some((cell) => String(cell ?? '').trim() !== '');
    if (!hasAnyValue) continue;

    // Skip footer TOTAL rows common in Excel exports
    const firstCell = String(rawRow[0] ?? '').trim().toLowerCase();
    if (firstCell === 'total' || firstCell === 'jumlah total' || firstCell === 'grand total') {
      continue;
    }

    const tanggal = parseFlexibleDate(getCell(rawRow, 'tanggal'));
    const year = tanggal ? tanggal.slice(0, 4) : '';
    const rawNota = String(getCell(rawRow, 'noNota') ?? '').trim().slice(0, LIMITS.maxNota);
    autoSeq += 1;
    const noNota =
      rawNota || (tanggal ? `IMP-${tanggal.replace(/-/g, '')}-${String(autoSeq).padStart(3, '0')}` : `IMP-${autoSeq}`);

    const namaCustomer =
      String(getCell(rawRow, 'namaCustomer') ?? '').trim().slice(0, LIMITS.maxCustomer) ||
      'Umum / Walk-in';
    const noTelepon = String(getCell(rawRow, 'noTelepon') ?? '').trim().slice(0, LIMITS.maxPhone);
    const platform = mapPlatform(String(getCell(rawRow, 'platform') ?? ''));
    const namaProduk = String(getCell(rawRow, 'namaProduk') ?? '').trim().slice(0, LIMITS.maxProduct);
    const bahan = String(getCell(rawRow, 'bahan') ?? '').trim().slice(0, LIMITS.maxBahan);
    const panjang = Math.max(0, parseFlexibleNumber(getCell(rawRow, 'panjang')));
    const lebar = Math.max(0, parseFlexibleNumber(getCell(rawRow, 'lebar')));
    const rawJumlah = parseFlexibleNumber(getCell(rawRow, 'jumlah'));
    const jumlah = rawJumlah > 0 ? rawJumlah : 1;
    const rawHarga = Math.max(0, parseFlexibleNumber(getCell(rawRow, 'harga')));
    const rawTotal = Math.max(0, parseFlexibleNumber(getCell(rawRow, 'total')));
    const rawFinishing = Math.max(0, parseFlexibleNumber(getCell(rawRow, 'finishing')));
    const rawDesain = Math.max(0, parseFlexibleNumber(getCell(rawRow, 'desain')));
    const rawSubTotal = Math.max(0, parseFlexibleNumber(getCell(rawRow, 'subTotal')));
    const keterangan = String(getCell(rawRow, 'keterangan') ?? '').trim().slice(0, LIMITS.maxNotes);
    const status = mapStatus(String(getCell(rawRow, 'status') ?? ''));
    const statusBarang = mapPickupStatus(String(getCell(rawRow, 'statusBarang') ?? ''));
    const statusProduksi = mapProductionStatus(
      String(getCell(rawRow, 'statusProduksi') ?? ''),
      statusBarang
    );
    const deadline = parseFlexibleDate(getCell(rawRow, 'deadline'));
    const paymentMethod = mapPaymentMethod(status);

    // Infer harga when spreadsheet only filled TOTAL / SUB TOTAL
    let harga = rawHarga;
    const computedMetrics = calcOrderMetrics(
      panjang,
      lebar,
      jumlah,
      harga,
      rawFinishing,
      rawDesain
    );
    if (harga === 0 && (rawTotal > 0 || rawSubTotal > 0)) {
      const targetBase = rawTotal > 0 ? rawTotal : Math.max(0, rawSubTotal - rawFinishing - rawDesain);
      const divisor = computedMetrics.totalM2 > 0 ? computedMetrics.totalM2 : jumlah;
      harga = divisor > 0 ? Math.round(targetBase / divisor) : targetBase;
    }

    const finalMetrics = calcOrderMetrics(
      panjang,
      lebar,
      jumlah,
      harga,
      rawFinishing,
      rawDesain
    );

    const rawDp = Math.max(0, parseFlexibleNumber(getCell(rawRow, 'jumlahBayar')));
    const jumlahBayar = isPaidOrderStatus(status)
      ? finalMetrics.subTotal
      : rawDp > 0
        ? Math.min(rawDp, finalMetrics.subTotal)
        : status === 'DP 75%'
          ? Math.round(finalMetrics.subTotal * 0.75)
          : 0;

    const notaKey = rawNota ? rawNota.toLowerCase() : '';
    const isDuplicateNota = Boolean(
      notaKey && (existingNotas.has(notaKey) || seenNotasInFile.has(notaKey))
    );
    if (notaKey) seenNotasInFile.add(notaKey);

    let skipReason: ParsedImportRow['skipReason'];
    if (!tanggal) {
      skipReason = 'invalid_date';
    } else if (!(IMPORT_YEARS as readonly string[]).includes(year)) {
      skipReason = 'outside_year';
    } else if (!namaProduk) {
      skipReason = 'missing_product';
    } else if (isDuplicateNota) {
      skipReason = 'duplicate_nota';
    }

    const input: OrderInput = {
      noNota,
      tanggal: tanggal || '2024-01-01',
      namaCustomer,
      noTelepon,
      platform,
      namaProduk: namaProduk || 'Order Cetak',
      bahan,
      panjang,
      lebar,
      jumlah,
      harga,
      finishing: rawFinishing,
      desain: rawDesain,
      keterangan,
      status,
      statusBarang,
      statusProduksi,
      deadline,
      paymentMethod,
      jumlahBayar,
      items: [
        {
          namaProduk: namaProduk || 'Order Cetak',
          bahan,
          panjang,
          lebar,
          jumlah,
          harga,
          finishing: rawFinishing,
          desain: rawDesain,
        },
      ],
    };

    rows.push({
      rowNumber: r + 1,
      tanggal,
      year,
      noNota,
      input,
      subTotal: finalMetrics.subTotal,
      skipReason,
      isDuplicateNota,
    });
  }

  return {
    fileName: file.name,
    sheetName,
    totalRawRows: rows.length,
    rows,
    detectedColumns,
  };
}

const TEMPLATE_HEADERS = [
  'NO. NOTA',
  'TANGGAL',
  'NAMA CUSTOMER',
  'NO. TELEPON',
  'PLATFORM',
  'NAMA PRODUK',
  'BAHAN',
  'P (m)',
  'L (m)',
  'JUMLAH',
  'HARGA',
  'FINISHING',
  'DESAIN',
  'SUB TOTAL',
  'KETERANGAN',
  'STATUS',
  'KETERANGAN BARANG',
  'STATUS PRODUKSI',
  'DEADLINE',
];

const TEMPLATE_SAMPLES = [
  [
    'DP-2021-001',
    '2021-03-15',
    'Budi Santoso',
    '081234567890',
    'Offline',
    'Spanduk Toko',
    'Flexi China 280gr',
    3,
    1,
    1,
    25000,
    10000,
    15000,
    100000,
    'Mata ayam 4 sudut',
    'Lunas Cash',
    'Sudah Diambil',
    'Selesai',
    '2021-03-16',
  ],
  [
    'DP-2024-001',
    '2024-07-22',
    'Siti Aminah',
    '085700001111',
    'WhatsApp',
    'Cetak Brosur A5',
    'Art Paper 120gr',
    0,
    0,
    500,
    600,
    0,
    25000,
    325000,
    'Bolak balik',
    'Lunas Transfer',
    'Sudah Dikirim',
    'Selesai',
    '2024-07-24',
  ],
  [
    'DP-2026-001',
    '2026-01-10',
    'CV Maju Jaya',
    '085322223333',
    'WhatsApp',
    'X-Banner Event',
    'Albatros',
    0.6,
    1.6,
    2,
    65000,
    20000,
    0,
    144800,
    'Termasuk stand',
    'DP 75%',
    'Masih Ditoko',
    'Cetak',
    '2026-01-12',
  ],
];

export function downloadOrderTemplateExcel(): void {
  const ws = XLSX.utils.aoa_to_sheet([TEMPLATE_HEADERS, ...TEMPLATE_SAMPLES]);
  ws['!cols'] = TEMPLATE_HEADERS.map((h) => ({ wch: Math.max(12, h.length + 3) }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Order_Digital');
  XLSX.writeFile(wb, 'template-import-order-danish-printcopy-2021-2026.xlsx');
}

export function downloadOrderTemplateCsv(): void {
  exportToCsv(
    'template-import-order-danish-printcopy-2021-2026.csv',
    TEMPLATE_HEADERS,
    TEMPLATE_SAMPLES
  );
}
