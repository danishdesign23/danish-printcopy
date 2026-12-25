import { useMemo, useState } from 'react';
import { FileDown, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { exportToCsv, formatRupiah } from '../../lib/formulas';
import type { HppItem } from '../../lib/types';

interface HppViewProps {
  variant: 'bahan' | 'atk';
  items: HppItem[];
  tglAwal: string;
  tglAkhir: string;
  onAdd: () => void;
  onEdit: (item: HppItem) => void;
  onDelete: (item: HppItem) => void;
}

export function HppView({
  variant,
  items,
  tglAwal,
  tglAkhir,
  onAdd,
  onEdit,
  onDelete,
}: HppViewProps) {
  const [search, setSearch] = useState('');
  const [onlyPeriod, setOnlyPeriod] = useState(false);

  const isBahan = variant === 'bahan';
  const title = isBahan ? 'HPP Bahan (Tinta & Media Cetak)' : 'HPP ATK (Alat Tulis Kantor)';
  const headerBg = isBahan ? 'bg-[#b45309]' : 'bg-[#7c2d12]';
  const btnBg = isBahan ? 'bg-amber-700 hover:bg-amber-800' : 'bg-[#7c2d12] hover:bg-[#63240e]';
  const csvName = isBahan ? 'hpp-bahan-danish-printcopy.csv' : 'hpp-atk-danish-printcopy.csv';

  const visibleItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items
      .filter((i) => {
        if (onlyPeriod && (i.tanggal < tglAwal || i.tanggal > tglAkhir)) return false;
        if (!q) return true;
        return (
          i.namaBarang.toLowerCase().includes(q) ||
          i.keterangan.toLowerCase().includes(q) ||
          i.tanggal.includes(q)
        );
      })
      .sort((a, b) => b.tanggal.localeCompare(a.tanggal));
  }, [items, search, onlyPeriod, tglAwal, tglAkhir]);

  const totalQty = visibleItems.reduce((s, i) => s + (i.jumlah || 0), 0);
  const totalAmount = visibleItems.reduce((s, i) => s + (i.total || 0), 0);

  const handleExport = () => {
    exportToCsv(
      csvName,
      ['TANGGAL', 'NAMA BARANG', 'JUMLAH', 'HARGA', 'TOTAL', 'KETERANGAN'],
      visibleItems.map((i) => [i.tanggal, i.namaBarang, i.jumlah, i.harga, i.total, i.keterangan])
    );
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Cari nama barang ${isBahan ? 'bahan' : 'ATK'}...`}
              className="w-full pl-9 pr-3 py-1.5 text-sm border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-700/20 focus:border-amber-700"
            />
          </div>
          <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={onlyPeriod}
              onChange={(e) => setOnlyPeriod(e.target.checked)}
              className="rounded border-slate-300 text-amber-700 focus:ring-amber-700"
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
          <button
            type="button"
            onClick={onAdd}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white rounded-md whitespace-nowrap transition-colors ${btnBg}`}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tambah {isBahan ? 'HPP Bahan' : 'HPP ATK'}</span>
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 px-1 text-xs text-slate-600">
        <span>{title}</span>
        <span aria-hidden="true">·</span>
        <span>
          Total Item: <strong className="font-mono text-slate-900">{visibleItems.length}</strong>
        </span>
        <span aria-hidden="true">·</span>
        <span>
          Total Pembelian:{' '}
          <strong className="font-mono tabular-nums text-slate-900">
            {formatRupiah(totalAmount)}
          </strong>
        </span>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        {visibleItems.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="text-sm font-medium text-slate-700">
              Belum ada pembelian {isBahan ? 'HPP Bahan' : 'HPP ATK'}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Total otomatis dihitung dengan rumus Jumlah × Harga dan langsung masuk ke Laba Rugi.
            </p>
            <button
              type="button"
              onClick={onAdd}
              className={`mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white rounded-md transition-colors ${btnBg}`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Catat Pembelian Pertama</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto sheet-scroll">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className={`${headerBg} text-white font-semibold`}>
                  <th className="py-2.5 px-4 whitespace-nowrap">TANGGAL</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">NAMA BARANG</th>
                  <th className="py-2.5 px-4 whitespace-nowrap text-right">JUMLAH</th>
                  <th className="py-2.5 px-4 whitespace-nowrap text-right">HARGA</th>
                  <th className="py-2.5 px-4 whitespace-nowrap text-right">TOTAL</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">KETERANGAN</th>
                  <th className="py-2.5 px-4 whitespace-nowrap text-center">AKSI</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleItems.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-2.5 px-4 font-mono text-slate-700 whitespace-nowrap">
                      {item.tanggal}
                    </td>
                    <td className="py-2.5 px-4 text-slate-900 font-medium whitespace-nowrap">
                      {item.namaBarang}
                    </td>
                    <td className="py-2.5 px-4 font-mono tabular-nums text-right text-slate-700 whitespace-nowrap">
                      {item.jumlah.toLocaleString('id-ID')}
                    </td>
                    <td className="py-2.5 px-4 font-mono tabular-nums text-right text-slate-700 whitespace-nowrap">
                      {formatRupiah(item.harga)}
                    </td>
                    <td className="py-2.5 px-4 font-mono tabular-nums text-right font-semibold text-slate-900 whitespace-nowrap">
                      {formatRupiah(item.total)}
                    </td>
                    <td className="py-2.5 px-4 text-slate-600 max-w-[240px] truncate">
                      {item.keterangan || '-'}
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => onEdit(item)}
                          title="Edit Item"
                          className="p-1 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded transition-colors"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(item)}
                          title="Hapus Item"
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
                  <td colSpan={2} className="py-2.5 px-4 text-right">
                    TOTAL
                  </td>
                  <td className="py-2.5 px-4 font-mono tabular-nums text-right">
                    {totalQty.toLocaleString('id-ID')}
                  </td>
                  <td className="py-2.5 px-4" />
                  <td className="py-2.5 px-4 font-mono tabular-nums text-right">
                    {formatRupiah(totalAmount)}
                  </td>
                  <td colSpan={2} />
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
