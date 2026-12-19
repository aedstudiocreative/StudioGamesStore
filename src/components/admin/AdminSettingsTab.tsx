import { Check, Pencil, Plus, Save, ShieldCheck, Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  createPaymentMethodInFirestore,
  deletePaymentMethodInFirestore,
  saveStoreConfigToFirestore,
  updatePaymentMethodInFirestore,
} from '../../lib/storeFirestore';
import type { PaymentMethod, StoreConfig } from '../../types/store';

interface AdminSettingsTabProps {
  config: StoreConfig;
  paymentMethods: PaymentMethod[];
  adminEmail?: string;
  needsSeed?: boolean;
  onRefresh: () => Promise<void>;
}

const inputCls =
  'w-full px-3 py-2 text-sm bg-[#180A3F] text-white placeholder:text-purple-300/45 border border-purple-400/30 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:border-emerald-400';

export function AdminSettingsTab({
  config,
  paymentMethods,
  adminEmail,
  needsSeed = false,
  onRefresh,
}: AdminSettingsTabProps) {
  const [form, setForm] = useState<StoreConfig>(config);
  const [savingConfig, setSavingConfig] = useState(false);
  const [configMsg, setConfigMsg] = useState('');
  const [configError, setConfigError] = useState('');

  const [newMethod, setNewMethod] = useState({
    name: '',
    type: 'bank' as 'bank' | 'ewallet' | 'qris',
    supportFor: 'both' as 'topup' | 'bongkar' | 'both',
    accountNumber: '',
    accountName: '',
  });
  const [addingMethod, setAddingMethod] = useState(false);
  const [methodError, setMethodError] = useState('');
  const [editingMethodId, setEditingMethodId] = useState<string | null>(null);
  const [editingMethod, setEditingMethod] = useState({
    name: '',
    type: 'bank' as 'bank' | 'ewallet' | 'qris',
    supportFor: 'both' as 'topup' | 'bongkar' | 'both',
    accountNumber: '',
  });
  const [savingMethod, setSavingMethod] = useState(false);

  useEffect(() => {
    setForm(config);
  }, [config]);

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (needsSeed) {
      setConfigError('Klik tombol "Inisialisasi Data Awal Toko" di bagian atas terlebih dahulu.');
      return;
    }
    setSavingConfig(true);
    setConfigMsg('');
    setConfigError('');
    try {
      await saveStoreConfigToFirestore(form);
      await onRefresh();
      setConfigMsg('Pengaturan toko & WhatsApp berhasil disimpan secara permanen.');
      setTimeout(() => setConfigMsg(''), 3500);
    } catch {
      setConfigError('Gagal menyimpan pengaturan toko ke database. Coba kembali.');
    } finally {
      setSavingConfig(false);
    }
  };

  const handleAddMethod = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMethod.name.trim()) return;
    if (needsSeed) {
      setMethodError('Klik tombol "Inisialisasi Data Awal Toko" di bagian atas terlebih dahulu.');
      return;
    }
    setAddingMethod(true);
    setMethodError('');
    try {
      await createPaymentMethodInFirestore({ ...newMethod, isActive: true });
      setNewMethod({
        name: '',
        type: 'bank',
        supportFor: 'both',
        accountNumber: '',
        accountName: '',
      });
      await onRefresh();
    } catch {
      setMethodError('Gagal menambahkan rekening ke database. Coba kembali.');
    } finally {
      setAddingMethod(false);
    }
  };

  const handleToggleMethod = async (m: PaymentMethod) => {
    if (needsSeed) {
      setMethodError('Klik tombol "Inisialisasi Data Awal Toko" di bagian atas terlebih dahulu.');
      return;
    }
    setMethodError('');
    try {
      await updatePaymentMethodInFirestore(m.id, {
        name: m.name,
        type: m.type,
        supportFor: m.supportFor,
        accountNumber: m.accountNumber,
        accountName: m.accountName,
        isActive: !m.isActive,
      });
      await onRefresh();
    } catch {
      setMethodError('Gagal mengubah status rekening. Coba kembali.');
    }
  };

  const handleDeleteMethod = async (id: string) => {
    if (needsSeed) {
      setMethodError('Klik tombol "Inisialisasi Data Awal Toko" di bagian atas terlebih dahulu.');
      return;
    }
    setMethodError('');
    try {
      await deletePaymentMethodInFirestore(id);
      await onRefresh();
    } catch {
      setMethodError('Gagal menghapus rekening. Coba kembali.');
    }
  };

  const startEditMethod = (m: PaymentMethod) => {
    setMethodError('');
    setEditingMethodId(m.id);
    setEditingMethod({
      name: m.name,
      type: m.type,
      supportFor: m.supportFor,
      accountNumber: m.accountNumber,
    });
  };

  const handleSaveEditMethod = async (e: React.FormEvent, m: PaymentMethod) => {
    e.preventDefault();
    if (!editingMethod.name.trim()) return;
    if (needsSeed) {
      setMethodError('Klik tombol "Inisialisasi Data Awal Toko" di bagian atas terlebih dahulu.');
      return;
    }
    setSavingMethod(true);
    setMethodError('');
    try {
      await updatePaymentMethodInFirestore(m.id, {
        ...editingMethod,
        accountName: m.accountName,
        isActive: m.isActive,
      });
      setEditingMethodId(null);
      await onRefresh();
    } catch {
      setMethodError('Gagal menyimpan perubahan rekening. Coba kembali.');
    } finally {
      setSavingMethod(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Store & WhatsApp Config */}
      <form
        onSubmit={handleSaveConfig}
        className="bg-[#231059]/90 border border-purple-400/30 rounded-xl p-5 sm:p-6 space-y-5 shadow"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-purple-400/20">
          <div>
            <h2 className="text-lg font-extrabold text-white">Pengaturan Toko & WhatsApp</h2>
            <p className="text-xs text-purple-200/80 mt-0.5">
              Nomor WhatsApp di bawah menjadi tujuan utama seluruh transaksi Topup dan Bongkar.
            </p>
          </div>
          <button
            type="submit"
            disabled={savingConfig}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs sm:text-sm font-extrabold text-slate-950 bg-gradient-to-b from-[#2AF090] to-[#07B25E] hover:from-[#48F5A0] hover:to-[#0AC96B] disabled:opacity-60 rounded-lg border-b-2 border-emerald-800 cursor-pointer shrink-0 whitespace-nowrap"
          >
            {configMsg ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
            <span>{savingConfig ? 'Menyimpan...' : 'Simpan Pengaturan'}</span>
          </button>
        </div>

        {configMsg && (
          <div className="p-3 text-xs sm:text-sm font-semibold text-emerald-200 bg-emerald-500/15 border border-emerald-400/35 rounded-lg">
            {configMsg}
          </div>
        )}
        {configError && (
          <div
            role="alert"
            className="p-3 text-xs sm:text-sm font-semibold text-rose-200 bg-rose-500/15 border border-rose-400/35 rounded-lg"
          >
            {configError}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-purple-100 mb-1">Nama Toko</label>
            <input
              type="text"
              required
              value={form.storeName}
              onChange={(e) => setForm({ ...form, storeName: e.target.value })}
              className={inputCls}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-purple-100 mb-1">
              Nomor WhatsApp Admin (Format 628xxx)
            </label>
            <input
              type="text"
              required
              value={form.whatsappNumber}
              onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
              placeholder="6281234567890"
              className={`${inputCls} font-mono`}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-purple-100 mb-1">
              Jam Operasional
            </label>
            <input
              type="text"
              value={form.operationalHours}
              onChange={(e) => setForm({ ...form, operationalHours: e.target.value })}
              className={inputCls}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-purple-100 mb-1">
              Estimasi Kecepatan Proses
            </label>
            <input
              type="text"
              value={form.processTimeLabel}
              onChange={(e) => setForm({ ...form, processTimeLabel: e.target.value })}
              className={inputCls}
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-purple-100 mb-1">
            Judul Utama Hero
          </label>
          <input
            type="text"
            value={form.heroTitle}
            onChange={(e) => setForm({ ...form, heroTitle: e.target.value })}
            className={inputCls}
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-purple-100 mb-1">Subjudul Hero</label>
          <textarea
            rows={2}
            value={form.heroSubtitle}
            onChange={(e) => setForm({ ...form, heroSubtitle: e.target.value })}
            className={inputCls}
          />
        </div>

        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
            <label className="block text-xs font-semibold text-purple-100">
              URL Gambar Hero & Latar Tema
            </label>
            <button
              type="button"
              onClick={() =>
                setForm({
                  ...form,
                  heroImageUrl:
                    '/src/assets/images/higgs_banner_violet_theme_1797540706514.jpg',
                })
              }
              className="text-xs font-bold text-emerald-300 hover:underline cursor-pointer"
            >
              Gunakan Banner Higgs Domino Tema Violet
            </button>
          </div>
          <input
            type="text"
            value={form.heroImageUrl}
            onChange={(e) => setForm({ ...form, heroImageUrl: e.target.value })}
            className={`${inputCls} text-xs font-mono`}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-purple-100 mb-1">
              Teks Pembuka WhatsApp (Topup)
            </label>
            <input
              type="text"
              value={form.whatsappGreetingTopup}
              onChange={(e) => setForm({ ...form, whatsappGreetingTopup: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-purple-100 mb-1">
              Teks Pembuka WhatsApp (Bongkar)
            </label>
            <input
              type="text"
              value={form.whatsappGreetingBongkar}
              onChange={(e) => setForm({ ...form, whatsappGreetingBongkar: e.target.value })}
              className={inputCls}
            />
          </div>
        </div>

        <div className="pt-3 border-t border-purple-400/20 space-y-2">
          <label className="inline-flex items-center gap-2 text-sm font-semibold text-purple-100 cursor-pointer">
            <input
              type="checkbox"
              checked={form.announcementEnabled}
              onChange={(e) => setForm({ ...form, announcementEnabled: e.target.checked })}
              className="rounded border-purple-400/40 accent-emerald-400"
            />
            <span>Aktifkan Banner Pengumuman di Atas Halaman</span>
          </label>
          <input
            type="text"
            value={form.announcementText}
            onChange={(e) => setForm({ ...form, announcementText: e.target.value })}
            placeholder="Isi teks pengumuman promo atau info rate..."
            className={inputCls}
          />
        </div>
      </form>

      {/* Payment & Payout Methods */}
      <div className="bg-[#231059]/90 border border-purple-400/30 rounded-xl p-5 sm:p-6 space-y-5 shadow">
        <div>
          <h3 className="text-lg font-extrabold text-white">
            Rekening Pembayaran & Pencairan (Bank / E-Wallet)
          </h3>
          <p className="text-xs text-purple-200/80 mt-0.5">
            Daftar ini muncul sebagai pilihan pembayaran saat Topup dan bank tujuan saat Bongkar.
          </p>
        </div>

        {methodError && (
          <div
            role="alert"
            className="p-3 text-xs sm:text-sm font-semibold text-rose-200 bg-rose-500/15 border border-rose-400/35 rounded-lg"
          >
            {methodError}
          </div>
        )}

        <div className="divide-y divide-purple-400/15 border border-purple-400/25 rounded-xl overflow-hidden bg-[#180A3F]/60">
          {paymentMethods.map((m) =>
            editingMethodId === m.id ? (
              <form
                key={m.id}
                onSubmit={(e) => void handleSaveEditMethod(e, m)}
                className="p-3.5 bg-[#1D0D4A] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 items-center"
              >
                <input
                  type="text"
                  required
                  value={editingMethod.name}
                  onChange={(e) => setEditingMethod({ ...editingMethod, name: e.target.value })}
                  placeholder="Nama Bank/E-Wallet"
                  className={inputCls}
                />
                <select
                  value={editingMethod.type}
                  onChange={(e) =>
                    setEditingMethod({
                      ...editingMethod,
                      type: e.target.value as 'bank' | 'ewallet' | 'qris',
                    })
                  }
                  className={inputCls}
                >
                  <option value="bank">Bank</option>
                  <option value="ewallet">E-Wallet</option>
                  <option value="qris">QRIS</option>
                </select>
                <select
                  value={editingMethod.supportFor}
                  onChange={(e) =>
                    setEditingMethod({
                      ...editingMethod,
                      supportFor: e.target.value as 'topup' | 'bongkar' | 'both',
                    })
                  }
                  className={inputCls}
                >
                  <option value="both">Topup & Bongkar</option>
                  <option value="topup">Khusus Topup</option>
                  <option value="bongkar">Khusus Bongkar</option>
                </select>
                <input
                  type="text"
                  value={editingMethod.accountNumber}
                  onChange={(e) =>
                    setEditingMethod({ ...editingMethod, accountNumber: e.target.value })
                  }
                  placeholder="No. Rekening / HP"
                  className={`${inputCls} font-mono`}
                />
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    disabled={savingMethod}
                    className="flex-1 inline-flex items-center justify-center gap-1 px-3 py-2 text-xs font-extrabold text-slate-950 bg-gradient-to-b from-[#2AF090] to-[#07B25E] hover:from-[#48F5A0] hover:to-[#0AC96B] disabled:opacity-60 rounded-lg border-b-2 border-emerald-800 cursor-pointer whitespace-nowrap"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Simpan</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingMethodId(null)}
                    aria-label="Batal edit metode"
                    className="p-2 rounded-lg border border-purple-400/30 bg-white/10 text-purple-100 hover:bg-white/20 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </form>
            ) : (
              <div
                key={m.id}
                className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-white/5 transition-colors"
              >
                <div>
                  <p className="text-sm font-bold text-white">
                    {m.name}{' '}
                    <span className="text-xs font-normal text-purple-200/75">
                      ({m.type.toUpperCase()} ·{' '}
                      {m.supportFor === 'both' ? 'Topup & Bongkar' : m.supportFor})
                    </span>
                  </p>
                  <p className="text-xs font-mono text-emerald-300/90">{m.accountNumber}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleToggleMethod(m)}
                    className={`text-xs font-bold cursor-pointer px-2 py-1 rounded underline-offset-2 hover:underline ${
                      m.isActive ? 'text-emerald-300' : 'text-purple-300/50'
                    }`}
                  >
                    {m.isActive ? 'Aktif' : 'Nonaktif'}
                  </button>
                  <button
                    type="button"
                    onClick={() => startEditMethod(m)}
                    aria-label={`Edit ${m.name}`}
                    className="p-1.5 rounded-lg border border-purple-400/30 bg-[#180A3F] text-purple-100 hover:bg-white/15 cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeleteMethod(m.id)}
                    aria-label={`Hapus ${m.name}`}
                    className="p-1.5 rounded-lg border border-rose-400/30 bg-rose-500/10 text-rose-300 hover:bg-rose-500/25 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )
          )}
        </div>

        <form
          onSubmit={handleAddMethod}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-1"
        >
          <input
            type="text"
            required
            value={newMethod.name}
            onChange={(e) => setNewMethod({ ...newMethod, name: e.target.value })}
            placeholder="Nama Bank/E-Wallet"
            className={inputCls}
          />
          <select
            value={newMethod.type}
            onChange={(e) =>
              setNewMethod({ ...newMethod, type: e.target.value as 'bank' | 'ewallet' | 'qris' })
            }
            className={inputCls}
          >
            <option value="bank">Bank</option>
            <option value="ewallet">E-Wallet</option>
            <option value="qris">QRIS</option>
          </select>
          <select
            value={newMethod.supportFor}
            onChange={(e) =>
              setNewMethod({
                ...newMethod,
                supportFor: e.target.value as 'topup' | 'bongkar' | 'both',
              })
            }
            className={inputCls}
          >
            <option value="both">Topup & Bongkar</option>
            <option value="topup">Khusus Topup</option>
            <option value="bongkar">Khusus Bongkar</option>
          </select>
          <input
            type="text"
            value={newMethod.accountNumber}
            onChange={(e) => setNewMethod({ ...newMethod, accountNumber: e.target.value })}
            placeholder="No. Rekening / HP"
            className={`${inputCls} font-mono`}
          />
          <button
            type="submit"
            disabled={addingMethod}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-extrabold text-slate-950 bg-gradient-to-b from-[#2AF090] to-[#07B25E] hover:from-[#48F5A0] hover:to-[#0AC96B] disabled:opacity-60 rounded-lg border-b-2 border-emerald-800 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah</span>
          </button>
        </form>
      </div>

      {/* Security: Google Account Protection */}
      <div className="bg-[#231059]/90 border border-purple-400/30 rounded-xl p-5 sm:p-6 shadow flex items-start gap-3.5">
        <div className="w-10 h-10 rounded-lg bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 flex items-center justify-center shrink-0">
          <ShieldCheck className="w-5 h-5" aria-hidden="true" />
        </div>
        <div className="space-y-1 min-w-0">
          <h3 className="text-base font-extrabold text-white">Keamanan Akses Admin</h3>
          <p className="text-xs sm:text-sm text-purple-200/85 leading-relaxed">
            Panel admin dilindungi dengan autentikasi Google Sign-In. Hanya akun Google pemilik
            yang terdaftar yang dapat mengubah pengaturan, produk, harga, dan pesanan.
          </p>
          {adminEmail && (
            <p className="text-xs text-purple-100/90 pt-1">
              Akun aktif: <span className="font-mono font-bold text-emerald-300">{adminEmail}</span>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
