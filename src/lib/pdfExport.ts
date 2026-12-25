import { jsPDF } from 'jspdf';
import autoTable, { type RowInput } from 'jspdf-autotable';
import {
  formatM2,
  formatRupiah,
  getOrderLineItems,
  getOrderPaymentState,
  type DailyCashReportRow,
  type DailyCashReportTotals,
  type FinancialSummary,
} from './formulas';
import { STORE_INFO } from './brand';
import type { FixedExpense, MachineAsset, OrderRecord } from './types';

export type ProfitLossPdfMode = 'full' | 'summary';

export interface ExportFinancialPdfParams {
  mode: ProfitLossPdfMode;
  summary: FinancialSummary;
  fixedExpenses: FixedExpense[];
  machines: MachineAsset[];
  tglAwal: string;
  tglAkhir: string;
  preparedBy?: string;
}

type JsPdfWithAutoTable = jsPDF & {
  lastAutoTable?: { finalY: number };
};

const PAGE_MARGIN = 14;
const PAGE_WIDTH = 210;
const PAGE_HEIGHT = 297;
const CONTENT_WIDTH = PAGE_WIDTH - PAGE_MARGIN * 2;
const FOOTER_SAFE_Y = PAGE_HEIGHT - 18;

const COLOR_NAVY: [number, number, number] = [15, 23, 42];
const COLOR_BLUE: [number, number, number] = [30, 58, 138];
const COLOR_SLATE_900: [number, number, number] = [15, 23, 42];
const COLOR_SLATE_700: [number, number, number] = [51, 65, 85];
const COLOR_SLATE_500: [number, number, number] = [100, 116, 139];
const COLOR_SLATE_200: [number, number, number] = [226, 232, 240];
const COLOR_SLATE_100: [number, number, number] = [241, 245, 249];
const COLOR_SLATE_50: [number, number, number] = [248, 250, 252];
const COLOR_BLUE_SOFT: [number, number, number] = [219, 234, 254];
const COLOR_BLUE_DARK: [number, number, number] = [23, 37, 84];
const COLOR_EMERALD_DARK: [number, number, number] = [5, 150, 105];
const COLOR_ROSE_DARK: [number, number, number] = [190, 18, 60];
const COLOR_AMBER_DARK: [number, number, number] = [180, 83, 9];
const COLOR_TEAL_DARK: [number, number, number] = [15, 118, 110];

const BULAN_INDO = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

function formatTanggalIndo(dateStr: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr || '');
  if (!m) return dateStr || '-';
  const monthIdx = Math.max(0, Math.min(11, parseInt(m[2], 10) - 1));
  return `${m[3]} ${BULAN_INDO[monthIdx]} ${m[1]}`;
}

function formatPrintedAt(): string {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mon = BULAN_INDO[now.getMonth()];
  const yyyy = now.getFullYear();
  const hh = String(now.getHours()).padStart(2, '0');
  const min = String(now.getMinutes()).padStart(2, '0');
  return `${dd} ${mon} ${yyyy}, ${hh}:${min}`;
}

function formatPercent(numerator: number, denominator: number): string {
  if (!denominator) return '-';
  const pct = (numerator / denominator) * 100;
  return `${pct.toLocaleString('id-ID', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })}%`;
}

function getFinalY(doc: JsPdfWithAutoTable, fallback: number): number {
  return doc.lastAutoTable?.finalY ?? fallback;
}

function drawMainHeader(
  doc: JsPdfWithAutoTable,
  title: string,
  tglAwal: string,
  tglAkhir: string,
  printedAt: string
): number {
  // Primary dark navy header banner
  doc.setFillColor(...COLOR_NAVY);
  doc.rect(0, 0, PAGE_WIDTH, 32, 'F');
  // Bottom cobalt accent strip
  doc.setFillColor(...COLOR_BLUE);
  doc.rect(0, 32, PAGE_WIDTH, 2, 'F');

  doc.setTextColor(148, 163, 184);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.text('DANISH PRINTCOPY  •  DIGITAL PRINTING & FOTOCOPY', PAGE_MARGIN, 11);

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15.5);
  doc.text(title, PAGE_MARGIN, 20.5);

  doc.setTextColor(203, 213, 225);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(`Periode: ${formatTanggalIndo(tglAwal)} s/d ${formatTanggalIndo(tglAkhir)}`, PAGE_MARGIN, 27);

  // Right metadata block
  doc.setTextColor(148, 163, 184);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.text('Tanggal Cetak', PAGE_WIDTH - PAGE_MARGIN, 13, { align: 'right' });

  doc.setTextColor(248, 250, 252);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text(printedAt, PAGE_WIDTH - PAGE_MARGIN, 18, { align: 'right' });

  doc.setTextColor(148, 163, 184);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.text('Mata Uang: Rupiah (IDR)', PAGE_WIDTH - PAGE_MARGIN, 27, { align: 'right' });

  return 41;
}

function drawSectionHeading(
  doc: JsPdfWithAutoTable,
  y: number,
  numberLabel: string,
  title: string,
  subtitle?: string
): number {
  doc.setFillColor(...COLOR_BLUE);
  doc.rect(PAGE_MARGIN, y, 2.5, subtitle ? 9.5 : 6.2, 'F');

  doc.setTextColor(...COLOR_SLATE_900);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(`${numberLabel}. ${title}`, PAGE_MARGIN + 5, y + 4.5);

  if (subtitle) {
    doc.setTextColor(...COLOR_SLATE_500);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.text(subtitle, PAGE_MARGIN + 5, y + 8.7);
    return y + 12.5;
  }

  return y + 9;
}

function drawKpiCards(doc: JsPdfWithAutoTable, y: number, summary: FinancialSummary): number {
  const gap = 3.5;
  const cardW = (CONTENT_WIDTH - gap * 3) / 4;
  const cardH = 19.5;
  const isLoss = summary.labaBersih < 0;

  const cards: Array<{
    label: string;
    value: string;
    meta: string;
    accent: [number, number, number];
    valueColor: [number, number, number];
    fill: [number, number, number];
  }> = [
    {
      label: 'PENDAPATAN KOTOR',
      value: formatRupiah(summary.totalPendapatanKotor),
      meta: `${summary.filteredCash.length} catatan kas`,
      accent: COLOR_BLUE,
      valueColor: COLOR_SLATE_900,
      fill: COLOR_SLATE_50,
    },
    {
      label: 'TOTAL HPP',
      value: formatRupiah(summary.totalHpp),
      meta: `Margin kotor: ${formatPercent(summary.labaKotor, summary.totalPendapatanKotor)}`,
      accent: COLOR_AMBER_DARK,
      valueColor: COLOR_SLATE_900,
      fill: COLOR_SLATE_50,
    },
    {
      label: 'TOTAL BEBAN',
      value: formatRupiah(summary.totalBeban),
      meta: 'Tetap, aset & kas OUT',
      accent: COLOR_SLATE_700,
      valueColor: COLOR_SLATE_900,
      fill: COLOR_SLATE_50,
    },
    {
      label: isLoss ? 'RUGI BERSIH' : 'LABA BERSIH',
      value: formatRupiah(summary.labaBersih),
      meta: `Margin bersih: ${formatPercent(summary.labaBersih, summary.totalPendapatanKotor)}`,
      accent: isLoss ? COLOR_ROSE_DARK : COLOR_EMERALD_DARK,
      valueColor: isLoss ? COLOR_ROSE_DARK : COLOR_EMERALD_DARK,
      fill: isLoss ? [255, 241, 242] : [236, 253, 245],
    },
  ];

  cards.forEach((card, idx) => {
    const x = PAGE_MARGIN + idx * (cardW + gap);
    doc.setFillColor(...card.fill);
    doc.setDrawColor(...COLOR_SLATE_200);
    doc.setLineWidth(0.25);
    doc.roundedRect(x, y, cardW, cardH, 1.5, 1.5, 'FD');

    doc.setFillColor(...card.accent);
    doc.rect(x, y, cardW, 1.4, 'F');

    doc.setTextColor(...COLOR_SLATE_500);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.text(card.label, x + 3, y + 6);

    doc.setTextColor(...card.valueColor);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text(card.value, x + 3, y + 12.2, { maxWidth: cardW - 6 });

    doc.setTextColor(...COLOR_SLATE_500);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.8);
    doc.text(card.meta, x + 3, y + 16.8, { maxWidth: cardW - 6 });
  });

  return y + cardH + 6.5;
}

