import fs from 'fs';
import path from 'path';
import type {
  AdminDashboardPayload,
  Category,
  PaymentMethod,
  Product,
  StoreConfig,
  WhatsappOrder,
} from '../src/types/store';

const IS_VERCEL = Boolean(
  process.env.VERCEL ||
    process.env.VERCEL_URL ||
    process.env.VERCEL_REGION ||
    process.env.AWS_LAMBDA_FUNCTION_NAME
);

export const DATA_DIR = IS_VERCEL
  ? path.join('/tmp', 'studio-games-store-data')
  : path.resolve(process.cwd(), 'data');
export const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
const STORE_FILE = path.join(DATA_DIR, 'store.json');
const SEED_STORE_FILE = path.resolve(process.cwd(), 'data', 'store.json');

const DEFAULT_STORE_DATA: AdminDashboardPayload = {
  config: {
    storeName: 'Studio Games Store',
    tagline: 'Topup & Bongkar Terpercaya via WhatsApp',
    heroTitle: 'Topup & Bongkar Cepat, Amanah Langsung via WhatsApp',
    heroSubtitle:
      'Layanan pengisian koin, diamond game, dan bongkar saldo dengan rate harian transparan. Semua transaksi diproses langsung oleh admin resmi tanpa perantara.',
    heroImageUrl: '/src/assets/images/higgs_banner_violet_theme_1797540706514.jpg',
    whatsappNumber: '6281234567890',
    whatsappGreetingTopup: 'Halo Admin Studio Games Store, saya ingin melakukan TOPUP:',
    whatsappGreetingBongkar: 'Halo Admin Studio Games Store, saya ingin melakukan BONGKAR:',
    operationalHours: 'Setiap Hari · 24 Jam Nonstop',
    announcementEnabled: true,
    announcementText:
      'Rate Bongkar Hari Ini Naik! Proses rata-rata 1–3 menit langsung cair ke rekening atau e-wallet Anda.',
    processTimeLabel: '1–3 Menit',
    trustBadgeText: 'Admin Resmi Terverifikasi',
    footerAddress: '',
    testimonials: [
      {
        id: 'testi-1',
        customerName: 'Rizky Pratama',
        serviceLabel: 'Bongkar 10B Royal Dream',
        quote:
          'Sudah langganan bongkar di sini sejak awal. Kirim koin langsung dicek admin di WhatsApp, kurang dari 3 menit saldo BCA sudah masuk penuh.',
        dateLabel: 'Desember 2026',
      },
      {
        id: 'testi-2',
        customerName: 'Hendra Wijaya',
        serviceLabel: 'Topup 5B Koin & Diamond ML',
        quote:
          'Harganya bersaing dan tidak ribet daftar akun. Tinggal isi ID game di web, klik lanjut WhatsApp, format pesan sudah otomatis rapi.',
        dateLabel: 'Desember 2026',
      },
      {
        id: 'testi-3',
        customerName: 'Siti Nurhaliza',
        serviceLabel: 'Bongkar Koin Higgs Domino',
        quote:
          'Paling suka karena ratenya transparan dan tidak ada potongan tersembunyi. Admin ramah dan responsif sampai malam.',
        dateLabel: 'November 2026',
      },
    ],
  },
  categories: [
    {
      id: 'cat-koin-game',
      name: 'Koin Royal Dream & Domino',
      slug: 'koin-royal-domino',
      type: 'both',
      description: 'Topup dan bongkar koin emas dengan rate harian terbaik.',
      imageUrl: '/src/assets/images/game_koin_domino_1797538433539.jpg',
      order: 1,
      isActive: true,
    },
    {
      id: 'cat-diamond',
      name: 'Diamond & UC Game',
      slug: 'diamond-uc-game',
      type: 'topup',
      description: 'Pengisian diamond Mobile Legends, Free Fire, dan game populer.',
      imageUrl: '/src/assets/images/game_diamond_moba_1797538432430.jpg',
      order: 2,
      isActive: true,
    },
    {
      id: 'cat-bongkar-cepat',
      name: 'Bongkar & Pencairan Saldo',
      slug: 'bongkar-pencairan',
      type: 'bongkar',
      description: 'Tukar koin game atau voucher menjadi saldo bank dan e-wallet.',
      imageUrl: '/src/assets/images/game_cashout_vault_1797538433292.jpg',
      order: 3,
      isActive: true,
    },
    {
      id: 'cat-voucher',
      name: 'Voucher Digital',
      slug: 'voucher-digital',
      type: 'both',
      description: 'Pembelian dan pencairan kode voucher resmi bergaransi.',
      imageUrl: '/src/assets/images/game_voucher_card_1797538433966.jpg',
      order: 4,
      isActive: true,
    },
  ],
  products: [
    {
      id: 'prod-rd-1b-topup',
      categoryId: 'cat-koin-game',
      name: 'Royal Dream 1B Koin',
      serviceType: 'topup',
      gameOrBrand: 'Royal Dream',
      imageUrl: '/src/assets/images/game_royal_dream_1797539461097.jpg',
      unitLabel: '1B Koin',
      price: 65000,
      originalPrice: 70000,
      minOrder: 1,
      maxOrder: 100,
      badgeText: 'Terlaris',
      requiresGameId: true,
      requiresNickname: true,
      inputPlaceholder: 'Contoh: 84920194',
      notesHint: 'Pastikan ID akun Royal Dream benar sebelum dikirim.',
      isActive: true,
      isFeatured: true,
      order: 1,
    },
    {
      id: 'prod-rd-5b-topup',
      categoryId: 'cat-koin-game',
      name: 'Royal Dream 5B Koin',
      serviceType: 'topup',
      gameOrBrand: 'Royal Dream',
      imageUrl: '/src/assets/images/game_royal_dream_1797539461097.jpg',
      unitLabel: '5B Koin',
      price: 320000,
      originalPrice: 345000,
      minOrder: 1,
      maxOrder: 50,
      badgeText: 'Hemat',
      requiresGameId: true,
      requiresNickname: true,
      inputPlaceholder: 'Contoh: 84920194',
      notesHint: 'Proses kirim cepat dalam 1–3 menit.',
      isActive: true,
      isFeatured: true,
      order: 2,
    },
    {
      id: 'prod-hd-1b-topup',
      categoryId: 'cat-koin-game',
      name: 'Higgs Domino 1B Koin Emas',
      serviceType: 'topup',
      gameOrBrand: 'Higgs Domino',
      imageUrl: '/src/assets/images/game_higgs_domino_1797539459875.jpg',
      unitLabel: '1B Koin',
      price: 66000,
      originalPrice: 72000,
      minOrder: 1,
      maxOrder: 100,
      badgeText: '',
      requiresGameId: true,
      requiresNickname: true,
      inputPlaceholder: 'Contoh: 12049582',
      notesHint: 'Koin resmi masuk langsung ke ID tujuan.',
      isActive: true,
      isFeatured: false,
      order: 3,
    },
    {
      id: 'prod-ml-257-topup',
      categoryId: 'cat-diamond',
      name: 'Mobile Legends 257 Diamond',
      serviceType: 'topup',
      gameOrBrand: 'Mobile Legends',
      imageUrl: '/src/assets/images/game_mobile_legends_1797539462009.jpg',
      unitLabel: '257 DM',
      price: 68500,
      originalPrice: 75000,
      minOrder: 1,
      maxOrder: 20,
      badgeText: 'Populer',
      requiresGameId: true,
      requiresNickname: true,
      inputPlaceholder: 'ID + Server (Contoh: 12345678 (2104))',
      notesHint: 'Sertakan angka Server ID di dalam tanda kurung.',
      isActive: true,
      isFeatured: true,
      order: 4,
    },
    {
      id: 'prod-ff-720-topup',
      categoryId: 'cat-diamond',
      name: 'Free Fire 720 Diamond',
      serviceType: 'topup',
      gameOrBrand: 'Free Fire',
      imageUrl: '/src/assets/images/game_free_fire_1797539461087.jpg',
      unitLabel: '720 DM',
      price: 96000,
      originalPrice: 104000,
      minOrder: 1,
      maxOrder: 20,
      badgeText: '',
      requiresGameId: true,
      requiresNickname: false,
      inputPlaceholder: 'Contoh: 204918273',
      notesHint: 'Cukup masukkan Player ID Free Fire.',
      isActive: true,
      isFeatured: false,
      order: 5,
    },
    {
      id: 'prod-gp-100-topup',
      categoryId: 'cat-voucher',
      name: 'Kode Voucher Google Play 100K',
      serviceType: 'topup',
      gameOrBrand: 'Google Play ID',
      imageUrl: '/src/assets/images/game_voucher_play_1797539462000.jpg',
      unitLabel: 'Voucher 100K',
      price: 98500,
      originalPrice: 102000,
      minOrder: 1,
      maxOrder: 10,
      badgeText: 'Instan',
      requiresGameId: false,
      requiresNickname: false,
      inputPlaceholder: 'Opsional: catatan pengiriman kode',
      notesHint: 'Kode voucher dikirim langsung di chat WhatsApp.',
      isActive: true,
      isFeatured: false,
      order: 6,
    },
    {
      id: 'prod-rd-1b-bongkar',
      categoryId: 'cat-bongkar-cepat',
      name: 'Bongkar Koin Royal Dream',
      serviceType: 'bongkar',
      gameOrBrand: 'Royal Dream',
      imageUrl: '/src/assets/images/game_royal_dream_1797539461097.jpg',
      unitLabel: 'Per 1B Koin',
      price: 61000,
      originalPrice: null,
      minOrder: 1,
      maxOrder: 500,
      badgeText: 'Rate Tinggi',
      requiresGameId: true,
      requiresNickname: true,
      inputPlaceholder: 'ID Pengirim Koin (Contoh: 84920194)',
      notesHint: 'Kirim koin hanya ke ID tujuan yang diberikan Admin di WhatsApp.',
      isActive: true,
      isFeatured: true,
      order: 7,
    },
    {
      id: 'prod-hd-1b-bongkar',
      categoryId: 'cat-bongkar-cepat',
      name: 'Bongkar Koin Higgs Domino',
      serviceType: 'bongkar',
      gameOrBrand: 'Higgs Domino',
      imageUrl: '/src/assets/images/game_higgs_domino_1797539459875.jpg',
      unitLabel: 'Per 1B Koin',
      price: 60500,
      originalPrice: null,
      minOrder: 1,
      maxOrder: 500,
      badgeText: 'Cepat Cair',
      requiresGameId: true,
      requiresNickname: true,
      inputPlaceholder: 'ID Pengirim Koin (Contoh: 12049582)',
      notesHint: 'Minimal bongkar 1B. Pencairan gratis biaya admin ke bank utama.',
      isActive: true,
      isFeatured: true,
      order: 8,
    },
    {
      id: 'prod-bd-1b-bongkar',
      categoryId: 'cat-koin-game',
      name: 'Bongkar Koin Boss Domino',
      serviceType: 'bongkar',
      gameOrBrand: 'Boss Domino',
      imageUrl: '/src/assets/images/game_boss_domino_1797539462450.jpg',
      unitLabel: 'Per 1B Koin',
      price: 59000,
      originalPrice: null,
      minOrder: 1,
      maxOrder: 300,
      badgeText: '',
      requiresGameId: true,
      requiresNickname: true,
      inputPlaceholder: 'ID Pengirim Koin Boss Domino',
      notesHint: 'Konfirmasi stok penampungan dengan admin di WhatsApp.',
      isActive: true,
      isFeatured: false,
      order: 9,
    },
    {
      id: 'prod-unipin-bongkar',
      categoryId: 'cat-voucher',
      name: 'Bongkar / Convert Voucher Game',
      serviceType: 'bongkar',
      gameOrBrand: 'UniPin / Razer Gold',
      imageUrl: '/src/assets/images/game_voucher_play_1797539462000.jpg',
      unitLabel: 'Per 100K Voucher',
      price: 89000,
      originalPrice: null,
      minOrder: 1,
      maxOrder: 50,
      badgeText: 'Rate 89%',
      requiresGameId: false,
      requiresNickname: false,
      inputPlaceholder: 'Jenis voucher yang ingin dicairkan',
      notesHint: 'Jangan kirim kode voucher sebelum admin membalas di WhatsApp.',
      isActive: true,
      isFeatured: false,
      order: 10,
    },
  ],
  paymentMethods: [
    {
      id: 'pay-bca',
      name: 'Bank BCA',
      type: 'bank',
      supportFor: 'both',
      accountNumber: '8820194821',
      accountName: 'Studio Games Store',
      isActive: true,
    },
    {
      id: 'pay-bri',
      name: 'Bank BRI',
      type: 'bank',
      supportFor: 'both',
      accountNumber: '039101004928501',
      accountName: 'Studio Games Store',
      isActive: true,
    },
    {
      id: 'pay-mandiri',
      name: 'Bank Mandiri',
      type: 'bank',
      supportFor: 'both',
      accountNumber: '1370019284751',
      accountName: 'Studio Games Store',
      isActive: true,
    },
    {
      id: 'pay-dana',
      name: 'DANA',
      type: 'ewallet',
      supportFor: 'both',
      accountNumber: '081234567890',
      accountName: 'Studio Games Store',
      isActive: true,
    },
    {
      id: 'pay-ovo',
      name: 'OVO',
      type: 'ewallet',
      supportFor: 'both',
      accountNumber: '081234567890',
      accountName: 'Studio Games Store',
      isActive: true,
    },
    {
      id: 'pay-gopay',
      name: 'GoPay',
      type: 'ewallet',
      supportFor: 'both',
      accountNumber: '081234567890',
      accountName: 'Studio Games Store',
      isActive: true,
    },
    {
      id: 'pay-qris',
      name: 'QRIS Semua Bank & E-Wallet',
      type: 'qris',
      supportFor: 'topup',
      accountNumber: 'Minta QRIS di WhatsApp',
      accountName: 'Studio Games Store',
      isActive: true,
    },
  ],
  orders: [],
};

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (IS_VERCEL && !fs.existsSync(STORE_FILE) && fs.existsSync(SEED_STORE_FILE)) {
    try {
      fs.copyFileSync(SEED_STORE_FILE, STORE_FILE);
    } catch {
      // Ignore seed copy error and fall back cleanly
    }
  }
}

