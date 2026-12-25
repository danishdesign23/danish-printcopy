import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import {
  INVENTORY_UNITS,
  LIMITS,
  PRODUCT_CATEGORIES,
  type InventoryInput,
  type InventoryItem,
  type ProductCatalogInput,
  type ProductCatalogItem,
} from '../../lib/types';

/* ---------- Product Catalog Modal ---------- */
interface ProductModalProps {
  open: boolean;
  editingProduct: ProductCatalogItem | null;
  onClose: () => void;
  onSubmit: (input: ProductCatalogInput) => Promise<void>;
}

export function ProductModal({ open, editingProduct, onClose, onSubmit }: ProductModalProps) {
  const [namaProduk, setNamaProduk] = useState('');
  const [bahan, setBahan] = useState('');
  const [kategori, setKategori] = useState<string>(PRODUCT_CATEGORIES[0]);
  const [satuan, setSatuan] = useState<'m2' | 'pcs'>('m2');
  const [hargaDefault, setHargaDefault] = useState('20000');
  const [finishingDefault, setFinishingDefault] = useState('0');
  const [desainDefault, setDesainDefault] = useState('0');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editingProduct) {
      setNamaProduk(editingProduct.namaProduk);
      setBahan(editingProduct.bahan);
      setKategori(editingProduct.kategori || PRODUCT_CATEGORIES[0]);
      setSatuan(editingProduct.satuan);
      setHargaDefault(String(editingProduct.hargaDefault || 0));
      setFinishingDefault(String(editingProduct.finishingDefault || 0));
      setDesainDefault(String(editingProduct.desainDefault || 0));
    } else {
      setNamaProduk('');
      setBahan('');
      setKategori(PRODUCT_CATEGORIES[0]);
      setSatuan('m2');
      setHargaDefault('20000');
      setFinishingDefault('0');
      setDesainDefault('0');
    }
  }, [open, editingProduct]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!namaProduk.trim()) return;
    setSubmitting(true);
    try {
      await onSubmit({
        namaProduk,
        bahan,
        kategori,
        satuan,
        hargaDefault: Number(hargaDefault) || 0,
        finishingDefault: Number(finishingDefault) || 0,
        desainDefault: Number(desainDefault) || 0,
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4 no-print">
      <div
        role="dialog"
        aria-modal="true"
        className="bg-white border border-slate-200 rounded-lg w-full max-w-lg overflow-hidden shadow-xl"
      >
        <div className="px-5 py-4 bg-[#1e3a8a] text-white flex items-center justify-between">
          <h2 className="text-base font-semibold">
            {editingProduct ? 'Edit Produk Katalog' : 'Tambah Produk Katalog'}
          </h2>
          <button type="button" onClick={onClose} className="p-1.5 rounded hover:bg-white/10">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Nama Produk</label>
              <input
                type="text"
                required
                maxLength={LIMITS.maxProduct}
                value={namaProduk}
                onChange={(e) => setNamaProduk(e.target.value)}
                placeholder="Mis. Spanduk Outdoor"
                className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Bahan Default</label>
              <input
                type="text"
                maxLength={LIMITS.maxBahan}
                value={bahan}
                onChange={(e) => setBahan(e.target.value)}
                placeholder="Mis. Flexy China 280gr"
                className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-md"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Kategori</label>
              <select
                value={kategori}
                onChange={(e) => setKategori(e.target.value)}
                className="w-full px-3 py-1.5 text-sm bg-white border border-slate-200 rounded-md"
              >
                {PRODUCT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Satuan Hitung</label>
              <select
                value={satuan}
                onChange={(e) => setSatuan(e.target.value as 'm2' | 'pcs')}
                className="w-full px-3 py-1.5 text-sm bg-white border border-slate-200 rounded-md"
              >
                <option value="m2">Per Meter Persegi (m²)</option>
                <option value="pcs">Per Pcs / Lembar / Box</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Harga (Rp)</label>
              <input
                type="number"
                min="0"
                required
                value={hargaDefault}
                onChange={(e) => setHargaDefault(e.target.value)}
                className="w-full px-3 py-1.5 text-sm font-mono tabular-nums border border-slate-200 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Finishing</label>
              <input
                type="number"
                min="0"
                value={finishingDefault}
                onChange={(e) => setFinishingDefault(e.target.value)}
                className="w-full px-3 py-1.5 text-sm font-mono tabular-nums border border-slate-200 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Desain</label>
              <input
                type="number"
                min="0"
                value={desainDefault}
                onChange={(e) => setDesainDefault(e.target.value)}
                className="w-full px-3 py-1.5 text-sm font-mono tabular-nums border border-slate-200 rounded-md"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-xs font-medium text-white bg-blue-900 rounded-md hover:bg-blue-800 disabled:opacity-60"
            >
              {submitting ? 'Menyimpan...' : 'Simpan Produk'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ---------- Inventory Stock Modal ---------- */
interface InventoryModalProps {
  open: boolean;
  editingItem: InventoryItem | null;
  onClose: () => void;
  onSubmit: (input: InventoryInput) => Promise<void>;
}

export function InventoryModal({ open, editingItem, onClose, onSubmit }: InventoryModalProps) {
  const [namaBahan, setNamaBahan] = useState('');
  const [satuan, setSatuan] = useState<string>(INVENTORY_UNITS[0]);
  const [stokSaatIni, setStokSaatIni] = useState('0');
  const [stokMinimum, setStokMinimum] = useState('2');
  const [hargaSatuan, setHargaSatuan] = useState('0');
  const [supplier, setSupplier] = useState('');
  const [keterangan, setKeterangan] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editingItem) {
      setNamaBahan(editingItem.namaBahan);
      setSatuan(editingItem.satuan || INVENTORY_UNITS[0]);
      setStokSaatIni(String(editingItem.stokSaatIni ?? 0));
      setStokMinimum(String(editingItem.stokMinimum ?? 0));
      setHargaSatuan(String(editingItem.hargaSatuan ?? 0));
      setSupplier(editingItem.supplier || '');
      setKeterangan(editingItem.keterangan || '');
    } else {
      setNamaBahan('');
      setSatuan(INVENTORY_UNITS[0]);
      setStokSaatIni('0');
      setStokMinimum('2');
      setHargaSatuan('0');
      setSupplier('');
      setKeterangan('');
    }
  }, [open, editingItem]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!namaBahan.trim()) return;
    setSubmitting(true);
    try {
      await onSubmit({
        namaBahan,
        satuan,
        stokSaatIni: Number(stokSaatIni) || 0,
        stokMinimum: Number(stokMinimum) || 0,
        hargaSatuan: Number(hargaSatuan) || 0,
        supplier,
        keterangan,
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4 no-print">
      <div
        role="dialog"
        aria-modal="true"
        className="bg-white border border-slate-200 rounded-lg w-full max-w-lg overflow-hidden shadow-xl"
      >
        <div className="px-5 py-4 bg-amber-700 text-white flex items-center justify-between">
          <h2 className="text-base font-semibold">
            {editingItem ? 'Edit Stok Bahan' : 'Tambah Item Stok Bahan'}
          </h2>
          <button type="button" onClick={onClose} className="p-1.5 rounded hover:bg-white/10">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Nama Bahan</label>
              <input
                type="text"
                required
                maxLength={LIMITS.maxProduct}
                value={namaBahan}
                onChange={(e) => setNamaBahan(e.target.value)}
                placeholder="Mis. Flexy China 280gr (3,2m)"
                className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Satuan</label>
              <select
                value={satuan}
                onChange={(e) => setSatuan(e.target.value)}
                className="w-full px-3 py-1.5 text-sm bg-white border border-slate-200 rounded-md"
              >
                {INVENTORY_UNITS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Stok Saat Ini</label>
              <input
                type="number"
                min="0"
                step="any"
                required
                value={stokSaatIni}
                onChange={(e) => setStokSaatIni(e.target.value)}
                className="w-full px-3 py-1.5 text-sm font-mono tabular-nums border border-slate-200 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Batas Minimum</label>
              <input
                type="number"
                min="0"
                step="any"
                required
                value={stokMinimum}
                onChange={(e) => setStokMinimum(e.target.value)}
                className="w-full px-3 py-1.5 text-sm font-mono tabular-nums border border-slate-200 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Harga / Unit</label>
              <input
                type="number"
                min="0"
                value={hargaSatuan}
                onChange={(e) => setHargaSatuan(e.target.value)}
                className="w-full px-3 py-1.5 text-sm font-mono tabular-nums border border-slate-200 rounded-md"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Supplier</label>
              <input
                type="text"
                maxLength={LIMITS.maxSupplier}
                value={supplier}
                onChange={(e) => setSupplier(e.target.value)}
                placeholder="Nama toko / distributor"
                className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Keterangan</label>
              <input
                type="text"
                maxLength={LIMITS.maxExpenseNotes}
                value={keterangan}
                onChange={(e) => setKeterangan(e.target.value)}
                placeholder="Catatan penyimpanan..."
                className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-md"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-xs font-medium text-white bg-amber-700 rounded-md hover:bg-amber-800 disabled:opacity-60"
            >
              {submitting ? 'Menyimpan...' : 'Simpan Stok'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
