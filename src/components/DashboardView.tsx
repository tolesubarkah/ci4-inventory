import { AlertTriangle, ArrowDownLeft, ArrowUpRight, Boxes, PackageCheck, Wallet } from 'lucide-react';
import type { Category, Item, NavSection, StockTransaction, UserRole } from '../types/inventory';
import {
  computeInventoryMetrics,
  formatRupiah,
  getStockStatus,
  hasPermission,
} from '../utils/inventoryRules';

interface DashboardViewProps {
  items: Item[];
  transactions: StockTransaction[];
  categories: Category[];
  role: UserRole;
  onNavigate: (section: NavSection) => void;
}

export function DashboardView({
  items,
  transactions,
  categories,
  role,
  onNavigate,
}: DashboardViewProps) {
  const metrics = computeInventoryMetrics(items, transactions);
  const categoryMap = new Map(categories.map((c) => [c.id, c.name]));

  const alertItems = items.filter((item) => getStockStatus(item.stock, item.minStock) !== 'aman');

  const categoryTotals = categories.map((cat) => {
    const catItems = items.filter((i) => i.categoryId === cat.id);
    const totalStock = catItems.reduce((acc, i) => acc + i.stock, 0);
    return { id: cat.id, name: cat.name, skuCount: catItems.length, totalStock };
  });
  const maxCategoryStock = Math.max(1, ...categoryTotals.map((c) => c.totalStock));

  return (
    <div className="space-y-6">
      {/* KPI Grid */}
      <section aria-label="Ringkasan Metrik Inventori" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Total SKU Terdaftar</span>
            <Boxes className="h-4 w-4 text-blue-700" aria-hidden="true" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 font-mono tabular-nums">
            {metrics.totalSku}
          </div>
          <div className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
            {metrics.totalUnits} total unit di gudang
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Estimasi Nilai Aset</span>
            <Wallet className="h-4 w-4 text-emerald-600" aria-hidden="true" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 font-mono tabular-nums">
            {formatRupiah(metrics.totalAssetValue)}
          </div>
          <div className="mt-1 text-xs text-slate-500">Berdasarkan harga beli × stok</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Mutasi Barang</span>
            <PackageCheck className="h-4 w-4 text-slate-600" aria-hidden="true" />
          </div>
          <div className="mt-2 flex items-baseline gap-4 font-mono tabular-nums">
            <span className="text-xl font-bold text-emerald-700">+{metrics.totalIn30Days}</span>
            <span className="text-xl font-bold text-amber-700">-{metrics.totalOut30Days}</span>
          </div>
          <div className="mt-1 text-xs text-slate-500">Masuk vs Keluar tercatat</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Peringatan Stok</span>
            <AlertTriangle className="h-4 w-4 text-amber-600" aria-hidden="true" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 font-mono tabular-nums">
            {metrics.lowStockCount + metrics.outOfStockCount}
          </div>
          <div className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
            {metrics.outOfStockCount} habis · {metrics.lowStockCount} menipis
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Distribusi Stok per Kategori */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-900">Distribusi Stok per Kategori</h2>
            <button
              type="button"
              onClick={() => onNavigate('master')}
              className="text-xs font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap"
            >
              {hasPermission(role, 'manage_master') ? 'Kelola Kategori' : 'Lihat Kategori'}
            </button>
          </div>
          <div className="mt-5 space-y-4">
            {categoryTotals.map((cat) => {
              const pct = Math.round((cat.totalStock / maxCategoryStock) * 100);
              return (
                <div key={cat.id}>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-medium text-slate-700 truncate">{cat.name}</span>
                    <span className="text-slate-500 font-mono tabular-nums whitespace-nowrap">
                      {cat.totalStock} unit · {cat.skuCount} SKU
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-blue-700 transition-all duration-200"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Peringatan Stok Menipis / Habis */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-900">
              Barang Perlu Restock Segera
            </h2>
            {hasPermission(role, 'record_transaction') && (
              <button
                type="button"
                onClick={() => onNavigate('transactions')}
                className="text-xs font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap"
              >
                Catat Stok Masuk
              </button>
            )}
          </div>

          {alertItems.length === 0 ? (
            <div className="mt-6 py-8 text-center text-sm text-slate-500">
              Semua stok barang berada di atas batas minimum.
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                    <th className="py-2.5 pr-3">SKU</th>
                    <th className="py-2.5 pr-3">Nama Barang</th>
                    <th className="py-2.5 pr-3">Kategori</th>
                    <th className="py-2.5 pr-3 text-right">Stok</th>
                    <th className="py-2.5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {alertItems.map((item) => {
                    const status = getStockStatus(item.stock, item.minStock);
                    return (
                      <tr key={item.id} className="hover:bg-slate-50">
                        <td className="py-2.5 pr-3 font-mono text-xs text-slate-600 whitespace-nowrap">
                          {item.sku}
                        </td>
                        <td className="py-2.5 pr-3 font-medium text-slate-900">{item.name}</td>
                        <td className="py-2.5 pr-3 text-xs text-slate-500">
                          {categoryMap.get(item.categoryId) ?? '-'}
                        </td>
                        <td className="py-2.5 pr-3 text-right font-mono tabular-nums text-slate-900 whitespace-nowrap">
                          {item.stock} / {item.minStock} {item.unit}
                        </td>
                        <td className="py-2.5 text-right whitespace-nowrap">
                          {status === 'habis' ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700">
                              <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                              Habis
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700">
                              <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                              Menipis
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {/* Mutasi Terbaru */}
      <section className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-900">Aktivitas Mutasi Stok Terbaru</h2>
          <button
            type="button"
            onClick={() => onNavigate('transactions')}
            className="text-xs font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap"
          >
            Lihat Semua Riwayat
          </button>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                <th className="py-2.5 pr-3">Tanggal</th>
                <th className="py-2.5 pr-3">No. Referensi</th>
                <th className="py-2.5 pr-3">Barang</th>
                <th className="py-2.5 pr-3">Tipe</th>
                <th className="py-2.5 pr-3 text-right">Jumlah</th>
                <th className="py-2.5 text-right">Petugas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {transactions.slice(0, 5).map((tx) => (
                <tr key={tx.id} className="hover:bg-slate-50">
                  <td className="py-2.5 pr-3 font-mono text-xs text-slate-500 whitespace-nowrap">
                    {tx.createdAt.slice(0, 10)}
                  </td>
                  <td className="py-2.5 pr-3 font-mono text-xs font-medium text-slate-700 whitespace-nowrap">
                    {tx.referenceNo}
                  </td>
                  <td className="py-2.5 pr-3 font-medium text-slate-900">{tx.itemName}</td>
                  <td className="py-2.5 pr-3 whitespace-nowrap">
                    {tx.type === 'masuk' ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                        <ArrowDownLeft className="h-3.5 w-3.5" aria-hidden="true" />
                        Masuk
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700">
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        Keluar
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 pr-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                    {tx.type === 'masuk' ? '+' : '-'}
                    {tx.quantity}
                  </td>
                  <td className="py-2.5 text-right text-xs text-slate-600 whitespace-nowrap">
                    {tx.actorName}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
