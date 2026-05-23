import { useEffect, useMemo, useRef, useState } from 'react';
import { Minus, Plus, Printer, Trash2 } from 'lucide-react';
import { api } from '../services/api';
import { formatRupiah } from '../services/format';
import ProductForm from '../components/ProductForm';
import ReceiptPrint from '../components/ReceiptPrint';
import { buildReceiptData } from '../services/receipt';

function makeTransactionNumber() {
  const date = new Date();
  const pad = (value) => String(value).padStart(2, '0');
  return `TRX-${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
}

export default function Cashier() {
  const barcodeRef = useRef(null);
  const [barcode, setBarcode] = useState('');
  const [cart, setCart] = useState([]);
  const [paid, setPaid] = useState('');
  const [settings, setSettings] = useState({});
  const [quickProduct, setQuickProduct] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState(null);

  useEffect(() => {
    api.getSettings().then(setSettings).catch(() => {});
    setTimeout(() => barcodeRef.current?.focus(), 100);
  }, []);

  const total = useMemo(() => cart.reduce((sum, item) => sum + item.price * item.quantity, 0), [cart]);
  const change = Number(paid || 0) - total;

  const focusBarcode = () => setTimeout(() => barcodeRef.current?.focus(), 80);

  const addToCart = (product) => {
    setCart((current) => {
      const existing = current.find((item) => item.barcode === product.barcode);
      if (existing) {
        return current.map((item) => item.barcode === product.barcode ? { ...item, quantity: item.quantity + 1 } : item);
      }
      return [
        ...current,
        {
          product_id: product.id,
          barcode: product.barcode,
          product_name: product.name,
          name: product.name,
          price: Number(product.selling_price),
          cost_price: Number(product.cost_price || 0),
          quantity: 1,
          unit: product.unit
        }
      ];
    });
  };

  const scan = async (event) => {
    event.preventDefault();
    const code = barcode.trim();
    if (!code) return focusBarcode();
    setError('');
    setMessage('');
    try {
      const product = await api.getProductByBarcode(code);
      if (!product) {
        setQuickProduct({ barcode: code, unit: 'pcs', selling_price: '', cost_price: '', stock: 0 });
      } else {
        addToCart(product);
        setBarcode('');
      }
    } catch (err) {
      setError(err.message || 'Produk tidak ditemukan.');
    } finally {
      focusBarcode();
    }
  };

  const setQty = (barcodeValue, quantity) => {
    setCart((current) => current
      .map((item) => item.barcode === barcodeValue ? { ...item, quantity } : item)
      .filter((item) => item.quantity > 0));
  };

  const saveQuickProduct = async (product) => {
    const saved = await api.createProduct(product);
    addToCart(saved);
    setQuickProduct(null);
    setBarcode('');
    setMessage('Produk baru berhasil ditambahkan dan masuk keranjang.');
    focusBarcode();
  };

  const finish = async () => {
    setError('');
    setMessage('');
    if (!cart.length) return setError('Keranjang masih kosong.');
    if (Number(paid || 0) < total) return setError('Uang bayar kurang.');
    try {
      const transaction = await api.createTransaction({
        transaction_number: makeTransactionNumber(),
        total_amount: total,
        paid_amount: Number(paid),
        change_amount: change,
        payment_method: 'cash',
        cashier_name: settings.cashier_name || 'Kasir',
        items: cart
      });
      setReceipt(buildReceiptData(transaction, settings));
      setMessage('Transaksi berhasil disimpan.');
    } catch (err) {
      setError(err.message || 'Gagal menyimpan transaksi.');
    }
  };

  const newTransaction = () => {
    setCart([]);
    setPaid('');
    setReceipt(null);
    setMessage('');
    setError('');
    setBarcode('');
    focusBarcode();
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Kasir</h1>
          <p className="mt-1 text-slate-600">Scan barcode, cek total, terima pembayaran, lalu cetak struk.</p>
        </div>
        {receipt ? <button className="btn-primary" onClick={() => window.print()}><Printer size={18} />Cetak Struk</button> : null}
      </div>
      {message ? <div className="rounded-md bg-primary-50 px-4 py-3 font-semibold text-primary-700">{message}</div> : null}
      {error ? <div className="rounded-md bg-red-50 px-4 py-3 font-semibold text-red-700">{error}</div> : null}

      <form onSubmit={scan} className="panel no-print">
        <label className="space-y-2">
          <span className="text-lg font-bold text-slate-700">Input Barcode</span>
          <input
            ref={barcodeRef}
            className="input h-16 text-3xl font-bold tracking-wide"
            placeholder="Scan barcode lalu Enter"
            value={barcode}
            onChange={(e) => setBarcode(e.target.value)}
          />
        </label>
      </form>

      <div className="grid grid-cols-[1fr_360px] gap-5 no-print">
        <div className="panel overflow-hidden">
          <table className="table">
            <thead>
              <tr>
                <th>Barcode</th>
                <th>Produk</th>
                <th>Harga</th>
                <th>Qty</th>
                <th>Subtotal</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {cart.map((item) => (
                <tr key={item.barcode}>
                  <td className="font-mono">{item.barcode}</td>
                  <td className="font-semibold">{item.product_name}</td>
                  <td>{formatRupiah(item.price)}</td>
                  <td>
                    <div className="flex items-center gap-2">
                      <button className="btn-secondary px-2 py-1" onClick={() => setQty(item.barcode, item.quantity - 1)}><Minus size={16} /></button>
                      <input className="input w-20 text-center" type="number" min="1" value={item.quantity} onChange={(e) => setQty(item.barcode, Number.parseInt(e.target.value || 0, 10))} />
                      <button className="btn-secondary px-2 py-1" onClick={() => setQty(item.barcode, item.quantity + 1)}><Plus size={16} /></button>
                    </div>
                  </td>
                  <td className="font-bold">{formatRupiah(item.price * item.quantity)}</td>
                  <td><button className="btn-secondary px-3 text-red-700" onClick={() => setQty(item.barcode, 0)}><Trash2 size={16} /></button></td>
                </tr>
              ))}
              {!cart.length ? <tr><td colSpan="6" className="py-8 text-center text-slate-500">Keranjang masih kosong.</td></tr> : null}
            </tbody>
          </table>
        </div>

        <div className="space-y-4">
          <div className="rounded-lg bg-primary-700 p-5 text-white">
            <div className="text-lg font-semibold opacity-90">Total Belanja</div>
            <div className="mt-2 text-4xl font-black">{formatRupiah(total)}</div>
          </div>
          <div className="panel space-y-4">
            <label className="space-y-1">
              <span className="label">Uang bayar</span>
              <input className="input h-14 text-2xl font-bold" type="number" min="0" value={paid} onChange={(e) => setPaid(e.target.value)} />
            </label>
            <div className="rounded-md bg-slate-50 p-4">
              <div className="text-sm font-semibold text-slate-500">Kembalian</div>
              <div className={`text-3xl font-black ${change < 0 ? 'text-red-700' : 'text-slate-900'}`}>{formatRupiah(Math.max(change, 0))}</div>
            </div>
            {!receipt ? (
              <button className="btn-primary h-14 w-full text-lg" onClick={finish}>Selesaikan Transaksi</button>
            ) : (
              <button className="btn-primary h-14 w-full text-lg" onClick={newTransaction}>Transaksi Baru</button>
            )}
            <button className="btn-secondary h-12 w-full" onClick={newTransaction}>Batalkan Transaksi</button>
          </div>
        </div>
      </div>

      <ProductForm
        open={Boolean(quickProduct)}
        title="Produk belum terdaftar"
        initialProduct={quickProduct}
        onSave={saveQuickProduct}
        onCancel={() => { setQuickProduct(null); setBarcode(''); focusBarcode(); }}
      />
      <ReceiptPrint receipt={receipt} />
    </div>
  );
}