export function ensureUploadDir(): void {
  ensureDataDir();
  if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  }
}

export function atomicWriteJson(targetPath: string, payload: unknown): void {
  ensureDataDir();
  const tempPath = `${targetPath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(payload, null, 2), 'utf-8');
  fs.renameSync(tempPath, targetPath);
}

const LEGACY_IMAGE_MAP: Record<string, string> = {
  '/src/assets/images/hero_digital_store_1797474517844.jpg':
    '/src/assets/images/higgs_banner_violet_theme_1797540706514.jpg',
  '/src/assets/images/game_hero_banner_1797538432922.jpg':
    '/src/assets/images/higgs_banner_violet_theme_1797540706514.jpg',
  '/assets/aistudio/Higgs_domino-detailbanner-JM_20241209093931453_069d98d4.jpg':
    '/src/assets/images/higgs_banner_violet_theme_1797540706514.jpg',
  '/src/assets/images/cat_game_coins_1797474518765.jpg':
    '/src/assets/images/game_royal_dream_1797539461097.jpg',
  '/src/assets/images/cat_diamond_topup_1797474516794.jpg':
    '/src/assets/images/game_mobile_legends_1797539462009.jpg',
  '/src/assets/images/cat_ewallet_cashout_1797474517397.jpg':
    '/src/assets/images/game_higgs_domino_1797539459875.jpg',
  '/src/assets/images/cat_voucher_gift_1797474519425.jpg':
    '/src/assets/images/game_voucher_play_1797539462000.jpg',
};

export function inferGameImageUrlServer(gameOrBrand?: string, productName?: string): string {
  const haystack = `${gameOrBrand ?? ''} ${productName ?? ''}`.toLowerCase();
  if (haystack.includes('royal dream')) {
    return '/src/assets/images/game_royal_dream_1797539461097.jpg';
  }
  if (haystack.includes('higgs domino') || haystack.includes('higgs')) {
    return '/src/assets/images/game_higgs_domino_1797539459875.jpg';
  }
  if (haystack.includes('mobile legends') || haystack.includes('mlbb')) {
    return '/src/assets/images/game_mobile_legends_1797539462009.jpg';
  }
  if (haystack.includes('free fire')) {
    return '/src/assets/images/game_free_fire_1797539461087.jpg';
  }
  if (haystack.includes('boss domino')) {
    return '/src/assets/images/game_boss_domino_1797539462450.jpg';
  }
  if (
    haystack.includes('google play') ||
    haystack.includes('unipin') ||
    haystack.includes('razer') ||
    haystack.includes('voucher')
  ) {
    return '/src/assets/images/game_voucher_play_1797539462000.jpg';
  }
  return '';
}

export function readStoreData(): AdminDashboardPayload {
  try {
    ensureDataDir();
    if (!fs.existsSync(STORE_FILE)) {
      atomicWriteJson(STORE_FILE, DEFAULT_STORE_DATA);
      return structuredClone(DEFAULT_STORE_DATA);
    }
  } catch {
    return structuredClone(DEFAULT_STORE_DATA);
  }
  try {
    const raw = fs.readFileSync(STORE_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<AdminDashboardPayload>;
    const rawConfig = { ...DEFAULT_STORE_DATA.config, ...(parsed.config ?? {}) };
    if (LEGACY_IMAGE_MAP[rawConfig.heroImageUrl]) {
      rawConfig.heroImageUrl = LEGACY_IMAGE_MAP[rawConfig.heroImageUrl];
    }
    const rawCategories = Array.isArray(parsed.categories)
      ? parsed.categories
      : DEFAULT_STORE_DATA.categories;
    const categories = rawCategories.map((c) => ({
      ...c,
      imageUrl: LEGACY_IMAGE_MAP[c.imageUrl] ?? c.imageUrl,
    }));

    const rawProducts = Array.isArray(parsed.products)
      ? parsed.products
      : DEFAULT_STORE_DATA.products;
    const products = rawProducts.map((p) => {
      const mapped = p.imageUrl ? LEGACY_IMAGE_MAP[p.imageUrl] ?? p.imageUrl : '';
      return {
        ...p,
        imageUrl: mapped || inferGameImageUrlServer(p.gameOrBrand, p.name) || undefined,
      };
    });

    return {
      config: rawConfig,
      categories,
      products,
      paymentMethods: Array.isArray(parsed.paymentMethods)
        ? parsed.paymentMethods
        : DEFAULT_STORE_DATA.paymentMethods,
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
    };
  } catch {
    return structuredClone(DEFAULT_STORE_DATA);
  }
}

export function writeStoreData(data: AdminDashboardPayload): void {
  atomicWriteJson(STORE_FILE, data);
}

export function normalizeWhatsappNumberServer(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  if (digits.startsWith('8')) return `62${digits}`;
  return digits;
}

export function formatIDRServer(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export function buildOrderWhatsappUrl(
  config: StoreConfig,
  order: WhatsappOrder
): string {
  const greeting =
    order.serviceType === 'topup'
      ? config.whatsappGreetingTopup
      : config.whatsappGreetingBongkar;

  const lines: string[] = [
    greeting,
    '',
    `Kode Order: ${order.orderCode}`,
    `Layanan: ${order.serviceType === 'topup' ? 'TOPUP (BELI)' : 'BONGKAR (JUAL)'}`,
    `Produk: ${order.productName}`,
    `Jumlah: ${order.quantity}x (${formatIDRServer(order.unitPrice)}/unit)`,
    `${order.serviceType === 'topup' ? 'Total Bayar' : 'Total Pencairan'}: ${formatIDRServer(order.totalAmount)}`,
  ];

  if (order.gameId) {
    lines.push(`ID Game / Akun: ${order.gameId}`);
  }
  if (order.nickname) {
    lines.push(`Nickname: ${order.nickname}`);
  }

  if (order.serviceType === 'topup') {
    lines.push(`Metode Pembayaran: ${order.paymentOrPayoutMethod}`);
  } else {
    lines.push(`Bank / E-Wallet Tujuan: ${order.paymentOrPayoutMethod}`);
    if (order.accountNumber) {
      lines.push(`No. Rekening / HP: ${order.accountNumber}`);
    }
    if (order.accountName) {
      lines.push(`Atas Nama: ${order.accountName}`);
    }
  }

  if (order.customerWhatsapp) {
    lines.push(`WhatsApp Pemesan: ${order.customerWhatsapp}`);
  }
  if (order.notes) {
    lines.push(`Catatan: ${order.notes}`);
  }

  lines.push('', 'Mohon diproses ya Admin. Terima kasih!');

  const phone = normalizeWhatsappNumberServer(config.whatsappNumber);
  return `https://wa.me/${phone}?text=${encodeURIComponent(lines.join('\n'))}`;
}

export type { Category, PaymentMethod, Product, StoreConfig, WhatsappOrder };
