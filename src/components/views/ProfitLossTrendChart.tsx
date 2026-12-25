import { useMemo, useState } from 'react';
import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ChevronLeft, ChevronRight, TrendingDown, TrendingUp } from 'lucide-react';
import {
  calcMonthlyProfitTrend,
  formatRupiah,
  type MonthlyProfitPoint,
} from '../../lib/formulas';
import type { CashEntry, FixedExpense, HppItem, MachineAsset } from '../../lib/types';

interface ProfitLossTrendChartProps {
  cashEntries: CashEntry[];
  hppBahan: HppItem[];
  hppAtk: HppItem[];
  machines: MachineAsset[];
  fixedExpenses: FixedExpense[];
  tglAwal: string;
  tglAkhir: string;
}

type ChartViewMode = 'net' | 'compare';

function formatAxisCompact(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 1_000_000_000) return `${sign}${(abs / 1_000_000_000).toFixed(1)}M`;
  if (abs >= 1_000_000) return `${sign}${(abs / 1_000_000).toFixed(abs >= 10_000_000 ? 0 : 1)}jt`;
  if (abs >= 1_000) return `${sign}${(abs / 1_000).toFixed(0)}rb`;
  return String(value);
}

interface CustomTooltipPayloadItem {
  payload?: MonthlyProfitPoint & { totalBiayaGabungan: number };
}

function TrendTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: CustomTooltipPayloadItem[];
}) {
  if (!active || !payload || payload.length === 0 || !payload[0]?.payload) return null;
  const d = payload[0].payload;
  const isLoss = d.labaBersih < 0;

  return (
    <div className="bg-white border border-slate-200 rounded-lg shadow-lg p-3 min-w-[230px] text-xs">
      <div className="flex items-center justify-between gap-3 pb-2 mb-2 border-b border-slate-100">
        <span className="font-semibold text-slate-900">{d.fullLabel}</span>
        {!d.hasActivity && (
          <span className="text-[10px] font-medium text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
            Hanya beban tetap
          </span>
        )}
      </div>

      <div className="space-y-1.5 font-mono tabular-nums">
        <div className="flex items-center justify-between gap-4">
          <span className="font-sans text-slate-600">Pendapatan Kotor</span>
          <span className="text-blue-900 font-medium">{formatRupiah(d.pendapatan)}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="font-sans text-slate-600">HPP (Bahan + ATK)</span>
          <span className="text-amber-800">{formatRupiah(d.hpp)}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="font-sans text-slate-600">Laba Kotor</span>
          <span className="text-slate-900">{formatRupiah(d.labaKotor)}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="font-sans text-slate-600">Total Beban</span>
          <span className="text-slate-700">{formatRupiah(d.totalBeban)}</span>
        </div>
        <div className="pt-1.5 mt-1.5 border-t border-slate-100 flex items-center justify-between gap-4">
          <span className="font-sans font-semibold text-slate-900">
            {isLoss ? 'Rugi Bersih' : 'Laba Bersih'}
          </span>
          <span
            className={`font-semibold ${isLoss ? 'text-rose-700' : 'text-emerald-700'}`}
          >
            {formatRupiah(d.labaBersih)}
          </span>
        </div>
      </div>
    </div>
  );
}

