async function call(method, ...args) {
  const api = window.electronAPI;
  if (!api || !api[method]) throw new Error('API aplikasi belum siap.');
  const result = await api[method](...args);
  if (!result.ok) throw new Error(result.error || 'Terjadi kesalahan.');
  return result.data;
}

export const api = {
  getProducts: () => call('getProducts'),
  searchProducts: (keyword) => call('searchProducts', keyword),
  getProductByBarcode: (barcode) => call('getProductByBarcode', barcode),
  createProduct: (product) => call('createProduct', product),
  updateProduct: (id, product) => call('updateProduct', id, product),
  deactivateProduct: (id) => call('deactivateProduct', id),
  importProducts: (products, mode) => call('importProducts', products, mode),
  createTransaction: (data) => call('createTransaction', data),
  getTransactions: (filter) => call('getTransactions', filter),
  getTransactionDetail: (id) => call('getTransactionDetail', id),
  getDailyReport: (date) => call('getDailyReport', date),
  getMonthlyReport: (year, month) => call('getMonthlyReport', year, month),
  getTopProducts: (startDate, endDate, sortBy) => call('getTopProducts', startDate, endDate, sortBy),
  getSettings: () => call('getSettings'),
  updateSettings: (settings) => call('updateSettings', settings),
  backupDatabase: () => call('backupDatabase'),
  restoreDatabase: () => call('restoreDatabase'),
  exportProductsToCSV: () => call('exportProductsToCSV'),
  exportTransactionsToCSV: (filter) => call('exportTransactionsToCSV', filter)
};
