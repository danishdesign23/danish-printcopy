import {
  AppDatabase,
  AsetMesinItem,
  KasHarianItem,
  MonthlySheetData,
  PembelianItem,
  PenjualanItem,
} from '../types/bookkeeping';
import { calculateMachineTotals, getOrderPaidAndPiutang } from '../data/initialData';

function escapeCsvCell(value: unknown): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\r\n;]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function downloadBlob(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportRowsToCsv(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number | boolean | null | undefined>>
) {
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ];
  // UTF-8 BOM ensures Microsoft Excel opens Indonesian characters & currency cleanly
  downloadBlob(`\uFEFF${lines.join('\r\n')}`, filename, 'text/csv;charset=utf-8;');
}

function safeFileSlug(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function exportPenjualanCsv(items: PenjualanItem[], monthLabel: string) {
  const headers = [
    'No Nota',
    'Tanggal',
    'Nama Customer',
    'No Telepon',
    'Platform',
    'Nama Produk',
    'Bahan',
    'Panjang (m)',
    'Lebar (m)',
    'Qty',
    'Total m2',
    'Harga Satuan',
    'Total',
    'Finishing',
    'Biaya Finishing',
    'Biaya Desain',
    'Sub Total',
    'Metode Bayar',
    'Sudah Dibayar',
    'Sisa Piutang',
    'Status Ambil',
    'Status Produksi',
    'Catatan',
  ];
  const rows = items.map((it) => {
    const { paid, piutang } = getOrderPaidAndPiutang(it);
    return [
      it.noNota,
      it.tanggal,
      it.namaCustomer,
      it.noTelepon,
      it.platform,
      it.namaProduk,
      it.bahan,
      it.panjang,
      it.lebar,
      it.jumlah,
      it.totalM2 > 0 ? Number(it.totalM2.toFixed(2)) : 0,
      it.hargaSatuan,
      it.total,
      it.finishing,
      it.biayaFinishing,
      it.desain,
      it.subTotal,
      it.metodeBayar,
      paid,
      piutang,
      it.status,
      it.statusProduksi || 'Antri',
      it.catatan,
    ];
  });
  exportRowsToCsv(`Penjualan-Digital-${safeFileSlug(monthLabel)}.csv`, headers, rows);
}

export function exportKasHarianCsv(items: KasHarianItem[], monthLabel: string) {
  const headers = [
    'Tanggal',
    'Cash Digital',
    'Debit Digital',
    'Cash Fotocopy',
    'Debit Fotocopy',
    'OUT (Pengeluaran)',
    'Keterangan',
    'Sumber Nota Otomatis',
  ];
  const rows = items.map((k) => [
    k.tanggal,
    k.cashDigital,
    k.debitDigital,
    k.cashFc,
    k.debitFc,
    k.out,
    k.keterangan,
    k.linkedNota || '',
  ]);
  exportRowsToCsv(`Kas-Harian-${safeFileSlug(monthLabel)}.csv`, headers, rows);
}

export function exportPembelianCsv(
  mode: 'atk' | 'bahan',
  items: PembelianItem[],
  monthLabel: string
) {
  const headers = [
    'Tanggal',
    'Nama Barang',
    'Supplier',
    'Jumlah',
    'Satuan',
    'Harga Satuan',
    'Total',
    'Keterangan',
  ];
  const rows = items.map((x) => [
    x.tanggal,
    x.namaBarang,
    x.supplier,
    x.jumlah,
    x.satuan,
    x.harga,
    x.total,
    x.keterangan,
  ]);
  const prefix = mode === 'bahan' ? 'Pembelian-Bahan-Digital' : 'Pembelian-ATK';
  exportRowsToCsv(`${prefix}-${safeFileSlug(monthLabel)}.csv`, headers, rows);
}

export function exportLabaRugiCsv(
  monthData: MonthlySheetData,
  asetMesin: AsetMesinItem[]
) {
  const machineTotals = calculateMachineTotals(asetMesin);
  const cashDigital = monthData.kasHarian.reduce((s, k) => s + k.cashDigital, 0);
  const debitDigital = monthData.kasHarian.reduce((s, k) => s + k.debitDigital, 0);
  const cashFc = monthData.kasHarian.reduce((s, k) => s + k.cashFc, 0);
  const debitFc = monthData.kasHarian.reduce((s, k) => s + k.debitFc, 0);
  const outKas = monthData.kasHarian.reduce((s, k) => s + k.out, 0);
  const totalPendapatan = cashDigital + debitDigital + cashFc + debitFc;
  const hppBahan = monthData.pembelianBahan.reduce((s, x) => s + x.total, 0);
  const hppAtk = monthData.pembelianAtk.reduce((s, x) => s + x.total, 0);
  const totalHpp = hppBahan + hppAtk;
  const labaKotor = totalPendapatan - totalHpp;

  const bebanRows = monthData.bebanTetap.map((b) => {
    const val =
      b.isAutoLinked === 'perawatan'
        ? machineTotals.perawatan
        : b.isAutoLinked === 'penyusutan'
        ? machineTotals.penyusutan
        : b.jumlah;
    return { komponen: b.komponen, jumlah: val, keterangan: b.keterangan };
  });
  const totalBeban = bebanRows.reduce((s, b) => s + b.jumlah, 0) + outKas;
  const labaBersih = labaKotor - totalBeban;

  const rows: Array<Array<string | number>> = [
    ['PENDAPATAN', '', ''],
    ['Pendapatan Cash Digital', cashDigital, 'Kas Harian'],
    ['Pendapatan Debit Digital', debitDigital, 'Kas Harian'],
    ['Pendapatan Cash FC', cashFc, 'Kas Harian'],
    ['Pendapatan Debit FC', debitFc, 'Kas Harian'],
    ['Total Pendapatan Kotor', totalPendapatan, ''],
    ['HPP', '', ''],
    ['Pembelian Tinta & Bahan Digital Printing', hppBahan, 'Pembelian Bahan'],
    ['Pembelian ATK & Kertas', hppAtk, 'Pembelian ATK'],
    ['Total HPP', totalHpp, ''],
    ['Laba Kotor', labaKotor, 'Pendapatan - HPP'],
    ['BEBAN OPERASIONAL', '', ''],
    ...bebanRows.map((b) => [b.komponen, b.jumlah, b.keterangan]),
    ['Lain-lain (OUT Kas Harian)', outKas, 'Kas Harian'],
    ['Total Beban', totalBeban, ''],
    ['Laba Bersih', labaBersih, 'Laba Kotor - Total Beban'],
  ];

  exportRowsToCsv(
    `Laporan-Laba-Rugi-${safeFileSlug(monthData.label)}.csv`,
    ['Komponen', 'Jumlah (Rp)', 'Keterangan'],
    rows
  );
}

export function exportFullDatabaseBackupJson(db: AppDatabase) {
  const payload = {
    app: 'Danish Printcopy Pembukuan',
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    data: db,
  };
  const dateStamp = new Date().toISOString().slice(0, 10);
  downloadBlob(
    JSON.stringify(payload, null, 2),
    `Backup-Danish-Printcopy-${dateStamp}.json`,
    'application/json;charset=utf-8;'
  );
}

export interface ParsedBackupResult {
  db: AppDatabase;
  monthCount: number;
  orderCount: number;
  exportedAt?: string;
}

export function parseDatabaseBackupJson(rawText: string): ParsedBackupResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('File tidak valid. Pastikan file berupa hasil Backup JSON (.json).');
  }

  const obj = parsed as Record<string, unknown>;
  const candidate = (obj && obj.data && typeof obj.data === 'object' ? obj.data : obj) as Partial<AppDatabase>;

  if (
    !candidate ||
    typeof candidate !== 'object' ||
    !candidate.months ||
    typeof candidate.months !== 'object' ||
    !Array.isArray(candidate.asetMesin)
  ) {
    throw new Error('Struktur backup tidak dikenali. Gunakan file backup dari aplikasi ini.');
  }

  const monthKeys = Object.keys(candidate.months);
  if (monthKeys.length === 0) {
    throw new Error('File backup tidak memiliki data bulan.');
  }

  const safeActiveKey =
    candidate.activeMonthKey && candidate.months[candidate.activeMonthKey]
      ? candidate.activeMonthKey
      : monthKeys.sort()[monthKeys.length - 1];

  const orderCount = monthKeys.reduce(
    (sum, k) => sum + (candidate.months?.[k]?.penjualan?.length || 0),
    0
  );

  const normalized: AppDatabase = {
    spreadsheetUrl: candidate.spreadsheetUrl || '',
    spreadsheetId: candidate.spreadsheetId || 'GANTI_DENGAN_ID_SPREADSHEET_ANDA',
    activeMonthKey: safeActiveKey,
    months: candidate.months as Record<string, MonthlySheetData>,
    asetMesin: candidate.asetMesin,
    katalog: Array.isArray(candidate.katalog) ? candidate.katalog : [],
    pelanggan: Array.isArray(candidate.pelanggan) ? candidate.pelanggan : [],
    stok: Array.isArray(candidate.stok) ? candidate.stok : [],
    storeConfig: candidate.storeConfig,
  };

  return {
    db: normalized,
    monthCount: monthKeys.length,
    orderCount,
    exportedAt: typeof obj?.exportedAt === 'string' ? obj.exportedAt : undefined,
  };
}

