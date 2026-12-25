import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CloudUpload,
  FileDown,
  Minus,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { exportToCsv, formatRupiah } from '../../lib/formulas';
import type { InventoryItem } from '../../lib/types';

interface InventoryViewProps {
  items: InventoryItem[];
  isCustomized: boolean;
  savingDefaults: boolean;
  onSaveDefaultsToCloud: () => void;
  onAddItem: () => void;
  onEditItem: (item: InventoryItem) => void;
  onDeleteItem: (item: InventoryItem) => void;
  onQuickAdjustStock: (item: InventoryItem, delta: number) => void;
}

export function InventoryView({
  items,
  isCustomized,
  savingDefaults,
  onSaveDefaultsToCloud,
  onAddItem,
  onEditItem,
  onDeleteItem,
  onQuickAdjustStock,
}: InventoryViewProps) {
  const [search, setSearch] = useState('');
  const [onlyLow, setOnlyLow] = useState(false);

  const lowStockItems = useMemo(
    () => items.filter((i) => i.stokSaatIni <= i.stokMinimum),
    [items]
  );

  const visibleItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items
      .filter((i) => {
        if (onlyLow && i.stokSaatIni > i.stokMinimum) return false;
        if (!q) return true;
        return (
          i.namaBahan.toLowerCase().includes(q) ||
          i.supplier.toLowerCase().includes(q) ||
          i.keterangan.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const aLow = a.stokSaatIni <= a.stokMinimum ? 0 : 1;
        const bLow = b.stokSaatIni <= b.stokMinimum ? 0 : 1;
        if (aLow !== bLow) return aLow - bLow;
        return a.namaBahan.localeCompare(b.namaBahan);
      });
  }, [items, search, onlyLow]);

  const totalInventoryValue = useMemo(
    () => items.reduce((s, i) => s + (i.stokSaatIni || 0) * (i.hargaSatuan || 0), 0),
    [items]
  );

  const outOfStockCount = useMemo(
    () => items.filter((i) => i.stokSaatIni <= 0).length,
    [items]
  );

  const handleExport = () => {
    exportToCsv(
      'stok-bahan-danish-printcopy.csv',
      ['NAMA BAHAN', 'SATUAN', 'STOK SAAT INI', 'STOK MINIMUM', 'STATUS', 'HARGA SATUAN', 'NILAI STOK', 'SUPPLIER', 'KETERANGAN'],
      visibleItems.map((i) => [
        i.namaBahan,
        i.satuan,
        i.stokSaatIni,
        i.stokMinimum,
        i.stokSaatIni <= 0 ? 'Habis' : i.stokSaatIni <= i.stokMinimum ? 'Menipis' : 'Aman',
        i.hargaSatuan,
        Math.round(i.stokSaatIni * i.hargaSatuan),
        i.supplier,
        i.keterangan,
      ])
    );
  };

  return (
    <div className="space-y-4">
      {lowStockItems.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div className="text-xs">
              <p className="font-semibold text-amber-800">
                Peringatan Stok Minimum ({lowStockItems.length} bahan perlu segera di-restock)
              </p>
              <p className="text-amber-700 mt-0.5">
                {lowStockItems.map((i) => `${i.namaBahan} (${i.stokSaatIni} ${i.satuan})`).join(', ')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setOnlyLow((v) => !v)}
            className="px-3 py-1.5 text-xs font-medium text-amber-800 bg-white border border-amber-200 rounded-md hover:bg-amber-50 whitespace-nowrap shrink-0"
          >
            {onlyLow ? 'Tampilkan Semua' : 'Filter Stok Menipis'}
          </button>
        </div>
      )}

      {/* Summary KPI strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <p className="text-xs text-slate-500">Total Item Bahan Terpantau</p>
          <p className="mt-1.5 text-xl font-semibold font-mono tabular-nums text-slate-900">
            {items.length} jenis
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <p className="text-xs text-slate-500">Perlu Restock / Habis</p>
          <p
            className={`mt-1.5 text-xl font-semibold font-mono tabular-nums ${
              lowStockItems.length > 0 ? 'text-amber-700' : 'text-emerald-700'
            }`}
          >
            {lowStockItems.length} item{' '}
            {outOfStockCount > 0 && (
              <span className="text-xs font-normal text-red-700">({outOfStockCount} habis)</span>
            )}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <p className="text-xs text-slate-500">Estimasi Nilai Persediaan</p>
          <p className="mt-1.5 text-xl font-semibold font-mono tabular-nums text-blue-900">
            {formatRupiah(totalInventoryValue)}
          </p>
        </div>
      </div>

      {/* Toolbar */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari bahan, supplier..."
              className="w-full pl-9 pr-3 py-1.5 text-sm border border-slate-200 rounded-md"
            />
          </div>
          <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={onlyLow}
              onChange={(e) => setOnlyLow(e.target.checked)}
              className="rounded border-slate-300 text-amber-700 focus:ring-amber-700"
            />
            <span>Hanya stok menipis/habis</span>
          </label>
          {!isCustomized && (
            <button
              type="button"
              disabled={savingDefaults}
              onClick={onSaveDefaultsToCloud}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-900 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 disabled:opacity-60 whitespace-nowrap transition-colors"
            >
              <CloudUpload className="w-3.5 h-3.5" />
              <span>{savingDefaults ? 'Menyimpan...' : 'Simpan Daftar ke Cloud'}</span>
            </button>
          )}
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
            onClick={onAddItem}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-amber-700 rounded-md hover:bg-amber-800 whitespace-nowrap transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tambah Bahan</span>
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto sheet-scroll">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#b45309] text-white font-semibold">
                <th className="py-2.5 px-4 whitespace-nowrap">NAMA BAHAN</th>
                <th className="py-2.5 px-4 whitespace-nowrap text-center">STATUS</th>
                <th className="py-2.5 px-4 whitespace-nowrap text-center">STOK SAAT INI</th>
                <th className="py-2.5 px-4 whitespace-nowrap text-right">BATAS MIN.</th>
                <th className="py-2.5 px-4 whitespace-nowrap text-right">HARGA / UNIT</th>
                <th className="py-2.5 px-4 whitespace-nowrap text-right">NILAI STOK</th>
                <th className="py-2.5 px-4 whitespace-nowrap">SUPPLIER</th>
                <th className="py-2.5 px-4 whitespace-nowrap text-center">AKSI</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleItems.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500">
                    Tidak ada data stok bahan yang cocok.
                  </td>
                </tr>
              ) : (
                visibleItems.map((item) => {
                  const isOut = item.stokSaatIni <= 0;
                  const isLow = item.stokSaatIni <= item.stokMinimum;
                  return (
                    <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <p className="font-medium text-slate-900">{item.namaBahan}</p>
                        {item.keterangan && (
                          <p className="text-[11px] text-slate-500">{item.keterangan}</p>
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-center whitespace-nowrap">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded text-[11px] font-semibold ${
                            isOut
                              ? 'bg-red-50 text-red-700 border border-red-200'
                              : isLow
                                ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          }`}
                        >
                          {isOut ? 'Habis' : isLow ? 'Menipis' : 'Aman'}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            disabled={item.stokSaatIni <= 0}
                            onClick={() => onQuickAdjustStock(item, -1)}
                            title="Kurangi 1"
                            className="p-1 border border-slate-200 rounded hover:bg-slate-100 disabled:opacity-30 transition-colors"
                          >
                            <Minus className="w-3 h-3 text-slate-600" />
                          </button>
                          <span className="font-mono tabular-nums font-semibold text-slate-900 min-w-[64px] text-center">
                            {item.stokSaatIni} {item.satuan}
                          </span>
                          <button
                            type="button"
                            onClick={() => onQuickAdjustStock(item, 1)}
                            title="Tambah 1"
                            className="p-1 border border-slate-200 rounded hover:bg-slate-100 transition-colors"
                          >
                            <Plus className="w-3 h-3 text-slate-600" />
                          </button>
                        </div>
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                        {item.stokMinimum} {item.satuan}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                        {formatRupiah(item.hargaSatuan)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                        {formatRupiah(item.stokSaatIni * item.hargaSatuan)}
                      </td>
                      <td className="py-2.5 px-4 text-slate-600 whitespace-nowrap">
                        {item.supplier || '-'}
                      </td>
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => onEditItem(item)}
                            title="Edit Bahan"
                            className="p-1 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded transition-colors"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={Boolean(item.isDefault)}
                            onClick={() => onDeleteItem(item)}
                            title="Hapus Bahan"
                            className="p-1 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded disabled:opacity-30 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
