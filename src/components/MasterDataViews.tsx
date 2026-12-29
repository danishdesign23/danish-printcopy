import React, { useState } from 'react';
import { AlertTriangle, Plus, Trash2, MessageCircle } from 'lucide-react';
import {
  KatalogProdukItem,
  OrderPlatform,
  PelangganItem,
  StokBahanItem,
} from '../types/bookkeeping';
import { formatDateId, formatRupiah, normalizeWaPhone } from '../data/initialData';

// ======================== KATALOG PRODUK ============================

interface KatalogViewProps {
  items: KatalogProdukItem[];
  onAdd: (item: KatalogProdukItem) => void;
  onDelete: (id: string) => void;
}

export const KatalogView: React.FC<KatalogViewProps> = ({ items, onAdd, onDelete }) => {
  const [form, setForm] = useState<Omit<KatalogProdukItem, 'id'>>({
    kode: '',
    namaProduk: '',
    kategori: 'Banner & Outdoor',
    bahanDefault: '',
    satuanHitung: 'm²',
    hargaSatuan: 0,
    estimasiWaktu: '2 Jam',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.namaProduk.trim()) return;
    onAdd({
      id: `k-${Date.now()}`,
      ...form,
      kode: form.kode.trim().toUpperCase() || `PRD-${items.length + 1}`,
    });
    setForm({
      kode: '',
      namaProduk: '',
      kategori: 'Banner & Outdoor',
      bahanDefault: '',
      satuanHitung: 'm²',
      hargaSatuan: 0,
      estimasiWaktu: '2 Jam',
    });
  };

  return (
    <div className="space-y-5">
      <form onSubmit={handleSubmit} className="bg-white border border-[#E2E6EC] rounded-xl p-5 space-y-3 text-xs">
        <div className="text-sm font-bold text-slate-900">Tambah Produk ke Katalog</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <input placeholder="Kode (opsional)" value={form.kode} onChange={(e) => setForm({ ...form, kode: e.target.value })} className="px-3 py-2 border border-slate-300 rounded-md" />
          <input required placeholder="Nama Produk" value={form.namaProduk} onChange={(e) => setForm({ ...form, namaProduk: e.target.value })} className="px-3 py-2 border border-slate-300 rounded-md lg:col-span-2" />
          <select value={form.kategori} onChange={(e) => setForm({ ...form, kategori: e.target.value as KatalogProdukItem['kategori'] })} className="px-3 py-2 border border-slate-300 rounded-md bg-white">
            <option>Banner & Outdoor</option>
            <option>Digital A3+</option>
            <option>Fotocopy & Dokumen</option>
            <option>Merchandise</option>
            <option>Cutting & Sticker</option>
            <option>Finishing</option>
          </select>
          <input placeholder="Bahan Default" value={form.bahanDefault} onChange={(e) => setForm({ ...form, bahanDefault: e.target.value })} className="px-3 py-2 border border-slate-300 rounded-md" />
          <div className="flex gap-1.5">
            <select value={form.satuanHitung} onChange={(e) => setForm({ ...form, satuanHitung: e.target.value as KatalogProdukItem['satuanHitung'] })} className="w-24 px-2 py-2 border border-slate-300 rounded-md bg-white">
              <option>m²</option><option>Lembar</option><option>Pcs</option><option>Paket</option><option>Rim</option>
            </select>
            <input type="number" min="0" required placeholder="Harga" value={form.hargaSatuan} onChange={(e) => setForm({ ...form, hargaSatuan: Number(e.target.value) })} className="flex-1 min-w-0 px-2.5 py-2 border border-slate-300 rounded-md text-right" />
          </div>
        </div>
        <div className="flex justify-between items-center pt-1">
          <input placeholder="Estimasi pengerjaan (contoh: 2 Jam, 1 Hari)" value={form.estimasiWaktu} onChange={(e) => setForm({ ...form, estimasiWaktu: e.target.value })} className="w-64 px-3 py-2 border border-slate-300 rounded-md" />
          <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 font-semibold text-white bg-[#1E56A0] hover:bg-[#163F77] rounded-lg">
            <Plus className="w-4 h-4" /> Tambah Produk
          </button>
        </div>
      </form>

      <div className="bg-white border border-[#E2E6EC] rounded-xl overflow-hidden">
        <div className="overflow-x-auto thin-scroll">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <th className="px-4 py-3 text-left font-semibold">Kode</th>
                <th className="px-3 py-3 text-left font-semibold">Nama Produk</th>
                <th className="px-3 py-3 text-left font-semibold">Kategori</th>
                <th className="px-3 py-3 text-left font-semibold">Bahan Default</th>
                <th className="px-3 py-3 text-right font-semibold">Harga Satuan</th>
                <th className="px-3 py-3 text-left font-semibold">Estimasi</th>
                <th className="px-4 py-3 text-right font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((k) => (
                <tr key={k.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 text-slate-600">{k.kode}</td>
                  <td className="px-3 py-3 font-semibold text-slate-900">{k.namaProduk}</td>
                  <td className="px-3 py-3 text-slate-600">{k.kategori}</td>
                  <td className="px-3 py-3 text-slate-600">{k.bahanDefault}</td>
                  <td className="px-3 py-3 text-right font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                    {formatRupiah(k.hargaSatuan)} / {k.satuanHitung}
                  </td>
                  <td className="px-3 py-3 text-slate-600 whitespace-nowrap">{k.estimasiWaktu}</td>
                  <td className="px-4 py-3 text-right">
                    <button type="button" onClick={() => onDelete(k.id)} className="p-1.5 text-red-700 hover:bg-red-50 rounded-md">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

// ======================== DATA PELANGGAN ============================

interface PelangganViewProps {
  items: PelangganItem[];
  onAdd: (item: PelangganItem) => void;
  onDelete: (id: string) => void;
}

export const PelangganView: React.FC<PelangganViewProps> = ({ items, onAdd, onDelete }) => {
  const [form, setForm] = useState<Omit<PelangganItem, 'id'>>({
    nama: '',
    telepon: '',
    instansi: '',
    alamat: '',
    platformFavorit: 'Offline Toko',
    catatan: '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.nama.trim()) return;
    onAdd({ id: `p-${Date.now()}`, ...form });
    setForm({ nama: '', telepon: '', instansi: '', alamat: '', platformFavorit: 'Offline Toko', catatan: '' });
  };

  return (
    <div className="space-y-5">
      <form onSubmit={handleSubmit} className="bg-white border border-[#E2E6EC] rounded-xl p-5 space-y-3 text-xs">
        <div className="text-sm font-bold text-slate-900">Tambah Data Pelanggan</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <input required placeholder="Nama Customer" value={form.nama} onChange={(e) => setForm({ ...form, nama: e.target.value })} className="px-3 py-2 border border-slate-300 rounded-md" />
          <input placeholder="No. Telepon / WA" value={form.telepon} onChange={(e) => setForm({ ...form, telepon: e.target.value })} className="px-3 py-2 border border-slate-300 rounded-md" />
          <input placeholder="Instansi / Usaha" value={form.instansi} onChange={(e) => setForm({ ...form, instansi: e.target.value })} className="px-3 py-2 border border-slate-300 rounded-md" />
          <select value={form.platformFavorit} onChange={(e) => setForm({ ...form, platformFavorit: e.target.value as OrderPlatform })} className="px-3 py-2 border border-slate-300 rounded-md bg-white">
            <option>Offline Toko</option><option>Whatsapp</option><option>Inaproc</option><option>Toko Ladang</option>
          </select>
          <input placeholder="Alamat singkat" value={form.alamat} onChange={(e) => setForm({ ...form, alamat: e.target.value })} className="px-3 py-2 border border-slate-300 rounded-md" />
        </div>
        <div className="flex justify-between items-center gap-3">
          <input placeholder="Catatan (contoh: pembayaran transfer / SPJ)" value={form.catatan} onChange={(e) => setForm({ ...form, catatan: e.target.value })} className="flex-1 px-3 py-2 border border-slate-300 rounded-md" />
          <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 font-semibold text-white bg-[#1E56A0] hover:bg-[#163F77] rounded-lg whitespace-nowrap">
            <Plus className="w-4 h-4" /> Simpan Pelanggan
          </button>
        </div>
      </form>

      <div className="bg-white border border-[#E2E6EC] rounded-xl overflow-hidden">
        <div className="overflow-x-auto thin-scroll">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <th className="px-4 py-3 text-left font-semibold">Nama Customer</th>
                <th className="px-3 py-3 text-left font-semibold">Telepon / WA</th>
                <th className="px-3 py-3 text-left font-semibold">Instansi</th>
                <th className="px-3 py-3 text-left font-semibold">Platform</th>
                <th className="px-3 py-3 text-left font-semibold">Alamat</th>
                <th className="px-3 py-3 text-left font-semibold">Catatan</th>
                <th className="px-4 py-3 text-right font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((p) => {
                const wa = normalizeWaPhone(p.telepon);
                return (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-semibold text-slate-900 whitespace-nowrap">{p.nama}</td>
                    <td className="px-3 py-3 text-slate-700 whitespace-nowrap tabular-nums">{p.telepon || '-'}</td>
                    <td className="px-3 py-3 text-slate-600 whitespace-nowrap">{p.instansi || '-'}</td>
                    <td className="px-3 py-3 text-slate-700 whitespace-nowrap">{p.platformFavorit}</td>
                    <td className="px-3 py-3 text-slate-600">{p.alamat || '-'}</td>
                    <td className="px-3 py-3 text-slate-500">{p.catatan || '-'}</td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        {wa && (
                          <a href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer" className="p-1.5 text-emerald-700 hover:bg-emerald-50 rounded-md" title="Chat WhatsApp">
                            <MessageCircle className="w-4 h-4" />
                          </a>
                        )}
                        <button type="button" onClick={() => onDelete(p.id)} className="p-1.5 text-red-700 hover:bg-red-50 rounded-md">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

// ======================== STOK BAHAN ================================

interface StokViewProps {
  items: StokBahanItem[];
  onAdd: (item: StokBahanItem) => void;
  onAdjustStok: (id: string, delta: number) => void;
  onDelete: (id: string) => void;
}

export const StokView: React.FC<StokViewProps> = ({ items, onAdd, onAdjustStok, onDelete }) => {
  const [form, setForm] = useState<Omit<StokBahanItem, 'id' | 'terakhirUpdate'>>({
    kode: '',
    namaBahan: '',
    kategori: 'Bahan Digital Printing',
    stokSaatIni: 0,
    stokMinimum: 2,
    satuan: 'Roll',
    hargaBeliTerakhir: 0,
    supplierUtama: '',
  });

  const lowCount = items.filter((s) => s.stokSaatIni <= s.stokMinimum).length;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.namaBahan.trim()) return;
    onAdd({
      id: `s-${Date.now()}`,
      ...form,
      kode: form.kode.trim().toUpperCase() || `STK-${items.length + 1}`,
      terakhirUpdate: new Date().toISOString().slice(0, 10),
    });
    setForm({
      kode: '',
      namaBahan: '',
      kategori: 'Bahan Digital Printing',
      stokSaatIni: 0,
      stokMinimum: 2,
      satuan: 'Roll',
      hargaBeliTerakhir: 0,
      supplierUtama: '',
    });
  };

  return (
    <div className="space-y-5">
      {lowCount > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex items-center gap-2.5 text-xs text-amber-900">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
          <span>
            <strong>{lowCount} bahan / ATK</strong> berada pada atau di bawah batas stok minimum. Segera lakukan pemesanan ke supplier terkait.
          </span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white border border-[#E2E6EC] rounded-xl p-5 space-y-3 text-xs">
        <div className="text-sm font-bold text-slate-900">Tambah Item Stok Bahan / ATK</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <input placeholder="Kode" value={form.kode} onChange={(e) => setForm({ ...form, kode: e.target.value })} className="px-3 py-2 border border-slate-300 rounded-md" />
          <input required placeholder="Nama Bahan / ATK" value={form.namaBahan} onChange={(e) => setForm({ ...form, namaBahan: e.target.value })} className="px-3 py-2 border border-slate-300 rounded-md lg:col-span-2" />
          <select value={form.kategori} onChange={(e) => setForm({ ...form, kategori: e.target.value as StokBahanItem['kategori'] })} className="px-3 py-2 border border-slate-300 rounded-md bg-white">
            <option>Bahan Digital Printing</option><option>Tinta & Toner</option><option>Kertas</option><option>ATK</option>
          </select>
          <input placeholder="Supplier Utama" value={form.supplierUtama} onChange={(e) => setForm({ ...form, supplierUtama: e.target.value })} className="px-3 py-2 border border-slate-300 rounded-md" />
          <input placeholder="Satuan (Roll/Rim/Set)" value={form.satuan} onChange={(e) => setForm({ ...form, satuan: e.target.value })} className="px-3 py-2 border border-slate-300 rounded-md" />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 items-center">
          <div>
            <label className="block text-[11px] text-slate-500 mb-1">Stok Saat Ini</label>
            <input type="number" min="0" value={form.stokSaatIni} onChange={(e) => setForm({ ...form, stokSaatIni: Number(e.target.value) })} className="w-full px-3 py-2 border border-slate-300 rounded-md text-right" />
          </div>
          <div>
            <label className="block text-[11px] text-slate-500 mb-1">Batas Minimum</label>
            <input type="number" min="0" value={form.stokMinimum} onChange={(e) => setForm({ ...form, stokMinimum: Number(e.target.value) })} className="w-full px-3 py-2 border border-slate-300 rounded-md text-right" />
          </div>
          <div>
            <label className="block text-[11px] text-slate-500 mb-1">Harga Beli Terakhir</label>
            <input type="number" min="0" value={form.hargaBeliTerakhir} onChange={(e) => setForm({ ...form, hargaBeliTerakhir: Number(e.target.value) })} className="w-full px-3 py-2 border border-slate-300 rounded-md text-right" />
          </div>
          <button type="submit" className="mt-4 inline-flex items-center justify-center gap-1.5 px-4 py-2 font-semibold text-white bg-[#1E56A0] hover:bg-[#163F77] rounded-lg">
            <Plus className="w-4 h-4" /> Simpan Item
          </button>
        </div>
      </form>

      <div className="bg-white border border-[#E2E6EC] rounded-xl overflow-hidden">
        <div className="overflow-x-auto thin-scroll">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <th className="px-4 py-3 text-left font-semibold">Kode</th>
                <th className="px-3 py-3 text-left font-semibold">Nama Bahan / ATK</th>
                <th className="px-3 py-3 text-left font-semibold">Kategori</th>
                <th className="px-3 py-3 text-right font-semibold">Stok</th>
                <th className="px-3 py-3 text-right font-semibold">Min</th>
                <th className="px-3 py-3 text-left font-semibold">Status</th>
                <th className="px-3 py-3 text-right font-semibold">Harga Terakhir</th>
                <th className="px-3 py-3 text-left font-semibold">Update</th>
                <th className="px-4 py-3 text-right font-semibold">Penyesuaian</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((s) => {
                const isLow = s.stokSaatIni <= s.stokMinimum;
                return (
                  <tr key={s.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 text-slate-600">{s.kode}</td>
                    <td className="px-3 py-3">
                      <div className="font-semibold text-slate-900">{s.namaBahan}</div>
                      <div className="text-[11px] text-slate-500">{s.supplierUtama || '-'}</div>
                    </td>
                    <td className="px-3 py-3 text-slate-600 whitespace-nowrap">{s.kategori}</td>
                    <td className="px-3 py-3 text-right font-bold tabular-nums whitespace-nowrap">
                      {s.stokSaatIni} {s.satuan}
                    </td>
                    <td className="px-3 py-3 text-right text-slate-500 tabular-nums">{s.stokMinimum}</td>
                    <td className={`px-3 py-3 font-semibold whitespace-nowrap ${isLow ? 'text-red-700' : 'text-emerald-700'}`}>
                      {isLow ? 'Menipis' : 'Aman'}
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums whitespace-nowrap">
                      {formatRupiah(s.hargaBeliTerakhir)}
                    </td>
                    <td className="px-3 py-3 text-slate-500 whitespace-nowrap tabular-nums">
                      {formatDateId(s.terakhirUpdate)}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button type="button" onClick={() => onAdjustStok(s.id, -1)} className="px-2 py-1 border border-slate-300 rounded hover:bg-slate-100">-1</button>
                        <button type="button" onClick={() => onAdjustStok(s.id, 1)} className="px-2 py-1 border border-slate-300 rounded hover:bg-slate-100">+1</button>
                        <button type="button" onClick={() => onDelete(s.id)} className="p-1.5 text-red-700 hover:bg-red-50 rounded-md ml-1">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
