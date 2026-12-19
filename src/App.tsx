/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { AboutAppSection } from './components/AboutAppSection';
import { AdminPanel } from './components/admin/AdminPanel';
import { BottomNav, type StoreTab } from './components/BottomNav';
import { HiggsShopSection } from './components/HiggsShopSection';
import { Navbar } from './components/Navbar';
import { PrivacyPolicySection } from './components/PrivacyPolicySection';
import { TransactionHistorySection } from './components/TransactionHistorySection';
import { TrustSection } from './components/TrustSection';
import { fetchPublicStoreFromFirestore } from './lib/storeFirestore';
import type { PublicStorePayload } from './types/store';

function isAdminPath(): boolean {
  return window.location.pathname.startsWith('/admin');
}

export default function App() {
  const [routeIsAdmin, setRouteIsAdmin] = useState<boolean>(() => isAdminPath());
  const [store, setStore] = useState<PublicStorePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [activeTab, setActiveTab] = useState<StoreTab>('topup');
  const [bannerDismissed, setBannerDismissed] = useState(false);

  const fetchStore = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const data = await fetchPublicStoreFromFirestore();
      setStore(data);
    } catch {
      setLoadError('Tidak dapat memuat data toko. Muat ulang halaman untuk mencoba lagi.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchStore();
  }, [fetchStore]);

  useEffect(() => {
    const onPopState = () => {
      const nextAdmin = isAdminPath();
      setRouteIsAdmin(nextAdmin);
      if (!nextAdmin) {
        void fetchStore();
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [fetchStore]);

  const navigateTo = useCallback(
    (path: '/' | '/admin') => {
      if (window.location.pathname !== path) {
        window.history.pushState({}, '', path);
      }
      const nextAdmin = path === '/admin';
      setRouteIsAdmin(nextAdmin);
      window.scrollTo({ top: 0 });
      if (!nextAdmin) {
        void fetchStore();
      }
    },
    [fetchStore]
  );

  const handleSelectTab = (tab: StoreTab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (routeIsAdmin) {
    return (
      <AdminPanel
        onBackToStore={() => navigateTo('/')}
        themeBgUrl={store?.config.heroImageUrl}
        storeName={store?.config.storeName}
      />
    );
  }

  if (loading && !store) {
    return (
      <div className="min-h-screen bg-[#291463] flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <p className="text-base font-semibold text-white">Memuat Studio Games Store</p>
          <p className="text-sm text-purple-200">Menyiapkan katalog Topup & Bongkar...</p>
        </div>
      </div>
    );
  }

  if (loadError || !store) {
    return (
      <div className="min-h-screen bg-[#291463] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-[#1E0E4B] border border-purple-400/30 rounded-2xl p-6 text-center space-y-4">
          <p className="text-base font-semibold text-white">Koneksi Terputus</p>
          <p className="text-sm text-purple-100">{loadError}</p>
          <button
            type="button"
            onClick={() => void fetchStore()}
            className="px-4 py-2 text-sm font-extrabold text-slate-950 bg-gradient-to-b from-[#2AF090] to-[#07B25E] rounded-lg cursor-pointer"
          >
            Coba Lagi
          </button>
        </div>
      </div>
    );
  }

  const themeBgUrl =
    store.config.heroImageUrl ||
    '/src/assets/images/higgs_banner_violet_theme_1797540706514.jpg';

  return (
    <div className="min-h-screen bg-[#291463] text-slate-100 flex flex-col relative overflow-x-clip">
      {/* Ambient Theme Background using the violet-recolored banner */}
      <div className="fixed inset-0 z-0 pointer-events-none" aria-hidden="true">
        <img
          src={themeBgUrl}
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover opacity-25 blur-[2px] scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#3A1C86]/82 via-[#2B1369]/90 to-[#1D0B4B]/96" />
      </div>

      {store.config.announcementEnabled &&
        store.config.announcementText &&
        !bannerDismissed && (
          <div className="relative z-30 bg-[#1B0B46]/95 text-emerald-300 px-4 py-1.5 text-xs border-b border-purple-400/20">
            <div className="max-w-6xl mx-auto flex items-center justify-between gap-4">
              <p className="truncate font-semibold">{store.config.announcementText}</p>
              <button
                type="button"
                onClick={() => setBannerDismissed(true)}
                aria-label="Tutup pengumuman"
                className="text-purple-200 hover:text-white shrink-0 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

      <Navbar
        config={store.config}
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
      />

      <main className="relative z-10 flex-1">
        {activeTab === 'panduan' ? (
          <TrustSection
            config={store.config}
            paymentMethods={store.paymentMethods}
          />
        ) : activeTab === 'tentang' ? (
          <AboutAppSection
            config={store.config}
            paymentMethods={store.paymentMethods}
          />
        ) : activeTab === 'riwayat' ? (
          <TransactionHistorySection
            config={store.config}
            onSelectTab={handleSelectTab}
          />
        ) : activeTab === 'privasi' ? (
          <PrivacyPolicySection config={store.config} />
        ) : (
          <HiggsShopSection
            activeService={activeTab}
            onSelectTab={handleSelectTab}
            config={store.config}
            categories={store.categories}
            products={store.products}
            paymentMethods={store.paymentMethods}
          />
        )}
      </main>

      <footer className="relative z-10 max-w-4xl w-full mx-auto px-3 sm:px-5 py-2 text-center">
        <p className="text-[11px] font-semibold text-purple-200/75 tracking-wide">
          @ {new Date().getFullYear()} | Aed Studio Creative
        </p>
      </footer>

      <BottomNav activeTab={activeTab} onSelectTab={handleSelectTab} />
    </div>
  );
}
