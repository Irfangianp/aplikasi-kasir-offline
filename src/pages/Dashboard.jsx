import { useEffect, useState } from 'react';
import { BarChart3, Boxes, ClipboardList, ReceiptText } from 'lucide-react';
import { api } from '../services/api';
import { formatRupiah, todayInput } from '../services/format';

export default function Dashboard({ setPage }) {
  const [report, setReport] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.getDailyReport(todayInput()).then(setReport).catch((err) => setError(err.message));
  }, []);

  const summary = report?.summary || {};
  const cards = [
    ['Penjualan hari ini', formatRupiah(summary.total_sales), 'bg-white'],
    ['Jumlah transaksi', summary.transaction_count || 0, 'bg-white'],
    ['Total item terjual', summary.total_items || 0, 'bg-white'],
    ['Produk terlaris', report?.topProduct?.product_name || '-', 'bg-white'],
    ['Estimasi laba kotor', formatRupiah(summary.gross_profit), 'bg-white']
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <p className="mt-1 text-slate-600">Ringkasan penjualan toko hari ini.</p>
      </div>
      {error ? <div className="rounded-md bg-red-50 px-4 py-3 font-semibold text-red-700">{error}</div> : null}
      <div className="grid grid-cols-5 gap-4">
        {cards.map(([label, value, color]) => (
          <div key={label} className={`panel ${color}`}>
            <div className="text-sm font-semibold text-slate-500">{label}</div>
            <div className="mt-2 break-words text-2xl font-bold text-slate-900">{value}</div>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-4 gap-4">
        <button className="btn-primary py-5 text-lg" onClick={() => setPage('cashier')}><ReceiptText />Buka Kasir</button>
        <button className="btn-secondary py-5 text-lg" onClick={() => setPage('products')}><Boxes />Tambah Produk</button>
        <button className="btn-secondary py-5 text-lg" onClick={() => setPage('reports')}><BarChart3 />Lihat Laporan</button>
        <button className="btn-secondary py-5 text-lg" onClick={() => setPage('transactions')}><ClipboardList />Riwayat Transaksi</button>
      </div>
    </div>
  );
}
