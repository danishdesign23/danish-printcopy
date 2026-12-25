import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  ArrowRight,
  Banknote,
  Calendar,
  FileDown,
  Plus,
} from 'lucide-react';
import {
  calcPlatformBreakdown,
  calcTopProducts,
  exportToCsv,
  formatM2,
  formatRupiah,
  getOrderPaymentState,
  type FinancialSummary,
} from '../../lib/formulas';
import type { InventoryItem, OrderRecord, TabId } from '../../lib/types';

interface DashboardViewProps {
  summary: FinancialSummary;
  allOrders: OrderRecord[];
  inventoryItems: InventoryItem[];
  monthlyRevenueTarget?: number;
  tglAwal: string;
  tglAkhir: string;
  onChangeDateRange: (awal: string, akhir: string) => void;
  onOpenOrderModal: () => void;
  onOpenCashModal: () => void;
  onSettleOrder: (order: OrderRecord) => void;
  onNavigate: (tab: TabId) => void;
}

function getStatusTextClass(status: string): string {
  switch (status) {
    case 'Lunas Cash':
    case 'Lunas Transfer':
    case 'Lunas':
    case 'Selesai':
      return 'text-emerald-700';
    case 'DP 75%':
    case 'DP':
    case 'Proses':
      return 'text-amber-700';
    case 'Belum Lunas':
      return 'text-red-700';
    default:
      return 'text-slate-600';
  }
}

