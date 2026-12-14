import * as XLSX from 'xlsx';
import JSZip from 'jszip';
import type {
  Category,
  Ci4File,
  Item,
  StockTransaction,
  Supplier,
} from '../types/inventory';
import { getStockStatus } from './inventoryRules';

export function exportInventoryToExcel(params: {
  items: Item[];
  transactions: StockTransaction[];
  categories: Category[];
  suppliers: Supplier[];
  filename?: string;
}): void {
  const {
    items,
    transactions,
    categories,
    suppliers,
    filename = `Laporan_Inventori_StokKu_${new Date().toISOString().slice(0, 10)}.xlsx`,
  } = params;

  const categoryMap = new Map(categories.map((c) => [c.id, c.name]));
  const supplierMap = new Map(suppliers.map((s) => [s.id, s.name]));

  const stockRows = items.map((item, idx) => ({
    No: idx + 1,
    SKU: item.sku,
    'Nama Barang': item.name,
    Kategori: categoryMap.get(item.categoryId) ?? '-',
    Supplier: supplierMap.get(item.supplierId) ?? '-',
    Lokasi: item.location,
    Satuan: item.unit,
    'Stok Saat Ini': item.stock,
    'Stok Minimum': item.minStock,
    Status:
      getStockStatus(item.stock, item.minStock) === 'habis'
        ? 'Habis'
        : getStockStatus(item.stock, item.minStock) === 'menipis'
        ? 'Menipis'
        : 'Aman',
    'Harga Beli (IDR)': item.buyPrice,
    'Harga Jual (IDR)': item.sellPrice,
    'Nilai Aset (IDR)': item.stock * item.buyPrice,
  }));

  const txRows = transactions.map((tx, idx) => ({
    No: idx + 1,
    Tanggal: tx.createdAt.slice(0, 19).replace('T', ' '),
    'No Referensi': tx.referenceNo,
    SKU: tx.itemSku,
    'Nama Barang': tx.itemName,
    Tipe: tx.type === 'masuk' ? 'Stok Masuk' : 'Stok Keluar',
    Jumlah: tx.quantity,
    'Stok Sebelum': tx.previousStock,
    'Stok Sesudah': tx.resultingStock,
    Petugas: tx.actorName,
    Catatan: tx.notes,
  }));

  const workbook = XLSX.utils.book_new();
  const wsStock = XLSX.utils.json_to_sheet(stockRows);
  const wsTx = XLSX.utils.json_to_sheet(txRows);

  wsStock['!cols'] = [
    { wch: 5 },
    { wch: 15 },
    { wch: 32 },
    { wch: 22 },
    { wch: 28 },
    { wch: 12 },
    { wch: 10 },
    { wch: 14 },
    { wch: 14 },
    { wch: 12 },
    { wch: 16 },
    { wch: 16 },
    { wch: 18 },
  ];

  wsTx['!cols'] = [
    { wch: 5 },
    { wch: 20 },
    { wch: 16 },
    { wch: 15 },
    { wch: 30 },
    { wch: 14 },
    { wch: 10 },
    { wch: 14 },
    { wch: 14 },
    { wch: 18 },
    { wch: 30 },
  ];

  XLSX.utils.book_append_sheet(workbook, wsStock, 'Stok Barang');
  XLSX.utils.book_append_sheet(workbook, wsTx, 'Mutasi Stok');

  XLSX.writeFile(workbook, filename);
}

export async function downloadCi4ProjectZip(files: Ci4File[]): Promise<void> {
  const zip = new JSZip();
  const root = zip.folder('stokku-ci4-inventory');
  if (!root) return;

  for (const file of files) {
    root.file(file.path, file.content);
  }

  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'stokku-codeigniter4-mysql.zip';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
