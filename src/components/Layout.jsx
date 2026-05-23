import { BarChart3, Boxes, ClipboardList, LayoutDashboard, ReceiptText, Settings } from 'lucide-react';

const nav = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'cashier', label: 'Kasir', icon: ReceiptText },
  { key: 'products', label: 'Produk', icon: Boxes },
  { key: 'transactions', label: 'Riwayat Transaksi', icon: ClipboardList },
  { key: 'reports', label: 'Laporan', icon: BarChart3 },
  { key: 'settings', label: 'Pengaturan', icon: Settings }
];

export default function Layout({ page, setPage, children }) {
  return (
    <div className="flex min-h-screen bg-[#f6f8f4] text-slate-900">
      <aside className="no-print flex w-64 shrink-0 flex-col border-r border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-5 py-5">
          <div className="text-xl font-bold text-primary-700">Kasir Toko</div>
          <div className="text-sm text-slate-500">Offline SQLite</div>
        </div>
        <nav className="flex-1 p-3">
          {nav.map((item) => {
            const Icon = item.icon;
            const active = page === item.key;
            return (
              <button
                key={item.key}
                className={`mb-1 flex w-full items-center gap-3 rounded-md px-3 py-3 text-left font-semibold ${active ? 'bg-primary-50 text-primary-700' : 'text-slate-700 hover:bg-slate-100'}`}
                onClick={() => setPage(item.key)}
              >
                <Icon size={20} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </aside>
      <main className="min-w-0 flex-1 p-6">{children}</main>
    </div>
  );
}