export function DashboardView({
  summary,
  allOrders,
  inventoryItems,
  monthlyRevenueTarget = 0,
  tglAwal,
  tglAkhir,
  onChangeDateRange,
  onOpenOrderModal,
  onOpenCashModal,
  onSettleOrder,
  onNavigate,
}: DashboardViewProps) {
  const formatIso = (d: Date) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  const todayStr = formatIso(new Date());
  const weekStartDate = new Date();
  const dayOfWeek = weekStartDate.getDay();
  const mondayDiff = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  weekStartDate.setDate(weekStartDate.getDate() + mondayDiff);
  const weekStartStr = formatIso(weekStartDate);
  const weekEndDate = new Date(weekStartDate);
  weekEndDate.setDate(weekStartDate.getDate() + 6);
  const weekEndStr = formatIso(weekEndDate);

  const monthNow = new Date();
  const monthStartStr = formatIso(new Date(monthNow.getFullYear(), monthNow.getMonth(), 1));
  const monthEndStr = formatIso(new Date(monthNow.getFullYear(), monthNow.getMonth() + 1, 0));

  const applyPreset = (preset: 'daily' | 'weekly' | 'monthly' | 'all') => {
    if (preset === 'daily') {
      onChangeDateRange(todayStr, todayStr);
    } else if (preset === 'weekly') {
      onChangeDateRange(weekStartStr, weekEndStr);
    } else if (preset === 'monthly') {
      onChangeDateRange(monthStartStr, monthEndStr);
    } else {
      onChangeDateRange('2020-01-01', '2035-12-31');
    }
  };

  const handleExportSummary = () => {
    exportToCsv(
      `dashboard-danish-printcopy-${tglAwal}-${tglAkhir}.csv`,
      ['RINGKASAN KPI', 'NILAI'],
      [
        ['Periode Awal', tglAwal],
        ['Periode Akhir', tglAkhir],
        ['Total Pendapatan Kotor', summary.totalPendapatanKotor],
        ['Total HPP (Bahan + ATK)', summary.totalHpp],
        ['Laba Kotor', summary.labaKotor],
        ['Total Beban Operasional', summary.totalBeban],
        ['Laba Bersih', summary.labaBersih],
        ['Total Order Digital', summary.totalOrderDigital],
        ['Total Volume Cetak (m2)', summary.totalVolumeM2.toFixed(2)],
        ['Total Aset Mesin', summary.totalAsetMesin],
      ]
    );
  };

  const recentOrders = [...summary.filteredOrders]
    .sort((a, b) => b.tanggal.localeCompare(a.tanggal))
    .slice(0, 6);

  const unpaidOrders = allOrders
    .filter((o) => getOrderPaymentState(o).isUnpaid)
    .sort((a, b) => a.tanggal.localeCompare(b.tanggal));
  const totalPiutang = unpaidOrders.reduce(
    (s, o) => s + getOrderPaymentState(o).sisaTagihan,
    0
  );
  const lowStockItems = inventoryItems.filter((i) => i.stokSaatIni <= i.stokMinimum);
  const topProducts = calcTopProducts(summary.filteredOrders.length > 0 ? summary.filteredOrders : allOrders, 6);
  const platformStats = calcPlatformBreakdown(summary.filteredOrders.length > 0 ? summary.filteredOrders : allOrders);

  const isNegativeProfit = summary.labaBersih < 0;

  return (
    <div className="space-y-6">
      {/* Period filter toolbar */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-sm font-medium text-slate-700">
            <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
            <span>Periode Laporan</span>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="date"
              aria-label="Tanggal Awal"
              value={tglAwal}
              onChange={(e) => onChangeDateRange(e.target.value, tglAkhir)}
              className="px-2.5 py-1.5 text-sm font-mono tabular-nums bg-amber-50 border border-amber-200 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-900/20 focus:border-blue-900"
            />
            <span className="text-slate-400 text-sm">s/d</span>
            <input
              type="date"
              aria-label="Tanggal Akhir"
              value={tglAkhir}
              onChange={(e) => onChangeDateRange(tglAwal, e.target.value)}
              className="px-2.5 py-1.5 text-sm font-mono tabular-nums bg-amber-50 border border-amber-200 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-900/20 focus:border-blue-900"
            />
          </div>
          <div className="flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-md">
            <button
              type="button"
              onClick={() => applyPreset('daily')}
              className={`px-2.5 py-1 text-xs font-medium rounded whitespace-nowrap transition-colors ${
                tglAwal === todayStr && tglAkhir === todayStr
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Harian
            </button>
            <button
              type="button"
              onClick={() => applyPreset('weekly')}
              className={`px-2.5 py-1 text-xs font-medium rounded whitespace-nowrap transition-colors ${
                tglAwal === weekStartStr && tglAkhir === weekEndStr
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Mingguan
            </button>
            <button
              type="button"
              onClick={() => applyPreset('monthly')}
              className={`px-2.5 py-1 text-xs font-medium rounded whitespace-nowrap transition-colors ${
                tglAwal === monthStartStr && tglAkhir === monthEndStr
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Bulanan
            </button>
            <button
              type="button"
              onClick={() => applyPreset('all')}
              className={`px-2.5 py-1 text-xs font-medium rounded whitespace-nowrap transition-colors ${
                tglAwal === '2020-01-01' && tglAkhir === '2035-12-31'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Semua
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportSummary}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 whitespace-nowrap transition-colors"
          >
            <FileDown className="w-3.5 h-3.5" />
            <span>Ekspor CSV</span>
          </button>
          <button
            type="button"
            onClick={onOpenCashModal}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-teal-700 rounded-md hover:bg-teal-800 whitespace-nowrap transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Input Kas</span>
          </button>
        </div>
      </div>

      {/* Primary KPI Grid (2 rows of 4 matching Dashboard!A5:B12) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs font-medium text-slate-500">Total Pendapatan Kotor</p>
          <p className="mt-2 text-2xl font-semibold font-mono tabular-nums text-slate-900 tracking-tight">
            {formatRupiah(summary.totalPendapatanKotor)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            Digital &amp; Fotocopy · {summary.filteredCash.length} entri kas
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs font-medium text-slate-500">Total HPP (Bahan + ATK)</p>
          <p className="mt-2 text-2xl font-semibold font-mono tabular-nums text-slate-900 tracking-tight">
            {formatRupiah(summary.totalHpp)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            Bahan {formatRupiah(summary.pembelianBahan)} · ATK {formatRupiah(summary.pembelianAtk)}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs font-medium text-slate-500">Laba Kotor</p>
          <p className="mt-2 text-2xl font-semibold font-mono tabular-nums text-blue-900 tracking-tight">
            {formatRupiah(summary.labaKotor)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">Pendapatan dikurangi Total HPP</p>
        </div>

        <div
          className={`border rounded-lg p-5 ${
            isNegativeProfit
              ? 'bg-red-50/70 border-red-200'
              : 'bg-emerald-50/70 border-emerald-200'
          }`}
        >
          <p
            className={`text-xs font-medium ${
              isNegativeProfit ? 'text-red-800' : 'text-emerald-800'
            }`}
          >
            Laba Bersih
          </p>
          <p
            className={`mt-2 text-2xl font-semibold font-mono tabular-nums tracking-tight ${
              isNegativeProfit ? 'text-red-700' : 'text-emerald-700'
            }`}
          >
            {formatRupiah(summary.labaBersih)}
          </p>
          <p
            className={`mt-1.5 text-xs ${
              isNegativeProfit ? 'text-red-700/80' : 'text-emerald-700/80'
            }`}
          >
            Setelah Beban {formatRupiah(summary.totalBeban)}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs font-medium text-slate-500">Total Beban Operasional</p>
          <p className="mt-2 text-xl font-semibold font-mono tabular-nums text-slate-900">
            {formatRupiah(summary.totalBeban)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            Tetap &amp; Mesin · OUT {formatRupiah(summary.kasOut)}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs font-medium text-slate-500">Total Order Digital</p>
          <p className="mt-2 text-xl font-semibold font-mono tabular-nums text-slate-900">
            {formatRupiah(summary.totalOrderDigital)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            {summary.jumlahOrderDigital} nota dalam periode aktif
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs font-medium text-slate-500">Total Volume Cetak</p>
          <p className="mt-2 text-xl font-semibold font-mono tabular-nums text-slate-900">
            {formatM2(summary.totalVolumeM2)} m²
          </p>
          <p className="mt-1.5 text-xs text-slate-500">Akumulasi P × L × Jumlah</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs font-medium text-slate-500">Total Aset Mesin</p>
          <p className="mt-2 text-xl font-semibold font-mono tabular-nums text-slate-900">
            {formatRupiah(summary.totalAsetMesin)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            Penyusutan 1,5% · Perawatan 0,5%
          </p>
        </div>
      </div>

      {monthlyRevenueTarget > 0 && (() => {
        const achieved = summary.totalPendapatanKotor;
        const pct = Math.min(100, Math.round((achieved / monthlyRevenueTarget) * 100));
        const remaining = Math.max(0, monthlyRevenueTarget - achieved);
        return (
          <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-slate-900">
                  Progress Target Omzet Periode
                </p>
                <p className="text-[11px] text-slate-500 font-mono tabular-nums">
                  {formatRupiah(achieved)} / {formatRupiah(monthlyRevenueTarget)}
                  {remaining > 0 ? ` · Kurang ${formatRupiah(remaining)}` : ' · Target tercapai!'}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span
                  className={`font-mono tabular-nums text-sm font-bold ${
                    pct >= 100 ? 'text-emerald-700' : 'text-blue-900'
                  }`}
                >
                  {pct}%
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('settings')}
                  className="text-[11px] font-medium text-blue-900 hover:underline whitespace-nowrap"
                >
                  Ubah Target
                </button>
              </div>
            </div>
            <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  pct >= 100 ? 'bg-emerald-600' : 'bg-[#1e3a8a]'
                }`}
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        );
      })()}

      {/* Main Chart + Revenue Breakdown Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-5 flex flex-col">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Komposisi Pendapatan Kas Harian
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Perbandingan sumber pemasukan periode {tglAwal} s/d {tglAkhir}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('cash')}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-900 hover:text-blue-700 whitespace-nowrap"
            >
              <span>Buka Kas Harian</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex-1 min-h-[260px]">
            <ResponsiveContainer width="100%" height={260}>
              <BarChart
                data={summary.revenueChartData}
                margin={{ top: 10, right: 16, left: 8, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fill: '#475569', fontSize: 12 }}
                  axisLine={{ stroke: '#cbd5e1' }}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={(v) =>
                    v >= 1000000 ? `${(v / 1000000).toFixed(1)}jt` : `${(v / 1000).toFixed(0)}rb`
                  }
                  tick={{ fill: '#64748b', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={56}
                />
                <Tooltip
                  cursor={{ fill: '#f1f5f9' }}
                  formatter={(value) => [formatRupiah(Number(value ?? 0)), 'Nilai']}
                  contentStyle={{
                    borderRadius: '6px',
                    border: '1px solid #e2e8f0',
                    boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
                    fontSize: '12px',
                    fontFamily: 'Plus Jakarta Sans, sans-serif',
                  }}
                />
                <Bar dataKey="nilai" radius={[4, 4, 0, 0]} maxBarSize={64}>
                  {summary.revenueChartData.map((entry) => (
                    <Cell key={entry.name} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            {summary.revenueChartData.map((item) => (
              <div key={item.name}>
                <span className="text-slate-500 block">{item.name}</span>
                <span className="font-mono tabular-nums font-medium text-slate-900 mt-0.5 block">
                  {formatRupiah(item.nilai)}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5 flex flex-col">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Ringkasan Laba Rugi</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Terhubung otomatis ke Kas, HPP, dan Aset Mesin
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('profit_loss')}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-900 hover:text-blue-700 whitespace-nowrap"
            >
              <span>Detail</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex-1 divide-y divide-slate-100 text-sm">
            <div className="py-2.5 flex items-center justify-between">
              <span className="text-slate-600">Total Pendapatan Kotor</span>
              <span className="font-mono tabular-nums font-medium text-slate-900">
                {formatRupiah(summary.totalPendapatanKotor)}
              </span>
            </div>
            <div className="py-2.5 flex items-center justify-between">
              <span className="text-slate-600">Total HPP (Bahan + ATK)</span>
              <span className="font-mono tabular-nums text-amber-800">
                -{formatRupiah(summary.totalHpp)}
              </span>
            </div>
            <div className="py-2.5 flex items-center justify-between bg-slate-50 px-2.5 -mx-2.5 rounded">
              <span className="font-medium text-slate-900">Laba Kotor</span>
              <span className="font-mono tabular-nums font-semibold text-blue-900">
                {formatRupiah(summary.labaKotor)}
              </span>
            </div>
            <div className="py-2.5 flex items-center justify-between">
              <span className="text-slate-600">Beban Tetap (9 Pos)</span>
              <span className="font-mono tabular-nums text-slate-700">
                {formatRupiah(summary.totalBebanTetap)}
              </span>
            </div>
            <div className="py-2.5 flex items-center justify-between">
              <span className="text-slate-600">Perawatan Mesin (0,5%)</span>
              <span className="font-mono tabular-nums text-slate-700">
                {formatRupiah(summary.perawatanMesin)}
              </span>
            </div>
            <div className="py-2.5 flex items-center justify-between">
              <span className="text-slate-600">Penyusutan Mesin (1,5%)</span>
              <span className="font-mono tabular-nums text-slate-700">
                {formatRupiah(summary.penyusutanMesin)}
              </span>
            </div>
            <div className="py-2.5 flex items-center justify-between">
              <span className="text-slate-600">Lain-lain (Kas OUT)</span>
              <span className="font-mono tabular-nums text-slate-700">
                {formatRupiah(summary.kasOut)}
              </span>
            </div>
          </div>

          <div
            className={`mt-4 pt-3 border-t flex items-center justify-between ${
              isNegativeProfit ? 'border-red-200' : 'border-emerald-200'
            }`}
          >
            <span className="text-sm font-semibold text-slate-900">Laba Bersih</span>
            <span
              className={`font-mono tabular-nums text-lg font-semibold ${
                isNegativeProfit ? 'text-red-700' : 'text-emerald-700'
              }`}
            >
              {formatRupiah(summary.labaBersih)}
            </span>
          </div>
        </section>
      </div>

      {/* Owner Action Alerts: Piutang & Low Stock */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('orders')}
          className="text-left bg-white border border-slate-200 rounded-lg p-4 flex items-center justify-between gap-4 hover:bg-slate-50 transition-colors"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className={`p-2.5 rounded-lg shrink-0 ${totalPiutang > 0 ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-700'}`}>
              <Banknote className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-500">Total Piutang / Order Belum Lunas</p>
              <p className={`text-lg font-semibold font-mono tabular-nums ${totalPiutang > 0 ? 'text-red-700' : 'text-emerald-700'}`}>
                {formatRupiah(totalPiutang)}
              </p>
              <p className="text-[11px] text-slate-500 truncate">
                {unpaidOrders.length > 0
                  ? `${unpaidOrders.length} nota menunggu pelunasan`
                  : 'Semua tagihan pelanggan sudah lunas'}
              </p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('inventory')}
          className="text-left bg-white border border-slate-200 rounded-lg p-4 flex items-center justify-between gap-4 hover:bg-slate-50 transition-colors"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className={`p-2.5 rounded-lg shrink-0 ${lowStockItems.length > 0 ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'}`}>
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-500">Peringatan Stok Bahan Minimum</p>
              <p className={`text-lg font-semibold font-mono tabular-nums ${lowStockItems.length > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>
                {lowStockItems.length} bahan menipis
              </p>
              <p className="text-[11px] text-slate-500 truncate">
                {lowStockItems.length > 0
                  ? lowStockItems.map((i) => i.namaBahan).slice(0, 2).join(', ')
                  : 'Semua stok bahan baku dalam kondisi aman'}
              </p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
        </button>
      </div>

      {/* Advanced Analytics: Daily Trend + Top Products & Platform */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-5 flex flex-col">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-900">
              Tren Harian Pendapatan vs Pengeluaran
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Pergerakan kas masuk dan keluar (HPP + Kas OUT) pada periode aktif
            </p>
          </div>
          {summary.dailyTrendData.length === 0 ? (
            <div className="flex-1 min-h-[220px] flex items-center justify-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-md">
              Belum ada aktivitas kas atau pembelian HPP pada periode ini.
            </div>
          ) : (
            <div className="flex-1 min-h-[230px]">
              <ResponsiveContainer width="100%" height={230}>
                <AreaChart
                  data={summary.dailyTrendData}
                  margin={{ top: 10, right: 14, left: 6, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: '#64748b', fontSize: 11 }}
                    axisLine={{ stroke: '#cbd5e1' }}
                    tickLine={false}
                  />
                  <YAxis
                    tickFormatter={(v) =>
                      v >= 1000000 ? `${(v / 1000000).toFixed(1)}jt` : `${(v / 1000).toFixed(0)}rb`
                    }
                    tick={{ fill: '#64748b', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    width={54}
                  />
                  <Tooltip
                    formatter={(value, name) => [
                      formatRupiah(Number(value ?? 0)),
                      name === 'pendapatan' ? 'Pendapatan' : 'Pengeluaran',
                    ]}
                    contentStyle={{
                      borderRadius: '6px',
                      border: '1px solid #e2e8f0',
                      fontSize: '12px',
                      fontFamily: 'Plus Jakarta Sans, sans-serif',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="pendapatan"
                    stroke="#1e3a8a"
                    strokeWidth={2}
                    fill="#3b82f6"
                    fillOpacity={0.18}
                  />
                  <Area
                    type="monotone"
                    dataKey="pengeluaran"
                    stroke="#d97706"
                    strokeWidth={2}
                    fill="#f59e0b"
                    fillOpacity={0.16}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5 flex flex-col">
          <div className="mb-3">
            <h2 className="text-base font-semibold text-slate-900">
              Produk Terlaris &amp; Channel Order
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Kontribusi omzet per produk dan sumber platform
            </p>
          </div>
          {topProducts.length === 0 ? (
            <div className="flex-1 min-h-[220px] flex items-center justify-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-md">
              Catat order digital untuk melihat peringkat produk &amp; channel.
            </div>
          ) : (
            <div className="space-y-4 flex-1 flex flex-col">
              <div className="h-[175px]">
                <ResponsiveContainer width="100%" height={175}>
                  <BarChart
                    data={topProducts}
                    layout="vertical"
                    margin={{ top: 4, right: 14, left: 6, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                    <XAxis
                      type="number"
                      tickFormatter={(v) =>
                        v >= 1000000 ? `${(v / 1000000).toFixed(1)}jt` : `${(v / 1000).toFixed(0)}rb`
                      }
                      tick={{ fill: '#64748b', fontSize: 10 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={110}
                      tick={{ fill: '#475569', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      formatter={(value) => [formatRupiah(Number(value ?? 0)), 'Omzet']}
                      contentStyle={{
                        borderRadius: '6px',
                        border: '1px solid #e2e8f0',
                        fontSize: '12px',
                        fontFamily: 'Plus Jakarta Sans, sans-serif',
                      }}
                    />
                    <Bar dataKey="nilai" fill="#0f766e" radius={[0, 4, 4, 0]} maxBarSize={20} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="pt-3 border-t border-slate-100 space-y-2 text-xs">
                {platformStats.slice(0, 4).map((ps) => (
                  <div key={ps.platform} className="flex items-center justify-between gap-3">
                    <span className="text-slate-600">
                      {ps.platform} <span className="text-slate-400">({ps.count} nota)</span>
                    </span>
                    <span className="font-mono tabular-nums font-medium text-slate-900">
                      {formatRupiah(ps.nilai)} · {ps.share.toFixed(0)}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Unpaid Receivables Quick Table */}
      {unpaidOrders.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Order Menunggu Pelunasan ({unpaidOrders.length})
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Total piutang aktif sebesar{' '}
                <strong className="font-mono text-red-700">{formatRupiah(totalPiutang)}</strong>
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('customers')}
              className="text-xs font-medium text-blue-900 hover:text-blue-700 whitespace-nowrap"
            >
              Lihat Pelanggan
            </button>
          </div>
          <div className="overflow-x-auto sheet-scroll">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-600">
                  <th className="py-2 px-4 whitespace-nowrap">Nota</th>
                  <th className="py-2 px-4 whitespace-nowrap">Customer</th>
                  <th className="py-2 px-4 whitespace-nowrap">Status</th>
                  <th className="py-2 px-4 whitespace-nowrap text-right">Total</th>
                  <th className="py-2 px-4 whitespace-nowrap text-right">Dibayar</th>
                  <th className="py-2 px-4 whitespace-nowrap text-right">Sisa Tagihan</th>
                  <th className="py-2 px-4 whitespace-nowrap text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {unpaidOrders.slice(0, 5).map((ord) => {
                  const pay = getOrderPaymentState(ord);
                  return (
                    <tr key={ord.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-2 px-4 font-mono text-slate-700">{ord.noNota}</td>
                      <td className="py-2 px-4 font-medium text-slate-900">{ord.namaCustomer}</td>
                      <td className="py-2 px-4 text-amber-700 font-medium">{ord.status}</td>
                      <td className="py-2 px-4 font-mono tabular-nums text-right text-slate-700">
                        {formatRupiah(ord.subTotal)}
                      </td>
                      <td className="py-2 px-4 font-mono tabular-nums text-right text-emerald-700">
                        {formatRupiah(pay.jumlahBayar)}
                      </td>
                      <td className="py-2 px-4 font-mono tabular-nums text-right font-semibold text-red-700">
                        {formatRupiah(pay.sisaTagihan)}
                      </td>
                      <td className="py-2 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => onSettleOrder(ord)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-white bg-emerald-700 rounded hover:bg-emerald-800 whitespace-nowrap"
                        >
                          <Banknote className="w-3 h-3" />
                          <span>Lunasi</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Recent Orders Table */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Order Digital Terbaru</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Transaksi dalam periode {tglAwal} s/d {tglAkhir}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('orders')}
              className="text-xs font-medium text-blue-900 hover:text-blue-700 whitespace-nowrap"
            >
              Lihat semua ({summary.filteredOrders.length})
            </button>
          </div>
        </div>

        {recentOrders.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-slate-700">
              Belum ada order digital pada periode {tglAwal} s/d {tglAkhir}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Mulai catat transaksi pertama atau ubah rentang tanggal laporan di atas.
            </p>
            <button
              type="button"
              onClick={onOpenOrderModal}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-900 rounded-md hover:bg-blue-800 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Input Order Pertama</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto sheet-scroll">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-4 whitespace-nowrap">No. Nota</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Tanggal</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Customer</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Produk</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Platform</th>
                  <th className="py-2.5 px-4 whitespace-nowrap text-right">Volume (m²)</th>
                  <th className="py-2.5 px-4 whitespace-nowrap text-right">Sub Total</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {recentOrders.map((o) => (
                  <tr key={o.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-2.5 px-4 font-mono text-xs text-slate-700 whitespace-nowrap">
                      {o.noNota}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-xs text-slate-600 whitespace-nowrap">
                      {o.tanggal}
                    </td>
                    <td className="py-2.5 px-4 text-slate-900 font-medium whitespace-nowrap">
                      {o.namaCustomer}
                    </td>
                    <td className="py-2.5 px-4 text-slate-700 whitespace-nowrap">{o.namaProduk}</td>
                    <td className="py-2.5 px-4 text-slate-600 text-xs whitespace-nowrap">
                      {o.platform}
                    </td>
                    <td className="py-2.5 px-4 font-mono tabular-nums text-right text-slate-700 whitespace-nowrap">
                      {formatM2(o.totalM2)}
                    </td>
                    <td className="py-2.5 px-4 font-mono tabular-nums text-right font-medium text-slate-900 whitespace-nowrap">
                      {formatRupiah(o.subTotal)}
                    </td>
                    <td
                      className={`py-2.5 px-4 text-xs font-medium whitespace-nowrap ${getStatusTextClass(
                        o.status
                      )}`}
                    >
                      {o.status}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