export function ProfitLossTrendChart({
  cashEntries,
  hppBahan,
  hppAtk,
  machines,
  fixedExpenses,
  tglAwal,
  tglAkhir,
}: ProfitLossTrendChartProps) {
  const defaultYear = useMemo(() => {
    const parsed = parseInt((tglAwal || tglAkhir || '').slice(0, 4), 10);
    return Number.isFinite(parsed) && parsed >= 2000 ? parsed : new Date().getFullYear();
  }, [tglAwal, tglAkhir]);

  const [selectedYear, setSelectedYear] = useState<number>(defaultYear);
  const [viewMode, setViewMode] = useState<ChartViewMode>('net');

  const availableYears = useMemo(() => {
    const set = new Set<number>([selectedYear, defaultYear]);
    const currentYear = new Date().getFullYear();
    set.add(currentYear);
    const addFromDate = (d?: string) => {
      if (!d) return;
      const y = parseInt(d.slice(0, 4), 10);
      if (Number.isFinite(y) && y >= 2000 && y <= 2100) set.add(y);
    };
    for (const c of cashEntries) addFromDate(c.tanggal);
    for (const b of hppBahan) addFromDate(b.tanggal);
    for (const a of hppAtk) addFromDate(a.tanggal);
    return Array.from(set).sort((a, b) => a - b);
  }, [cashEntries, hppBahan, hppAtk, selectedYear, defaultYear]);

  const monthlyData = useMemo(
    () =>
      calcMonthlyProfitTrend({
        year: selectedYear,
        cashEntries,
        hppBahan,
        hppAtk,
        machines,
        fixedExpenses,
      }).map((p) => ({
        ...p,
        totalBiayaGabungan: p.hpp + p.totalBeban,
      })),
    [selectedYear, cashEntries, hppBahan, hppAtk, machines, fixedExpenses]
  );

  const stats = useMemo(() => {
    const totalAnnualNet = monthlyData.reduce((s, d) => s + d.labaBersih, 0);
    const avgMonthlyNet = Math.round(totalAnnualNet / 12);
    const activeMonths = monthlyData.filter((d) => d.hasActivity);
    const bestMonth = monthlyData.reduce((best, cur) =>
      cur.labaBersih > best.labaBersih ? cur : best
    );
    const hasAnyData = activeMonths.length > 0;
    return {
      totalAnnualNet,
      avgMonthlyNet,
      activeCount: activeMonths.length,
      bestMonth,
      hasAnyData,
    };
  }, [monthlyData]);

  const totalIsLoss = stats.totalAnnualNet < 0;

  return (
    <section className="bg-white border border-slate-200 rounded-lg p-5 no-print">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            {totalIsLoss ? (
              <TrendingDown className="w-4 h-4 text-rose-600 shrink-0" />
            ) : (
              <TrendingUp className="w-4 h-4 text-emerald-600 shrink-0" />
            )}
            <h2 className="text-base font-semibold text-slate-900">
              Tren Laba Bersih Bulanan ({selectedYear})
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            {viewMode === 'net'
              ? 'Proyeksi laba/rugi bersih tiap bulan termasuk beban tetap & penyusutan mesin otomatis.'
              : 'Perbandingan pendapatan kotor, total biaya (HPP + beban), dan garis laba bersih.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* View mode switch */}
          <div className="inline-flex items-center bg-slate-100 p-1 rounded-md">
            <button
              type="button"
              onClick={() => setViewMode('net')}
              className={`px-2.5 py-1 text-xs font-medium rounded whitespace-nowrap transition-colors ${
                viewMode === 'net'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Laba Bersih
            </button>
            <button
              type="button"
              onClick={() => setViewMode('compare')}
              className={`px-2.5 py-1 text-xs font-medium rounded whitespace-nowrap transition-colors ${
                viewMode === 'compare'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Perbandingan
            </button>
          </div>

          {/* Year selector */}
          <div className="inline-flex items-center border border-slate-200 rounded-md bg-white overflow-hidden">
            <button
              type="button"
              onClick={() => setSelectedYear((y) => y - 1)}
              aria-label="Tahun sebelumnya"
              className="px-2 py-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <select
              aria-label="Pilih Tahun"
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="px-2 py-1 text-xs font-mono font-semibold text-slate-900 bg-transparent border-x border-slate-200 focus:outline-none cursor-pointer"
            >
              {availableYears.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setSelectedYear((y) => y + 1)}
              aria-label="Tahun berikutnya"
              className="px-2 py-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Chart viewport */}
      <div className="w-full h-[270px]">
        <ResponsiveContainer width="100%" height="100%">
          {viewMode === 'net' ? (
            <ComposedChart
              data={monthlyData}
              margin={{ top: 12, right: 14, left: 6, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: '#475569', fontSize: 12 }}
                axisLine={{ stroke: '#cbd5e1' }}
                tickLine={false}
              />
              <YAxis
                tickFormatter={formatAxisCompact}
                tick={{ fill: '#64748b', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                width={62}
              />
              <ReferenceLine y={0} stroke="#64748b" strokeWidth={1.2} />
              <Tooltip
                cursor={{ fill: '#f1f5f9', opacity: 0.7 }}
                content={<TrendTooltip />}
              />
              <Bar dataKey="labaBersih" name="Laba Bersih" radius={[3, 3, 3, 3]} maxBarSize={36}>
                {monthlyData.map((entry) => {
                  const isPos = entry.labaBersih >= 0;
                  const fill = isPos
                    ? entry.hasActivity
                      ? '#059669'
                      : '#6ee7b7'
                    : entry.hasActivity
                      ? '#e11d48'
                      : '#fda4af';
                  return <Cell key={entry.monthKey} fill={fill} />;
                })}
              </Bar>
              <Line
                type="monotone"
                dataKey="labaBersih"
                name="Garis Tren"
                stroke="#0f172a"
                strokeWidth={2}
                dot={{ r: 3, fill: '#0f172a', strokeWidth: 0 }}
                activeDot={{ r: 5, fill: '#1e3a8a', stroke: '#ffffff', strokeWidth: 2 }}
              />
            </ComposedChart>
          ) : (
            <ComposedChart
              data={monthlyData}
              margin={{ top: 12, right: 14, left: 6, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: '#475569', fontSize: 12 }}
                axisLine={{ stroke: '#cbd5e1' }}
                tickLine={false}
              />
              <YAxis
                tickFormatter={formatAxisCompact}
                tick={{ fill: '#64748b', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                width={62}
              />
              <ReferenceLine y={0} stroke="#64748b" strokeWidth={1.2} />
              <Tooltip
                cursor={{ fill: '#f1f5f9', opacity: 0.7 }}
                content={<TrendTooltip />}
              />
              <Bar
                dataKey="pendapatan"
                name="Pendapatan Kotor"
                fill="#1e3a8a"
                radius={[3, 3, 0, 0]}
                maxBarSize={22}
              />
              <Bar
                dataKey="totalBiayaGabungan"
                name="HPP + Beban"
                fill="#d97706"
                radius={[3, 3, 0, 0]}
                maxBarSize={22}
              />
              <Line
                type="monotone"
                dataKey="labaBersih"
                name="Laba Bersih"
                stroke="#0f766e"
                strokeWidth={2.2}
                dot={{ r: 3, fill: '#0f766e', strokeWidth: 0 }}
                activeDot={{ r: 5, fill: '#0f766e', stroke: '#ffffff', strokeWidth: 2 }}
              />
            </ComposedChart>
          )}
        </ResponsiveContainer>
      </div>

      {/* Compact legend */}
      <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[11px] text-slate-600">
        {viewMode === 'net' ? (
          <>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-emerald-600" />
              Laba Bersih (&ge; 0)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-rose-600" />
              Rugi Bersih (&lt; 0)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-rose-300" />
              Tanpa transaksi (hanya beban tetap)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3.5 h-0.5 bg-slate-900 rounded" />
              Garis Tren
            </span>
          </>
        ) : (
          <>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#1e3a8a]" />
              Pendapatan Kotor
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-amber-600" />
              Total HPP + Beban
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3.5 h-0.5 bg-teal-700 rounded" />
              Laba Bersih
            </span>
          </>
        )}
      </div>

      {/* Summary KPI Strip */}
      <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
        <div>
          <span className="text-slate-500 block">Akumulasi Laba Bersih {selectedYear}</span>
          <span
            className={`font-mono tabular-nums font-semibold text-sm mt-0.5 block ${
              totalIsLoss ? 'text-rose-700' : 'text-emerald-700'
            }`}
          >
            {formatRupiah(stats.totalAnnualNet)}
          </span>
        </div>

        <div>
          <span className="text-slate-500 block">Rata-rata / Bulan</span>
          <span
            className={`font-mono tabular-nums font-semibold text-sm mt-0.5 block ${
              stats.avgMonthlyNet < 0 ? 'text-rose-700' : 'text-emerald-700'
            }`}
          >
            {formatRupiah(stats.avgMonthlyNet)}
          </span>
        </div>

        <div>
          <span className="text-slate-500 block">Bulan Terbaik</span>
          {stats.hasAnyData ? (
            <span className="font-mono tabular-nums font-semibold text-sm text-slate-900 mt-0.5 block">
              {stats.bestMonth.label} · {formatRupiah(stats.bestMonth.labaBersih)}
            </span>
          ) : (
            <span className="text-slate-400 font-medium mt-0.5 block">
              Belum ada transaksi
            </span>
          )}
        </div>

        <div>
          <span className="text-slate-500 block">Bulan Bertransaksi</span>
          <span className="font-mono tabular-nums font-semibold text-sm text-slate-900 mt-0.5 block">
            {stats.activeCount} / 12 bulan
          </span>
        </div>
      </div>
    </section>
  );
}