function drawSignatureBlock(
  doc: JsPdfWithAutoTable,
  y: number,
  printedAt: string,
  preparedBy?: string
): number {
  const needed = 36;
  let startY = y;
  if (startY + needed > FOOTER_SAFE_Y) {
    doc.addPage();
    startY = 20;
  }

  doc.setDrawColor(...COLOR_SLATE_200);
  doc.setLineWidth(0.25);
  doc.line(PAGE_MARGIN, startY, PAGE_WIDTH - PAGE_MARGIN, startY);

  startY += 6;
  const colW = 72;
  const leftX = PAGE_MARGIN + 6;
  const rightX = PAGE_WIDTH - PAGE_MARGIN - colW - 6;

  doc.setTextColor(...COLOR_SLATE_700);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.text('Disiapkan oleh,', leftX + colW / 2, startY, { align: 'center' });
  doc.text('Mengetahui / Pemilik,', rightX + colW / 2, startY, { align: 'center' });

  const lineY = startY + 20;
  doc.setDrawColor(...COLOR_SLATE_500);
  doc.setLineWidth(0.3);
  doc.line(leftX, lineY, leftX + colW, lineY);
  doc.line(rightX, lineY, rightX + colW, lineY);

  doc.setTextColor(...COLOR_SLATE_900);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.text(preparedBy?.trim() || 'Admin Pembukuan', leftX + colW / 2, lineY + 4.5, {
    align: 'center',
  });
  doc.text('Pemilik Danish Printcopy', rightX + colW / 2, lineY + 4.5, { align: 'center' });

  doc.setTextColor(...COLOR_SLATE_500);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.text(`Dibuat: ${printedAt}`, PAGE_MARGIN, lineY + 10);

  return lineY + 12;
}

function drawMiniStatStrip(
  doc: JsPdfWithAutoTable,
  y: number,
  items: Array<{ label: string; value: string; color?: [number, number, number] }>
): number {
  const gap = 3;
  const w = (CONTENT_WIDTH - gap * (items.length - 1)) / items.length;
  const h = 12.5;

  items.forEach((item, idx) => {
    const x = PAGE_MARGIN + idx * (w + gap);
    doc.setFillColor(...COLOR_SLATE_50);
    doc.setDrawColor(...COLOR_SLATE_200);
    doc.setLineWidth(0.2);
    doc.roundedRect(x, y, w, h, 1.2, 1.2, 'FD');

    doc.setTextColor(...COLOR_SLATE_500);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.2);
    doc.text(item.label.toUpperCase(), x + 3, y + 4.6);

    doc.setTextColor(...(item.color ?? COLOR_SLATE_900));
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.8);
    doc.text(item.value, x + 3, y + 9.6, { maxWidth: w - 6 });
  });

  return y + h + 4.5;
}

function ensureSpace(doc: JsPdfWithAutoTable, currentY: number, needed: number): number {
  if (currentY + needed > FOOTER_SAFE_Y) {
    doc.addPage();
    return 18;
  }
  return currentY;
}

function stampHeadersAndFooters(
  doc: JsPdfWithAutoTable,
  tglAwal: string,
  tglAkhir: string,
  mode: ProfitLossPdfMode
): void {
  const totalPages = doc.getNumberOfPages();
  const titleText =
    mode === 'full'
      ? 'Danish Printcopy — Laporan Keuangan & Laba Rugi'
      : 'Danish Printcopy — Rekap Laba Rugi';
  const periodText = `Periode ${formatTanggalIndo(tglAwal)} s/d ${formatTanggalIndo(tglAkhir)}`;

  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);

    // Subtle running header on continuation pages
    if (i > 1) {
      doc.setFillColor(...COLOR_SLATE_100);
      doc.rect(0, 0, PAGE_WIDTH, 10, 'F');
      doc.setDrawColor(...COLOR_SLATE_200);
      doc.setLineWidth(0.2);
      doc.line(0, 10, PAGE_WIDTH, 10);

      doc.setTextColor(...COLOR_SLATE_700);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.2);
      doc.text(titleText, PAGE_MARGIN, 6.4);

      doc.setTextColor(...COLOR_SLATE_500);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7);
      doc.text(periodText, PAGE_WIDTH - PAGE_MARGIN, 6.4, { align: 'right' });
    }

    // Footer on every page
    const footLineY = PAGE_HEIGHT - 12;
    doc.setDrawColor(...COLOR_SLATE_200);
    doc.setLineWidth(0.2);
    doc.line(PAGE_MARGIN, footLineY, PAGE_WIDTH - PAGE_MARGIN, footLineY);

    doc.setTextColor(...COLOR_SLATE_500);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.text(
      `${titleText}  |  ${periodText}`,
      PAGE_MARGIN,
      footLineY + 4.5
    );
    doc.setFont('helvetica', 'bold');
    doc.text(
      `Halaman ${i} dari ${totalPages}`,
      PAGE_WIDTH - PAGE_MARGIN,
      footLineY + 4.5,
      { align: 'right' }
    );
  }
}

