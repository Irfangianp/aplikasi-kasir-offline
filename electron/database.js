const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

let db;
let dbPath;

function nowIso() {
  return new Date().toISOString();
}

function initDatabase(app) {
  const userData = app.getPath('userData');
  if (!fs.existsSync(userData)) fs.mkdirSync(userData, { recursive: true });
  dbPath = path.join(userData, 'kasir-toko-offline.db');
  db = new Database(dbPath);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  createTables();
  seedSettings();
  return db;
}

function getDatabasePath() {
  return dbPath;
}

function closeDatabase() {
  if (db) db.close();
  db = null;
}

function reopenDatabase(app) {
  closeDatabase();
  return initDatabase(app);
}

function createTables() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      barcode TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      selling_price REAL NOT NULL DEFAULT 0,
      cost_price REAL DEFAULT 0,
      stock INTEGER DEFAULT 0,
      category TEXT,
      unit TEXT DEFAULT 'pcs',
      is_active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      transaction_number TEXT UNIQUE NOT NULL,
      total_amount REAL NOT NULL DEFAULT 0,
      paid_amount REAL NOT NULL DEFAULT 0,
      change_amount REAL NOT NULL DEFAULT 0,
      payment_method TEXT DEFAULT 'cash',
      cashier_name TEXT DEFAULT 'Kasir',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS transaction_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      transaction_id INTEGER NOT NULL,
      product_id INTEGER,
      barcode TEXT,
      product_name TEXT,
      price REAL NOT NULL,
      cost_price REAL DEFAULT 0,
      quantity INTEGER NOT NULL,
      subtotal REAL NOT NULL,
      gross_profit REAL DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(transaction_id) REFERENCES transactions(id) ON DELETE CASCADE,
      FOREIGN KEY(product_id) REFERENCES products(id)
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_products_barcode ON products(barcode);
    CREATE INDEX IF NOT EXISTS idx_products_name ON products(name);
    CREATE INDEX IF NOT EXISTS idx_transactions_created ON transactions(created_at);
    CREATE INDEX IF NOT EXISTS idx_transaction_items_transaction ON transaction_items(transaction_id);
  `);
}

function seedSettings() {
  const defaults = {
    store_name: 'Toko Kelontong',
    store_address: '',
    cashier_name: 'Kasir',
    receipt_size: '58mm',
    receipt_footer: 'Terima kasih telah berbelanja',
    low_stock_threshold: '5'
  };
  const insert = db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)');
  Object.entries(defaults).forEach(([key, value]) => insert.run(key, value));
}

function mapProduct(row) {
  return row ? { ...row, is_active: Boolean(row.is_active) } : null;
}

function getProducts() {
  return db.prepare('SELECT * FROM products ORDER BY is_active DESC, name ASC').all().map(mapProduct);
}

function searchProducts(keyword = '') {
  const query = `%${keyword.trim()}%`;
  return db.prepare(`
    SELECT * FROM products
    WHERE barcode LIKE ? OR name LIKE ? OR IFNULL(category, '') LIKE ?
    ORDER BY is_active DESC, name ASC
  `).all(query, query, query).map(mapProduct);
}

function getProductByBarcode(barcode) {
  return mapProduct(db.prepare('SELECT * FROM products WHERE barcode = ? AND is_active = 1').get(String(barcode).trim()));
}

function validateProduct(product) {
  if (!product.barcode || !String(product.barcode).trim()) throw new Error('Barcode wajib diisi.');
  if (!product.name || !String(product.name).trim()) throw new Error('Nama produk wajib diisi.');
  if (Number(product.selling_price) < 0 || Number(product.cost_price || 0) < 0) throw new Error('Harga tidak boleh negatif.');
}

function normalizeProduct(product) {
  return {
    barcode: String(product.barcode || '').trim(),
    name: String(product.name || '').trim(),
    selling_price: Number(product.selling_price || 0),
    cost_price: Number(product.cost_price || 0),
    stock: Number.parseInt(product.stock || 0, 10),
    category: product.category ? String(product.category).trim() : '',
    unit: product.unit ? String(product.unit).trim() : 'pcs',
    is_active: product.is_active === false || product.is_active === 0 ? 0 : 1
  };
}

function createProduct(product) {
  const data = normalizeProduct(product);
  validateProduct(data);
  try {
    const info = db.prepare(`
      INSERT INTO products (barcode, name, selling_price, cost_price, stock, category, unit, is_active, created_at, updated_at)
      VALUES (@barcode, @name, @selling_price, @cost_price, @stock, @category, @unit, @is_active, @created_at, @updated_at)
    `).run({ ...data, created_at: nowIso(), updated_at: nowIso() });
    return mapProduct(db.prepare('SELECT * FROM products WHERE id = ?').get(info.lastInsertRowid));
  } catch (error) {
    if (String(error.message).includes('UNIQUE')) throw new Error('Barcode sudah terdaftar.');
    throw error;
  }
}

function updateProduct(id, product) {
  const data = normalizeProduct(product);
  validateProduct(data);
  try {
    db.prepare(`
      UPDATE products SET
        barcode = @barcode,
        name = @name,
        selling_price = @selling_price,
        cost_price = @cost_price,
        stock = @stock,
        category = @category,
        unit = @unit,
        is_active = @is_active,
        updated_at = @updated_at
      WHERE id = @id
    `).run({ ...data, id, updated_at: nowIso() });
    return mapProduct(db.prepare('SELECT * FROM products WHERE id = ?').get(id));
  } catch (error) {
    if (String(error.message).includes('UNIQUE')) throw new Error('Barcode sudah terdaftar.');
    throw error;
  }
}

function deactivateProduct(id) {
  db.prepare('UPDATE products SET is_active = 0, updated_at = ? WHERE id = ?').run(nowIso(), id);
  return { ok: true };
}

function importProducts(products, mode = 'skip') {
  const tx = db.transaction((rows) => {
    const result = { inserted: 0, updated: 0, skipped: 0, errors: [] };
    rows.forEach((row, index) => {
      try {
        const data = normalizeProduct(row);
        validateProduct(data);
        const existing = db.prepare('SELECT id FROM products WHERE barcode = ?').get(data.barcode);
        if (existing && mode === 'update') {
          updateProduct(existing.id, data);
          result.updated += 1;
        } else if (existing) {
          result.skipped += 1;
        } else {
          createProduct(data);
          result.inserted += 1;
        }
      } catch (error) {
        result.errors.push({ row: index + 1, message: error.message });
      }
    });
    return result;
  });
  return tx(products);
}

function createTransaction(transactionData) {
  const items = transactionData.items || [];
  if (!items.length) throw new Error('Keranjang masih kosong.');
  const total = Number(transactionData.total_amount || 0);
  const paid = Number(transactionData.paid_amount || 0);
  if (paid < total) throw new Error('Uang bayar kurang.');

  const tx = db.transaction(() => {
    const transactionNumber = transactionData.transaction_number || makeTransactionNumber();
    const info = db.prepare(`
      INSERT INTO transactions (transaction_number, total_amount, paid_amount, change_amount, payment_method, cashier_name, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      transactionNumber,
      total,
      paid,
      Number(transactionData.change_amount || paid - total),
      transactionData.payment_method || 'cash',
      transactionData.cashier_name || 'Kasir',
      nowIso()
    );

    const insertItem = db.prepare(`
      INSERT INTO transaction_items
        (transaction_id, product_id, barcode, product_name, price, cost_price, quantity, subtotal, gross_profit, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const reduceStock = db.prepare('UPDATE products SET stock = stock - ?, updated_at = ? WHERE id = ?');

    items.forEach((item) => {
      const quantity = Number.parseInt(item.quantity, 10);
      const price = Number(item.price);
      const cost = Number(item.cost_price || 0);
      const subtotal = price * quantity;
      const grossProfit = (price - cost) * quantity;
      insertItem.run(
        info.lastInsertRowid,
        item.product_id || item.id || null,
        item.barcode || '',
        item.product_name || item.name || '',
        price,
        cost,
        quantity,
        subtotal,
        grossProfit,
        nowIso()
      );
      if (item.product_id || item.id) reduceStock.run(quantity, nowIso(), item.product_id || item.id);
    });

    return getTransactionDetail(info.lastInsertRowid);
  });

  return tx();
}

function makeTransactionNumber() {
  const date = new Date();
  const pad = (value) => String(value).padStart(2, '0');
  return `TRX-${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
}

function getTransactions(filter = {}) {
  const params = [];
  const where = [];
  if (filter.startDate) {
    where.push('date(created_at) >= date(?)');
    params.push(filter.startDate);
  }
  if (filter.endDate) {
    where.push('date(created_at) <= date(?)');
    params.push(filter.endDate);
  }
  if (filter.keyword) {
    where.push('transaction_number LIKE ?');
    params.push(`%${filter.keyword}%`);
  }
  const sql = `
    SELECT * FROM transactions
    ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
    ORDER BY datetime(created_at) DESC
    LIMIT 500
  `;
  return db.prepare(sql).all(...params);
}

function getTransactionDetail(id) {
  const transaction = db.prepare('SELECT * FROM transactions WHERE id = ?').get(id);
  if (!transaction) return null;
  const items = db.prepare('SELECT * FROM transaction_items WHERE transaction_id = ? ORDER BY id ASC').all(id);
  return { ...transaction, items };
}

function getDailyReport(date) {
  const summary = db.prepare(`
    SELECT
      (SELECT IFNULL(SUM(total_amount), 0) FROM transactions WHERE date(created_at) = date(?)) total_sales,
      (SELECT COUNT(id) FROM transactions WHERE date(created_at) = date(?)) transaction_count,
      (SELECT IFNULL(SUM(quantity), 0) FROM transaction_items WHERE date(created_at) = date(?)) total_items,
      (SELECT IFNULL(AVG(total_amount), 0) FROM transactions WHERE date(created_at) = date(?)) average_transaction,
      (SELECT IFNULL(SUM(gross_profit), 0) FROM transaction_items WHERE date(created_at) = date(?)) gross_profit
  `).get(date, date, date, date, date);
  const transactions = db.prepare(`
    SELECT id, transaction_number, cashier_name, total_amount, created_at
    FROM transactions
    WHERE date(created_at) = date(?)
    ORDER BY datetime(created_at) DESC
  `).all(date);
  const topProduct = db.prepare(`
    SELECT product_name, barcode, SUM(quantity) total_quantity
    FROM transaction_items
    WHERE date(created_at) = date(?)
    GROUP BY barcode, product_name
    ORDER BY total_quantity DESC
    LIMIT 1
  `).get(date);
  return { summary, transactions, topProduct: topProduct || null };
}

function getMonthlyReport(year, month) {
  const ym = `${year}-${String(month).padStart(2, '0')}`;
  const summary = db.prepare(`
    SELECT
      (SELECT IFNULL(SUM(total_amount), 0) FROM transactions WHERE strftime('%Y-%m', created_at) = ?) total_sales,
      (SELECT COUNT(id) FROM transactions WHERE strftime('%Y-%m', created_at) = ?) transaction_count,
      (SELECT IFNULL(SUM(quantity), 0) FROM transaction_items WHERE strftime('%Y-%m', created_at) = ?) total_items,
      (SELECT IFNULL(SUM(gross_profit), 0) FROM transaction_items WHERE strftime('%Y-%m', created_at) = ?) gross_profit
  `).get(ym, ym, ym, ym);
  const days = db.prepare(`
    SELECT d.date,
      d.transaction_count,
      d.total_sales,
      IFNULL(p.gross_profit, 0) gross_profit
    FROM (
      SELECT date(created_at) date, COUNT(id) transaction_count, SUM(total_amount) total_sales
      FROM transactions
      WHERE strftime('%Y-%m', created_at) = ?
      GROUP BY date(created_at)
    ) d
    LEFT JOIN (
      SELECT date(created_at) date, SUM(gross_profit) gross_profit
      FROM transaction_items
      WHERE strftime('%Y-%m', created_at) = ?
      GROUP BY date(created_at)
    ) p ON p.date = d.date
    ORDER BY d.date ASC
  `).all(ym, ym);
  return { summary, days };
}

function getTopProducts(startDate, endDate, sortBy = 'quantity') {
  const sortMap = {
    quantity: 'total_quantity',
    revenue: 'total_revenue',
    profit: 'gross_profit'
  };
  return db.prepare(`
    SELECT
      product_name,
      barcode,
      SUM(quantity) total_quantity,
      SUM(subtotal) total_revenue,
      SUM(gross_profit) gross_profit
    FROM transaction_items
    WHERE date(created_at) >= date(?) AND date(created_at) <= date(?)
    GROUP BY barcode, product_name
    ORDER BY ${sortMap[sortBy] || sortMap.quantity} DESC
    LIMIT 100
  `).all(startDate, endDate);
}

function getSettings() {
  const rows = db.prepare('SELECT key, value FROM settings').all();
  return rows.reduce((acc, row) => ({ ...acc, [row.key]: row.value }), {});
}

function updateSettings(settings) {
  const stmt = db.prepare(`
    INSERT INTO settings (key, value) VALUES (?, ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value
  `);
  const tx = db.transaction((values) => {
    Object.entries(values).forEach(([key, value]) => stmt.run(key, String(value ?? '')));
  });
  tx(settings);
  return getSettings();
}

function rowsToCsv(rows) {
  if (!rows.length) return '';
  const headers = Object.keys(rows[0]);
  const escape = (value) => {
    const text = String(value ?? '');
    return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  return [headers.join(','), ...rows.map((row) => headers.map((header) => escape(row[header])).join(','))].join('\n');
}

function exportProductsToCSV() {
  const rows = db.prepare(`
    SELECT barcode, name AS nama_produk, selling_price AS harga_jual, cost_price AS harga_modal, stock AS stok, category AS kategori, unit AS satuan
    FROM products
    ORDER BY name ASC
  `).all();
  return rowsToCsv(rows);
}

function exportTransactionsToCSV(filter = {}) {
  const rows = getTransactions(filter);
  return rowsToCsv(rows);
}

module.exports = {
  initDatabase,
  closeDatabase,
  reopenDatabase,
  getDatabasePath,
  getProducts,
  searchProducts,
  getProductByBarcode,
  createProduct,
  updateProduct,
  deactivateProduct,
  importProducts,
  createTransaction,
  getTransactions,
  getTransactionDetail,
  getDailyReport,
  getMonthlyReport,
  getTopProducts,
  getSettings,
  updateSettings,
  exportProductsToCSV,
  exportTransactionsToCSV
};
