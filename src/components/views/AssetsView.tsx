import { useState } from 'react';
import { CloudUpload, FileDown, Pencil, Plus, Trash2 } from 'lucide-react';
import { calcMachineSummary, exportToCsv, formatRupiah } from '../../lib/formulas';
import type { MachineAsset } from '../../lib/types';

interface AssetsViewProps {
  machines: MachineAsset[];
  isCustomized: boolean;
  onAddMachine: () => void;
  onEditMachine: (machine: MachineAsset) => void;
  onDeleteMachine: (machine: MachineAsset) => void;
  onSaveDefaultsToCloud: () => void;
  savingDefaults: boolean;
}

export function AssetsView({
  machines,
  isCustomized,
  onAddMachine,
  onEditMachine,
  onDeleteMachine,
  onSaveDefaultsToCloud,
  savingDefaults,
}: AssetsViewProps) {
  const [search, setSearch] = useState('');
  const { totalAset, perawatan, penyusutan } = calcMachineSummary(machines);

  const visibleMachines = machines.filter((m) =>
    m.unitMesin.toLowerCase().includes(search.trim().toLowerCase())
  );

  const handleExport = () => {
    exportToCsv(
      'aset-mesin-danish-printcopy.csv',
      ['NO', 'UNIT MESIN', 'HARGA'],
      [
        ...machines.map((m, idx) => [idx + 1, m.unitMesin, m.harga]),
        ['', 'TOTAL ASET MESIN', totalAset],
        ['', 'Perawatan Mesin (0,5%)', perawatan],
        ['', 'Penyusutan Mesin (1,5%)', penyusutan],
      ]
    );
  };

  return (
    <div className="space-y-4">
      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs text-slate-500">Total Aset Mesin ({machines.length} Unit)</p>
          <p className="mt-1.5 text-2xl font-semibold font-mono tabular-nums text-slate-900">
            {formatRupiah(totalAset)}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs text-slate-500">Perawatan Mesin (0,5%)</p>
          <p className="mt-1.5 text-2xl font-semibold font-mono tabular-nums text-slate-900">
            {formatRupiah(perawatan)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Otomatis masuk ke Laba Rugi</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs text-slate-500">Penyusutan Mesin (1,5%)</p>
          <p className="mt-1.5 text-2xl font-semibold font-mono tabular-nums text-slate-900">
            {formatRupiah(penyusutan)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Otomatis masuk ke Laba Rugi</p>
        </div>
      </div>

      {/* Toolbar */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari unit mesin..."
            className="w-64 px-3 py-1.5 text-sm border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-500/20 focus:border-slate-700"
          />
          {!isCustomized && (
            <button
              type="button"
              onClick={onSaveDefaultsToCloud}
              disabled={savingDefaults}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-900 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 disabled:opacity-60 whitespace-nowrap transition-colors"
            >
              <CloudUpload className="w-3.5 h-3.5" />
              <span>{savingDefaults ? 'Menyimpan...' : 'Simpan 25 Mesin Default ke Cloud'}</span>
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
            onClick={onAddMachine}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-slate-800 rounded-md hover:bg-slate-900 whitespace-nowrap transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tambah Unit Mesin</span>
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto sheet-scroll">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-[#334155] text-white text-xs font-semibold">
                <th className="py-2.5 px-4 w-16 text-center">NO</th>
                <th className="py-2.5 px-4">UNIT MESIN</th>
                <th className="py-2.5 px-4 text-right w-52">HARGA</th>
                <th className="py-2.5 px-4 text-center w-28">AKSI</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleMachines.map((m, idx) => (
                <tr key={m.id} className="hover:bg-slate-50 transition-colors">
                  <td className="py-2 px-4 text-center font-mono text-xs text-slate-500">
                    {idx + 1}
                  </td>
                  <td className="py-2 px-4 text-slate-900 font-medium">{m.unitMesin}</td>
                  <td className="py-2 px-4 text-right font-mono tabular-nums text-slate-800">
                    {formatRupiah(m.harga)}
                  </td>
                  <td className="py-2 px-4">
                    <div className="flex items-center justify-center gap-1">
                      <button
                        type="button"
                        onClick={() => onEditMachine(m)}
                        title="Edit Mesin"
                        className="p-1 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteMachine(m)}
                        title="Hapus Mesin"
                        disabled={Boolean(m.isDefault)}
                        className="p-1 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded disabled:opacity-30 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-slate-100 border-t border-slate-200 font-semibold text-slate-900">
                <td className="py-2.5 px-4" />
                <td className="py-2.5 px-4">TOTAL ASET MESIN</td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                  {formatRupiah(totalAset)}
                </td>
                <td />
              </tr>
              <tr className="bg-slate-50 border-t border-slate-200 font-medium text-slate-800 text-xs">
                <td className="py-2 px-4" />
                <td className="py-2 px-4">Perawatan Mesin (0,5%)</td>
                <td className="py-2 px-4 text-right font-mono tabular-nums">
                  {formatRupiah(perawatan)}
                </td>
                <td />
              </tr>
              <tr className="bg-slate-50 border-t border-slate-200 font-medium text-slate-800 text-xs">
                <td className="py-2 px-4" />
                <td className="py-2 px-4">Penyusutan Mesin (1,5%)</td>
                <td className="py-2 px-4 text-right font-mono tabular-nums">
                  {formatRupiah(penyusutan)}
                </td>
                <td />
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
}
