import { ArrowLeft, Lock, LogOut, ShieldAlert } from 'lucide-react';
import { useState } from 'react';
import { signInWithPopup, signOut } from 'firebase/auth';
import { auth, googleProvider } from '../../lib/firebase';

interface AdminAuthViewProps {
  themeBgUrl?: string;
  storeName?: string;
  unauthorizedEmail?: string | null;
  onBackToStore: () => void;
}

const DEFAULT_BG_URL = '/src/assets/images/higgs_banner_violet_theme_1797540706514.jpg';

export function AdminAuthView({
  themeBgUrl,
  storeName = 'Studio Games Store',
  unauthorizedEmail,
  onBackToStore,
}: AdminAuthViewProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleGoogleSignIn = async () => {
    setError('');
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code ?? '')
          : '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setError('Login Google dibatalkan.');
      } else if (code === 'auth/popup-blocked') {
        setError('Popup login diblokir browser. Izinkan popup lalu coba lagi.');
      } else if (code === 'auth/unauthorized-domain') {
        setError(
          'Domain ini belum diizinkan di Firebase Authentication. Tambahkan domain ini pada Authorized Domains.'
        );
      } else {
        setError('Gagal masuk dengan Google. Silakan coba kembali.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSwitchAccount = async () => {
    setError('');
    setLoading(true);
    try {
      await signOut(auth);
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code ?? '')
          : '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setError('Login Google dibatalkan.');
      } else if (code === 'auth/unauthorized-domain') {
        setError(
          'Domain ini belum diizinkan di Firebase Authentication. Tambahkan domain ini pada Authorized Domains.'
        );
      } else {
        setError('Gagal mengganti akun Google. Silakan coba lagi.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    setError('');
    await signOut(auth);
  };

  return (
    <div className="min-h-screen bg-[#291463] text-slate-100 flex flex-col justify-center px-4 py-10 relative overflow-x-clip">
      {/* Ambient violet background matching storefront */}
      <div className="fixed inset-0 z-0 pointer-events-none" aria-hidden="true">
        <img
          src={themeBgUrl || DEFAULT_BG_URL}
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover opacity-25 blur-[2px] scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#3A1C86]/82 via-[#2B1369]/90 to-[#1D0B4B]/96" />
      </div>

      <div className="relative z-10 max-w-md w-full mx-auto">
        <button
          type="button"
          onClick={onBackToStore}
          className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-purple-200 hover:text-emerald-300 transition-colors mb-5 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Kembali ke Halaman Toko</span>
        </button>

        <div className="bg-[#231059]/92 backdrop-blur-md border border-purple-400/30 rounded-2xl p-6 sm:p-7 shadow-2xl">
          <div className="flex items-center gap-3.5 pb-5 border-b border-purple-400/20">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#5329B0] to-[#2B8FE3] border border-purple-300/35 text-emerald-300 flex items-center justify-center shrink-0 shadow">
              {unauthorizedEmail ? (
                <ShieldAlert className="w-5 h-5 text-amber-300" />
              ) : (
                <Lock className="w-5 h-5" />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-emerald-300 tracking-wide truncate">
                {storeName}
              </p>
              <h1 className="text-lg sm:text-xl font-extrabold text-white tracking-tight">
                {unauthorizedEmail ? 'Akses Admin Ditolak' : 'Masuk Panel Admin'}
              </h1>
              <p className="text-xs text-purple-200/80 mt-0.5">
                {unauthorizedEmail
                  ? 'Akun Google ini tidak terdaftar sebagai admin'
                  : 'Kelola produk, kategori, harga, dan pesanan secara permanen'}
              </p>
            </div>
          </div>

          <div className="mt-5 space-y-4">
            {unauthorizedEmail ? (
              <>
                <div className="p-3.5 rounded-xl bg-amber-500/15 border border-amber-400/35 text-xs text-amber-100 leading-relaxed space-y-1">
                  <p>
                    Anda saat ini masuk sebagai{' '}
                    <span className="font-mono font-bold text-white">{unauthorizedEmail}</span>.
                  </p>
                  <p>Silakan gunakan akun Google admin pemilik toko untuk mengakses panel ini.</p>
                </div>

                {error && (
                  <p
                    role="alert"
                    className="p-3 text-xs sm:text-sm font-semibold text-rose-200 bg-rose-500/15 border border-rose-400/35 rounded-lg"
                  >
                    {error}
                  </p>
                )}

                <button
                  type="button"
                  disabled={loading}
                  onClick={() => void handleSwitchAccount()}
                  className="w-full py-2.5 px-4 text-sm font-extrabold text-slate-950 bg-gradient-to-b from-[#2AF090] to-[#07B25E] hover:from-[#48F5A0] hover:to-[#0AC96B] disabled:opacity-60 rounded-lg border-b-2 border-emerald-800 transition-colors cursor-pointer"
                >
                  {loading ? 'Membuka Google...' : 'Ganti Akun Google'}
                </button>

                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-bold text-rose-200 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-400/30 rounded-lg transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Keluar</span>
                </button>
              </>
            ) : (
              <>
                <p className="text-xs sm:text-sm text-purple-100/90 leading-relaxed">
                  Masuk menggunakan akun Google admin pemilik toko. Semua perubahan pengaturan,
                  produk, gambar, dan harga tersimpan permanen di cloud database.
                </p>

                {error && (
                  <p
                    role="alert"
                    className="p-3 text-xs sm:text-sm font-semibold text-rose-200 bg-rose-500/15 border border-rose-400/35 rounded-lg"
                  >
                    {error}
                  </p>
                )}

                <button
                  type="button"
                  disabled={loading}
                  onClick={() => void handleGoogleSignIn()}
                  className="w-full py-2.5 px-4 text-sm font-extrabold text-slate-950 bg-gradient-to-b from-[#2AF090] to-[#07B25E] hover:from-[#48F5A0] hover:to-[#0AC96B] disabled:opacity-60 rounded-lg border-b-2 border-emerald-800 transition-colors cursor-pointer"
                >
                  {loading ? 'Menghubungkan ke Google...' : 'Masuk dengan Google'}
                </button>
              </>
            )}
          </div>
        </div>

        <p className="mt-5 text-center text-[11px] font-semibold text-purple-200/70 tracking-wide">
          @ {new Date().getFullYear()} | Aed Studio Creative
        </p>
      </div>
    </div>
  );
}
