import { formatDateTime, formatRupiah } from '../services/format';

export default function ReceiptPrint({ receipt }) {
  if (!receipt?.transaction) return null;
  const { transaction, settings } = receipt;
  const width = settings.receipt_size === '80mm' ? '80mm' : '58mm';
  return (
    <div className="receipt-print hidden print:block" style={{ '--receipt-width': width }}>
      <div className="text-center">
        <div className="font-bold">{settings.store_name}</div>
        {settings.store_address ? <div>{settings.store_address}</div> : null}
      </div>
      <div className="my-2 border-t border-dashed border-black" />
      <div>No: {transaction.transaction_number}</div>
      <div>Tgl: {formatDateTime(transaction.created_at)}</div>
      <div>Kasir: {transaction.cashier_name}</div>
      <div className="my-2 border-t border-dashed border-black" />
      {transaction.items.map((item) => (
        <div key={item.id || `${item.barcode}-${item.product_name}`}>
          <div>{item.product_name}</div>
          <div className="flex justify-between">
            <span>{item.quantity} x {formatRupiah(item.price)}</span>
            <span>{formatRupiah(item.subtotal)}</span>
          </div>
        </div>
      ))}
      <div className="my-2 border-t border-dashed border-black" />
      <div className="flex justify-between font-bold"><span>Total</span><span>{formatRupiah(transaction.total_amount)}</span></div>
      <div className="flex justify-between"><span>Bayar</span><span>{formatRupiah(transaction.paid_amount)}</span></div>
      <div className="flex justify-between"><span>Kembali</span><span>{formatRupiah(transaction.change_amount)}</span></div>
      <div>Metode: {transaction.payment_method === 'cash' ? 'Tunai' : transaction.payment_method}</div>
      <div className="my-2 border-t border-dashed border-black" />
      <div className="text-center">{settings.receipt_footer}</div>
    </div>
  );
}