export function exportFinancialReportPdf({
  mode,
  summary,
  fixedExpenses,
  machines,
  tglAwal,
  tglAkhir,
  preparedBy,
}: ExportFinancialPdfParams): string {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  }) as JsPdfWithAutoTable;

  const printedAt = formatPrintedAt();
  const isLoss = summary.labaBersih < 0;

  // Page 1: Header + Executive KPI Cards + Profit & Loss Statement
  let y = drawMainHeader(
    doc,
    mode === 'full' ? 'Laporan Keuangan & Laba Rugi' : 'Rekapitulasi Laba Rugi',
    tglAwal,
    tglAkhir,
    printedAt
  );

  y = drawKpiCards(doc, y, summary);

  y = drawSectionHeading(
    doc,
    y,
    'I',
    'Rekapitulasi Laba Rugi (Profit & Loss)',
    `Perhitungan otomatis pendapatan, HPP, dan seluruh beban operasional periode ${formatTanggalIndo(
      tglAwal
    )} s/d ${formatTanggalIndo(tglAkhir)}.`
  );

  const sectionRow = (label: string): RowInput => [
    {
      content: label,
      colSpan: 3,
      styles: {
        fillColor: COLOR_SLATE_200,
        textColor: COLOR_SLATE_900,
        fontStyle: 'bold',
        fontSize: 7.5,
        cellPadding: { top: 1.9, bottom: 1.9, left: 3.5, right: 3.5 },
      },
    },
  ];

  const subTotalRow = (label: string, amount: number, note = ''): RowInput => [
    {
      content: label,
      styles: {
        fillColor: COLOR_SLATE_50,
        textColor: COLOR_SLATE_900,
        fontStyle: 'bold',
      },
    },
    {
      content: formatRupiah(amount),
      styles: {
        fillColor: COLOR_SLATE_50,
        textColor: COLOR_SLATE_900,
        fontStyle: 'bold',
        halign: 'right',
      },
    },
    {
      content: note,
      styles: {
        fillColor: COLOR_SLATE_50,
        textColor: COLOR_SLATE_500,
        fontSize: 7.2,
      },
    },
  ];

  const pnlBody: RowInput[] = [
    sectionRow('PENDAPATAN'),
    ['Pendapatan Cash Digital', formatRupiah(summary.pendapatanCashDigital), 'Dari Kas Harian'],
    ['Pendapatan Debit Digital', formatRupiah(summary.pendapatanDebitDigital), 'Dari Kas Harian'],
    ['Pendapatan Cash FC', formatRupiah(summary.pendapatanCashFc), 'Dari Kas Harian'],
    ['Pendapatan Debit FC', formatRupiah(summary.pendapatanDebitFc), 'Dari Kas Harian'],
    subTotalRow('Total Pendapatan Kotor', summary.totalPendapatanKotor),

    sectionRow('HARGA POKOK PENJUALAN (HPP)'),
    ['Pembelian Tinta, Bahan', formatRupiah(summary.pembelianBahan), 'Dari HPP Bahan'],
    ['Pembelian ATK', formatRupiah(summary.pembelianAtk), 'Dari HPP ATK'],
    subTotalRow('Total HPP', summary.totalHpp),

    [
      {
        content: 'LABA KOTOR (Pendapatan - HPP)',
        styles: {
          fillColor: COLOR_BLUE_SOFT,
          textColor: COLOR_BLUE_DARK,
          fontStyle: 'bold',
          fontSize: 8.5,
          cellPadding: { top: 2.5, bottom: 2.5, left: 3.5, right: 3.5 },
        },
      },
      {
        content: formatRupiah(summary.labaKotor),
        styles: {
          fillColor: COLOR_BLUE_SOFT,
          textColor: COLOR_BLUE_DARK,
          fontStyle: 'bold',
          halign: 'right',
          fontSize: 8.5,
          cellPadding: { top: 2.5, bottom: 2.5, left: 3.5, right: 3.5 },
        },
      },
      {
        content: `Margin ${formatPercent(summary.labaKotor, summary.totalPendapatanKotor)}`,
        styles: {
          fillColor: COLOR_BLUE_SOFT,
          textColor: COLOR_BLUE_DARK,
          fontSize: 7.2,
          cellPadding: { top: 2.5, bottom: 2.5, left: 3.5, right: 3.5 },
        },
      },
    ],

    sectionRow('BEBAN OPERASIONAL (BIAYA)'),
    ...fixedExpenses.map<RowInput>((e) => [
      e.nama,
      formatRupiah(e.jumlah),
      e.keterangan || '-',
    ]),
    ['Perawatan Mesin', formatRupiah(summary.perawatanMesin), '0,5% Total Aset'],
    ['Penyusutan Mesin', formatRupiah(summary.penyusutanMesin), '1,5% Total Aset'],
    ['Lain-lain (Operasional Harian)', formatRupiah(summary.kasOut), 'Dari Kas OUT'],
    subTotalRow('Total Beban', summary.totalBeban),

    [
      {
        content: 'LABA BERSIH (Laba Kotor - Total Beban)',
        styles: {
          fillColor: COLOR_NAVY,
          textColor: [255, 255, 255],
          fontStyle: 'bold',
          fontSize: 8.8,
          cellPadding: { top: 3, bottom: 3, left: 3.5, right: 3.5 },
        },
      },
      {
        content: formatRupiah(summary.labaBersih),
        styles: {
          fillColor: COLOR_NAVY,
          textColor: isLoss ? [253, 164, 175] : [110, 231, 183],
          fontStyle: 'bold',
          halign: 'right',
          fontSize: 9.2,
          cellPadding: { top: 3, bottom: 3, left: 3.5, right: 3.5 },
        },
      },
      {
        content: isLoss ? 'Rugi Bersih' : 'Laba Bersih',
        styles: {
          fillColor: COLOR_NAVY,
          textColor: [203, 213, 225],
          fontStyle: 'bold',
          fontSize: 7.5,
          cellPadding: { top: 3, bottom: 3, left: 3.5, right: 3.5 },
        },
      },
    ],
  ];

  autoTable(doc, {
    startY: y,
    margin: { left: PAGE_MARGIN, right: PAGE_MARGIN, top: 15, bottom: 16 },
    head: [['KOMPONEN', 'JUMLAH (Rp)', 'KETERANGAN']],
    body: pnlBody,
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 8,
      textColor: COLOR_SLATE_700,
      lineColor: COLOR_SLATE_200,
      lineWidth: 0.2,
      cellPadding: { top: 2, bottom: 2, left: 3.5, right: 3.5 },
    },
    headStyles: {
      fillColor: COLOR_NAVY,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 7.8,
      cellPadding: { top: 2.6, bottom: 2.6, left: 3.5, right: 3.5 },
    },
    columnStyles: {
      0: { cellWidth: 92 },
      1: { cellWidth: 42, halign: 'right' },
      2: { cellWidth: 48, textColor: COLOR_SLATE_500, fontSize: 7.4 },
    },
  });

  y = getFinalY(doc, y) + 6;

  // Compact operational recap strip on Page 1
  y = ensureSpace(doc, y, 22);
  y = drawMiniStatStrip(doc, y, [
    { label: 'Order Digital', value: `${summary.jumlahOrderDigital} order` },
    { label: 'Nilai Order Digital', value: formatRupiah(summary.totalOrderDigital) },
    { label: 'Volume Cetak', value: `${formatM2(summary.totalVolumeM2)} m²` },
    { label: 'Total Aset Mesin', value: formatRupiah(summary.totalAsetMesin) },
  ]);

  if (mode === 'summary') {
    drawSignatureBlock(doc, y + 3, printedAt, preparedBy);
    stampHeadersAndFooters(doc, tglAwal, tglAkhir, mode);
    const filename = `rekap-laba-rugi-danish-printcopy-${tglAwal}-${tglAkhir}.pdf`;
    doc.save(filename);
    return filename;
  }

  // FULL MODE: Detailed supporting schedules
  // II. Rincian Kas Harian
  doc.addPage();
  y = 16;
  y = drawSectionHeading(
    doc,
    y,
    'II',
    'Rincian Kas Harian',
    `Seluruh arus kas masuk dan keluar pada periode ${formatTanggalIndo(tglAwal)} s/d ${formatTanggalIndo(tglAkhir)}.`
  );

  const totalCashMasuk = summary.totalPendapatanKotor;
  const saldoKas = totalCashMasuk - summary.kasOut;
  y = drawMiniStatStrip(doc, y, [
    { label: 'Total Kas Masuk', value: formatRupiah(totalCashMasuk), color: COLOR_TEAL_DARK },
    { label: 'Total Kas OUT', value: formatRupiah(summary.kasOut), color: COLOR_ROSE_DARK },
    {
      label: 'Selisih Bersih Kas',
      value: formatRupiah(saldoKas),
      color: saldoKas < 0 ? COLOR_ROSE_DARK : COLOR_EMERALD_DARK,
    },
    { label: 'Jumlah Baris', value: `${summary.filteredCash.length} catatan` },
  ]);

  const sortedCash = [...summary.filteredCash].sort((a, b) => a.tanggal.localeCompare(b.tanggal));
  const cashRows: RowInput[] =
    sortedCash.length > 0
      ? sortedCash.map((c) => [
          c.tanggal,
          formatRupiah(c.cashDigital),
          formatRupiah(c.debitDigital),
          formatRupiah(c.cashFc),
          formatRupiah(c.debitFc),
          formatRupiah(c.out),
          c.keterangan || '-',
        ])
      : [
          [
            {
              content: 'Tidak ada catatan kas harian pada periode ini.',
              colSpan: 7,
              styles: { halign: 'center', textColor: COLOR_SLATE_500, fontStyle: 'italic' },
            },
          ],
        ];

  autoTable(doc, {
    startY: y,
    margin: { left: PAGE_MARGIN, right: PAGE_MARGIN, top: 15, bottom: 16 },
    head: [['TANGGAL', 'CASH DIG.', 'DEBIT DIG.', 'CASH FC', 'DEBIT FC', 'OUT', 'KETERANGAN']],
    body: cashRows,
    foot: [
      [
        'TOTAL',
        formatRupiah(summary.pendapatanCashDigital),
        formatRupiah(summary.pendapatanDebitDigital),
        formatRupiah(summary.pendapatanCashFc),
        formatRupiah(summary.pendapatanDebitFc),
        formatRupiah(summary.kasOut),
        '',
      ],
    ],
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 6.9,
      textColor: COLOR_SLATE_700,
      lineColor: COLOR_SLATE_200,
      lineWidth: 0.2,
      cellPadding: { top: 1.8, bottom: 1.8, left: 2, right: 2 },
    },
    headStyles: {
      fillColor: COLOR_TEAL_DARK,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 6.6,
    },
    footStyles: {
      fillColor: COLOR_SLATE_100,
      textColor: COLOR_SLATE_900,
      fontStyle: 'bold',
      fontSize: 6.9,
    },
    columnStyles: {
      0: { cellWidth: 19 },
      1: { cellWidth: 23, halign: 'right' },
      2: { cellWidth: 23, halign: 'right' },
      3: { cellWidth: 22, halign: 'right' },
      4: { cellWidth: 22, halign: 'right' },
      5: { cellWidth: 22, halign: 'right' },
      6: { cellWidth: 51 },
    },
  });

  // III. Rincian Order Digital
  y = getFinalY(doc, y) + 8;
  y = ensureSpace(doc, y, 36);
  y = drawSectionHeading(
    doc,
    y,
    'III',
    'Rincian Order Digital',
    `${summary.jumlahOrderDigital} order  •  Volume total ${formatM2(summary.totalVolumeM2)} m²  •  Total nilai ${formatRupiah(summary.totalOrderDigital)}`
  );

  const sortedOrders = [...summary.filteredOrders].sort((a, b) =>
    a.tanggal.localeCompare(b.tanggal)
  );
  const orderRows: RowInput[] =
    sortedOrders.length > 0
      ? sortedOrders.map((o) => [
          o.noNota,
          o.tanggal,
          o.namaCustomer || '-',
          o.namaProduk || '-',
          o.totalM2 > 0 ? formatM2(o.totalM2) : `${o.jumlah} pcs`,
          formatRupiah(o.subTotal),
          o.status,
        ])
      : [
          [
            {
              content: 'Tidak ada order digital pada periode ini.',
              colSpan: 7,
              styles: { halign: 'center', textColor: COLOR_SLATE_500, fontStyle: 'italic' },
            },
          ],
        ];

  autoTable(doc, {
    startY: y,
    margin: { left: PAGE_MARGIN, right: PAGE_MARGIN, top: 15, bottom: 16 },
    head: [['NO. NOTA', 'TANGGAL', 'CUSTOMER', 'PRODUK', 'QTY / M²', 'SUB TOTAL', 'STATUS']],
    body: orderRows,
    foot: [
      [
        { content: 'TOTAL ORDER DIGITAL', colSpan: 4 },
        `${formatM2(summary.totalVolumeM2)} m²`,
        formatRupiah(summary.totalOrderDigital),
        `${summary.jumlahOrderDigital} nota`,
      ],
    ],
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 7,
      textColor: COLOR_SLATE_700,
      lineColor: COLOR_SLATE_200,
      lineWidth: 0.2,
      cellPadding: { top: 1.8, bottom: 1.8, left: 2.2, right: 2.2 },
    },
    headStyles: {
      fillColor: COLOR_BLUE,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 6.7,
    },
    footStyles: {
      fillColor: COLOR_SLATE_100,
      textColor: COLOR_SLATE_900,
      fontStyle: 'bold',
      fontSize: 7,
    },
    columnStyles: {
      0: { cellWidth: 20, fontStyle: 'bold' },
      1: { cellWidth: 19 },
      2: { cellWidth: 34 },
      3: { cellWidth: 47 },
      4: { cellWidth: 19, halign: 'right' },
      5: { cellWidth: 26, halign: 'right' },
      6: { cellWidth: 17, halign: 'center' },
    },
  });

  // IV. Rincian Pembelian HPP (Bahan & ATK)
  y = getFinalY(doc, y) + 8;
  y = ensureSpace(doc, y, 36);
  y = drawSectionHeading(
    doc,
    y,
    'IV',
    'Rincian Pembelian HPP (Bahan & ATK)',
    `Bahan: ${formatRupiah(summary.pembelianBahan)}  •  ATK: ${formatRupiah(summary.pembelianAtk)}  •  Total HPP: ${formatRupiah(summary.totalHpp)}`
  );

  const combinedHpp = [
    ...summary.filteredBahan.map((b) => ({ ...b, kategori: 'Bahan' })),
    ...summary.filteredAtk.map((a) => ({ ...a, kategori: 'ATK' })),
  ].sort((a, b) => a.tanggal.localeCompare(b.tanggal));

  const hppRows: RowInput[] =
    combinedHpp.length > 0
      ? combinedHpp.map((item) => [
          item.tanggal,
          item.kategori,
          item.namaBarang,
          String(item.jumlah),
          formatRupiah(item.harga),
          formatRupiah(item.total),
          item.keterangan || '-',
        ])
      : [
          [
            {
              content: 'Tidak ada pembelian HPP Bahan atau ATK pada periode ini.',
              colSpan: 7,
              styles: { halign: 'center', textColor: COLOR_SLATE_500, fontStyle: 'italic' },
            },
          ],
        ];

  autoTable(doc, {
    startY: y,
    margin: { left: PAGE_MARGIN, right: PAGE_MARGIN, top: 15, bottom: 16 },
    head: [['TANGGAL', 'KATEGORI', 'NAMA BARANG', 'QTY', 'HARGA', 'TOTAL', 'KETERANGAN']],
    body: hppRows,
    foot: [
      [
        { content: 'TOTAL HPP (BAHAN + ATK)', colSpan: 5 },
        formatRupiah(summary.totalHpp),
        `${combinedHpp.length} item`,
      ],
    ],
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 7,
      textColor: COLOR_SLATE_700,
      lineColor: COLOR_SLATE_200,
      lineWidth: 0.2,
      cellPadding: { top: 1.8, bottom: 1.8, left: 2.2, right: 2.2 },
    },
    headStyles: {
      fillColor: COLOR_AMBER_DARK,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 6.7,
    },
    footStyles: {
      fillColor: COLOR_SLATE_100,
      textColor: COLOR_SLATE_900,
      fontStyle: 'bold',
      fontSize: 7,
    },
    columnStyles: {
      0: { cellWidth: 19 },
      1: { cellWidth: 16, halign: 'center' },
      2: { cellWidth: 46 },
      3: { cellWidth: 12, halign: 'right' },
      4: { cellWidth: 25, halign: 'right' },
      5: { cellWidth: 26, halign: 'right' },
      6: { cellWidth: 38 },
    },
  });

  // V. Rekap Aset Mesin & Beban Otomatis
  y = getFinalY(doc, y) + 8;
  y = ensureSpace(doc, y, 42);
  y = drawSectionHeading(
    doc,
    y,
    'V',
    'Daftar Aset Mesin & Beban Otomatis',
    `${machines.length} unit mesin  •  Perawatan 0,5% dan Penyusutan 1,5% dihitung otomatis dari Total Aset.`
  );

  const sortedMachines = [...machines].sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
  const machineRows: RowInput[] = sortedMachines.map((m, idx) => [
    String(idx + 1),
    m.unitMesin,
    formatRupiah(m.harga),
  ]);

  autoTable(doc, {
    startY: y,
    margin: { left: PAGE_MARGIN, right: PAGE_MARGIN, top: 15, bottom: 16 },
    head: [['NO', 'UNIT MESIN', 'HARGA ASET (Rp)']],
    body: machineRows,
    foot: [
      ['', 'Total Nilai Aset Mesin', formatRupiah(summary.totalAsetMesin)],
      ['', 'Beban Perawatan Mesin (0,5% / bulan)', formatRupiah(summary.perawatanMesin)],
      ['', 'Beban Penyusutan Mesin (1,5% / bulan)', formatRupiah(summary.penyusutanMesin)],
    ],
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 7.4,
      textColor: COLOR_SLATE_700,
      lineColor: COLOR_SLATE_200,
      lineWidth: 0.2,
      cellPadding: { top: 1.7, bottom: 1.7, left: 2.8, right: 2.8 },
    },
    headStyles: {
      fillColor: COLOR_NAVY,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 7.1,
    },
    footStyles: {
      fillColor: COLOR_SLATE_100,
      textColor: COLOR_SLATE_900,
      fontStyle: 'bold',
      fontSize: 7.4,
    },
    columnStyles: {
      0: { cellWidth: 12, halign: 'center' },
      1: { cellWidth: 126 },
      2: { cellWidth: 44, halign: 'right' },
    },
  });

  y = getFinalY(doc, y) + 8;
  drawSignatureBlock(doc, y, printedAt, preparedBy);

  stampHeadersAndFooters(doc, tglAwal, tglAkhir, mode);

  const filename = `laporan-keuangan-laba-rugi-danish-printcopy-${tglAwal}-${tglAkhir}.pdf`;
  doc.save(filename);
  return filename;
}

