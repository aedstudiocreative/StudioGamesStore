import { CreditCard, MessageCircle, ShieldCheck } from 'lucide-react';
import type { PaymentMethod, StoreConfig } from '../types/store';

interface TrustSectionProps {
  config: StoreConfig;
  paymentMethods: PaymentMethod[];
}

export function TrustSection({ config, paymentMethods }: TrustSectionProps) {
  const activeMethods = paymentMethods.filter((m) => m.isActive);

  return (
    <section id="cara-transaksi" className="max-w-4xl mx-auto px-3 sm:px-5 py-3.5 space-y-3">
      {/* Compact Header */}
      <div className="bg-gradient-to-r from-[#452194] to-[#2B8FE3] border border-purple-300/30 text-white rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shadow-lg">
        <div>
          <h1 className="text-base sm:text-lg font-extrabold tracking-wide text-white">
            Panduan Transaksi & Informasi Toko
          </h1>
          <p className="text-xs text-purple-100 mt-0.5">
            {config.trustBadgeText} · {config.operationalHours}
          </p>
        </div>
        <a
          href={`https://wa.me/${config.whatsappNumber}?text=${encodeURIComponent(
            `Halo Admin ${config.storeName}, saya ingin bertanya mengenai transaksi Topup / Bongkar.`
          )}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs sm:text-sm font-extrabold text-slate-950 bg-gradient-to-b from-[#2AF090] to-[#07B25E] hover:from-[#48F5A0] hover:to-[#0AC96B] rounded-xl border-b-2 border-emerald-800 transition-colors whitespace-nowrap shrink-0"
        >
          <MessageCircle className="w-4 h-4" aria-hidden="true" />
          <span>Hubungi Admin WhatsApp</span>
        </a>
      </div>

      {/* 3-Step Guide in Lavender Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="p-3.5 rounded-xl bg-gradient-to-b from-[#EDEBF9] to-[#DFDBF4] text-[#351471] border border-white/80 shadow">
          <p className="text-[11px] font-mono font-extrabold text-[#9B1887]">01.</p>
          <h2 className="mt-1 text-sm font-extrabold">Isi User ID & Rekening</h2>
          <p className="mt-1 text-xs text-[#4B2E94] leading-relaxed">
            Masukkan User ID tujuan untuk Topup, atau User ID pengirim beserta rekening bank /
            e-wallet Anda untuk Bongkar.
          </p>
        </div>

        <div className="p-3.5 rounded-xl bg-gradient-to-b from-[#EDEBF9] to-[#DFDBF4] text-[#351471] border border-white/80 shadow">
          <p className="text-[11px] font-mono font-extrabold text-[#9B1887]">02.</p>
          <h2 className="mt-1 text-sm font-extrabold">Pilih Nominal & Bayar</h2>
          <p className="mt-1 text-xs text-[#4B2E94] leading-relaxed">
            Pilih kartu nominal koin, diamond, atau voucher game lalu pilih metode pembayaran atau
            pencairan dana.
          </p>
        </div>

        <div className="p-3.5 rounded-xl bg-gradient-to-b from-[#EDEBF9] to-[#DFDBF4] text-[#351471] border border-white/80 shadow">
          <p className="text-[11px] font-mono font-extrabold text-[#9B1887]">03.</p>
          <h2 className="mt-1 text-sm font-extrabold">Kirim Pesan & Selesai</h2>
          <p className="mt-1 text-xs text-[#4B2E94] leading-relaxed">
            Tekan tombol WhatsApp untuk kirim rincian otomatis. Admin memproses transaksi dalam{' '}
            {config.processTimeLabel}.
          </p>
        </div>
      </div>

      {/* Supported Payment & Payout Methods */}
      <div className="bg-[#231059]/90 border border-purple-400/30 rounded-xl p-4">
        <div className="flex items-center gap-2 mb-3">
          <CreditCard className="w-4 h-4 text-emerald-300" aria-hidden="true" />
          <h3 className="text-sm font-extrabold text-white">
            Metode Pembayaran & Pencairan Didukung
          </h3>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
          {activeMethods.map((method) => (
            <div
              key={method.id}
              className="px-3 py-2 rounded-lg border border-purple-400/25 bg-[#180A3F] flex items-center justify-between gap-2"
            >
              <span className="text-xs font-bold text-white truncate">{method.name}</span>
              <span className="text-[10px] font-bold text-emerald-300 uppercase shrink-0">
                {method.supportFor === 'both'
                  ? 'Topup / Bongkar'
                  : method.supportFor === 'topup'
                    ? 'Topup'
                    : 'Bongkar'}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Testimonials */}
      {config.testimonials.length > 0 && (
        <div className="bg-[#231059]/90 border border-purple-400/30 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-3">
            <ShieldCheck className="w-4 h-4 text-emerald-300" aria-hidden="true" />
            <h3 className="text-sm font-extrabold text-white">Ulasan Pelanggan Terverifikasi</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {config.testimonials.map((t) => (
              <blockquote
                key={t.id}
                className="p-3 rounded-lg border border-purple-400/25 bg-[#180A3F] flex flex-col justify-between"
              >
                <p className="text-xs text-purple-100 leading-relaxed">“{t.quote}”</p>
                <footer className="mt-2 pt-2 border-t border-purple-400/20">
                  <p className="text-xs font-bold text-white">{t.customerName}</p>
                  <p className="text-[10px] text-purple-300/80">
                    {t.serviceLabel} · {t.dateLabel}
                  </p>
                </footer>
              </blockquote>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
