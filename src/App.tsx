import { useEffect, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import type {
  Category,
  Item,
  NavSection,
  StockTransaction,
  Supplier,
  UserAccount,
} from './types/inventory';
import {
  INITIAL_CATEGORIES,
  INITIAL_ITEMS,
  INITIAL_SUPPLIERS,
  INITIAL_TRANSACTIONS,
  INITIAL_USERS,
} from './data/seedData';
import { CI4_FILES } from './data/ci4Codebase';
import {
  applyStockTransaction,
  hasPermission,
  type ItemFormInput,
  type TransactionInput,
} from './utils/inventoryRules';
import { downloadCi4ProjectZip, exportInventoryToExcel } from './utils/exportReports';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { LoginView } from './components/LoginView';
import { DashboardView } from './components/DashboardView';
import { ItemsView } from './components/ItemsView';
import { MasterDataView } from './components/MasterDataView';
import { TransactionsView } from './components/TransactionsView';
import { ReportsView } from './components/ReportsView';
import { ApiExplorerView } from './components/ApiExplorerView';
import { CodebaseView } from './components/CodebaseView';
import { UsersView } from './components/UsersView';

const STORAGE_KEY = 'stokku_ci4_workspace_v1';

interface PersistedState {
  items: Item[];
  categories: Category[];
  suppliers: Supplier[];
  transactions: StockTransaction[];
  users: UserAccount[];
  currentUserId: string;
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (parsed.items && parsed.categories && parsed.suppliers && parsed.transactions && parsed.users) {
        return {
          items: parsed.items,
          categories: parsed.categories,
          suppliers: parsed.suppliers,
          transactions: parsed.transactions,
          users: parsed.users,
          currentUserId: parsed.currentUserId ?? parsed.users[0]?.id ?? 'usr-admin',
        };
      }
    }
  } catch {
    // Fallback to clean seed data if localStorage is corrupted
  }
  return {
    items: INITIAL_ITEMS,
    categories: INITIAL_CATEGORIES,
    suppliers: INITIAL_SUPPLIERS,
    transactions: INITIAL_TRANSACTIONS,
    users: INITIAL_USERS,
    currentUserId: INITIAL_USERS[0].id,
  };
}

