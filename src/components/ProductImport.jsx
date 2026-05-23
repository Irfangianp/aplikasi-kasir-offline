import { useState } from 'react';
import Papa from 'papaparse';

function normalize(row) {
  return {
    barcode: row.barcode || '',
    name: row.nama_produk || row.name || '',
    selling_price: Number(row.harga_jual || row.selling_price || 0),
    cost_price: Number(row.harga_modal || row.cost_price || 0),
    stock: Number.parseInt(row.stok || row.stock || 0, 10),
    category: row.kategori || row.category || '',
    unit: row.satuan || row.unit || 'pcs'
  };
}

export default function ProductImport({ open, onImport, onClose }) {
  const [rows, setRows] = useState([]);
  const [mode, setMode] = useState('skip');
  const [error, setError] = useState('');

  if (!open) return null;

  const readFile = (file) => {
    setError('');
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (result) => {
        const parsed = result.data.map(normalize);
        setRows(parsed.map((row) => ({
          ...row,
          valid: Boolean(row.barcode && row.name && row.selling_price >= 0 && row.cost_price >= 0)
        })));
      },
      error: () => setError('File CSV tidak valid.')
    });
  };

  const validRows = rows.filter((row) => row.valid);
  const invalidRows = rows.filter((row) => !row.valid);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 p-6">
      <div className="flex max-h-[88vh] w-full max-w-5xl flex-col rounded-lg bg-white p-5 shadow-xl">
        <h2 className="text-xl font-bold">Import Produk CSV</h2>
        {error ? <div className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">{error}</div> : null}
        <div className="mt-4 flex items-center gap-3">
          <input className="input max-w-md" type="file" accept=".csv,text/csv" onChange={(e) => e.target.files?.[0] && readFile(e.target.files[0])} />
          <select className="input max-w-xs" value={mode} onChange={(e) => setMode(e.target.value)}>
            <option value="skip">Duplikat: lewati</option>
            <option value="update">Duplikat: update</option>
          </select>
        </div>
        <div className="mt-3 text-sm text-slate-600">
          Format: barcode,nama_produk,harga_jual,harga_modal,stok,kategori,satuan
        </div>
        <div className="mt-4 overflow-auto rounded-md border border-slate-200">
          <table className="table">
            <thead>
              <tr>
                <th>Status</th>
                <th>Barcode</th>
                <th>Nama</th>
                <th>Harga Jual</th>
                <th>Stok</th>
                <th>Kategori</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <tr key={`${row.barcode}-${index}`}>
                  <td className={row.valid ? 'font-semibold text-primary-700' : 'font-semibold text-red-700'}>{row.valid ? 'Valid' : 'Invalid'}</td>
                  <td>{row.barcode}</td>
                  <td>{row.name}</td>
                  <td>{row.selling_price}</td>
                  <td>{row.stock}</td>
                  <td>{row.category}</td>
                </tr>
              ))}
              {!rows.length ? <tr><td colSpan="6" className="text-center text-slate-500">Pilih file CSV untuk preview.</td></tr> : null}
            </tbody>
          </table>
        </div>
        <div className="mt-4 flex items-center justify-between">
          <div className="text-sm text-slate-600">Valid: {validRows.length} | Invalid: {invalidRows.length}</div>
          <div className="flex gap-2">
            <button className="btn-secondary" onClick={onClose}>Tutup</button>
            <button className="btn-primary" disabled={!validRows.length} onClick={() => onImport(validRows, mode)}>Import</button>
          </div>
        </div>
      </div>
    </div>
  );
}
