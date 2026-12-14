import { useState, type FormEvent } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { Category, Item, Supplier, UserRole } from '../types/inventory';
import { hasPermission } from '../utils/inventoryRules';

interface MasterDataViewProps {
  categories: Category[];
  suppliers: Supplier[];
  items: Item[];
  role: UserRole;
  onAddCategory: (cat: Omit<Category, 'id'>) => void;
  onDeleteCategory: (id: string) => void;
  onAddSupplier: (sup: Omit<Supplier, 'id'>) => void;
  onDeleteSupplier: (id: string) => void;
}

export function MasterDataView({
  categories,
  suppliers,
  items,
  role,
  onAddCategory,
  onDeleteCategory,
  onAddSupplier,
  onDeleteSupplier,
}: MasterDataViewProps) {
  const canManage = hasPermission(role, 'manage_master');

  const [catCode, setCatCode] = useState('');
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catError, setCatError] = useState('');

  const [supName, setSupName] = useState('');
  const [supContact, setSupContact] = useState('');
  const [supPhone, setSupPhone] = useState('');
  const [supCity, setSupCity] = useState('');
  const [supError, setSupError] = useState('');

  const handleCatSubmit = (e: FormEvent) => {
    e.preventDefault();
    setCatError('');
    if (!catCode.trim() || !catName.trim()) {
      setCatError('Kode dan nama kategori wajib diisi.');
      return;
    }
    if (categories.some((c) => c.code.toUpperCase() === catCode.trim().toUpperCase())) {
      setCatError('Kode kategori sudah terdaftar.');
      return;
    }
    onAddCategory({
      code: catCode.trim().toUpperCase(),
      name: catName.trim(),
      description: catDesc.trim() || '-',
    });
    setCatCode('');
    setCatName('');
    setCatDesc('');
  };

  const handleSupSubmit = (e: FormEvent) => {
    e.preventDefault();
    setSupError('');
    if (!supName.trim() || !supPhone.trim()) {
      setSupError('Nama supplier dan nomor telepon wajib diisi.');
      return;
    }
    onAddSupplier({
      name: supName.trim(),
      contactPerson: supContact.trim() || '-',
      phone: supPhone.trim(),
      city: supCity.trim() || '-',
    });
    setSupName('');
    setSupContact('');
    setSupPhone('');
    setSupCity('');
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
      {/* Kategori */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
        <div>
          <h2 className="text-base font-bold text-slate-900">Master Kategori Barang</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Pengelompokan SKU untuk laporan stok dan filter gudang.
          </p>
        </div>

        {canManage && (
          <form onSubmit={handleCatSubmit} className="space-y-3 border-b border-slate-200 pb-5">
            {catError && <p className="text-xs text-red-600">{catError}</p>}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="cat-code" className="block text-xs font-semibold text-slate-700">
                  Kode
                </label>
                <input
                  id="cat-code"
                  type="text"
                  value={catCode}
                  onChange={(e) => setCatCode(e.target.value.toUpperCase())}
                  placeholder="ELK"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-mono focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="cat-name" className="block text-xs font-semibold text-slate-700">
                  Nama Kategori
                </label>
                <input
                  id="cat-name"
                  type="text"
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  placeholder="Elektronik Gudang"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                aria-label="Keterangan kategori"
                value={catDesc}
                onChange={(e) => setCatDesc(e.target.value)}
                placeholder="Deskripsi singkat kategori..."
                className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-blue-600 focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Tambah Kategori</span>
              </button>
            </div>
          </form>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                <th className="py-2 pr-3">Kode</th>
                <th className="py-2 pr-3">Nama Kategori</th>
                <th className="py-2 pr-3 text-right">SKU</th>
                {canManage && <th className="py-2 text-right">Aksi</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {categories.map((cat) => {
                const usedCount = items.filter((i) => i.categoryId === cat.id).length;
                return (
                  <tr key={cat.id} className="hover:bg-slate-50">
                    <td className="py-2.5 pr-3 font-mono text-xs font-semibold text-slate-700">
                      {cat.code}
                    </td>
                    <td className="py-2.5 pr-3">
                      <div className="font-medium text-slate-900">{cat.name}</div>
                      <div className="text-xs text-slate-500">{cat.description}</div>
                    </td>
                    <td className="py-2.5 pr-3 text-right font-mono tabular-nums text-xs text-slate-600">
                      {usedCount}
                    </td>
                    {canManage && (
                      <td className="py-2.5 text-right">
                        <button
                          type="button"
                          disabled={usedCount > 0}
                          onClick={() => onDeleteCategory(cat.id)}
                          aria-label={`Hapus kategori ${cat.name}`}
                          title={
                            usedCount > 0
                              ? 'Tidak dapat dihapus karena masih dipakai oleh barang'
                              : 'Hapus kategori'
                          }
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700 disabled:opacity-30 disabled:pointer-events-none"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Supplier */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
        <div>
          <h2 className="text-base font-bold text-slate-900">Master Data Supplier</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Mitra pemasok barang untuk pelacakan pengadaan dan restock.
          </p>
        </div>

        {canManage && (
          <form onSubmit={handleSupSubmit} className="space-y-3 border-b border-slate-200 pb-5">
            {supError && <p className="text-xs text-red-600">{supError}</p>}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="sup-name" className="block text-xs font-semibold text-slate-700">
                  Nama Perusahaan
                </label>
                <input
                  id="sup-name"
                  type="text"
                  value={supName}
                  onChange={(e) => setSupName(e.target.value)}
                  placeholder="PT Sinar Logistik"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="sup-contact" className="block text-xs font-semibold text-slate-700">
                  Nama PIC
                </label>
                <input
                  id="sup-contact"
                  type="text"
                  value={supContact}
                  onChange={(e) => setSupContact(e.target.value)}
                  placeholder="Andi Kusuma"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
              <div>
                <label htmlFor="sup-phone" className="block text-xs font-semibold text-slate-700">
                  Telepon
                </label>
                <input
                  id="sup-phone"
                  type="text"
                  value={supPhone}
                  onChange={(e) => setSupPhone(e.target.value)}
                  placeholder="021-889900"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-mono focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="sup-city" className="block text-xs font-semibold text-slate-700">
                  Kota
                </label>
                <input
                  id="sup-city"
                  type="text"
                  value={supCity}
                  onChange={(e) => setSupCity(e.target.value)}
                  placeholder="Jakarta"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Tambah Supplier</span>
              </button>
            </div>
          </form>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                <th className="py-2 pr-3">Supplier</th>
                <th className="py-2 pr-3">Kontak & Kota</th>
                <th className="py-2 pr-3 text-right">SKU</th>
                {canManage && <th className="py-2 text-right">Aksi</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {suppliers.map((sup) => {
                const usedCount = items.filter((i) => i.supplierId === sup.id).length;
                return (
                  <tr key={sup.id} className="hover:bg-slate-50">
                    <td className="py-2.5 pr-3">
                      <div className="font-medium text-slate-900">{sup.name}</div>
                      <div className="text-xs text-slate-500">PIC: {sup.contactPerson}</div>
                    </td>
                    <td className="py-2.5 pr-3 text-xs text-slate-600">
                      <div className="font-mono">{sup.phone}</div>
                      <div className="text-slate-500">{sup.city}</div>
                    </td>
                    <td className="py-2.5 pr-3 text-right font-mono tabular-nums text-xs text-slate-600">
                      {usedCount}
                    </td>
                    {canManage && (
                      <td className="py-2.5 text-right">
                        <button
                          type="button"
                          disabled={usedCount > 0}
                          onClick={() => onDeleteSupplier(sup.id)}
                          aria-label={`Hapus supplier ${sup.name}`}
                          title={
                            usedCount > 0
                              ? 'Tidak dapat dihapus karena masih dipakai oleh barang'
                              : 'Hapus supplier'
                          }
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700 disabled:opacity-30 disabled:pointer-events-none"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
