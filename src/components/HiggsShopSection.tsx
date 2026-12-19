import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  HelpCircle,
  MessageCircle,
  Minus,
  Package,
  Pencil,
  Plus,
  Search,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { createOrderInFirestore } from '../lib/storeFirestore';
import type {
  Category,
  PaymentMethod,
  Product,
  ServiceType,
  StoreConfig,
  WhatsappOrder,
} from '../types/store';
import {
  buildDirectWhatsappUrl,
  formatIDR,
  resolveProductImageUrl,
  sanitizeSafeUrl,
} from '../utils/format';
import { saveOrderToHistory } from '../utils/orderHistory';
import type { StoreTab } from './BottomNav';

interface HiggsShopSectionProps {
  activeService: ServiceType;
  onSelectTab: (tab: StoreTab) => void;
  config: StoreConfig;
  categories: Category[];
  products: Product[];
  paymentMethods: PaymentMethod[];
}

function formatCompactRp(amount: number): string {
  if (amount >= 1000 && amount % 1000 === 0) {
    return `Rp ${amount / 1000}K`;
  }
  return formatIDR(amount);
}

export function HiggsShopSection({
  activeService,
  onSelectTab,
  config,
  categories,
  products,
  paymentMethods,
}: HiggsShopSectionProps) {
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedProductId, setSelectedProductId] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(1);
  const [gameId, setGameId] = useState<string>('');
  const [nickname, setNickname] = useState<string>('');
  const [selectedMethod, setSelectedMethod] = useState<string>('');
  const [accountNumber, setAccountNumber] = useState<string>('');
  const [accountName, setAccountName] = useState<string>('');
  const [customerWhatsapp, setCustomerWhatsapp] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [showOptionalFields, setShowOptionalFields] = useState<boolean>(false);
  const [showIdHelp, setShowIdHelp] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [heroImgFailed, setHeroImgFailed] = useState<boolean>(false);
  const [completedResult, setCompletedResult] = useState<{
    order: WhatsappOrder;
    whatsappUrl: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  const activeCategories = useMemo(() => {
    return categories.filter(
      (cat) => cat.isActive && (cat.type === 'both' || cat.type === activeService)
    );
  }, [categories, activeService]);

  const effectiveCategoryId = useMemo(() => {
    if (selectedCategoryId === 'all') return 'all';
    return activeCategories.some((c) => c.id === selectedCategoryId) ? selectedCategoryId : 'all';
  }, [activeCategories, selectedCategoryId]);

  const categoryMap = useMemo(() => {
    const map = new Map<string, Category>();
    for (const c of categories) map.set(c.id, c);
    return map;
  }, [categories]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (!p.isActive) return false;
      if (p.serviceType !== activeService) return false;
      if (effectiveCategoryId !== 'all' && p.categoryId !== effectiveCategoryId) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.gameOrBrand.toLowerCase().includes(q) ||
        p.unitLabel.toLowerCase().includes(q)
      );
    });
  }, [products, activeService, effectiveCategoryId, searchQuery]);

  const selectedProduct = useMemo(() => {
    return (
      filteredProducts.find((p) => p.id === selectedProductId) ??
      products.find(
        (p) => p.isActive && p.serviceType === activeService && p.id === selectedProductId
      ) ??
      filteredProducts[0] ??
      null
    );
  }, [filteredProducts, products, activeService, selectedProductId]);

  const availableMethods = useMemo(() => {
    return paymentMethods.filter(
      (m) => m.isActive && (m.supportFor === 'both' || m.supportFor === activeService)
    );
  }, [paymentMethods, activeService]);

  useEffect(() => {
    setSelectedCategoryId('all');
    setSearchQuery('');
    setErrorMsg('');
    setCompletedResult(null);
    const firstProd = products.find((p) => p.isActive && p.serviceType === activeService);
    setSelectedProductId(firstProd?.id ?? '');
    setQuantity(firstProd?.minOrder ?? 1);
    const firstMethod = paymentMethods.find(
      (m) => m.isActive && (m.supportFor === 'both' || m.supportFor === activeService)
    );
    setSelectedMethod(firstMethod?.name ?? '');
  }, [activeService, products, paymentMethods]);

  const handleSelectProduct = (product: Product) => {
    setSelectedProductId(product.id);
    setQuantity((prev) =>
      Math.max(product.minOrder, Math.min(product.maxOrder, prev || product.minOrder))
    );
    setCompletedResult(null);
    setErrorMsg('');
  };

  const handleStepQuantity = (delta: number) => {
    if (!selectedProduct) return;
    setQuantity((prev) =>
      Math.max(selectedProduct.minOrder, Math.min(selectedProduct.maxOrder, prev + delta))
    );
  };

  const isTopup = activeService === 'topup';
  const totalAmount = selectedProduct ? selectedProduct.price * quantity : 0;
  const activePaymentObj = availableMethods.find((m) => m.name === selectedMethod);
  const heroImg = sanitizeSafeUrl(config.heroImageUrl);
  const directWaUrl = buildDirectWhatsappUrl(
    config.whatsappNumber,
    `Halo Admin ${config.storeName}, saya ingin bertanya mengenai layanan Topup & Bongkar.`
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!selectedProduct) {
      setErrorMsg('Silakan pilih produk atau nominal terlebih dahulu.');
      return;
    }
    if (selectedProduct.requiresGameId && !gameId.trim()) {
      setErrorMsg(
        isTopup ? 'Masukkan User ID tujuan terlebih dahulu.' : 'Masukkan User ID pengirim koin.'
      );
      return;
    }
    if (!selectedMethod) {
      setErrorMsg('Pilih metode pembayaran atau tujuan pencairan.');
      return;
    }
    if (!isTopup && (!accountNumber.trim() || !accountName.trim())) {
      setErrorMsg('Untuk Bongkar, nomor rekening/e-wallet dan atas nama penerima wajib diisi.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await createOrderInFirestore(config, categories, selectedProduct, {
        quantity,
        gameId: gameId.trim(),
        nickname: nickname.trim(),
        paymentOrPayoutMethod: selectedMethod,
        accountNumber: accountNumber.trim(),
        accountName: accountName.trim(),
        customerWhatsapp: customerWhatsapp.trim(),
        notes: notes.trim(),
      });

      saveOrderToHistory(result.order, result.whatsappUrl);
      setCompletedResult({
        order: result.order,
        whatsappUrl: result.whatsappUrl,
      });

      const summaryEl = document.getElementById('ringkasan-order');
      if (summaryEl) {
        summaryEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    } catch (err) {
      const msg =
        err instanceof Error && !err.message.startsWith('{')
          ? err.message
          : 'Gagal menyiapkan pesanan WhatsApp. Silakan coba kembali.';
      setErrorMsg(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopySummary = async () => {
    if (!completedResult) return;
    const { order } = completedResult;
    const summaryText = [
      `Kode Order: ${order.orderCode}`,
      `Layanan: ${order.serviceType === 'topup' ? 'TOPUP' : 'BONGKAR'}`,
      `Produk: ${order.productName} (${order.quantity}x)`,
      `Total: ${formatIDR(order.totalAmount)}`,
      order.gameId ? `User ID: ${order.gameId}` : '',
      order.nickname ? `Nickname: ${order.nickname}` : '',
      `Metode: ${order.paymentOrPayoutMethod}`,
      order.accountNumber ? `Rekening/HP: ${order.accountNumber} (${order.accountName})` : '',
    ]
      .filter(Boolean)
      .join('\n');

    try {
      await navigator.clipboard.writeText(summaryText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <div className="w-full">
      {/* TOPBOS HERO ZONE: Cyan-Violet Banner + Slanted Tab Strip */}
      <div className="relative overflow-hidden bg-gradient-to-br from-[#2B8FE3] via-[#5346D9] to-[#4E22A6]">
        {heroImg && !heroImgFailed ? (
          <img
            src={heroImg}
            alt={`${config.storeName} — Toko Topup & Bongkar`}
            referrerPolicy="no-referrer"
            onError={() => setHeroImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover opacity-50"
          />
        ) : null}
        <div className="absolute inset-0 bg-gradient-to-r from-[#2D146B]/85 via-[#324AB2]/60 to-[#4E22A6]/45" />

        <div className="relative z-10 max-w-4xl mx-auto px-3 pt-2.5 pb-6 sm:pb-7">
          {/* Iconic Slanted Skewed Navigation Strip (Topup / Bongkar / Panduan / Chat WA) */}
          <div className="max-w-lg mx-auto bg-[#231059]/85 backdrop-blur border border-purple-300/25 rounded-md p-1 grid grid-cols-4 gap-1 shadow-lg">
            <button
              type="button"
              onClick={() => onSelectTab('topup')}
              className={`topbos-skew py-1 px-2 text-xs font-bold rounded transition-all cursor-pointer ${
                isTopup
                  ? 'bg-gradient-to-r from-[#2CF092] to-[#0CB766] text-slate-950 shadow'
                  : 'text-purple-100 hover:bg-white/10'
              }`}
            >
              <span className="topbos-unskew block whitespace-nowrap truncate">Topup</span>
            </button>

            <button
              type="button"
              onClick={() => onSelectTab('bongkar')}
              className={`topbos-skew py-1 px-2 text-xs font-bold rounded transition-all cursor-pointer ${
                !isTopup
                  ? 'bg-gradient-to-r from-[#2CF092] to-[#0CB766] text-slate-950 shadow'
                  : 'text-purple-100 hover:bg-white/10'
              }`}
            >
              <span className="topbos-unskew block whitespace-nowrap truncate">Bongkar</span>
            </button>

            <button
              type="button"
              onClick={() => onSelectTab('panduan')}
              className="topbos-skew py-1 px-2 text-xs font-bold rounded text-purple-100 hover:bg-white/10 transition-all cursor-pointer"
            >
              <span className="topbos-unskew block whitespace-nowrap truncate">Panduan</span>
            </button>

            <a
              href={directWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="topbos-skew py-1 px-2 text-xs font-bold rounded text-purple-100 hover:bg-white/10 transition-all text-center"
            >
              <span className="topbos-unskew block whitespace-nowrap truncate">Chat WA</span>
            </a>
          </div>

          {/* Promo Key Visual & Recolored Banner Showcase */}
          <div className="mt-3 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
            <div className="space-y-1">
              <div className="inline-block topbos-skew bg-gradient-to-r from-pink-500 via-rose-500 to-amber-400 px-2.5 py-0.5 rounded shadow-md">
                <span className="topbos-unskew block text-[11px] font-extrabold text-white tracking-wide">
                  {isTopup ? 'Promo Top Up Resmi' : 'Rate Bongkar Tinggi'}
                </span>
              </div>
              <h1 className="text-lg sm:text-2xl font-extrabold text-white drop-shadow [text-wrap:balance]">
                {config.storeName} · {isTopup ? 'Topup Cepat' : 'Bongkar Instan'}
              </h1>
              <p className="text-[11px] sm:text-xs text-cyan-100 font-medium">
                {config.trustBadgeText} · Proses {config.processTimeLabel} · {config.operationalHours}
              </p>
            </div>

            {heroImg && !heroImgFailed ? (
              <div className="w-full sm:w-60 aspect-[16/9] rounded-lg overflow-hidden border border-cyan-300/55 shadow-[0_8px_20px_rgba(0,0,0,0.45)] shrink-0 bg-[#231059]">
                <img
                  src={heroImg}
                  alt={config.storeName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-center"
                />
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {/* FORM WRAPPER */}
      <form onSubmit={handleSubmit}>
        {/* LIGHT LAVENDER ANGLED ACCOUNT SECTION (Matches "AKUN HGI" notch card) */}
        <div className="-mt-4 relative z-20 topbos-notch-top bg-gradient-to-b from-[#EDEBF9] to-[#E1DDF4] text-[#351471] pt-5 pb-4 px-3 shadow-md">
          <div className="max-w-3xl mx-auto">
            <div className="text-center">
              <h2 className="text-base sm:text-lg font-extrabold tracking-tight text-[#351471] uppercase">
                {isTopup ? 'AKUN TUJUAN TOPUP' : 'AKUN & REKENING BONGKAR'}
              </h2>
            </div>

            {/* Chamfered White User ID Input Box */}
            <div className="mt-2.5 max-w-xl mx-auto">
              <div className="topbos-chamfer-box bg-white border-2 border-purple-200/90 shadow-[0_4px_14px_rgba(53,20,113,0.1)] px-3 py-1.5 flex items-center gap-2.5">
                <Pencil className="w-4 h-4 text-[#6938DB] shrink-0" aria-hidden="true" />
                <input
                  id="shop-game-id"
                  type="text"
                  value={gameId}
                  onChange={(e) => setGameId(e.target.value)}
                  placeholder={
                    isTopup
                      ? 'Masukkan User ID'
                      : 'Masukkan User ID Pengirim'
                  }
                  className="w-full py-1 text-sm font-bold text-[#351471] placeholder:text-slate-400 bg-transparent focus:outline-none font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowIdHelp((prev) => !prev)}
                  aria-label="Cara menemukan User ID"
                  className="w-7 h-7 rounded-full bg-gradient-to-b from-[#2CE88D] to-[#05A859] text-white flex items-center justify-center shrink-0 shadow cursor-pointer"
                >
                  <HelpCircle className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              {showIdHelp && (
                <p className="mt-2 text-xs text-center text-[#4C2A9B] bg-white/80 rounded-lg px-3 py-1.5 border border-purple-200">
                  {selectedProduct?.inputPlaceholder
                    ? `Format ID: ${selectedProduct.inputPlaceholder}. Cek ID di profil akun game Anda.`
                    : 'Buka profil akun game Anda untuk menyalin User ID yang benar.'}
                </p>
              )}

              {/* Extra Bongkar Bank/E-wallet fields directly in the account panel */}
              {!isTopup && (
                <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value)}
                    placeholder="No. Rekening / No. E-Wallet *"
                    className="w-full px-3 py-1.5 text-xs sm:text-sm font-mono font-semibold bg-white border border-purple-200 text-[#351471] placeholder:text-slate-400 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                  <input
                    type="text"
                    value={accountName}
                    onChange={(e) => setAccountName(e.target.value)}
                    placeholder="Atas Nama Penerima *"
                    className="w-full px-3 py-1.5 text-xs sm:text-sm font-semibold bg-white border border-purple-200 text-[#351471] placeholder:text-slate-400 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
              )}

              {/* Collapsible Optional Fields */}
              <div className="mt-2 text-center">
                <button
                  type="button"
                  onClick={() => setShowOptionalFields((prev) => !prev)}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-[#5A2EC2] hover:text-[#351471] cursor-pointer"
                >
                  <span>
                    {showOptionalFields
                      ? 'Sembunyikan Nickname & No. WA'
                      : 'Tambah Nickname, No. WA & Catatan'}
                  </span>
                  {showOptionalFields ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </button>

                {showOptionalFields && (
                  <div className="mt-2 grid grid-cols-1 sm:grid-cols-3 gap-2 text-left">
                    <input
                      type="text"
                      value={nickname}
                      onChange={(e) => setNickname(e.target.value)}
                      placeholder="Nickname (Opsional)"
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-purple-200 text-[#351471] placeholder:text-slate-400 rounded-lg"
                    />
                    <input
                      type="tel"
                      value={customerWhatsapp}
                      onChange={(e) => setCustomerWhatsapp(e.target.value)}
                      placeholder="No. WhatsApp Anda"
                      className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-purple-200 text-[#351471] placeholder:text-slate-400 rounded-lg"
                    />
                    <input
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Catatan tambahan"
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-purple-200 text-[#351471] placeholder:text-slate-400 rounded-lg"
                    />
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* DEEP ROYAL PURPLE-INDIGO PRODUCT LIST & CHECKOUT */}
        <div className="bg-gradient-to-b from-[#452194]/92 via-[#37187C]/95 to-[#230E56]/96 pt-4 pb-5 px-3">
          <div className="max-w-4xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* Left/Main: Slanted Category Tabs + Horizontal Glossy Item Cards */}
            <div className="lg:col-span-7 space-y-2.5">
              {/* Slanted Category Tabs (like "Koin" | "Berlian") */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                  <button
                    type="button"
                    onClick={() => setSelectedCategoryId('all')}
                    className={`topbos-skew px-4 py-1.5 text-xs sm:text-sm font-extrabold rounded transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                      effectiveCategoryId === 'all'
                        ? 'bg-gradient-to-r from-[#E035C5] to-[#9825D8] text-white shadow-md'
                        : 'bg-[#1D0C49]/85 text-purple-200/80 hover:text-white'
                    }`}
                  >
                    <span className="topbos-unskew block">Semua</span>
                  </button>

                  {activeCategories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategoryId(cat.id)}
                      className={`topbos-skew px-4 py-1.5 text-xs sm:text-sm font-extrabold rounded transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                        effectiveCategoryId === cat.id
                          ? 'bg-gradient-to-r from-[#E035C5] to-[#9825D8] text-white shadow-md'
                          : 'bg-[#1D0C49]/85 text-purple-200/80 hover:text-white'
                      }`}
                    >
                      <span className="topbos-unskew block">{cat.name}</span>
                    </button>
                  ))}
                </div>

                <div className="relative w-full sm:w-44 shrink-0">
                  <Search
                    className="w-3.5 h-3.5 text-purple-300 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari item..."
                    className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-[#1E0E4B] border border-purple-400/30 text-white placeholder:text-purple-300/60 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-400"
                  />
                </div>
              </div>

              {/* Signature Horizontal Glossy Lavender Item Cards */}
              {filteredProducts.length === 0 ? (
                <div className="py-10 text-center border border-dashed border-purple-400/40 rounded-xl bg-[#24105A]/50">
                  <Package className="w-7 h-7 text-purple-300 mx-auto mb-2" />
                  <p className="text-sm font-semibold text-purple-100">
                    Produk belum tersedia pada filter ini
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {filteredProducts.map((product) => {
                    const isSelected = selectedProduct?.id === product.id;
                    const cat = categoryMap.get(product.categoryId);
                    const imgUrl = resolveProductImageUrl(product, cat?.imageUrl);
                    const imgBroken = failedImages[`${product.id}:${imgUrl}`];

                    return (
                      <button
                        key={product.id}
                        type="button"
                        onClick={() => handleSelectProduct(product)}
                        className={`w-full topbos-item-card text-left rounded-lg p-2 sm:p-2.5 transition-all flex items-center justify-between gap-2.5 cursor-pointer border-2 ${
                          isSelected
                            ? 'bg-gradient-to-r from-[#F3F1FC] via-[#FFFFFF] to-[#E6E1FB] border-emerald-400 ring-2 ring-emerald-400/70 shadow-lg'
                            : 'bg-gradient-to-r from-[#E6E4F8] via-[#F2F0FC] to-[#DCD7F3] border-white/75 hover:border-purple-300 shadow'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-11 h-11 aspect-square rounded-lg overflow-hidden bg-[#231059] border border-purple-300/80 shadow-sm shrink-0 relative">
                            {imgUrl && !imgBroken ? (
                              <img
                                src={imgUrl}
                                alt={`${product.gameOrBrand} — ${product.name}`}
                                referrerPolicy="no-referrer"
                                onError={() =>
                                  setFailedImages((prev) => ({
                                    ...prev,
                                    [`${product.id}:${imgUrl}`]: true,
                                  }))
                                }
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-amber-300">
                                <Package className="w-4 h-4" />
                              </div>
                            )}
                          </div>

                          <div className="min-w-0">
                            <p className="text-xs sm:text-sm font-extrabold text-[#9B1887] leading-tight truncate">
                              {product.name}
                            </p>
                            <p className="text-[11px] font-bold text-[#4B2E94] mt-0.5 truncate">
                              {product.gameOrBrand} · {product.unitLabel}
                              {product.badgeText ? ` · ${product.badgeText}` : ''}
                            </p>
                            {product.originalPrice && product.originalPrice > product.price ? (
                              <p className="text-[10px] text-slate-500 line-through font-mono tabular-nums">
                                {formatIDR(product.originalPrice)}
                              </p>
                            ) : null}
                          </div>
                        </div>

                        {/* Glossy Bright Emerald Skewed Price Button */}
                        <div className="shrink-0 flex items-center gap-2">
                          <span className="topbos-skew inline-flex items-center justify-center px-3 py-1.5 rounded-md bg-gradient-to-b from-[#2AF090] to-[#07B25E] text-slate-950 font-extrabold text-xs font-mono tabular-nums border-b-2 border-emerald-800 shadow">
                            <span className="topbos-unskew block">
                              {formatCompactRp(product.price)}
                            </span>
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right: Payment Methods & WhatsApp Checkout Panel */}
            <div className="lg:col-span-5 space-y-3">
              <div className="bg-[#231059]/90 border border-purple-400/30 rounded-xl p-3.5 space-y-2.5 shadow-lg">
                <h3 className="text-sm font-extrabold text-white tracking-wide">
                  {isTopup ? 'Metode Pembayaran' : 'Bank / E-Wallet Pencairan'}
                </h3>

                <div className="grid grid-cols-2 gap-2">
                  {availableMethods.map((method) => {
                    const isMethodSelected = selectedMethod === method.name;
                    return (
                      <button
                        key={method.id}
                        type="button"
                        onClick={() => {
                          setSelectedMethod(method.name);
                          setCompletedResult(null);
                        }}
                        className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                          isMethodSelected
                            ? 'bg-white text-[#351471] border-emerald-400 ring-2 ring-emerald-400/70'
                            : 'bg-[#180A3F] text-purple-100 border-purple-400/25 hover:border-purple-300/60'
                        }`}
                      >
                        <p className="text-xs font-extrabold truncate">{method.name}</p>
                        <p
                          className={`text-[11px] font-bold font-mono tabular-nums mt-0.5 ${
                            isMethodSelected ? 'text-[#059669]' : 'text-emerald-300'
                          }`}
                        >
                          {selectedProduct ? formatIDR(totalAmount) : '-'}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {isTopup && activePaymentObj && (
                  <div className="p-2.5 rounded-xl bg-emerald-950/60 border border-emerald-400/35 text-xs text-emerald-100">
                    Rekening admin:{' '}
                    <span className="font-mono font-bold text-emerald-300">
                      {activePaymentObj.accountNumber}
                    </span>
                  </div>
                )}
              </div>

              {/* Order Summary & WhatsApp Submit */}
              <div
                id="ringkasan-order"
                className="bg-gradient-to-b from-[#EDEBF9] to-[#DDD8F3] text-[#351471] rounded-2xl p-4 shadow-xl border border-white/80"
              >
                {completedResult ? (
                  <div className="space-y-3">
                    <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-300">
                      <p className="text-[11px] font-bold text-emerald-800">
                        Kode Order WhatsApp Siap
                      </p>
                      <p className="text-base font-extrabold font-mono text-[#351471] mt-0.5">
                        {completedResult.order.orderCode}
                      </p>
                      <p className="text-xs text-slate-700 mt-1">
                        {completedResult.order.productName} ({completedResult.order.quantity}x) ·{' '}
                        <span className="font-bold font-mono">
                          {formatIDR(completedResult.order.totalAmount)}
                        </span>
                      </p>
                    </div>

                    <a
                      href={sanitizeSafeUrl(completedResult.whatsappUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-extrabold text-slate-950 bg-gradient-to-b from-[#2AF090] to-[#07B25E] hover:from-[#48F5A0] hover:to-[#0AC96B] rounded-xl border-b-2 border-emerald-800 shadow transition-colors"
                    >
                      <MessageCircle className="w-4 h-4" aria-hidden="true" />
                      <span>Lanjutkan ke WhatsApp</span>
                      <ExternalLink className="w-4 h-4" aria-hidden="true" />
                    </a>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleCopySummary}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold text-[#351471] bg-white border border-purple-200 hover:bg-purple-50 rounded-xl cursor-pointer"
                      >
                        {copied ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Disalin</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Salin Format</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setCompletedResult(null)}
                        className="px-3 py-2 text-xs font-bold text-[#5A2EC2] hover:underline cursor-pointer"
                      >
                        Order Baru
                      </button>
                    </div>
                  </div>
                ) : selectedProduct ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        {(() => {
                          const cat = categoryMap.get(selectedProduct.categoryId);
                          const selectedImg = resolveProductImageUrl(selectedProduct, cat?.imageUrl);
                          return selectedImg && !failedImages[`${selectedProduct.id}:${selectedImg}`] ? (
                            <img
                              src={selectedImg}
                              alt={selectedProduct.gameOrBrand}
                              referrerPolicy="no-referrer"
                              className="w-11 h-11 rounded-lg object-cover border border-purple-300 shrink-0"
                            />
                          ) : null;
                        })()}
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#5E41A6] truncate">
                            {selectedProduct.gameOrBrand} · {selectedMethod || 'Pilih metode'}
                          </p>
                          <p className="text-sm font-extrabold text-[#351471] truncate">
                            {selectedProduct.name}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleStepQuantity(-1)}
                          aria-label="Kurangi jumlah"
                          className="w-8 h-8 rounded-lg border border-purple-200 bg-white flex items-center justify-center text-[#351471] hover:bg-purple-50 cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-8 text-center text-sm font-extrabold font-mono tabular-nums text-[#351471]">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleStepQuantity(1)}
                          aria-label="Tambah jumlah"
                          className="w-8 h-8 rounded-lg border border-purple-200 bg-white flex items-center justify-center text-[#351471] hover:bg-purple-50 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="pt-2.5 border-t border-purple-300/60 flex items-baseline justify-between gap-2">
                      <span className="text-xs font-bold text-[#4B2E94]">
                        {isTopup ? 'Total Bayar' : 'Estimasi Cair'}
                      </span>
                      <span className="text-xl font-extrabold text-[#9B1887] font-mono tabular-nums">
                        {formatIDR(totalAmount)}
                      </span>
                    </div>

                    {errorMsg && (
                      <p
                        role="alert"
                        className="p-2.5 text-xs font-semibold text-rose-800 bg-rose-100 border border-rose-300 rounded-xl"
                      >
                        {errorMsg}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-extrabold text-slate-950 bg-gradient-to-b from-[#2AF090] to-[#07B25E] hover:from-[#48F5A0] hover:to-[#0AC96B] disabled:opacity-60 rounded-xl border-b-2 border-emerald-800 shadow transition-colors cursor-pointer"
                    >
                      <MessageCircle className="w-4 h-4" aria-hidden="true" />
                      <span>
                        {submitting
                          ? 'Menyiapkan WhatsApp...'
                          : isTopup
                            ? 'Beli Sekarang via WhatsApp'
                            : 'Bongkar Sekarang via WhatsApp'}
                      </span>
                    </button>
                  </div>
                ) : (
                  <p className="text-sm text-[#4B2E94] text-center py-4">
                    Pilih nominal item terlebih dahulu.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
