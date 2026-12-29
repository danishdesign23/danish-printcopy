import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { STORE_IDENTITY, formatRupiah } from '../data/initialData';
import { StoreIdentity } from '../types/bookkeeping';

export interface LabaRugiBebanRow {
  komponen: string;
  effectiveJumlah: number;
  keterangan: string;
}

export interface LabaRugiPdfPayload {
  monthLabel: string;
  cashDigital: number;
  debitDigital: number;
  cashFc: number;
  debitFc: number;
  totalPendapatan: number;
  hppBahan: number;
  hppAtk: number;
  totalHpp: number;
  labaKotor: number;
  resolvedBeban: LabaRugiBebanRow[];
  lainLainOut: number;
  totalBeban: number;
  labaBersih: number;
  totalAsetMesin: number;
  totalUnitMesin: number;
  store?: StoreIdentity;
}

async function loadLogoDataUrl(src: string): Promise<{ dataUrl: string; width: number; height: number } | null> {
  try {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Failed to load logo'));
      img.src = src;
    });
    const targetW = 600;
    const scale = targetW / (img.naturalWidth || targetW);
    const targetH = Math.max(1, Math.round((img.naturalHeight || 200) * scale));
    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, targetW, targetH);
    return {
      dataUrl: canvas.toDataURL('image/png'),
      width: targetW,
      height: targetH,
    };
  } catch {
    return null;
  }
}

