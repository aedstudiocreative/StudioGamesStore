import {
  ArrowDownRight,
  ArrowUpRight,
  ExternalLink,
  History,
  MessageCircle,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import {
  checkOrderStatusesFromFirestore,
  lookupOrderStatusFromFirestore,
  type OrderLookupSummary,
} from '../lib/storeFirestore';
import type { OrderStatus, StoreConfig } from '../types/store';
import { formatIDR, formatShortDate, sanitizeSafeUrl } from '../utils/format';
import {
  clearOrderHistory,
  loadOrderHistory,
  mergeOrderStatuses,
  type SavedOrderHistoryItem,
} from '../utils/orderHistory';
import type { StoreTab } from './BottomNav';

interface TransactionHistorySectionProps {
  config: StoreConfig;
  onSelectTab: (tab: StoreTab) => void;
}

type LookupSummary = OrderLookupSummary;

const STATUS_META: Record<OrderStatus, { label: string; badgeClass: string }> = {
  pending_wa: {
    label: 'Menunggu WA',
    badgeClass: 'bg-amber-400/20 text-amber-200 border-amber-300/40',
  },
  processed: {
    label: 'Diproses',
    badgeClass: 'bg-sky-400/20 text-sky-200 border-sky-300/40',
  },
  completed: {
    label: 'Selesai',
    badgeClass: 'bg-emerald-400/20 text-emerald-200 border-emerald-300/40',
  },
  cancelled: {
    label: 'Dibatalkan',
    badgeClass: 'bg-rose-400/20 text-rose-200 border-rose-300/40',
  },
};

export function TransactionHistorySection({
  config,
  onSelectTab,
}: TransactionHistorySectionProps) {
  const [items, setItems] = useState<SavedOrderHistoryItem[]>(() => loadOrderHistory());
  const [syncing, setSyncing] = useState(false);

  const [lookupCode, setLookupCode] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState('');
  const [lookupResult, setLookupResult] = useState<LookupSummary | null>(null);

  const syncStatuses = useCallback(async (currentItems: SavedOrderHistoryItem[]) => {
    if (currentItems.length === 0) return;
    setSyncing(true);
    try {
      const statuses = await checkOrderStatusesFromFirestore(
        currentItems.map((entry) => entry.order.orderCode)
      );
      if (Object.keys(statuses).length > 0) {
        setItems((prev) => mergeOrderStatuses(prev, statuses));
      }
    } catch {
      // Ignore network hiccup on status sync
    } finally {
      setSyncing(false);
    }
  }, []);

  useEffect(() => {
    const initial = loadOrderHistory();
    setItems(initial);
    void syncStatuses(initial);
  }, [syncStatuses]);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = lookupCode.trim().toUpperCase();
    if (!cleaned) return;
    setLookupLoading(true);
    setLookupError('');
    setLookupResult(null);
    try {
      const summary = await lookupOrderStatusFromFirestore(cleaned);
      if (!summary) {
        setLookupError('Kode order tidak ditemukan.');
        return;
      }
      setLookupResult(summary);
    } catch (err) {
      const msg =
        err instanceof Error && !err.message.startsWith('{')
          ? err.message
          : 'Gagal memeriksa kode order. Coba lagi.';
      setLookupError(msg);
    } finally {
      setLookupLoading(false);
    }
  };

  const handleClearHistory = () => {
    clearOrderHistory();
    setItems([]);
  };

  return (
    <section id="riwayat-transaksi" className="max-w-4xl mx-auto px-3 sm:px-5 py-3.5 space-y-3">
      {/* Compact Header */}
      <div className="bg-gradient-to-r from-[#452194] via-[#3A1E8A] to-[#2B8FE3] border border-purple-300/30 text-white rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shadow-lg">
        <div className="flex items-start gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
            <History className="w-4 h-4 text-emerald-300" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-extrabold tracking-wide text-white">
              Riwayat Transaksi Anda
            </h1>
            <p className="text-xs text-purple-100 mt-0.5">
              Daftar pesanan {config.storeName} dari perangkat ini dengan status terbaru.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {items.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => void syncStatuses(items)}
                disabled={syncing}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-white/15 hover:bg-white/25 border border-white/25 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
                <span>{syncing ? 'Menyegarkan...' : 'Segarkan'}</span>
              </button>
              <button
                type="button"
                onClick={handleClearHistory}
                aria-label="Hapus riwayat lokal"
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-rose-100 bg-rose-500/25 hover:bg-rose-500/40 border border-rose-300/30 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Hapus</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Order Code Lookup Card */}
      <form
        onSubmit={handleLookup}
        className="bg-gradient-to-b from-[#EDEBF9] to-[#DFDBF4] text-[#351471] border border-white/80 rounded-xl p-3.5 shadow space-y-2.5"
      >
        <div>
          <h2 className="text-sm font-extrabold text-[#351471]">Cek Status via Kode Order</h2>
          <p className="text-xs text-[#4B2E94] mt-0.5">
            Masukkan kode order Anda (misalnya PA-261217-1234) untuk melihat status terbaru.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#6B4EC0] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={lookupCode}
              onChange={(e) => setLookupCode(e.target.value)}
              placeholder="Contoh: PA-261217-1234"
              className="w-full pl-9 pr-3 py-2 text-sm font-mono uppercase bg-white text-[#351471] border border-purple-300/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>
          <button
            type="submit"
            disabled={lookupLoading}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-extrabold text-slate-950 bg-gradient-to-b from-[#2AF090] to-[#07B25E] hover:from-[#48F5A0] hover:to-[#0AC96B] disabled:opacity-60 rounded-xl border-b-2 border-emerald-800 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Search className="w-4 h-4" />
            <span>{lookupLoading ? 'Mencari...' : 'Cek Kode'}</span>
          </button>
        </div>

        {lookupError && (
          <p className="text-xs font-semibold text-rose-700 bg-rose-100 border border-rose-300 px-3 py-2 rounded-xl">
            {lookupError}
          </p>
        )}

        {lookupResult && (
          <div className="p-3.5 rounded-xl bg-[#231059] text-white border border-purple-400/30 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-mono font-extrabold text-emerald-300">
                  {lookupResult.orderCode}
                </span>
                <span
                  className={`px-2 py-0.5 text-[11px] font-bold rounded-md border ${
                    STATUS_META[lookupResult.status].badgeClass
                  }`}
                >
                  {STATUS_META[lookupResult.status].label}
                </span>
              </div>
              <p className="text-sm font-bold text-white mt-1">
                {lookupResult.productName} ({lookupResult.quantity}x)
              </p>
              <p className="text-xs text-purple-200/80">
                {lookupResult.serviceType === 'topup' ? 'Topup' : 'Bongkar'} ·{' '}
                {formatShortDate(lookupResult.createdAt)}
              </p>
            </div>
            <p className="text-base font-extrabold font-mono text-emerald-300 tabular-nums shrink-0">
              {formatIDR(lookupResult.totalAmount)}
            </p>
          </div>
        )}
      </form>

      {/* Local Transaction History List */}
      {items.length === 0 ? (
        <div className="bg-[#231059]/90 border border-purple-400/30 rounded-xl p-5 text-center space-y-3">
          <div className="w-10 h-10 rounded-xl bg-purple-500/20 border border-purple-400/30 flex items-center justify-center mx-auto">
            <History className="w-5 h-5 text-purple-200" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h3 className="text-sm font-extrabold text-white">Belum Ada Riwayat Transaksi</h3>
            <p className="text-xs text-purple-200/85 max-w-md mx-auto">
              Pesanan Topup atau Bongkar yang Anda buat akan tersimpan di sini agar mudah dipantau.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => onSelectTab('topup')}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-extrabold text-slate-950 bg-gradient-to-b from-[#2AF090] to-[#07B25E] hover:from-[#48F5A0] hover:to-[#0AC96B] rounded-lg border-b-2 border-emerald-800 cursor-pointer"
            >
              <ArrowUpRight className="w-3.5 h-3.5" />
              <span>Mulai Topup</span>
            </button>
            <button
              type="button"
              onClick={() => onSelectTab('bongkar')}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold text-white bg-white/10 hover:bg-white/20 border border-purple-300/30 rounded-lg cursor-pointer"
            >
              <ArrowDownRight className="w-3.5 h-3.5" />
              <span>Mulai Bongkar</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          {items.map(({ order, whatsappUrl }) => {
            const statusInfo = STATUS_META[order.status] ?? STATUS_META.pending_wa;
            const safeWaUrl = sanitizeSafeUrl(whatsappUrl);
            return (
              <div
                key={order.id || order.orderCode}
                className="bg-[#231059]/90 border border-purple-400/30 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-mono font-extrabold text-emerald-300">
                      {order.orderCode}
                    </span>
                    <span className="px-2 py-0.5 text-[10px] font-extrabold uppercase rounded-md bg-purple-500/30 text-purple-100 border border-purple-400/30">
                      {order.serviceType === 'topup' ? 'Topup' : 'Bongkar'}
                    </span>
                    <span
                      className={`px-2 py-0.5 text-[11px] font-bold rounded-md border ${statusInfo.badgeClass}`}
                    >
                      {statusInfo.label}
                    </span>
                  </div>

                  <p className="text-sm sm:text-base font-extrabold text-white truncate">
                    {order.productName}{' '}
                    <span className="text-xs font-semibold text-purple-200">
                      ({order.quantity}x)
                    </span>
                  </p>

                  <p className="text-xs text-purple-200/80 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    {order.gameId && <span>ID: {order.gameId}</span>}
                    <span>· {order.paymentOrPayoutMethod}</span>
                    <span>· {formatShortDate(order.createdAt)}</span>
                  </p>
                </div>

                <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                  <p className="text-base sm:text-lg font-extrabold font-mono text-emerald-300 tabular-nums">
                    {formatIDR(order.totalAmount)}
                  </p>
                  {safeWaUrl && (
                    <a
                      href={safeWaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-extrabold text-slate-950 bg-gradient-to-b from-[#2AF090] to-[#07B25E] hover:from-[#48F5A0] hover:to-[#0AC96B] rounded-lg border-b-2 border-emerald-800 whitespace-nowrap"
                    >
                      <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Chat WA</span>
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
