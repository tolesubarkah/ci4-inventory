import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyStockTransaction,
  computeInventoryMetrics,
  getStockStatus,
  hasPermission,
  makeDemoToken,
  simulateCi4RestApi,
  validateItemInput,
} from './inventoryRules';
import type { Item, StockTransaction, UserAccount } from '../types/inventory';

const sampleItems: Item[] = [
  {
    id: 'item-1',
    sku: 'ELK-001',
    name: 'Router Mikrotik RB4011',
    categoryId: 'cat-1',
    supplierId: 'sup-1',
    unit: 'Unit',
    buyPrice: 2500000,
    sellPrice: 3100000,
    stock: 12,
    minStock: 5,
    location: 'Rak A-01',
    updatedAt: '2026-12-10',
  },
  {
    id: 'item-2',
    sku: 'ELK-002',
    name: 'Switch Gigabit 24-Port',
    categoryId: 'cat-1',
    supplierId: 'sup-1',
    unit: 'Unit',
    buyPrice: 1500000,
    sellPrice: 1950000,
    stock: 3,
    minStock: 5,
    location: 'Rak A-02',
    updatedAt: '2026-12-10',
  },
  {
    id: 'item-3',
    sku: 'ATK-001',
    name: 'Kertas Label Barcode',
    categoryId: 'cat-2',
    supplierId: 'sup-2',
    unit: 'Roll',
    buyPrice: 45000,
    sellPrice: 65000,
    stock: 0,
    minStock: 10,
    location: 'Rak B-04',
    updatedAt: '2026-12-10',
  },
];

const sampleUsers: UserAccount[] = [
  {
    id: 'usr-1',
    name: 'Raka Pratama',
    email: 'admin@stokku.id',
    password: 'password123',
    role: 'admin',
    active: true,
  },
  {
    id: 'usr-2',
    name: 'Sinta Dewi',
    email: 'gudang@stokku.id',
    password: 'password123',
    role: 'gudang',
    active: true,
  },
  {
    id: 'usr-3',
    name: 'Budi Santoso',
    email: 'viewer@stokku.id',
    password: 'password123',
    role: 'pimpinan',
    active: true,
  },
];

test('RBAC permission matrix enforces role boundaries', () => {
  assert.equal(hasPermission('admin', 'delete_item'), true);
  assert.equal(hasPermission('admin', 'manage_users'), true);
  assert.equal(hasPermission('gudang', 'record_transaction'), true);
  assert.equal(hasPermission('gudang', 'delete_item'), false);
  assert.equal(hasPermission('gudang', 'manage_users'), false);
  assert.equal(hasPermission('pimpinan', 'export_report'), true);
  assert.equal(hasPermission('pimpinan', 'create_item'), false);
  assert.equal(hasPermission('pimpinan', 'record_transaction'), false);
});

test('getStockStatus classifies aman, menipis, and habis accurately', () => {
  assert.equal(getStockStatus(12, 5), 'aman');
  assert.equal(getStockStatus(5, 5), 'menipis');
  assert.equal(getStockStatus(3, 5), 'menipis');
  assert.equal(getStockStatus(0, 10), 'habis');
});

test('validateItemInput rejects duplicate SKU and negative numbers', () => {
  const duplicateResult = validateItemInput(
    {
      sku: 'elk-001',
      name: 'Router Baru',
      categoryId: 'cat-1',
      supplierId: 'sup-1',
      unit: 'Unit',
      buyPrice: -100,
      sellPrice: 200,
      stock: 5,
      minStock: 2,
      location: 'Rak A',
    },
    sampleItems,
    null
  );
  assert.equal(duplicateResult.valid, false);
  assert.ok(duplicateResult.errors.sku);
  assert.ok(duplicateResult.errors.buyPrice);

  const editSelfResult = validateItemInput(
    {
      sku: 'ELK-001',
      name: 'Router Mikrotik RB4011 Updated',
      categoryId: 'cat-1',
      supplierId: 'sup-1',
      unit: 'Unit',
      buyPrice: 2500000,
      sellPrice: 3200000,
      stock: 12,
      minStock: 5,
      location: 'Rak A-01',
    },
    sampleItems,
    'item-1'
  );
  assert.equal(editSelfResult.valid, true);
});

