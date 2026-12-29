import React, { useMemo, useState } from 'react';
import { FileSpreadsheet, Plus, Trash2, X } from 'lucide-react';
import { KasHarianItem } from '../types/bookkeeping';
import { formatDateId, formatRupiah } from '../data/initialData';
import { exportKasHarianCsv } from '../utils/exportCsv';

interface KasHarianViewProps {
  items: KasHarianItem[];
  monthKey: string;
  monthLabel: string;
  onAddItems: (rows: KasHarianItem[]) => void;
  onDeleteItem: (id: string) => void;
}

interface OutLine {
  tempId: string;
  nominal: number;
  keterangan: string;
}

export const KasHarianView: React.FC<KasHarianViewProps> = ({
  items,
  monthKey,
  monthLabel,
  onAddItems,
  onDeleteItem,
}) => {
  const defaultDate = `${monthKey}-01` > new Date().toISOString().slice(0, 10)
    ? `${monthKey}-01`
    : new Date().toISOString().slice(0, 10);

  const [tanggal, setTanggal] = useState(defaultDate);
  const [cashDigital, setCashDigital] = useState(0);
  const [debitDigital, setDebitDigital] = useState(0);
  const [cashFc, setCashFc] = useState(0);
  const [debitFc, setDebitFc] = useState(0);
  const [catatanUtama, setCatatanUtama] = useState('');
  const [outLines, setOutLines] = useState<OutLine[]>([
    { tempId: 'out-1', nominal: 0, keterangan: '' },
  ]);

  const totals = useMemo(() => {
    const cd = items.reduce((s, x) => s + x.cashDigital, 0);
    const dd = items.reduce((s, x) => s + x.debitDigital, 0);
    const cf = items.reduce((s, x) => s + x.cashFc, 0);
    const df = items.reduce((s, x) => s + x.debitFc, 0);
    const out = items.reduce((s, x) => s + x.out, 0);
    return { cd, dd, cf, df, out, totalMasuk: cd + dd + cf + df, saldo: cd + dd + cf + df - out };
  }, [items]);

  const totalDraftOut = outLines.reduce((s, l) => s + (Number(l.nominal) || 0), 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const startRow = items.length > 0 ? Math.max(...items.map((x) => x.sheetRow || 3)) + 1 : 4;
    const validOuts = outLines.filter((l) => l.nominal > 0 || l.keterangan.trim());

    const newRows: KasHarianItem[] = [];
    if (cashDigital > 0 || debitDigital > 0 || cashFc > 0 || debitFc > 0 || validOuts.length === 0) {
      const firstOut = validOuts[0];
      newRows.push({
        id: `kas-${Date.now()}-0`,
        sheetRow: startRow,
        tanggal,
        cashDigital: Number(cashDigital) || 0,
        debitDigital: Number(debitDigital) || 0,
        cashFc: Number(cashFc) || 0,
        debitFc: Number(debitFc) || 0,
        out: firstOut ? Number(firstOut.nominal) || 0 : 0,
        keterangan: [catatanUtama, firstOut?.keterangan].filter(Boolean).join(' · ') || 'Pemasukan kas harian',
      });
      validOuts.slice(1).forEach((o, idx) => {
        newRows.push({
          id: `kas-${Date.now()}-${idx + 1}`,
          sheetRow: startRow + idx + 1,
          tanggal,
          cashDigital: 0,
          debitDigital: 0,
          cashFc: 0,
          debitFc: 0,
          out: Number(o.nominal) || 0,
          keterangan: o.keterangan || 'Pengeluaran operasional',
        });
      });
    } else {
      validOuts.forEach((o, idx) => {
        newRows.push({
          id: `kas-${Date.now()}-${idx}`,
          sheetRow: startRow + idx,
          tanggal,
          cashDigital: 0,
          debitDigital: 0,
          cashFc: 0,
          debitFc: 0,
          out: Number(o.nominal) || 0,
          keterangan: o.keterangan || catatanUtama || 'Pengeluaran operasional',
        });
      });
    }

    onAddItems(newRows);
    setCashDigital(0);
    setDebitDigital(0);
    setCashFc(0);
    setDebitFc(0);
    setCatatanUtama('');
    setOutLines([{ tempId: `out-${Date.now()}`, nominal: 0, keterangan: '' }]);
  };

  return (
    <div className="space-y-5">
      {/* KPI Totals Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="bg-white border border-[#E2E6EC] rounded-xl p-4">
          <div className="text-[11px] text-slate-500">Cash Digital</div>
          <div className="text-base font-bold text-slate-900 mt-1 tabular-nums">{formatRupiah(totals.cd)}</div>
        </div>
        <div className="bg-white border border-[#E2E6EC] rounded-xl p-4">
          <div className="text-[11px] text-slate-500">Debit Digital</div>
          <div className="text-base font-bold text-slate-900 mt-1 tabular-nums">{formatRupiah(totals.dd)}</div>
        </div>
        <div className="bg-white border border-[#E2E6EC] rounded-xl p-4">
          <div className="text-[11px] text-slate-500">Cash Fotocopy</div>
          <div className="text-base font-bold text-slate-900 mt-1 tabular-nums">{formatRupiah(totals.cf)}</div>
        </div>
        <div className="bg-white border border-[#E2E6EC] rounded-xl p-4">
          <div className="text-[11px] text-slate-500">Debit Fotocopy</div>
          <div className="text-base font-bold text-slate-900 mt-1 tabular-nums">{formatRupiah(totals.df)}</div>
        </div>
        <div className="bg-white border border-[#E2E6EC] rounded-xl p-4 col-span-2 lg:col-span-1">
          <div className="text-[11px] text-slate-500">Saldo Bersih Kas</div>
          <div className={`text-base font-bold mt-1 tabular-nums ${totals.saldo >= 0 ? 'text-emerald-700' : 'text-red-700'}`}>
            {formatRupiah(totals.saldo)}
          </div>
        </div>
      </div>

      {/* Input Kas Harian + Multi-item Pengeluaran */}
      <form onSubmit={handleSubmit} className="bg-white border border-[#E2E6EC] rounded-xl p-5 space-y-4">
        <div>
          <h3 className="text-sm font-bold text-slate-900">Catat Kas Harian &amp; Pengeluaran Operasional</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Terintegrasi langsung ke blok kolom U–AA dan menarik otomatis ke Laporan Laba Rugi.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Tanggal</label>
            <input
              type="date"
              required
              value={tanggal}
              onChange={(e) => setTanggal(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-md"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Cash Digital</label>
            <input
              type="number"
              min="0"
              value={cashDigital}
              onChange={(e) => setCashDigital(Number(e.target.value))}
              className="w-full px-3 py-2 border border-slate-300 rounded-md text-right"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Debit Digital</label>
            <input
              type="number"
              min="0"
              value={debitDigital}
              onChange={(e) => setDebitDigital(Number(e.target.value))}
              className="w-full px-3 py-2 border border-slate-300 rounded-md text-right"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Cash Fotocopy</label>
            <input
              type="number"
              min="0"
              value={cashFc}
              onChange={(e) => setCashFc(Number(e.target.value))}
              className="w-full px-3 py-2 border border-slate-300 rounded-md text-right"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Debit Fotocopy</label>
            <input
              type="number"
              min="0"
              value={debitFc}
              onChange={(e) => setDebitFc(Number(e.target.value))}
              className="w-full px-3 py-2 border border-slate-300 rounded-md text-right"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Catatan Pemasukan</label>
            <input
              type="text"
              value={catatanUtama}
              onChange={(e) => setCatatanUtama(e.target.value)}
              placeholder="Shift pagi / sore"
              className="w-full px-3 py-2 border border-slate-300 rounded-md"
            />
          </div>
        </div>

        {/* Multi-item Pengeluaran (OUT) */}
        <div className="pt-3 border-t border-slate-200 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="text-xs font-bold text-slate-800">Rincian Pengeluaran Operasional (OUT)</div>
            <button
              type="button"
              onClick={() =>
                setOutLines((prev) => [
                  ...prev,
                  { tempId: `out-${Date.now()}-${prev.length}`, nominal: 0, keterangan: '' },
                ])
              }
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E56A0] hover:underline"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah Item Pengeluaran
            </button>
          </div>

          <div className="space-y-2">
            {outLines.map((line, idx) => (
              <div key={line.tempId} className="flex flex-col sm:flex-row gap-2 text-xs">
                <input
                  type="text"
                  value={line.keterangan}
                  onChange={(e) =>
                    setOutLines((prev) =>
                      prev.map((x) => (x.tempId === line.tempId ? { ...x, keterangan: e.target.value } : x))
                    )
                  }
                  placeholder={`Keterangan pengeluaran ${idx + 1} (contoh: BBM kurir, konsumsi, lakban)`}
                  className="flex-1 px-3 py-2 border border-slate-300 rounded-md"
                />
                <input
                  type="number"
                  min="0"
                  value={line.nominal}
                  onChange={(e) =>
                    setOutLines((prev) =>
                      prev.map((x) => (x.tempId === line.tempId ? { ...x, nominal: Number(e.target.value) } : x))
                    )
                  }
                  placeholder="Nominal Rp"
                  className="sm:w-44 px-3 py-2 border border-slate-300 rounded-md text-right"
                />
                {outLines.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setOutLines((prev) => prev.filter((x) => x.tempId !== line.tempId))}
                    className="p-2 text-red-700 hover:bg-red-50 rounded-md self-end sm:self-center"
                    aria-label="Hapus item pengeluaran"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
          <div className="text-xs text-slate-600">
            Total Pengeluaran baru:{' '}
            <span className="font-semibold text-red-700 tabular-nums">{formatRupiah(totalDraftOut)}</span>
          </div>
          <button
            type="submit"
            className="px-5 py-2 text-xs font-semibold text-white bg-[#1E56A0] hover:bg-[#163F77] rounded-lg"
          >
            Simpan Kas Harian
          </button>
        </div>
      </form>

      {/* Kas Harian Table */}
      <div className="bg-white border border-[#E2E6EC] rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2 bg-slate-50/50">
          <div className="text-xs font-bold text-slate-800">
            Riwayat Kas Harian ({items.length} baris)
          </div>
          <button
            type="button"
            disabled={items.length === 0}
            onClick={() => exportKasHarianCsv(items, monthLabel)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 disabled:opacity-50 rounded-lg whitespace-nowrap"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Ekspor CSV
          </button>
        </div>
        <div className="overflow-x-auto thin-scroll">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <th className="px-4 py-3 text-left font-semibold whitespace-nowrap">Tanggal</th>
                <th className="px-3 py-3 text-right font-semibold whitespace-nowrap">Cash Digital</th>
                <th className="px-3 py-3 text-right font-semibold whitespace-nowrap">Debit Digital</th>
                <th className="px-3 py-3 text-right font-semibold whitespace-nowrap">Cash FC</th>
                <th className="px-3 py-3 text-right font-semibold whitespace-nowrap">Debit FC</th>
                <th className="px-3 py-3 text-right font-semibold whitespace-nowrap">OUT</th>
                <th className="px-3 py-3 text-left font-semibold">Keterangan</th>
                <th className="px-4 py-3 text-right font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-slate-500">
                    Belum ada catatan kas harian bulan ini.
                  </td>
                </tr>
              ) : (
                items.map((k) => (
                  <tr key={k.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 whitespace-nowrap tabular-nums">{formatDateId(k.tanggal)}</td>
                    <td className="px-3 py-3 text-right tabular-nums whitespace-nowrap">{formatRupiah(k.cashDigital)}</td>
                    <td className="px-3 py-3 text-right tabular-nums whitespace-nowrap">{formatRupiah(k.debitDigital)}</td>
                    <td className="px-3 py-3 text-right tabular-nums whitespace-nowrap">{formatRupiah(k.cashFc)}</td>
                    <td className="px-3 py-3 text-right tabular-nums whitespace-nowrap">{formatRupiah(k.debitFc)}</td>
                    <td className="px-3 py-3 text-right font-semibold text-red-700 tabular-nums whitespace-nowrap">
                      {formatRupiah(k.out)}
                    </td>
                    <td className="px-3 py-3 text-slate-700">
                      <div>{k.keterangan}</div>
                      {k.linkedNota && (
                        <div className="text-[10px] font-medium text-[#1E56A0] mt-0.5 tabular-nums">
                          {k.linkedType === 'pelunasan' ? 'Otomatis pelunasan' : 'Otomatis dari'} nota {k.linkedNota}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => onDeleteItem(k.id)}
                        className="p-1.5 text-red-700 hover:bg-red-50 rounded-md"
                        title="Hapus baris kas"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            {items.length > 0 && (
              <tfoot>
                <tr className="bg-slate-50 border-t border-slate-200 font-semibold text-slate-900">
                  <td className="px-4 py-3">TOTAL</td>
                  <td className="px-3 py-3 text-right tabular-nums">{formatRupiah(totals.cd)}</td>
                  <td className="px-3 py-3 text-right tabular-nums">{formatRupiah(totals.dd)}</td>
                  <td className="px-3 py-3 text-right tabular-nums">{formatRupiah(totals.cf)}</td>
                  <td className="px-3 py-3 text-right tabular-nums">{formatRupiah(totals.df)}</td>
                  <td className="px-3 py-3 text-right text-red-700 tabular-nums">{formatRupiah(totals.out)}</td>
                  <td colSpan={2} className="px-3 py-3 text-xs text-slate-600">
                    Total Masuk: <span className="font-bold text-slate-900">{formatRupiah(totals.totalMasuk)}</span>
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>
    </div>
  );
};
