import { useMemo, useState } from 'react';
import { ArrowUpRight, FileDown, FileText, Search } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { exportToCsv, formatRupiah, type DailyCashReport } from '../../lib/formulas';
import { exportDailyReportPdf } from '../../lib/pdfExport';

interface DailyReportPanelProps {
  report: DailyCashReport;
  tglAwal: string;
  tglAkhir: string;
  onlyPeriod: boolean;
  onToggleOnlyPeriod: (checked: boolean) => void;
  searchDate: string;
  onSearchDateChange: (val: string) => void;
  onSelectDate: (tanggal: string) => void;
  preparedBy?: string;
  onNotify?: (msg: string, kind?: 'ok' | 'err') => void;
}

const FONT_SANS = 'Plus Jakarta Sans, sans-serif';

export function DailyReportPanel({
  report,
  tglAwal,
  tglAkhir,
  onlyPeriod,
  onToggleOnlyPeriod,
  searchDate,
  onSearchDateChange,
  onSelectDate,
  preparedBy,
  onNotify,
}: DailyReportPanelProps) {
  const [exportingPdf, setExportingPdf] = useState(false);

  const chartData = useMemo(() => {
    return [...report.rows]
      .sort((a, b) => a.tanggal.localeCompare(b.tanggal))
      .slice(-30)
      .map((r) => ({
        tanggal: r.tanggal,
        label: r.label,
        kasMasuk: Math.round(r.totalKasMasuk),
        kasKeluar: Math.round(r.totalKasKeluar),
        omzetOrder: Math.round(r.omzetOrder),
      }));
  }, [report.rows]);

  const handleExportCsv = () => {
    exportToCsv(
      onlyPeriod
        ? `laporan-harian-danish-printcopy-${tglAwal}-${tglAkhir}.csv`
        : 'laporan-harian-danish-printcopy-semua.csv',
      [
        'TANGGAL',
        'JUMLAH ORDER',
        'OMZET ORDER',
        'DIGITAL',
        'FOTOCOPY',
        'KAS MASUK',
        'OUT KAS',
        'HPP BAHAN',
        'HPP ATK',
        'TOTAL HPP',
        'KAS KELUAR',
        'SALDO BERSIH',
      ],
      report.rows.map((r) => [
        r.tanggal,
        r.orderCount,
        r.omzetOrder,
        r.totalDigital,
        r.totalFc,
        r.totalKasMasuk,
        r.kasOut,
        r.hppBahan,
        r.hppAtk,
        r.totalHpp,
        r.totalKasKeluar,
        r.saldoBersihHarian,
      ])
    );
    onNotify?.('CSV ringkasan harian berhasil diunduh.');
  };

  const handleExportPdf = () => {
    try {
      setExportingPdf(true);
      const filename = exportDailyReportPdf({
        rows: report.rows,
        totals: report.totals,
        tglAwal,
        tglAkhir,
        onlyPeriod,
        preparedBy,
      });
      onNotify?.(`PDF diunduh: ${filename}`);
    } catch {
      onNotify?.('Gagal mengekspor PDF laporan harian.', 'err');
    } finally {
      setExportingPdf(false);
    }
  };

  const formatCompactRp = (value: number) => {
    if (Math.abs(value) >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}jt`;
    if (Math.abs(value) >= 1_000) return `${Math.round(value / 1_000)}rb`;
    return String(Math.round(value));
  };

  return (
    <div className="space-y-4">
      {/* Controls */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchDate}
              onChange={(e) => onSearchDateChange(e.target.value)}
              placeholder="Cari tanggal (YYYY-MM-DD)..."
              className="w-full pl-9 pr-3 py-1.5 text-sm font-mono border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
            />
          </div>
          <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={onlyPeriod}
              onChange={(e) => onToggleOnlyPeriod(e.target.checked)}
              className="rounded border-slate-300 text-teal-700 focus:ring-teal-700"
            />
            <span>
              Filter periode ({tglAwal.slice(5)}–{tglAkhir.slice(5)})
            </span>
          </label>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 whitespace-nowrap transition-colors"
          >
            <FileDown className="w-3.5 h-3.5" />
            <span>Ekspor CSV</span>
          </button>
          <button
            type="button"
            onClick={handleExportPdf}
            disabled={exportingPdf}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#1e3a8a] rounded-md hover:bg-blue-900 disabled:opacity-60 whitespace-nowrap transition-colors"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>{exportingPdf ? 'Menyiapkan...' : 'Ekspor PDF'}</span>
          </button>
        </div>
      </div>

      {/* KPI Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <p className="text-xs text-slate-500">Total Omzet Order</p>
          <p className="mt-1.5 text-lg font-semibold font-mono tabular-nums text-slate-900">
            {formatRupiah(report.totals.omzetOrder)}
          </p>
          <p className="mt-1 text-[11px] text-slate-500 font-mono tabular-nums">
            {report.totals.orderCount} order digital tercatat
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <p className="text-xs text-slate-500">Total Kas Masuk</p>
          <p className="mt-1.5 text-lg font-semibold font-mono tabular-nums text-teal-700">
            {formatRupiah(report.totals.totalKasMasuk)}
          </p>
          <p className="mt-1 text-[11px] text-slate-500 font-mono tabular-nums">
            Rata-rata {formatRupiah(report.avgKasMasukPerDay)} / hari
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <p className="text-xs text-slate-500">Total Kas Keluar (OUT + HPP)</p>
          <p className="mt-1.5 text-lg font-semibold font-mono tabular-nums text-red-700">
            {formatRupiah(report.totals.totalKasKeluar)}
          </p>
          <p className="mt-1 text-[11px] text-slate-500 font-mono tabular-nums">
            OUT {formatRupiah(report.totals.kasOut)} · HPP {formatRupiah(report.totals.totalHpp)}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <p className="text-xs text-slate-500">Saldo Bersih Harian</p>
          <p
            className={`mt-1.5 text-lg font-semibold font-mono tabular-nums ${
              report.totals.saldoBersihHarian < 0 ? 'text-red-700' : 'text-emerald-700'
            }`}
          >
            {formatRupiah(report.totals.saldoBersihHarian)}
          </p>
          <p className="mt-1 text-[11px] text-slate-500 font-mono tabular-nums">
            {report.activeDays} hari aktif · rata-rata {formatRupiah(report.avgSaldoPerDay)}
          </p>
        </div>
      </div>

      {/* Bar Chart */}
      {chartData.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Grafik Kas Masuk vs Kas Keluar Harian
              </h3>
              <p className="text-xs text-slate-500">
                Kas keluar menggabungkan pengeluaran operasional (OUT) dan pembelian HPP Bahan/ATK.
                {report.rows.length > 30 ? ' Menampilkan 30 hari aktif terbaru.' : ''}
              </p>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: '#64748b', fontFamily: FONT_SANS }}
                  axisLine={{ stroke: '#cbd5e1' }}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={formatCompactRp}
                  tick={{ fontSize: 11, fill: '#64748b', fontFamily: FONT_SANS }}
                  axisLine={false}
                  tickLine={false}
                  width={54}
                />
                <Tooltip
                  formatter={(value, name) => [
                    formatRupiah(Number(value) || 0),
                    name === 'kasMasuk'
                      ? 'Kas Masuk'
                      : name === 'kasKeluar'
                        ? 'Kas Keluar (OUT + HPP)'
                        : 'Omzet Order',
                  ]}
                  labelFormatter={(_, payload) =>
                    payload?.[0]?.payload?.tanggal
                      ? `Tanggal ${payload[0].payload.tanggal}`
                      : ''
                  }
                  contentStyle={{
                    borderRadius: '8px',
                    borderColor: '#cbd5e1',
                    fontSize: '12px',
                    fontFamily: FONT_SANS,
                  }}
                />
                <Legend
                  wrapperStyle={{ fontSize: '12px', fontFamily: FONT_SANS }}
                  formatter={(value) =>
                    value === 'kasMasuk'
                      ? 'Kas Masuk'
                      : value === 'kasKeluar'
                        ? 'Kas Keluar (OUT + HPP)'
                        : 'Omzet Order'
                  }
                />
                <Bar dataKey="kasMasuk" fill="#0f766e" radius={[4, 4, 0, 0]} maxBarSize={28} />
                <Bar dataKey="kasKeluar" fill="#be123c" radius={[4, 4, 0, 0]} maxBarSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Daily Breakdown Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Rekap Harian Otomatis</h3>
            <p className="text-xs text-slate-500">
              Klik salah satu tanggal untuk membuka rincian transaksi kas pada hari tersebut.
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            {report.rows.length} hari tercatat
          </span>
        </div>

        {report.rows.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="text-sm font-medium text-slate-700">Belum ada ringkasan harian</p>
            <p className="text-xs text-slate-500 mt-1">
              Input Kas Harian, Order Digital, atau HPP untuk membentuk ringkasan otomatis per hari.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto sheet-scroll">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#0f766e] text-white font-semibold">
                  <th className="py-2.5 px-4 whitespace-nowrap">TANGGAL</th>
                  <th className="py-2.5 px-3 whitespace-nowrap text-center">ORDER</th>
                  <th className="py-2.5 px-3 whitespace-nowrap text-right">OMZET ORDER</th>
                  <th className="py-2.5 px-3 whitespace-nowrap text-right">DIGITAL</th>
                  <th className="py-2.5 px-3 whitespace-nowrap text-right">FC</th>
                  <th className="py-2.5 px-3 whitespace-nowrap text-right">KAS MASUK</th>
                  <th className="py-2.5 px-3 whitespace-nowrap text-right">OUT KAS</th>
                  <th className="py-2.5 px-3 whitespace-nowrap text-right">HPP BHN/ATK</th>
                  <th className="py-2.5 px-3 whitespace-nowrap text-right">KAS KELUAR</th>
                  <th className="py-2.5 px-4 whitespace-nowrap text-right">SALDO BERSIH</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {report.rows.map((r) => {
                  const isToday = r.tanggal === report.todayIso;
                  return (
                    <tr
                      key={r.tanggal}
                      onClick={() => onSelectDate(r.tanggal)}
                      title={`Lihat rincian kas tanggal ${r.tanggal}`}
                      className={`cursor-pointer transition-colors hover:bg-slate-50 ${
                        isToday ? 'bg-teal-50/40' : ''
                      }`}
                    >
                      <td className="py-2.5 px-4 font-mono text-slate-800 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="font-medium">{r.tanggal}</span>
                          {isToday && (
                            <span className="text-[10px] font-sans font-semibold px-1.5 py-0.5 rounded bg-teal-100 text-teal-800">
                              Hari Ini
                            </span>
                          )}
                          <ArrowUpRight className="w-3 h-3 text-slate-400" />
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-mono tabular-nums text-center text-slate-700 whitespace-nowrap">
                        {r.orderCount}
                      </td>
                      <td className="py-2.5 px-3 font-mono tabular-nums text-right text-slate-800 whitespace-nowrap">
                        {formatRupiah(r.omzetOrder)}
                      </td>
                      <td className="py-2.5 px-3 font-mono tabular-nums text-right text-slate-700 whitespace-nowrap">
                        {formatRupiah(r.totalDigital)}
                      </td>
                      <td className="py-2.5 px-3 font-mono tabular-nums text-right text-slate-700 whitespace-nowrap">
                        {formatRupiah(r.totalFc)}
                      </td>
                      <td className="py-2.5 px-3 font-mono tabular-nums text-right font-semibold text-teal-700 whitespace-nowrap">
                        {formatRupiah(r.totalKasMasuk)}
                      </td>
                      <td className="py-2.5 px-3 font-mono tabular-nums text-right text-slate-700 whitespace-nowrap">
                        {formatRupiah(r.kasOut)}
                      </td>
                      <td
                        className="py-2.5 px-3 font-mono tabular-nums text-right text-slate-700 whitespace-nowrap"
                        title={`Bahan: ${formatRupiah(r.hppBahan)} | ATK: ${formatRupiah(r.hppAtk)}`}
                      >
                        {formatRupiah(r.totalHpp)}
                      </td>
                      <td className="py-2.5 px-3 font-mono tabular-nums text-right text-red-700 whitespace-nowrap">
                        {formatRupiah(r.totalKasKeluar)}
                      </td>
                      <td
                        className={`py-2.5 px-4 font-mono tabular-nums text-right font-semibold whitespace-nowrap ${
                          r.saldoBersihHarian < 0 ? 'text-red-700' : 'text-emerald-700'
                        }`}
                      >
                        {formatRupiah(r.saldoBersihHarian)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="bg-slate-50 border-t border-slate-200 font-semibold text-slate-900">
                  <td className="py-2.5 px-4">TOTAL</td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-center">
                    {report.totals.orderCount}
                  </td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-right">
                    {formatRupiah(report.totals.omzetOrder)}
                  </td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-right">
                    {formatRupiah(report.totals.totalDigital)}
                  </td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-right">
                    {formatRupiah(report.totals.totalFc)}
                  </td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-right text-teal-700">
                    {formatRupiah(report.totals.totalKasMasuk)}
                  </td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-right">
                    {formatRupiah(report.totals.kasOut)}
                  </td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-right">
                    {formatRupiah(report.totals.totalHpp)}
                  </td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-right text-red-700">
                    {formatRupiah(report.totals.totalKasKeluar)}
                  </td>
                  <td
                    className={`py-2.5 px-4 font-mono tabular-nums text-right ${
                      report.totals.saldoBersihHarian < 0 ? 'text-red-700' : 'text-emerald-700'
                    }`}
                  >
                    {formatRupiah(report.totals.saldoBersihHarian)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
