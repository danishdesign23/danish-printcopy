import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Banknote,
  ChevronLeft,
  ChevronRight,
  FileDown,
  Kanban,
  MessageCircle,
  Pencil,
  Plus,
  Printer,
  Search,
  Table2,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  buildWhatsAppNotaUrl,
  exportToCsv,
  formatM2,
  formatRupiah,
  getOrderPaymentState,
  getTodayIsoLocal,
} from '../../lib/formulas';
import {
  isPaidOrderStatus,
  ORDER_STATUSES,
  PICKUP_STATUSES,
  PLATFORMS,
  PRODUCTION_STATUSES,
  type OrderRecord,
  type OrderStatus,
  type PickupStatus,
  type ProductionStatus,
} from '../../lib/types';
import { getDeadlineMeta, ProductionBoardPanel } from './ProductionBoardPanel';

interface OrdersViewProps {
  orders: OrderRecord[];
  tglAwal: string;
  tglAkhir: string;
  onAddOrder: () => void;
  onOpenImport: () => void;
  onEditOrder: (order: OrderRecord) => void;
  onDeleteOrder: (order: OrderRecord) => void;
  onStatusChange: (orderId: string, status: OrderStatus) => void;
  onPickupStatusChange: (orderId: string, statusBarang: PickupStatus) => void;
  onProductionStatusChange: (orderId: string, statusProduksi: ProductionStatus) => void;
  onPrintOrder: (order: OrderRecord) => void;
  onSettleOrder: (order: OrderRecord) => void;
}

