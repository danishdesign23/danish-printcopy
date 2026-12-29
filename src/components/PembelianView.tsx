import React, { useMemo, useState } from 'react';
import { AlertTriangle, FileSpreadsheet, Plus, Trash2 } from 'lucide-react';
import { PembelianItem, StokBahanItem } from '../types/bookkeeping';
import { formatDateId, formatRupiah } from '../data/initialData';
import { exportPembelianCsv } from '../utils/exportCsv';

interface PembelianViewProps {
  mode: 'atk' | 'bahan';
  items: PembelianItem[];
  stok: StokBahanItem[];
  monthKey: string;
  monthLabel: string;
  onAddItems: (items: PembelianItem[]) => void;
  onDeleteItem: (id: string) => void;
}

interface PurchaseLineDraft {
  tempId: string;
  namaBarang: string;
  jumlah: number;
  satuan: string;
  harga: number;
}

export const PembelianView: React.FC<PembelianViewProps> = ({
  mode,
  items,
  stok,
  monthKey,
  monthLabel,
  onAddItems,
  onDeleteItem,
}) => {
  const isBahan = mode === 'bahan';
  const defaultSatuan = isBahan ? 'Roll' : 'Rim';
  const defaultDate = `${monthKey}-01` > new Date().toISOString().slice(0, 10)
    ? `${monthKey}-01`
    : new Date().toISOString().slice(0, 10);

  const createEmptyLine = (suffix = 0): PurchaseLineDraft => ({
    tempId: `${mode}-line-${Date.now()}-${suffix}-${Math.random().toString(36).slice(2, 6)}`,
    namaBarang: '',
    jumlah: 1,
    satuan: defaultSatuan,
    harga: 0,
  });

  const relevantStok = useMemo(() => {
    return stok.filter((s) =>
      isBahan
        ? s.kategori === 'Bahan Digital Printing' || s.kategori === 'Tinta & Toner'
        : s.kategori === 'ATK' || s.kategori === 'Kertas'
    );
  }, [stok, isBahan]);

  const lowStockRelevant = useMemo(
    () => relevantStok.filter((s) => s.stokSaatIni <= s.stokMinimum),
    [relevantStok]
  );

  const [header, setHeader] = useState({
    tanggal: defaultDate,
    supplier: '',
    keterangan: '',
  });
  const [lines, setLines] = useState<PurchaseLineDraft[]>([createEmptyLine(0)]);

  const updateLine = (tempId: string, patch: Partial<PurchaseLineDraft>) => {
    setLines((prev) =>
      prev.map((line) => (line.tempId === tempId ? { ...line, ...patch } : line))
    );
  };

  const handleSelectStokPreset = (tempId: string, nama: string) => {
    const found = relevantStok.find((s) => s.namaBahan === nama);
    if (found) {
      updateLine(tempId, {
        namaBarang: found.namaBahan,
        satuan: found.satuan,
        harga: found.hargaBeliTerakhir,
      });
      if (!header.supplier.trim() && found.supplierUtama) {
        setHeader((h) => ({ ...h, supplier: found.supplierUtama }));
      }
    } else {
      updateLine(tempId, { namaBarang: nama });
    }
  };

  const handleAddLine = () => {
    setLines((prev) => [...prev, createEmptyLine(prev.length)]);
  };

  const handleRemoveLine = (tempId: string) => {
    setLines((prev) => (prev.length > 1 ? prev.filter((l) => l.tempId !== tempId) : prev));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validLines = lines.filter((l) => l.namaBarang.trim() && Number(l.jumlah) > 0);
    if (validLines.length === 0) return;

    const baseRow = items.length > 0 ? Math.max(...items.map((x) => x.sheetRow || 3)) + 1 : 4;
    const timestamp = Date.now();
    const newItems: PembelianItem[] = validLines.map((line, idx) => {
      const qty = Number(line.jumlah) || 1;
      const harga = Number(line.harga) || 0;
      return {
        id: `${mode}-${timestamp}-${idx}`,
        sheetRow: baseRow + idx,
        tanggal: header.tanggal,
        namaBarang: line.namaBarang.trim(),
        supplier: header.supplier.trim(),
        jumlah: qty,
        satuan: line.satuan.trim() || 'Pcs',
        harga,
        total: qty * harga,
        keterangan: header.keterangan.trim(),
      };
    });

    onAddItems(newItems);
    setHeader({
      tanggal: defaultDate,
      supplier: '',
      keterangan: '',
    });
    setLines([createEmptyLine(0)]);
  };

  const draftTotal = lines.reduce(
    (sum, l) => sum + (Number(l.jumlah) || 0) * (Number(l.harga) || 0),
    0
  );
  const totalBelanja = items.reduce((s, x) => s + x.total, 0);
  const totalQty = items.reduce((s, x) => s + x.jumlah, 0);

  return (
    <div className="space-y-5">
      {/* Low stock notification for this category */}
      {lowStockRelevant.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs text-amber-900">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold">
                {lowStockRelevant.length} item {isBahan ? 'bahan & tinta' : 'kertas & ATK'} di bawah batas stok minimum
              </div>
              <div className="text-amber-800 mt-0.5">
                {lowStockRelevant.map((x) => `${x.namaBahan} (${x.stokSaatIni}/${x.stokMinimum} ${x.satuan})`).join(' · ')}
              </div>
            </div>
          </div>
          <span className="text-[11px] font-medium text-amber-800 shrink-0">
            Otomatis restok saat disimpan
          </span>
        </div>
      )}

      {/* Purchase Input Form */}
      <form onSubmit={handleSubmit} className="bg-white border border-[#E2E6EC] rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              {isBahan ? 'Catat Pembelian Tinta & Bahan Digital Printing' : 'Catat Pembelian Kertas & ATK'}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Terpetakan ke kolom {isBahan ? 'AC–AH' : 'AJ–AO'} Google Sheet, memperbarui stok inventaris, dan masuk ke HPP Laporan Laba Rugi.
            </p>
          </div>
          <div className="text-xs text-slate-600 tabular-nums shrink-0">
            Total HPP {isBahan ? 'Bahan' : 'ATK'} bulan ini:{' '}
            <span className="font-bold text-slate-900">{formatRupiah(totalBelanja)}</span>
          </div>
        </div>

        <datalist id={`stok-presets-${mode}`}>
          {relevantStok.map((s) => (
            <option key={s.id} value={s.namaBahan} />
          ))}
        </datalist>

        {/* Shared Invoice / Transaction Header */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Tanggal</label>
            <input
              type="date"
              required
              value={header.tanggal}
              onChange={(e) => setHeader({ ...header, tanggal: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-md"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Supplier</label>
            <input
              type="text"
              required={isBahan}
              value={header.supplier}
              onChange={(e) => setHeader({ ...header, supplier: e.target.value })}
              placeholder="Nama supplier / toko"
              className="w-full px-3 py-2 border border-slate-300 rounded-md"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block font-semibold text-slate-700 mb-1">Keterangan / No. Invoice</label>
            <input
              type="text"
              value={header.keterangan}
              onChange={(e) => setHeader({ ...header, keterangan: e.target.value })}
              placeholder="Keterangan / No. Invoice / Status pembayaran supplier"
              className="w-full px-3 py-2 border border-slate-300 rounded-md"
            />
          </div>
        </div>

        {/* Multi-Item Purchase Lines */}
        <div className="space-y-2.5 pt-2 border-t border-slate-100">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-semibold text-slate-700">
              Item Pembelian ({lines.length})
            </div>
            <button
              type="button"
              onClick={handleAddLine}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E56A0] hover:underline"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah Item Pembelian
            </button>
          </div>

          <div className="space-y-2">
            {lines.map((line, idx) => {
              const subtotal = (Number(line.jumlah) || 0) * (Number(line.harga) || 0);
              return (
                <div
                  key={line.tempId}
                  className="bg-slate-50 border border-slate-200 rounded-lg p-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 items-end text-xs"
                >
                  <div className="sm:col-span-2 lg:col-span-5">
                    <label className="block font-semibold text-slate-600 mb-1">
                      Nama Barang #{idx + 1}
                    </label>
                    <input
                      list={`stok-presets-${mode}`}
                      required
                      value={line.namaBarang}
                      onChange={(e) => handleSelectStokPreset(line.tempId, e.target.value)}
                      placeholder={isBahan ? 'Flexi 280gr / Tinta Allwin C4' : 'Kertas HVS A4 / Art Carton'}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md"
                    />
                  </div>
                  <div className="lg:col-span-3">
                    <label className="block font-semibold text-slate-600 mb-1">Jumlah &amp; Satuan</label>
                    <div className="flex gap-1.5">
                      <input
                        type="number"
                        min="1"
                        required
                        value={line.jumlah}
                        onChange={(e) => updateLine(line.tempId, { jumlah: Number(e.target.value) })}
                        className="w-20 px-2 py-2 bg-white border border-slate-300 rounded-md text-right tabular-nums"
                      />
                      <input
                        type="text"
                        value={line.satuan}
                        onChange={(e) => updateLine(line.tempId, { satuan: e.target.value })}
                        className="flex-1 min-w-0 px-2 py-2 bg-white border border-slate-300 rounded-md"
                      />
                    </div>
                  </div>
                  <div className="lg:col-span-2">
                    <label className="block font-semibold text-slate-600 mb-1">Harga Satuan (Rp)</label>
                    <input
                      type="number"
                      min="0"
                      required
                      value={line.harga}
                      onChange={(e) => updateLine(line.tempId, { harga: Number(e.target.value) })}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-right tabular-nums"
                    />
                  </div>
                  <div className="lg:col-span-2 flex items-end justify-between gap-2 pb-1">
                    <div className="min-w-0">
                      <div className="text-[11px] text-slate-500">Subtotal</div>
                      <div className="font-semibold text-slate-900 tabular-nums truncate">
                        {formatRupiah(subtotal)}
                      </div>
                    </div>
                    {lines.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveLine(line.tempId)}
                        className="p-1.5 text-red-700 hover:bg-red-100 rounded-md shrink-0"
                        title="Hapus baris item"
                        aria-label={`Hapus item pembelian #${idx + 1}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-end gap-3 pt-2 border-t border-slate-100">
          <span className="text-xs text-slate-600 tabular-nums">
            Total Pembelian ({lines.length} item):{' '}
            <span className="font-bold text-slate-900">{formatRupiah(draftTotal)}</span>
          </span>
          <button
            type="submit"
            className="px-4 py-2 text-xs font-semibold text-white bg-[#1E56A0] hover:bg-[#163F77] rounded-lg whitespace-nowrap"
          >
            Simpan Pembelian
          </button>
        </div>
      </form>

      {/* Purchase History Table */}
      <div className="bg-white border border-[#E2E6EC] rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2 bg-slate-50/50">
          <div className="text-xs font-bold text-slate-800">
            Riwayat Pembelian {isBahan ? 'Bahan Digital Printing' : 'ATK & Kertas'} ({items.length} baris)
          </div>
          <button
            type="button"
            disabled={items.length === 0}
            onClick={() => exportPembelianCsv(mode, items, monthLabel)}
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
                <th className="px-3 py-3 text-left font-semibold">Nama Barang</th>
                <th className="px-3 py-3 text-left font-semibold">Supplier</th>
                <th className="px-3 py-3 text-right font-semibold whitespace-nowrap">Jumlah</th>
                <th className="px-3 py-3 text-right font-semibold whitespace-nowrap">Harga Satuan</th>
                <th className="px-3 py-3 text-right font-semibold whitespace-nowrap">Total</th>
                <th className="px-3 py-3 text-left font-semibold">Keterangan</th>
                <th className="px-4 py-3 text-right font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-slate-500">
                    Belum ada catatan pembelian {isBahan ? 'bahan digital printing' : 'ATK & kertas'} pada bulan ini.
                  </td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 tabular-nums whitespace-nowrap">{formatDateId(item.tanggal)}</td>
                    <td className="px-3 py-3 font-medium text-slate-900">{item.namaBarang}</td>
                    <td className="px-3 py-3 text-slate-700 whitespace-nowrap">{item.supplier || '-'}</td>
                    <td className="px-3 py-3 text-right tabular-nums whitespace-nowrap">
                      {item.jumlah} {item.satuan}
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums whitespace-nowrap">{formatRupiah(item.harga)}</td>
                    <td className="px-3 py-3 text-right font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                      {formatRupiah(item.total)}
                    </td>
                    <td className="px-3 py-3 text-slate-600">{item.keterangan || '-'}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => onDeleteItem(item.id)}
                        className="p-1.5 text-red-700 hover:bg-red-50 rounded-md"
                        title="Hapus catatan pembelian"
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
                  <td colSpan={3} className="px-4 py-3">TOTAL</td>
                  <td className="px-3 py-3 text-right tabular-nums">{totalQty}</td>
                  <td />
                  <td className="px-3 py-3 text-right tabular-nums">{formatRupiah(totalBelanja)}</td>
                  <td colSpan={2} />
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>
    </div>
  );
};
