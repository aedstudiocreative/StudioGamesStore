import {
  ArrowLeft,
  BadgeDollarSign,
  Database,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  MessageSquareText,
  Package,
  Settings,
} from 'lucide-react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { useCallback, useEffect, useState } from 'react';
import { auth } from '../../lib/firebase';
import {
  fetchAdminDashboardFromFirestore,
  seedStoreDefaultsToFirestore,
} from '../../lib/storeFirestore';
import type { AdminDashboardPayload } from '../../types/store';
import { formatIDR, formatShortDate } from '../../utils/format';
import { AdminAuthView } from './AdminAuthView';
import { AdminBulkPricingTab } from './AdminBulkPricingTab';
import { AdminCategoriesTab } from './AdminCategoriesTab';
import { AdminOrdersTab } from './AdminOrdersTab';
import { AdminProductsTab } from './AdminProductsTab';
import { AdminSettingsTab } from './AdminSettingsTab';

type AdminTab = 'overview' | 'products' | 'categories' | 'pricing' | 'orders' | 'settings';

interface AdminPanelProps {
  onBackToStore: () => void;
  themeBgUrl?: string;
  storeName?: string;
}

const DEFAULT_BG_URL = '/src/assets/images/higgs_banner_violet_theme_1797540706514.jpg';

function isPermissionDeniedError(err: unknown): boolean {
  const raw = err instanceof Error ? err.message : String(err ?? '');
  return (
    raw.includes('permission-denied') ||
    raw.includes('Missing or insufficient permissions') ||
    raw.includes('PERMISSION_DENIED')
  );
}

