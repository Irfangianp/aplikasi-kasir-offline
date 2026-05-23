export function buildReceiptData(transaction, settings) {
  return {
    transaction,
    settings: {
      store_name: 'Toko Kelontong',
      store_address: '',
      receipt_size: '58mm',
      receipt_footer: 'Terima kasih telah berbelanja',
      ...settings
    }
  };
}
