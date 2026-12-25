import { useMemo, useState } from 'react';
import { CloudUpload, FileDown, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { exportToCsv, formatRupiah } from '../../lib/formulas';
import { PRODUCT_CATEGORIES, type ProductCatalogItem } from '../../lib/types';

interface CatalogViewProps {
  products: ProductCatalogItem[];
  isCustomized: boolean;
  savingDefaults: boolean;
  onSaveDefaultsToCloud: () => void;
  onAddProduct: () => void;
  onEditProduct: (product: ProductCatalogItem) => void;
  onDeleteProduct: (product: ProductCatalogItem) => void;
}

export function CatalogView({
  products,
  isCustomized,
  savingDefaults,
  onSaveDefaultsToCloud,
  onAddProduct,
  onEditProduct,
  onDeleteProduct,
}: CatalogViewProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');

  const visibleProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== 'ALL' && p.kategori !== categoryFilter) return false;
      if (!q) return true;
      return (
        p.namaProduk.toLowerCase().includes(q) ||
        p.bahan.toLowerCase().includes(q) ||
        p.kategori.toLowerCase().includes(q)
      );
    });
  }, [products, search, categoryFilter]);

  const handleExport = () => {
    exportToCsv(
      'katalog-produk-danish-printcopy.csv',
      ['NAMA PRODUK', 'BAHAN', 'KATEGORI', 'SATUAN', 'HARGA', 'FINISHING', 'DESAIN'],
      visibleProducts.map((p) => [
        p.namaProduk,
        p.bahan,
        p.kategori,
        p.satuan,
        p.hargaDefault,
        p.finishingDefault,
        p.desainDefault,
      ])
    );
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari produk, bahan, kategori..."
              className="w-full pl-9 pr-3 py-1.5 text-sm border border-slate-200 rounded-md"
            />
          </div>
          <select
            aria-label="Filter Kategori"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-md text-slate-700"
          >
            <option value="ALL">Semua Kategori</option>
            {PRODUCT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          {!isCustomized && (
            <button
              type="button"
              disabled={savingDefaults}
              onClick={onSaveDefaultsToCloud}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-900 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 disabled:opacity-60 whitespace-nowrap transition-colors"
            >
              <CloudUpload className="w-3.5 h-3.5" />
              <span>{savingDefaults ? 'Menyimpan...' : 'Simpan Preset ke Cloud'}</span>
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
            onClick={onAddProduct}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-blue-900 rounded-md hover:bg-blue-800 whitespace-nowrap transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tambah Produk</span>
          </button>
        </div>
      </div>

      <p className="text-xs text-slate-500 px-1">
        Daftar produk ini otomatis muncul pada pilihan cepat saat mengisi form{' '}
        <strong className="text-slate-700">Input Order Baru</strong> untuk mempercepat penentuan harga.
      </p>

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto sheet-scroll">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#1e3a8a] text-white font-semibold">
                <th className="py-2.5 px-4 whitespace-nowrap">NAMA PRODUK</th>
                <th className="py-2.5 px-4 whitespace-nowrap">BAHAN</th>
                <th className="py-2.5 px-4 whitespace-nowrap">KATEGORI</th>
                <th className="py-2.5 px-4 whitespace-nowrap text-center">SATUAN</th>
                <th className="py-2.5 px-4 whitespace-nowrap text-right">HARGA STANDAR</th>
                <th className="py-2.5 px-4 whitespace-nowrap text-right">FINISHING</th>
                <th className="py-2.5 px-4 whitespace-nowrap text-right">DESAIN</th>
                <th className="py-2.5 px-4 whitespace-nowrap text-center">AKSI</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleProducts.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500">
                    Tidak ada produk katalog yang cocok dengan pencarian.
                  </td>
                </tr>
              ) : (
                visibleProducts.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-2.5 px-4 font-medium text-slate-900 whitespace-nowrap">
                      {p.namaProduk}
                    </td>
                    <td className="py-2.5 px-4 text-slate-600 whitespace-nowrap">
                      {p.bahan || '-'}
                    </td>
                    <td className="py-2.5 px-4 text-slate-600 whitespace-nowrap">{p.kategori}</td>
                    <td className="py-2.5 px-4 text-center whitespace-nowrap">
                      <span className="font-mono text-[11px] font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                        {p.satuan === 'm2' ? 'm²' : 'pcs'}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-blue-900 whitespace-nowrap">
                      {formatRupiah(p.hargaDefault)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                      {formatRupiah(p.finishingDefault)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                      {formatRupiah(p.desainDefault)}
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => onEditProduct(p)}
                          title="Edit Produk"
                          className="p-1 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded transition-colors"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={Boolean(p.isDefault)}
                          onClick={() => onDeleteProduct(p)}
                          title="Hapus Produk"
                          className="p-1 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded disabled:opacity-30 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