export function AdminPanel({ onBackToStore, themeBgUrl, storeName }: AdminPanelProps) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [unauthorized, setUnauthorized] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [dashboard, setDashboard] = useState<AdminDashboardPayload | null>(null);
  const [needsSeed, setNeedsSeed] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [seedError, setSeedError] = useState('');
  const [loadingData, setLoadingData] = useState(false);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setUnauthorized(false);
      setLoadError('');
      setSeedError('');
      if (!nextUser) {
        setDashboard(null);
        setNeedsSeed(false);
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  const fetchDashboard = useCallback(async () => {
    setLoadingData(true);
    setLoadError('');
    try {
      const result = await fetchAdminDashboardFromFirestore();
      setDashboard(result.payload);
      setNeedsSeed(result.needsSeed);
      setUnauthorized(false);
    } catch (err) {
      if (isPermissionDeniedError(err)) {
        setUnauthorized(true);
        setDashboard(null);
      } else {
        setLoadError('Gagal memuat data toko dari database. Silakan coba lagi.');
      }
    } finally {
      setLoadingData(false);
    }
  }, []);

  const resolvedStoreName = dashboard?.config.storeName ?? storeName ?? 'Studio Games Store';
  const resolvedBgUrl = dashboard?.config.heroImageUrl || themeBgUrl || DEFAULT_BG_URL;

  useEffect(() => {
    document.title = `Panel Admin — ${resolvedStoreName}`;
    return () => {
      document.title = `${resolvedStoreName} — Topup & Bongkar Terpercaya via WhatsApp`;
    };
  }, [resolvedStoreName]);

  useEffect(() => {
    if (user) {
      void fetchDashboard();
    }
  }, [user, fetchDashboard]);

  const handleSeedDefaults = async () => {
    setSeeding(true);
    setSeedError('');
    try {
      await seedStoreDefaultsToFirestore();
      await fetchDashboard();
    } catch (err) {
      if (isPermissionDeniedError(err) && user?.email?.toLowerCase() !== 'saskamods@gmail.com') {
        setUnauthorized(true);
        setDashboard(null);
      } else {
        setSeedError(
          'Gagal menyimpan data awal ke database. Pastikan aturan Firestore terbaru sudah aktif lalu coba lagi.'
        );
      }
    } finally {
      setSeeding(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#291463] text-purple-100 flex items-center justify-center p-6">
        <div className="text-center space-y-1.5">
          <p className="text-base font-bold text-white">{resolvedStoreName}</p>
          <p className="text-xs text-purple-200">Memuat status akses admin...</p>
        </div>
      </div>
    );
  }

  if (!user || unauthorized) {
    return (
      <AdminAuthView
        themeBgUrl={resolvedBgUrl}
        storeName={resolvedStoreName}
        unauthorizedEmail={unauthorized ? user?.email ?? 'Akun tidak dikenal' : null}
        onBackToStore={onBackToStore}
      />
    );
  }

  const navItems: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'overview', label: 'Ringkasan', icon: LayoutDashboard },
    { id: 'products', label: 'Produk', icon: Package },
    { id: 'categories', label: 'Kategori', icon: FolderKanban },
    { id: 'pricing', label: 'Harga & Rate', icon: BadgeDollarSign },
    { id: 'orders', label: 'Pesanan WA', icon: MessageSquareText },
    { id: 'settings', label: 'Pengaturan', icon: Settings },
  ];

  const topupProducts = dashboard?.products.filter((p) => p.serviceType === 'topup').length ?? 0;
  const bongkarProducts = dashboard?.products.filter((p) => p.serviceType === 'bongkar').length ?? 0;
  const activeCategories = dashboard?.categories.filter((c) => c.isActive).length ?? 0;
  const totalOrders = dashboard?.orders.length ?? 0;

  return (
    <div className="min-h-screen bg-[#291463] text-slate-100 flex flex-col lg:flex-row relative overflow-x-clip">
      {/* Ambient violet theme backdrop matching storefront */}
      <div className="fixed inset-0 z-0 pointer-events-none" aria-hidden="true">
        <img
          src={resolvedBgUrl}
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover opacity-20 blur-[2px] scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#3A1C86]/84 via-[#2B1369]/91 to-[#1D0B4B]/96" />
      </div>

      {/* Admin Sidebar */}
      <aside className="relative z-20 lg:w-64 bg-[#1B0B46]/92 backdrop-blur-md border-b lg:border-b-0 lg:border-r border-purple-400/25 text-purple-100 shrink-0 flex flex-col lg:sticky lg:top-0 lg:h-screen">
        <div className="px-5 py-4 border-b border-purple-400/20 bg-gradient-to-r from-[#3D1D8A] via-[#5329B0]/80 to-[#3B1B85] lg:bg-none">
          <p className="text-base font-extrabold text-white tracking-tight truncate">
            {resolvedStoreName}
          </p>
          <p className="text-xs text-purple-200/80 truncate">{user.email ?? 'Panel Administrasi'}</p>
        </div>

        <nav className="p-2.5 sm:p-3 flex lg:flex-col gap-1 overflow-x-auto flex-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center gap-2.5 px-3.5 py-2.5 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                  active
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
                    : 'text-purple-100/85 border-transparent hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-2.5 sm:p-3 border-t border-purple-400/20 flex lg:flex-col gap-2">
          <button
            type="button"
            onClick={onBackToStore}
            className="flex-1 lg:flex-none flex items-center justify-center lg:justify-start gap-2.5 px-3.5 py-2 text-xs font-semibold text-white bg-white/10 hover:bg-white/20 border border-purple-300/25 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Lihat Halaman Toko</span>
          </button>

          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="flex-1 lg:flex-none flex items-center justify-center lg:justify-start gap-2.5 px-3.5 py-2 text-xs font-semibold text-rose-200 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-400/25 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Keluar Admin</span>
          </button>
        </div>
      </aside>

      {/* Main Admin Workspace */}
      <div className="relative z-10 flex-1 flex flex-col min-w-0">
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto space-y-5">
          {needsSeed && (
            <div className="bg-amber-500/15 border border-amber-400/40 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow">
              <div className="flex items-start gap-3">
                <Database className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="text-sm font-extrabold text-white">
                    Database Toko Belum Diinisialisasi
                  </p>
                  <p className="text-xs text-amber-100/90 mt-0.5">
                    Klik tombol di samping sekali saja untuk menyalin katalog awal, kategori, dan
                    rekening pembayaran ke database permanen agar perubahan admin tersimpan selamanya.
                  </p>
                  {seedError && (
                    <p className="text-xs font-semibold text-rose-200 mt-1.5">{seedError}</p>
                  )}
                </div>
              </div>
              <button
                type="button"
                disabled={seeding}
                onClick={() => void handleSeedDefaults()}
                className="px-4 py-2 text-xs sm:text-sm font-extrabold text-slate-950 bg-gradient-to-b from-[#2AF090] to-[#07B25E] hover:from-[#48F5A0] hover:to-[#0AC96B] disabled:opacity-60 rounded-lg border-b-2 border-emerald-800 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {seeding ? 'Menginisialisasi...' : 'Inisialisasi Data Awal Toko'}
              </button>
            </div>
          )}

          {loadError && (
            <div
              role="alert"
              className="bg-rose-500/15 border border-rose-400/35 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <p className="text-xs sm:text-sm font-semibold text-rose-100">{loadError}</p>
              <button
                type="button"
                onClick={() => void fetchDashboard()}
                className="px-3.5 py-1.5 text-xs font-bold text-white bg-white/10 hover:bg-white/20 border border-rose-300/30 rounded-lg cursor-pointer shrink-0"
              >
                Coba Lagi
              </button>
            </div>
          )}

          {loadingData && !dashboard ? (
            <div className="bg-[#231059]/90 border border-purple-400/30 rounded-xl p-10 text-center text-sm text-purple-100">
              Memuat data panel admin...
            </div>
          ) : dashboard ? (
            <>
              {activeTab === 'overview' && (
                <div className="space-y-5">
                  <div className="bg-gradient-to-r from-[#452194] via-[#3A1E8A] to-[#2B8FE3] border border-purple-300/30 rounded-xl px-5 py-4 shadow-lg">
                    <h1 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
                      Ringkasan Toko
                    </h1>
                    <p className="text-xs sm:text-sm text-purple-100 mt-0.5">
                      Status katalog Topup, layanan Bongkar, dan riwayat pesanan WhatsApp terbaru.
                    </p>
                  </div>

                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                    <div className="bg-[#231059]/90 border border-purple-400/30 rounded-xl p-4 sm:p-5 shadow">
                      <p className="text-xs font-semibold text-purple-200/85">Produk Topup</p>
                      <p className="mt-2 text-2xl sm:text-3xl font-extrabold text-white font-mono tabular-nums">
                        {topupProducts}
                      </p>
                    </div>
                    <div className="bg-[#231059]/90 border border-purple-400/30 rounded-xl p-4 sm:p-5 shadow">
                      <p className="text-xs font-semibold text-purple-200/85">Layanan Bongkar</p>
                      <p className="mt-2 text-2xl sm:text-3xl font-extrabold text-white font-mono tabular-nums">
                        {bongkarProducts}
                      </p>
                    </div>
                    <div className="bg-[#231059]/90 border border-purple-400/30 rounded-xl p-4 sm:p-5 shadow">
                      <p className="text-xs font-semibold text-purple-200/85">Kategori Aktif</p>
                      <p className="mt-2 text-2xl sm:text-3xl font-extrabold text-white font-mono tabular-nums">
                        {activeCategories}
                      </p>
                    </div>
                    <div className="bg-[#231059]/90 border border-emerald-400/35 rounded-xl p-4 sm:p-5 shadow">
                      <p className="text-xs font-semibold text-emerald-200/90">Pesanan WhatsApp</p>
                      <p className="mt-2 text-2xl sm:text-3xl font-extrabold text-emerald-300 font-mono tabular-nums">
                        {totalOrders}
                      </p>
                    </div>
                  </div>

                  <div className="bg-[#231059]/90 border border-purple-400/30 rounded-xl p-5 sm:p-6 shadow">
                    <div className="flex items-center justify-between gap-4 pb-3.5 border-b border-purple-400/20">
                      <h2 className="text-base font-extrabold text-white">Pesanan Terbaru</h2>
                      <button
                        type="button"
                        onClick={() => setActiveTab('orders')}
                        className="text-xs font-bold text-emerald-300 hover:underline cursor-pointer whitespace-nowrap"
                      >
                        Lihat Semua Pesanan
                      </button>
                    </div>

                    {dashboard.orders.length === 0 ? (
                      <p className="py-8 text-sm text-purple-200/80 text-center">
                        Belum ada order yang masuk melalui formulir WhatsApp.
                      </p>
                    ) : (
                      <div className="divide-y divide-purple-400/15">
                        {dashboard.orders.slice(0, 5).map((order) => (
                          <div
                            key={order.id}
                            className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                          >
                            <div>
                              <p className="text-sm font-bold text-white">
                                <span className="font-mono text-emerald-300">{order.orderCode}</span>{' '}
                                · {order.productName} ({order.quantity}x)
                              </p>
                              <p className="text-xs text-purple-200/80">
                                {order.serviceType === 'topup' ? 'Topup' : 'Bongkar'} ·{' '}
                                {formatShortDate(order.createdAt)}
                              </p>
                            </div>
                            <p className="text-sm font-extrabold font-mono tabular-nums text-emerald-300">
                              {formatIDR(order.totalAmount)}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {activeTab === 'products' && (
                <AdminProductsTab
                  products={dashboard.products}
                  categories={dashboard.categories}
                  needsSeed={needsSeed}
                  onRefresh={fetchDashboard}
                />
              )}

              {activeTab === 'categories' && (
                <AdminCategoriesTab
                  categories={dashboard.categories}
                  products={dashboard.products}
                  needsSeed={needsSeed}
                  onRefresh={fetchDashboard}
                />
              )}

              {activeTab === 'pricing' && (
                <AdminBulkPricingTab
                  products={dashboard.products}
                  needsSeed={needsSeed}
                  onRefresh={fetchDashboard}
                />
              )}

              {activeTab === 'orders' && (
                <AdminOrdersTab orders={dashboard.orders} onRefresh={fetchDashboard} />
              )}

              {activeTab === 'settings' && (
                <AdminSettingsTab
                  config={dashboard.config}
                  paymentMethods={dashboard.paymentMethods}
                  adminEmail={user.email ?? undefined}
                  needsSeed={needsSeed}
                  onRefresh={fetchDashboard}
                />
              )}
            </>
          ) : null}
        </main>

        <footer className="px-4 py-3 text-center">
          <p className="text-[11px] font-semibold text-purple-200/70 tracking-wide">
            @ {new Date().getFullYear()} | Aed Studio Creative
          </p>
        </footer>
      </div>
    </div>
  );
}
