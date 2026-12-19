import { Copy, Edit2, Plus, Search, Trash2, Upload, X } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import {
  compressProductImageToDataUrl,
  createProductInFirestore,
  deleteProductInFirestore,
  toggleProductActiveInFirestore,
  updateProductInFirestore,
} from '../../lib/storeFirestore';
import type { Category, Product, ServiceType } from '../../types/store';
import {
  GAME_IMAGE_PRESETS,
  formatIDR,
  inferGameImageUrl,
  resolveProductImageUrl,
  sanitizeSafeUrl,
} from '../../utils/format';

interface AdminProductsTabProps {
  products: Product[];
  categories: Category[];
  needsSeed?: boolean;
  onRefresh: () => Promise<void>;
}

interface ProductFormState {
  id?: string;
  categoryId: string;
  name: string;
  serviceType: ServiceType;
  gameOrBrand: string;
  imageUrl: string;
  unitLabel: string;
  price: string;
  originalPrice: string;
  minOrder: string;
  maxOrder: string;
  badgeText: string;
  requiresGameId: boolean;
  requiresNickname: boolean;
  inputPlaceholder: string;
  notesHint: string;
  isActive: boolean;
  isFeatured: boolean;
  order: string;
}

const inputCls =
  'w-full px-3 py-2 text-sm bg-[#180A3F] text-white placeholder:text-purple-300/45 border border-purple-400/30 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:border-emerald-400';

