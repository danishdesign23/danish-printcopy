import { Fragment, useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  FileDown,
  MessageCircle,
  Printer,
  Search,
  Banknote,
} from 'lucide-react';
import {
  buildWhatsAppNotaUrl,
  exportToCsv,
  formatRupiah,
  getOrderPaymentState,
  normalizeWhatsAppPhone,
} from '../../lib/formulas';
import type { CustomerSummary, OrderRecord } from '../../lib/types';

interface CustomersViewProps {
  customers: CustomerSummary[];
  onPrintOrder: (order: OrderRecord) => void;
  onSettleOrder: (order: OrderRecord) => void;
}

export function CustomersView({
  customers,
  onPrintOrder,
  onSettleOrder,
}: CustomersViewProps) {
  const [search, setSearch] = useState('');
  const [onlyDebt, setOnlyDebt] = useState(false);
  const [expandedKey, setExpandedKey] = useState<string | null>(null);

  const visibleCustomers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      if (onlyDebt && c.totalPiutang <= 0) return false;
      if (!q) return true;
      return (
        c.namaCustomer.toLowerCase().includes(q) ||
        c.noTelepon.toLowerCase().includes(q) ||
        c.platform.toLowerCase().includes(q)
      );
    });
  }, [customers, search, onlyDebt]);

  const totals = useMemo(
    () =>
      customers.reduce(
        (acc, c) => ({
          omzet: acc.omzet + c.totalBelanja,
          piutang: acc.piutang + c.totalPiutang,
          withDebt: acc.withDebt + (c.totalPiutang > 0 ? 1 : 0),
        }),
        { omzet: 0, piutang: 0, withDebt: 0 }
      ),
    [customers]
  );

  const handleExport = () => {
    exportToCsv(
      'database-pelanggan-danish-printcopy.csv',
      ['NAMA CUSTOMER', 'NO. TELEPON', 'PLATFORM', 'JUMLAH ORDER', 'TOTAL BELANJA', 'SUDAH DIBAYAR', 'TOTAL PIUTANG', 'ORDER TERAKHIR'],
      visibleCustomers.map((c) => [
        c.namaCustomer,
        c.noTelepon,
        c.platform,
        c.totalOrders,
        c.totalBelanja,
        c.totalDibayar,
        c.totalPiutang,
        c.lastOrderDate,
      ])
    );
  };

  return (
    <div className="space-y-4">
      {/* KPI strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <p className="text-xs text-slate-500">Total Pelanggan Terdata</p>
          <p className="mt-1.5 text-xl font-semibold font-mono tabular-nums text-slate-900">
            {customers.length} pelanggan
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <p className="text-xs text-slate-500">Total Nilai Transaksi (LTV)</p>
          <p className="mt-1.5 text-xl font-semibold font-mono tabular-nums text-blue-900">
            {formatRupiah(totals.omzet)}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <p className="text-xs text-slate-500">Total Piutang Pelanggan</p>
          <p
            className={`mt-1.5 text-xl font-semibold font-mono tabular-nums ${
              totals.piutang > 0 ? 'text-red-700' : 'text-emerald-700'
            }`}
          >
            {formatRupiah(totals.piutang)}{' '}
            {totals.withDebt > 0 && (
              <span className="text-xs font-normal text-slate-500">
                ({totals.withDebt} belum lunas)
              </span>
            )}
          </p>
        </div>
      </div>

      {/* Toolbar */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama pelanggan, telepon, platform..."
              className="w-full pl-9 pr-3 py-1.5 text-sm border border-slate-200 rounded-md"
            />
          </div>
          <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={onlyDebt}
              onChange={(e) => setOnlyDebt(e.target.checked)}
              className="rounded border-slate-300 text-red-700 focus:ring-red-700"
            />
            <span>Hanya yang memiliki piutang</span>
          </label>
        </div>
        <button
          type="button"
          onClick={handleExport}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 whitespace-nowrap shrink-0 transition-colors"
        >
          <FileDown className="w-3.5 h-3.5" />
          <span>Ekspor CSV</span>
        </button>
      </div>

      {/* Directory Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        {visibleCustomers.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="text-sm font-medium text-slate-700">Belum ada data pelanggan</p>
            <p className="text-xs text-slate-500 mt-1">
              Database pelanggan otomatis terisi dari setiap transaksi di Order Digital.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto sheet-scroll">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#0f172a] text-white font-semibold">
                  <th className="py-2.5 px-3 w-8" />
                  <th className="py-2.5 px-4 whitespace-nowrap">NAMA PELANGGAN</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">NO. TELEPON</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">PLATFORM</th>
                  <th className="py-2.5 px-4 whitespace-nowrap text-center">ORDER</th>
                  <th className="py-2.5 px-4 whitespace-nowrap text-right">TOTAL BELANJA</th>
                  <th className="py-2.5 px-4 whitespace-nowrap text-right">PIUTANG</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">TERAKHIR</th>
                  <th className="py-2.5 px-4 whitespace-nowrap text-center">KONTAK</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleCustomers.map((c) => {
                  const isExpanded = expandedKey === c.key;
                  const waPhone = normalizeWhatsAppPhone(c.noTelepon);
                  const chatUrl = waPhone
                    ? `https://wa.me/${waPhone}?text=${encodeURIComponent(
                        `Halo ${c.namaCustomer}, ini dari Danish Printcopy.`
                      )}`
                    : null;

                  return (
                    <Fragment key={c.key}>
                      <tr
                        onClick={() => setExpandedKey(isExpanded ? null : c.key)}
                        className="hover:bg-slate-50 cursor-pointer transition-colors"
                      >
                        <td className="py-2.5 px-3 text-slate-400">
                          {isExpanded ? (
                            <ChevronDown className="w-4 h-4" />
                          ) : (
                            <ChevronRight className="w-4 h-4" />
                          )}
                        </td>
                        <td className="py-2.5 px-4 font-semibold text-slate-900 whitespace-nowrap">
                          {c.namaCustomer}
                        </td>
                        <td className="py-2.5 px-4 font-mono text-slate-600 whitespace-nowrap">
                          {c.noTelepon || '-'}
                        </td>
                        <td className="py-2.5 px-4 text-slate-600 whitespace-nowrap">
                          {c.platform}
                        </td>
                        <td className="py-2.5 px-4 font-mono tabular-nums text-center text-slate-800">
                          {c.totalOrders}
                        </td>
                        <td className="py-2.5 px-4 font-mono tabular-nums text-right font-semibold text-slate-900 whitespace-nowrap">
                          {formatRupiah(c.totalBelanja)}
                        </td>
                        <td
                          className={`py-2.5 px-4 font-mono tabular-nums text-right font-semibold whitespace-nowrap ${
                            c.totalPiutang > 0 ? 'text-red-700' : 'text-emerald-700'
                          }`}
                        >
                          {c.totalPiutang > 0 ? formatRupiah(c.totalPiutang) : 'Lunas'}
                        </td>
                        <td className="py-2.5 px-4 font-mono text-slate-500 whitespace-nowrap">
                          {c.lastOrderDate}
                        </td>
                        <td
                          className="py-2.5 px-4 text-center whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {chatUrl ? (
                            <a
                              href={chatUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded hover:opacity-90"
                            >
                              <MessageCircle className="w-3 h-3" />
                              <span>WhatsApp</span>
                            </a>
                          ) : (
                            <span className="text-slate-400">-</span>
                          )}
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr key={`${c.key}-detail`} className="bg-slate-50">
                          <td colSpan={9} className="p-4">
                            <p className="text-[11px] font-semibold text-slate-600 uppercase tracking-wide mb-2">
                              Riwayat Order ({c.orders.length} nota)
                            </p>
                            <div className="border border-slate-200 rounded-md overflow-hidden bg-white">
                              <table className="w-full text-left border-collapse text-xs">
                                <thead>
                                  <tr className="bg-slate-100 text-slate-600 font-semibold">
                                    <th className="py-2 px-3">Nota</th>
                                    <th className="py-2 px-3">Tanggal</th>
                                    <th className="py-2 px-3">Produk</th>
                                    <th className="py-2 px-3 text-right">Total</th>
                                    <th className="py-2 px-3 text-right">Sisa</th>
                                    <th className="py-2 px-3">Status</th>
                                    <th className="py-2 px-3 text-right">Aksi</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                  {c.orders.map((ord) => {
                                    const pay = getOrderPaymentState(ord);
                                    const waNota = buildWhatsAppNotaUrl(ord);
                                    return (
                                      <tr key={ord.id}>
                                        <td className="py-2 px-3 font-mono text-slate-800">
                                          {ord.noNota}
                                        </td>
                                        <td className="py-2 px-3 font-mono text-slate-600">
                                          {ord.tanggal}
                                        </td>
                                        <td className="py-2 px-3 text-slate-700">
                                          {ord.namaProduk}
                                        </td>
                                        <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-900">
                                          {formatRupiah(ord.subTotal)}
                                        </td>
                                        <td
                                          className={`py-2 px-3 text-right font-mono tabular-nums font-medium ${
                                            pay.isUnpaid ? 'text-red-700' : 'text-emerald-700'
                                          }`}
                                        >
                                          {pay.isUnpaid ? formatRupiah(pay.sisaTagihan) : 'Rp0'}
                                        </td>
                                        <td className="py-2 px-3 text-slate-700">{ord.status}</td>
                                        <td className="py-2 px-3 text-right whitespace-nowrap">
                                          <div className="inline-flex items-center gap-1">
                                            {pay.isUnpaid && (
                                              <button
                                                type="button"
                                                onClick={() => onSettleOrder(ord)}
                                                className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded"
                                              >
                                                <Banknote className="w-3 h-3" />
                                                <span>Lunasi</span>
                                              </button>
                                            )}
                                            {waNota && (
                                              <a
                                                href={waNota}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                title="Kirim Nota WA"
                                                className="p-1 text-emerald-700 hover:bg-emerald-50 rounded"
                                              >
                                                <MessageCircle className="w-3.5 h-3.5" />
                                              </a>
                                            )}
                                            <button
                                              type="button"
                                              onClick={() => onPrintOrder(ord)}
                                              title="Cetak Nota"
                                              className="p-1 text-slate-600 hover:text-blue-900 hover:bg-blue-50 rounded"
                                            >
                                              <Printer className="w-3.5 h-3.5" />
                                            </button>
                                          </div>
                                        </td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
