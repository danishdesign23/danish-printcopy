import React, { useMemo, useState } from 'react';
import { Check, CloudUpload, Copy, Download, Link2, Loader2, PlugZap } from 'lucide-react';
import { AsetMesinItem, BebanTetapItem, StoreIdentity } from '../types/bookkeeping';
import { STORE_IDENTITY, extractSpreadsheetId } from '../data/initialData';
import {
  generateAppsScriptJson,
  generateCodeGs,
  generateIndexHtml,
  generateLoginHtml,
} from '../generators/gasCode';
import {
  getGasUrlValidationHint,
  isValidGasWebAppUrl,
  testGasConnection,
} from '../utils/gasSync';

interface GasCodeViewProps {
  spreadsheetUrl: string;
  onChangeSpreadsheetUrl: (url: string, id: string) => void;
  gasWebAppUrl: string;
  gasAutoSync: boolean;
  gasSyncKey: string;
  gasLastSyncedAt?: string;
  isSyncing: boolean;
  activeMonthLabel: string;
  onChangeGasConfig: (patch: {
    gasWebAppUrl?: string;
    gasAutoSync?: boolean;
    gasSyncKey?: string;
  }) => void;
  onSyncActiveMonth: () => Promise<void>;
  asetMesin: AsetMesinItem[];
  bebanTetap: BebanTetapItem[];
  store?: StoreIdentity;
  defaultAdminUsername?: string;
}

type FileTab = 'Code.gs' | 'Login.html' | 'Index.html' | 'appsscript.json' | 'panduan';

