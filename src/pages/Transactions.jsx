import { useEffect, useState } from 'react';
import { Eye, Printer, Search } from 'lucide-react';
import { api } from '../services/api';
import { formatDateTime, formatRupiah, todayInput } from '../services/format';
import ReceiptPrint from '../components/ReceiptPrint';
import { buildReceiptData } from '../services/receipt';

export default function Transactions() {
  const [filter, setFilter] = useState({ startDate: todayInput(), endDate: todayInput(), keyword: '' });
  const [rows, setRows] = useState([]);
  const [detail, setDetail] = useState(null);
  const [settings, setSettings] = useState({});
  const [error, setError] = useState('');

  const load = async () => {
    setError('');
    try {
      setRows(await api.getTransactions(filter));
      setSettings(await api.getSettings());
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => { load(); }, []);

  const openDetail = async (id, print = false) => {
    try {
      const transaction = await api.getTransactionDetail(id);
      setDetail(transaction);
      if (print) setTimeout(() => window.print(), 150);
    } catch (err) {
      setError(err.message || 'Gagal membuka detail transaksi.');
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-3xl font-bold">Riwayat Transaksi</h1>
        <p className="mt-1 text-slate-600">Cari transaksi, lihat detail, dan cetak ulang struk.</p>
      </div>
      {error ? <div className="rounded-md bg-red-50 px-4 py-3 font-semibold text-red-700">{error}</div> : null}
      <div className="panel no-print">
        <div className="grid grid-cols-[180px_180px_1fr_auto] gap-3">
          <input className="input" type="date" value={filter.startDate} onChange={(e) => setFilter({ ...filter, startDate: e.target.value })} />
          <input className="input" type="date" value={filter.endDate} onChange={(e) => setFilter({ ...filter, endDate: e.target.value })} />
          <input className="input" placeholder="Cari nomor transaksi" value={filter.keyword} onChange={(e) => setFilter({ ...filter, keyword: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && load()} />
          <button className="btn-primary" onClick={load}><Search size={18} />Cari</button>
        </div>
      </div>
      <div className="panel overflow-auto no-print">
        <table className="table">
          <thead>
            <tr>
              <th>Nomor transaksi</th>
              <th>Tanggal dan jam</th>
              <th>Kasir</th>
              <th>Total</th>
              <th>Metode</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td className="font-mono font-semibold">{row.transaction_number}</td>
                <td>{formatDateTime(row.created_at)}</td>
                <td>{row.cashier_name}</td>
                <td className="font-bold">{formatRupiah(row.total_amount)}</td>
                <td>{row.payment_method === 'cash' ? 'Tunai' : row.payment_method}</td>
                <td>
                  <div className="flex gap-2">
                    <button className="btn-secondary px-3" onClick={() => openDetail(row.id)}><Eye size={16} />Detail</button>
                    <button className="btn-secondary px-3" onClick={() => openDetail(row.id, true)}><Printer size={16} />Cetak</button>
                  </div>
                </td>
              </tr>
            ))}
            {!rows.length ? <tr><td colSpan="6" className="py-8 text-center text-slate-500">Tidak ada transaksi.</td></tr> : null}
          </tbody>
        </table>
      </div>
      {detail ? (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 p-6 no-print">
          <div className="max-h-[88vh] w-full max-w-3xl overflow-auto rounded-lg bg-white p-5 shadow-xl">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-xl font-bold">{detail.transaction_number}</h2>
                <p className="text-slate-600">{formatDateTime(detail.created_at)} | {detail.cashier_name}</p>
              </div>
              <button className="btn-secondary" onClick={() => setDetail(null)}>Tutup</button>
            </div>
            <table className="table mt-4">
              <thead><tr><th>Produk</th><th>Qty</th><th>Harga</th><th>Subtotal</th></tr></thead>
              <tbody>
                {detail.items.map((item) => (
                  <tr key={item.id}><td>{item.product_name}</td><td>{item.quantity}</td><td>{formatRupiah(item.price)}</td><td>{formatRupiah(item.subtotal)}</td></tr>
                ))}
              </tbody>
            </table>
            <div className="mt-4 grid grid-cols-3 gap-3">
              <div className="rounded-md bg-slate-50 p-3"><div className="text-sm text-slate-500">Total</div><div className="text-xl font-bold">{formatRupiah(detail.total_amount)}</div></div>
              <div className="rounded-md bg-slate-50 p-3"><div className="text-sm text-slate-500">Uang bayar</div><div className="text-xl font-bold">{formatRupiah(detail.paid_amount)}</div></div>
              <div className="rounded-md bg-slate-50 p-3"><div className="text-sm text-slate-500">Kembalian</div><div className="text-xl font-bold">{formatRupiah(detail.change_amount)}</div></div>
            </div>
            <div className="mt-4 flex justify-end"><button className="btn-primary" onClick={() => window.print()}><Printer size={18} />Cetak Struk</button></div>
          </div>
        </div>
      ) : null}
      <ReceiptPrint receipt={detail ? buildReceiptData(detail, settings) : null} />
    </div>
  );
}
