import { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  CloudUpload,
  FileDown,
  FileText,
  Loader2,
  Pencil,
  Plus,
  Printer,
  Trash2,
} from 'lucide-react';
import { exportToCsv, formatRupiah, type FinancialSummary } from '../../lib/formulas';
import { exportFinancialReportPdf, type ProfitLossPdfMode } from '../../lib/pdfExport';
import type { CashEntry, FixedExpense, HppItem, MachineAsset } from '../../lib/types';
import { ProfitLossTrendChart } from './ProfitLossTrendChart';

interface ProfitLossViewProps {
  summary: FinancialSummary;
  cashEntries: CashEntry[];
  hppBahan: HppItem[];
  hppAtk: HppItem[];
  fixedExpenses: FixedExpense[];
  machines: MachineAsset[];
  expensesCustomized: boolean;
  tglAwal: string;
  tglAkhir: string;
  preparedBy?: string;
  onNotify?: (message: string, kind?: 'ok' | 'err') => void;
  onAddExpense: () => void;
  onEditExpense: (expense: FixedExpense) => void;
  onDeleteExpense: (expense: FixedExpense) => void;
  onSaveDefaultsToCloud: () => void;
  savingDefaults: boolean;
}

export function ProfitLossView({
  summary,
  cashEntries,
  hppBahan,
  hppAtk,
  fixedExpenses,
  machines,
  expensesCustomized,
  tglAwal,
  tglAkhir,
  preparedBy,
  onNotify,
  onAddExpense,
  onEditExpense,
  onDeleteExpense,
  onSaveDefaultsToCloud,
  savingDefaults,
}: ProfitLossViewProps) {
  const [pdfMenuOpen, setPdfMenuOpen] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const pdfMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!pdfMenuOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (pdfMenuRef.current && !pdfMenuRef.current.contains(event.target as Node)) {
        setPdfMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setPdfMenuOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [pdfMenuOpen]);

  const handleExportPdf = (mode: ProfitLossPdfMode) => {
    setPdfMenuOpen(false);
    setExportingPdf(true);
    try {
      const filename = exportFinancialReportPdf({
        mode,
        summary,
        fixedExpenses,
        machines,
        tglAwal,
        tglAkhir,
        preparedBy,
      });
      onNotify?.(`PDF berhasil diunduh: ${filename}`, 'ok');
    } catch {
      onNotify?.('Gagal mengekspor laporan PDF. Silakan coba lagi.', 'err');
    } finally {
      setExportingPdf(false);
    }
  };

  const handleExport = () => {
    exportToCsv(
      `laba-rugi-danish-printcopy-${tglAwal}-${tglAkhir}.csv`,
      ['KOMPONEN', 'JUMLAH (Rp)', 'KETERANGAN'],
      [
        ['PENDAPATAN', '', `Periode ${tglAwal} s/d ${tglAkhir}`],
        ['Pendapatan Cash Digital', summary.pendapatanCashDigital, 'Dari Kas Harian'],
        ['Pendapatan Debit Digital', summary.pendapatanDebitDigital, 'Dari Kas Harian'],
        ['Pendapatan Cash FC', summary.pendapatanCashFc, 'Dari Kas Harian'],
        ['Pendapatan Debit FC', summary.pendapatanDebitFc, 'Dari Kas Harian'],
        ['Total Pendapatan Kotor', summary.totalPendapatanKotor, ''],
        ['HARGA POKOK PENJUALAN (HPP)', '', ''],
        ['Pembelian Tinta, Bahan', summary.pembelianBahan, 'Dari HPP Bahan'],
        ['Pembelian ATK', summary.pembelianAtk, 'Dari HPP ATK'],
        ['Total HPP', summary.totalHpp, ''],
        ['LABA KOTOR (Pendapatan - HPP)', summary.labaKotor, ''],
        ['BEBAN OPERASIONAL (BIAYA)', '', ''],
        ...fixedExpenses.map((e) => [e.nama, e.jumlah, e.keterangan]),
        ['Perawatan Mesin', summary.perawatanMesin, '0,5% Total Aset'],
        ['Penyusutan Mesin', summary.penyusutanMesin, '1,5% Total Aset'],
        ['Lain-lain (Operasional Harian)', summary.kasOut, 'Dari Kas OUT'],
        ['Total Beban', summary.totalBeban, ''],
        ['LABA BERSIH (Laba Kotor - Total Beban)', summary.labaBersih, ''],
      ]
    );
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 no-print">
        <div className="flex flex-wrap items-center gap-3">
          <div className="text-sm text-slate-600">
            Periode:{' '}
            <span className="font-mono font-medium text-slate-900">
              {tglAwal} s/d {tglAkhir}
            </span>
          </div>
          {!expensesCustomized && (
            <button
              type="button"
              onClick={onSaveDefaultsToCloud}
              disabled={savingDefaults}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-900 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 disabled:opacity-60 whitespace-nowrap transition-colors"
            >
              <CloudUpload className="w-3.5 h-3.5" />
              <span>{savingDefaults ? 'Menyimpan...' : 'Simpan Beban Tetap ke Cloud'}</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 whitespace-nowrap transition-colors"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Cetak</span>
          </button>

          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 whitespace-nowrap transition-colors"
          >
            <FileDown className="w-3.5 h-3.5" />
            <span>Ekspor CSV</span>
          </button>

          <div className="relative" ref={pdfMenuRef}>
            <button
              type="button"
              disabled={exportingPdf}
              onClick={() => setPdfMenuOpen((prev) => !prev)}
              aria-haspopup="menu"
              aria-expanded={pdfMenuOpen}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-900 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 disabled:opacity-60 whitespace-nowrap transition-colors"
            >
              {exportingPdf ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <FileText className="w-3.5 h-3.5" />
              )}
              <span>{exportingPdf ? 'Membuat PDF...' : 'Ekspor PDF'}</span>
              <ChevronDown className="w-3.5 h-3.5 opacity-75" />
            </button>

            {pdfMenuOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-1.5 w-64 bg-white border border-slate-200 rounded-lg shadow-lg py-1.5 z-30"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => handleExportPdf('full')}
                  className="w-full px-3.5 py-2 text-left hover:bg-slate-50 transition-colors"
                >
                  <div className="text-xs font-semibold text-slate-900">
                    Laporan Keuangan Lengkap
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Laba Rugi, Kas Harian, Order, HPP &amp; Aset Mesin
                  </div>
                </button>
                <div className="my-1 border-t border-slate-100" />
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => handleExportPdf('summary')}
                  className="w-full px-3.5 py-2 text-left hover:bg-slate-50 transition-colors"
                >
                  <div className="text-xs font-semibold text-slate-900">
                    Rekap Laba Rugi Saja
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Ringkasan eksekutif &amp; tabel Laba Rugi (A4)
                  </div>
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onAddExpense}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 whitespace-nowrap transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tambah Pos Beban</span>
          </button>
        </div>
      </div>

      {/* Monthly Net Profit Trend Chart */}
      <ProfitLossTrendChart
        cashEntries={cashEntries}
        hppBahan={hppBahan}
        hppAtk={hppAtk}
        machines={machines}
        fixedExpenses={fixedExpenses}
        tglAwal={tglAwal}
        tglAkhir={tglAkhir}
      />

      {/* Profit & Loss Statement Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 hidden print:block">
          <h2 className="text-lg font-bold text-slate-900">Laporan Laba Rugi — Danish Printcopy</h2>
          <p className="text-xs text-slate-600">
            Periode {tglAwal} s/d {tglAkhir}
          </p>
        </div>

        <div className="overflow-x-auto sheet-scroll">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-[#0f172a] text-white text-xs font-semibold">
                <th className="py-3 px-4">KOMPONEN</th>
                <th className="py-3 px-4 text-right w-52">JUMLAH (Rp)</th>
                <th className="py-3 px-4 w-64">KETERANGAN</th>
                <th className="py-3 px-4 text-center w-24 no-print">AKSI</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {/* PENDAPATAN */}
              <tr className="bg-slate-200/70 font-semibold text-slate-900 text-xs">
                <td colSpan={4} className="py-2 px-4">
                  PENDAPATAN
                </td>
              </tr>
              <tr>
                <td className="py-2.5 px-4 text-slate-700">Pendapatan Cash Digital</td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                  {formatRupiah(summary.pendapatanCashDigital)}
                </td>
                <td className="py-2.5 px-4 text-xs text-slate-500">Dari Kas Harian</td>
                <td className="no-print" />
              </tr>
              <tr>
                <td className="py-2.5 px-4 text-slate-700">Pendapatan Debit Digital</td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                  {formatRupiah(summary.pendapatanDebitDigital)}
                </td>
                <td className="py-2.5 px-4 text-xs text-slate-500">Dari Kas Harian</td>
                <td className="no-print" />
              </tr>
              <tr>
                <td className="py-2.5 px-4 text-slate-700">Pendapatan Cash FC</td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                  {formatRupiah(summary.pendapatanCashFc)}
                </td>
                <td className="py-2.5 px-4 text-xs text-slate-500">Dari Kas Harian</td>
                <td className="no-print" />
              </tr>
              <tr>
                <td className="py-2.5 px-4 text-slate-700">Pendapatan Debit FC</td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                  {formatRupiah(summary.pendapatanDebitFc)}
                </td>
                <td className="py-2.5 px-4 text-xs text-slate-500">Dari Kas Harian</td>
                <td className="no-print" />
              </tr>
              <tr className="bg-slate-50 font-semibold text-slate-900">
                <td className="py-2.5 px-4">Total Pendapatan Kotor</td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                  {formatRupiah(summary.totalPendapatanKotor)}
                </td>
                <td />
                <td className="no-print" />
              </tr>

              {/* HPP */}
              <tr className="bg-slate-200/70 font-semibold text-slate-900 text-xs">
                <td colSpan={4} className="py-2 px-4">
                  HARGA POKOK PENJUALAN (HPP)
                </td>
              </tr>
              <tr>
                <td className="py-2.5 px-4 text-slate-700">Pembelian Tinta, Bahan</td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                  {formatRupiah(summary.pembelianBahan)}
                </td>
                <td className="py-2.5 px-4 text-xs text-slate-500">Dari HPP Bahan</td>
                <td className="no-print" />
              </tr>
              <tr>
                <td className="py-2.5 px-4 text-slate-700">Pembelian ATK</td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                  {formatRupiah(summary.pembelianAtk)}
                </td>
                <td className="py-2.5 px-4 text-xs text-slate-500">Dari HPP ATK</td>
                <td className="no-print" />
              </tr>
              <tr className="bg-slate-50 font-semibold text-slate-900">
                <td className="py-2.5 px-4">Total HPP</td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                  {formatRupiah(summary.totalHpp)}
                </td>
                <td />
                <td className="no-print" />
              </tr>

              {/* LABA KOTOR */}
              <tr className="bg-blue-100/80 font-semibold text-blue-950">
                <td className="py-3 px-4">LABA KOTOR (Pendapatan - HPP)</td>
                <td className="py-3 px-4 text-right font-mono tabular-nums">
                  {formatRupiah(summary.labaKotor)}
                </td>
                <td />
                <td className="no-print" />
              </tr>

              {/* BEBAN OPERASIONAL */}
              <tr className="bg-slate-200/70 font-semibold text-slate-900 text-xs">
                <td colSpan={4} className="py-2 px-4">
                  BEBAN OPERASIONAL (BIAYA)
                </td>
              </tr>
              {fixedExpenses.map((e) => (
                <tr key={e.id} className="hover:bg-slate-50 transition-colors">
                  <td className="py-2.5 px-4 text-slate-700">{e.nama}</td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                    {formatRupiah(e.jumlah)}
                  </td>
                  <td className="py-2.5 px-4 text-xs text-slate-500">{e.keterangan || '-'}</td>
                  <td className="py-2.5 px-4 no-print">
                    <div className="flex items-center justify-center gap-1">
                      <button
                        type="button"
                        onClick={() => onEditExpense(e)}
                        title="Edit Beban"
                        className="p-1 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteExpense(e)}
                        title="Hapus Beban"
                        disabled={Boolean(e.isDefault)}
                        className="p-1 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded disabled:opacity-30 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              <tr>
                <td className="py-2.5 px-4 text-slate-700">Perawatan Mesin</td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                  {formatRupiah(summary.perawatanMesin)}
                </td>
                <td className="py-2.5 px-4 text-xs text-slate-500">0,5% Total Aset</td>
                <td className="no-print" />
              </tr>
              <tr>
                <td className="py-2.5 px-4 text-slate-700">Penyusutan Mesin</td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                  {formatRupiah(summary.penyusutanMesin)}
                </td>
                <td className="py-2.5 px-4 text-xs text-slate-500">1,5% Total Aset</td>
                <td className="no-print" />
              </tr>
              <tr>
                <td className="py-2.5 px-4 text-slate-700">Lain-lain (Operasional Harian)</td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                  {formatRupiah(summary.kasOut)}
                </td>
                <td className="py-2.5 px-4 text-xs text-slate-500">Dari Kas OUT</td>
                <td className="no-print" />
              </tr>
              <tr className="bg-slate-50 font-semibold text-slate-900">
                <td className="py-2.5 px-4">Total Beban</td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                  {formatRupiah(summary.totalBeban)}
                </td>
                <td />
                <td className="no-print" />
              </tr>

              {/* LABA BERSIH */}
              <tr className="bg-[#0f172a] text-white font-semibold">
                <td className="py-3.5 px-4">LABA BERSIH (Laba Kotor - Total Beban)</td>
                <td
                  className={`py-3.5 px-4 text-right font-mono tabular-nums text-base ${
                    summary.labaBersih < 0 ? 'text-red-300' : 'text-emerald-300'
                  }`}
                >
                  {formatRupiah(summary.labaBersih)}
                </td>
                <td className="py-3.5 px-4 text-xs text-slate-300">
                  {summary.labaBersih < 0 ? 'Rugi Bersih' : 'Laba Bersih'}
                </td>
                <td className="no-print" />
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
