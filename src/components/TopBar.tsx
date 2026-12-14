import { Download, FileSpreadsheet, Menu } from 'lucide-react';
import type { NavSection, UserRole } from '../types/inventory';
import { getRoleLabel } from '../utils/inventoryRules';

interface TopBarProps {
  activeSection: NavSection;
  role: UserRole;
  onOpenMobileMenu: () => void;
  onExportExcel: () => void;
  onDownloadZip: () => void;
}

const SECTION_LABELS: Record<NavSection, string> = {
  dashboard: 'Dashboard Ringkasan',
  items: 'Master Data Barang',
  master: 'Kategori & Supplier',
  transactions: 'Transaksi Stok Masuk & Keluar',
  reports: 'Laporan PDF & Excel',
  api: 'REST API v1 Explorer',
  codebase: 'Kode Sumber CodeIgniter 4',
  users: 'Manajemen User & Role',
};

export function TopBar({
  activeSection,
  role,
  onOpenMobileMenu,
  onExportExcel,
  onDownloadZip,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-4 bg-white border-b border-slate-200 px-4 sm:px-6 py-3.5 no-print">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Buka menu navigasi"
          className="lg:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100 hover:text-slate-900 shrink-0"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="flex items-center gap-2 text-sm min-w-0">
          <span className="text-slate-400 whitespace-nowrap hidden sm:inline">StokKu CI4</span>
          <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
            /
          </span>
          <h1 className="font-semibold text-slate-900 truncate">
            {SECTION_LABELS[activeSection]}
          </h1>
          <span className="hidden md:inline text-xs text-slate-500 whitespace-nowrap">
            · {getRoleLabel(role)}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        <button
          type="button"
          onClick={onExportExcel}
          className="hidden sm:inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
        >
          <FileSpreadsheet className="h-4 w-4 text-emerald-600" aria-hidden="true" />
          <span>Export Excel</span>
        </button>
        <button
          type="button"
          onClick={onDownloadZip}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-3 sm:px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          <span className="sm:hidden">CI4 (.zip)</span>
          <span className="hidden sm:inline">Download CI4 (.zip)</span>
        </button>
      </div>
    </header>
  );
}