export function OrdersView({
  orders,
  tglAwal,
  tglAkhir,
  onAddOrder,
  onOpenImport,
  onEditOrder,
  onDeleteOrder,
  onStatusChange,
  onPickupStatusChange,
  onProductionStatusChange,
  onPrintOrder,
  onSettleOrder,
}: OrdersViewProps) {
  const [viewMode, setViewMode] = useState<'table' | 'board'>('table');
  const [search, setSearch] = useState('');
  const [platformFilter, setPlatformFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [yearFilter, setYearFilter] = useState<string>('ALL');
  const [onlyPeriod, setOnlyPeriod] = useState(false);
  const [onlyUnpaid, setOnlyUnpaid] = useState(false);
  const [pageSize, setPageSize] = useState<number>(50);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const todayIso = getTodayIsoLocal();

  const yearOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const y of ['2026', '2025', '2024', '2023', '2022', '2021']) {
      counts.set(y, 0);
    }
    for (const o of orders) {
      const y = (o.tanggal || '').slice(0, 4);
      if (/^\d{4}$/.test(y)) {
        counts.set(y, (counts.get(y) || 0) + 1);
      }
    }
    return Array.from(counts.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [orders]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, platformFilter, statusFilter, yearFilter, onlyPeriod, onlyUnpaid, pageSize, tglAwal, tglAkhir]);

  const visibleOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders
      .filter((o) => {
        if (yearFilter !== 'ALL' && (o.tanggal || '').slice(0, 4) !== yearFilter) return false;
        if (onlyPeriod && (o.tanggal < tglAwal || o.tanggal > tglAkhir)) return false;
        if (onlyUnpaid && !getOrderPaymentState(o).isUnpaid) return false;
        if (platformFilter !== 'ALL' && o.platform !== platformFilter) return false;
        if (statusFilter !== 'ALL' && o.status !== statusFilter) return false;
        if (!q) return true;
        return (
          o.noNota.toLowerCase().includes(q) ||
          o.namaCustomer.toLowerCase().includes(q) ||
          o.namaProduk.toLowerCase().includes(q) ||
          o.bahan.toLowerCase().includes(q) ||
          o.noTelepon.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.tanggal.localeCompare(a.tanggal) || b.noNota.localeCompare(a.noNota));
  }, [orders, search, platformFilter, statusFilter, yearFilter, onlyPeriod, onlyUnpaid, tglAwal, tglAkhir]);

  const totalPages = pageSize <= 0 ? 1 : Math.max(1, Math.ceil(visibleOrders.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const pageStartIdx = pageSize <= 0 ? 0 : (safePage - 1) * pageSize;
  const paginatedOrders =
    pageSize <= 0 ? visibleOrders : visibleOrders.slice(pageStartIdx, pageStartIdx + pageSize);

  const totals = useMemo(() => {
    return visibleOrders.reduce(
      (acc, o) => {
        const pay = getOrderPaymentState(o);
        return {
          qty: acc.qty + (o.jumlah || 0),
          m2: acc.m2 + (o.totalM2 || 0),
          total: acc.total + (o.total || 0),
          fin: acc.fin + (o.finishing || 0),
          des: acc.des + (o.desain || 0),
          sub: acc.sub + (o.subTotal || 0),
          paid: acc.paid + pay.jumlahBayar,
          sisa: acc.sisa + pay.sisaTagihan,
        };
      },
      { qty: 0, m2: 0, total: 0, fin: 0, des: 0, sub: 0, paid: 0, sisa: 0 }
    );
  }, [visibleOrders]);

  const handleExport = () => {
    exportToCsv(
      `order-digital-danish-printcopy.csv`,
      [
        'NO. NOTA',
        'TANGGAL',
        'NAMA CUSTOMER',
        'NO. TELEPON',
        'PLATFORM',
        'NAMA PRODUK',
        'BAHAN',
        'P (m)',
        'L (m)',
        'JUMLAH',
        'TOTAL (m²)',
        'HARGA',
        'TOTAL',
        'FINISHING',
        'DESAIN',
        'SUB TOTAL',
        'KETERANGAN',
        'STATUS',
        'KETERANGAN BARANG',
        'STATUS PRODUKSI',
        'DEADLINE',
      ],
      visibleOrders.map((o) => [
        o.noNota,
        o.tanggal,
        o.namaCustomer,
        o.noTelepon,
        o.platform,
        o.namaProduk,
        o.bahan,
        o.panjang,
        o.lebar,
        o.jumlah,
        o.totalM2.toFixed(2),
        o.harga,
        o.total,
        o.finishing,
        o.desain,
        o.subTotal,
        o.keterangan,
        o.status,
        o.statusBarang || 'Masih Ditoko',
        o.statusProduksi || 'Antre',
        o.deadline || '',
      ])
    );
  };

  const overdueCount = useMemo(
    () => visibleOrders.filter((o) => getDeadlineMeta(o, todayIso)?.tone === 'overdue').length,
    [visibleOrders, todayIso]
  );

  const activeQueueCount = useMemo(
    () =>
      orders.filter(
        (o) =>
          o.statusProduksi !== 'Selesai' &&
          o.statusBarang !== 'Sudah Diambil' &&
          o.statusBarang !== 'Sudah Dikirim'
      ).length,
    [orders]
  );

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nota, customer, produk, bahan..."
              className="w-full pl-9 pr-3 py-1.5 text-sm border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-900/20 focus:border-blue-900"
            />
          </div>

          <select
            aria-label="Filter Platform"
            value={platformFilter}
            onChange={(e) => setPlatformFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-md text-slate-700"
          >
            <option value="ALL">Semua Platform</option>
            {PLATFORMS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter Tahun"
            value={yearFilter}
            onChange={(e) => setYearFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-md text-slate-700"
          >
            <option value="ALL">Semua Tahun ({orders.length})</option>
            {yearOptions.map(([yr, count]) => (
              <option key={yr} value={yr}>
                {yr} ({count})
              </option>
            ))}
          </select>

          <select
            aria-label="Filter Status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-md text-slate-700"
          >
            <option value="ALL">Semua Status</option>
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer select-none px-1">
            <input
              type="checkbox"
              checked={onlyPeriod}
              onChange={(e) => setOnlyPeriod(e.target.checked)}
              className="rounded border-slate-300 text-blue-900 focus:ring-blue-900"
            />
            <span>
              Periode ({tglAwal.slice(5)}–{tglAkhir.slice(5)})
            </span>
          </label>

          <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer select-none px-1">
            <input
              type="checkbox"
              checked={onlyUnpaid}
              onChange={(e) => setOnlyUnpaid(e.target.checked)}
              className="rounded border-slate-300 text-red-700 focus:ring-red-700"
            />
            <span>Belum Lunas</span>
          </label>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <div className="inline-flex items-center gap-1 bg-slate-100 border border-slate-200 p-0.5 rounded-md">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded whitespace-nowrap transition-colors ${
                viewMode === 'table'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Table2 className="w-3.5 h-3.5" />
              <span>Tabel</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('board')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded whitespace-nowrap transition-colors ${
                viewMode === 'board'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Kanban className="w-3.5 h-3.5" />
              <span>Antrean</span>
              {activeQueueCount > 0 && (
                <span className="font-mono tabular-nums text-[10px] px-1 rounded bg-blue-100 text-blue-900">
                  {activeQueueCount}
                </span>
              )}
            </button>
          </div>
          <button
            type="button"
            onClick={onOpenImport}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-900 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 whitespace-nowrap transition-colors"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Import Excel/CSV</span>
          </button>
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
            onClick={onAddOrder}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-blue-900 rounded-md hover:bg-blue-800 whitespace-nowrap transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Input Order Baru</span>
          </button>
        </div>
      </div>

      {/* Summary strip */}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 px-1 text-xs text-slate-600">
        <span>
          Total Baris: <strong className="font-mono text-slate-900">{visibleOrders.length}</strong>
        </span>
        <span aria-hidden="true">·</span>
        <span>
          Total Volume:{' '}
          <strong className="font-mono tabular-nums text-slate-900">{formatM2(totals.m2)} m²</strong>
        </span>
        <span aria-hidden="true">·</span>
        <span>
          Total Sub Total:{' '}
          <strong className="font-mono tabular-nums text-blue-900">
            {formatRupiah(totals.sub)}
          </strong>
        </span>
        {totals.sisa > 0 && (
          <>
            <span aria-hidden="true">·</span>
            <span>
              Sisa Piutang:{' '}
              <strong className="font-mono tabular-nums text-red-700">
                {formatRupiah(totals.sisa)}
              </strong>
            </span>
          </>
        )}
        {overdueCount > 0 && (
          <>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 text-red-700 font-semibold">
              <AlertCircle className="w-3.5 h-3.5" />
              <span className="font-mono tabular-nums">{overdueCount}</span> order lewat deadline
            </span>
          </>
        )}
      </div>

      {viewMode === 'board' ? (
        <ProductionBoardPanel
          orders={visibleOrders}
          onProductionStatusChange={onProductionStatusChange}
          onEditOrder={onEditOrder}
          onPrintOrder={onPrintOrder}
          onSettleOrder={onSettleOrder}
        />
      ) : (
      /* 20-Column Spreadsheet Table */
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        {visibleOrders.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="text-sm font-medium text-slate-700">Belum ada data Order Digital</p>
            <p className="text-xs text-slate-500 mt-1">
              Tambahkan transaksi order baru untuk menghitung luas m², total, dan sub total secara otomatis.
            </p>
            <button
              type="button"
              onClick={onAddOrder}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-900 rounded-md hover:bg-blue-800 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Input Order Pertama</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto sheet-scroll">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#1e3a8a] text-white font-semibold">
                  <th className="py-2.5 px-3 whitespace-nowrap">NO. NOTA</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">TANGGAL</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">NAMA CUSTOMER</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">NO. TELEPON</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">PLATFORM</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">NAMA PRODUK</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">BAHAN</th>
                  <th className="py-2.5 px-3 whitespace-nowrap text-right">P (m)</th>
                  <th className="py-2.5 px-3 whitespace-nowrap text-right">L (m)</th>
                  <th className="py-2.5 px-3 whitespace-nowrap text-right">JUMLAH</th>
                  <th className="py-2.5 px-3 whitespace-nowrap text-right">TOTAL (m²)</th>
                  <th className="py-2.5 px-3 whitespace-nowrap text-right">HARGA</th>
                  <th className="py-2.5 px-3 whitespace-nowrap text-right">TOTAL</th>
                  <th className="py-2.5 px-3 whitespace-nowrap text-right">FINISHING</th>
                  <th className="py-2.5 px-3 whitespace-nowrap text-right">DESAIN</th>
                  <th className="py-2.5 px-3 whitespace-nowrap text-right">SUB TOTAL</th>
                  <th className="py-2.5 px-3 whitespace-nowrap text-right">SISA TAGIHAN</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">KETERANGAN</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">STATUS</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">PRODUKSI</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">DEADLINE</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">KETERANGAN BARANG</th>
                  <th className="py-2.5 px-3 whitespace-nowrap text-center sticky right-0 bg-[#1e3a8a]">
                    AKSI
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginatedOrders.map((o) => {
                  const pay = getOrderPaymentState(o);
                  const waUrl = buildWhatsAppNotaUrl(o);
                  return (
                  <tr key={o.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-2 px-3 font-mono text-slate-800 whitespace-nowrap">
                      {o.noNota}
                    </td>
                    <td className="py-2 px-3 font-mono text-slate-600 whitespace-nowrap">
                      {o.tanggal}
                    </td>
                    <td className="py-2 px-3 text-slate-900 font-medium whitespace-nowrap">
                      {o.namaCustomer}
                    </td>
                    <td className="py-2 px-3 font-mono text-slate-600 whitespace-nowrap">
                      {o.noTelepon || '-'}
                    </td>
                    <td className="py-2 px-3 text-slate-600 whitespace-nowrap">{o.platform}</td>
                    <td className="py-2 px-3 text-slate-800 whitespace-nowrap">
                      <span>{o.namaProduk}</span>
                      {Array.isArray(o.items) && o.items.length > 1 && (
                        <span className="text-[11px] text-slate-500 ml-1.5">
                          · {o.items.length} item
                        </span>
                      )}
                    </td>
                    <td className="py-2 px-3 text-slate-600 whitespace-nowrap">{o.bahan || '-'}</td>
                    <td className="py-2 px-3 font-mono tabular-nums text-right text-slate-700 whitespace-nowrap">
                      {o.panjang || 0}
                    </td>
                    <td className="py-2 px-3 font-mono tabular-nums text-right text-slate-700 whitespace-nowrap">
                      {o.lebar || 0}
                    </td>
                    <td className="py-2 px-3 font-mono tabular-nums text-right text-slate-700 whitespace-nowrap">
                      {o.jumlah}
                    </td>
                    <td className="py-2 px-3 font-mono tabular-nums text-right text-blue-900 font-medium whitespace-nowrap">
                      {formatM2(o.totalM2)}
                    </td>
                    <td className="py-2 px-3 font-mono tabular-nums text-right text-slate-700 whitespace-nowrap">
                      {formatRupiah(o.harga)}
                    </td>
                    <td className="py-2 px-3 font-mono tabular-nums text-right text-slate-800 whitespace-nowrap">
                      {formatRupiah(o.total)}
                    </td>
                    <td className="py-2 px-3 font-mono tabular-nums text-right text-slate-600 whitespace-nowrap">
                      {formatRupiah(o.finishing)}
                    </td>
                    <td className="py-2 px-3 font-mono tabular-nums text-right text-slate-600 whitespace-nowrap">
                      {formatRupiah(o.desain)}
                    </td>
                    <td className="py-2 px-3 font-mono tabular-nums text-right font-semibold text-slate-900 whitespace-nowrap">
                      {formatRupiah(o.subTotal)}
                    </td>
                    <td
                      className={`py-2 px-3 font-mono tabular-nums text-right font-medium whitespace-nowrap ${
                        pay.isUnpaid ? 'text-red-700' : 'text-emerald-700'
                      }`}
                    >
                      {pay.isUnpaid ? formatRupiah(pay.sisaTagihan) : 'Rp0'}
                    </td>
                    <td className="py-2 px-3 text-slate-600 max-w-[180px] truncate" title={o.keterangan}>
                      {o.keterangan || '-'}
                    </td>
                    <td className="py-2 px-3 whitespace-nowrap">
                      <select
                        aria-label={`Status ${o.noNota}`}
                        value={o.status}
                        onChange={(e) => onStatusChange(o.id, e.target.value as OrderStatus)}
                        className={`text-xs font-medium bg-transparent border border-slate-200 rounded px-1.5 py-0.5 focus:outline-none focus:border-blue-900 ${
                          isPaidOrderStatus(o.status)
                            ? 'text-emerald-700'
                            : o.status === 'DP 75%' || o.status === 'DP' || o.status === 'Proses'
                              ? 'text-amber-700'
                              : 'text-red-700'
                        }`}
                      >
                        {!(ORDER_STATUSES as readonly string[]).includes(o.status) && (
                          <option value={o.status}>{o.status}</option>
                        )}
                        {ORDER_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-2 px-3 whitespace-nowrap">
                      <select
                        aria-label={`Status Produksi ${o.noNota}`}
                        value={o.statusProduksi || 'Antre'}
                        onChange={(e) =>
                          onProductionStatusChange(o.id, e.target.value as ProductionStatus)
                        }
                        className={`text-xs font-medium bg-transparent border border-slate-200 rounded px-1.5 py-0.5 focus:outline-none focus:border-blue-900 ${
                          o.statusProduksi === 'Selesai' || o.statusProduksi === 'Siap Ambil'
                            ? 'text-teal-700'
                            : o.statusProduksi === 'Cetak' || o.statusProduksi === 'Finishing'
                              ? 'text-amber-700'
                              : 'text-slate-700'
                        }`}
                      >
                        {PRODUCTION_STATUSES.map((ps) => (
                          <option key={ps} value={ps}>
                            {ps}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-2 px-3 whitespace-nowrap">
                      {(() => {
                        const dl = getDeadlineMeta(o, todayIso);
                        if (!dl) return <span className="text-slate-400">-</span>;
                        return (
                          <span
                            className={`font-mono tabular-nums text-[11px] px-1.5 py-0.5 rounded ${
                              dl.tone === 'overdue'
                                ? 'bg-red-50 text-red-700 font-semibold'
                                : dl.tone === 'today'
                                  ? 'bg-amber-50 text-amber-800 font-semibold'
                                  : 'text-slate-600'
                            }`}
                          >
                            {dl.label}
                          </span>
                        );
                      })()}
                    </td>
                    <td className="py-2 px-3 whitespace-nowrap">
                      <select
                        aria-label={`Keterangan Barang ${o.noNota}`}
                        value={o.statusBarang || 'Masih Ditoko'}
                        onChange={(e) =>
                          onPickupStatusChange(o.id, e.target.value as PickupStatus)
                        }
                        className={`text-xs font-medium bg-transparent border border-slate-200 rounded px-1.5 py-0.5 focus:outline-none focus:border-blue-900 ${
                          o.statusBarang === 'Sudah Diambil'
                            ? 'text-emerald-700'
                            : o.statusBarang === 'Sudah Dikirim'
                              ? 'text-blue-900'
                              : 'text-amber-700'
                        }`}
                      >
                        {PICKUP_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-2 px-3 whitespace-nowrap sticky right-0 bg-white">
                      <div className="flex items-center justify-center gap-1">
                        {pay.isUnpaid && (
                          <button
                            type="button"
                            onClick={() => onSettleOrder(o)}
                            title="Lunasi Tagihan"
                            className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[11px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded hover:opacity-90 transition-colors"
                          >
                            <Banknote className="w-3 h-3" />
                            <span>Lunasi</span>
                          </button>
                        )}
                        {waUrl && (
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Kirim Nota WhatsApp"
                            className="p-1 text-emerald-700 hover:bg-emerald-50 rounded transition-colors"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => onPrintOrder(o)}
                          title="Cetak Nota"
                          className="p-1 text-slate-500 hover:text-blue-900 hover:bg-blue-50 rounded transition-colors"
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onEditOrder(o)}
                          title="Edit Order"
                          className="p-1 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded transition-colors"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteOrder(o)}
                          title="Hapus Order"
                          className="p-1 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="bg-slate-50 border-t border-slate-200 font-semibold text-slate-900">
                  <td colSpan={9} className="py-2.5 px-3 text-right">
                    TOTAL
                  </td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-right">
                    {totals.qty.toLocaleString('id-ID')}
                  </td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-right text-blue-900">
                    {formatM2(totals.m2)}
                  </td>
                  <td className="py-2.5 px-3" />
                  <td className="py-2.5 px-3 font-mono tabular-nums text-right">
                    {formatRupiah(totals.total)}
                  </td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-right">
                    {formatRupiah(totals.fin)}
                  </td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-right">
                    {formatRupiah(totals.des)}
                  </td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-right text-blue-900">
                    {formatRupiah(totals.sub)}
                  </td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-right text-red-700">
                    {formatRupiah(totals.sisa)}
                  </td>
                  <td colSpan={6} />
                </tr>
              </tfoot>
            </table>
          </div>
        )}
        {visibleOrders.length > 0 && (
          <div className="px-4 py-2.5 border-t border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-600">
            <div className="flex flex-wrap items-center gap-2">
              <span>
                Menampilkan{' '}
                <strong className="font-mono tabular-nums text-slate-900">
                  {pageStartIdx + 1}–{Math.min(pageStartIdx + paginatedOrders.length, visibleOrders.length)}
                </strong>{' '}
                dari{' '}
                <strong className="font-mono tabular-nums text-slate-900">
                  {visibleOrders.length}
                </strong>{' '}
                order
                {yearFilter !== 'ALL' ? ` (tahun ${yearFilter})` : ''}
              </span>
              <span aria-hidden="true">·</span>
              <label className="inline-flex items-center gap-1.5">
                <span>Baris/hal:</span>
                <select
                  aria-label="Jumlah baris per halaman"
                  value={pageSize}
                  onChange={(e) => setPageSize(Number(e.target.value))}
                  className="px-2 py-1 text-xs font-medium bg-white border border-slate-200 rounded text-slate-700"
                >
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                  <option value={250}>250</option>
                  <option value={0}>Semua</option>
                </select>
              </label>
            </div>
            {pageSize > 0 && totalPages > 1 && (
              <div className="flex items-center gap-1.5 self-end sm:self-auto">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Sebelumnya</span>
                </button>
                <span className="px-2 font-mono tabular-nums text-slate-700">
                  Hal {safePage} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <span>Berikutnya</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>
      )}
    </div>
  );
}
