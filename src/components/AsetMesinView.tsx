import React, { useMemo, useState } from 'react';
import { Pencil, Plus, RotateCcw, Trash2, X } from 'lucide-react';
import { AsetMesinItem } from '../types/bookkeeping';
import { calculateMachineTotals, formatDateId, formatRupiah } from '../data/initialData';

interface AsetMesinViewProps {
  items: AsetMesinItem[];
  onAdd: (item: AsetMesinItem) => void;
  onUpdate: (item: AsetMesinItem) => void;
  onDelete: (id: string) => void;
  onResetDefault: () => void;
}

export const AsetMesinView: React.FC<AsetMesinViewProps> = ({
  items,
  onAdd,
  onUpdate,
  onDelete,
  onResetDefault,
}) => {
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Omit<AsetMesinItem, 'id'>>({
    namaMesin: '',
    jumlah: 1,
    harga: 0,
    tanggalBeli: new Date().toISOString().slice(0, 10),
    status: 'Aktif',
    umurEkonomisBulan: 60,
  });

  const totals = useMemo(() => calculateMachineTotals(items), [items]);

  const openAdd = () => {
    setEditingId(null);
    setForm({
      namaMesin: '',
      jumlah: 1,
      harga: 0,
      tanggalBeli: new Date().toISOString().slice(0, 10),
      status: 'Aktif',
      umurEkonomisBulan: 60,
    });
    setShowForm(true);
  };

  const openEdit = (m: AsetMesinItem) => {
    setEditingId(m.id);
    setForm({
      namaMesin: m.namaMesin,
      jumlah: m.jumlah,
      harga: m.harga,
      tanggalBeli: m.tanggalBeli,
      status: m.status,
      umurEkonomisBulan: m.umurEkonomisBulan,
    });
    setShowForm(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.namaMesin.trim()) return;
    if (editingId) {
      onUpdate({ id: editingId, ...form });
    } else {
      onAdd({ id: `m-${Date.now()}`, ...form });
    }
    setShowForm(false);
  };

  return (
    <div className="space-y-5">
      {/* KPI Strip matching CSV AQ30:AR32 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E2E6EC] rounded-xl p-5">
          <div className="text-xs text-slate-500">Total Unit Mesin</div>
          <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {totals.totalUnit} unit
          </div>
          <div className="text-xs text-slate-500 mt-1">{items.length} baris aset terdaftar</div>
        </div>
        <div className="bg-white border border-[#E2E6EC] rounded-xl p-5">
          <div className="text-xs text-slate-500">Total Nilai Aset Mesin</div>
          <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {formatRupiah(totals.totalAset)}
          </div>
          <div className="text-xs text-slate-500 mt-1">Tersinkron ke sel AR30</div>
        </div>
        <div className="bg-white border border-[#E2E6EC] rounded-xl p-5">
          <div className="text-xs text-slate-500">Perawatan Mesin (0,5% / bln)</div>
          <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {formatRupiah(totals.perawatan)}
          </div>
          <div className="text-xs text-slate-500 mt-1">Otomatis ke Laba Rugi (AR31)</div>
        </div>
        <div className="bg-white border border-[#E2E6EC] rounded-xl p-5">
          <div className="text-xs text-slate-500">Penyusutan Mesin (1,5% / bln)</div>
          <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {formatRupiah(totals.penyusutan)}
          </div>
          <div className="text-xs text-slate-500 mt-1">Otomatis ke Laba Rugi (AR32)</div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-slate-600">
          Pre-load awal memuat tepat 25 unit mesin senilai <span className="font-semibold text-slate-900">Rp538.640.000</span> sesuai database Google Sheet Anda.
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onResetDefault}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Muat Ulang 25 Unit Awal
          </button>
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1E56A0] hover:bg-[#163F77] rounded-lg"
          >
            <Plus className="w-4 h-4" />
            Tambah Mesin
          </button>
        </div>
      </div>

      {/* Add / Edit Form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white border border-[#E2E6EC] rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-200">
            <h3 className="text-sm font-bold text-slate-900">
              {editingId ? 'Edit Data Mesin' : 'Tambah Aset Mesin Baru'}
            </h3>
            <button type="button" onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-700">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 text-xs">
            <div className="lg:col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">Nama Mesin</label>
              <input
                type="text"
                required
                value={form.namaMesin}
                onChange={(e) => setForm({ ...form, namaMesin: e.target.value })}
                placeholder="Contoh: EPSON L1800 A3+"
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Jumlah Unit</label>
              <input
                type="number"
                min="1"
                required
                value={form.jumlah}
                onChange={(e) => setForm({ ...form, jumlah: Number(e.target.value) })}
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-right"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Harga / Nilai (Rp)</label>
              <input
                type="number"
                min="0"
                required
                value={form.harga}
                onChange={(e) => setForm({ ...form, harga: Number(e.target.value) })}
                className="w-full px-3 py-2 border border-slate-300 rounded-md text-right"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Tanggal Beli</label>
              <input
                type="date"
                value={form.tanggalBeli}
                onChange={(e) => setForm({ ...form, tanggalBeli: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as AsetMesinItem['status'] })}
                className="w-full px-3 py-2 border border-slate-300 rounded-md bg-white"
              >
                <option value="Aktif">Aktif</option>
                <option value="Perawatan">Perawatan</option>
                <option value="Cadangan">Cadangan</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 text-xs font-semibold bg-slate-100 hover:bg-slate-200 rounded-lg">
              Batal
            </button>
            <button type="submit" className="px-5 py-2 text-xs font-semibold text-white bg-[#1E56A0] hover:bg-[#163F77] rounded-lg">
              {editingId ? 'Simpan Perubahan' : 'Simpan Aset'}
            </button>
          </div>
        </form>
      )}

      {/* Machine Table */}
      <div className="bg-white border border-[#E2E6EC] rounded-xl overflow-hidden">
        <div className="overflow-x-auto thin-scroll">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <th className="px-4 py-3 text-left font-semibold w-10">#</th>
                <th className="px-3 py-3 text-left font-semibold">Nama Mesin</th>
                <th className="px-3 py-3 text-right font-semibold">Jumlah</th>
                <th className="px-3 py-3 text-right font-semibold whitespace-nowrap">Harga / Nilai</th>
                <th className="px-3 py-3 text-right font-semibold whitespace-nowrap">Penyusutan / bln (1,5%)</th>
                <th className="px-3 py-3 text-left font-semibold whitespace-nowrap">Tanggal Beli</th>
                <th className="px-3 py-3 text-left font-semibold">Status</th>
                <th className="px-4 py-3 text-right font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((m, idx) => (
                <tr key={m.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-2.5 text-slate-400 tabular-nums">{idx + 1}</td>
                  <td className="px-3 py-2.5 font-medium text-slate-900">{m.namaMesin}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{m.jumlah}</td>
                  <td className="px-3 py-2.5 text-right font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                    {formatRupiah(m.harga)}
                  </td>
                  <td className="px-3 py-2.5 text-right text-slate-600 tabular-nums whitespace-nowrap">
                    {formatRupiah(Math.round(m.harga * 0.015))}
                  </td>
                  <td className="px-3 py-2.5 text-slate-600 tabular-nums whitespace-nowrap">
                    {formatDateId(m.tanggalBeli)}
                  </td>
                  <td className={`px-3 py-2.5 font-medium whitespace-nowrap ${
                    m.status === 'Aktif' ? 'text-emerald-700' : m.status === 'Perawatan' ? 'text-amber-700' : 'text-slate-500'
                  }`}>
                    {m.status}
                  </td>
                  <td className="px-4 py-2.5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(m)}
                        className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-md"
                        title="Edit mesin"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(m.id)}
                        className="p-1.5 text-red-700 hover:bg-red-50 rounded-md"
                        title="Hapus mesin"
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
                <td colSpan={2} className="px-4 py-3">TOTAL ASET MESIN</td>
                <td className="px-3 py-3 text-right tabular-nums">{totals.totalUnit}</td>
                <td className="px-3 py-3 text-right tabular-nums">{formatRupiah(totals.totalAset)}</td>
                <td className="px-3 py-3 text-right tabular-nums">{formatRupiah(totals.penyusutan)}</td>
                <td colSpan={3} className="px-3 py-3 text-xs text-slate-600">
                  Perawatan (0,5%): <span className="font-semibold text-slate-900">{formatRupiah(totals.perawatan)}</span>
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
};
