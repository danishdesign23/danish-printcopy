import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { PenjualanItem, StoreIdentity } from '../types/bookkeeping';
import { formatDateId, formatRupiah, getOrderPaidAndPiutang } from '../data/initialData';

export type NotaPdfFormat = 'a5' | 'thermal80' | 'thermal58';

async function loadLogoDataUrl(src: string): Promise<{ dataUrl: string; width: number; height: number } | null> {
  try {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Logo failed'));
      img.src = src;
    });
    const targetW = 480;
    const scale = targetW / (img.naturalWidth || targetW);
    const targetH = Math.max(1, Math.round((img.naturalHeight || 160) * scale));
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

export async function exportNotaPdf(
  order: PenjualanItem,
  items: PenjualanItem[],
  store: StoreIdentity,
  format: NotaPdfFormat
): Promise<void> {
  const logo = await loadLogoDataUrl('/assets/aistudio/logo_danish_d34d6b53.png');
  const grandTotal = items.reduce((sum, it) => sum + it.subTotal, 0);
  const { paid, piutang } = getOrderPaidAndPiutang({
    subTotal: grandTotal,
    metodeBayar: order.metodeBayar,
  });
  const qrisNmid = store.qrisNmid || 'ID1025456533021';
  const safeNota = (order.noNota || 'Nota').replace(/[^a-zA-Z0-9-]+/g, '-');

  if (format === 'a5') {
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a5' });
    const pw = doc.internal.pageSize.getWidth();
    const mx = 10;
    let y = 10;

    if (logo) {
      const lw = 36;
      const lh = (lw * logo.height) / logo.width;
      doc.addImage(logo.dataUrl, 'PNG', mx, y, lw, lh);
      y += lh + 2.5;
    } else {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(15, 23, 42);
      doc.text(store.namaPendek.toUpperCase(), mx, y + 4);
      y += 7;
    }

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(71, 85, 105);
    doc.text('Digital Printing & Fotocopy', mx, y);
    const addrLines = doc.splitTextToSize(store.alamat, 72);
    doc.text(addrLines, mx, y + 3.5);
    const afterAddr = y + 3.5 + addrLines.length * 3.2;
    doc.text(`Telp./WA: ${store.telepon}`, mx, afterAddr);
    doc.text(`IG ${store.instagram} | TikTok ${store.tiktok}`, mx, afterAddr + 3.3);

    // Right side metadata
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(30, 86, 160);
    doc.text('NOTA TRANSAKSI', pw - mx, 13, { align: 'right' });
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    doc.text(order.noNota, pw - mx, 18, { align: 'right' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(71, 85, 105);
    doc.text(`Tanggal: ${formatDateId(order.tanggal)}`, pw - mx, 22, { align: 'right' });
    doc.text(`Platform: ${order.platform}`, pw - mx, 25.5, { align: 'right' });

    const divY = Math.max(afterAddr + 6, 30);
    doc.setDrawColor(15, 23, 42);
    doc.setLineWidth(0.5);
    doc.line(mx, divY, pw - mx, divY);

    // Customer & Status strip
    const custY = divY + 5;
    doc.setFontSize(6.8);
    doc.setTextColor(100, 116, 139);
    doc.text('CUSTOMER', mx, custY);
    doc.text('PEMBAYARAN & STATUS', pw - mx, custY, { align: 'right' });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(15, 23, 42);
    doc.text(order.namaCustomer || '-', mx, custY + 4);
    doc.text(order.metodeBayar, pw - mx, custY + 4, { align: 'right' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(71, 85, 105);
    doc.text(order.noTelepon || '-', mx, custY + 7.5);
    doc.text(order.status, pw - mx, custY + 7.5, { align: 'right' });

    autoTable(doc, {
      startY: custY + 11,
      margin: { left: mx, right: mx },
      head: [['Produk / Bahan', 'Ukuran', 'Qty', 'Harga', 'Desain', 'Subtotal']],
      body: items.map((it) => {
        const desc = [
          it.namaProduk,
          [it.bahan, it.finishing ? `Fin: ${it.finishing}` : ''].filter(Boolean).join(' · '),
        ]
          .filter(Boolean)
          .join('\n');
        const ukuran =
          it.panjang > 0 && it.lebar > 0
            ? `${it.panjang}x${it.lebar}m\n(${it.totalM2.toFixed(2)}m²)`
            : '-';
        return [
          desc,
          ukuran,
          String(it.jumlah),
          formatRupiah(it.hargaSatuan),
          formatRupiah((it.desain || 0) + (it.biayaFinishing || 0)),
          formatRupiah(it.subTotal),
        ];
      }),
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: 6.9,
        cellPadding: 2,
        textColor: [30, 41, 59],
        lineColor: [226, 232, 240],
        lineWidth: 0.2,
      },
      headStyles: {
        fillColor: [15, 23, 42],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
      },
      columnStyles: {
        0: { cellWidth: 46 },
        1: { cellWidth: 19, halign: 'right' },
        2: { cellWidth: 10, halign: 'right' },
        3: { cellWidth: 18, halign: 'right' },
        4: { cellWidth: 16, halign: 'right' },
        5: { cellWidth: pw - mx * 2 - 109, halign: 'right', fontStyle: 'bold' },
      },
    });

    const lastY = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 120) + 5;

    // Left: payment info box
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(mx, lastY, 68, 22, 1.5, 1.5, 'FD');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(100, 116, 139);
    doc.text('TRANSFER PEMBAYARAN', mx + 3, lastY + 4);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(15, 23, 42);
    doc.text(`${store.rekeningBank} — ${store.rekeningNomor}`, mx + 3, lastY + 8);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.9);
    doc.text(`a.n. ${store.rekeningNama}`, mx + 3, lastY + 11.5);
    doc.text(`QRIS NMID: ${qrisNmid}`, mx + 3, lastY + 15.5);
    if (order.catatan) {
      doc.setFontSize(6.4);
      doc.setTextColor(71, 85, 105);
      const note = doc.splitTextToSize(`Catatan: ${order.catatan}`, 62);
      doc.text(note[0], mx + 3, lastY + 19.2);
    }

    // Right: totals summary
    const tx = mx + 74;
    const tw = pw - mx - tx;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    doc.setTextColor(15, 23, 42);
    doc.text('Total Tagihan', tx, lastY + 4.5);
    doc.text(formatRupiah(grandTotal), tx + tw, lastY + 4.5, { align: 'right' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(71, 85, 105);
    doc.text('Sudah Dibayar', tx, lastY + 10);
    doc.text(formatRupiah(paid), tx + tw, lastY + 10, { align: 'right' });

    if (piutang > 0) {
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(185, 28, 28);
      doc.text('Sisa Piutang', tx, lastY + 15);
      doc.text(formatRupiah(piutang), tx + tw, lastY + 15, { align: 'right' });
    } else {
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(21, 128, 61);
      doc.text('Status', tx, lastY + 15);
      doc.text('LUNAS', tx + tw, lastY + 15, { align: 'right' });
    }

    doc.setDrawColor(203, 213, 225);
    doc.setLineDashPattern([1, 1], 0);
    doc.line(mx, lastY + 29, pw - mx, lastY + 29);
    doc.setLineDashPattern([], 0);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `Terima kasih telah mempercayakan kebutuhan cetak Anda di ${store.namaPendek}.`,
      pw / 2,
      lastY + 34,
      { align: 'center' }
    );

    doc.save(`Nota-${safeNota}-A5.pdf`);
    return;
  }

  // Thermal Receipt (58mm or 80mm) with dynamic height
  const is58 = format === 'thermal58';
  const pw = is58 ? 58 : 80;
  const mx = is58 ? 3.5 : 4.5;
  const cw = pw - mx * 2;
  const fsBase = is58 ? 7 : 8;
  const fsSmall = is58 ? 6.1 : 6.9;

  // Measure height using a temporary jsPDF doc
  const measureDoc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: [pw, 300] });
  measureDoc.setFont('helvetica', 'normal');
  measureDoc.setFontSize(fsSmall);
  const addrLines = measureDoc.splitTextToSize(store.alamat, cw);
  const telLines = measureDoc.splitTextToSize(`WA: ${store.telepon}`, cw);

  let estH = 18 + (addrLines.length + telLines.length) * 3.1 + 26;
  items.forEach((it) => {
    measureDoc.setFontSize(fsBase);
    const nameLines = measureDoc.splitTextToSize(it.namaProduk, cw);
    estH += nameLines.length * 3.4 + 4.4;
    if (it.panjang > 0 && it.lebar > 0) estH += 3.0;
    if (it.desain > 0 || it.biayaFinishing > 0) estH += 3.0;
  });
  if (order.catatan) {
    measureDoc.setFontSize(fsSmall);
    estH += measureDoc.splitTextToSize(`Catatan: ${order.catatan}`, cw).length * 3.0 + 2;
  }
  estH += 44 + (piutang > 0 ? 5 : 0);

  const pageHeight = Math.max(115, Math.ceil(estH));
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: [pw, pageHeight] });
  let y = 5.5;

  if (logo) {
    const lw = is58 ? 28 : 34;
    const lh = (lw * logo.height) / logo.width;
    doc.addImage(logo.dataUrl, 'PNG', (pw - lw) / 2, y, lw, lh);
    y += lh + 2.5;
  } else {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(is58 ? 9 : 11);
    doc.setTextColor(15, 23, 42);
    doc.text(store.namaPendek.toUpperCase(), pw / 2, y + 3, { align: 'center' });
    y += 6;
  }

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(fsSmall);
  doc.setTextColor(51, 65, 85);
  doc.text('Digital Printing & Fotocopy', pw / 2, y, { align: 'center' });
  y += 3.2;
  addrLines.forEach((ln: string) => {
    doc.text(ln, pw / 2, y, { align: 'center' });
    y += 2.9;
  });
  telLines.forEach((ln: string) => {
    doc.text(ln, pw / 2, y, { align: 'center' });
    y += 2.9;
  });

  const drawDash = () => {
    doc.setDrawColor(148, 163, 184);
    doc.setLineWidth(0.25);
    doc.setLineDashPattern([1, 1], 0);
    doc.line(mx, y, pw - mx, y);
    doc.setLineDashPattern([], 0);
    y += 3.2;
  };

  y += 1;
  drawDash();

  const kv = (k: string, v: string, boldVal = false) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(fsSmall);
    doc.setTextColor(71, 85, 105);
    doc.text(k, mx, y);
    doc.setFont('helvetica', boldVal ? 'bold' : 'normal');
    doc.setTextColor(15, 23, 42);
    doc.text(v, pw - mx, y, { align: 'right' });
    y += 3.1;
  };

  kv('Nota', order.noNota, true);
  kv('Tanggal', formatDateId(order.tanggal));
  kv('Customer', order.namaCustomer || '-');
  kv('Platform', order.platform);
  kv('Bayar', order.metodeBayar, true);
  y += 0.5;
  drawDash();

  items.forEach((it) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(fsBase);
    doc.setTextColor(15, 23, 42);
    const nameLines = doc.splitTextToSize(it.namaProduk, cw);
    nameLines.forEach((ln: string) => {
      doc.text(ln, mx, y);
      y += 3.2;
    });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(fsSmall);
    doc.setTextColor(71, 85, 105);
    if (it.panjang > 0 && it.lebar > 0) {
      doc.text(`${it.panjang}x${it.lebar}m (${it.totalM2.toFixed(2)} m²) · ${it.bahan}`, mx, y);
      y += 2.9;
    }

    const leftExpr = `${it.jumlah} x ${formatRupiah(it.hargaSatuan)}`;
    doc.text(leftExpr, mx, y);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text(formatRupiah(it.subTotal), pw - mx, y, { align: 'right' });
    y += 3.3;

    if (it.desain > 0 || it.biayaFinishing > 0) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(fsSmall - 0.5);
      doc.setTextColor(100, 116, 139);
      doc.text(`(incl. fin ${formatRupiah(it.biayaFinishing)} / desain ${formatRupiah(it.desain)})`, mx, y);
      y += 2.8;
    }
    y += 0.8;
  });

  drawDash();

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(is58 ? 8.2 : 9.5);
  doc.setTextColor(15, 23, 42);
  doc.text('TOTAL', mx, y);
  doc.text(formatRupiah(grandTotal), pw - mx, y, { align: 'right' });
  y += 4;

  kv('Dibayar', formatRupiah(paid), true);
  if (piutang > 0) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(fsBase);
    doc.setTextColor(185, 28, 28);
    doc.text('SISA PIUTANG', mx, y);
    doc.text(formatRupiah(piutang), pw - mx, y, { align: 'right' });
    y += 3.8;
  } else {
    kv('Status', 'LUNAS', true);
  }

  if (order.catatan) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(fsSmall);
    doc.setTextColor(71, 85, 105);
    const notes = doc.splitTextToSize(`Catatan: ${order.catatan}`, cw);
    notes.forEach((ln: string) => {
      doc.text(ln, mx, y);
      y += 2.9;
    });
  }

  y += 1;
  drawDash();

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(fsSmall);
  doc.setTextColor(51, 65, 85);
  doc.text(`Transfer ${store.rekeningBank}:`, pw / 2, y, { align: 'center' });
  y += 3;
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(`${store.rekeningNomor} a.n. ${store.rekeningNama}`, pw / 2, y, { align: 'center' });
  y += 3;
  doc.setFont('helvetica', 'normal');
  doc.text(`QRIS NMID: ${qrisNmid}`, pw / 2, y, { align: 'center' });
  y += 4.2;

  doc.setFontSize(fsSmall - 0.3);
  doc.setTextColor(100, 116, 139);
  doc.text('Terima kasih telah berbelanja!', pw / 2, y, { align: 'center' });
  y += 2.9;
  doc.text(`IG/TikTok: ${store.instagram}`, pw / 2, y, { align: 'center' });

  doc.save(`Struk-${safeNota}-${is58 ? '58mm' : '80mm'}.pdf`);
}
