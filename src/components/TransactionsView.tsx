import { useState, type FormEvent } from 'react';
import { ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import type { Item, StockTransaction, TransactionType, UserRole } from '../types/inventory';
import { hasPermission, type TransactionInput } from '../utils/inventoryRules';

interface TransactionsViewProps {
  items: Item[];
  transactions: StockTransaction[];
  role: UserRole;
  onRecordTransaction: (input: TransactionInput) => { ok: boolean; error?: string };
}

export function TransactionsView({
  items,
  transactions,
  role,
  onRecordTransaction,
}: TransactionsViewProps) {
  const canRecord = hasPermission(role, 'record_transaction');

  const [itemId, setItemId] = useState(items[0]?.id ?? '');
  const [type, setType] = useState<TransactionType>('masuk');
  const [quantity, setQuantity] = useState(1);
  const [referenceNo, setReferenceNo] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'masuk' | 'keluar'>('all');

  const selectedItem = items.find((i) => i.id === itemId);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const result = onRecordTransaction({
      itemId,
      type,
      quantity,
      referenceNo,
      notes,
    });
    if (!result.ok) {
      setError(result.error ?? 'Gagal mencatat transaksi.');
      return;
    }
    setQuantity(1);
    setReferenceNo('');
    setNotes('');
  };

  const filteredTx = transactions.filter(
    (tx) => filterType === 'all' || tx.type === filterType
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Form Mutasi Stok */}
      <section className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 self-start">
        <h2 className="text-base font-bold text-slate-900">Catat Mutasi Stok</h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Setiap transaksi otomatis memperbarui stok dan menyimpan jejak audit.
        </p>

        {!canRecord ? (
          <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
            Role Pimpinan hanya memiliki akses baca. Masuk sebagai <strong>Administrator</strong>{' '}
            atau <strong>Staff Gudang</strong> untuk mencatat mutasi stok.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {error && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700"
              >
                {error}
              </div>
            )}

            <div>
              <span className="block text-xs font-semibold text-slate-700 mb-1.5">
                Jenis Mutasi
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setType('masuk')}
                  className={`flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                    type === 'masuk'
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                      : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <ArrowDownLeft className="h-4 w-4" aria-hidden="true" />
                  <span>Stok Masuk</span>
                </button>
                <button
                  type="button"
                  onClick={() => setType('keluar')}
                  className={`flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                    type === 'keluar'
                      ? 'border-amber-600 bg-amber-50 text-amber-800'
                      : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  <span>Stok Keluar</span>
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="tx-item" className="block text-xs font-semibold text-slate-700">
                Pilih Barang
              </label>
              <select
                id="tx-item"
                value={itemId}
                onChange={(e) => setItemId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              >
                {items.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.sku} — {item.name} (Stok: {item.stock})
                  </option>
                ))}
              </select>
              {selectedItem && (
                <div className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
                  Stok tersedia saat ini: {selectedItem.stock} {selectedItem.unit}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="tx-qty" className="block text-xs font-semibold text-slate-700">
                  Jumlah
                </label>
                <input
                  id="tx-qty"
                  type="number"
                  min={1}
                  required
                  value={quantity}
                  onChange={(e) => setQuantity(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="tx-ref" className="block text-xs font-semibold text-slate-700">
                  No. Dokumen / SJ
                </label>
                <input
                  id="tx-ref"
                  type="text"
                  required
                  value={referenceNo}
                  onChange={(e) => setReferenceNo(e.target.value.toUpperCase())}
                  placeholder={type === 'masuk' ? 'PO-2026-099' : 'SJ-2026-120'}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="tx-notes" className="block text-xs font-semibold text-slate-700">
                Catatan Transaksi
              </label>
              <textarea
                id="tx-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Misal: Penerimaan dari supplier / Pengiriman cabang"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="w-full rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 transition-colors"
            >
              Simpan Transaksi Stok
            </button>
          </form>
        )}
      </section>

      {/* Audit Trail */}
      <section className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">Riwayat Mutasi Stok (Audit Log)</h2>
            <p className="text-xs text-slate-500">
              Menampilkan {filteredTx.length} catatan pergerakan stok barang.
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
            {(['all', 'masuk', 'keluar'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilterType(f)}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  filterType === f
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {f === 'all' ? 'Semua' : f === 'masuk' ? 'Stok Masuk' : 'Stok Keluar'}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                <th className="py-2.5 pr-3">Waktu</th>
                <th className="py-2.5 pr-3">Referensi</th>
                <th className="py-2.5 pr-3">Barang</th>
                <th className="py-2.5 pr-3">Tipe</th>
                <th className="py-2.5 pr-3 text-right">Qty</th>
                <th className="py-2.5 pr-3 text-right">Stok Akhir</th>
                <th className="py-2.5">Petugas & Catatan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredTx.map((tx) => (
                <tr key={tx.id} className="hover:bg-slate-50">
                  <td className="py-3 pr-3 font-mono text-xs text-slate-500 whitespace-nowrap">
                    {tx.createdAt.slice(0, 16).replace('T', ' ')}
                  </td>
                  <td className="py-3 pr-3 font-mono text-xs font-semibold text-slate-700 whitespace-nowrap">
                    {tx.referenceNo}
                  </td>
                  <td className="py-3 pr-3">
                    <div className="font-medium text-slate-900">{tx.itemName}</div>
                    <div className="font-mono text-xs text-slate-400">{tx.itemSku}</div>
                  </td>
                  <td className="py-3 pr-3 whitespace-nowrap">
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
                  <td className="py-3 pr-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                    {tx.type === 'masuk' ? '+' : '-'}
                    {tx.quantity}
                  </td>
                  <td className="py-3 pr-3 text-right font-mono tabular-nums text-xs text-slate-600 whitespace-nowrap">
                    {tx.previousStock} → <strong className="text-slate-900">{tx.resultingStock}</strong>
                  </td>
                  <td className="py-3 text-xs text-slate-600">
                    <div className="font-medium text-slate-800">{tx.actorName}</div>
                    <div className="text-slate-500">{tx.notes}</div>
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
