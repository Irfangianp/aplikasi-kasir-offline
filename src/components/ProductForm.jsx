import { useEffect, useState } from 'react';

const empty = {
  barcode: '',
  name: '',
  selling_price: '',
  cost_price: '',
  stock: '',
  category: '',
  unit: 'pcs',
  is_active: true
};

export default function ProductForm({ open, initialProduct, title = 'Tambah Produk', onSave, onCancel }) {
  const [form, setForm] = useState(empty);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setForm({ ...empty, ...initialProduct });
      setError('');
    }
  }, [open, initialProduct]);

  if (!open) return null;

  const set = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (!form.barcode.trim()) return setError('Barcode wajib diisi.');
    if (!form.name.trim()) return setError('Nama produk wajib diisi.');
    if (Number(form.selling_price) < 0 || Number(form.cost_price || 0) < 0) return setError('Harga tidak boleh negatif.');
    try {
      await onSave({
        ...form,
        selling_price: Number(form.selling_price || 0),
        cost_price: Number(form.cost_price || 0),
        stock: Number.parseInt(form.stock || 0, 10)
      });
    } catch (err) {
      setError(err.message || 'Gagal menyimpan produk.');
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 p-6">
      <form onSubmit={submit} className="w-full max-w-2xl rounded-lg bg-white p-5 shadow-xl">
        <h2 className="text-xl font-bold text-slate-900">{title}</h2>
        {error ? <div className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">{error}</div> : null}
        <div className="mt-4 grid grid-cols-2 gap-4">
          <label className="space-y-1">
            <span className="label">Barcode</span>
            <input className="input" value={form.barcode} onChange={(e) => set('barcode', e.target.value)} autoFocus />
          </label>
          <label className="space-y-1">
            <span className="label">Nama produk</span>
            <input className="input" value={form.name} onChange={(e) => set('name', e.target.value)} />
          </label>
          <label className="space-y-1">
            <span className="label">Harga jual</span>
            <input className="input" type="number" min="0" value={form.selling_price} onChange={(e) => set('selling_price', e.target.value)} />
          </label>
          <label className="space-y-1">
            <span className="label">Harga modal</span>
            <input className="input" type="number" min="0" value={form.cost_price} onChange={(e) => set('cost_price', e.target.value)} />
          </label>
          <label className="space-y-1">
            <span className="label">Stok</span>
            <input className="input" type="number" value={form.stock} onChange={(e) => set('stock', e.target.value)} />
          </label>
          <label className="space-y-1">
            <span className="label">Kategori</span>
            <input className="input" value={form.category || ''} onChange={(e) => set('category', e.target.value)} />
          </label>
          <label className="space-y-1">
            <span className="label">Satuan</span>
            <input className="input" value={form.unit || 'pcs'} onChange={(e) => set('unit', e.target.value)} />
          </label>
          <label className="flex items-center gap-2 pt-7">
            <input type="checkbox" checked={Boolean(form.is_active)} onChange={(e) => set('is_active', e.target.checked)} />
            <span className="label">Produk aktif</span>
          </label>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" className="btn-secondary" onClick={onCancel}>Batal</button>
          <button className="btn-primary" type="submit">Simpan</button>
        </div>
      </form>
    </div>
  );
}
