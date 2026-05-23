const path = require('path');
const fs = require('fs');
const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const db = require('./database');
const backup = require('./backup');

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1100,
    minHeight: 700,
    title: 'Kasir Toko Offline',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  if (!app.isPackaged) {
    mainWindow.loadURL('http://127.0.0.1:5173');
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }
}

function safe(channel, handler) {
  ipcMain.handle(channel, async (_event, ...args) => {
    try {
      return { ok: true, data: await handler(...args) };
    } catch (error) {
      console.error(`[${channel}]`, error);
      return { ok: false, error: error.message || 'Terjadi kesalahan.' };
    }
  });
}

function registerIpc() {
  safe('products:get', db.getProducts);
  safe('products:search', db.searchProducts);
  safe('products:barcode', db.getProductByBarcode);
  safe('products:create', db.createProduct);
  safe('products:update', db.updateProduct);
  safe('products:deactivate', db.deactivateProduct);
  safe('products:import', db.importProducts);
  safe('transactions:create', db.createTransaction);
  safe('transactions:get', db.getTransactions);
  safe('transactions:detail', db.getTransactionDetail);
  safe('reports:daily', db.getDailyReport);
  safe('reports:monthly', db.getMonthlyReport);
  safe('reports:topProducts', db.getTopProducts);
  safe('settings:get', db.getSettings);
  safe('settings:update', db.updateSettings);
  safe('exports:products', async () => {
    const csv = db.exportProductsToCSV();
    const result = await dialog.showSaveDialog(mainWindow, {
      title: 'Export Produk CSV',
      defaultPath: `produk-${Date.now()}.csv`,
      filters: [{ name: 'CSV', extensions: ['csv'] }]
    });
    if (result.canceled || !result.filePath) return null;
    fs.writeFileSync(result.filePath, csv, 'utf8');
    return result.filePath;
  });
  safe('exports:transactions', async (filter) => {
    const csv = db.exportTransactionsToCSV(filter);
    const result = await dialog.showSaveDialog(mainWindow, {
      title: 'Export Transaksi CSV',
      defaultPath: `transaksi-${Date.now()}.csv`,
      filters: [{ name: 'CSV', extensions: ['csv'] }]
    });
    if (result.canceled || !result.filePath) return null;
    fs.writeFileSync(result.filePath, csv, 'utf8');
    return result.filePath;
  });
  safe('database:backup', async () => {
    const result = await dialog.showOpenDialog(mainWindow, {
      title: 'Pilih Folder Backup',
      properties: ['openDirectory', 'createDirectory']
    });
    if (result.canceled || !result.filePaths[0]) return null;
    return backup.backupDatabase(db.getDatabasePath(), result.filePaths[0]);
  });
  safe('database:restore', async () => {
    const result = await dialog.showOpenDialog(mainWindow, {
      title: 'Pilih File Backup Database',
      properties: ['openFile'],
      filters: [{ name: 'SQLite Database', extensions: ['db', 'sqlite', 'sqlite3'] }]
    });
    if (result.canceled || !result.filePaths[0]) return null;
    db.closeDatabase();
    backup.restoreDatabase(result.filePaths[0], db.getDatabasePath());
    db.reopenDatabase(app);
    return true;
  });
}

app.whenReady().then(() => {
  db.initDatabase(app);
  registerIpc();
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('before-quit', () => {
  db.closeDatabase();
});