export function AdminProductsTab({
  products,
  categories,
  needsSeed = false,
  onRefresh,
}: AdminProductsTabProps) {
  const [filterType, setFilterType] = useState<'all' | ServiceType>('all');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [editingForm, setEditingForm] = useState<ProductFormState | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const categoryMap = useMemo(() => {
    const map = new Map<string, Category>();
    for (const c of categories) map.set(c.id, c);
    return map;
  }, [categories]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (filterType !== 'all' && p.serviceType !== filterType) return false;
      if (filterCategory !== 'all' && p.categoryId !== filterCategory) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.gameOrBrand.toLowerCase().includes(q) ||
        p.unitLabel.toLowerCase().includes(q)
      );
    });
  }, [products, filterType, filterCategory, search]);

  const openNewProduct = () => {
    setError('');
    setEditingForm({
      categoryId: categories[0]?.id ?? '',
      name: '',
      serviceType: 'topup',
      gameOrBrand: '',
      imageUrl: '',
      unitLabel: '1B Koin',
      price: '65000',
      originalPrice: '',
      minOrder: '1',
      maxOrder: '100',
      badgeText: '',
      requiresGameId: true,
      requiresNickname: true,
      inputPlaceholder: 'Contoh: 12345678',
      notesHint: '',
      isActive: true,
      isFeatured: false,
      order: String(products.length + 1),
    });
  };

  const openEditProduct = (p: Product, asDuplicate = false) => {
    setError('');
    setEditingForm({
      id: asDuplicate ? undefined : p.id,
      categoryId: p.categoryId,
      name: asDuplicate ? `${p.name} (Salinan)` : p.name,
      serviceType: p.serviceType,
      gameOrBrand: p.gameOrBrand,
      imageUrl: p.imageUrl ?? inferGameImageUrl(p.gameOrBrand, p.name),
      unitLabel: p.unitLabel,
      price: String(p.price),
      originalPrice: p.originalPrice ? String(p.originalPrice) : '',
      minOrder: String(p.minOrder),
      maxOrder: String(p.maxOrder),
      badgeText: p.badgeText,
      requiresGameId: p.requiresGameId,
      requiresNickname: p.requiresNickname,
      inputPlaceholder: p.inputPlaceholder,
      notesHint: p.notesHint,
      isActive: p.isActive,
      isFeatured: p.isFeatured,
      order: String(asDuplicate ? products.length + 1 : p.order),
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingForm) return;
    if (needsSeed) {
      setError('Klik tombol "Inisialisasi Data Awal Toko" di bagian atas terlebih dahulu.');
      return;
    }
    setError('');
    setSaving(true);

    try {
      const payload = {
        categoryId: editingForm.categoryId,
        name: editingForm.name,
        serviceType: editingForm.serviceType,
        gameOrBrand: editingForm.gameOrBrand,
        imageUrl: editingForm.imageUrl.trim(),
        unitLabel: editingForm.unitLabel,
        price: Number(editingForm.price),
        originalPrice: editingForm.originalPrice ? Number(editingForm.originalPrice) : null,
        minOrder: Number(editingForm.minOrder) || 1,
        maxOrder: Number(editingForm.maxOrder) || 100,
        badgeText: editingForm.badgeText,
        requiresGameId: editingForm.requiresGameId,
        requiresNickname: editingForm.requiresNickname,
        inputPlaceholder: editingForm.inputPlaceholder,
        notesHint: editingForm.notesHint,
        isActive: editingForm.isActive,
        isFeatured: editingForm.isFeatured,
        order: Number(editingForm.order) || 1,
      };

      if (editingForm.id) {
        await updateProductInFirestore(editingForm.id, payload);
      } else {
        await createProductInFirestore(payload);
      }

      setEditingForm(null);
      await onRefresh();
    } catch {
      setError('Gagal menyimpan produk ke database permanen. Periksa akses admin dan coba lagi.');
    } finally {
      setSaving(false);
    }
  };

  const handleUploadImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !editingForm) return;

    const allowedTypes = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
    if (!allowedTypes.includes(file.type)) {
      setError('Format gambar harus PNG, JPG, WebP, atau GIF.');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setError('Ukuran gambar maksimal 4 MB.');
      return;
    }

    setError('');
    setUploadingImage(true);
    try {
      const compressedUrl = await compressProductImageToDataUrl(file);
      setEditingForm((prev) => (prev ? { ...prev, imageUrl: compressedUrl } : prev));
    } catch (err) {
      const msg =
        err instanceof Error && !err.message.startsWith('{')
          ? err.message
          : 'Kendala saat memproses gambar produk.';
      setError(msg);
    } finally {
      setUploadingImage(false);
    }
  };

  const handleToggleActive = async (p: Product) => {
    if (needsSeed) {
      setActionError('Klik tombol "Inisialisasi Data Awal Toko" di bagian atas terlebih dahulu.');
      return;
    }
    setActionError('');
    try {
      await toggleProductActiveInFirestore(p);
      await onRefresh();
    } catch {
      setActionError('Gagal memperbarui status produk. Periksa akses admin dan coba lagi.');
    }
  };

  const handleDelete = async (p: Product) => {
    if (needsSeed) {
      setActionError('Klik tombol "Inisialisasi Data Awal Toko" di bagian atas terlebih dahulu.');
      return;
    }
    setActionError('');
    try {
      await deleteProductInFirestore(p.id);
      await onRefresh();
    } catch {
      setActionError('Gagal menghapus produk. Periksa akses admin dan coba lagi.');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-purple-400/20">
        <div>
          <h2 className="text-xl font-extrabold text-white tracking-tight">
            Manajemen Produk Topup & Bongkar
          </h2>
          <p className="text-xs sm:text-sm text-purple-200/80 mt-0.5">
            Tambah produk baru, ubah deskripsi, atur layanan Topup atau Bongkar, dan kelola status
            aktif.
          </p>
        </div>
        <button
          type="button"
          onClick={openNewProduct}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs sm:text-sm font-extrabold text-slate-950 bg-gradient-to-b from-[#2AF090] to-[#07B25E] hover:from-[#48F5A0] hover:to-[#0AC96B] rounded-lg border-b-2 border-emerald-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Tambah Produk</span>
        </button>
      </div>

      {actionError && (
        <div
          role="alert"
          className="p-3 text-xs sm:text-sm font-semibold text-rose-200 bg-rose-500/15 border border-rose-400/35 rounded-lg"
        >
          {actionError}
        </div>
      )}

      {/* Filters */}
      <div className="bg-[#231059]/90 border border-purple-400/30 rounded-xl p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {(['all', 'topup', 'bongkar'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setFilterType(t)}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                filterType === t
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/45'
                  : 'bg-[#180A3F] text-purple-200 border-purple-400/25 hover:text-white hover:bg-white/10'
              }`}
            >
              {t === 'all' ? 'Semua Layanan' : t === 'topup' ? 'Topup (Beli)' : 'Bongkar (Jual)'}
            </button>
          ))}

          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            aria-label="Filter kategori"
            className="px-3 py-1.5 text-xs font-semibold bg-[#180A3F] border border-purple-400/30 rounded-lg text-purple-100 focus:outline-none focus:ring-2 focus:ring-emerald-400"
          >
            <option value="all">Semua Kategori</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="relative w-full lg:w-64">
          <Search className="w-4 h-4 text-purple-300/65 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama produk..."
            className="w-full pl-9 pr-3 py-1.5 text-sm bg-[#180A3F] text-white placeholder:text-purple-300/45 border border-purple-400/30 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-400"
          />
        </div>
      </div>

      {/* Product Table */}
      <div className="bg-[#231059]/90 border border-purple-400/30 rounded-xl overflow-hidden shadow">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-purple-400/25 bg-[#180A3F]/90 text-xs font-bold text-purple-200">
                <th className="py-3 px-4">Produk</th>
                <th className="py-3 px-4">Layanan</th>
                <th className="py-3 px-4">Kategori</th>
                <th className="py-3 px-4 text-right">Harga / Rate</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-purple-400/15">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-purple-200/75">
                    Tidak ada produk yang cocok dengan filter saat ini.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((p) => {
                  const cat = categoryMap.get(p.categoryId);
                  const catName = cat?.name ?? '-';
                  const thumbUrl = resolveProductImageUrl(p, cat?.imageUrl);
                  return (
                    <tr key={p.id} className="hover:bg-white/5 transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          {thumbUrl ? (
                            <img
                              src={thumbUrl}
                              alt={p.gameOrBrand}
                              referrerPolicy="no-referrer"
                              className="w-10 h-10 rounded-lg object-cover border border-purple-400/30 shrink-0 bg-[#180A3F]"
                            />
                          ) : null}
                          <div className="min-w-0">
                            <p className="font-bold text-white">{p.name}</p>
                            <p className="text-xs text-purple-200/75">
                              {p.gameOrBrand} · {p.unitLabel}
                              {p.badgeText ? ` · ${p.badgeText}` : ''}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`text-xs font-bold ${
                            p.serviceType === 'topup' ? 'text-emerald-300' : 'text-sky-300'
                          }`}
                        >
                          {p.serviceType === 'topup' ? 'Topup' : 'Bongkar'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-purple-100/85">{catName}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-emerald-300">
                        {formatIDR(p.price)}
                      </td>
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => void handleToggleActive(p)}
                          className={`text-xs font-bold underline-offset-2 hover:underline cursor-pointer ${
                            p.isActive ? 'text-emerald-300' : 'text-purple-300/50'
                          }`}
                        >
                          {p.isActive ? 'Aktif' : 'Nonaktif'}
                        </button>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditProduct(p, false)}
                            title="Edit Produk"
                            className="p-2 rounded-lg border border-purple-400/30 bg-[#180A3F] text-purple-100 hover:bg-white/15 cursor-pointer"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditProduct(p, true)}
                            title="Duplikat Produk"
                            className="p-2 rounded-lg border border-purple-400/30 bg-[#180A3F] text-purple-100 hover:bg-white/15 cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDelete(p)}
                            title="Hapus Produk"
                            className="p-2 rounded-lg border border-rose-400/30 bg-rose-500/10 text-rose-300 hover:bg-rose-500/25 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Modal */}
      {editingForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F062B]/75 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-[#221056] border border-purple-300/35 text-slate-100 rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="px-6 py-4 border-b border-purple-400/25 flex items-center justify-between sticky top-0 bg-[#1D0D4A] z-10">
              <h3 className="text-base sm:text-lg font-extrabold text-white">
                {editingForm.id ? 'Edit Produk' : 'Tambah Produk Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setEditingForm(null)}
                className="w-8 h-8 rounded-lg border border-purple-400/30 bg-white/5 flex items-center justify-center text-purple-100 hover:bg-white/15 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-purple-100 mb-1">
                    Nama Produk *
                  </label>
                  <input
                    type="text"
                    required
                    value={editingForm.name}
                    onChange={(e) => setEditingForm({ ...editingForm, name: e.target.value })}
                    placeholder="Contoh: Royal Dream 1B Koin"
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-purple-100 mb-1">
                    Jenis Layanan *
                  </label>
                  <select
                    value={editingForm.serviceType}
                    onChange={(e) =>
                      setEditingForm({
                        ...editingForm,
                        serviceType: e.target.value as ServiceType,
                      })
                    }
                    className={inputCls}
                  >
                    <option value="topup">Topup (Pelanggan Beli)</option>
                    <option value="bongkar">Bongkar (Pelanggan Jual / Cairkan)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-purple-100 mb-1">
                    Kategori Produk *
                  </label>
                  <select
                    required
                    value={editingForm.categoryId}
                    onChange={(e) =>
                      setEditingForm({ ...editingForm, categoryId: e.target.value })
                    }
                    className={inputCls}
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-purple-100 mb-1">
                    Game / Brand *
                  </label>
                  <input
                    type="text"
                    required
                    value={editingForm.gameOrBrand}
                    onChange={(e) =>
                      setEditingForm({ ...editingForm, gameOrBrand: e.target.value })
                    }
                    placeholder="Contoh: Royal Dream / Mobile Legends"
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-purple-100 mb-1">
                    Satuan Unit *
                  </label>
                  <input
                    type="text"
                    required
                    value={editingForm.unitLabel}
                    onChange={(e) =>
                      setEditingForm({ ...editingForm, unitLabel: e.target.value })
                    }
                    placeholder="Contoh: 1B Koin / 257 DM"
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-purple-100 mb-1">
                    Label Sorotan (Opsional)
                  </label>
                  <input
                    type="text"
                    value={editingForm.badgeText}
                    onChange={(e) =>
                      setEditingForm({ ...editingForm, badgeText: e.target.value })
                    }
                    placeholder="Contoh: Terlaris / Rate Tinggi"
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-purple-100 mb-1">
                    {editingForm.serviceType === 'topup'
                      ? 'Harga Jual (IDR) *'
                      : 'Rate Pencairan (IDR) *'}
                  </label>
                  <input
                    type="number"
                    required
                    min={100}
                    value={editingForm.price}
                    onChange={(e) => setEditingForm({ ...editingForm, price: e.target.value })}
                    className={`${inputCls} font-mono tabular-nums`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-purple-100 mb-1">
                    Harga Coret / Normal (Opsional)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={editingForm.originalPrice}
                    onChange={(e) =>
                      setEditingForm({ ...editingForm, originalPrice: e.target.value })
                    }
                    placeholder="Kosongkan jika tidak ada"
                    className={`${inputCls} font-mono tabular-nums`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-purple-100 mb-1">
                    Min Order
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={editingForm.minOrder}
                    onChange={(e) =>
                      setEditingForm({ ...editingForm, minOrder: e.target.value })
                    }
                    className={`${inputCls} font-mono tabular-nums`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-purple-100 mb-1">
                    Max Order
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={editingForm.maxOrder}
                    onChange={(e) =>
                      setEditingForm({ ...editingForm, maxOrder: e.target.value })
                    }
                    className={`${inputCls} font-mono tabular-nums`}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-purple-100 mb-1">
                  Placeholder Input ID Game
                </label>
                <input
                  type="text"
                  value={editingForm.inputPlaceholder}
                  onChange={(e) =>
                    setEditingForm({ ...editingForm, inputPlaceholder: e.target.value })
                  }
                  className={inputCls}
                />
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label className="block text-xs font-semibold text-purple-100">
                    Gambar Produk Game
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setEditingForm({
                        ...editingForm,
                        imageUrl: inferGameImageUrl(editingForm.gameOrBrand, editingForm.name),
                      })
                    }
                    className="text-xs font-bold text-emerald-300 hover:underline cursor-pointer"
                  >
                    Sesuaikan Otomatis dari Nama Game
                  </button>
                </div>

                {/* Upload from device + Live Preview */}
                <div className="mb-2.5 p-3 rounded-lg border border-purple-400/25 bg-[#180A3F] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {sanitizeSafeUrl(editingForm.imageUrl) ? (
                      <img
                        src={sanitizeSafeUrl(editingForm.imageUrl)}
                        alt={editingForm.gameOrBrand || 'Preview gambar produk'}
                        referrerPolicy="no-referrer"
                        className="w-12 h-12 rounded-lg object-cover border border-purple-400/30 bg-[#231059] shrink-0"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-lg border border-dashed border-purple-400/40 bg-[#231059] flex items-center justify-center text-[10px] text-purple-200/70 shrink-0">
                        Auto
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-white">Upload Gambar Produk Sendiri</p>
                      <p className="text-[11px] text-purple-200/75">
                        PNG, JPG, WebP, atau GIF (otomatis dikompres &amp; disimpan permanen)
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      onChange={handleUploadImage}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={uploadingImage}
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-white bg-white/10 hover:bg-white/20 border border-purple-300/30 disabled:opacity-60 rounded-lg cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{uploadingImage ? 'Mengunggah...' : 'Upload Gambar'}</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-2">
                  {GAME_IMAGE_PRESETS.map((preset) => (
                    <button
                      key={preset.url}
                      type="button"
                      onClick={() => setEditingForm({ ...editingForm, imageUrl: preset.url })}
                      className={`p-1.5 rounded-lg border flex items-center gap-2 text-left text-xs cursor-pointer transition-colors ${
                        editingForm.imageUrl === preset.url
                          ? 'border-emerald-400 bg-emerald-500/20 font-bold text-emerald-200'
                          : 'border-purple-400/25 bg-[#180A3F] text-purple-100 hover:bg-white/10'
                      }`}
                    >
                      <img
                        src={preset.url}
                        alt={preset.label}
                        referrerPolicy="no-referrer"
                        className="w-7 h-7 rounded object-cover shrink-0"
                      />
                      <span className="truncate">{preset.label}</span>
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={editingForm.imageUrl}
                  onChange={(e) => setEditingForm({ ...editingForm, imageUrl: e.target.value })}
                  placeholder="Atau tempel URL gambar / kosongkan untuk deteksi otomatis"
                  className={`${inputCls} text-xs font-mono`}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-purple-100 mb-1">
                  Catatan / Keterangan Produk
                </label>
                <input
                  type="text"
                  value={editingForm.notesHint}
                  onChange={(e) => setEditingForm({ ...editingForm, notesHint: e.target.value })}
                  className={inputCls}
                />
              </div>

              <div className="flex flex-wrap gap-5 pt-2">
                <label className="inline-flex items-center gap-2 text-xs sm:text-sm text-purple-100 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingForm.requiresGameId}
                    onChange={(e) =>
                      setEditingForm({ ...editingForm, requiresGameId: e.target.checked })
                    }
                    className="rounded border-purple-400/40 accent-emerald-400"
                  />
                  <span>Wajib Isi ID Game</span>
                </label>

                <label className="inline-flex items-center gap-2 text-xs sm:text-sm text-purple-100 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingForm.requiresNickname}
                    onChange={(e) =>
                      setEditingForm({ ...editingForm, requiresNickname: e.target.checked })
                    }
                    className="rounded border-purple-400/40 accent-emerald-400"
                  />
                  <span>Tampilkan Kolom Nickname</span>
                </label>

                <label className="inline-flex items-center gap-2 text-xs sm:text-sm text-purple-100 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingForm.isActive}
                    onChange={(e) =>
                      setEditingForm({ ...editingForm, isActive: e.target.checked })
                    }
                    className="rounded border-purple-400/40 accent-emerald-400"
                  />
                  <span>Tampilkan di Toko (Aktif)</span>
                </label>
              </div>

              {error && (
                <p className="p-3 text-xs sm:text-sm font-semibold text-rose-200 bg-rose-500/15 border border-rose-400/35 rounded-lg">
                  {error}
                </p>
              )}

              <div className="pt-4 border-t border-purple-400/20 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setEditingForm(null)}
                  className="px-4 py-2 text-sm font-semibold text-purple-100 bg-white/10 hover:bg-white/20 border border-purple-300/30 rounded-lg cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-sm font-extrabold text-slate-950 bg-gradient-to-b from-[#2AF090] to-[#07B25E] hover:from-[#48F5A0] hover:to-[#0AC96B] disabled:opacity-60 rounded-lg border-b-2 border-emerald-800 cursor-pointer"
                >
                  {saving ? 'Menyimpan...' : 'Simpan Produk'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