export const GasCodeView: React.FC<GasCodeViewProps> = ({
  spreadsheetUrl,
  onChangeSpreadsheetUrl,
  gasWebAppUrl,
  gasAutoSync,
  gasSyncKey,
  gasLastSyncedAt,
  isSyncing,
  activeMonthLabel,
  onChangeGasConfig,
  onSyncActiveMonth,
  asetMesin,
  bebanTetap,
  store = STORE_IDENTITY,
  defaultAdminUsername = 'admin',
}) => {
  const [activeTab, setActiveTab] = useState<FileTab>('Code.gs');
  const [adminUser, setAdminUser] = useState(defaultAdminUsername);
  const [copiedFile, setCopiedFile] = useState<string | null>(null);
  const [testingConn, setTestingConn] = useState(false);
  const [connStatus, setConnStatus] = useState<{ ok: boolean; text: string } | null>(null);

  const spreadsheetId = extractSpreadsheetId(spreadsheetUrl) || 'GANTI_DENGAN_ID_SPREADSHEET_ANDA';
  const urlHint = getGasUrlValidationHint(gasWebAppUrl);
  const urlValid = isValidGasWebAppUrl(gasWebAppUrl);

  const handleTestConnection = async () => {
    setTestingConn(true);
    setConnStatus(null);
    try {
      const res = await testGasConnection(gasWebAppUrl, gasSyncKey);
      setConnStatus({
        ok: true,
        text: `Terkoneksi ke spreadsheet "${res.spreadsheetName || 'Google Sheets'}".`,
      });
    } catch (err) {
      setConnStatus({
        ok: false,
        text: err instanceof Error ? err.message : 'Gagal terhubung ke Google Apps Script.',
      });
    } finally {
      setTestingConn(false);
    }
  };

  const files = useMemo(() => {
    const opts = {
      spreadsheetId,
      adminUsername: adminUser || 'admin',
      store,
      asetMesin,
      bebanTetap,
    };
    return {
      'Code.gs': generateCodeGs(opts),
      'Login.html': generateLoginHtml(opts),
      'Index.html': generateIndexHtml(opts),
      'appsscript.json': generateAppsScriptJson(),
    };
  }, [spreadsheetId, adminUser, store, asetMesin, bebanTetap]);

  const handleCopy = async (fileName: 'Code.gs' | 'Login.html' | 'Index.html' | 'appsscript.json') => {
    try {
      await navigator.clipboard.writeText(files[fileName]);
      setCopiedFile(fileName);
      setTimeout(() => setCopiedFile(null), 1800);
    } catch {
      // Fallback textarea copy
      const ta = document.createElement('textarea');
      ta.value = files[fileName];
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopiedFile(fileName);
      setTimeout(() => setCopiedFile(null), 1800);
    }
  };

  const handleDownload = (fileName: 'Code.gs' | 'Login.html' | 'Index.html' | 'appsscript.json') => {
    const blob = new Blob([files[fileName]], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);
  };

  const columnMap = [
    ['B3:S3', 'Penjualan Digital', 'Baris 4–999 · Total baris 1000 · rumus m² (L), Total (N), Sub Total (Q)'],
    ['U3:AA3', 'Kas Harian', 'Baris 4–99 · Total baris 100 · Cash/Debit Digital & FC + OUT'],
    ['AC3:AH3', 'Pembelian Tinta & Bahan', 'Baris 4–99 · Total baris 100 · supplier tersimpan di Keterangan'],
    ['AJ3:AO3', 'Pembelian ATK', 'Baris 4–99 · Total baris 100 · otomatis update stok & HPP'],
    ['AQ3:AR32', 'Aset Mesin (25 Unit)', 'Total AR30 (Rp538.640.000) · Perawatan 0,5% (AR31) · Penyusutan 1,5% (AR32)'],
    ['AT3:AV34', 'Laporan Laba Rugi', 'Link otomatis ke V100:Z100, AG100, AN100, AR31, AR32 & 9+ pos beban tetap'],
  ];

  return (
    <div className="space-y-5">
      {/* Live Web App Sync Connection Card */}
      <div className="bg-white border border-[#E2E6EC] rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Koneksi Langsung URL Web App Google Apps Script
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Tempel URL deployment Web App (<span className="font-mono">.../exec</span>) dari Google Apps Script agar setiap input transaksi dapat langsung terkirim ke Google Sheets tanpa membuka editor script.
            </p>
          </div>
          {gasLastSyncedAt && (
            <div className="text-[11px] text-emerald-700 font-medium whitespace-nowrap shrink-0 tabular-nums">
              Terakhir sinkron:{' '}
              {new Date(gasLastSyncedAt).toLocaleString('id-ID', {
                day: '2-digit',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit',
              })}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 text-xs">
          <div className="md:col-span-8">
            <label className="block font-semibold text-slate-700 mb-1">
              URL Web App Deployment (<span className="font-mono">/exec</span>)
            </label>
            <input
              type="url"
              value={gasWebAppUrl}
              onChange={(e) => {
                onChangeGasConfig({ gasWebAppUrl: e.target.value });
                setConnStatus(null);
              }}
              placeholder="https://script.google.com/macros/s/AKfycb.../exec"
              className={`w-full px-3 py-2 border rounded-md font-mono text-xs ${
                urlHint ? 'border-amber-400 bg-amber-50/40' : 'border-slate-300'
              }`}
            />
            {urlHint ? (
              <div className="text-[11px] text-amber-800 mt-1">{urlHint}</div>
            ) : (
              <div className="text-[11px] text-slate-500 mt-1">
                Deploy ulang <span className="font-mono">Code.gs</span> terbaru sebagai <em>Aplikasi web</em> dengan akses <em>Siapa saja</em>, lalu tempel URL berakhiran <span className="font-mono">/exec</span>.
              </div>
            )}
          </div>
          <div className="md:col-span-4">
            <label className="block font-semibold text-slate-700 mb-1">
              Kunci Sinkronisasi (Opsional)
            </label>
            <input
              type="password"
              autoComplete="off"
              value={gasSyncKey}
              onChange={(e) => onChangeGasConfig({ gasSyncKey: e.target.value })}
              placeholder="Kosongkan jika tidak pakai SYNC_KEY"
              className="w-full px-3 py-2 border border-slate-300 rounded-md text-xs"
            />
            <div className="text-[11px] text-slate-500 mt-1">
              Harus sama dengan Script Property <span className="font-mono">SYNC_KEY</span> jika diisi.
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={gasAutoSync}
              onChange={(e) => onChangeGasConfig({ gasAutoSync: e.target.checked })}
              className="w-4 h-4 rounded border-slate-300 text-[#1E56A0] focus:ring-[#1E56A0]"
            />
            <span>
              <strong>Sinkronisasi otomatis</strong> saat simpan Penjualan, Pelunasan, Kas Harian, dan Pembelian
            </span>
          </label>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={!urlValid || testingConn}
              onClick={handleTestConnection}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-300 disabled:opacity-50 rounded-lg whitespace-nowrap"
            >
              {testingConn ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <PlugZap className="w-3.5 h-3.5" />
              )}
              {testingConn ? 'Menguji...' : 'Tes Koneksi'}
            </button>
            <button
              type="button"
              disabled={!urlValid || isSyncing}
              onClick={onSyncActiveMonth}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 rounded-lg whitespace-nowrap"
            >
              {isSyncing ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <CloudUpload className="w-3.5 h-3.5" />
              )}
              {isSyncing ? 'Mengirim...' : `Kirim / Sinkronkan ${activeMonthLabel}`}
            </button>
          </div>
        </div>

        {connStatus && (
          <div
            role={connStatus.ok ? 'status' : 'alert'}
            className={`text-xs rounded-lg px-3 py-2 border ${
              connStatus.ok
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-red-50 border-red-200 text-red-700'
            }`}
          >
            {connStatus.text}
          </div>
        )}
      </div>

      {/* Google Sheet Link Binding */}
      <div className="bg-white border border-[#E2E6EC] rounded-xl p-5 space-y-3">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Integrasi Link Google Sheets Otomatis</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Tempel URL atau ID Google Sheets Anda di bawah ini. ID akan disisipkan langsung ke dalam kode <span className="font-mono">Code.gs</span> (seluruh rumus &amp; posisi kolom sheet existing tetap dipertahankan).
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 text-xs">
          <div className="md:col-span-8">
            <label className="block font-semibold text-slate-700 mb-1">URL / ID Google Spreadsheet</label>
            <div className="relative">
              <Link2 className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={spreadsheetUrl}
                onChange={(e) => onChangeSpreadsheetUrl(e.target.value, extractSpreadsheetId(e.target.value))}
                placeholder="https://docs.google.com/spreadsheets/d/1ABC...XYZ/edit"
                className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-md font-mono text-xs"
              />
            </div>
            <div className="text-[11px] text-slate-500 mt-1">
              ID terdeteksi: <span className="font-mono text-slate-800 font-medium">{spreadsheetId}</span>
            </div>
          </div>
          <div className="md:col-span-4">
            <label className="block font-semibold text-slate-700 mb-1">Username Admin Awal</label>
            <input
              type="text"
              value={adminUser}
              onChange={(e) => setAdminUser(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono text-xs"
            />
            <div className="text-[11px] text-slate-500 mt-1">
              Password default: <span className="font-mono text-slate-800">danish123</span> (SHA-256)
            </div>
          </div>
        </div>
      </div>

      {/* File Tabs + Code Viewer */}
      <div className="bg-white border border-[#E2E6EC] rounded-xl overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-2.5 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-1 overflow-x-auto thin-scroll">
            {(['Code.gs', 'Login.html', 'Index.html', 'appsscript.json', 'panduan'] as FileTab[]).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === tab
                    ? 'bg-white text-slate-900 border border-slate-200 font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab === 'panduan' ? 'Panduan Pasang' : tab}
              </button>
            ))}
          </div>

          {activeTab !== 'panduan' && (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleCopy(activeTab)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-md whitespace-nowrap"
              >
                {copiedFile === activeTab ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedFile === activeTab ? 'Tersalin' : 'Salin Kode'}
              </button>
              <button
                type="button"
                onClick={() => handleDownload(activeTab)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#1E56A0] hover:bg-[#163F77] rounded-md whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                Unduh {activeTab}
              </button>
            </div>
          )}
        </div>

        {activeTab === 'panduan' ? (
          <div className="p-6 space-y-6 text-sm text-slate-700">
            <div className="space-y-3">
              <h3 className="text-base font-bold text-slate-900">Langkah Pemasangan di Google Sheets</h3>
              <ol className="list-decimal pl-5 space-y-2.5 text-xs sm:text-sm leading-relaxed">
                <li>Buka file Google Sheets pembukuan Danish Printcopy Anda (atau buat spreadsheet baru).</li>
                <li>Klik menu <strong>Ekstensi &rarr; Apps Script</strong> untuk membuka editor Google Apps Script.</li>
                <li>Hapus kode bawaan di <code>Code.gs</code>, lalu salin-tempel isi tab <strong>Code.gs</strong> dari halaman ini.</li>
                <li>Klik ikon <strong>+ (File) &rarr; HTML</strong>, beri nama persis <code>Login</code> lalu tempel isi tab <strong>Login.html</strong>. Ulangi untuk file <code>Index</code> dengan isi tab <strong>Index.html</strong>.</li>
                <li>Pada pengaturan project Apps Script, aktifkan tampilan <code>appsscript.json</code> jika ingin menyesuaikan zona waktu <code>Asia/Jakarta</code>, lalu tempel isi <strong>appsscript.json</strong>.</li>
                <li>Pilih fungsi <code>inisialisasiSpreadsheetAwal</code> di toolbar atas editor, lalu klik <strong>Jalankan</strong> (beri izin akses Google Sheets saat diminta).</li>
                <li>Pilih fungsi <code>pasangTriggerBulanan</code> lalu klik <strong>Jalankan</strong> agar setiap tanggal 1 pukul 00:05 WIB sheet bulan berikutnya dibuat otomatis dengan format &amp; rumus yang sama.</li>
                <li>Klik <strong>Terapkan &rarr; Deployment baru &rarr; Aplikasi web</strong>. Pilih <em>Jalankan sebagai: Saya</em> dan <em>Siapa yang memiliki akses: Siapa saja</em>. Buka URL Web App yang muncul — halaman Login Admin Danish Printcopy siap digunakan!</li>
                <li><strong>Sinkronisasi langsung dari aplikasi ini:</strong> Salin URL Web App berakhiran <code>/exec</code> yang didapat dari langkah 8, tempel ke kolom <strong>URL Web App Deployment</strong> di bagian atas halaman ini, klik <strong>Tes Koneksi</strong>, lalu aktifkan <strong>Sinkronisasi otomatis</strong>.</li>
              </ol>
            </div>

            <div>
              <h4 className="text-sm font-bold text-slate-900 mb-2">Pemetaan Kolom Existing yang Dipertahankan</h4>
              <div className="border border-slate-200 rounded-lg overflow-hidden">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                      <th className="px-4 py-2.5 text-left font-semibold">Range</th>
                      <th className="px-4 py-2.5 text-left font-semibold">Modul</th>
                      <th className="px-4 py-2.5 text-left font-semibold">Keterangan Rumus</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {columnMap.map(([range, mod, desc]) => (
                      <tr key={range}>
                        <td className="px-4 py-2.5 font-mono font-semibold text-slate-900 whitespace-nowrap">{range}</td>
                        <td className="px-4 py-2.5 font-medium text-slate-800 whitespace-nowrap">{mod}</td>
                        <td className="px-4 py-2.5 text-slate-600">{desc}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ) : (
          <pre className="p-5 bg-[#0F172A] text-slate-100 font-mono text-[12px] leading-relaxed overflow-x-auto max-h-[560px] thin-scroll">
            <code>{files[activeTab]}</code>
          </pre>
        )}
      </div>
    </div>
  );
};
