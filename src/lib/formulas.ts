import {
  isPaidOrderStatus,
  type CashEntry,
  type CustomerSummary,
  type FixedExpense,
  type HppItem,
  type InventoryItem,
  type MachineAsset,
  type OrderLineItem,
  type OrderLineItemInput,
  type OrderRecord,
  type OrderStockDeduction,
  type Platform,
} from './types';

export function formatRupiah(value: number): string {
  const rounded = Math.round(value || 0);
  const abs = Math.abs(rounded);
  const formatted = abs.toLocaleString('id-ID');
  return rounded < 0 ? `-Rp${formatted}` : `Rp${formatted}`;
}

export function formatM2(value: number): string {
  return (value || 0).toLocaleString('id-ID', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function formatNumber(value: number): string {
  return (value || 0).toLocaleString('id-ID');
}

export function calcOrderMetrics(
  panjang: number,
  lebar: number,
  jumlah: number,
  harga: number,
  finishing: number,
  desain: number
): { totalM2: number; total: number; subTotal: number } {
  const p = Math.max(0, Number(panjang) || 0);
  const l = Math.max(0, Number(lebar) || 0);
  const qty = Math.max(0, Number(jumlah) || 0);
  const h = Math.max(0, Number(harga) || 0);
  const fin = Math.max(0, Number(finishing) || 0);
  const des = Math.max(0, Number(desain) || 0);

  const totalM2 = p > 0 && l > 0 ? Number((p * l * qty).toFixed(4)) : 0;
  const total = Math.round(totalM2 > 0 ? totalM2 * h : qty * h);
  const subTotal = Math.round(total + fin + des);
  return { totalM2, total, subTotal };
}

export function calcOrderAggregate(rawItems: OrderLineItemInput[]): {
  items: OrderLineItem[];
  namaProdukSummary: string;
  bahanSummary: string;
  panjang: number;
  lebar: number;
  jumlah: number;
  totalM2: number;
  harga: number;
  total: number;
  finishing: number;
  desain: number;
  subTotal: number;
} {
  const items: OrderLineItem[] = rawItems.map((it) => {
    const m = calcOrderMetrics(
      it.panjang,
      it.lebar,
      it.jumlah,
      it.harga,
      it.finishing,
      it.desain
    );
    return {
      namaProduk: String(it.namaProduk ?? '').trim(),
      bahan: String(it.bahan ?? '').trim(),
      panjang: Math.max(0, Number(it.panjang) || 0),
      lebar: Math.max(0, Number(it.lebar) || 0),
      jumlah: Math.max(0, Number(it.jumlah) || 0),
      totalM2: m.totalM2,
      harga: Math.max(0, Number(it.harga) || 0),
      total: m.total,
      finishing: Math.max(0, Number(it.finishing) || 0),
      desain: Math.max(0, Number(it.desain) || 0),
      subTotal: m.subTotal,
    };
  });

  const first = items[0];
  const namaProdukSummary =
    items.length > 1
      ? `${first?.namaProduk || 'Order Cetak'} (+${items.length - 1} produk)`
      : first?.namaProduk || 'Order Cetak';
  const bahanSummary =
    items.length > 1
      ? Array.from(new Set(items.map((i) => i.bahan).filter(Boolean))).join(', ') || '-'
      : first?.bahan || '';

  return {
    items,
    namaProdukSummary,
    bahanSummary,
    panjang: items.length === 1 ? first?.panjang || 0 : 0,
    lebar: items.length === 1 ? first?.lebar || 0 : 0,
    jumlah: items.reduce((s, i) => s + i.jumlah, 0),
    totalM2: Number(items.reduce((s, i) => s + i.totalM2, 0).toFixed(4)),
    harga: items.length === 1 ? first?.harga || 0 : 0,
    total: Math.round(items.reduce((s, i) => s + i.total, 0)),
    finishing: Math.round(items.reduce((s, i) => s + i.finishing, 0)),
    desain: Math.round(items.reduce((s, i) => s + i.desain, 0)),
    subTotal: Math.round(items.reduce((s, i) => s + i.subTotal, 0)),
  };
}

export function getOrderLineItems(order: OrderRecord): OrderLineItem[] {
  if (Array.isArray(order.items) && order.items.length > 0) {
    return order.items;
  }
  return [
    {
      namaProduk: order.namaProduk,
      bahan: order.bahan,
      panjang: order.panjang,
      lebar: order.lebar,
      jumlah: order.jumlah,
      totalM2: order.totalM2,
      harga: order.harga,
      total: order.total,
      finishing: order.finishing,
      desain: order.desain,
      subTotal: order.subTotal,
    },
  ];
}

export function calcHppTotal(jumlah: number, harga: number): number {
  const qty = Math.max(0, Number(jumlah) || 0);
  const h = Math.max(0, Number(harga) || 0);
  return Math.round(qty * h);
}

export function calcMachineSummary(machines: MachineAsset[]): {
  totalAset: number;
  perawatan: number;
  penyusutan: number;
} {
  const totalAset = Math.round(machines.reduce((acc, m) => acc + (Number(m.harga) || 0), 0));
  const perawatan = Math.round(totalAset * 0.005);
  const penyusutan = Math.round(totalAset * 0.015);
  return { totalAset, perawatan, penyusutan };
}

export function isDateInRange(dateStr: string, tglAwal: string, tglAkhir: string): boolean {
  if (!dateStr) return false;
  if (tglAwal && dateStr < tglAwal) return false;
  if (tglAkhir && dateStr > tglAkhir) return false;
  return true;
}

export interface FinancialSummary {
  pendapatanCashDigital: number;
  pendapatanDebitDigital: number;
  pendapatanCashFc: number;
  pendapatanDebitFc: number;
  totalPendapatanKotor: number;
  pembelianBahan: number;
  pembelianAtk: number;
  totalHpp: number;
  labaKotor: number;
  kasOut: number;
  totalAsetMesin: number;
  perawatanMesin: number;
  penyusutanMesin: number;
  totalBebanTetap: number;
  totalBeban: number;
  labaBersih: number;
  totalOrderDigital: number;
  jumlahOrderDigital: number;
  totalVolumeM2: number;
  revenueChartData: Array<{ name: string; nilai: number; fill: string }>;
  dailyTrendData: Array<{
    tanggal: string;
    label: string;
    pendapatan: number;
    pengeluaran: number;
  }>;
  filteredOrders: OrderRecord[];
  filteredCash: CashEntry[];
  filteredBahan: HppItem[];
  filteredAtk: HppItem[];
}

export function calcFinancialSummary(params: {
  orders: OrderRecord[];
  cashEntries: CashEntry[];
  hppBahan: HppItem[];
  hppAtk: HppItem[];
  machines: MachineAsset[];
  fixedExpenses: FixedExpense[];
  tglAwal: string;
  tglAkhir: string;
}): FinancialSummary {
  const { orders, cashEntries, hppBahan, hppAtk, machines, fixedExpenses, tglAwal, tglAkhir } =
    params;

  const filteredOrders = orders.filter((o) => isDateInRange(o.tanggal, tglAwal, tglAkhir));
  const filteredCash = cashEntries.filter((c) => isDateInRange(c.tanggal, tglAwal, tglAkhir));
  const filteredBahan = hppBahan.filter((b) => isDateInRange(b.tanggal, tglAwal, tglAkhir));
  const filteredAtk = hppAtk.filter((a) => isDateInRange(a.tanggal, tglAwal, tglAkhir));

  const pendapatanCashDigital = filteredCash.reduce((s, c) => s + (c.cashDigital || 0), 0);
  const pendapatanDebitDigital = filteredCash.reduce((s, c) => s + (c.debitDigital || 0), 0);
  const pendapatanCashFc = filteredCash.reduce((s, c) => s + (c.cashFc || 0), 0);
  const pendapatanDebitFc = filteredCash.reduce((s, c) => s + (c.debitFc || 0), 0);
  const totalPendapatanKotor =
    pendapatanCashDigital + pendapatanDebitDigital + pendapatanCashFc + pendapatanDebitFc;

  const kasOut = filteredCash.reduce((s, c) => s + (c.out || 0), 0);

  const pembelianBahan = filteredBahan.reduce((s, b) => s + (b.total || 0), 0);
  const pembelianAtk = filteredAtk.reduce((s, a) => s + (a.total || 0), 0);
  const totalHpp = pembelianBahan + pembelianAtk;

  const labaKotor = totalPendapatanKotor - totalHpp;

  const {
    totalAset: totalAsetMesin,
    perawatan: perawatanMesin,
    penyusutan: penyusutanMesin,
  } = calcMachineSummary(machines);

  const totalBebanTetap = fixedExpenses.reduce((s, e) => s + (e.jumlah || 0), 0);
  const totalBeban = totalBebanTetap + perawatanMesin + penyusutanMesin + kasOut;
  const labaBersih = labaKotor - totalBeban;

  const totalOrderDigital = filteredOrders.reduce((s, o) => s + (o.subTotal || 0), 0);
  const totalVolumeM2 = filteredOrders.reduce((s, o) => s + (o.totalM2 || 0), 0);

  const revenueChartData = [
    { name: 'Cash Digital', nilai: pendapatanCashDigital, fill: '#1e3a8a' },
    { name: 'Debit Digital', nilai: pendapatanDebitDigital, fill: '#2563eb' },
    { name: 'Cash FC', nilai: pendapatanCashFc, fill: '#0f766e' },
    { name: 'Debit FC', nilai: pendapatanDebitFc, fill: '#14b8a6' },
  ];

  const byDate = new Map<string, { pendapatan: number; pengeluaran: number }>();
  for (const c of filteredCash) {
    const cur = byDate.get(c.tanggal) || { pendapatan: 0, pengeluaran: 0 };
    cur.pendapatan +=
      (c.cashDigital || 0) + (c.debitDigital || 0) + (c.cashFc || 0) + (c.debitFc || 0);
    cur.pengeluaran += c.out || 0;
    byDate.set(c.tanggal, cur);
  }
  for (const b of filteredBahan) {
    const cur = byDate.get(b.tanggal) || { pendapatan: 0, pengeluaran: 0 };
    cur.pengeluaran += b.total || 0;
    byDate.set(b.tanggal, cur);
  }
  for (const a of filteredAtk) {
    const cur = byDate.get(a.tanggal) || { pendapatan: 0, pengeluaran: 0 };
    cur.pengeluaran += a.total || 0;
    byDate.set(a.tanggal, cur);
  }

  const dailyTrendData = Array.from(byDate.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([tanggal, v]) => ({
      tanggal,
      label: tanggal.slice(5),
      pendapatan: v.pendapatan,
      pengeluaran: v.pengeluaran,
    }));

  return {
    pendapatanCashDigital,
    pendapatanDebitDigital,
    pendapatanCashFc,
    pendapatanDebitFc,
    totalPendapatanKotor,
    pembelianBahan,
    pembelianAtk,
    totalHpp,
    labaKotor,
    kasOut,
    totalAsetMesin,
    perawatanMesin,
    penyusutanMesin,
    totalBebanTetap,
    totalBeban,
    labaBersih,
    totalOrderDigital,
    jumlahOrderDigital: filteredOrders.length,
    totalVolumeM2,
    revenueChartData,
    dailyTrendData,
    filteredOrders,
    filteredCash,
    filteredBahan,
    filteredAtk,
  };
}

export interface MonthlyProfitPoint {
  monthKey: string;
  monthIndex: number;
  label: string;
  fullLabel: string;
  pendapatan: number;
  hpp: number;
  labaKotor: number;
  kasOut: number;
  bebanTetapDanMesin: number;
  totalBeban: number;
  labaBersih: number;
  hasActivity: boolean;
}

const SHORT_MONTHS = [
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

const FULL_MONTHS = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export function calcMonthlyProfitTrend(params: {
  year: number;
  cashEntries: CashEntry[];
  hppBahan: HppItem[];
  hppAtk: HppItem[];
  machines: MachineAsset[];
  fixedExpenses: FixedExpense[];
}): MonthlyProfitPoint[] {
  const { year, cashEntries, hppBahan, hppAtk, machines, fixedExpenses } = params;
  const yearPrefix = `${year}-`;

  const { perawatan, penyusutan } = calcMachineSummary(machines);
  const totalBebanTetap = fixedExpenses.reduce((s, e) => s + (e.jumlah || 0), 0);
  const bebanTetapDanMesin = totalBebanTetap + perawatan + penyusutan;

  const buckets: MonthlyProfitPoint[] = Array.from({ length: 12 }, (_, idx) => {
    const mm = String(idx + 1).padStart(2, '0');
    return {
      monthKey: `${year}-${mm}`,
      monthIndex: idx,
      label: SHORT_MONTHS[idx],
      fullLabel: `${FULL_MONTHS[idx]} ${year}`,
      pendapatan: 0,
      hpp: 0,
      labaKotor: 0,
      kasOut: 0,
      bebanTetapDanMesin,
      totalBeban: bebanTetapDanMesin,
      labaBersih: -bebanTetapDanMesin,
      hasActivity: false,
    };
  });

  for (const c of cashEntries) {
    if (!c.tanggal || !c.tanggal.startsWith(yearPrefix)) continue;
    const monthIdx = parseInt(c.tanggal.slice(5, 7), 10) - 1;
    if (monthIdx < 0 || monthIdx > 11) continue;
    const b = buckets[monthIdx];
    b.pendapatan +=
      (c.cashDigital || 0) + (c.debitDigital || 0) + (c.cashFc || 0) + (c.debitFc || 0);
    b.kasOut += c.out || 0;
    b.hasActivity = true;
  }

  for (const item of hppBahan) {
    if (!item.tanggal || !item.tanggal.startsWith(yearPrefix)) continue;
    const monthIdx = parseInt(item.tanggal.slice(5, 7), 10) - 1;
    if (monthIdx < 0 || monthIdx > 11) continue;
    buckets[monthIdx].hpp += item.total || 0;
    buckets[monthIdx].hasActivity = true;
  }

  for (const item of hppAtk) {
    if (!item.tanggal || !item.tanggal.startsWith(yearPrefix)) continue;
    const monthIdx = parseInt(item.tanggal.slice(5, 7), 10) - 1;
    if (monthIdx < 0 || monthIdx > 11) continue;
    buckets[monthIdx].hpp += item.total || 0;
    buckets[monthIdx].hasActivity = true;
  }

  for (const b of buckets) {
    b.labaKotor = b.pendapatan - b.hpp;
    b.totalBeban = b.bebanTetapDanMesin + b.kasOut;
    b.labaBersih = b.labaKotor - b.totalBeban;
  }

  return buckets;
}

export function generateNextNota(orders: OrderRecord[]): string {
  let maxNum = 0;
  for (const o of orders) {
    const match = /^DP-(\d+)$/i.exec(o.noNota.trim());
    if (match) {
      const n = parseInt(match[1], 10);
      if (n > maxNum) maxNum = n;
    }
  }
  const next = Math.max(maxNum + 1, orders.length + 1);
  return `DP-${String(next).padStart(4, '0')}`;
}

export function getOrderPaymentState(order: Pick<OrderRecord, 'subTotal' | 'status' | 'jumlahBayar' | 'sisaTagihan'>): {
  jumlahBayar: number;
  sisaTagihan: number;
  isUnpaid: boolean;
} {
  const sub = Math.max(0, Math.round(Number(order.subTotal) || 0));
  if (typeof order.sisaTagihan === 'number' && typeof order.jumlahBayar === 'number') {
    const bayar = Math.max(0, Math.min(sub, Math.round(order.jumlahBayar)));
    const sisa = Math.max(0, sub - bayar);
    return { jumlahBayar: bayar, sisaTagihan: sisa, isUnpaid: sisa > 0 };
  }
  if (isPaidOrderStatus(order.status)) {
    return { jumlahBayar: sub, sisaTagihan: 0, isUnpaid: false };
  }
  return { jumlahBayar: 0, sisaTagihan: sub, isUnpaid: sub > 0 };
}

export function normalizeWhatsAppPhone(raw: string): string {
  const digits = String(raw || '').replace(/\D+/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  if (digits.startsWith('62')) return digits;
  if (digits.startsWith('8')) return `62${digits}`;
  return digits;
}

export function buildWhatsAppNotaUrl(order: OrderRecord): string | null {
  const phone = normalizeWhatsAppPhone(order.noTelepon);
  if (!phone) return null;

  const items = getOrderLineItems(order);
  const pay = getOrderPaymentState(order);
  const lines: string[] = [
    `*DANISH PRINTCOPY*`,
    `Digital Printing & Fotocopy`,
    ``,
    `Halo *${order.namaCustomer}*, berikut ringkasan nota pesanan Anda:`,
    `No. Nota: *${order.noNota}*`,
    `Tanggal: ${order.tanggal}`,
    `Status: *${order.status}*`,
    ``,
    `*Rincian Pesanan:*`,
  ];

  items.forEach((it, idx) => {
    const sizeText =
      it.totalM2 > 0
        ? `${it.panjang}x${it.lebar}m x ${it.jumlah} (${formatM2(it.totalM2)} m²)`
        : `${it.jumlah} pcs`;
    lines.push(`${idx + 1}. ${it.namaProduk}${it.bahan ? ` (${it.bahan})` : ''}`);
    lines.push(`   ${sizeText} = ${formatRupiah(it.subTotal)}`);
  });

  lines.push('');
  lines.push(`*TOTAL: ${formatRupiah(order.subTotal)}*`);
  if (pay.isUnpaid) {
    lines.push(`Dibayar / DP: ${formatRupiah(pay.jumlahBayar)}`);
    lines.push(`*Sisa Tagihan: ${formatRupiah(pay.sisaTagihan)}*`);
  } else {
    lines.push(`Pembayaran: *LUNAS*`);
  }
  if (order.keterangan) {
    lines.push(`Catatan: ${order.keterangan}`);
  }
  lines.push('');
  lines.push(`Terima kasih telah mencetak di Danish Printcopy.`);

  return `https://wa.me/${phone}?text=${encodeURIComponent(lines.join('\n'))}`;
}

export function buildCustomerSummaries(orders: OrderRecord[]): CustomerSummary[] {
  const map = new Map<string, CustomerSummary>();

  for (const order of orders) {
    const phoneKey = normalizeWhatsAppPhone(order.noTelepon);
    const nameClean = (order.namaCustomer || 'Tanpa Nama').trim();
    const key = phoneKey || nameClean.toLowerCase();
    const pay = getOrderPaymentState(order);

    const existing = map.get(key);
    if (!existing) {
      map.set(key, {
        key,
        namaCustomer: nameClean,
        noTelepon: order.noTelepon || '',
        platform: order.platform,
        totalOrders: 1,
        totalBelanja: order.subTotal || 0,
        totalDibayar: pay.jumlahBayar,
        totalPiutang: pay.sisaTagihan,
        lastOrderDate: order.tanggal || '',
        orders: [order],
      });
    } else {
      existing.totalOrders += 1;
      existing.totalBelanja += order.subTotal || 0;
      existing.totalDibayar += pay.jumlahBayar;
      existing.totalPiutang += pay.sisaTagihan;
      existing.orders.push(order);
      if (order.noTelepon && !existing.noTelepon) existing.noTelepon = order.noTelepon;
      if ((order.tanggal || '') >= existing.lastOrderDate) {
        existing.lastOrderDate = order.tanggal || '';
        existing.platform = order.platform;
        existing.namaCustomer = nameClean;
      }
    }
  }

  return Array.from(map.values())
    .map((c) => ({
      ...c,
      orders: [...c.orders].sort(
        (a, b) => b.tanggal.localeCompare(a.tanggal) || b.noNota.localeCompare(a.noNota)
      ),
    }))
    .sort((a, b) => b.totalBelanja - a.totalBelanja || b.lastOrderDate.localeCompare(a.lastOrderDate));
}

export function calcTopProducts(
  orders: OrderRecord[],
  maxCount = 6
): Array<{ name: string; fullName: string; nilai: number; qty: number }> {
  const byName = new Map<string, { nilai: number; qty: number }>();

  for (const order of orders) {
    const items = getOrderLineItems(order);
    for (const it of items) {
      const label = (it.namaProduk || 'Produk Lain').trim();
      const cur = byName.get(label) || { nilai: 0, qty: 0 };
      cur.nilai += it.subTotal || 0;
      cur.qty += it.jumlah || 0;
      byName.set(label, cur);
    }
  }

  return Array.from(byName.entries())
    .sort(([, a], [, b]) => b.nilai - a.nilai)
    .slice(0, maxCount)
    .map(([fullName, v]) => ({
      fullName,
      name: fullName.length > 18 ? `${fullName.slice(0, 17)}…` : fullName,
      nilai: Math.round(v.nilai),
      qty: v.qty,
    }));
}

export function calcPlatformBreakdown(
  orders: OrderRecord[]
): Array<{ platform: Platform; count: number; nilai: number; share: number }> {
  const total = orders.reduce((s, o) => s + (o.subTotal || 0), 0);
  const byPlat = new Map<Platform, { count: number; nilai: number }>();
  for (const o of orders) {
    const cur = byPlat.get(o.platform) || { count: 0, nilai: 0 };
    cur.count += 1;
    cur.nilai += o.subTotal || 0;
    byPlat.set(o.platform, cur);
  }
  return Array.from(byPlat.entries())
    .map(([platform, v]) => ({
      platform,
      count: v.count,
      nilai: Math.round(v.nilai),
      share: total > 0 ? (v.nilai / total) * 100 : 0,
    }))
    .sort((a, b) => b.nilai - a.nilai);
}

export function exportToCsv(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number>>
): void {
  const escapeCell = (cell: string | number) => {
    const str = String(cell ?? '');
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const lines = [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))];
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function getTodayIsoLocal(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export interface DailyCashReportRow {
  tanggal: string;
  label: string;
  orderCount: number;
  omzetOrder: number;
  cashDigital: number;
  debitDigital: number;
  cashFc: number;
  debitFc: number;
  totalDigital: number;
  totalFc: number;
  totalKasMasuk: number;
  kasOut: number;
  hppBahan: number;
  hppAtk: number;
  totalHpp: number;
  totalKasKeluar: number;
  saldoKasOperasional: number;
  saldoBersihHarian: number;
  cashEntryCount: number;
  hppEntryCount: number;
}

export interface DailyCashReportTotals {
  orderCount: number;
  omzetOrder: number;
  cashDigital: number;
  debitDigital: number;
  cashFc: number;
  debitFc: number;
  totalDigital: number;
  totalFc: number;
  totalKasMasuk: number;
  kasOut: number;
  hppBahan: number;
  hppAtk: number;
  totalHpp: number;
  totalKasKeluar: number;
  saldoKasOperasional: number;
  saldoBersihHarian: number;
  cashEntryCount: number;
  hppEntryCount: number;
}

export interface DailyCashReport {
  rows: DailyCashReportRow[];
  totals: DailyCashReportTotals;
  todayIso: string;
  todayRow: DailyCashReportRow;
  activeDays: number;
  avgKasMasukPerDay: number;
  avgKasKeluarPerDay: number;
  avgSaldoPerDay: number;
}

function createEmptyDailyRow(tanggal: string): DailyCashReportRow {
  return {
    tanggal,
    label: /^\d{4}-\d{2}-\d{2}$/.test(tanggal)
      ? `${tanggal.slice(8, 10)}/${tanggal.slice(5, 7)}`
      : tanggal,
    orderCount: 0,
    omzetOrder: 0,
    cashDigital: 0,
    debitDigital: 0,
    cashFc: 0,
    debitFc: 0,
    totalDigital: 0,
    totalFc: 0,
    totalKasMasuk: 0,
    kasOut: 0,
    hppBahan: 0,
    hppAtk: 0,
    totalHpp: 0,
    totalKasKeluar: 0,
    saldoKasOperasional: 0,
    saldoBersihHarian: 0,
    cashEntryCount: 0,
    hppEntryCount: 0,
  };
}

function finalizeDailyRow(row: DailyCashReportRow): DailyCashReportRow {
  const totalDigital = row.cashDigital + row.debitDigital;
  const totalFc = row.cashFc + row.debitFc;
  const totalKasMasuk = totalDigital + totalFc;
  const totalHpp = row.hppBahan + row.hppAtk;
  const totalKasKeluar = row.kasOut + totalHpp;
  return {
    ...row,
    totalDigital,
    totalFc,
    totalKasMasuk,
    totalHpp,
    totalKasKeluar,
    saldoKasOperasional: totalKasMasuk - row.kasOut,
    saldoBersihHarian: totalKasMasuk - totalKasKeluar,
  };
}

export function buildDailyCashReport(params: {
  cashEntries: CashEntry[];
  orders: OrderRecord[];
  hppBahan: HppItem[];
  hppAtk: HppItem[];
  onlyPeriod?: boolean;
  tglAwal?: string;
  tglAkhir?: string;
  search?: string;
  todayIso?: string;
}): DailyCashReport {
  const {
    cashEntries,
    orders,
    hppBahan,
    hppAtk,
    onlyPeriod = false,
    tglAwal = '',
    tglAkhir = '',
    search = '',
    todayIso = getTodayIsoLocal(),
  } = params;

  const fullMap = new Map<string, DailyCashReportRow>();
  const ensureRow = (tanggal: string): DailyCashReportRow => {
    const key = (tanggal || '').trim();
    let row = fullMap.get(key);
    if (!row) {
      row = createEmptyDailyRow(key);
      fullMap.set(key, row);
    }
    return row;
  };

  for (const c of cashEntries) {
    if (!c.tanggal) continue;
    const row = ensureRow(c.tanggal);
    row.cashDigital += c.cashDigital || 0;
    row.debitDigital += c.debitDigital || 0;
    row.cashFc += c.cashFc || 0;
    row.debitFc += c.debitFc || 0;
    row.kasOut += c.out || 0;
    row.cashEntryCount += 1;
  }

  for (const o of orders) {
    if (!o.tanggal) continue;
    const row = ensureRow(o.tanggal);
    row.orderCount += 1;
    row.omzetOrder += o.subTotal || 0;
  }

  for (const item of hppBahan) {
    if (!item.tanggal) continue;
    const row = ensureRow(item.tanggal);
    row.hppBahan += item.total || 0;
    row.hppEntryCount += 1;
  }

  for (const item of hppAtk) {
    if (!item.tanggal) continue;
    const row = ensureRow(item.tanggal);
    row.hppAtk += item.total || 0;
    row.hppEntryCount += 1;
  }

  const todayRow = fullMap.has(todayIso)
    ? finalizeDailyRow(fullMap.get(todayIso)!)
    : createEmptyDailyRow(todayIso);

  const q = search.trim().toLowerCase();
  const rows = Array.from(fullMap.values())
    .filter((row) => {
      if (onlyPeriod && tglAwal && row.tanggal < tglAwal) return false;
      if (onlyPeriod && tglAkhir && row.tanggal > tglAkhir) return false;
      if (q && !row.tanggal.toLowerCase().includes(q) && !row.label.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    })
    .map(finalizeDailyRow)
    .sort((a, b) => b.tanggal.localeCompare(a.tanggal));

  const totals = rows.reduce<DailyCashReportTotals>(
    (acc, r) => ({
      orderCount: acc.orderCount + r.orderCount,
      omzetOrder: acc.omzetOrder + r.omzetOrder,
      cashDigital: acc.cashDigital + r.cashDigital,
      debitDigital: acc.debitDigital + r.debitDigital,
      cashFc: acc.cashFc + r.cashFc,
      debitFc: acc.debitFc + r.debitFc,
      totalDigital: acc.totalDigital + r.totalDigital,
      totalFc: acc.totalFc + r.totalFc,
      totalKasMasuk: acc.totalKasMasuk + r.totalKasMasuk,
      kasOut: acc.kasOut + r.kasOut,
      hppBahan: acc.hppBahan + r.hppBahan,
      hppAtk: acc.hppAtk + r.hppAtk,
      totalHpp: acc.totalHpp + r.totalHpp,
      totalKasKeluar: acc.totalKasKeluar + r.totalKasKeluar,
      saldoKasOperasional: acc.saldoKasOperasional + r.saldoKasOperasional,
      saldoBersihHarian: acc.saldoBersihHarian + r.saldoBersihHarian,
      cashEntryCount: acc.cashEntryCount + r.cashEntryCount,
      hppEntryCount: acc.hppEntryCount + r.hppEntryCount,
    }),
    {
      orderCount: 0,
      omzetOrder: 0,
      cashDigital: 0,
      debitDigital: 0,
      cashFc: 0,
      debitFc: 0,
      totalDigital: 0,
      totalFc: 0,
      totalKasMasuk: 0,
      kasOut: 0,
      hppBahan: 0,
      hppAtk: 0,
      totalHpp: 0,
      totalKasKeluar: 0,
      saldoKasOperasional: 0,
      saldoBersihHarian: 0,
      cashEntryCount: 0,
      hppEntryCount: 0,
    }
  );

  const activeDays = rows.length;
  return {
    rows,
    totals,
    todayIso,
    todayRow,
    activeDays,
    avgKasMasukPerDay: activeDays > 0 ? totals.totalKasMasuk / activeDays : 0,
    avgKasKeluarPerDay: activeDays > 0 ? totals.totalKasKeluar / activeDays : 0,
    avgSaldoPerDay: activeDays > 0 ? totals.saldoBersihHarian / activeDays : 0,
  };
}

function normalizeMaterialText(raw: string): string {
  return String(raw || '')
    .toLowerCase()
    .replace(/flexi/g, 'flexy')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function suggestOrderStockDeductions(
  items: OrderLineItemInput[],
  inventoryItems: InventoryItem[]
): OrderStockDeduction[] {
  if (!inventoryItems.length || !items.length) return [];

  const invIndex = inventoryItems.map((inv) => {
    const norm = normalizeMaterialText(inv.namaBahan);
    const tokens = norm.split(' ').filter((t) => t.length >= 3);
    return { inv, norm, tokens };
  });

  const totals = new Map<string, number>();

  for (const item of items) {
    const rawSource = (item.bahan || '').trim() || (item.namaProduk || '').trim();
    const norm = normalizeMaterialText(rawSource);
    if (norm.length < 3) continue;

    let best: { inv: InventoryItem; score: number } | null = null;
    for (const candidate of invIndex) {
      let score = 0;
      if (candidate.norm === norm) {
        score = 100;
      } else if (candidate.norm.includes(norm) || norm.includes(candidate.norm)) {
        score = 80;
      } else {
        const queryTokens = norm.split(' ').filter((t) => t.length >= 3);
        const matches = queryTokens.filter((t) => candidate.tokens.includes(t)).length;
        if (matches >= 2) {
          score = 40 + matches * 15;
        } else if (matches === 1 && queryTokens.length === 1 && queryTokens[0].length >= 5) {
          score = 35;
        }
      }
      if (score > 0 && (!best || score > best.score)) {
        best = { inv: candidate.inv, score };
      }
    }

    if (!best) continue;
    const inv = best.inv;
    const p = Math.max(0, Number(item.panjang) || 0);
    const l = Math.max(0, Number(item.lebar) || 0);
    const qty = Math.max(0, Number(item.jumlah) || 0);
    const m2 = p > 0 && l > 0 ? p * l * (qty || 1) : 0;
    const unit = (inv.satuan || '').trim().toLowerCase();

    let deduct = 0;
    if (unit === 'm²' || unit === 'm2' || unit === 'meter' || unit === 'm') {
      deduct = m2 > 0 ? m2 : qty;
    } else if (unit === 'roll') {
      // Standard large-format roll is ~3.2m x 50m = 160m²
      deduct = m2 > 0 ? Math.max(0.01, m2 / 160) : qty;
    } else if (unit === 'rim') {
      deduct = qty >= 50 ? qty / 500 : qty;
    } else {
      deduct = qty > 0 ? qty : m2;
    }

    const rounded = Math.round(deduct * 100) / 100;
    if (rounded > 0) {
      totals.set(inv.id, Math.round(((totals.get(inv.id) || 0) + rounded) * 100) / 100);
    }
  }

  return Array.from(totals.entries()).map(([inventoryId, quantity]) => ({
    inventoryId,
    quantity,
  }));
}


