export type UserRole = 'admin' | 'gudang' | 'pimpinan';

export type Permission =
  | 'view_dashboard'
  | 'view_items'
  | 'create_item'
  | 'edit_item'
  | 'delete_item'
  | 'manage_master'
  | 'record_transaction'
  | 'export_report'
  | 'manage_users'
  | 'use_api_write';

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  password: string;
  role: UserRole;
  active: boolean;
  lastLogin?: string;
}

export interface Category {
  id: string;
  name: string;
  code: string;
  description: string;
}

export interface Supplier {
  id: string;
  name: string;
  contactPerson: string;
  phone: string;
  city: string;
}

export interface Item {
  id: string;
  sku: string;
  name: string;
  categoryId: string;
  supplierId: string;
  unit: string;
  buyPrice: number;
  sellPrice: number;
  stock: number;
  minStock: number;
  location: string;
  updatedAt: string;
}

export type TransactionType = 'masuk' | 'keluar';

export interface StockTransaction {
  id: string;
  referenceNo: string;
  itemId: string;
  itemSku: string;
  itemName: string;
  type: TransactionType;
  quantity: number;
  previousStock: number;
  resultingStock: number;
  notes: string;
  actorName: string;
  createdAt: string;
}

export type StockStatus = 'aman' | 'menipis' | 'habis';

export type NavSection =
  | 'dashboard'
  | 'items'
  | 'master'
  | 'transactions'
  | 'reports'
  | 'api'
  | 'codebase'
  | 'users';

export interface Ci4File {
  path: string;
  folder: string;
  language: 'php' | 'json' | 'env' | 'markdown';
  summary: string;
  content: string;
}
