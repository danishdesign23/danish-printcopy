import { useMemo, useState, type FormEvent } from 'react';
import { CheckCircle2, ClipboardCheck, Trash2 } from 'lucide-react';
import { formatRupiah, getTodayIsoLocal } from '../../lib/formulas';
import type { CashEntry, DailyClosing, DailyClosingInput } from '../../lib/types';

interface DailyClosingPanelProps {
  entries: CashEntry[];
  closings: DailyClosing[];
  defaultCashierName?: string;
  onCreateClosing: (input: DailyClosingInput) => Promise<void>;
  onDeleteClosing: (closing: DailyClosing) => void;
}

export function DailyClosingPanel({
  entries,
  closings,
  defaultCashierName = 'Kasir',
  onCreateClosing,
  onDeleteClosing,
}: DailyClosingPanelProps) {
  const [tanggal, setTanggal] = useState(() => getTodayIsoLocal());
  const [modalAwalInput, setModalAwalInput] = useState('0');
  const [uangFisikInput, setUangFisikInput] = useState('0');
  const [namaKasir, setNamaKasir] = useState(defaultCashierName);
  const [catatan, setCatatan] = useState('');
  const [saving, setSaving] = useState(false);

  const systemCashForDate = useMemo(() => {
    const dayRows = entries.filter((c) => c.tanggal === tanggal);
    const cashIn = dayRows.reduce((s, c) => s + (c.cashDigital || 0) + (c.cashFc || 0), 0);
    const nonCashIn = dayRows.reduce((s, c) => s + (c.debitDigital || 0) + (c.debitFc || 0), 0);
    const cashOut = dayRows.reduce((s, c) => s + (c.out || 0), 0);
    return { cashIn, nonCashIn, cashOut, count: dayRows.length };
  }, [entries, tanggal]);

  const modalAwal = Math.max(0, Math.round(Number(modalAwalInput) || 0));
  const uangFisik = Math.max(0, Math.round(Number(uangFisikInput) || 0));
  const saldoEkspektasi =
    modalAwal + systemCashForDate.cashIn - systemCashForDate.cashOut;
  const selisih = uangFisik - saldoEkspektasi;

  const sortedClosings = useMemo(
    () => [...closings].sort((a, b) => b.tanggal.localeCompare(a.tanggal)),
    [closings]
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onCreateClosing({
        tanggal,
        modalAwal,
        kasMasukTunaiSistem: systemCashForDate.cashIn,
        kasKeluarSistem: systemCashForDate.cashOut,
        uangFisik,
        namaKasir: namaKasir.trim() || 'Kasir',
        catatan: catatan.trim(),
      });
      setCatatan('');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Form Rekonsiliasi */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-5 space-y-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Form Tutup Buku &amp; Rekonsiliasi Laci Kasir
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Bandingkan uang tunai fisik di laci dengan perhitungan otomatis dari Kas Harian (tunai).
              </p>
            </div>
            <ClipboardCheck className="w-5 h-5 text-teal-700 shrink-0" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Tanggal</label>
              <input
                type="date"
                required
                value={tanggal}
                onChange={(e) => setTanggal(e.target.value)}
                className="w-full px-3 py-1.5 text-sm font-mono tabular-nums border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Nama Kasir</label>
              <input
                type="text"
                required
                maxLength={120}
                value={namaKasir}
                onChange={(e) => setNamaKasir(e.target.value)}
                placeholder="Nama kasir / operator"
                className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Modal Awal Laci (Rp)
              </label>
              <input
                type="number"
                min="0"
                required
                value={modalAwalInput}
                onChange={(e) => setModalAwalInput(e.target.value)}
                className="w-full px-3 py-1.5 text-sm font-mono tabular-nums border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Uang Tunai Fisik Dihitung (Rp)
              </label>
              <input
                type="number"
                min="0"
                required
                value={uangFisikInput}
                onChange={(e) => setUangFisikInput(e.target.value)}
                className="w-full px-3 py-1.5 text-sm font-mono tabular-nums border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Catatan Shift / Selisih (Opsional)
            </label>
            <input
              type="text"
              maxLength={400}
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              placeholder="Contoh: Uang kembalian pas, transfer masuk sudah dicek mutasi."
              className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
            />
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-teal-700 rounded-md hover:bg-teal-800 disabled:opacity-60 transition-colors"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{saving ? 'Menyimpan...' : 'Simpan Tutup Buku'}</span>
            </button>
          </div>
        </form>

        {/* Live Calculation Summary */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">
            Ringkasan Hitung ({tanggal})
          </h3>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-600">Modal Awal Laci</span>
              <span className="font-mono tabular-nums font-medium text-slate-900">
                {formatRupiah(modalAwal)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">
                Kas Masuk Tunai (Digital + FC)
              </span>
              <span className="font-mono tabular-nums font-medium text-teal-700">
                + {formatRupiah(systemCashForDate.cashIn)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Kas Keluar Operasional (OUT)</span>
              <span className="font-mono tabular-nums font-medium text-red-700">
                - {formatRupiah(systemCashForDate.cashOut)}
              </span>
            </div>
            <div className="flex justify-between text-[11px] text-slate-500 pt-1 border-t border-dashed border-slate-200">
              <span>Info: Non-Tunai / Debit / QRIS</span>
              <span className="font-mono tabular-nums">
                {formatRupiah(systemCashForDate.nonCashIn)}
              </span>
            </div>
            <div className="flex justify-between pt-2 border-t border-slate-200 text-sm font-semibold">
              <span className="text-slate-900">Saldo Seharusnya di Laci</span>
              <span className="font-mono tabular-nums text-slate-900">
                {formatRupiah(saldoEkspektasi)}
              </span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-600">Uang Tunai Fisik</span>
              <span className="font-mono tabular-nums font-semibold text-slate-900">
                {formatRupiah(uangFisik)}
              </span>
            </div>
          </div>

          <div
            className={`rounded-md border p-3 flex items-center justify-between ${
              selisih === 0
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : selisih > 0
                  ? 'bg-amber-50 border-amber-200 text-amber-800'
                  : 'bg-red-50 border-red-200 text-red-800'
            }`}
          >
            <div>
              <p className="text-[11px] font-semibold">
                {selisih === 0 ? 'Kas Klop (Sesuai)' : selisih > 0 ? 'Kas Lebih' : 'Kas Kurang'}
              </p>
              <p className="text-[10.5px] opacity-80">
                {systemCashForDate.count} baris kas tercatat pada tanggal ini
              </p>
            </div>
            <p className="font-mono tabular-nums text-base font-bold">
              {selisih > 0 ? '+' : ''}
              {formatRupiah(selisih)}
            </p>
          </div>
        </div>
      </div>

      {/* History Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Riwayat Tutup Buku Harian</h3>
            <p className="text-xs text-slate-500">
              Catatan audit rekonsiliasi laci kasir yang telah disimpan.
            </p>
          </div>
          <span className="font-mono tabular-nums text-xs text-slate-500">
            {sortedClosings.length} catatan
          </span>
        </div>

        {sortedClosings.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-slate-700">Belum ada riwayat tutup buku</p>
            <p className="text-xs text-slate-500 mt-1">
              Isi form di atas di akhir shift untuk merekam hasil hitungan uang fisik harian.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto sheet-scroll">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#0f766e] text-white font-semibold">
                  <th className="py-2.5 px-4 whitespace-nowrap">TANGGAL</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">KASIR</th>
                  <th className="py-2.5 px-3 whitespace-nowrap text-right">MODAL AWAL</th>
                  <th className="py-2.5 px-3 whitespace-nowrap text-right">TUNAI MASUK</th>
                  <th className="py-2.5 px-3 whitespace-nowrap text-right">OUT</th>
                  <th className="py-2.5 px-3 whitespace-nowrap text-right">EKSPEKTASI</th>
                  <th className="py-2.5 px-3 whitespace-nowrap text-right">FISIK</th>
                  <th className="py-2.5 px-3 whitespace-nowrap text-right">SELISIH</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">CATATAN</th>
                  <th className="py-2.5 px-3 whitespace-nowrap text-center">AKSI</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sortedClosings.map((cls) => (
                  <tr key={cls.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-4 font-mono text-slate-800 whitespace-nowrap">
                      {cls.tanggal}
                    </td>
                    <td className="py-2.5 px-3 text-slate-800 font-medium whitespace-nowrap">
                      {cls.namaKasir}
                    </td>
                    <td className="py-2.5 px-3 font-mono tabular-nums text-right text-slate-700 whitespace-nowrap">
                      {formatRupiah(cls.modalAwal)}
                    </td>
                    <td className="py-2.5 px-3 font-mono tabular-nums text-right text-teal-700 whitespace-nowrap">
                      {formatRupiah(cls.kasMasukTunaiSistem)}
                    </td>
                    <td className="py-2.5 px-3 font-mono tabular-nums text-right text-red-700 whitespace-nowrap">
                      {formatRupiah(cls.kasKeluarSistem)}
                    </td>
                    <td className="py-2.5 px-3 font-mono tabular-nums text-right text-slate-800 whitespace-nowrap">
                      {formatRupiah(cls.saldoEkspektasi)}
                    </td>
                    <td className="py-2.5 px-3 font-mono tabular-nums text-right font-semibold text-slate-900 whitespace-nowrap">
                      {formatRupiah(cls.uangFisik)}
                    </td>
                    <td
                      className={`py-2.5 px-3 font-mono tabular-nums text-right font-semibold whitespace-nowrap ${
                        cls.selisih === 0
                          ? 'text-emerald-700'
                          : cls.selisih > 0
                            ? 'text-amber-700'
                            : 'text-red-700'
                      }`}
                    >
                      {cls.selisih > 0 ? '+' : ''}
                      {formatRupiah(cls.selisih)}
                    </td>
                    <td
                      className="py-2.5 px-3 text-slate-600 max-w-[200px] truncate"
                      title={cls.catatan}
                    >
                      {cls.catatan || '-'}
                    </td>
                    <td className="py-2.5 px-3 text-center whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onDeleteClosing(cls)}
                        title="Hapus Catatan Tutup Buku"
                        className="p-1 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