export interface ExportDailyReportPdfParams {
  rows: DailyCashReportRow[];
  totals: DailyCashReportTotals;
  tglAwal: string;
  tglAkhir: string;
  onlyPeriod: boolean;
  preparedBy?: string;
}

export function exportDailyReportPdf({
  rows,
  totals,
  tglAwal,
  tglAkhir,
  onlyPeriod,
  preparedBy,
}: ExportDailyReportPdfParams): string {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  }) as JsPdfWithAutoTable;

  const pageW = 297;
  const pageH = 210;
  const margin = 12;
  const contentW = pageW - margin * 2;
  const footerSafeY = pageH - 16;
  const printedAt = formatPrintedAt();

  const periodLabel = onlyPeriod
    ? `${formatTanggalIndo(tglAwal)} s/d ${formatTanggalIndo(tglAkhir)}`
    : rows.length > 0
      ? `Semua Data (${formatTanggalIndo(rows[rows.length - 1].tanggal)} s/d ${formatTanggalIndo(rows[0].tanggal)})`
      : 'Semua Data';

  // Header banner
  doc.setFillColor(...COLOR_NAVY);
  doc.rect(0, 0, pageW, 28, 'F');
  doc.setFillColor(...COLOR_TEAL_DARK);
  doc.rect(0, 28, pageW, 2, 'F');

  doc.setTextColor(148, 163, 184);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.text('DANISH PRINTCOPY  •  DIGITAL PRINTING & FOTOCOPY', margin, 9.5);

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text('Ringkasan Laporan Harian Kas & Omzet', margin, 18);

  doc.setTextColor(203, 213, 225);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.text(`Cakupan: ${periodLabel}`, margin, 24);

  doc.setTextColor(148, 163, 184);
  doc.setFontSize(7.2);
  doc.text('Tanggal Cetak', pageW - margin, 10.5, { align: 'right' });
  doc.setTextColor(248, 250, 252);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text(printedAt, pageW - margin, 15.5, { align: 'right' });
  doc.setTextColor(148, 163, 184);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  doc.text(`${rows.length} hari aktif  •  IDR`, pageW - margin, 24, { align: 'right' });

  // 4 KPI Cards
  let y = 35;
  const gap = 3.5;
  const cardW = (contentW - gap * 3) / 4;
  const cardH = 18;
  const isNegative = totals.saldoBersihHarian < 0;
  const activeDays = rows.length;
  const avgMasuk = activeDays > 0 ? totals.totalKasMasuk / activeDays : 0;

  const cards: Array<{
    label: string;
    value: string;
    meta: string;
    accent: [number, number, number];
    valueColor: [number, number, number];
    fill: [number, number, number];
  }> = [
    {
      label: 'TOTAL OMZET ORDER',
      value: formatRupiah(totals.omzetOrder),
      meta: `${totals.orderCount} order digital tercatat`,
      accent: COLOR_BLUE,
      valueColor: COLOR_SLATE_900,
      fill: COLOR_SLATE_50,
    },
    {
      label: 'TOTAL KAS MASUK',
      value: formatRupiah(totals.totalKasMasuk),
      meta: `Rata-rata: ${formatRupiah(avgMasuk)} / hari`,
      accent: COLOR_TEAL_DARK,
      valueColor: COLOR_TEAL_DARK,
      fill: COLOR_SLATE_50,
    },
    {
      label: 'TOTAL KAS KELUAR',
      value: formatRupiah(totals.totalKasKeluar),
      meta: `OUT ${formatRupiah(totals.kasOut)} + HPP ${formatRupiah(totals.totalHpp)}`,
      accent: COLOR_ROSE_DARK,
      valueColor: COLOR_ROSE_DARK,
      fill: COLOR_SLATE_50,
    },
    {
      label: isNegative ? 'DEFISIT BERSIH HARIAN' : 'SALDO BERSIH HARIAN',
      value: formatRupiah(totals.saldoBersihHarian),
      meta: `${activeDays} hari aktif tercatat`,
      accent: isNegative ? COLOR_ROSE_DARK : COLOR_EMERALD_DARK,
      valueColor: isNegative ? COLOR_ROSE_DARK : COLOR_EMERALD_DARK,
      fill: isNegative ? [255, 241, 242] : [236, 253, 245],
    },
  ];

  cards.forEach((card, idx) => {
    const x = margin + idx * (cardW + gap);
    doc.setFillColor(...card.fill);
    doc.setDrawColor(...COLOR_SLATE_200);
    doc.setLineWidth(0.25);
    doc.roundedRect(x, y, cardW, cardH, 1.4, 1.4, 'FD');

    doc.setFillColor(...card.accent);
    doc.rect(x, y, cardW, 1.4, 'F');

    doc.setTextColor(...COLOR_SLATE_500);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.4);
    doc.text(card.label, x + 3, y + 5.6);

    doc.setTextColor(...card.valueColor);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.text(card.value, x + 3, y + 11.4, { maxWidth: cardW - 6 });

    doc.setTextColor(...COLOR_SLATE_500);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.6);
    doc.text(card.meta, x + 3, y + 15.6, { maxWidth: cardW - 6 });
  });

  y += cardH + 6;

  // Daily breakdown table
  const bodyRows: RowInput[] =
    rows.length > 0
      ? rows.map((r) => [
          formatTanggalIndo(r.tanggal),
          String(r.orderCount),
          formatRupiah(r.omzetOrder),
          formatRupiah(r.totalDigital),
          formatRupiah(r.totalFc),
          formatRupiah(r.totalKasMasuk),
          formatRupiah(r.kasOut),
          formatRupiah(r.totalHpp),
          formatRupiah(r.totalKasKeluar),
          formatRupiah(r.saldoBersihHarian),
        ])
      : [
          [
            {
              content: 'Tidak ada data transaksi pada cakupan tanggal ini.',
              colSpan: 10,
              styles: { halign: 'center', textColor: COLOR_SLATE_500, fontStyle: 'italic' },
            },
          ],
        ];

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin, top: 14, bottom: 16 },
    head: [
      [
        'TANGGAL',
        'ORDER',
        'OMZET ORDER',
        'DIGITAL',
        'FOTOCOPY',
        'KAS MASUK',
        'OUT KAS',
        'HPP BHN/ATK',
        'KAS KELUAR',
        'SALDO BERSIH',
      ],
    ],
    body: bodyRows,
    foot: [
      [
        'TOTAL',
        String(totals.orderCount),
        formatRupiah(totals.omzetOrder),
        formatRupiah(totals.totalDigital),
        formatRupiah(totals.totalFc),
        formatRupiah(totals.totalKasMasuk),
        formatRupiah(totals.kasOut),
        formatRupiah(totals.totalHpp),
        formatRupiah(totals.totalKasKeluar),
        formatRupiah(totals.saldoBersihHarian),
      ],
    ],
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 7.4,
      textColor: COLOR_SLATE_700,
      lineColor: COLOR_SLATE_200,
      lineWidth: 0.2,
      cellPadding: { top: 2, bottom: 2, left: 2.2, right: 2.2 },
    },
    headStyles: {
      fillColor: COLOR_TEAL_DARK,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 6.9,
      halign: 'right',
    },
    footStyles: {
      fillColor: COLOR_SLATE_100,
      textColor: COLOR_SLATE_900,
      fontStyle: 'bold',
      fontSize: 7.4,
      halign: 'right',
    },
    columnStyles: {
      0: { cellWidth: 28, halign: 'left' },
      1: { cellWidth: 14, halign: 'center' },
      2: { cellWidth: 30, halign: 'right' },
      3: { cellWidth: 28, halign: 'right' },
      4: { cellWidth: 28, halign: 'right' },
      5: { cellWidth: 30, halign: 'right', fontStyle: 'bold', textColor: COLOR_TEAL_DARK },
      6: { cellWidth: 27, halign: 'right' },
      7: { cellWidth: 28, halign: 'right' },
      8: { cellWidth: 29, halign: 'right', textColor: COLOR_ROSE_DARK },
      9: { cellWidth: 31, halign: 'right', fontStyle: 'bold' },
    },
    didParseCell: (data) => {
      if (data.section === 'head' && data.column.index === 0) data.cell.styles.halign = 'left';
      if (data.section === 'head' && data.column.index === 1) data.cell.styles.halign = 'center';
      if (data.section === 'foot' && data.column.index === 0) data.cell.styles.halign = 'left';
      if (data.section === 'foot' && data.column.index === 1) data.cell.styles.halign = 'center';
      if (data.section === 'body' && data.column.index === 9 && rows[data.row.index]) {
        data.cell.styles.textColor =
          rows[data.row.index].saldoBersihHarian < 0 ? COLOR_ROSE_DARK : COLOR_EMERALD_DARK;
      }
      if (data.section === 'foot' && data.column.index === 9) {
        data.cell.styles.textColor =
          totals.saldoBersihHarian < 0 ? COLOR_ROSE_DARK : COLOR_EMERALD_DARK;
      }
    },
  });

  // Signature block
  let sigY = getFinalY(doc, y) + 7;
  if (sigY + 30 > footerSafeY) {
    doc.addPage();
    sigY = 20;
  }

  const colW = 72;
  const leftX = margin + 10;
  const rightX = pageW - margin - colW - 10;

  doc.setDrawColor(...COLOR_SLATE_200);
  doc.setLineWidth(0.25);
  doc.line(margin, sigY, pageW - margin, sigY);
  sigY += 6;

  doc.setTextColor(...COLOR_SLATE_700);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text('Disiapkan oleh,', leftX + colW / 2, sigY, { align: 'center' });
  doc.text('Mengetahui / Pemilik,', rightX + colW / 2, sigY, { align: 'center' });

  const lineY = sigY + 16;
  doc.setDrawColor(...COLOR_SLATE_500);
  doc.setLineWidth(0.3);
  doc.line(leftX, lineY, leftX + colW, lineY);
  doc.line(rightX, lineY, rightX + colW, lineY);

  doc.setTextColor(...COLOR_SLATE_900);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text(preparedBy?.trim() || 'Admin Pembukuan', leftX + colW / 2, lineY + 4.2, {
    align: 'center',
  });
  doc.text('Pemilik Danish Printcopy', rightX + colW / 2, lineY + 4.2, { align: 'center' });

  // Running headers & footers
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    if (i > 1) {
      doc.setFillColor(...COLOR_SLATE_100);
      doc.rect(0, 0, pageW, 9.5, 'F');
      doc.setDrawColor(...COLOR_SLATE_200);
      doc.setLineWidth(0.2);
      doc.line(0, 9.5, pageW, 9.5);
      doc.setTextColor(...COLOR_SLATE_700);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.2);
      doc.text('Danish Printcopy — Ringkasan Laporan Harian', margin, 6.2);
      doc.setTextColor(...COLOR_SLATE_500);
      doc.setFont('helvetica', 'normal');
      doc.text(periodLabel, pageW - margin, 6.2, { align: 'right' });
    }

    const footLineY = pageH - 11;
    doc.setDrawColor(...COLOR_SLATE_200);
    doc.setLineWidth(0.2);
    doc.line(margin, footLineY, pageW - margin, footLineY);
    doc.setTextColor(...COLOR_SLATE_500);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.9);
    doc.text(`Danish Printcopy — Laporan Harian Otomatis  |  ${periodLabel}`, margin, footLineY + 4.4);
    doc.setFont('helvetica', 'bold');
    doc.text(`Halaman ${i} dari ${totalPages}`, pageW - margin, footLineY + 4.4, {
      align: 'right',
    });
  }

  const filename = onlyPeriod
    ? `laporan-harian-danish-printcopy-${tglAwal}-${tglAkhir}.pdf`
    : 'laporan-harian-danish-printcopy-semua.pdf';
  doc.save(filename);
  return filename;
}

