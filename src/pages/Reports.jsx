import { useEffect, useState } from 'react';
import { api } from '../services/api';
import { currentMonth, formatDate, formatRupiah, todayInput } from '../services/format';

function Stat({ label, value }) {
  return <div className="panel"><div className="text-sm font-semibold text-slate-500">{label}</div><div className="mt-2 text-2xl font-bold">{value}</div></div>;
}

export default function Reports() {
  const now = currentMonth();
  const [tab, setTab] = useState('daily');
  const [date, setDate] = useState(todayInput());
  const [year, setYear] = useState(now.year);
  const [month, setMonth] = useState(now.month);
  const [range, setRange] = useState({ startDate: todayInput(), endDate: todayInput(), sortBy: 'quantity' });
  const [daily, setDaily] = useState(null);
  const [monthly, setMonthly] = useState(null);
  const [top, setTop] = useState([]);
  const [error, setError] = useState('');

  const loadDaily = async () => {
    setError('');
    try { setDaily(await api.getDailyReport(date)); } catch (err) { setError(err.message); }
  };
  const loadMonthly = async () => {
    setError('');
    try { setMonthly(await api.getMonthlyReport(year, month)); } catch (err) { setError(err.message); }
  };
  const loadTop = async () => {
    setError('');
    try { setTop(await api.getTopProducts(range.startDate, range.endDate, range.sortBy)); } catch (err) { setError(err.message); }
  };

  useEffect(() => { loadDaily(); loadMonthly(); loadTop(); }, []);

  const tabs = [
    ['daily', 'Laporan Harian'],
    ['monthly', 'Laporan Bulanan'],
    ['top', 'Produk Terlaris']
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-3xl font-bold">Laporan</h1>
        <p className="mt-1 text-slate-600">Pantau penjualan harian, bulanan, dan produk terlaris.</p>
      </div>
      {error ? <div className="rounded-md bg-red-50 px-4 py-3 font-semibold text-red-700">{error}</div> : null}
      <div className="flex gap-2">
        {tabs.map(([key, label]) => <button key={key} className={tab === key ? 'btn-primary' : 'btn-secondary'} onClick={() => setTab(key)}>{label}</button>)}
      </div>

      {tab === 'daily' ? (
        <div className="space-y-4">
          <div className="panel flex max-w-xl gap-3">
            <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            <button className="btn-primary" onClick={loadDaily}>Tampilkan</button>
          </div>
          <div className="grid grid-cols-5 gap-4">
            <Stat label="Total penjualan" value={formatRupiah(daily?.summary?.total_sales)} />
            <Stat label="Jumlah transaksi" value={daily?.summary?.transaction_count || 0} />
            <Stat label="Item terjual" value={daily?.summary?.total_items || 0} />
            <Stat label="Rata-rata transaksi" value={formatRupiah(daily?.summary?.average_transaction)} />
            <Stat label="Laba kotor" value={formatRupiah(daily?.summary?.gross_profit)} />
          </div>
          <div className="panel overflow-auto">
            <table className="table">
              <thead><tr><th>Nomor transaksi</th><th>Jam</th><th>Kasir</th><th>Total</th></tr></thead>
              <tbody>
                {(daily?.transactions || []).map((row) => (
                  <tr key={row.id}><td className="font-mono">{row.transaction_number}</td><td>{new Date(row.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}</td><td>{row.cashier_name}</td><td>{formatRupiah(row.total_amount)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {tab === 'monthly' ? (
        <div className="space-y-4">
          <div className="panel flex max-w-xl gap-3">
            <input className="input" type="number" value={month} min="1" max="12" onChange={(e) => setMonth(e.target.value)} />
            <input className="input" type="number" value={year} onChange={(e) => setYear(e.target.value)} />
            <button className="btn-primary" onClick={loadMonthly}>Tampilkan</button>
          </div>
          <div className="grid grid-cols-4 gap-4">
            <Stat label="Total penjualan" value={formatRupiah(monthly?.summary?.total_sales)} />
            <Stat label="Jumlah transaksi" value={monthly?.summary?.transaction_count || 0} />
            <Stat label="Item terjual" value={monthly?.summary?.total_items || 0} />
            <Stat label="Laba kotor" value={formatRupiah(monthly?.summary?.gross_profit)} />
          </div>
          <div className="panel overflow-auto">
            <table className="table">
              <thead><tr><th>Tanggal</th><th>Jumlah transaksi</th><th>Total penjualan</th><th>Laba kotor</th></tr></thead>
              <tbody>
                {(monthly?.days || []).map((row) => (
                  <tr key={row.date}><td>{formatDate(row.date)}</td><td>{row.transaction_count}</td><td>{formatRupiah(row.total_sales)}</td><td>{formatRupiah(row.gross_profit)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {tab === 'top' ? (
        <div className="space-y-4">
          <div className="panel grid grid-cols-[180px_180px_220px_auto] gap-3">
            <input className="input" type="date" value={range.startDate} onChange={(e) => setRange({ ...range, startDate: e.target.value })} />
            <input className="input" type="date" value={range.endDate} onChange={(e) => setRange({ ...range, endDate: e.target.value })} />
            <select className="input" value={range.sortBy} onChange={(e) => setRange({ ...range, sortBy: e.target.value })}>
              <option value="quantity">Quantity terjual</option>
              <option value="revenue">Omzet terbesar</option>
              <option value="profit">Laba kotor terbesar</option>
            </select>
            <button className="btn-primary" onClick={loadTop}>Tampilkan</button>
          </div>
          <div className="panel overflow-auto">
            <table className="table">
              <thead><tr><th>Ranking</th><th>Nama produk</th><th>Barcode</th><th>Qty terjual</th><th>Total omzet</th><th>Laba kotor</th></tr></thead>
              <tbody>
                {top.map((row, index) => (
                  <tr key={`${row.barcode}-${index}`}><td>#{index + 1}</td><td className="font-semibold">{row.product_name}</td><td className="font-mono">{row.barcode}</td><td>{row.total_quantity}</td><td>{formatRupiah(row.total_revenue)}</td><td>{formatRupiah(row.gross_profit)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
    </div>
  );
}
