import { Lock, MessageCircle, ShieldCheck, UserCheck } from 'lucide-react';
import type { StoreConfig } from '../types/store';
import { buildDirectWhatsappUrl } from '../utils/format';

interface PrivacyPolicySectionProps {
  config: StoreConfig;
}

export function PrivacyPolicySection({ config }: PrivacyPolicySectionProps) {
  const directWaUrl = buildDirectWhatsappUrl(
    config.whatsappNumber,
    `Halo Admin ${config.storeName}, saya ingin bertanya mengenai Kebijakan Layanan & Privasi.`
  );

  return (
    <section id="kebijakan-privasi" className="max-w-4xl mx-auto px-3 sm:px-5 py-3.5 space-y-3">
      {/* Compact Header Banner */}
      <div className="bg-gradient-to-r from-[#452194] via-[#3A1E8A] to-[#2B8FE3] border border-purple-300/30 text-white rounded-xl px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-lg">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-4 h-4 text-emerald-300" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-extrabold tracking-wide text-white">
              Kebijakan & Privasi {config.storeName}
            </h1>
            <p className="text-xs text-purple-100 mt-0.5">
              Perlindungan data transaksi, transparansi layanan, dan keamanan pengguna.
            </p>
          </div>
        </div>

        <a
          href={directWaUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-extrabold text-slate-950 bg-gradient-to-b from-[#2AF090] to-[#07B25E] hover:from-[#48F5A0] hover:to-[#0AC96B] rounded-lg border-b-2 border-emerald-800 transition-colors whitespace-nowrap shrink-0"
        >
          <MessageCircle className="w-4 h-4" aria-hidden="true" />
          <span>Hubungi Admin</span>
        </a>
      </div>

      {/* 3 Core Principles in Lavender Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="p-3.5 rounded-xl bg-gradient-to-b from-[#EDEBF9] to-[#DFDBF4] text-[#351471] border border-white/80 shadow">
          <div className="flex items-center gap-1.5 text-[#9B1887]">
            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="text-[11px] font-extrabold uppercase tracking-wider">Kerahasiaan Data</span>
          </div>
          <h2 className="mt-1.5 text-sm font-extrabold">Hanya untuk Proses Order</h2>
          <p className="mt-1 text-xs text-[#4B2E94] leading-snug">
            User ID, nickname, dan rekening pencairan hanya dipakai memproses order via WhatsApp
            resmi.
          </p>
        </div>

        <div className="p-3.5 rounded-xl bg-gradient-to-b from-[#EDEBF9] to-[#DFDBF4] text-[#351471] border border-white/80 shadow">
          <div className="flex items-center gap-1.5 text-[#9B1887]">
            <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="text-[11px] font-extrabold uppercase tracking-wider">Tanpa Pihak Ketiga</span>
          </div>
          <h2 className="mt-1.5 text-sm font-extrabold">Tidak Dijual atau Disebar</h2>
          <p className="mt-1 text-xs text-[#4B2E94] leading-snug">
            {config.storeName} tidak pernah membagikan atau menjual data transaksi kepada pihak lain.
          </p>
        </div>

        <div className="p-3.5 rounded-xl bg-gradient-to-b from-[#EDEBF9] to-[#DFDBF4] text-[#351471] border border-white/80 shadow">
          <div className="flex items-center gap-1.5 text-[#9B1887]">
            <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="text-[11px] font-extrabold uppercase tracking-wider">Riwayat Lokal</span>
          </div>
          <h2 className="mt-1.5 text-sm font-extrabold">Kendali Penuh Pengguna</h2>
          <p className="mt-1 text-xs text-[#4B2E94] leading-snug">
            Riwayat tersimpan lokal di perangkat Anda dan dapat dihapus kapan saja melalui tab
            Riwayat.
          </p>
        </div>
      </div>

      {/* Detailed Policy Clauses */}
      <div className="bg-[#231059]/90 border border-purple-400/30 rounded-xl p-4 space-y-2.5">
        <h2 className="text-sm font-extrabold text-white">Ketentuan Layanan & Privasi</h2>

        <div className="space-y-2 text-xs text-purple-100/90 leading-relaxed">
          <div className="p-3 rounded-lg border border-purple-400/25 bg-[#180A3F]">
            <p className="font-bold text-emerald-300">1. Data yang Dikumpulkan</p>
            <p className="mt-0.5">
              Sistem mencatat ID game, nominal produk, metode pembayaran/pencairan, serta rekening
              tujuan (khusus Bongkar) agar admin dapat memproses transaksi secara akurat.
            </p>
          </div>

          <div className="p-3 rounded-lg border border-purple-400/25 bg-[#180A3F]">
            <p className="font-bold text-emerald-300">2. Verifikasi & Keamanan Transaksi</p>
            <p className="mt-0.5">
              Konfirmasi dilakukan langsung melalui WhatsApp resmi {config.storeName}. Periksa
              kembali User ID sebelum mengirim pesanan karena kesalahan input ID tidak dapat
              dibatalkan setelah diproses.
            </p>
          </div>

          <div className="p-3 rounded-lg border border-purple-400/25 bg-[#180A3F]">
            <p className="font-bold text-emerald-300">3. Perubahan Kebijakan</p>
            <p className="mt-0.5">
              {config.storeName} dapat memperbarui ketentuan ini mengikuti perkembangan sistem dan
              standar operasional toko.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
