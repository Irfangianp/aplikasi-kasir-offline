const { contextBridge, ipcRenderer } = require('electron');

const invoke = (channel, ...args) => ipcRenderer.invoke(channel, ...args);

contextBridge.exposeInMainWorld('electronAPI', {
  getProducts: () => invoke('products:get'),
  searchProducts: (keyword) => invoke('products:search', keyword),
  getProductByBarcode: (barcode) => invoke('products:barcode', barcode),
  createProduct: (product) => invoke('products:create', product),
  updateProduct: (id, product) => invoke('products:update', id, product),
  deactivateProduct: (id) => invoke('products:deactivate', id),
  importProducts: (products, mode) => invoke('products:import', products, mode),
  createTransaction: (transactionData) => invoke('transactions:create', transactionData),
  getTransactions: (filter) => invoke('transactions:get', filter),
  getTransactionDetail: (id) => invoke('transactions:detail', id),
  getDailyReport: (date) => invoke('reports:daily', date),
  getMonthlyReport: (year, month) => invoke('reports:monthly', year, month),
  getTopProducts: (startDate, endDate, sortBy) => invoke('reports:topProducts', startDate, endDate, sortBy),
  getSettings: () => invoke('settings:get'),
  updateSettings: (settings) => invoke('settings:update', settings),
  backupDatabase: () => invoke('database:backup'),
  restoreDatabase: () => invoke('database:restore'),
  exportProductsToCSV: () => invoke('exports:products'),
  exportTransactionsToCSV: (filter) => invoke('exports:transactions', filter)
});
