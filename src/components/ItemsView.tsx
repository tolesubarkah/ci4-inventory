import { useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type { Category, Item, Supplier, UserRole } from '../types/inventory';
import {
  formatRupiah,
  getStockStatus,
  hasPermission,
  validateItemInput,
  type ItemFormInput,
} from '../utils/inventoryRules';

interface ItemsViewProps {
  items: Item[];
  categories: Category[];
  suppliers: Supplier[];
  role: UserRole;
  onSaveItem: (input: ItemFormInput, editingId: string | null) => void;
  onDeleteItem: (item: Item) => void;
}

const EMPTY_FORM: ItemFormInput = {
  sku: '',
  name: '',
  categoryId: 'cat-1',
  supplierId: 'sup-1',
  unit: 'Unit',
  buyPrice: 0,
  sellPrice: 0,
  stock: 0,
  minStock: 5,
  location: 'Rak A-01',
};

export function ItemsView({
  items,
  categories,
  suppliers,
  role,
  onSaveItem,
  onDeleteItem,
}: ItemsViewProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'aman' | 'menipis' | 'habis'>('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ItemFormInput>(EMPTY_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [confirmDelete, setConfirmDelete] = useState<Item | null>(null);

  const canCreate = hasPermission(role, 'create_item');
  const canEdit = hasPermission(role, 'edit_item');
  const canDelete = hasPermission(role, 'delete_item');

  const categoryMap = new Map(categories.map((c) => [c.id, c.name]));
  const supplierMap = new Map(suppliers.map((s) => [s.id, s.name]));

  const filteredItems = items.filter((item) => {
    const matchesSearch =
      !search.trim() ||
      item.sku.toLowerCase().includes(search.toLowerCase()) ||
      item.name.toLowerCase().includes(search.toLowerCase()) ||
      item.location.toLowerCase().includes(search.toLowerCase());
    const matchesCat = categoryFilter === 'all' || item.categoryId === categoryFilter;
    const status = getStockStatus(item.stock, item.minStock);
    const matchesStatus = statusFilter === 'all' || status === statusFilter;
    return matchesSearch && matchesCat && matchesStatus;
  });

  const openAddModal = () => {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      categoryId: categories[0]?.id ?? '',
      supplierId: suppliers[0]?.id ?? '',
    });
    setErrors({});
    setModalOpen(true);
  };

  const openEditModal = (item: Item) => {
    setEditingId(item.id);
    setForm({
      sku: item.sku,
      name: item.name,
      categoryId: item.categoryId,
      supplierId: item.supplierId,
      unit: item.unit,
      buyPrice: item.buyPrice,
      sellPrice: item.sellPrice,
      stock: item.stock,
      minStock: item.minStock,
      location: item.location,
    });
    setErrors({});
    setModalOpen(true);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const check = validateItemInput(form, items, editingId);
    if (!check.valid) {
      setErrors(check.errors);
      return;
    }
    onSaveItem(form, editingId);
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-col sm:flex-row flex-1 items-stretch sm:items-center gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search
              className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Cari SKU atau nama barang"
              placeholder="Cari SKU, nama barang, atau lokasi rak..."
              className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
          </div>

          <select
            aria-label="Filter kategori"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-600 focus:outline-none"
          >
            <option value="all">Semua Kategori</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
            {(['all', 'aman', 'menipis', 'habis'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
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

        {canCreate ? (
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Tambah Barang</span>
          </button>
        ) : (
          <div className="text-xs text-slate-500 whitespace-nowrap">
            Mode Baca (Pimpinan) · Tambah/Edit dinonaktifkan
          </div>
        )}
      </div>

      {/* Data Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filteredItems.length === 0 ? (
          <div className="p-10 text-center">
            <div className="text-sm font-semibold text-slate-900">
              Tidak ada barang yang sesuai filter
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Ubah kata kunci pencarian atau reset filter untuk melihat seluruh inventori.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setCategoryFilter('all');
                setStatusFilter('all');
              }}
              className="mt-4 rounded-lg border border-slate-300 px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Reset Filter
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500">
                  <th className="py-3 px-4">SKU</th>
                  <th className="py-3 px-4">Barang</th>
                  <th className="py-3 px-4">Kategori & Supplier</th>
                  <th className="py-3 px-4">Lokasi</th>
                  <th className="py-3 px-4 text-right">Harga Beli</th>
                  <th className="py-3 px-4 text-right">Stok</th>
                  <th className="py-3 px-4">Status</th>
                  {(canEdit || canDelete) && <th className="py-3 px-4 text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredItems.map((item) => {
                  const status = getStockStatus(item.stock, item.minStock);
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/80">
                      <td className="py-3 px-4 font-mono text-xs font-medium text-slate-700 whitespace-nowrap">
                        {item.sku}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">{item.name}</div>
                        <div className="text-xs text-slate-500 font-mono tabular-nums">
                          Harga jual: {formatRupiah(item.sellPrice)} · Satuan: {item.unit}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600">
                        <div className="font-medium text-slate-800">
                          {categoryMap.get(item.categoryId) ?? '-'}
                        </div>
                        <div className="text-slate-500">
                          {supplierMap.get(item.supplierId) ?? '-'}
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-600 whitespace-nowrap">
                        {item.location}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-800 whitespace-nowrap">
                        {formatRupiah(item.buyPrice)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                        <span className="font-semibold text-slate-900">{item.stock}</span>
                        <span className="text-xs text-slate-400"> / min {item.minStock}</span>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        {status === 'aman' && (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Aman
                          </span>
                        )}
                        {status === 'menipis' && (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700">
                            <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                            Menipis
                          </span>
                        )}
                        {status === 'habis' && (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700">
                            <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                            Habis
                          </span>
                        )}
                      </td>
                      {(canEdit || canDelete) && (
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            {canEdit && (
                              <button
                                type="button"
                                onClick={() => openEditModal(item)}
                                aria-label={`Ubah ${item.name}`}
                                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-blue-700"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                            )}
                            {canDelete && (
                              <button
                                type="button"
                                onClick={() => setConfirmDelete(item)}
                                aria-label={`Hapus ${item.name}`}
                                className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-700"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="item-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <div className="w-full max-w-xl bg-white border border-slate-200 rounded-xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <h2 id="item-modal-title" className="text-base font-bold text-slate-900">
                {editingId ? 'Ubah Data Barang' : 'Tambah Barang Baru'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Tutup form barang"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="item-sku" className="block text-xs font-semibold text-slate-700">
                    Kode SKU
                  </label>
                  <input
                    id="item-sku"
                    type="text"
                    value={form.sku}
                    onChange={(e) => setForm({ ...form, sku: e.target.value.toUpperCase() })}
                    placeholder="NET-AP600"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-blue-600 focus:outline-none"
                  />
                  {errors.sku && <p className="mt-1 text-xs text-red-600">{errors.sku}</p>}
                </div>

                <div>
                  <label htmlFor="item-location" className="block text-xs font-semibold text-slate-700">
                    Lokasi Rak
                  </label>
                  <input
                    id="item-location"
                    type="text"
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    placeholder="Rak A-01"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="item-name" className="block text-xs font-semibold text-slate-700">
                  Nama Barang
                </label>
                <input
                  id="item-name"
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Access Point WiFi 6 Dual-Band"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
                {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name}</p>}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="item-cat" className="block text-xs font-semibold text-slate-700">
                    Kategori
                  </label>
                  <select
                    id="item-cat"
                    value={form.categoryId}
                    onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  {errors.categoryId && (
                    <p className="mt-1 text-xs text-red-600">{errors.categoryId}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="item-sup" className="block text-xs font-semibold text-slate-700">
                    Supplier
                  </label>
                  <select
                    id="item-sup"
                    value={form.supplierId}
                    onChange={(e) => setForm({ ...form, supplierId: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  >
                    {suppliers.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                  {errors.supplierId && (
                    <p className="mt-1 text-xs text-red-600">{errors.supplierId}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="item-unit" className="block text-xs font-semibold text-slate-700">
                    Satuan
                  </label>
                  <input
                    id="item-unit"
                    type="text"
                    value={form.unit}
                    onChange={(e) => setForm({ ...form, unit: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                  {errors.unit && <p className="mt-1 text-xs text-red-600">{errors.unit}</p>}
                </div>
                <div>
                  <label htmlFor="item-stock" className="block text-xs font-semibold text-slate-700">
                    Stok Awal / Saat Ini
                  </label>
                  <input
                    id="item-stock"
                    type="number"
                    min={0}
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: Number(e.target.value) })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-blue-600 focus:outline-none"
                  />
                  {errors.stock && <p className="mt-1 text-xs text-red-600">{errors.stock}</p>}
                </div>
                <div>
                  <label htmlFor="item-min" className="block text-xs font-semibold text-slate-700">
                    Stok Minimum
                  </label>
                  <input
                    id="item-min"
                    type="number"
                    min={0}
                    value={form.minStock}
                    onChange={(e) => setForm({ ...form, minStock: Number(e.target.value) })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-blue-600 focus:outline-none"
                  />
                  {errors.minStock && <p className="mt-1 text-xs text-red-600">{errors.minStock}</p>}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="item-buy" className="block text-xs font-semibold text-slate-700">
                    Harga Beli (Rp)
                  </label>
                  <input
                    id="item-buy"
                    type="number"
                    min={0}
                    value={form.buyPrice}
                    onChange={(e) => setForm({ ...form, buyPrice: Number(e.target.value) })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-blue-600 focus:outline-none"
                  />
                  {errors.buyPrice && <p className="mt-1 text-xs text-red-600">{errors.buyPrice}</p>}
                </div>
                <div>
                  <label htmlFor="item-sell" className="block text-xs font-semibold text-slate-700">
                    Harga Jual (Rp)
                  </label>
                  <input
                    id="item-sell"
                    type="number"
                    min={0}
                    value={form.sellPrice}
                    onChange={(e) => setForm({ ...form, sellPrice: Number(e.target.value) })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-blue-600 focus:outline-none"
                  />
                  {errors.sellPrice && (
                    <p className="mt-1 text-xs text-red-600">{errors.sellPrice}</p>
                  )}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
                >
                  {editingId ? 'Simpan Perubahan' : 'Simpan Barang'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {confirmDelete && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl p-6">
            <h2 id="delete-modal-title" className="text-base font-bold text-slate-900">
              Konfirmasi Hapus Barang
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Hapus <span className="font-semibold text-slate-900">{confirmDelete.name}</span> (
              <span className="font-mono text-xs">{confirmDelete.sku}</span>)? Pada CodeIgniter 4,
              aksi ini menggunakan SoftDeletes agar histori transaksi tetap aman.
            </p>
            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteItem(confirmDelete);
                  setConfirmDelete(null);
                }}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
              >
                Ya, Hapus Barang
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
