import { useMemo, useState } from 'react';
import {
  CalendarDays,
  ClipboardCheck,
  FileDown,
  List,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { buildDailyCashReport, exportToCsv, formatRupiah } from '../../lib/formulas';
import type {
  CashEntry,
  DailyClosing,
  DailyClosingInput,
  HppItem,
  OrderRecord,
} from '../../lib/types';
import { DailyClosingPanel } from './DailyClosingPanel';
import { DailyReportPanel } from './DailyReportPanel';

interface CashViewProps {
  entries: CashEntry[];
  orders: OrderRecord[];
  hppBahan: HppItem[];
  hppAtk: HppItem[];
  closings: DailyClosing[];
  tglAwal: string;
  tglAkhir: string;
  preparedBy?: string;
  onAddCash: () => void;
  onEditCash: (entry: CashEntry) => void;
  onDeleteCash: (entry: CashEntry) => void;
  onCreateClosing: (input: DailyClosingInput) => Promise<void>;
  onDeleteClosing: (closing: DailyClosing) => void;
  onNotify?: (msg: string, kind?: 'ok' | 'err') => void;
}

type CashSubView = 'summary' | 'transactions' | 'closing';

export function CashView({
  entries,
  orders,
  hppBahan,
  hppAtk,
  closings,
  tglAwal,
  tglAkhir,
  preparedBy,
  onAddCash,
  onEditCash,
  onDeleteCash,
  onCreateClosing,
  onDeleteClosing,
  onNotify,
}: CashViewProps) {
  const [subView, setSubView] = useState<CashSubView>('summary');
  const [search, setSearch] = useState('');
  const [summarySearch, setSummarySearch] = useState('');
  const [onlyPeriod, setOnlyPeriod] = useState(false);

  const dailyReport = useMemo(
    () =>
      buildDailyCashReport({
        cashEntries: entries,
        orders,
        hppBahan,
        hppAtk,
        onlyPeriod,
        tglAwal,
        tglAkhir,
        search: summarySearch,
      }),
    [entries, orders, hppBahan, hppAtk, onlyPeriod, tglAwal, tglAkhir, summarySearch]
  );

  const visibleEntries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return entries
      .filter((c) => {
        if (onlyPeriod && (c.tanggal < tglAwal || c.tanggal > tglAkhir)) return false;
        if (!q) return true;
        return c.keterangan.toLowerCase().includes(q) || c.tanggal.includes(q);
      })
      .sort((a, b) => b.tanggal.localeCompare(a.tanggal));
  }, [entries, search, onlyPeriod, tglAwal, tglAkhir]);

  const totals = useMemo(() => {
    return visibleEntries.reduce(
      (acc, c) => ({
        cd: acc.cd + (c.cashDigital || 0),
        dd: acc.dd + (c.debitDigital || 0),
        cf: acc.cf + (c.cashFc || 0),
        df: acc.df + (c.debitFc || 0),
        out: acc.out + (c.out || 0),
      }),
      { cd: 0, dd: 0, cf: 0, df: 0, out: 0 }
    );
  }, [visibleEntries]);

  const totalMasuk = totals.cd + totals.dd + totals.cf + totals.df;
  const saldoBersih = totalMasuk - totals.out;

  const handleExport = () => {
    exportToCsv(
      'kas-harian-danish-printcopy.csv',
      ['TANGGAL', 'CASH DIGITAL', 'DEBIT DIGITAL', 'CASH FC', 'DEBIT FC', 'OUT', 'KETERANGAN'],
      visibleEntries.map((c) => [
        c.tanggal,
        c.cashDigital,
        c.debitDigital,
        c.cashFc,
        c.debitFc,
        c.out,
        c.keterangan,
      ])
    );
    onNotify?.('CSV rincian kas harian berhasil diunduh.');
  };

  const handleSelectDate = (tanggal: string) => {
    setOnlyPeriod(false);
    setSearch(tanggal);
    setSubView('transactions');
  };

  const today = dailyReport.todayRow;

  return (
    <div className="space-y-4">
      {/* Today Auto Summary Strip */}
      <div className="bg-white border border-slate-200 rounded-lg p-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-teal-50 border border-teal-200 flex items-center justify-center shrink-0">
              <CalendarDays className="w-4 h-4 text-teal-700" />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-900">
                Ringkasan Hari Ini ·{' '}
                <span className="font-mono tabular-nums text-teal-700">{dailyReport.todayIso}</span>
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Dihitung otomatis dari Order Digital, Kas Harian, dan pembelian HPP Bahan/ATK hari ini.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 lg:gap-6">
            <div>
              <p className="text-[11px] text-slate-500">Omzet Order</p>
              <p className="text-sm font-semibold font-mono tabular-nums text-slate-900">
                {formatRupiah(today.omzetOrder)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500">Kas Masuk</p>
              <p className="text-sm font-semibold font-mono tabular-nums text-teal-700">
                {formatRupiah(today.totalKasMasuk)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500">Kas Keluar</p>
              <p className="text-sm font-semibold font-mono tabular-nums text-red-700">
                {formatRupiah(today.totalKasKeluar)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500">Saldo Bersih</p>
              <p
                className={`text-sm font-semibold font-mono tabular-nums ${
                  today.saldoBersihHarian < 0 ? 'text-red-700' : 'text-emerald-700'
                }`}
              >
                {formatRupiah(today.saldoBersihHarian)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Sub-view Switcher + Primary CTA */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 bg-slate-100 border border-slate-200 p-1 rounded-lg">
          <button
            type="button"
            onClick={() => setSubView('summary')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap transition-colors ${
              subView === 'summary'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <CalendarDays className="w-3.5 h-3.5" />
            <span>Ringkasan Harian</span>
          </button>
          <button
            type="button"
            onClick={() => setSubView('transactions')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap transition-colors ${
              subView === 'transactions'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <List className="w-3.5 h-3.5" />
            <span>Rincian Transaksi</span>
            <span className="font-mono tabular-nums text-[10px] px-1.5 py-0.5 rounded bg-slate-200/70 text-slate-700">
              {entries.length}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setSubView('closing')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap transition-colors ${
              subView === 'closing'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ClipboardCheck className="w-3.5 h-3.5" />
            <span>Tutup Buku</span>
            <span className="font-mono tabular-nums text-[10px] px-1.5 py-0.5 rounded bg-slate-200/70 text-slate-700">
              {closings.length}
            </span>
          </button>
        </div>

        <button
          type="button"
          onClick={onAddCash}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-teal-700 rounded-md hover:bg-teal-800 whitespace-nowrap transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Input Kas Harian</span>
        </button>
      </div>

      {subView === 'summary' ? (
        <DailyReportPanel
          report={dailyReport}
          tglAwal={tglAwal}
          tglAkhir={tglAkhir}
          onlyPeriod={onlyPeriod}
          onToggleOnlyPeriod={setOnlyPeriod}
          searchDate={summarySearch}
          onSearchDateChange={setSummarySearch}
          onSelectDate={handleSelectDate}
          preparedBy={preparedBy}
          onNotify={onNotify}
        />
      ) : subView === 'closing' ? (
        <DailyClosingPanel
          entries={entries}
          closings={closings}
          defaultCashierName={preparedBy || 'Kasir'}
          onCreateClosing={onCreateClosing}
          onDeleteClosing={onDeleteClosing}
        />
      ) : (
        <>
          <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3 flex-1">
              <div className="relative flex-1 min-w-[200px] max-w-sm">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari keterangan atau tanggal..."
                  className="w-full pl-9 pr-8 py-1.5 text-sm border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    title="Hapus filter"
                    className="p-1 text-slate-400 hover:text-slate-700 absolute right-1.5 top-1/2 -translate-y-1/2"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={onlyPeriod}
                  onChange={(e) => setOnlyPeriod(e.target.checked)}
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
                onClick={handleExport}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 whitespace-nowrap transition-colors"
              >
                <FileDown className="w-3.5 h-3.5" />
                <span>Ekspor CSV</span>
              </button>
            </div>
          </div>

          {/* Summary Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-lg p-4">
              <p className="text-xs text-slate-500">Total Digital (Cash + Debit)</p>
              <p className="mt-1.5 text-lg font-semibold font-mono tabular-nums text-slate-900">
                {formatRupiah(totals.cd + totals.dd)}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-4">
              <p className="text-xs text-slate-500">Total Fotocopy (Cash + Debit)</p>
              <p className="mt-1.5 text-lg font-semibold font-mono tabular-nums text-slate-900">
                {formatRupiah(totals.cf + totals.df)}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-4">
              <p className="text-xs text-slate-500">Total OUT (Operasional)</p>
              <p className="mt-1.5 text-lg font-semibold font-mono tabular-nums text-red-700">
                {formatRupiah(totals.out)}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-4">
              <p className="text-xs text-slate-500">Saldo Arus Kas</p>
              <p
                className={`mt-1.5 text-lg font-semibold font-mono tabular-nums ${
                  saldoBersih < 0 ? 'text-red-700' : 'text-teal-700'
                }`}
              >
                {formatRupiah(saldoBersih)}
              </p>
            </div>
          </div>

          {/* Table */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            {visibleEntries.length === 0 ? (
              <div className="px-6 py-16 text-center">
                <p className="text-sm font-medium text-slate-700">Belum ada catatan Kas Harian</p>
                <p className="text-xs text-slate-500 mt-1">
                  Catat pemasukan Cash/Debit Digital, Cash/Debit FC, atau pengeluaran operasional harian (OUT).
                </p>
                <button
                  type="button"
                  onClick={onAddCash}
                  className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-teal-700 rounded-md hover:bg-teal-800 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Input Kas Pertama</span>
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto sheet-scroll">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#0f766e] text-white font-semibold">
                      <th className="py-2.5 px-4 whitespace-nowrap">TANGGAL</th>
                      <th className="py-2.5 px-4 whitespace-nowrap text-right">CASH DIGITAL</th>
                      <th className="py-2.5 px-4 whitespace-nowrap text-right">DEBIT DIGITAL</th>
                      <th className="py-2.5 px-4 whitespace-nowrap text-right">CASH FC</th>
                      <th className="py-2.5 px-4 whitespace-nowrap text-right">DEBIT FC</th>
                      <th className="py-2.5 px-4 whitespace-nowrap text-right">OUT</th>
                      <th className="py-2.5 px-4 whitespace-nowrap">KETERANGAN</th>
                      <th className="py-2.5 px-4 whitespace-nowrap text-center">AKSI</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {visibleEntries.map((c) => (
                      <tr key={c.id} className="hover:bg-slate-50 transition-colors">
                        <td className="py-2.5 px-4 font-mono text-slate-700 whitespace-nowrap">
                          {c.tanggal}
                        </td>
                        <td className="py-2.5 px-4 font-mono tabular-nums text-right text-slate-800 whitespace-nowrap">
                          {formatRupiah(c.cashDigital)}
                        </td>
                        <td className="py-2.5 px-4 font-mono tabular-nums text-right text-slate-800 whitespace-nowrap">
                          {formatRupiah(c.debitDigital)}
                        </td>
                        <td className="py-2.5 px-4 font-mono tabular-nums text-right text-slate-800 whitespace-nowrap">
                          {formatRupiah(c.cashFc)}
                        </td>
                        <td className="py-2.5 px-4 font-mono tabular-nums text-right text-slate-800 whitespace-nowrap">
                          {formatRupiah(c.debitFc)}
                        </td>
                        <td className="py-2.5 px-4 font-mono tabular-nums text-right text-red-700 whitespace-nowrap">
                          {formatRupiah(c.out)}
                        </td>
                        <td
                          className="py-2.5 px-4 text-slate-600 max-w-[260px] truncate"
                          title={c.keterangan}
                        >
                          {c.keterangan || '-'}
                        </td>
                        <td className="py-2.5 px-4 whitespace-nowrap">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() => onEditCash(c)}
                              title="Edit Kas"
                              className="p-1 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded transition-colors"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteCash(c)}
                              title="Hapus Kas"
                              className="p-1 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-slate-50 border-t border-slate-200 font-semibold text-slate-900">
                      <td className="py-2.5 px-4">TOTAL</td>
                      <td className="py-2.5 px-4 font-mono tabular-nums text-right">
                        {formatRupiah(totals.cd)}
                      </td>
                      <td className="py-2.5 px-4 font-mono tabular-nums text-right">
                        {formatRupiah(totals.dd)}
                      </td>
                      <td className="py-2.5 px-4 font-mono tabular-nums text-right">
                        {formatRupiah(totals.cf)}
                      </td>
                      <td className="py-2.5 px-4 font-mono tabular-nums text-right">
                        {formatRupiah(totals.df)}
                      </td>
                      <td className="py-2.5 px-4 font-mono tabular-nums text-right text-red-700">
                        {formatRupiah(totals.out)}
                      </td>
                      <td colSpan={2} className="py-2.5 px-4 text-right text-teal-800 font-mono">
                        Masuk: {formatRupiah(totalMasuk)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

