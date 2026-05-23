import { useEffect, useState } from 'react';
import { Download, Pencil, Plus, Search, Upload, XCircle } from 'lucide-react';
import { api } from '../services/api';
import { formatRupiah } from '../services/format';
import ProductForm from '../components/ProductForm';
import ProductImport from '../components/ProductImport';
import ConfirmDialog from '../components/ConfirmDialog';

export default function Products() {
  const [products, setProducts] = useState([]);
  const [keyword, setKeyword] = useState('');
  const [formProduct, setFormProduct] = useState(null);
  const [importOpen, setImportOpen] = useState(false);
  const [confirm, setConfirm] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const load = async (value = keyword) => {
    setError('');
    try {
      setProducts(value ? await api.searchProducts(value) : await api.getProducts());
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => { load(''); }, []);

  const save = async (product) => {
    if (product.id) await api.updateProduct(product.id, product);
    else await api.createProduct(product);
    setFormProduct(null);
    setMessage('Produk berhasil disimpan.');
    await load();
  };

  const deactivate = async () => {
    await api.deactivateProduct(confirm.id);
    setConfirm(null);
    setMessage('Produk berhasil dinonaktifkan.');
    await load();
  };

  const doImport = async (rows, mode) => {
    const result = await api.importProducts(rows, mode);
    setImportOpen(false);
    setMessage(`Import selesai. Baru: ${result.inserted}, update: ${result.updated}, lewati: ${result.skipped}, error: ${result.errors.length}.`);
    await load();
  };

  const doExport = async () => {
    const file = await api.exportProductsToCSV();
    if (file) setMessage(`Produk berhasil diexport ke ${file}`);
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Produk</h1>
          <p className="mt-1 text-slate-600">Kelola barcode, harga, stok, kategori, dan status produk.</p>
        </div>
        <div className="flex gap-2">
          <button className="btn-secondary" onClick={() => setImportOpen(true)}><Upload size={18} />Import CSV</button>
          <button className="btn-secondary" onClick={doExport}><Download size={18} />Export CSV</button>
          <button className="btn-primary" onClick={() => setFormProduct({})}><Plus size={18} />Tambah Produk</button>
        </div>
      </div>
      {message ? <div className="rounded-md bg-primary-50 px-4 py-3 font-semibold text-primary-700">{message}</div> : null}
      {error ? <div className="rounded-md bg-red-50 px-4 py-3 font-semibold text-red-700">{error}</div> : null}
      <div className="panel">
        <div className="mb-4 flex gap-2">
          <div className="relative max-w-lg flex-1">
            <Search className="absolute left-3 top-2.5 text-slate-400" size={20} />
            <input className="input pl-10" placeholder="Cari barcode, nama, atau kategori" value={keyword} onChange={(e) => setKeyword(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && load()} />
          </div>
          <button className="btn-secondary" onClick={() => load()}>Cari</button>
        </div>
        <div className="overflow-auto rounded-md border border-slate-200">
          <table className="table">
            <thead>
              <tr>
                <th>Barcode</th>
                <th>Nama produk</th>
                <th>Harga jual</th>
                <th>Harga modal</th>
                <th>Stok</th>
                <th>Kategori</th>
                <th>Satuan</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => (
                <tr key={product.id}>
                  <td className="font-mono">{product.barcode}</td>
                  <td className="font-semibold">{product.name}</td>
                  <td>{formatRupiah(product.selling_price)}</td>
                  <td>{formatRupiah(product.cost_price)}</td>
                  <td>{product.stock}</td>
                  <td>{product.category || '-'}</td>
                  <td>{product.unit}</td>
                  <td>{product.is_active ? 'Aktif' : 'Nonaktif'}</td>
                  <td>
                    <div className="flex gap-2">
                      <button className="btn-secondary px-3" onClick={() => setFormProduct(product)}><Pencil size={16} />Edit</button>
                      {product.is_active ? <button className="btn-secondary px-3 text-red-700" onClick={() => setConfirm(product)}><XCircle size={16} />Nonaktif</button> : null}
                    </div>
                  </td>
                </tr>
              ))}
              {!products.length ? <tr><td colSpan="9" className="text-center text-slate-500">Belum ada produk.</td></tr> : null}
            </tbody>
          </table>
        </div>
      </div>
      <ProductForm open={Boolean(formProduct)} initialProduct={formProduct} title={formProduct?.id ? 'Edit Produk' : 'Tambah Produk'} onSave={save} onCancel={() => setFormProduct(null)} />
      <ProductImport open={importOpen} onImport={doImport} onClose={() => setImportOpen(false)} />
      <ConfirmDialog open={Boolean(confirm)} title="Nonaktifkan Produk" message={`Produk "${confirm?.name}" tidak akan muncul saat scan barcode.`} confirmText="Nonaktifkan" danger onConfirm={deactivate} onCancel={() => setConfirm(null)} />
    </div>
  );
}
