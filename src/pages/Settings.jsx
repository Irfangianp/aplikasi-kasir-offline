import { useEffect, useState } from 'react';
import { DatabaseBackup, Download, Save, Upload } from 'lucide-react';
import { api } from '../services/api';
import ConfirmDialog from '../components/ConfirmDialog';

export default function Settings() {
  const [form, setForm] = useState({});
  const [confirmRestore, setConfirmRestore] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api.getSettings().then(setForm).catch((err) => setError(err.message));
  }, []);

  const set = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const save = async () => {
    setError('');
    try {
      setForm(await api.updateSettings(form));
      setMessage('Pengaturan berhasil disimpan.');
    } catch (err) {
      setError(err.message || 'Gagal menyimpan pengaturan.');
    }
  };

  const backup = async () => {
    setError('');
    try {
      const file = await api.backupDatabase();
      if (file) setMessage(`Backup database berhasil: ${file}`);
    } catch (err) {
      setError(err.message || 'Backup gagal.');
    }
  };

  const restore = async () => {
    setError('');
    setConfirmRestore(false);
    try {
      const ok = await api.restoreDatabase();
      if (ok) setMessage('Restore database berhasil. Tutup dan buka ulang aplikasi jika data belum berubah.');
    } catch (err) {
      setError(err.message || 'Restore gagal.');
    }
  };

  const exportProducts = async () => {
    const file = await api.exportProductsToCSV();
    if (file) setMessage(`Produk berhasil diexport: ${file}`);
  };

  const exportTransactions = async () => {
    const file = await api.exportTransactionsToCSV({});
    if (file) setMessage(`Transaksi berhasil diexport: ${file}`);
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-3xl font-bold">Pengaturan</h1>
        <p className="mt-1 text-slate-600">Atur toko, struk, backup, restore, dan export data.</p>
      </div>
      {message ? <div className="rounded-md bg-primary-50 px-4 py-3 font-semibold text-primary-700">{message}</div> : null}
      {error ? <div className="rounded-md bg-red-50 px-4 py-3 font-semibold text-red-700">{error}</div> : null}
      <div className="grid grid-cols-[1fr_360px] gap-5">
        <div className="panel space-y-4">
          <label className="space-y-1 block">
            <span className="label">Nama toko</span>
            <input className="input" value={form.store_name || ''} onChange={(e) => set('store_name', e.target.value)} />
          </label>
          <label className="space-y-1 block">
            <span className="label">Alamat toko</span>
            <textarea className="input min-h-24" value={form.store_address || ''} onChange={(e) => set('store_address', e.target.value)} />
          </label>
          <label className="space-y-1 block">
            <span className="label">Nama kasir default</span>
            <input className="input" value={form.cashier_name || ''} onChange={(e) => set('cashier_name', e.target.value)} />
          </label>
          <label className="space-y-1 block">
            <span className="label">Ukuran struk</span>
            <select className="input" value={form.receipt_size || '58mm'} onChange={(e) => set('receipt_size', e.target.value)}>
              <option value="58mm">58mm</option>
              <option value="80mm">80mm</option>
            </select>
          </label>
          <label className="space-y-1 block">
            <span className="label">Footer struk</span>
            <input className="input" value={form.receipt_footer || ''} onChange={(e) => set('receipt_footer', e.target.value)} />
          </label>
          <label className="space-y-1 block">
            <span className="label">Ambang stok rendah</span>
            <input className="input" type="number" min="0" value={form.low_stock_threshold || '5'} onChange={(e) => set('low_stock_threshold', e.target.value)} />
          </label>
          <button className="btn-primary" onClick={save}><Save size={18} />Simpan Pengaturan</button>
        </div>
        <div className="space-y-4">
          <div className="panel space-y-3">
            <h2 className="text-lg font-bold">Backup dan Restore</h2>
            <button className="btn-secondary w-full justify-start" onClick={backup}><DatabaseBackup size={18} />Backup Database</button>
            <button className="btn-danger w-full justify-start" onClick={() => setConfirmRestore(true)}><Upload size={18} />Restore Database</button>
          </div>
          <div className="panel space-y-3">
            <h2 className="text-lg font-bold">Export CSV</h2>
            <button className="btn-secondary w-full justify-start" onClick={exportProducts}><Download size={18} />Export Produk CSV</button>
            <button className="btn-secondary w-full justify-start" onClick={exportTransactions}><Download size={18} />Export Transaksi CSV</button>
          </div>
        </div>
      </div>
      <ConfirmDialog
        open={confirmRestore}
        title="Restore Database"
        message="Restore akan mengganti data saat ini. Pastikan Anda sudah backup data terbaru."
        confirmText="Restore"
        danger
        onConfirm={restore}
        onCancel={() => setConfirmRestore(false)}
      />
    </div>
  );
}
