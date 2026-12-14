import type {
  Item,
  Permission,
  StockStatus,
  StockTransaction,
  TransactionType,
  UserAccount,
  UserRole,
} from '../types/inventory';

const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  admin: [
    'view_dashboard',
    'view_items',
    'create_item',
    'edit_item',
    'delete_item',
    'manage_master',
    'record_transaction',
    'export_report',
    'manage_users',
    'use_api_write',
  ],
  gudang: [
    'view_dashboard',
    'view_items',
    'create_item',
    'edit_item',
    'record_transaction',
    'export_report',
    'use_api_write',
  ],
  pimpinan: ['view_dashboard', 'view_items', 'export_report'],
};

export function hasPermission(role: UserRole, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

export function getRoleLabel(role: UserRole): string {
  switch (role) {
    case 'admin':
      return 'Administrator';
    case 'gudang':
      return 'Staff Gudang';
    case 'pimpinan':
      return 'Pimpinan (Read-Only)';
  }
}

export function getStockStatus(stock: number, minStock: number): StockStatus {
  if (stock <= 0) return 'habis';
  if (stock <= minStock) return 'menipis';
  return 'aman';
}

export interface ItemFormInput {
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
}

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

export function validateItemInput(
  input: ItemFormInput,
  existingItems: Item[],
  editingId?: string | null
): ValidationResult {
  const errors: Record<string, string> = {};
  const normalizedSku = input.sku.trim().toUpperCase();

  if (!normalizedSku) {
    errors.sku = 'Kode SKU wajib diisi.';
  } else if (!/^[A-Z0-9-]+$/.test(normalizedSku)) {
    errors.sku = 'SKU hanya boleh huruf, angka, dan tanda hubung (-).';
  } else {
    const duplicate = existingItems.find(
      (item) => item.sku.toUpperCase() === normalizedSku && item.id !== editingId
    );
    if (duplicate) {
      errors.sku = `SKU "${normalizedSku}" sudah digunakan oleh ${duplicate.name}.`;
    }
  }

  if (!input.name.trim()) {
    errors.name = 'Nama barang wajib diisi.';
  } else if (input.name.trim().length < 3) {
    errors.name = 'Nama barang minimal 3 karakter.';
  }

  if (!input.categoryId) {
    errors.categoryId = 'Kategori wajib dipilih.';
  }

  if (!input.supplierId) {
    errors.supplierId = 'Supplier wajib dipilih.';
  }

  if (!input.unit.trim()) {
    errors.unit = 'Satuan wajib diisi (misal: Unit, Pcs, Box).';
  }

  if (Number.isNaN(input.buyPrice) || input.buyPrice < 0) {
    errors.buyPrice = 'Harga beli tidak boleh negatif.';
  }

  if (Number.isNaN(input.sellPrice) || input.sellPrice < 0) {
    errors.sellPrice = 'Harga jual tidak boleh negatif.';
  }

  if (Number.isNaN(input.stock) || input.stock < 0 || !Number.isInteger(input.stock)) {
    errors.stock = 'Stok harus berupa bilangan bulat >= 0.';
  }

  if (Number.isNaN(input.minStock) || input.minStock < 0 || !Number.isInteger(input.minStock)) {
    errors.minStock = 'Stok minimum harus berupa bilangan bulat >= 0.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export interface TransactionInput {
  itemId: string;
  type: TransactionType;
  quantity: number;
  referenceNo: string;
  notes: string;
}

export interface TransactionExecutionResult {
  ok: boolean;
  error?: string;
  updatedItems?: Item[];
  transaction?: StockTransaction;
}

export function applyStockTransaction(
  items: Item[],
  input: TransactionInput,
  actorName: string,
  nowIso: string = new Date().toISOString()
): TransactionExecutionResult {
  if (!input.itemId) {
    return { ok: false, error: 'Pilih barang terlebih dahulu.' };
  }
  if (!Number.isInteger(input.quantity) || input.quantity <= 0) {
    return { ok: false, error: 'Jumlah mutasi harus bilangan bulat lebih dari 0.' };
  }
  if (!input.referenceNo.trim()) {
    return { ok: false, error: 'Nomor referensi / dokumen wajib diisi.' };
  }

  const target = items.find((i) => i.id === input.itemId);
  if (!target) {
    return { ok: false, error: 'Barang tidak ditemukan di database.' };
  }

  if (input.type === 'keluar' && input.quantity > target.stock) {
    return {
      ok: false,
      error: `Stok "${target.name}" tidak mencukupi. Tersedia: ${target.stock} ${target.unit}, diminta: ${input.quantity} ${target.unit}.`,
    };
  }

  const nextStock =
    input.type === 'masuk' ? target.stock + input.quantity : target.stock - input.quantity;

  const updatedItems = items.map((item) =>
    item.id === target.id
      ? {
          ...item,
          stock: nextStock,
          updatedAt: nowIso.slice(0, 10),
        }
      : item
  );

  const transaction: StockTransaction = {
    id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    referenceNo: input.referenceNo.trim().toUpperCase(),
    itemId: target.id,
    itemSku: target.sku,
    itemName: target.name,
    type: input.type,
    quantity: input.quantity,
    previousStock: target.stock,
    resultingStock: nextStock,
    notes: input.notes.trim() || '-',
    actorName,
    createdAt: nowIso,
  };

  return { ok: true, updatedItems, transaction };
}

export interface InventoryMetrics {
  totalSku: number;
  totalUnits: number;
  totalAssetValue: number;
  lowStockCount: number;
  outOfStockCount: number;
  totalIn30Days: number;
  totalOut30Days: number;
}

export function computeInventoryMetrics(
  items: Item[],
  transactions: StockTransaction[]
): InventoryMetrics {
  let totalUnits = 0;
  let totalAssetValue = 0;
  let lowStockCount = 0;
  let outOfStockCount = 0;

  for (const item of items) {
    totalUnits += item.stock;
    totalAssetValue += item.stock * item.buyPrice;
    const status = getStockStatus(item.stock, item.minStock);
    if (status === 'habis') outOfStockCount += 1;
    else if (status === 'menipis') lowStockCount += 1;
  }

  let totalIn30Days = 0;
  let totalOut30Days = 0;
  for (const tx of transactions) {
    if (tx.type === 'masuk') totalIn30Days += tx.quantity;
    else totalOut30Days += tx.quantity;
  }

  return {
    totalSku: items.length,
    totalUnits,
    totalAssetValue,
    lowStockCount,
    outOfStockCount,
    totalIn30Days,
    totalOut30Days,
  };
}

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export interface ApiSimulationResponse {
  status: number;
  statusText: string;
  body: Record<string, unknown>;
  updatedItems?: Item[];
  issuedToken?: string;
}

export function makeDemoToken(user: UserAccount): string {
  return `ci4_jwt_${user.role}_${user.id}`;
}

export function resolveUserFromToken(
  authHeader: string,
  users: UserAccount[]
): UserAccount | null {
  const token = authHeader.replace(/^Bearer\s+/i, '').trim();
  if (!token) return null;
  return users.find((u) => u.active && makeDemoToken(u) === token) ?? null;
}

export function simulateCi4RestApi(params: {
  method: 'GET' | 'POST' | 'PUT' | 'DELETE';
  endpoint: string;
  authHeader: string;
  bodyText: string;
  items: Item[];
  transactions: StockTransaction[];
  users: UserAccount[];
}): ApiSimulationResponse {
  const { method, endpoint, authHeader, bodyText, items, transactions, users } = params;
  const cleanPath = endpoint.trim().replace(/\/+$/, '');

  // Public Auth endpoint
  if (method === 'POST' && cleanPath === '/api/v1/auth/login') {
    try {
      const parsed = JSON.parse(bodyText || '{}') as { email?: string; password?: string };
      const matched = users.find(
        (u) =>
          u.email.toLowerCase() === (parsed.email ?? '').toLowerCase() &&
          u.password === parsed.password &&
          u.active
      );
      if (!matched) {
        return {
          status: 401,
          statusText: '401 Unauthorized',
          body: {
            status: 'error',
            message: 'Email atau password salah, atau akun tidak aktif.',
          },
        };
      }
      const token = makeDemoToken(matched);
      return {
        status: 200,
        statusText: '200 OK',
        issuedToken: token,
        body: {
          status: 'success',
          message: 'Login berhasil.',
          data: {
            token_type: 'Bearer',
            expires_in: 3600,
            access_token: token,
            user: {
              id: matched.id,
              name: matched.name,
              email: matched.email,
              role: matched.role,
            },
          },
        },
      };
    } catch {
      return {
        status: 400,
        statusText: '400 Bad Request',
        body: { status: 'error', message: 'Payload JSON tidak valid.' },
      };
    }
  }

  // Protected endpoints require Bearer token
  const authUser = resolveUserFromToken(authHeader, users);
  if (!authUser) {
    return {
      status: 401,
      statusText: '401 Unauthorized',
      body: {
        status: 'error',
        message: 'Token Bearer tidak valid atau tidak disertakan pada header Authorization.',
      },
    };
  }

  if (method === 'GET' && cleanPath === '/api/v1/barang') {
    return {
      status: 200,
      statusText: '200 OK',
      body: {
        status: 'success',
        role: authUser.role,
        total: items.length,
        data: items.map((item) => ({
          ...item,
          stock_status: getStockStatus(item.stock, item.minStock),
        })),
      },
    };
  }

  if (method === 'GET' && cleanPath === '/api/v1/transaksi') {
    return {
      status: 200,
      statusText: '200 OK',
      body: {
        status: 'success',
        total: transactions.length,
        data: transactions.slice(0, 15),
      },
    };
  }

  if (method === 'POST' && cleanPath === '/api/v1/barang') {
    if (!hasPermission(authUser.role, 'use_api_write')) {
      return {
        status: 403,
        statusText: '403 Forbidden',
        body: {
          status: 'error',
          message: `Role "${authUser.role}" hanya memiliki akses baca (read-only).`,
        },
      };
    }

    try {
      const payload = JSON.parse(bodyText || '{}') as Partial<ItemFormInput>;
      const formInput: ItemFormInput = {
        sku: String(payload.sku ?? ''),
        name: String(payload.name ?? ''),
        categoryId: String(payload.categoryId ?? 'cat-1'),
        supplierId: String(payload.supplierId ?? 'sup-1'),
        unit: String(payload.unit ?? 'Unit'),
        buyPrice: Number(payload.buyPrice ?? 0),
        sellPrice: Number(payload.sellPrice ?? 0),
        stock: Number(payload.stock ?? 0),
        minStock: Number(payload.minStock ?? 5),
        location: String(payload.location ?? 'Rak A-01'),
      };
      const check = validateItemInput(formInput, items, null);
      if (!check.valid) {
        return {
          status: 422,
          statusText: '422 Unprocessable Entity',
          body: {
            status: 'error',
            message: 'Validasi CodeIgniter gagal.',
            errors: check.errors,
          },
        };
      }
      const newItem: Item = {
        id: `item-${Date.now()}`,
        sku: formInput.sku.trim().toUpperCase(),
        name: formInput.name.trim(),
        categoryId: formInput.categoryId,
        supplierId: formInput.supplierId,
        unit: formInput.unit.trim(),
        buyPrice: formInput.buyPrice,
        sellPrice: formInput.sellPrice,
        stock: formInput.stock,
        minStock: formInput.minStock,
        location: formInput.location.trim(),
        updatedAt: new Date().toISOString().slice(0, 10),
      };
      return {
        status: 201,
        statusText: '201 Created',
        updatedItems: [newItem, ...items],
        body: {
          status: 'success',
          message: 'Barang berhasil ditambahkan via REST API.',
          data: newItem,
        },
      };
    } catch {
      return {
        status: 400,
        statusText: '400 Bad Request',
        body: { status: 'error', message: 'Format JSON tidak valid.' },
      };
    }
  }

  const itemIdMatch = cleanPath.match(/^\/api\/v1\/barang\/([a-zA-Z0-9-]+)$/);
  if (itemIdMatch) {
    const targetId = itemIdMatch[1];
    const found = items.find((i) => i.id === targetId || i.sku.toUpperCase() === targetId.toUpperCase());

    if (method === 'GET') {
      if (!found) {
        return {
          status: 404,
          statusText: '404 Not Found',
          body: { status: 'error', message: `Barang "${targetId}" tidak ditemukan.` },
        };
      }
      return {
        status: 200,
        statusText: '200 OK',
        body: { status: 'success', data: found },
      };
    }

    if (method === 'DELETE') {
      if (!hasPermission(authUser.role, 'delete_item')) {
        return {
          status: 403,
          statusText: '403 Forbidden',
          body: {
            status: 'error',
            message: 'Hanya role Administrator yang berhak menghapus barang.',
          },
        };
      }
      if (!found) {
        return {
          status: 404,
          statusText: '404 Not Found',
          body: { status: 'error', message: `Barang "${targetId}" tidak ditemukan.` },
        };
      }
      return {
        status: 200,
        statusText: '200 OK',
        updatedItems: items.filter((i) => i.id !== found.id),
        body: {
          status: 'success',
          message: `Barang ${found.sku} (${found.name}) berhasil dihapus.`,
        },
      };
    }
  }

  return {
    status: 404,
    statusText: '404 Not Found',
    body: {
      status: 'error',
      message: `Route ${method} ${cleanPath} tidak terdaftar di app/Config/Routes.php.`,
    },
  };
}
