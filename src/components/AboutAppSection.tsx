import { Clock, CreditCard, Info, MessageCircle, ShieldCheck, Smartphone, Zap } from 'lucide-react';
import type { PaymentMethod, StoreConfig } from '../types/store';
import { buildDirectWhatsappUrl } from '../utils/format';

interface AboutAppSectionProps {
  config: StoreConfig;
  paymentMethods: PaymentMethod[];
}

export function AboutAppSection({ config, paymentMethods }: AboutAppSectionProps) {
  const activeMethodsCount = paymentMethods.filter((m) => m.isActive).length;
  const directWaUrl = buildDirectWhatsappUrl(
    config.whatsappNumber,
    `Halo Admin ${config.storeName}, saya ingin bertanya mengenai informasi aplikasi dan layanan Topup / Bongkar.`
  );

  return (
    <section id="tentang-aplikasi" className="max-w-4xl mx-auto px-3 sm:px-5 py-3.5 space-y-3">
      {/* Compact Header Banner */}
      <div className="bg-gradient-to-r from-[#452194] via-[#3A1E8A] to-[#2B8FE3] border border-purple-300/30 text-white rounded-xl px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-lg">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
            <Info className="w-4 h-4 text-emerald-300" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-extrabold tracking-wide text-white">
              Tentang Aplikasi {config.storeName}
            </h1>
            <p className="text-xs text-purple-100 mt-0.5">{config.tagline}</p>
          </div>
        </div>

        <a
          href={directWaUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-extrabold text-slate-950 bg-gradient-to-b from-[#2AF090] to-[#07B25E] hover:from-[#48F5A0] hover:to-[#0AC96B] rounded-lg border-b-2 border-emerald-800 transition-colors whitespace-nowrap shrink-0"
        >
          <MessageCircle className="w-4 h-4" aria-hidden="true" />
          <span>Hubungi Admin Resmi</span>
        </a>
      </div>

      {/* Ringkasan Aplikasi & Highlight Cepat */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="p-3.5 rounded-xl bg-gradient-to-b from-[#EDEBF9] to-[#DFDBF4] text-[#351471] border border-white/80 shadow">
          <div className="flex items-center gap-1.5 text-[#9B1887]">
            <Zap className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="text-[11px] font-extrabold uppercase tracking-wider">Kecepatan</span>
          </div>
          <p className="mt-1 text-base font-extrabold text-[#2A0E5C]">{config.processTimeLabel}</p>
          <p className="mt-0.5 text-xs text-[#4B2E94] leading-snug">
            Estimasi penyelesaian Topup dan pencairan Bongkar setelah konfirmasi.
          </p>
        </div>

        <div className="p-3.5 rounded-xl bg-gradient-to-b from-[#EDEBF9] to-[#DFDBF4] text-[#351471] border border-white/80 shadow">
          <div className="flex items-center gap-1.5 text-[#9B1887]">
            <Clock className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="text-[11px] font-extrabold uppercase tracking-wider">Jam Layanan</span>
          </div>
          <p className="mt-1 text-base font-extrabold text-[#2A0E5C]">{config.operationalHours}</p>
          <p className="mt-0.5 text-xs text-[#4B2E94] leading-snug">
            Admin aktif setiap hari memproses pesanan masuk via WhatsApp.
          </p>
        </div>

        <div className="p-3.5 rounded-xl bg-gradient-to-b from-[#EDEBF9] to-[#DFDBF4] text-[#351471] border border-white/80 shadow">
          <div className="flex items-center gap-1.5 text-[#9B1887]">
            <CreditCard className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="text-[11px] font-extrabold uppercase tracking-wider">Channel Aktif</span>
          </div>
          <p className="mt-1 text-base font-extrabold text-[#2A0E5C]">
            {activeMethodsCount} Metode Tersedia
          </p>
          <p className="mt-0.5 text-xs text-[#4B2E94] leading-snug">
            Transfer bank lokal, e-wallet populer, dan pembayaran QRIS instan.
          </p>
        </div>
      </div>

      {/* Deskripsi & Fitur Aplikasi */}
      <div className="bg-[#231059]/90 border border-purple-400/30 rounded-xl p-4 space-y-3">
        <div className="flex items-center gap-2">
          <Smartphone className="w-4 h-4 text-emerald-300" aria-hidden="true" />
          <h2 className="text-sm font-extrabold text-white">Fungsi & Keunggulan Aplikasi</h2>
        </div>

        <p className="text-xs sm:text-sm text-purple-100 leading-relaxed">{config.heroSubtitle}</p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div className="p-3 rounded-lg border border-purple-400/25 bg-[#180A3F]">
            <h3 className="text-xs sm:text-sm font-bold text-emerald-300">
              Katalog Topup Terintegrasi
            </h3>
            <p className="mt-1 text-xs text-purple-100/90 leading-relaxed">
              Pilih game dan nominal koin, chip, atau diamond dengan harga transparan dan format
              pesan WhatsApp otomatis.
            </p>
          </div>
          <div className="p-3 rounded-lg border border-purple-400/25 bg-[#180A3F]">
            <h3 className="text-xs sm:text-sm font-bold text-emerald-300">
              Bongkar Saldo & Chip Aman
            </h3>
            <p className="mt-1 text-xs text-purple-100/90 leading-relaxed">
              Tukar kembali chip atau koin game menjadi saldo rekening bank atau e-wallet Anda
              dengan rincian tercatat rapi.
            </p>
          </div>
        </div>
      </div>

      {/* Jaminan Kepercayaan & Lokasi */}
      <div className="bg-[#231059]/90 border border-purple-400/30 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="text-xs sm:text-sm font-extrabold text-white">{config.trustBadgeText}</p>
          </div>
        </div>
        <span className="text-[11px] font-bold text-emerald-300 bg-emerald-500/15 border border-emerald-400/30 px-2.5 py-1 rounded-lg whitespace-nowrap shrink-0">
          {config.storeName} Official Store
        </span>
      </div>
    </section>
  );
}
