import React, { useMemo, useState } from 'react';
import { FileDown, FileSpreadsheet, Plus, Printer, Trash2 } from 'lucide-react';
import { AsetMesinItem, BebanTetapItem, MonthlySheetData, StoreIdentity } from '../types/bookkeeping';
import { STORE_IDENTITY, calculateMachineTotals, formatRupiah } from '../data/initialData';
import { exportLabaRugiPdf } from '../utils/exportLabaRugiPdf';
import { exportLabaRugiCsv } from '../utils/exportCsv';

interface LabaRugiViewProps {
  monthData: MonthlySheetData;
  asetMesin: AsetMesinItem[];
  store?: StoreIdentity;
  onUpdateBeban: (beban: BebanTetapItem[]) => void;
}

export const LabaRugiView: React.FC<LabaRugiViewProps> = ({
  monthData,
  asetMesin,
  store = STORE_IDENTITY,
  onUpdateBeban,
}) => {
  const [newKomponen, setNewKomponen] = useState('');
  const [newJumlah, setNewJumlah] = useState(0);
  const [newKet, setNewKet] = useState('');
  const [exportingPdf, setExportingPdf] = useState(false);

  const machineTotals = useMemo(() => calculateMachineTotals(asetMesin), [asetMesin]);

  const calc = useMemo(() => {
    const cashDigital = monthData.kasHarian.reduce((s, k) => s + k.cashDigital, 0);
    const debitDigital = monthData.kasHarian.reduce((s, k) => s + k.debitDigital, 0);
    const cashFc = monthData.kasHarian.reduce((s, k) => s + k.cashFc, 0);
    const debitFc = monthData.kasHarian.reduce((s, k) => s + k.debitFc, 0);
    const lainLainOut = monthData.kasHarian.reduce((s, k) => s + k.out, 0);
    const totalPendapatan = cashDigital + debitDigital + cashFc + debitFc;

    const hppBahan = monthData.pembelianBahan.reduce((s, b) => s + b.total, 0);
    const hppAtk = monthData.pembelianAtk.reduce((s, a) => s + a.total, 0);
    const totalHpp = hppBahan + hppAtk;
    const labaKotor = totalPendapatan - totalHpp;

    const resolvedBeban = monthData.bebanTetap.map((b) => ({
      ...b,
      effectiveJumlah:
        b.isAutoLinked === 'perawatan'
          ? machineTotals.perawatan
          : b.isAutoLinked === 'penyusutan'
          ? machineTotals.penyusutan
          : b.jumlah,
    }));

    const totalBebanTetap = resolvedBeban.reduce((s, b) => s + b.effectiveJumlah, 0);
    const totalBeban = totalBebanTetap + lainLainOut;
    const labaBersih = labaKotor - totalBeban;

    return {
      cashDigital,
      debitDigital,
      cashFc,
      debitFc,
      totalPendapatan,
      hppBahan,
      hppAtk,
      totalHpp,
      labaKotor,
      resolvedBeban,
      lainLainOut,
      totalBeban,
      labaBersih,
    };
  }, [monthData, machineTotals]);

  const handleEditBeban = (id: string, patch: Partial<BebanTetapItem>) => {
    const updated = monthData.bebanTetap.map((b) => (b.id === id ? { ...b, ...patch } : b));
    onUpdateBeban(updated);
  };

  const handleDeleteBeban = (id: string) => {
    onUpdateBeban(monthData.bebanTetap.filter((b) => b.id !== id));
  };

  const handleAddBeban = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKomponen.trim()) return;
    onUpdateBeban([
      ...monthData.bebanTetap,
      {
        id: `b-${Date.now()}`,
        komponen: newKomponen.trim(),
        jumlah: Number(newJumlah) || 0,
        keterangan: newKet.trim(),
      },
    ]);
    setNewKomponen('');
    setNewJumlah(0);
    setNewKet('');
  };

  const handleExportPdf = async () => {
    setExportingPdf(true);
    try {
      await exportLabaRugiPdf({
        monthLabel: monthData.label,
        cashDigital: calc.cashDigital,
        debitDigital: calc.debitDigital,
        cashFc: calc.cashFc,
        debitFc: calc.debitFc,
        totalPendapatan: calc.totalPendapatan,
        hppBahan: calc.hppBahan,
        hppAtk: calc.hppAtk,
        totalHpp: calc.totalHpp,
        labaKotor: calc.labaKotor,
        resolvedBeban: calc.resolvedBeban.map((b) => ({
          komponen: b.komponen,
          effectiveJumlah: b.effectiveJumlah,
          keterangan: b.keterangan,
        })),
        lainLainOut: calc.lainLainOut,
        totalBeban: calc.totalBeban,
        labaBersih: calc.labaBersih,
        totalAsetMesin: machineTotals.totalAset,
        totalUnitMesin: machineTotals.totalUnit,
        store,
      });
    } finally {
      setExportingPdf(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-sm text-slate-600">
          Terhubung otomatis ke Kas Harian (V–Z), HPP Bahan &amp; ATK (AG &amp; AN), Penyusutan &amp; Perawatan Mesin (AR31–AR32), serta pos beban tetap.
        </p>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => exportLabaRugiCsv(monthData, asetMesin)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg whitespace-nowrap transition-colors"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Ekspor CSV
          </button>
          <button
            type="button"
            onClick={handleExportPdf}
            disabled={exportingPdf}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 rounded-lg whitespace-nowrap transition-colors"
          >
            <FileDown className="w-4 h-4" />
            {exportingPdf ? 'Membuat PDF...' : 'Ekspor PDF'}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1E56A0] hover:bg-[#163F77] rounded-lg whitespace-nowrap transition-colors"
          >
            <Printer className="w-4 h-4" />
            Cetak Laporan Laba Rugi
          </button>
        </div>
      </div>

      {/* Printable Profit & Loss Statement */}
      <div className="print-sheet bg-white border border-[#E2E6EC] rounded-xl overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Laporan Laba Rugi — {monthData.label}</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {store.namaPendek} · {store.alamat}
            </p>
          </div>
          <div className="text-xs font-mono text-slate-500">Blok Sheet: AT3:AV34</div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <th className="px-6 py-3 text-left font-semibold">Komponen</th>
                <th className="px-4 py-3 text-right font-semibold w-52">Jumlah (Rp)</th>
                <th className="px-6 py-3 text-left font-semibold w-72">Keterangan / Sumber Rumus</th>
                <th className="no-print px-4 py-3 w-12" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {/* PENDAPATAN */}
              <tr className="bg-slate-50/70">
                <td colSpan={4} className="px-6 py-2.5 font-bold text-slate-900">Pendapatan</td>
              </tr>
              <tr>
                <td className="px-6 py-2.5 pl-9 text-slate-700">Pendapatan Cash Digital</td>
                <td className="px-4 py-2.5 text-right tabular-nums">{formatRupiah(calc.cashDigital)}</td>
                <td className="px-6 py-2.5 text-slate-500">Otomatis dari Kas Harian (=V100)</td>
                <td className="no-print" />
              </tr>
              <tr>
                <td className="px-6 py-2.5 pl-9 text-slate-700">Pendapatan Debit Digital</td>
                <td className="px-4 py-2.5 text-right tabular-nums">{formatRupiah(calc.debitDigital)}</td>
                <td className="px-6 py-2.5 text-slate-500">Otomatis dari Kas Harian (=W100)</td>
                <td className="no-print" />
              </tr>
              <tr>
                <td className="px-6 py-2.5 pl-9 text-slate-700">Pendapatan Cash FC</td>
                <td className="px-4 py-2.5 text-right tabular-nums">{formatRupiah(calc.cashFc)}</td>
                <td className="px-6 py-2.5 text-slate-500">Otomatis dari Kas Harian (=X100)</td>
                <td className="no-print" />
              </tr>
              <tr>
                <td className="px-6 py-2.5 pl-9 text-slate-700">Pendapatan Debit FC</td>
                <td className="px-4 py-2.5 text-right tabular-nums">{formatRupiah(calc.debitFc)}</td>
                <td className="px-6 py-2.5 text-slate-500">Otomatis dari Kas Harian (=Y100)</td>
                <td className="no-print" />
              </tr>
              <tr className="bg-blue-50/50 font-semibold text-slate-900">
                <td className="px-6 py-3">Total Pendapatan Kotor</td>
                <td className="px-4 py-3 text-right tabular-nums">{formatRupiah(calc.totalPendapatan)}</td>
                <td className="px-6 py-3 text-slate-500 font-normal">SUM(AU5:AU8)</td>
                <td className="no-print" />
              </tr>

              {/* HPP */}
              <tr className="bg-slate-50/70">
                <td colSpan={4} className="px-6 py-2.5 font-bold text-slate-900">Harga Pokok Penjualan (HPP)</td>
              </tr>
              <tr>
                <td className="px-6 py-2.5 pl-9 text-slate-700">Pembelian Tinta, Bahan Digital Printing</td>
                <td className="px-4 py-2.5 text-right tabular-nums">{formatRupiah(calc.hppBahan)}</td>
                <td className="px-6 py-2.5 text-slate-500">Otomatis dari Pembelian Bahan (=AG100)</td>
                <td className="no-print" />
              </tr>
              <tr>
                <td className="px-6 py-2.5 pl-9 text-slate-700">Pembelian ATK &amp; Kertas</td>
                <td className="px-4 py-2.5 text-right tabular-nums">{formatRupiah(calc.hppAtk)}</td>
                <td className="px-6 py-2.5 text-slate-500">Otomatis dari Pembelian ATK (=AN100)</td>
                <td className="no-print" />
              </tr>
              <tr className="font-semibold text-slate-900">
                <td className="px-6 py-2.5">Total HPP</td>
                <td className="px-4 py-2.5 text-right tabular-nums">{formatRupiah(calc.totalHpp)}</td>
                <td className="px-6 py-2.5 text-slate-500 font-normal">SUM(AU12:AU13)</td>
                <td className="no-print" />
              </tr>

              {/* LABA KOTOR */}
              <tr className="bg-slate-100/80 font-bold text-slate-900">
                <td className="px-6 py-3">Laba Kotor (Pendapatan - HPP)</td>
                <td className="px-4 py-3 text-right tabular-nums">{formatRupiah(calc.labaKotor)}</td>
                <td className="px-6 py-3 text-slate-500 font-normal">AU9 - AU14</td>
                <td className="no-print" />
              </tr>

              {/* BEBAN OPERASIONAL */}
              <tr className="bg-slate-50/70">
                <td colSpan={4} className="px-6 py-2.5 font-bold text-slate-900">
                  Beban Operasional (Pos Beban Tetap &amp; Operasional Harian)
                </td>
              </tr>

              {calc.resolvedBeban.map((b) => (
                <tr key={b.id} className="hover:bg-slate-50/60">
                  <td className="px-6 py-2 pl-9 text-slate-800">{b.komponen}</td>
                  <td className="px-4 py-2 text-right">
                    {b.isAutoLinked ? (
                      <span className="tabular-nums text-slate-900 font-medium">
                        {formatRupiah(b.effectiveJumlah)}
                      </span>
                    ) : (
                      <input
                        type="number"
                        min="0"
                        value={b.jumlah}
                        onChange={(e) => handleEditBeban(b.id, { jumlah: Number(e.target.value) })}
                        className="w-full max-w-[160px] ml-auto px-2.5 py-1 text-right tabular-nums border border-slate-300 rounded-md bg-white focus:outline-none focus:border-[#1E56A0]"
                      />
                    )}
                  </td>
                  <td className="px-6 py-2 text-slate-500">
                    {b.isAutoLinked ? (
                      <span>{b.keterangan}</span>
                    ) : (
                      <input
                        type="text"
                        value={b.keterangan}
                        onChange={(e) => handleEditBeban(b.id, { keterangan: e.target.value })}
                        placeholder="Catatan pos beban"
                        className="w-full px-2 py-1 border border-transparent hover:border-slate-200 focus:border-[#1E56A0] rounded text-slate-600 bg-transparent focus:bg-white focus:outline-none"
                      />
                    )}
                  </td>
                  <td className="no-print px-4 py-2 text-right">
                    {!b.isAutoLinked && (
                      <button
                        type="button"
                        onClick={() => handleDeleteBeban(b.id)}
                        className="p-1 text-red-700 hover:bg-red-50 rounded"
                        title="Hapus pos beban"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}

              <tr>
                <td className="px-6 py-2.5 pl-9 text-slate-700">Lain-lain (Operasional Harian / OUT)</td>
                <td className="px-4 py-2.5 text-right tabular-nums">{formatRupiah(calc.lainLainOut)}</td>
                <td className="px-6 py-2.5 text-slate-500">Otomatis dari Kas Harian (=Z100)</td>
                <td className="no-print" />
              </tr>

              <tr className="font-semibold text-slate-900 bg-slate-50">
                <td className="px-6 py-3">Total Beban</td>
                <td className="px-4 py-3 text-right tabular-nums">{formatRupiah(calc.totalBeban)}</td>
                <td className="px-6 py-3 text-slate-500 font-normal">SUM(AU19:AU31)</td>
                <td className="no-print" />
              </tr>

              {/* LABA BERSIH */}
              <tr className={calc.labaBersih >= 0 ? 'bg-emerald-50/80' : 'bg-red-50/80'}>
                <td className="px-6 py-4 text-sm font-bold text-slate-900">
                  Laba Bersih (Laba Kotor - Total Beban)
                </td>
                <td
                  className={`px-4 py-4 text-right text-base font-bold tabular-nums whitespace-nowrap ${
                    calc.labaBersih >= 0 ? 'text-emerald-800' : 'text-red-800'
                  }`}
                >
                  {formatRupiah(calc.labaBersih)}
                </td>
                <td className="px-6 py-4 text-slate-600">
                  {calc.labaBersih >= 0 ? 'Laba operasional positif' : 'Rugi / belum menutup beban tetap'}
                </td>
                <td className="no-print" />
              </tr>
            </tbody>
          </table>
        </div>

        {/* Add Custom Expense Row */}
        <form onSubmit={handleAddBeban} className="no-print px-6 py-4 border-t border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center text-xs">
          <input
            type="text"
            value={newKomponen}
            onChange={(e) => setNewKomponen(e.target.value)}
            placeholder="Tambah pos beban baru (contoh: Servis AC, BPJS)"
            className="flex-1 px-3 py-2 bg-white border border-slate-300 rounded-md"
          />
          <input
            type="number"
            min="0"
            value={newJumlah}
            onChange={(e) => setNewJumlah(Number(e.target.value))}
            placeholder="Nominal Rp"
            className="sm:w-40 px-3 py-2 bg-white border border-slate-300 rounded-md text-right"
          />
          <input
            type="text"
            value={newKet}
            onChange={(e) => setNewKet(e.target.value)}
            placeholder="Keterangan"
            className="sm:w-44 px-3 py-2 bg-white border border-slate-300 rounded-md"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 font-semibold text-white bg-[#1E56A0] hover:bg-[#163F77] rounded-md whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Tambah Pos
          </button>
        </form>
      </div>
    </div>
  );
};
