import { useMemo, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Upload,
  X,
} from 'lucide-react';
import { formatRupiah } from '../../lib/formulas';
import {
  downloadOrderTemplateCsv,
  downloadOrderTemplateExcel,
  IMPORT_YEARS,
  parseOrderImportFile,
  type ImportYear,
  type ParsedImportResult,
} from '../../lib/orderImport';
import type { OrderInput, OrderRecord } from '../../lib/types';

interface ImportOrdersModalProps {
  open: boolean;
  existingOrders: OrderRecord[];
  onClose: () => void;
  onImport: (
    inputs: OrderInput[],
    options: {
      createCashEntries: boolean;
      onProgress: (saved: number, total: number) => void;
    }
  ) => Promise<{ importedCount: number; cashCreatedCount: number }>;
}

export function ImportOrdersModal({
  open,
  existingOrders,
  onClose,
  onImport,
}: ImportOrdersModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [parsing, setParsing] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState('');
  const [parsed, setParsed] = useState<ParsedImportResult | null>(null);

  const [selectedYears, setSelectedYears] = useState<Set<ImportYear>>(
    () => new Set(IMPORT_YEARS)
  );
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const [createCashEntries, setCreateCashEntries] = useState(false);
  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState<{ saved: number; total: number } | null>(null);

  const resetState = () => {
    setParsed(null);
    setError('');
    setProgress(null);
    setParsing(false);
    setImporting(false);
    setSelectedYears(new Set(IMPORT_YEARS));
    setSkipDuplicates(true);
    setCreateCashEntries(false);
  };

  const handleClose = () => {
    if (importing) return;
    resetState();
    onClose();
  };

  const processFile = async (file: File) => {
    const ext = file.name.toLowerCase().split('.').pop() || '';
    if (!['xlsx', 'xls', 'csv'].includes(ext)) {
      setError('Format file harus Excel (.xlsx / .xls) atau CSV (.csv).');
      return;
    }
    setError('');
    setParsing(true);
    setParsed(null);
    try {
      const result = await parseOrderImportFile(file, existingOrders);
      setParsed(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membaca file Excel/CSV.');
    } finally {
      setParsing(false);
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) void processFile(file);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void processFile(file);
  };

  const toggleYear = (y: ImportYear) => {
    setSelectedYears((prev) => {
      const next = new Set(prev);
      if (next.has(y)) next.delete(y);
      else next.add(y);
      return next;
    });
  };

  const evaluation = useMemo(() => {
    if (!parsed) {
      return {
        yearCounts: {} as Record<string, number>,
        readyRows: [] as ParsedImportResult['rows'],
        dupCount: 0,
        outsideYearCount: 0,
        invalidCount: 0,
        totalValue: 0,
      };
    }

    const yearCounts: Record<string, number> = {};
    for (const y of IMPORT_YEARS) yearCounts[y] = 0;

    const readyRows: ParsedImportResult['rows'] = [];
    let dupCount = 0;
    let outsideYearCount = 0;
    let invalidCount = 0;
    let totalValue = 0;

    for (const row of parsed.rows) {
      if (row.year && row.year in yearCounts) {
        yearCounts[row.year] += 1;
      }

      if (row.skipReason === 'invalid_date' || row.skipReason === 'missing_product') {
        invalidCount += 1;
        continue;
      }
      if (!row.year || !selectedYears.has(row.year as ImportYear)) {
        outsideYearCount += 1;
        continue;
      }
      if (skipDuplicates && row.isDuplicateNota) {
        dupCount += 1;
        continue;
      }
      readyRows.push(row);
      totalValue += row.subTotal;
    }

    return {
      yearCounts,
      readyRows,
      dupCount,
      outsideYearCount,
      invalidCount,
      totalValue,
    };
  }, [parsed, selectedYears, skipDuplicates]);

  const handleConfirmImport = async () => {
    if (evaluation.readyRows.length === 0) return;
    setError('');
    setImporting(true);
    setProgress({ saved: 0, total: evaluation.readyRows.length });
    try {
      await onImport(
        evaluation.readyRows.map((r) => r.input),
        {
          createCashEntries,
          onProgress: (saved, total) => setProgress({ saved, total }),
        }
      );
      resetState();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengimpor data ke penyimpanan lokal.');
    } finally {
      setImporting(false);
    }
  };

  if (!open) return null;

  const previewRows = parsed ? parsed.rows.slice(0, 30) : [];
  const totalAfterImport = existingOrders.length + evaluation.readyRows.length;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-[1px] flex items-center justify-center p-4 no-print">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="import-orders-title"
        className="bg-white border border-slate-200 rounded-lg w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden shadow-xl"
      >
        {/* Header */}
        <div className="px-5 py-4 bg-[#1e3a8a] text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <FileSpreadsheet className="w-5 h-5 text-blue-100 shrink-0" />
            <div>
              <h2 id="import-orders-title" className="text-base font-semibold">
                Import Massal Order Digital (2021–2026)
              </h2>
              <p className="text-xs text-blue-100 mt-0.5">
                Unggah arsip Excel (.xlsx / .xls) atau CSV (.csv), pratinjau hasil, lalu simpan sekaligus.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={importing}
            onClick={handleClose}
            aria-label="Tutup modal impor"
            className="p-1.5 rounded hover:bg-white/10 disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Template Downloads */}
          <div className="bg-slate-50 border border-slate-200 rounded-md p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-slate-600">
              <p className="font-semibold text-slate-800">Belum punya format yang sesuai?</p>
              <p className="mt-0.5">
                Unduh template resmi lalu tempel data 2021–2026 Anda. Kolom umum seperti{' '}
                <span className="font-mono text-slate-800">Tgl, Pelanggan, Produk, Qty, Harga</span>{' '}
                juga dikenali otomatis.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={downloadOrderTemplateExcel}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-md hover:bg-emerald-100 whitespace-nowrap transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Template Excel</span>
              </button>
              <button
                type="button"
                onClick={downloadOrderTemplateCsv}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-100 whitespace-nowrap transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Template CSV</span>
              </button>
            </div>
          </div>

          {/* Dropzone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            onClick={() => !parsing && !importing && fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-lg px-5 py-7 text-center cursor-pointer transition-colors ${
              dragging
                ? 'border-blue-700 bg-blue-50/70'
                : 'border-slate-300 bg-white hover:border-blue-800 hover:bg-slate-50/60'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv"
              onChange={handleFileChange}
              className="hidden"
            />
            <Upload className="w-7 h-7 text-blue-900 mx-auto mb-2" />
            <p className="text-sm font-medium text-slate-900">
              {parsing
                ? 'Membaca dan menganalisis file...'
                : parsed
                  ? `File terpilih: ${parsed.fileName}`
                  : 'Klik untuk memilih file atau seret ke sini'}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Mendukung .xlsx, .xls, dan .csv · Format tanggal otomatis (YYYY-MM-DD, DD/MM/YYYY, atau tanggal Excel)
            </p>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-md p-3 flex items-start gap-2 text-xs text-red-800">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {parsed && (
            <div className="space-y-4">
              {/* Year Filter Chips */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-slate-800">
                    Filter Tahun Data (2021–2026) · Sheet:{' '}
                    <span className="font-mono text-blue-900">{parsed.sheetName}</span>
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedYears(
                        selectedYears.size === IMPORT_YEARS.length
                          ? new Set()
                          : new Set(IMPORT_YEARS)
                      )
                    }
                    className="text-[11px] font-medium text-blue-900 hover:underline"
                  >
                    {selectedYears.size === IMPORT_YEARS.length ? 'Hapus semua' : 'Pilih semua tahun'}
                  </button>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {IMPORT_YEARS.map((y) => {
                    const active = selectedYears.has(y);
                    const count = evaluation.yearCounts[y] || 0;
                    return (
                      <button
                        key={y}
                        type="button"
                        onClick={() => toggleYear(y)}
                        className={`px-2.5 py-2 rounded-md border text-center transition-colors ${
                          active
                            ? 'bg-blue-900 text-white border-blue-900'
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <span className="block font-mono tabular-nums text-xs font-semibold">
                          {y}
                        </span>
                        <span
                          className={`block font-mono tabular-nums text-[10.5px] ${
                            active ? 'text-blue-100' : 'text-slate-400'
                          }`}
                        >
                          {count} baris
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Options */}
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-md px-3.5 py-2.5">
                <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={skipDuplicates}
                    onChange={(e) => setSkipDuplicates(e.target.checked)}
                    className="rounded border-slate-300 text-blue-900 focus:ring-blue-900"
                  />
                  <span>Lewati No. Nota yang sudah ada (cegah duplikat)</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={createCashEntries}
                    onChange={(e) => setCreateCashEntries(e.target.checked)}
                    className="rounded border-slate-300 text-teal-700 focus:ring-teal-700"
                  />
                  <span>Catat otomatis ke Kas Harian (biarkan mati untuk arsip lama)</span>
                </label>
              </div>

              {/* Summary Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="bg-emerald-50 border border-emerald-200 rounded-md p-3">
                  <p className="text-emerald-800">Siap Diimpor</p>
                  <p className="font-mono tabular-nums text-base font-bold text-emerald-700 mt-0.5">
                    {evaluation.readyRows.length} baris
                  </p>
                  <p className="font-mono tabular-nums text-[10.5px] text-emerald-700/80 truncate">
                    {formatRupiah(evaluation.totalValue)}
                  </p>
                </div>
                <div className="bg-amber-50 border border-amber-200 rounded-md p-3">
                  <p className="text-amber-800">Duplikat Dilewati</p>
                  <p className="font-mono tabular-nums text-base font-bold text-amber-700 mt-0.5">
                    {evaluation.dupCount}
                  </p>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-md p-3">
                  <p className="text-slate-600">Di Luar Tahun Dipilih</p>
                  <p className="font-mono tabular-nums text-base font-bold text-slate-800 mt-0.5">
                    {evaluation.outsideYearCount}
                  </p>
                </div>
                <div className="bg-red-50 border border-red-200 rounded-md p-3">
                  <p className="text-red-800">Data Tidak Valid</p>
                  <p className="font-mono tabular-nums text-base font-bold text-red-700 mt-0.5">
                    {evaluation.invalidCount}
                  </p>
                </div>
              </div>

              {totalAfterImport > 1000 && (
                <div className="bg-amber-50 border border-amber-200 rounded-md px-3.5 py-2 text-[11px] text-amber-900">
                  Perhatian: Total order setelah impor akan menjadi{' '}
                  <strong className="font-mono tabular-nums">{totalAfterImport}</strong> baris.
                  Saat ini tampilan Order Digital memuat hingga <strong className="font-mono">1000</strong>{' '}
                  baris sekaligus.
                </div>
              )}

              {/* Preview Table */}
              <div className="border border-slate-200 rounded-lg overflow-hidden">
                <div className="px-3.5 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800">
                    Pratinjau Data ({previewRows.length} dari {parsed.rows.length} baris)
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Kolom terbaca: {parsed.detectedColumns.length}
                  </span>
                </div>
                <div className="overflow-x-auto sheet-scroll max-h-64">
                  <table className="w-full text-left border-collapse text-[11px]">
                    <thead className="sticky top-0 bg-slate-100 text-slate-700 font-semibold border-b border-slate-200">
                      <tr>
                        <th className="py-2 px-2.5 whitespace-nowrap">BARIS</th>
                        <th className="py-2 px-2.5 whitespace-nowrap">STATUS IMPOR</th>
                        <th className="py-2 px-2.5 whitespace-nowrap">NO. NOTA</th>
                        <th className="py-2 px-2.5 whitespace-nowrap">TANGGAL</th>
                        <th className="py-2 px-2.5 whitespace-nowrap">CUSTOMER</th>
                        <th className="py-2 px-2.5 whitespace-nowrap">PRODUK</th>
                        <th className="py-2 px-2.5 whitespace-nowrap text-right">QTY</th>
                        <th className="py-2 px-2.5 whitespace-nowrap text-right">SUB TOTAL</th>
                        <th className="py-2 px-2.5 whitespace-nowrap">BAYAR</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {previewRows.map((row) => {
                        const isInvalid =
                          row.skipReason === 'invalid_date' || row.skipReason === 'missing_product';
                        const isOutYear =
                          !isInvalid && (!row.year || !selectedYears.has(row.year as ImportYear));
                        const isDup = !isInvalid && !isOutYear && skipDuplicates && row.isDuplicateNota;
                        const ok = !isInvalid && !isOutYear && !isDup;

                        return (
                          <tr
                            key={`${row.rowNumber}-${row.noNota}`}
                            className={ok ? 'bg-white' : 'bg-slate-50/70 text-slate-400'}
                          >
                            <td className="py-1.5 px-2.5 font-mono tabular-nums">{row.rowNumber}</td>
                            <td className="py-1.5 px-2.5 whitespace-nowrap">
                              {ok ? (
                                <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                                  <CheckCircle2 className="w-3 h-3" />
                                  Siap
                                </span>
                              ) : isInvalid ? (
                                <span className="text-red-700 font-medium">
                                  {row.skipReason === 'invalid_date'
                                    ? 'Tanggal salah'
                                    : 'Produk kosong'}
                                </span>
                              ) : isDup ? (
                                <span className="text-amber-700 font-medium">Duplikat</span>
                              ) : (
                                <span className="text-slate-500">Lewat tahun</span>
                              )}
                            </td>
                            <td className="py-1.5 px-2.5 font-mono whitespace-nowrap">
                              {row.noNota}
                            </td>
                            <td className="py-1.5 px-2.5 font-mono whitespace-nowrap">
                              {row.tanggal || '-'}
                            </td>
                            <td className="py-1.5 px-2.5 max-w-[140px] truncate">
                              {row.input.namaCustomer}
                            </td>
                            <td className="py-1.5 px-2.5 max-w-[170px] truncate">
                              {row.input.namaProduk}
                            </td>
                            <td className="py-1.5 px-2.5 font-mono tabular-nums text-right">
                              {row.input.jumlah}
                            </td>
                            <td className="py-1.5 px-2.5 font-mono tabular-nums text-right font-medium text-slate-800">
                              {formatRupiah(row.subTotal)}
                            </td>
                            <td className="py-1.5 px-2.5 whitespace-nowrap">{row.input.status}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {importing && progress && (
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs text-slate-700 font-medium">
                    <span>Menyimpan ke Order Digital...</span>
                    <span className="font-mono tabular-nums">
                      {progress.saved} / {progress.total}
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-900 rounded-full transition-all"
                      style={{
                        width: `${Math.min(100, Math.round((progress.saved / Math.max(1, progress.total)) * 100))}%`,
                      }}
                    />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            disabled={importing}
            onClick={handleClose}
            className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-100 disabled:opacity-50"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={importing || parsing || evaluation.readyRows.length === 0}
            onClick={handleConfirmImport}
            className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-medium text-white bg-blue-900 rounded-md hover:bg-blue-800 disabled:opacity-50 transition-colors"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>
              {importing
                ? 'Mengimpor...'
                : `Import ${evaluation.readyRows.length} Order`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