export async function exportLabaRugiPdf(data: LabaRugiPdfPayload): Promise<void> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 14;
  const contentWidth = pageWidth - marginX * 2;

  const store = data.store || STORE_IDENTITY;
  const qrisNmid = store.qrisNmid || 'ID1025456533021';

  // Brand logo + store header
  const logo = await loadLogoDataUrl('/assets/aistudio/logo_danish_d34d6b53.png');
  let leftY = 14;
  if (logo) {
    const logoW = 42;
    const logoH = (logoW * logo.height) / logo.width;
    doc.addImage(logo.dataUrl, 'PNG', marginX, 11, logoW, logoH);
    leftY = 11 + logoH + 3.5;
  } else {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(15, 23, 42);
    doc.text(store.namaPendek.toUpperCase(), marginX, 18);
    leftY = 23;
  }

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text('Digital Printing & Fotocopy', marginX, leftY);
  doc.text(store.alamat, marginX, leftY + 4);
  doc.text(`Telp./WA: ${store.telepon}  |  IG/TikTok: ${store.instagram}`, marginX, leftY + 8);

  // Right-aligned document metadata
  const exportedDate = new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(30, 86, 160);
  doc.text('LAPORAN LABA RUGI', pageWidth - marginX, 16, { align: 'right' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text(`Periode: ${data.monthLabel}`, pageWidth - marginX, 22, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(`Diekspor: ${exportedDate}`, pageWidth - marginX, 27, { align: 'right' });
  doc.text('Blok Sheet: AT3:AV34', pageWidth - marginX, 31, { align: 'right' });

  // Divider line
  const dividerY = Math.max(leftY + 11, 35);
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.6);
  doc.line(marginX, dividerY, pageWidth - marginX, dividerY);

  // Compact KPI summary strip
  const kpiY = dividerY + 4;
  const kpiGap = 3;
  const kpiW = (contentWidth - kpiGap * 3) / 4;
  const kpiItems = [
    { label: 'Total Pendapatan', value: formatRupiah(data.totalPendapatan), color: [15, 23, 42] as [number, number, number] },
    { label: 'Total HPP', value: formatRupiah(data.totalHpp), color: [15, 23, 42] as [number, number, number] },
    { label: 'Total Beban', value: formatRupiah(data.totalBeban), color: [15, 23, 42] as [number, number, number] },
    {
      label: data.labaBersih >= 0 ? 'Laba Bersih' : 'Rugi Bersih',
      value: formatRupiah(data.labaBersih),
      color: (data.labaBersih >= 0 ? [21, 128, 61] : [185, 28, 28]) as [number, number, number],
    },
  ];

  kpiItems.forEach((item, idx) => {
    const x = marginX + idx * (kpiW + kpiGap);
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 230, 236);
    doc.setLineWidth(0.25);
    doc.roundedRect(x, kpiY, kpiW, 14, 1.5, 1.5, 'FD');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    doc.text(item.label, x + 3, kpiY + 5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...item.color);
    doc.text(item.value, x + 3, kpiY + 10.8);
  });

  // Build structured table rows with visual row kinds
  type RowMeta = 'section' | 'normal' | 'subtotal' | 'gross' | 'net-profit' | 'net-loss';
  const rows: Array<[string, string, string]> = [];
  const rowMeta: RowMeta[] = [];

  const pushRow = (label: string, amount: string, note: string, meta: RowMeta) => {
    rows.push([label, amount, note]);
    rowMeta.push(meta);
  };

  pushRow('Pendapatan', '', '', 'section');
  pushRow('   Pendapatan Cash Digital', formatRupiah(data.cashDigital), 'Otomatis dari Kas Harian (=V100)', 'normal');
  pushRow('   Pendapatan Debit Digital', formatRupiah(data.debitDigital), 'Otomatis dari Kas Harian (=W100)', 'normal');
  pushRow('   Pendapatan Cash FC', formatRupiah(data.cashFc), 'Otomatis dari Kas Harian (=X100)', 'normal');
  pushRow('   Pendapatan Debit FC', formatRupiah(data.debitFc), 'Otomatis dari Kas Harian (=Y100)', 'normal');
  pushRow('Total Pendapatan Kotor', formatRupiah(data.totalPendapatan), 'SUM(AU5:AU8)', 'subtotal');

  pushRow('Harga Pokok Penjualan (HPP)', '', '', 'section');
  pushRow('   Pembelian Tinta, Bahan Digital Printing', formatRupiah(data.hppBahan), 'Otomatis dari Pembelian Bahan (=AG100)', 'normal');
  pushRow('   Pembelian ATK & Kertas', formatRupiah(data.hppAtk), 'Otomatis dari Pembelian ATK (=AN100)', 'normal');
  pushRow('Total HPP', formatRupiah(data.totalHpp), 'SUM(AU12:AU13)', 'subtotal');

  pushRow('Laba Kotor (Pendapatan - HPP)', formatRupiah(data.labaKotor), 'AU9 - AU14', 'gross');

  pushRow('Beban Operasional (Pos Beban Tetap & Operasional Harian)', '', '', 'section');
  data.resolvedBeban.forEach((b) => {
    pushRow(`   ${b.komponen}`, formatRupiah(b.effectiveJumlah), b.keterangan || '-', 'normal');
  });
  pushRow('   Lain-lain (Operasional Harian / OUT)', formatRupiah(data.lainLainOut), 'Otomatis dari Kas Harian (=Z100)', 'normal');
  pushRow('Total Beban', formatRupiah(data.totalBeban), 'SUM(AU19:AU31)', 'subtotal');

  pushRow(
    'Laba Bersih (Laba Kotor - Total Beban)',
    formatRupiah(data.labaBersih),
    data.labaBersih >= 0 ? 'Laba operasional positif' : 'Rugi / belum menutup beban tetap',
    data.labaBersih >= 0 ? 'net-profit' : 'net-loss'
  );

  autoTable(doc, {
    startY: kpiY + 18,
    margin: { left: marginX, right: marginX, bottom: 18 },
    head: [['Komponen', 'Jumlah (Rp)', 'Keterangan / Sumber Rumus']],
    body: rows,
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 8,
      cellPadding: { top: 2.3, right: 3, bottom: 2.3, left: 3 },
      textColor: [30, 41, 59],
      lineColor: [226, 232, 240],
      lineWidth: 0.2,
    },
    headStyles: {
      fillColor: [15, 23, 42],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8,
    },
    columnStyles: {
      0: { cellWidth: 82 },
      1: { cellWidth: 40, halign: 'right' },
      2: { cellWidth: contentWidth - 122, textColor: [100, 116, 139] },
    },
    didParseCell: (hookData) => {
      if (hookData.section !== 'body') return;
      const meta = rowMeta[hookData.row.index];
      if (meta === 'section') {
        hookData.cell.styles.fillColor = [241, 245, 249];
        hookData.cell.styles.fontStyle = 'bold';
        hookData.cell.styles.textColor = [15, 23, 42];
        if (hookData.column.index === 0) {
          hookData.cell.colSpan = 3;
        }
      } else if (meta === 'subtotal') {
        hookData.cell.styles.fillColor = [239, 246, 255];
        hookData.cell.styles.fontStyle = 'bold';
        hookData.cell.styles.textColor = [15, 23, 42];
      } else if (meta === 'gross') {
        hookData.cell.styles.fillColor = [226, 232, 240];
        hookData.cell.styles.fontStyle = 'bold';
        hookData.cell.styles.textColor = [15, 23, 42];
      } else if (meta === 'net-profit') {
        hookData.cell.styles.fillColor = [236, 253, 245];
        hookData.cell.styles.fontStyle = 'bold';
        hookData.cell.styles.fontSize = 9;
        hookData.cell.styles.textColor = hookData.column.index === 1 ? [22, 101, 52] : [15, 23, 42];
      } else if (meta === 'net-loss') {
        hookData.cell.styles.fillColor = [254, 242, 242];
        hookData.cell.styles.fontStyle = 'bold';
        hookData.cell.styles.fontSize = 9;
        hookData.cell.styles.textColor = hookData.column.index === 1 ? [153, 27, 27] : [15, 23, 42];
      }
    },
  });

  // Footer note below table
  const lastTable = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable;
  const finalY = (lastTable?.finalY ?? 220) + 6;
  if (finalY + 14 < pageHeight - 12) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `Dasar penyusutan & perawatan mesin: ${data.totalUnitMesin} unit aset mesin senilai ${formatRupiah(data.totalAsetMesin)}.`,
      marginX,
      finalY
    );
    doc.text(
      `Info Rekening: ${store.rekeningNama} — ${store.rekeningBank} ${store.rekeningNomor}  |  QRIS NMID: ${qrisNmid}`,
      marginX,
      finalY + 4.2
    );
  }

  // Page numbering across all pages
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `${store.namaPendek} — ${store.subjudul}`,
      marginX,
      pageHeight - 8
    );
    doc.text(
      `Halaman ${i} dari ${totalPages}`,
      pageWidth - marginX,
      pageHeight - 8,
      { align: 'right' }
    );
  }

  const safeMonth = data.monthLabel
    .trim()
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  doc.save(`Laporan-Laba-Rugi-Danish-Printcopy-${safeMonth || 'Bulanan'}.pdf`);
}