export interface InvoiceStoreProfile {
  name: string;
  address: string;
  phoneDisplay: string;
  bankAccountLine: string;
  notaDisclaimer: string;
}

export function exportOrderInvoicePdf(
  order: OrderRecord,
  storeProfile?: InvoiceStoreProfile
): string {
  const store: InvoiceStoreProfile = storeProfile ?? {
    name: STORE_INFO.name,
    address: STORE_INFO.address,
    phoneDisplay: STORE_INFO.phoneDisplay,
    bankAccountLine: STORE_INFO.bankAccountLine,
    notaDisclaimer: STORE_INFO.notaDisclaimer,
  };

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  }) as JsPdfWithAutoTable;

  const printedAt = formatPrintedAt();
  const lineItems = getOrderLineItems(order);
  const totalVolume = lineItems.reduce((s, it) => s + (it.totalM2 || 0), 0);
  const totalCetak = lineItems.reduce((s, it) => s + (it.total || 0), 0);
  const totalFinishing = lineItems.reduce((s, it) => s + (it.finishing || 0), 0);
  const totalDesain = lineItems.reduce((s, it) => s + (it.desain || 0), 0);
  const grandTotal = lineItems.reduce((s, it) => s + (it.subTotal || 0), 0);
  const payState = getOrderPaymentState({ ...order, subTotal: grandTotal });

  // Top dark navy header banner
  doc.setFillColor(...COLOR_NAVY);
  doc.rect(0, 0, PAGE_WIDTH, 34, 'F');
  doc.setFillColor(...COLOR_BLUE);
  doc.rect(0, 34, PAGE_WIDTH, 2, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text(store.name.toUpperCase(), PAGE_MARGIN, 14);

  doc.setTextColor(203, 213, 225);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  const addrLines = doc.splitTextToSize(store.address, 110);
  doc.text(addrLines, PAGE_MARGIN, 20.5);
  doc.text(`Telp./WA: ${store.phoneDisplay}`, PAGE_MARGIN, 28.5);

  doc.setTextColor(148, 163, 184);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('INVOICE / NOTA PENJUALAN', PAGE_WIDTH - PAGE_MARGIN, 12, { align: 'right' });

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13.5);
  doc.text(order.noNota || '-', PAGE_WIDTH - PAGE_MARGIN, 19.5, { align: 'right' });

  doc.setTextColor(203, 213, 225);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text(`Tanggal: ${formatTanggalIndo(order.tanggal)}`, PAGE_WIDTH - PAGE_MARGIN, 25.5, {
    align: 'right',
  });
  doc.text(`Dicetak: ${printedAt}`, PAGE_WIDTH - PAGE_MARGIN, 30.2, { align: 'right' });

  // Customer & Order Meta card
  let y = 43;
  doc.setFillColor(...COLOR_SLATE_50);
  doc.setDrawColor(...COLOR_SLATE_200);
  doc.setLineWidth(0.25);
  doc.roundedRect(PAGE_MARGIN, y, CONTENT_WIDTH, 24, 1.5, 1.5, 'FD');

  doc.setTextColor(...COLOR_SLATE_500);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.text('KEPADA YTH.', PAGE_MARGIN + 4.5, y + 6);
  doc.text('STATUS & PENGIRIMAN', PAGE_WIDTH - PAGE_MARGIN - 4.5, y + 6, { align: 'right' });

  doc.setTextColor(...COLOR_SLATE_900);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(order.namaCustomer || 'Umum / Walk-in', PAGE_MARGIN + 4.5, y + 12.2);

  doc.setTextColor(...COLOR_SLATE_700);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.text(`Telp./WA: ${order.noTelepon || '-'}`, PAGE_MARGIN + 4.5, y + 17.5);
  doc.text(`Platform: ${order.platform}`, PAGE_MARGIN + 4.5, y + 21.8);

  doc.setTextColor(
    ...(payState.isUnpaid ? COLOR_ROSE_DARK : COLOR_EMERALD_DARK)
  );
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(order.status, PAGE_WIDTH - PAGE_MARGIN - 4.5, y + 12.2, { align: 'right' });

  doc.setTextColor(...COLOR_SLATE_700);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.text(
    `Barang: ${order.statusBarang || 'Masih Ditoko'}`,
    PAGE_WIDTH - PAGE_MARGIN - 4.5,
    y + 17.5,
    { align: 'right' }
  );
  doc.text(
    order.deadline ? `Deadline: ${formatTanggalIndo(order.deadline)}` : `${lineItems.length} item produk`,
    PAGE_WIDTH - PAGE_MARGIN - 4.5,
    y + 21.8,
    { align: 'right' }
  );

  // Itemized products table
  y += 30;
  const itemRows: RowInput[] = lineItems.map((it, idx) => {
    const prodLabel = it.bahan ? `${it.namaProduk}\nBahan: ${it.bahan}` : it.namaProduk;
    const sizeLabel =
      it.totalM2 > 0
        ? `${it.panjang}×${it.lebar}m × ${it.jumlah}\n(${formatM2(it.totalM2)} m²)`
        : `${it.jumlah} pcs`;
    return [
      String(idx + 1),
      prodLabel,
      sizeLabel,
      formatRupiah(it.harga),
      formatRupiah((it.finishing || 0) + (it.desain || 0)),
      formatRupiah(it.subTotal),
    ];
  });

  autoTable(doc, {
    startY: y,
    margin: { left: PAGE_MARGIN, right: PAGE_MARGIN, bottom: 20 },
    head: [['NO', 'PRODUK & BAHAN', 'UKURAN / QTY', 'HARGA', 'FIN + DESAIN', 'SUBTOTAL']],
    body: itemRows,
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 8.2,
      textColor: COLOR_SLATE_700,
      lineColor: COLOR_SLATE_200,
      lineWidth: 0.2,
      cellPadding: { top: 2.6, bottom: 2.6, left: 3, right: 3 },
      valign: 'top',
    },
    headStyles: {
      fillColor: COLOR_NAVY,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 7.5,
      halign: 'left',
    },
    columnStyles: {
      0: { cellWidth: 11, halign: 'center' },
      1: { cellWidth: 66 },
      2: { cellWidth: 30, halign: 'right' },
      3: { cellWidth: 24, halign: 'right' },
      4: { cellWidth: 24, halign: 'right' },
      5: { cellWidth: 27, halign: 'right', fontStyle: 'bold', textColor: COLOR_SLATE_900 },
    },
    didParseCell: (data) => {
      if (data.section === 'head') {
        if (data.column.index === 0) data.cell.styles.halign = 'center';
        if (data.column.index >= 2) data.cell.styles.halign = 'right';
      }
    },
  });

  // Totals & Notes block
  y = ensureSpace(doc, getFinalY(doc, y) + 6, 48);
  const notesW = 98;
  const totalsX = PAGE_MARGIN + notesW + 8;
  const totalsW = CONTENT_WIDTH - notesW - 8;

  doc.setTextColor(...COLOR_SLATE_900);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.text('Catatan:', PAGE_MARGIN, y + 4);

  doc.setTextColor(...COLOR_SLATE_700);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  const noteText =
    order.keterangan || `Terima kasih atas kepercayaan Anda mencetak di ${store.name}.`;
  doc.text(doc.splitTextToSize(noteText, notesW), PAGE_MARGIN, y + 9);

  if (totalVolume > 0) {
    doc.setTextColor(...COLOR_SLATE_500);
    doc.setFontSize(7.6);
    doc.text(`Total Volume Cetak: ${formatM2(totalVolume)} m²`, PAGE_MARGIN, y + 23);
  }

  // Right summary rows
  let ty = y + 3;
  const drawSummaryLine = (
    label: string,
    val: string,
    bold = false,
    color: [number, number, number] = COLOR_SLATE_700,
    fontSize = 8.2
  ) => {
    doc.setTextColor(...color);
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(fontSize);
    doc.text(label, totalsX, ty);
    doc.text(val, totalsX + totalsW, ty, { align: 'right' });
    ty += 5.4;
  };

  drawSummaryLine('Total Cetak', formatRupiah(totalCetak));
  if (totalFinishing > 0) drawSummaryLine('Total Finishing', formatRupiah(totalFinishing));
  if (totalDesain > 0) drawSummaryLine('Total Desain', formatRupiah(totalDesain));

  doc.setDrawColor(...COLOR_NAVY);
  doc.setLineWidth(0.5);
  doc.line(totalsX, ty - 2, totalsX + totalsW, ty - 2);
  ty += 2.2;
  drawSummaryLine('TOTAL TAGIHAN', formatRupiah(grandTotal), true, COLOR_BLUE, 10.5);

  if (payState.isUnpaid) {
    ty += 0.5;
    drawSummaryLine('Dibayar / DP', formatRupiah(payState.jumlahBayar), false, COLOR_SLATE_700, 8.2);
    drawSummaryLine('Sisa Tagihan', formatRupiah(payState.sisaTagihan), true, COLOR_ROSE_DARK, 9);
  }

  // Payment info box
  y = ensureSpace(doc, Math.max(y + 30, ty + 4), 26);
  doc.setFillColor(...COLOR_SLATE_50);
  doc.setDrawColor(...COLOR_SLATE_200);
  doc.setLineWidth(0.25);
  doc.roundedRect(PAGE_MARGIN, y, CONTENT_WIDTH, 18, 1.5, 1.5, 'FD');

  doc.setTextColor(...COLOR_SLATE_500);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.8);
  doc.text('INFORMASI PEMBAYARAN', PAGE_MARGIN + 4.5, y + 5.5);

  doc.setTextColor(...COLOR_SLATE_900);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text(store.bankAccountLine, PAGE_MARGIN + 4.5, y + 10.5, { maxWidth: CONTENT_WIDTH - 9 });

  doc.setTextColor(...COLOR_SLATE_500);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.4);
  doc.text(
    `Atau scan QRIS ${store.name} (NMID: ${STORE_INFO.qrisNmid})`,
    PAGE_MARGIN + 4.5,
    y + 15
  );

  // Disclaimer box
  y += 22;
  doc.setFillColor(255, 251, 235);
  doc.setDrawColor(253, 230, 138);
  const discLines = doc.splitTextToSize(store.notaDisclaimer, CONTENT_WIDTH - 9);
  const discH = Math.max(10, discLines.length * 4 + 4.5);
  doc.roundedRect(PAGE_MARGIN, y, CONTENT_WIDTH, discH, 1.5, 1.5, 'FD');
  doc.setTextColor(120, 53, 15);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.6);
  doc.text(discLines, PAGE_MARGIN + 4.5, y + 5.2);

  // Signatures
  y = ensureSpace(doc, y + discH + 10, 32);
  const sigW = 68;
  const sigLeftX = PAGE_MARGIN + 10;
  const sigRightX = PAGE_WIDTH - PAGE_MARGIN - sigW - 10;

  doc.setTextColor(...COLOR_SLATE_700);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.text('Penerima,', sigLeftX + sigW / 2, y, { align: 'center' });
  doc.text('Hormat Kami,', sigRightX + sigW / 2, y, { align: 'center' });

  const sigLineY = y + 20;
  doc.setDrawColor(...COLOR_SLATE_500);
  doc.setLineWidth(0.25);
  doc.line(sigLeftX, sigLineY, sigLeftX + sigW, sigLineY);
  doc.line(sigRightX, sigLineY, sigRightX + sigW, sigLineY);

  doc.setTextColor(...COLOR_SLATE_900);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.text(`( ${order.namaCustomer || 'Pelanggan'} )`, sigLeftX + sigW / 2, sigLineY + 4.5, {
    align: 'center',
  });
  doc.text(store.name, sigRightX + sigW / 2, sigLineY + 4.5, { align: 'center' });

  // Footer
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    const footY = PAGE_HEIGHT - 12;
    doc.setDrawColor(...COLOR_SLATE_200);
    doc.setLineWidth(0.2);
    doc.line(PAGE_MARGIN, footY, PAGE_WIDTH - PAGE_MARGIN, footY);
    doc.setTextColor(...COLOR_SLATE_500);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.text(`${store.name} — Invoice ${order.noNota}`, PAGE_MARGIN, footY + 4.5);
    doc.text(`Halaman ${i} dari ${totalPages}`, PAGE_WIDTH - PAGE_MARGIN, footY + 4.5, {
      align: 'right',
    });
  }

  const safeNota = (order.noNota || 'nota').replace(/[^a-zA-Z0-9_-]+/g, '-');
  const filename = `invoice-${safeNota}-${order.tanggal || 'order'}.pdf`;
  doc.save(filename);
  return filename;
}


