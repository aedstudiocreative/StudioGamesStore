import { Check, Save } from 'lucide-react';
import { useEffect, useState } from 'react';
import { bulkUpdatePricesInFirestore } from '../../lib/storeFirestore';
import type { Product, ServiceType } from '../../types/store';
import { formatIDR } from '../../utils/format';

interface AdminBulkPricingTabProps {
  products: Product[];
  needsSeed?: boolean;
  onRefresh: () => Promise<void>;
}

export function AdminBulkPricingTab({
  products,
  needsSeed = false,
  onRefresh,
}: AdminBulkPricingTabProps) {
  const [filterType, setFilterType] = useState<'all' | ServiceType>('all');
  const [draftPrices, setDraftPrices] = useState<
    Record<string, { price: string; originalPrice: string }>
  >({});
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState('');
  const [saveError, setSaveError] = useState('');
  const [adjustDelta, setAdjustDelta] = useState('1000');

  useEffect(() => {
    const next: Record<string, { price: string; originalPrice: string }> = {};
    for (const p of products) {
      next[p.id] = {
        price: String(p.price),
        originalPrice: p.originalPrice ? String(p.originalPrice) : '',
      };
    }
    setDraftPrices(next);
  }, [products]);

  const visibleProducts = products.filter(
    (p) => filterType === 'all' || p.serviceType === filterType
  );

  const applyFlatDelta = (sign: 1 | -1) => {
    const delta = Number(adjustDelta);
    if (!Number.isFinite(delta) || delta <= 0) return;
    setDraftPrices((prev) => {
      const next = { ...prev };
      for (const p of visibleProducts) {
        const current = Number(next[p.id]?.price ?? p.price);
        const updated = Math.max(100, Math.round(current + sign * delta));
        next[p.id] = {
          ...(next[p.id] ?? { originalPrice: '' }),
          price: String(updated),
        };
      }
      return next;
    });
  };

  const handleSaveAll = async () => {
    if (needsSeed) {
      setSaveError('Klik tombol "Inisialisasi Data Awal Toko" di bagian atas terlebih dahulu.');
      return;
    }
    setSaving(true);
    setSavedNotice('');
    setSaveError('');
    try {
      const updates = visibleProducts.map((p) => {
        const draft = draftPrices[p.id];
        return {
          id: p.id,
          price: Number(draft?.price ?? p.price),
          originalPrice: draft?.originalPrice ? Number(draft.originalPrice) : null,
        };
      });

      await bulkUpdatePricesInFirestore(updates);
      await onRefresh();
      setSavedNotice('Seluruh perubahan harga berhasil disimpan secara permanen.');
      setTimeout(() => setSavedNotice(''), 3000);
    } catch {
      setSaveError('Gagal menyimpan perubahan harga ke database. Coba kembali.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-purple-400/20">
        <div>
          <h2 className="text-xl font-extrabold text-white tracking-tight">
            Manajemen Harga & Rate Harian
          </h2>
          <p className="text-xs sm:text-sm text-purple-200/80 mt-0.5">
            Sesuaikan harga Topup maupun rate Bongkar harian secara langsung dalam satu tabel.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleSaveAll()}
          disabled={saving}
          className="inline-flex items-center justify-center gap-2 px-5 py-2 text-xs sm:text-sm font-extrabold text-slate-950 bg-gradient-to-b from-[#2AF090] to-[#07B25E] hover:from-[#48F5A0] hover:to-[#0AC96B] disabled:opacity-60 rounded-lg border-b-2 border-emerald-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {savedNotice ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
          <span>{saving ? 'Menyimpan...' : 'Simpan Semua Harga'}</span>
        </button>
      </div>

      {savedNotice && (
        <div className="p-3 text-xs sm:text-sm font-semibold text-emerald-200 bg-emerald-500/15 border border-emerald-400/35 rounded-xl">
          {savedNotice}
        </div>
      )}

      {saveError && (
        <div
          role="alert"
          className="p-3 text-xs sm:text-sm font-semibold text-rose-200 bg-rose-500/15 border border-rose-400/35 rounded-xl"
        >
          {saveError}
        </div>
      )}

      {/* Quick Bulk Adjust Toolbar */}
      <div className="bg-[#231059]/90 border border-purple-400/30 rounded-xl p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          {(['all', 'topup', 'bongkar'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setFilterType(t)}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg border cursor-pointer transition-colors ${
                filterType === t
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/45'
                  : 'bg-[#180A3F] text-purple-200 border-purple-400/25 hover:text-white hover:bg-white/10'
              }`}
            >
              {t === 'all' ? 'Semua' : t === 'topup' ? 'Topup' : 'Bongkar'}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-purple-200/85">Penyesuaian Massal (Rp):</span>
          <input
            type="number"
            min={100}
            step={500}
            value={adjustDelta}
            onChange={(e) => setAdjustDelta(e.target.value)}
            className="w-28 px-2.5 py-1.5 text-xs font-mono tabular-nums bg-[#180A3F] text-white border border-purple-400/30 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-400"
          />
          <button
            type="button"
            onClick={() => applyFlatDelta(1)}
            className="px-3 py-1.5 text-xs font-bold text-emerald-200 bg-emerald-500/15 border border-emerald-400/35 rounded-lg hover:bg-emerald-500/25 cursor-pointer"
          >
            + Naikkan
          </button>
          <button
            type="button"
            onClick={() => applyFlatDelta(-1)}
            className="px-3 py-1.5 text-xs font-bold text-purple-100 bg-white/10 border border-purple-300/30 rounded-lg hover:bg-white/20 cursor-pointer"
          >
            - Turunkan
          </button>
        </div>
      </div>

      <div className="bg-[#231059]/90 border border-purple-400/30 rounded-xl overflow-hidden shadow">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-purple-400/25 bg-[#180A3F]/90 text-xs font-bold text-purple-200">
                <th className="py-3 px-4">Produk</th>
                <th className="py-3 px-4">Jenis</th>
                <th className="py-3 px-4">Harga Saat Ini</th>
                <th className="py-3 px-4">Harga / Rate Baru (IDR)</th>
                <th className="py-3 px-4">Harga Coret (Opsional)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-purple-400/15">
              {visibleProducts.map((p) => {
                const draft = draftPrices[p.id] ?? {
                  price: String(p.price),
                  originalPrice: p.originalPrice ? String(p.originalPrice) : '',
                };
                return (
                  <tr key={p.id} className="hover:bg-white/5 transition-colors">
                    <td className="py-3 px-4">
                      <p className="font-bold text-white">{p.name}</p>
                      <p className="text-xs text-purple-200/75">{p.unitLabel}</p>
                    </td>
                    <td className="py-3 px-4 text-xs font-bold">
                      <span
                        className={
                          p.serviceType === 'topup' ? 'text-emerald-300' : 'text-sky-300'
                        }
                      >
                        {p.serviceType === 'topup' ? 'Topup' : 'Bongkar'}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-purple-100/85">
                      {formatIDR(p.price)}
                    </td>
                    <td className="py-3 px-4">
                      <input
                        type="number"
                        min={100}
                        value={draft.price}
                        onChange={(e) =>
                          setDraftPrices((prev) => ({
                            ...prev,
                            [p.id]: { ...draft, price: e.target.value },
                          }))
                        }
                        className="w-36 px-3 py-1.5 text-sm font-mono tabular-nums bg-[#180A3F] text-white border border-purple-400/30 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-400"
                      />
                    </td>
                    <td className="py-3 px-4">
                      <input
                        type="number"
                        min={0}
                        value={draft.originalPrice}
                        placeholder="Kosong"
                        onChange={(e) =>
                          setDraftPrices((prev) => ({
                            ...prev,
                            [p.id]: { ...draft, originalPrice: e.target.value },
                          }))
                        }
                        className="w-36 px-3 py-1.5 text-sm font-mono tabular-nums bg-[#180A3F] text-white placeholder:text-purple-300/40 border border-purple-400/30 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-400"
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