test('applyStockTransaction updates stock and blocks outgoing exceeding stock', () => {
  const blocked = applyStockTransaction(
    sampleItems,
    {
      itemId: 'item-2',
      type: 'keluar',
      quantity: 5,
      referenceNo: 'SJ-009',
      notes: 'Pengiriman cabang',
    },
    'Sinta Dewi'
  );
  assert.equal(blocked.ok, false);
  assert.match(blocked.error ?? '', /tidak mencukupi/i);

  const successOut = applyStockTransaction(
    sampleItems,
    {
      itemId: 'item-1',
      type: 'keluar',
      quantity: 4,
      referenceNo: 'SJ-010',
      notes: 'Distribusi proyek',
    },
    'Sinta Dewi',
    '2026-12-13T10:00:00.000Z'
  );
  assert.equal(successOut.ok, true);
  assert.equal(successOut.updatedItems?.[0].stock, 8);
  assert.equal(successOut.transaction?.previousStock, 12);
  assert.equal(successOut.transaction?.resultingStock, 8);
});

test('computeInventoryMetrics sums units, valuation, and alerts correctly', () => {
  const txs: StockTransaction[] = [
    {
      id: 'tx-1',
      referenceNo: 'PO-001',
      itemId: 'item-1',
      itemSku: 'ELK-001',
      itemName: 'Router Mikrotik RB4011',
      type: 'masuk',
      quantity: 10,
      previousStock: 2,
      resultingStock: 12,
      notes: 'Restock',
      actorName: 'Admin',
      createdAt: '2026-12-12T08:00:00.000Z',
    },
  ];
  const metrics = computeInventoryMetrics(sampleItems, txs);
  assert.equal(metrics.totalSku, 3);
  assert.equal(metrics.totalUnits, 15);
  assert.equal(metrics.totalAssetValue, 12 * 2500000 + 3 * 1500000);
  assert.equal(metrics.lowStockCount, 1);
  assert.equal(metrics.outOfStockCount, 1);
  assert.equal(metrics.totalIn30Days, 10);
});

test('simulateCi4RestApi enforces Bearer auth, role guards, and CRUD creation', () => {
  // Missing token -> 401
  const unauth = simulateCi4RestApi({
    method: 'GET',
    endpoint: '/api/v1/barang',
    authHeader: '',
    bodyText: '',
    items: sampleItems,
    transactions: [],
    users: sampleUsers,
  });
  assert.equal(unauth.status, 401);

  // Viewer cannot POST -> 403
  const viewerToken = `Bearer ${makeDemoToken(sampleUsers[2])}`;
  const forbidden = simulateCi4RestApi({
    method: 'POST',
    endpoint: '/api/v1/barang',
    authHeader: viewerToken,
    bodyText: JSON.stringify({ sku: 'NEW-001', name: 'Barang Test' }),
    items: sampleItems,
    transactions: [],
    users: sampleUsers,
  });
  assert.equal(forbidden.status, 403);

  // Admin can POST -> 201
  const adminToken = `Bearer ${makeDemoToken(sampleUsers[0])}`;
  const created = simulateCi4RestApi({
    method: 'POST',
    endpoint: '/api/v1/barang',
    authHeader: adminToken,
    bodyText: JSON.stringify({
      sku: 'NET-900',
      name: 'Access Point WiFi 6',
      categoryId: 'cat-1',
      supplierId: 'sup-1',
      unit: 'Unit',
      buyPrice: 1200000,
      sellPrice: 1650000,
      stock: 8,
      minStock: 3,
      location: 'Rak C-01',
    }),
    items: sampleItems,
    transactions: [],
    users: sampleUsers,
  });
  assert.equal(created.status, 201);
  assert.equal(created.updatedItems?.length, 4);
});
