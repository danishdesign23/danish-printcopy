import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Receipt,
  Wallet,
  ShoppingBag,
  Droplets,
  Cpu,
  FileSpreadsheet,
  BookOpen,
  Users,
  Boxes,
  Code2,
  Plus,
  LogOut,
  X,
  QrCode,
  Download,
  Settings,
} from 'lucide-react';
import { ModuleKey, StoreIdentity } from '../types/bookkeeping';

interface SidebarProps {
  activeModule: ModuleKey;
  onSelectModule: (key: ModuleKey) => void;
  monthKeys: string[];
  activeMonthKey: string;
  monthLabels: Record<string, string>;
  onSelectMonth: (key: string) => void;
  onCreateNextMonth: () => void;
  lowStockCount: number;
  store: StoreIdentity;
  onLogout: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

interface NavItem {
  key: ModuleKey;
  label: string;
  icon: React.FC<{ className?: string }>;
  group: 'Operasional' | 'Master Data' | 'Integrasi';
}

const NAV_ITEMS: NavItem[] = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, group: 'Operasional' },
  { key: 'penjualan', label: 'Penjualan Digital', icon: Receipt, group: 'Operasional' },
  { key: 'kas_harian', label: 'Kas Harian', icon: Wallet, group: 'Operasional' },
  { key: 'pembelian_bahan', label: 'Bahan Digital Printing', icon: Droplets, group: 'Operasional' },
  { key: 'pembelian_atk', label: 'Pembelian ATK', icon: ShoppingBag, group: 'Operasional' },
  { key: 'laba_rugi', label: 'Laporan Laba Rugi', icon: FileSpreadsheet, group: 'Operasional' },
  { key: 'aset_mesin', label: 'Aset Mesin', icon: Cpu, group: 'Master Data' },
  { key: 'katalog', label: 'Katalog Produk', icon: BookOpen, group: 'Master Data' },
  { key: 'pelanggan', label: 'Data Pelanggan', icon: Users, group: 'Master Data' },
  { key: 'stok', label: 'Stok Bahan', icon: Boxes, group: 'Master Data' },
  { key: 'gas_code', label: 'Kode Apps Script', icon: Code2, group: 'Integrasi' },
  { key: 'pengaturan', label: 'Pengaturan', icon: Settings, group: 'Integrasi' },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeModule,
  onSelectModule,
  monthKeys,
  activeMonthKey,
  monthLabels,
  onSelectMonth,
  onCreateNextMonth,
  lowStockCount,
  store,
  onLogout,
  mobileOpen,
  onCloseMobile,
}) => {
  const groups: Array<'Operasional' | 'Master Data' | 'Integrasi'> = [
    'Operasional',
    'Master Data',
    'Integrasi',
  ];
  const [showQris, setShowQris] = useState(false);

  useEffect(() => {
    if (!showQris) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowQris(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showQris]);

  const handleNav = (key: ModuleKey) => {
    onSelectModule(key);
    onCloseMobile();
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-slate-900/50 z-40 lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`no-print fixed lg:sticky top-0 left-0 z-50 h-screen w-[272px] shrink-0 overflow-hidden text-slate-100 flex flex-col transition-transform duration-200 bg-[#0F172A] ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <img
          src="/assets/aistudio/Screenshot_2026-12-22_at_21-00-25_80ecf657918558eeef8da3ee4cef326e4517d34e6c69d950.jpg__JPEG_Image_3840___2160_pixels____Scaled__44___fdb523d4.png"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-slate-950/70 via-slate-950/60 to-slate-950/85 pointer-events-none"
        />

        {/* Business Identity Header */}
        <div className="relative z-10 px-5 pt-5 pb-4 border-b border-white/15">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="mb-1.5">
                <img
                  src="/assets/aistudio/logo_danish_4_6933e59b.png"
                  alt={store.namaPendek}
                  className="w-[145px] h-auto max-w-full object-contain object-left block"
                />
              </div>
              <div className="text-xs text-slate-200 mt-0.5">
                {store.subjudul}
              </div>
            </div>
            <button
              type="button"
              onClick={onCloseMobile}
              className="lg:hidden p-1 text-slate-200 hover:text-white"
              aria-label="Tutup menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="mt-3 text-[11px] leading-relaxed text-slate-200 space-y-0.5">
            <div>{store.alamat}</div>
            <div className="tabular-nums text-white">{store.telepon}</div>
            <div>IG {store.instagram} · TikTok {store.tiktok}</div>
          </div>
        </div>

        {/* Month Sheet Selector */}
        <div className="relative z-10 px-4 py-3 border-b border-white/15">
          <label htmlFor="month-sheet-select" className="block text-[11px] text-slate-200 mb-1.5">
            Sheet Bulan Aktif
          </label>
          <div className="flex items-center gap-1.5">
            <select
              id="month-sheet-select"
              value={activeMonthKey}
              onChange={(e) => onSelectMonth(e.target.value)}
              className="flex-1 min-w-0 bg-slate-950/60 backdrop-blur-sm border border-white/20 text-white text-xs font-medium rounded-md px-2.5 py-2 focus:outline-none focus:border-sky-400"
            >
              {monthKeys.map((k) => (
                <option key={k} value={k} className="bg-slate-900 text-white">
                  {monthLabels[k]}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={onCreateNextMonth}
              title="Buat sheet bulan berikutnya otomatis"
              className="shrink-0 p-2 bg-[#1E56A0]/90 hover:bg-[#163F77] text-white rounded-md transition-colors"
              aria-label="Tambah sheet bulan berikutnya"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="relative z-10 flex-1 overflow-y-auto thin-scroll px-3 py-3 space-y-4">
          {groups.map((group) => (
            <div key={group}>
              <div className="px-2.5 mb-1.5 text-[11px] font-medium text-slate-300">
                {group}
              </div>
              <div className="space-y-0.5">
                {NAV_ITEMS.filter((item) => item.group === group).map((item) => {
                  const Icon = item.icon;
                  const active = activeModule === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => handleNav(item.key)}
                      className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-md text-[13px] transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-[#1E56A0]/90 text-white font-semibold'
                          : 'text-slate-100 hover:bg-white/15 hover:text-white'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 truncate">
                        <Icon className="w-4 h-4 shrink-0 opacity-95" />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {item.key === 'stok' && lowStockCount > 0 && (
                        <span
                          className={`text-[11px] tabular-nums shrink-0 ${
                            active ? 'text-amber-200' : 'text-amber-300'
                          }`}
                        >
                          {lowStockCount} min
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Bank Info & Logout */}
        <div className="relative z-10 p-4 border-t border-white/15 space-y-3">
          <div className="bg-slate-950/60 backdrop-blur-sm border border-white/15 rounded-lg px-3 py-2.5">
            <div className="text-[10px] text-slate-300">Rekening {store.rekeningBank}</div>
            <div className="text-xs font-semibold text-white truncate">{store.rekeningNama}</div>
            <div className="text-xs text-sky-300 tabular-nums mt-0.5">
              {store.rekeningNomor}
            </div>
            <button
              type="button"
              onClick={() => setShowQris(true)}
              className="mt-2 pt-2 border-t border-white/15 w-full flex items-center justify-center gap-1.5 text-[11px] font-semibold text-sky-300 hover:text-white transition-colors"
            >
              <QrCode className="w-3.5 h-3.5 shrink-0" />
              <span>Lihat QRIS Pembayaran</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-md bg-slate-950/50 backdrop-blur-sm border border-white/25 text-white hover:bg-white/15 text-xs font-medium transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Keluar Admin</span>
          </button>
        </div>
      </aside>

      {showQris && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="QRIS Pembayaran Danish Printcopy"
          onClick={() => setShowQris(false)}
          className="no-print fixed inset-0 z-[60] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xl"
          >
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">QRIS Pembayaran</h3>
                <p className="text-xs text-slate-500 tabular-nums">
                  {store.namaPendek.toUpperCase()} — NMID: {store.qrisNmid || 'ID1025456533021'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowQris(false)}
                aria-label="Tutup QRIS"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 bg-slate-50 flex items-center justify-center">
              <img
                src="/assets/aistudio/Qris_Danish_Printcopy_3485d0f5.png"
                alt="QRIS Pembayaran Danish Printcopy"
                className="w-full max-h-[65vh] object-contain rounded-lg bg-white border border-slate-200"
              />
            </div>
            <div className="px-5 py-3.5 border-t border-slate-200 flex items-center justify-end gap-2">
              <a
                href="/assets/aistudio/Qris_Danish_Printcopy_3485d0f5.png"
                download="QRIS-Danish-Printcopy.png"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#1E56A0] hover:bg-[#163F77] text-white transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Unduh QRIS</span>
              </a>
              <button
                type="button"
                onClick={() => setShowQris(false)}
                className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-100 transition-colors"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