export interface MonthlyComparisonSummary {
  key: string;
  label: string;
  shortLabel: string;
  pendapatan: number;
  hpp: number;
  beban: number;
  pengeluaran: number;
  labaBersih: number;
  totalOrder: number;
}

export function buildMonthlyComparisonData(
  allMonths: MonthlySheetData[],
  asetMesin: AsetMesinItem[]
): MonthlyComparisonSummary[] {
  const machineTotals = calculateMachineTotals(asetMesin);
  return [...allMonths]
    .sort((a, b) => a.key.localeCompare(b.key))
    .map((m) => {
      const pendapatan = m.kasHarian.reduce(
        (s, k) => s + k.cashDigital + k.debitDigital + k.cashFc + k.debitFc,
        0
      );
      const outKas = m.kasHarian.reduce((s, k) => s + k.out, 0);
      const hpp =
        m.pembelianBahan.reduce((s, x) => s + x.total, 0) +
        m.pembelianAtk.reduce((s, x) => s + x.total, 0);
      const bebanTetap = m.bebanTetap.reduce((s, b) => {
        if (b.isAutoLinked === 'perawatan') return s + machineTotals.perawatan;
        if (b.isAutoLinked === 'penyusutan') return s + machineTotals.penyusutan;
        return s + b.jumlah;
      }, 0);
      const beban = bebanTetap + outKas;
      const pengeluaran = hpp + beban;
      const labaBersih = pendapatan - pengeluaran;
      const parts = m.label.split(' ');
      const shortLabel =
        parts.length >= 2 ? `${parts[0].slice(0, 3)} ${parts[1].slice(2)}` : m.key;

      return {
        key: m.key,
        label: m.label,
        shortLabel,
        pendapatan,
        hpp,
        beban,
        pengeluaran,
        labaBersih,
        totalOrder: new Set(m.penjualan.map((o) => o.noNota)).size,
      };
    });
}