export default function App() {
  const [initial] = useState<PersistedState>(() => loadInitialState());
  const [items, setItems] = useState<Item[]>(initial.items);
  const [categories, setCategories] = useState<Category[]>(initial.categories);
  const [suppliers, setSuppliers] = useState<Supplier[]>(initial.suppliers);
  const [transactions, setTransactions] = useState<StockTransaction[]>(initial.transactions);
  const [users, setUsers] = useState<UserAccount[]>(initial.users);
  const [currentUserId, setCurrentUserId] = useState<string>(initial.currentUserId);

  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [showLoginScreen, setShowLoginScreen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const currentUser = users.find((u) => u.id === currentUserId) ?? users[0];

  useEffect(() => {
    const payload: PersistedState = {
      items,
      categories,
      suppliers,
      transactions,
      users,
      currentUserId,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  }, [items, categories, suppliers, transactions, users, currentUserId]);

  useEffect(() => {
    if (activeSection === 'users' && !hasPermission(currentUser.role, 'manage_users')) {
      setActiveSection('dashboard');
    }
  }, [activeSection, currentUser.role]);

  const notify = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const handleSaveItem = (input: ItemFormInput, editingId: string | null) => {
    const today = new Date().toISOString().slice(0, 10);
    if (editingId) {
      setItems((prev) =>
        prev.map((item) =>
          item.id === editingId
            ? {
                ...item,
                ...input,
                sku: input.sku.trim().toUpperCase(),
                name: input.name.trim(),
                unit: input.unit.trim(),
                location: input.location.trim(),
                updatedAt: today,
              }
            : item
        )
      );
      notify(`Barang "${input.name}" berhasil diperbarui.`);
    } else {
      const newItem: Item = {
        id: `item-${Date.now()}`,
        ...input,
        sku: input.sku.trim().toUpperCase(),
        name: input.name.trim(),
        unit: input.unit.trim(),
        location: input.location.trim(),
        updatedAt: today,
      };
      setItems((prev) => [newItem, ...prev]);
      notify(`Barang baru "${newItem.name}" berhasil ditambahkan.`);
    }
  };

  const handleDeleteItem = (item: Item) => {
    setItems((prev) => prev.filter((i) => i.id !== item.id));
    notify(`Barang "${item.name}" telah dihapus.`);
  };

  const handleRecordTransaction = (input: TransactionInput) => {
    const result = applyStockTransaction(items, input, currentUser.name);
    if (!result.ok || !result.updatedItems || !result.transaction) {
      return { ok: false, error: result.error };
    }
    setItems(result.updatedItems);
    setTransactions((prev) => [result.transaction!, ...prev]);
    notify(
      `Mutasi ${result.transaction.type === 'masuk' ? 'stok masuk' : 'stok keluar'} (${result.transaction.referenceNo}) berhasil disimpan.`
    );
    return { ok: true };
  };

  const handleExportExcel = (targetItems: Item[] = items) => {
    exportInventoryToExcel({
      items: targetItems,
      transactions,
      categories,
      suppliers,
    });
    notify('File laporan Excel (.xlsx) berhasil diunduh.');
  };

  const handleDownloadZip = async () => {
    await downloadCi4ProjectZip(CI4_FILES);
    notify('Paket kode sumber CodeIgniter 4 (.zip) berhasil diunduh.');
  };

  if (showLoginScreen) {
    return (
      <LoginView
        users={users}
        onLoginSuccess={(loggedUser) => {
          setCurrentUserId(loggedUser.id);
          setUsers((prev) =>
            prev.map((u) =>
              u.id === loggedUser.id
                ? { ...u, lastLogin: new Date().toISOString().slice(0, 16).replace('T', ' ') }
                : u
            )
          );
          setShowLoginScreen(false);
          setActiveSection('dashboard');
          notify(`Masuk sebagai ${loggedUser.name}.`);
        }}
        onCancelBack={() => setShowLoginScreen(false)}
      />
    );
  }

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      <Sidebar
        activeSection={activeSection}
        onNavigate={setActiveSection}
        currentUser={currentUser}
        onOpenLoginScreen={() => setShowLoginScreen(true)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          activeSection={activeSection}
          role={currentUser.role}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onExportExcel={() => handleExportExcel(items)}
          onDownloadZip={handleDownloadZip}
        />

        <main className="flex-1 p-4 sm:p-6 max-w-[1400px] w-full mx-auto">
          {activeSection === 'dashboard' && (
            <DashboardView
              items={items}
              transactions={transactions}
              categories={categories}
              role={currentUser.role}
              onNavigate={setActiveSection}
            />
          )}

          {activeSection === 'items' && (
            <ItemsView
              items={items}
              categories={categories}
              suppliers={suppliers}
              role={currentUser.role}
              onSaveItem={handleSaveItem}
              onDeleteItem={handleDeleteItem}
            />
          )}

          {activeSection === 'master' && (
            <MasterDataView
              categories={categories}
              suppliers={suppliers}
              items={items}
              role={currentUser.role}
              onAddCategory={(cat) => {
                setCategories((prev) => [...prev, { id: `cat-${Date.now()}`, ...cat }]);
                notify(`Kategori "${cat.name}" ditambahkan.`);
              }}
              onDeleteCategory={(id) => {
                setCategories((prev) => prev.filter((c) => c.id !== id));
                notify('Kategori dihapus.');
              }}
              onAddSupplier={(sup) => {
                setSuppliers((prev) => [...prev, { id: `sup-${Date.now()}`, ...sup }]);
                notify(`Supplier "${sup.name}" ditambahkan.`);
              }}
              onDeleteSupplier={(id) => {
                setSuppliers((prev) => prev.filter((s) => s.id !== id));
                notify('Supplier dihapus.');
              }}
            />
          )}

          {activeSection === 'transactions' && (
            <TransactionsView
              items={items}
              transactions={transactions}
              role={currentUser.role}
              onRecordTransaction={handleRecordTransaction}
            />
          )}

          {activeSection === 'reports' && (
            <ReportsView
              items={items}
              transactions={transactions}
              categories={categories}
              suppliers={suppliers}
              currentUser={currentUser}
              onExportExcel={handleExportExcel}
            />
          )}

          {activeSection === 'api' && (
            <ApiExplorerView
              items={items}
              transactions={transactions}
              users={users}
              currentUser={currentUser}
              onUpdateItems={(nextItems) => {
                setItems(nextItems);
                notify('Data barang diperbarui melalui REST API Explorer.');
              }}
            />
          )}

          {activeSection === 'codebase' && <CodebaseView onDownloadZip={handleDownloadZip} />}

          {activeSection === 'users' && hasPermission(currentUser.role, 'manage_users') && (
            <UsersView
              users={users}
              currentUserId={currentUser.id}
              onAddUser={(u) => {
                setUsers((prev) => [...prev, { id: `usr-${Date.now()}`, ...u }]);
                notify(`Akun "${u.name}" berhasil dibuat.`);
              }}
              onToggleActive={(id) => {
                setUsers((prev) =>
                  prev.map((u) => (u.id === id ? { ...u, active: !u.active } : u))
                );
                notify('Status pengguna diperbarui.');
              }}
            />
          )}
        </main>
      </div>

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-900 px-4 py-3 text-xs font-medium text-white shadow-lg no-print"
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />
          <span>{toastMessage}</span>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            aria-label="Tutup notifikasi"
            className="ml-1 text-slate-400 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
