import { Edit2, Plus, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import {
  createCategoryInFirestore,
  deleteCategoryInFirestore,
  updateCategoryInFirestore,
} from '../../lib/storeFirestore';
import type { Category, CategoryScope, Product } from '../../types/store';
import { sanitizeSafeUrl } from '../../utils/format';

interface AdminCategoriesTabProps {
  categories: Category[];
  products: Product[];
  needsSeed?: boolean;
  onRefresh: () => Promise<void>;
}

const PRESET_IMAGES = [
  { label: 'Royal Dream', url: '/src/assets/images/game_royal_dream_1797539461097.jpg' },
  { label: 'Higgs Domino', url: '/src/assets/images/game_higgs_domino_1797539459875.jpg' },
  { label: 'Mobile Legends', url: '/src/assets/images/game_mobile_legends_1797539462009.jpg' },
  { label: 'Free Fire', url: '/src/assets/images/game_free_fire_1797539461087.jpg' },
  { label: 'Boss Domino', url: '/src/assets/images/game_boss_domino_1797539462450.jpg' },
  { label: 'Google Play / Voucher', url: '/src/assets/images/game_voucher_play_1797539462000.jpg' },
];

interface CategoryFormState {
  id?: string;
  name: string;
  type: CategoryScope;
  description: string;
  imageUrl: string;
  order: string;
  isActive: boolean;
}

const inputCls =
  'w-full px-3 py-2 text-sm bg-[#180A3F] text-white placeholder:text-purple-300/45 border border-purple-400/30 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:border-emerald-400';

export function AdminCategoriesTab({
  categories,
  products,
  needsSeed = false,
  onRefresh,
}: AdminCategoriesTabProps) {
  const [form, setForm] = useState<CategoryFormState | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');

  const openNew = () => {
    setError('');
    setForm({
      name: '',
      type: 'both',
      description: '',
      imageUrl: PRESET_IMAGES[0].url,
      order: String(categories.length + 1),
      isActive: true,
    });
  };

  const openEdit = (cat: Category) => {
    setError('');
    setForm({
      id: cat.id,
      name: cat.name,
      type: cat.type,
      description: cat.description,
      imageUrl: cat.imageUrl,
      order: String(cat.order),
      isActive: cat.isActive,
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    if (needsSeed) {
      setError('Klik tombol "Inisialisasi Data Awal Toko" di bagian atas terlebih dahulu.');
      return;
    }
    setError('');
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        type: form.type,
        description: form.description,
        imageUrl: form.imageUrl,
        order: Number(form.order) || 1,
        isActive: form.isActive,
      };

      if (form.id) {
        await updateCategoryInFirestore(form.id, payload);
      } else {
        await createCategoryInFirestore(payload);
      }

      setForm(null);
      await onRefresh();
    } catch {
      setError('Gagal menyimpan kategori ke database permanen. Coba lagi.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (cat: Category) => {
    if (needsSeed) {
      setActionError('Klik tombol "Inisialisasi Data Awal Toko" di bagian atas terlebih dahulu.');
      return;
    }
    if (products.some((p) => p.categoryId === cat.id)) {
      setActionError(
        'Kategori masih digunakan oleh produk. Pindahkan atau hapus produk di dalamnya terlebih dahulu.'
      );
      return;
    }
    setActionError('');
    try {
      await deleteCategoryInFirestore(cat.id);
      await onRefresh();
    } catch {
      setActionError('Gagal menghapus kategori. Periksa akses admin dan coba lagi.');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-purple-400/20">
        <div>
          <h2 className="text-xl font-extrabold text-white tracking-tight">
            Manajemen Kategori Produk
          </h2>
          <p className="text-xs sm:text-sm text-purple-200/80 mt-0.5">
            Kelola kategori untuk mengelompokkan produk Topup dan Bongkar di halaman depan.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs sm:text-sm font-extrabold text-slate-950 bg-gradient-to-b from-[#2AF090] to-[#07B25E] hover:from-[#48F5A0] hover:to-[#0AC96B] rounded-lg border-b-2 border-emerald-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Tambah Kategori</span>
        </button>
      </div>

      {actionError && (
        <div
          role="alert"
          className="p-3 text-xs sm:text-sm font-semibold text-rose-200 bg-rose-500/15 border border-rose-400/35 rounded-xl"
        >
          {actionError}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {categories.map((cat) => {
          const count = products.filter((p) => p.categoryId === cat.id).length;
          return (
            <div
              key={cat.id}
              className="bg-[#231059]/90 border border-purple-400/30 rounded-xl p-4 flex items-center gap-4 shadow"
            >
              <div className="w-20 h-16 rounded-lg overflow-hidden bg-[#180A3F] border border-purple-400/25 shrink-0">
                <img
                  src={sanitizeSafeUrl(cat.imageUrl)}
                  alt={cat.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 text-xs text-purple-200/75">
                  <span>
                    {cat.type === 'both'
                      ? 'Topup & Bongkar'
                      : cat.type === 'topup'
                        ? 'Khusus Topup'
                        : 'Khusus Bongkar'}
                  </span>
                  <span>·</span>
                  <span>{count} Produk</span>
                  <span>·</span>
                  <span
                    className={
                      cat.isActive ? 'text-emerald-300 font-semibold' : 'text-purple-300/50'
                    }
                  >
                    {cat.isActive ? 'Aktif' : 'Nonaktif'}
                  </span>
                </div>
                <h3 className="text-base font-bold text-white truncate mt-0.5">{cat.name}</h3>
                <p className="text-xs text-purple-200/75 truncate mt-0.5">{cat.description}</p>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => openEdit(cat)}
                  title="Edit Kategori"
                  className="p-2 rounded-lg border border-purple-400/30 bg-[#180A3F] text-purple-100 hover:bg-white/15 cursor-pointer"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => void handleDelete(cat)}
                  title="Hapus Kategori"
                  className="p-2 rounded-lg border border-rose-400/30 bg-rose-500/10 text-rose-300 hover:bg-rose-500/25 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {form && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F062B]/75 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-[#221056] border border-purple-300/35 text-slate-100 rounded-xl w-full max-w-lg shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-purple-400/25 bg-[#1D0D4A] flex items-center justify-between">
              <h3 className="text-base sm:text-lg font-extrabold text-white">
                {form.id ? 'Edit Kategori' : 'Tambah Kategori Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setForm(null)}
                className="w-8 h-8 rounded-lg border border-purple-400/30 bg-white/5 flex items-center justify-center text-purple-100 hover:bg-white/15 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-purple-100 mb-1">
                  Nama Kategori *
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Contoh: Koin Royal Dream"
                  className={inputCls}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-purple-100 mb-1">
                    Cakupan Layanan
                  </label>
                  <select
                    value={form.type}
                    onChange={(e) =>
                      setForm({ ...form, type: e.target.value as CategoryScope })
                    }
                    className={inputCls}
                  >
                    <option value="both">Topup & Bongkar</option>
                    <option value="topup">Khusus Topup</option>
                    <option value="bongkar">Khusus Bongkar</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-purple-100 mb-1">
                    Urutan Tampil
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={form.order}
                    onChange={(e) => setForm({ ...form, order: e.target.value })}
                    className={`${inputCls} font-mono tabular-nums`}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-purple-100 mb-1">
                  Deskripsi Singkat
                </label>
                <input
                  type="text"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className={inputCls}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-purple-100 mb-1">
                  Pilih Visual Kategori
                </label>
                <div className="grid grid-cols-2 gap-2 mb-2">
                  {PRESET_IMAGES.map((preset) => (
                    <button
                      key={preset.url}
                      type="button"
                      onClick={() => setForm({ ...form, imageUrl: preset.url })}
                      className={`px-3 py-2 text-xs text-left rounded-lg border cursor-pointer transition-colors ${
                        form.imageUrl === preset.url
                          ? 'border-emerald-400 bg-emerald-500/20 font-bold text-emerald-200'
                          : 'border-purple-400/25 bg-[#180A3F] text-purple-100 hover:bg-white/10'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={form.imageUrl}
                  onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                  placeholder="Atau masukkan URL gambar"
                  className={`${inputCls} text-xs font-mono`}
                />
              </div>

              <label className="inline-flex items-center gap-2 text-sm text-purple-100 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                  className="rounded border-purple-400/40 accent-emerald-400"
                />
                <span>Kategori Aktif</span>
              </label>

              {error && (
                <p className="p-3 text-xs font-semibold text-rose-200 bg-rose-500/15 border border-rose-400/35 rounded-lg">
                  {error}
                </p>
              )}

              <div className="pt-4 border-t border-purple-400/20 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setForm(null)}
                  className="px-4 py-2 text-sm font-semibold text-purple-100 bg-white/10 hover:bg-white/20 border border-purple-300/30 rounded-lg cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-sm font-extrabold text-slate-950 bg-gradient-to-b from-[#2AF090] to-[#07B25E] hover:from-[#48F5A0] hover:to-[#0AC96B] disabled:opacity-60 rounded-lg border-b-2 border-emerald-800 cursor-pointer"
                >
                  {saving ? 'Menyimpan...' : 'Simpan Kategori'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
