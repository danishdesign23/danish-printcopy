import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  Line,
  ComposedChart,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  PieChart,
  Pie,
  Legend,
} from 'recharts';
import { AlertTriangle, ArrowRight, Database, Plus, TrendingDown, TrendingUp } from 'lucide-react';
import {
  AsetMesinItem,
  ModuleKey,
  MonthlySheetData,
  StokBahanItem,
} from '../types/bookkeeping';
import {
  calculateMachineTotals,
  formatRupiah,
  formatShortRupiah,
} from '../data/initialData';
import { buildMonthlyComparisonData } from '../utils/exportCsv';

interface DashboardViewProps {
  monthData: MonthlySheetData;
  allMonths: MonthlySheetData[];
  asetMesin: AsetMesinItem[];
  stok: StokBahanItem[];
  onNavigate: (key: ModuleKey) => void;
  onSelectMonth: (key: string) => void;
  onCreateNextMonth: () => void;
  onLoadSimulation: () => void;
}

type PeriodFilter = 'harian' | 'mingguan' | 'bulanan' | 'custom';

export const DashboardView: React.FC<DashboardViewProps> = ({
  monthData,
  allMonths,
  asetMesin,
  stok,
  onNavigate,
  onSelectMonth,
  onCreateNextMonth,
  onLoadSimulation,
}) => {
  const [period, setPeriod] = useState<PeriodFilter>('bulanan');
  const [customStart, setCustomStart] = useState(`${monthData.key}-01`);
  const [customEnd, setCustomEnd] = useState(`${monthData.key}-31`);

  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const isInRange = (dateStr: string) => {
    if (!dateStr) return false;
    if (period === 'bulanan') return true;
    if (period === 'harian') return dateStr === todayIso;
    if (period === 'mingguan') {
      const now = new Date();
      const d = new Date(dateStr + 'T00:00:00');
      const diffDays = (now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24);
      return diffDays >= -1 && diffDays <= 7;
    }
    return dateStr >= customStart && dateStr <= customEnd;
  };

  const filteredKas = useMemo(
    () => monthData.kasHarian.filter((k) => isInRange(k.tanggal)),
    [monthData.kasHarian, period, customStart, customEnd, todayIso]
  );

  const filteredOrders = useMemo(
    () => monthData.penjualan.filter((p) => isInRange(p.tanggal)),
    [monthData.penjualan, period, customStart, customEnd, todayIso]
  );

  const filteredBahan = useMemo(
    () => monthData.pembelianBahan.filter((b) => isInRange(b.tanggal)),
    [monthData.pembelianBahan, period, customStart, customEnd, todayIso]
  );

  const filteredAtk = useMemo(
    () => monthData.pembelianAtk.filter((a) => isInRange(a.tanggal)),
    [monthData.pembelianAtk, period, customStart, customEnd, todayIso]
  );

  const machineTotals = useMemo(() => calculateMachineTotals(asetMesin), [asetMesin]);

  const metrics = useMemo(() => {
    const cashDigital = filteredKas.reduce((s, k) => s + k.cashDigital, 0);
    const debitDigital = filteredKas.reduce((s, k) => s + k.debitDigital, 0);
    const cashFc = filteredKas.reduce((s, k) => s + k.cashFc, 0);
    const debitFc = filteredKas.reduce((s, k) => s + k.debitFc, 0);
    const outKas = filteredKas.reduce((s, k) => s + k.out, 0);

    const totalPendapatan = cashDigital + debitDigital + cashFc + debitFc;
    const hppBahan = filteredBahan.reduce((s, x) => s + x.total, 0);
    const hppAtk = filteredAtk.reduce((s, x) => s + x.total, 0);
    const totalHpp = hppBahan + hppAtk;

    const totalBebanTetap =
      period === 'bulanan'
        ? monthData.bebanTetap.reduce((s, b) => {
            if (b.isAutoLinked === 'perawatan') return s + machineTotals.perawatan;
            if (b.isAutoLinked === 'penyusutan') return s + machineTotals.penyusutan;
            return s + b.jumlah;
          }, 0)
        : 0;

    const totalPengeluaran = totalHpp + outKas + totalBebanTetap;
    const labaBersih = totalPendapatan - totalPengeluaran;
    const uniqueNota = new Set(filteredOrders.map((o) => o.noNota)).size;

    return {
      cashDigital,
      debitDigital,
      cashFc,
      debitFc,
      totalPendapatan,
      totalHpp,
      outKas,
      totalBebanTetap,
      totalPengeluaran,
      labaBersih,
      totalOrder: uniqueNota,
    };
  }, [filteredKas, filteredBahan, filteredAtk, filteredOrders, monthData.bebanTetap, machineTotals, period]);

  const summaryChartData = [
    { name: 'Cash Digital', nilai: metrics.cashDigital, color: '#1E56A0' },
    { name: 'Debit Digital', nilai: metrics.debitDigital, color: '#2B6CB0' },
    { name: 'Cash FC', nilai: metrics.cashFc, color: '#0F766E' },
    { name: 'Debit FC', nilai: metrics.debitFc, color: '#14B8A6' },
    { name: 'HPP Bahan/ATK', nilai: metrics.totalHpp, color: '#B45309' },
    { name: 'Beban & OUT', nilai: metrics.totalBebanTetap + metrics.outKas, color: '#475569' },
  ];

  const expenseBreakdown = useMemo(() => {
    return monthData.bebanTetap
      .map((b) => ({
        name: b.komponen.replace(' (Bulanan)', '').replace('/Video Tiktok', ''),
        nilai:
          b.isAutoLinked === 'perawatan'
            ? machineTotals.perawatan
            : b.isAutoLinked === 'penyusutan'
            ? machineTotals.penyusutan
            : b.jumlah,
      }))
      .sort((a, b) => b.nilai - a.nilai)
      .slice(0, 7);
  }, [monthData.bebanTetap, machineTotals]);

  const topMachines = useMemo(() => {
    const sorted = [...asetMesin].sort((a, b) => b.harga - a.harga);
    const top4 = sorted.slice(0, 4).map((m) => ({ name: m.namaMesin, value: m.harga }));
    const rest = sorted.slice(4).reduce((s, m) => s + m.harga, 0);
    if (rest > 0) top4.push({ name: `Lainnya (${sorted.length - 4} unit)`, value: rest });
    return top4;
  }, [asetMesin]);

  const pieColors = ['#0F172A', '#1E56A0', '#0F766E', '#64748B', '#CBD5E1'];
  const lowStockItems = useMemo(() => stok.filter((s) => s.stokSaatIni <= s.stokMinimum), [stok]);
  const hasTransactions =
    monthData.penjualan.length > 0 ||
    monthData.kasHarian.length > 0 ||
    monthData.pembelianBahan.length > 0 ||
    monthData.pembelianAtk.length > 0;

  const monthlyComparison = useMemo(
    () => buildMonthlyComparisonData(allMonths, asetMesin),
    [allMonths, asetMesin]
  );

  const activeMonthIdx = monthlyComparison.findIndex((m) => m.key === monthData.key);
  const prevMonthSummary = activeMonthIdx > 0 ? monthlyComparison[activeMonthIdx - 1] : null;
  const activeMonthSummary = activeMonthIdx >= 0 ? monthlyComparison[activeMonthIdx] : null;

  const calcDeltaPct = (curr: number, prev: number) => {
    if (prev === 0) return curr === 0 ? 0 : null;
    return ((curr - prev) / Math.abs(prev)) * 100;
  };

  const omzetDelta =
    activeMonthSummary && prevMonthSummary
      ? activeMonthSummary.pendapatan - prevMonthSummary.pendapatan
      : null;
  const omzetDeltaPct =
    activeMonthSummary && prevMonthSummary
      ? calcDeltaPct(activeMonthSummary.pendapatan, prevMonthSummary.pendapatan)
      : null;
  const labaDelta =
    activeMonthSummary && prevMonthSummary
      ? activeMonthSummary.labaBersih - prevMonthSummary.labaBersih
      : null;

  return (
    <div className="space-y-6">
      {/* Period Filter Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <p className="text-sm text-slate-600">
            Ringkasan keuangan periode <span className="font-semibold text-slate-900">{monthData.label}</span>
            {period !== 'bulanan' && (
              <span className="text-slate-500"> · beban tetap bulanan hanya dihitung pada tampilan Bulanan</span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
            {([
              ['harian', 'Harian'],
              ['mingguan', 'Mingguan'],
              ['bulanan', 'Bulanan'],
              ['custom', 'Custom'],
            ] as Array<[PeriodFilter, string]>).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setPeriod(key)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  period === key
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {period === 'custom' && (
            <div className="flex items-center gap-1.5 text-xs">
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="px-2.5 py-1.5 bg-white border border-slate-300 rounded-md text-slate-800"
              />
              <span className="text-slate-400">s/d</span>
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="px-2.5 py-1.5 bg-white border border-slate-300 rounded-md text-slate-800"
              />
            </div>
          )}
        </div>
      </div>

      {/* Empty transaction prompt */}
      {!hasTransactions && (
        <div className="bg-white border border-[#E2E6EC] rounded-xl px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="text-sm text-slate-700">
            Data transaksi <span className="font-semibold text-slate-900">{monthData.label}</span> masih kosong sesuai template awal CSV Anda. Aset mesin ({machineTotals.totalUnit} unit) dan pos beban tetap sudah termuat otomatis.
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onLoadSimulation}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#1E56A0] hover:bg-[#163F77] rounded-lg transition-colors whitespace-nowrap"
            >
              <Database className="w-3.5 h-3.5" />
              Muat Contoh Transaksi
            </button>
            <button
              type="button"
              onClick={() => onNavigate('penjualan')}
              className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
            >
              Input Transaksi
            </button>
          </div>
        </div>
      )}

      {/* 4-column KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E2E6EC] rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Total Pendapatan</div>
          <div className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
            {formatRupiah(metrics.totalPendapatan)}
          </div>
          <div className="mt-2 text-xs text-slate-500 tabular-nums">
            Digital {formatShortRupiah(metrics.cashDigital + metrics.debitDigital)} · FC{' '}
            {formatShortRupiah(metrics.cashFc + metrics.debitFc)}
          </div>
        </div>

        <div className="bg-white border border-[#E2E6EC] rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Total Pengeluaran / HPP</div>
          <div className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
            {formatRupiah(metrics.totalPengeluaran)}
          </div>
          <div className="mt-2 text-xs text-slate-500 tabular-nums">
            HPP {formatShortRupiah(metrics.totalHpp)} · Beban{' '}
            {formatShortRupiah(metrics.totalBebanTetap + metrics.outKas)}
          </div>
        </div>

        <div className="bg-white border border-[#E2E6EC] rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Laba Bersih</div>
          <div
            className={`mt-2 text-2xl font-bold tabular-nums ${
              metrics.labaBersih >= 0 ? 'text-emerald-700' : 'text-red-700'
            }`}
          >
            {formatRupiah(metrics.labaBersih)}
          </div>
          <div className="mt-2 text-xs text-slate-500">
            {metrics.labaBersih >= 0 ? 'Surplus operasional' : 'Defisit / tutup beban tetap'}
          </div>
        </div>

        <div className="bg-white border border-[#E2E6EC] rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Total Order</div>
          <div className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
            {metrics.totalOrder}
          </div>
          <div className="mt-2 text-xs text-slate-500 tabular-nums">
            {filteredOrders.length} item baris · Aset {machineTotals.totalUnit} mesin
          </div>
        </div>
      </div>

      {/* Main Charts Row */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        <div className="xl:col-span-7 bg-white border border-[#E2E6EC] rounded-xl p-5 flex flex-col">
          <div className="flex items-baseline justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Arus Pendapatan vs HPP &amp; Beban</h3>
              <p className="text-xs text-slate-500 mt-0.5">Terhubung langsung dari Kas Harian, Bahan, ATK, dan Laba Rugi</p>
            </div>
          </div>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summaryChartData} margin={{ top: 8, right: 12, left: 4, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={{ stroke: '#CBD5E1' }} tickLine={false} />
                <YAxis tickFormatter={(v) => formatShortRupiah(Number(v))} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} width={60} />
                <Tooltip formatter={(value: unknown) => [formatRupiah(Number(value)), 'Nominal']} contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #E2E6EC' }} />
                <Bar dataKey="nilai" radius={[6, 6, 0, 0]} maxBarSize={54}>
                  {summaryChartData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="xl:col-span-5 bg-white border border-[#E2E6EC] rounded-xl p-5 flex flex-col">
          <div className="flex items-baseline justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Distribusi Nilai Aset Mesin</h3>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                Total {formatRupiah(machineTotals.totalAset)} ({machineTotals.totalUnit} unit)
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('aset_mesin')}
              className="text-xs font-semibold text-[#1E56A0] hover:underline whitespace-nowrap"
            >
              Kelola
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 items-center gap-2 flex-1">
            <div className="h-[220px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={topMachines}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={82}
                    paddingAngle={2}
                  >
                    {topMachines.map((_, idx) => (
                      <Cell key={idx} fill={pieColors[idx % pieColors.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value: unknown) => [formatRupiah(Number(value)), 'Nilai']} contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #E2E6EC' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-2 text-xs">
              {topMachines.map((m, idx) => (
                <div key={m.name} className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: pieColors[idx % pieColors.length] }} />
                    <span className="text-slate-700 truncate">{m.name}</span>
                  </div>
                  <span className="text-slate-900 tabular-nums shrink-0">{formatShortRupiah(m.value)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Row: Fixed Expense Breakdown & Low Stock Warning */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-7 bg-white border border-[#E2E6EC] rounded-xl p-5">
          <div className="flex items-baseline justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Pos Beban Operasional Bulanan Terbesar</h3>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                Total beban tetap: {formatRupiah(monthData.bebanTetap.reduce((s, b) => s + (b.isAutoLinked === 'perawatan' ? machineTotals.perawatan : b.isAutoLinked === 'penyusutan' ? machineTotals.penyusutan : b.jumlah), 0))}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('laba_rugi')}
              className="text-xs font-semibold text-[#1E56A0] hover:underline whitespace-nowrap"
            >
              Laba Rugi
            </button>
          </div>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={expenseBreakdown} layout="vertical" margin={{ top: 0, right: 16, left: 4, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                <XAxis type="number" tickFormatter={(v) => formatShortRupiah(Number(v))} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" width={130} tick={{ fontSize: 11, fill: '#334155' }} axisLine={false} tickLine={false} />
                <Tooltip formatter={(value: unknown) => [formatRupiah(Number(value)), 'Beban/bln']} contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #E2E6EC' }} />
                <Bar dataKey="nilai" fill="#1E56A0" radius={[0, 5, 5, 0]} barSize={18} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="xl:col-span-5 bg-white border border-[#E2E6EC] rounded-xl p-5 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <h3 className="text-sm font-bold text-slate-900">Notifikasi Stok Menipis</h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('stok')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E56A0] hover:underline whitespace-nowrap"
            >
              <span>Buka Stok</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {lowStockItems.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-sm text-slate-500 py-8">
              Semua stok bahan &amp; ATK berada di atas batas minimum.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {lowStockItems.map((item) => (
                <div key={item.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 truncate">{item.namaBahan}</div>
                    <div className="text-[11px] text-slate-500">
                      {item.kategori} · {item.supplierUtama}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-xs font-semibold text-amber-700 tabular-nums">
                      {item.stokSaatIni} / {item.stokMinimum} {item.satuan}
                    </div>
                    <div className="text-[11px] text-red-700 font-medium">Perlu restok</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Multi-Month Revenue & Profit Comparison */}
      <div className="bg-white border border-[#E2E6EC] rounded-xl p-5 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Perbandingan Omzet &amp; Laba Antar Bulan
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Ringkasan tren {monthlyComparison.length} bulan yang tersimpan untuk memantau pertumbuhan usaha.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {prevMonthSummary && omzetDelta !== null && (
              <span
                className={`inline-flex items-center gap-1 text-xs font-semibold tabular-nums ${
                  omzetDelta >= 0 ? 'text-emerald-700' : 'text-red-700'
                }`}
              >
                {omzetDelta >= 0 ? (
                  <TrendingUp className="w-3.5 h-3.5" />
                ) : (
                  <TrendingDown className="w-3.5 h-3.5" />
                )}
                Omzet {omzetDelta >= 0 ? '+' : ''}
                {formatShortRupiah(omzetDelta)}
                {omzetDeltaPct !== null ? ` (${omzetDeltaPct >= 0 ? '+' : ''}${omzetDeltaPct.toFixed(1)}%)` : ''} vs{' '}
                {prevMonthSummary.shortLabel}
              </span>
            )}
            <button
              type="button"
              onClick={onCreateNextMonth}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#1E56A0] bg-[#EFF4FB] hover:bg-blue-100 rounded-lg whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah Bulan
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          <div className="xl:col-span-7 h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={monthlyComparison} margin={{ top: 8, right: 12, left: 4, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="shortLabel"
                  tick={{ fontSize: 11, fill: '#475569' }}
                  axisLine={{ stroke: '#CBD5E1' }}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={(v) => formatShortRupiah(Number(v))}
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                  width={62}
                />
                <Tooltip
                  formatter={(value: unknown, name: unknown) => [formatRupiah(Number(value)), String(name)]}
                  labelFormatter={(label) => {
                    const row = monthlyComparison.find((m) => m.shortLabel === label);
                    return row ? row.label : String(label);
                  }}
                  contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #E2E6EC' }}
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="pendapatan" name="Omzet" fill="#1E56A0" radius={[4, 4, 0, 0]} maxBarSize={36} />
                <Bar dataKey="pengeluaran" name="HPP & Beban" fill="#94A3B8" radius={[4, 4, 0, 0]} maxBarSize={36} />
                <Line
                  type="monotone"
                  dataKey="labaBersih"
                  name="Laba Bersih"
                  stroke="#0F766E"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#0F766E' }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>

          <div className="xl:col-span-5 overflow-x-auto thin-scroll border border-slate-200 rounded-lg">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <th className="px-3 py-2.5 text-left font-semibold">Bulan</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Omzet</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Laba Bersih</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Order</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {monthlyComparison.map((row) => {
                  const isActive = row.key === monthData.key;
                  return (
                    <tr
                      key={row.key}
                      onClick={() => onSelectMonth(row.key)}
                      className={`cursor-pointer transition-colors ${
                        isActive ? 'bg-[#EFF4FB]' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        <span className={`font-semibold ${isActive ? 'text-[#1E56A0]' : 'text-slate-900'}`}>
                          {row.shortLabel}
                        </span>
                        {isActive && (
                          <span className="ml-1.5 text-[10px] font-medium text-[#1E56A0]">(aktif)</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums text-slate-800 whitespace-nowrap">
                        {formatShortRupiah(row.pendapatan)}
                      </td>
                      <td
                        className={`px-3 py-2.5 text-right font-semibold tabular-nums whitespace-nowrap ${
                          row.labaBersih >= 0 ? 'text-emerald-700' : 'text-red-700'
                        }`}
                      >
                        {formatShortRupiah(row.labaBersih)}
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums text-slate-600">
                        {row.totalOrder}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {monthlyComparison.length === 1 && (
          <p className="text-[11px] text-slate-500">
            Saat ini baru terdapat 1 bulan data. Klik <strong>Tambah Bulan</strong> di atas untuk membuat periode berikutnya agar perbandingan naik/turun omzet dan laba langsung terlihat otomatis.
          </p>
        )}
        {prevMonthSummary && labaDelta !== null && (
          <div className="text-[11px] text-slate-600 border-t border-slate-100 pt-3 flex flex-wrap gap-x-4 gap-y-1 tabular-nums">
            <span>
              Bulan lalu ({prevMonthSummary.label}): Omzet{' '}
              <strong className="text-slate-900">{formatRupiah(prevMonthSummary.pendapatan)}</strong> · Laba{' '}
              <strong className={prevMonthSummary.labaBersih >= 0 ? 'text-emerald-700' : 'text-red-700'}>
                {formatRupiah(prevMonthSummary.labaBersih)}
              </strong>
            </span>
            <span>
              Perubahan Laba Bersih:{' '}
              <strong className={labaDelta >= 0 ? 'text-emerald-700' : 'text-red-700'}>
                {labaDelta >= 0 ? '+' : ''}
                {formatRupiah(labaDelta)}
              </strong>
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
