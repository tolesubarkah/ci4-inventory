import {
  Boxes,
  Code2,
  FileSpreadsheet,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Repeat,
  ShieldCheck,
  TerminalSquare,
  Users,
  X,
} from 'lucide-react';
import type { NavSection, UserAccount } from '../types/inventory';
import { getRoleLabel, hasPermission } from '../utils/inventoryRules';

interface SidebarProps {
  activeSection: NavSection;
  onNavigate: (section: NavSection) => void;
  currentUser: UserAccount;
  onOpenLoginScreen: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

interface NavItem {
  id: NavSection;
  label: string;
  icon: typeof LayoutDashboard;
  adminOnly?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'items', label: 'Data Barang', icon: Boxes },
  { id: 'master', label: 'Kategori & Supplier', icon: FolderTree },
  { id: 'transactions', label: 'Transaksi Stok', icon: Repeat },
  { id: 'reports', label: 'Laporan PDF & Excel', icon: FileSpreadsheet },
  { id: 'api', label: 'REST API Explorer', icon: TerminalSquare },
  { id: 'codebase', label: 'Kode Sumber CI4', icon: Code2 },
  { id: 'users', label: 'Manajemen User', icon: Users, adminOnly: true },
];

export function Sidebar({
  activeSection,
  onNavigate,
  currentUser,
  onOpenLoginScreen,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const visibleItems = NAV_ITEMS.filter(
    (item) => !item.adminOnly || hasPermission(currentUser.role, 'manage_users')
  );

  const navContent = (
    <div className="flex h-full flex-col bg-white border-r border-slate-200 w-64">
      <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-700 text-white">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          </div>
          <span className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap">
            StokKu CI4
          </span>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Tutup menu navigasi"
          className="lg:hidden rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav aria-label="Menu utama" className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {visibleItems.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onNavigate(item.id);
                onCloseMobile();
              }}
              aria-current={active ? 'page' : undefined}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${active ? 'text-blue-700' : 'text-slate-400'}`}
                aria-hidden="true"
              />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="border-t border-slate-200 p-4 space-y-3">
        <div className="text-xs leading-relaxed">
          <div className="font-semibold text-slate-900 truncate">{currentUser.name}</div>
          <div className="text-slate-500 truncate">
            {getRoleLabel(currentUser.role)} · {currentUser.email}
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenLoginScreen}
          className="w-full flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors whitespace-nowrap"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Ganti Akun / Login</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block shrink-0 no-print">{navContent}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden no-print">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full">{navContent}</aside>
        </div>
      )}
    </>
  );
}
