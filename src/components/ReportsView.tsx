import { useState } from 'react';
import { FileSpreadsheet, Printer } from 'lucide-react';
import type { Category, Item, StockTransaction, Supplier, UserAccount } from '../types/inventory';
import { computeInventoryMetrics, formatRupiah, getStockStatus } from '../utils/inventoryRules';

interface ReportsViewProps {
  items: Item[];
  transactions: StockTransaction[];
  categories: Category[];
  suppliers: Supplier[];
  currentUser: UserAccount;
  onExportExcel: (filteredItems: Item[]) => void;
}

export function ReportsView({
  items,
  transactions,
  categories,
  suppliers,
  currentUser,
  onExportExcel,
}: ReportsViewProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | 'aman' | 'menipis' | 'habis'>('all');

  const categoryMap = new Map(categories.map((c) => [c.id, c.name]));
  const supplierMap = new Map(suppliers.map((s) => [s.id, s.name]));

  const filteredItems = items.filter((item) => {
    if (statusFilter === 'all') return true;
    return getStockStatus(item.stock, item.minStock) === statusFilter;
  });

  const metrics = computeInventoryMetrics(filteredItems, transactions);

  return (
    <div className="space-y-6">
      {/* Control Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <div className="flex items-center gap-3 flex-wrap">
          <span className="text-xs font-semibold text-slate-600">Filter Kondisi Stok:</span>
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(['all', 'aman', 'menipis', 'habis'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  statusFilter === st
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {st === 'all' ? 'Semua' : st === 'aman' ? 'Aman' : st === 'menipis' ? 'Menipis' : 'Habis'}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onExportExcel(filteredItems)}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-600" aria-hidden="true" />
            <span>Export Excel (.xlsx)</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap"
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            <span>Cetak / Simpan PDF</span>
          </button>
        </div>
      </div>

      {/* Printable Report Sheet */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 print-container">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Laporan Posisi Stok & Valuasi Inventori
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              StokKu CI4 · Dicetak oleh: {currentUser.name} · Tanggal:{' '}
              {new Date().toLocaleDateString('id-ID', {
                day: '2-digit',
                month: 'long',
                year: 'numeric',
              })}
            </p>
          </div>
          <div className="text-left sm:text-right font-mono tabular-nums">
            <div className="text-xs text-slate-500">Total Nilai Aset Terfilter</div>
            <div className="text-lg font-bold text-slate-900">
              {formatRupiah(metrics.totalAssetValue)}
            </div>
          </div>
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-300 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-2.5 px-3">No</th>
                <th className="py-2.5 px-3">SKU</th>
                <th className="py-2.5 px-3">Nama Barang</th>
                <th className="py-2.5 px-3">Kategori</th>
                <th className="py-2.5 px-3">Supplier</th>
                <th className="py-2.5 px-3 text-right">Stok</th>
                <th className="py-2.5 px-3 text-right">Harga Beli</th>
                <th className="py-2.5 px-3 text-right">Nilai Aset</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredItems.map((item, idx) => (
                <tr key={item.id}>
                  <td className="py-2.5 px-3 font-mono text-xs text-slate-500">{idx + 1}</td>
                  <td className="py-2.5 px-3 font-mono text-xs text-slate-700 whitespace-nowrap">
                    {item.sku}
                  </td>
                  <td className="py-2.5 px-3 font-medium text-slate-900">{item.name}</td>
                  <td className="py-2.5 px-3 text-xs text-slate-600">
                    {categoryMap.get(item.categoryId) ?? '-'}
                  </td>
                  <td className="py-2.5 px-3 text-xs text-slate-600">
                    {supplierMap.get(item.supplierId) ?? '-'}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                    {item.stock} {item.unit}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                    {formatRupiah(item.buyPrice)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                    {formatRupiah(item.stock * item.buyPrice)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-8 pt-6 border-t border-slate-200 grid grid-cols-2 gap-6 text-xs text-slate-500">
          <div>
            <div>Catatan Sistem:</div>
            <div className="mt-1">
              Di sisi server CodeIgniter 4, laporan ini dihasilkan oleh{' '}
              <code className="font-mono text-slate-700">ReportController::exportPdf()</code>{' '}
              (Dompdf) dan{' '}
              <code className="font-mono text-slate-700">ReportController::exportExcel()</code>{' '}
              (PhpSpreadsheet).
            </div>
          </div>
          <div className="text-right">
            <div>Mengetahui,</div>
            <div className="mt-10 font-semibold text-slate-800">{currentUser.name}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
