# Kasir Toko Offline

Aplikasi kasir desktop Windows untuk toko kelontong keluarga. Aplikasi berjalan offline, menyimpan produk, transaksi, laporan, stok, setting, backup, dan restore di SQLite lokal pada folder `userData` Electron.

## Install Dependency

```bash
npm install
```

## Jalankan Development

```bash
npm run dev
```

Perintah ini menjalankan Vite dan membuka aplikasi desktop Electron.

## Build Renderer

```bash
npm run build
```

## Build Installer Windows

```bash
npm run dist
```

Installer `.exe` dibuat oleh `electron-builder` di folder `release`.

## Install di Laptop Lain

1. Jalankan `npm run dist` di laptop development.
2. Ambil file installer `.exe` dari folder `release`.
3. Pindahkan file installer ke laptop tujuan.
4. Jalankan installer dan ikuti wizard instalasi.

Database tidak berada di folder aplikasi, melainkan di folder data aplikasi Windows milik user. Dengan begitu data tetap aman saat aplikasi diupdate.

## Barcode Scanner USB

Barcode scanner USB bekerja seperti keyboard. Klik atau biarkan fokus di input barcode pada halaman Kasir, scan barcode, lalu scanner biasanya otomatis menekan Enter. Jika produk ditemukan, produk langsung masuk keranjang. Jika belum terdaftar, aplikasi membuka form tambah produk cepat.

## Printer Thermal

Cetak struk memakai `window.print()` dari Electron. Pilih printer thermal pada dialog print Windows. Ukuran struk bisa diatur di Pengaturan: `58mm` atau `80mm`. Agar hasil rapi, gunakan font monospace dan atur margin printer sekecil mungkin dari driver printer.

## Backup dan Restore

Pada halaman Pengaturan:

- `Backup Database` menyalin file SQLite aktif ke folder pilihan dengan nama `kasir-backup-YYYYMMDD-HHMMSS.db`.
- `Restore Database` memilih file `.db` backup dan mengganti database aktif.
- Sebelum restore, buat backup terbaru karena proses restore mengganti data saat ini.

## Import Produk CSV

Format kolom:

```csv
barcode,nama_produk,harga_jual,harga_modal,stok,kategori,satuan
8991234567890,Kopi Sachet,1500,1000,50,Minuman,pcs
```

Saat import, barcode duplikat bisa dilewati atau dipakai untuk update produk lama.

## Teknologi

- Electron
- Vite
- React
- SQLite lokal via `better-sqlite3`
- Tailwind CSS
- electron-builder NSIS installer Windows
