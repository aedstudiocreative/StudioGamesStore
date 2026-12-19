import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);

// server/createApiApp.ts
import crypto2 from "crypto";
import express from "express";
import fs3 from "fs";
import path3 from "path";

// server/auth.ts
import crypto from "crypto";
import fs2 from "fs";
import path2 from "path";

// server/storeDb.ts
import fs from "fs";
import path from "path";
var IS_VERCEL = Boolean(
  process.env.VERCEL || process.env.VERCEL_URL || process.env.VERCEL_REGION || process.env.AWS_LAMBDA_FUNCTION_NAME
);
var DATA_DIR = IS_VERCEL ? path.join("/tmp", "studio-games-store-data") : path.resolve(process.cwd(), "data");
var UPLOAD_DIR = path.join(DATA_DIR, "uploads");
var STORE_FILE = path.join(DATA_DIR, "store.json");
var SEED_STORE_FILE = path.resolve(process.cwd(), "data", "store.json");
var DEFAULT_STORE_DATA = {
  config: {
    storeName: "Studio Games Store",
    tagline: "Topup & Bongkar Terpercaya via WhatsApp",
    heroTitle: "Topup & Bongkar Cepat, Amanah Langsung via WhatsApp",
    heroSubtitle: "Layanan pengisian koin, diamond game, dan bongkar saldo dengan rate harian transparan. Semua transaksi diproses langsung oleh admin resmi tanpa perantara.",
    heroImageUrl: "/src/assets/images/higgs_banner_violet_theme_1797540706514.jpg",
    whatsappNumber: "6281234567890",
    whatsappGreetingTopup: "Halo Admin Studio Games Store, saya ingin melakukan TOPUP:",
    whatsappGreetingBongkar: "Halo Admin Studio Games Store, saya ingin melakukan BONGKAR:",
    operationalHours: "Setiap Hari \xB7 24 Jam Nonstop",
    announcementEnabled: true,
    announcementText: "Rate Bongkar Hari Ini Naik! Proses rata-rata 1\u20133 menit langsung cair ke rekening atau e-wallet Anda.",
    processTimeLabel: "1\u20133 Menit",
    trustBadgeText: "Admin Resmi Terverifikasi",
    footerAddress: "",
    testimonials: [
      {
        id: "testi-1",
        customerName: "Rizky Pratama",
        serviceLabel: "Bongkar 10B Royal Dream",
        quote: "Sudah langganan bongkar di sini sejak awal. Kirim koin langsung dicek admin di WhatsApp, kurang dari 3 menit saldo BCA sudah masuk penuh.",
        dateLabel: "Desember 2026"
      },
      {
        id: "testi-2",
        customerName: "Hendra Wijaya",
        serviceLabel: "Topup 5B Koin & Diamond ML",
        quote: "Harganya bersaing dan tidak ribet daftar akun. Tinggal isi ID game di web, klik lanjut WhatsApp, format pesan sudah otomatis rapi.",
        dateLabel: "Desember 2026"
      },
      {
        id: "testi-3",
        customerName: "Siti Nurhaliza",
        serviceLabel: "Bongkar Koin Higgs Domino",
        quote: "Paling suka karena ratenya transparan dan tidak ada potongan tersembunyi. Admin ramah dan responsif sampai malam.",
        dateLabel: "November 2026"
      }
    ]
  },
  categories: [
    {
      id: "cat-koin-game",
      name: "Koin Royal Dream & Domino",
      slug: "koin-royal-domino",
      type: "both",
      description: "Topup dan bongkar koin emas dengan rate harian terbaik.",
      imageUrl: "/src/assets/images/game_koin_domino_1797538433539.jpg",
      order: 1,
      isActive: true
    },
    {
      id: "cat-diamond",
      name: "Diamond & UC Game",
      slug: "diamond-uc-game",
      type: "topup",
      description: "Pengisian diamond Mobile Legends, Free Fire, dan game populer.",
      imageUrl: "/src/assets/images/game_diamond_moba_1797538432430.jpg",
      order: 2,
      isActive: true
    },
    {
      id: "cat-bongkar-cepat",
      name: "Bongkar & Pencairan Saldo",
      slug: "bongkar-pencairan",
      type: "bongkar",
      description: "Tukar koin game atau voucher menjadi saldo bank dan e-wallet.",
      imageUrl: "/src/assets/images/game_cashout_vault_1797538433292.jpg",
      order: 3,
      isActive: true
    },
    {
      id: "cat-voucher",
      name: "Voucher Digital",
      slug: "voucher-digital",
      type: "both",
      description: "Pembelian dan pencairan kode voucher resmi bergaransi.",
      imageUrl: "/src/assets/images/game_voucher_card_1797538433966.jpg",
      order: 4,
      isActive: true
    }
  ],
  products: [
    {
      id: "prod-rd-1b-topup",
      categoryId: "cat-koin-game",
      name: "Royal Dream 1B Koin",
      serviceType: "topup",
      gameOrBrand: "Royal Dream",
      imageUrl: "/src/assets/images/game_royal_dream_1797539461097.jpg",
      unitLabel: "1B Koin",
      price: 65e3,
      originalPrice: 7e4,
      minOrder: 1,
      maxOrder: 100,
      badgeText: "Terlaris",
      requiresGameId: true,
      requiresNickname: true,
      inputPlaceholder: "Contoh: 84920194",
      notesHint: "Pastikan ID akun Royal Dream benar sebelum dikirim.",
      isActive: true,
      isFeatured: true,
      order: 1
    },
    {
      id: "prod-rd-5b-topup",
      categoryId: "cat-koin-game",
      name: "Royal Dream 5B Koin",
      serviceType: "topup",
      gameOrBrand: "Royal Dream",
      imageUrl: "/src/assets/images/game_royal_dream_1797539461097.jpg",
      unitLabel: "5B Koin",
      price: 32e4,
      originalPrice: 345e3,
      minOrder: 1,
      maxOrder: 50,
      badgeText: "Hemat",
      requiresGameId: true,
      requiresNickname: true,
      inputPlaceholder: "Contoh: 84920194",
      notesHint: "Proses kirim cepat dalam 1\u20133 menit.",
      isActive: true,
      isFeatured: true,
      order: 2
    },
    {
      id: "prod-hd-1b-topup",
      categoryId: "cat-koin-game",
      name: "Higgs Domino 1B Koin Emas",
      serviceType: "topup",
      gameOrBrand: "Higgs Domino",
      imageUrl: "/src/assets/images/game_higgs_domino_1797539459875.jpg",
      unitLabel: "1B Koin",
      price: 66e3,
      originalPrice: 72e3,
      minOrder: 1,
      maxOrder: 100,
      badgeText: "",
      requiresGameId: true,
      requiresNickname: true,
      inputPlaceholder: "Contoh: 12049582",
      notesHint: "Koin resmi masuk langsung ke ID tujuan.",
      isActive: true,
      isFeatured: false,
      order: 3
    },
    {
      id: "prod-ml-257-topup",
      categoryId: "cat-diamond",
      name: "Mobile Legends 257 Diamond",
      serviceType: "topup",
      gameOrBrand: "Mobile Legends",
      imageUrl: "/src/assets/images/game_mobile_legends_1797539462009.jpg",
      unitLabel: "257 DM",
      price: 68500,
      originalPrice: 75e3,
      minOrder: 1,
      maxOrder: 20,
      badgeText: "Populer",
      requiresGameId: true,
      requiresNickname: true,
      inputPlaceholder: "ID + Server (Contoh: 12345678 (2104))",
      notesHint: "Sertakan angka Server ID di dalam tanda kurung.",
      isActive: true,
      isFeatured: true,
      order: 4
    },
    {
      id: "prod-ff-720-topup",
      categoryId: "cat-diamond",
      name: "Free Fire 720 Diamond",
      serviceType: "topup",
      gameOrBrand: "Free Fire",
      imageUrl: "/src/assets/images/game_free_fire_1797539461087.jpg",
      unitLabel: "720 DM",
      price: 96e3,
      originalPrice: 104e3,
      minOrder: 1,
      maxOrder: 20,
      badgeText: "",
      requiresGameId: true,
      requiresNickname: false,
      inputPlaceholder: "Contoh: 204918273",
      notesHint: "Cukup masukkan Player ID Free Fire.",
      isActive: true,
      isFeatured: false,
      order: 5
    },
    {
      id: "prod-gp-100-topup",
      categoryId: "cat-voucher",
      name: "Kode Voucher Google Play 100K",
      serviceType: "topup",
      gameOrBrand: "Google Play ID",
      imageUrl: "/src/assets/images/game_voucher_play_1797539462000.jpg",
      unitLabel: "Voucher 100K",
      price: 98500,
      originalPrice: 102e3,
      minOrder: 1,
      maxOrder: 10,
      badgeText: "Instan",
      requiresGameId: false,
      requiresNickname: false,
      inputPlaceholder: "Opsional: catatan pengiriman kode",
      notesHint: "Kode voucher dikirim langsung di chat WhatsApp.",
      isActive: true,
      isFeatured: false,
      order: 6
    },
    {
      id: "prod-rd-1b-bongkar",
      categoryId: "cat-bongkar-cepat",
      name: "Bongkar Koin Royal Dream",
      serviceType: "bongkar",
      gameOrBrand: "Royal Dream",
      imageUrl: "/src/assets/images/game_royal_dream_1797539461097.jpg",
      unitLabel: "Per 1B Koin",
      price: 61e3,
      originalPrice: null,
      minOrder: 1,
      maxOrder: 500,
      badgeText: "Rate Tinggi",
      requiresGameId: true,
      requiresNickname: true,
      inputPlaceholder: "ID Pengirim Koin (Contoh: 84920194)",
      notesHint: "Kirim koin hanya ke ID tujuan yang diberikan Admin di WhatsApp.",
      isActive: true,
      isFeatured: true,
      order: 7
    },
    {
      id: "prod-hd-1b-bongkar",
      categoryId: "cat-bongkar-cepat",
      name: "Bongkar Koin Higgs Domino",
      serviceType: "bongkar",
      gameOrBrand: "Higgs Domino",
      imageUrl: "/src/assets/images/game_higgs_domino_1797539459875.jpg",
      unitLabel: "Per 1B Koin",
      price: 60500,
      originalPrice: null,
      minOrder: 1,
      maxOrder: 500,
      badgeText: "Cepat Cair",
      requiresGameId: true,
      requiresNickname: true,
      inputPlaceholder: "ID Pengirim Koin (Contoh: 12049582)",
      notesHint: "Minimal bongkar 1B. Pencairan gratis biaya admin ke bank utama.",
      isActive: true,
      isFeatured: true,
      order: 8
    },
    {
      id: "prod-bd-1b-bongkar",
      categoryId: "cat-koin-game",
      name: "Bongkar Koin Boss Domino",
      serviceType: "bongkar",
      gameOrBrand: "Boss Domino",
      imageUrl: "/src/assets/images/game_boss_domino_1797539462450.jpg",
      unitLabel: "Per 1B Koin",
      price: 59e3,
      originalPrice: null,
      minOrder: 1,
      maxOrder: 300,
      badgeText: "",
      requiresGameId: true,
      requiresNickname: true,
      inputPlaceholder: "ID Pengirim Koin Boss Domino",
      notesHint: "Konfirmasi stok penampungan dengan admin di WhatsApp.",
      isActive: true,
      isFeatured: false,
      order: 9
    },
    {
      id: "prod-unipin-bongkar",
      categoryId: "cat-voucher",
      name: "Bongkar / Convert Voucher Game",
      serviceType: "bongkar",
      gameOrBrand: "UniPin / Razer Gold",
      imageUrl: "/src/assets/images/game_voucher_play_1797539462000.jpg",
      unitLabel: "Per 100K Voucher",
      price: 89e3,
      originalPrice: null,
      minOrder: 1,
      maxOrder: 50,
      badgeText: "Rate 89%",
      requiresGameId: false,
      requiresNickname: false,
      inputPlaceholder: "Jenis voucher yang ingin dicairkan",
      notesHint: "Jangan kirim kode voucher sebelum admin membalas di WhatsApp.",
      isActive: true,
      isFeatured: false,
      order: 10
    }
  ],
  paymentMethods: [
    {
      id: "pay-bca",
      name: "Bank BCA",
      type: "bank",
      supportFor: "both",
      accountNumber: "8820194821",
      accountName: "Studio Games Store",
      isActive: true
    },
    {
      id: "pay-bri",
      name: "Bank BRI",
      type: "bank",
      supportFor: "both",
      accountNumber: "039101004928501",
      accountName: "Studio Games Store",
      isActive: true
    },
    {
      id: "pay-mandiri",
      name: "Bank Mandiri",
      type: "bank",
      supportFor: "both",
      accountNumber: "1370019284751",
      accountName: "Studio Games Store",
      isActive: true
    },
    {
      id: "pay-dana",
      name: "DANA",
      type: "ewallet",
      supportFor: "both",
      accountNumber: "081234567890",
      accountName: "Studio Games Store",
      isActive: true
    },
    {
      id: "pay-ovo",
      name: "OVO",
      type: "ewallet",
      supportFor: "both",
      accountNumber: "081234567890",
      accountName: "Studio Games Store",
      isActive: true
    },
    {
      id: "pay-gopay",
      name: "GoPay",
      type: "ewallet",
      supportFor: "both",
      accountNumber: "081234567890",
      accountName: "Studio Games Store",
      isActive: true
    },
    {
      id: "pay-qris",
      name: "QRIS Semua Bank & E-Wallet",
      type: "qris",
      supportFor: "topup",
      accountNumber: "Minta QRIS di WhatsApp",
      accountName: "Studio Games Store",
      isActive: true
    }
  ],
  orders: []
};
function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (IS_VERCEL && !fs.existsSync(STORE_FILE) && fs.existsSync(SEED_STORE_FILE)) {
    try {
      fs.copyFileSync(SEED_STORE_FILE, STORE_FILE);
    } catch {
    }
  }
}
function ensureUploadDir() {
  ensureDataDir();
  if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  }
}
function atomicWriteJson(targetPath, payload) {
  ensureDataDir();
  const tempPath = `${targetPath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(payload, null, 2), "utf-8");
  fs.renameSync(tempPath, targetPath);
}
var LEGACY_IMAGE_MAP = {
  "/src/assets/images/hero_digital_store_1797474517844.jpg": "/src/assets/images/higgs_banner_violet_theme_1797540706514.jpg",
  "/src/assets/images/game_hero_banner_1797538432922.jpg": "/src/assets/images/higgs_banner_violet_theme_1797540706514.jpg",
  "/assets/aistudio/Higgs_domino-detailbanner-JM_20241209093931453_069d98d4.jpg": "/src/assets/images/higgs_banner_violet_theme_1797540706514.jpg",
  "/src/assets/images/cat_game_coins_1797474518765.jpg": "/src/assets/images/game_royal_dream_1797539461097.jpg",
  "/src/assets/images/cat_diamond_topup_1797474516794.jpg": "/src/assets/images/game_mobile_legends_1797539462009.jpg",
  "/src/assets/images/cat_ewallet_cashout_1797474517397.jpg": "/src/assets/images/game_higgs_domino_1797539459875.jpg",
  "/src/assets/images/cat_voucher_gift_1797474519425.jpg": "/src/assets/images/game_voucher_play_1797539462000.jpg"
};
function inferGameImageUrlServer(gameOrBrand, productName) {
  const haystack = `${gameOrBrand ?? ""} ${productName ?? ""}`.toLowerCase();
  if (haystack.includes("royal dream")) {
    return "/src/assets/images/game_royal_dream_1797539461097.jpg";
  }
  if (haystack.includes("higgs domino") || haystack.includes("higgs")) {
    return "/src/assets/images/game_higgs_domino_1797539459875.jpg";
  }
  if (haystack.includes("mobile legends") || haystack.includes("mlbb")) {
    return "/src/assets/images/game_mobile_legends_1797539462009.jpg";
  }
  if (haystack.includes("free fire")) {
    return "/src/assets/images/game_free_fire_1797539461087.jpg";
  }
  if (haystack.includes("boss domino")) {
    return "/src/assets/images/game_boss_domino_1797539462450.jpg";
  }
  if (haystack.includes("google play") || haystack.includes("unipin") || haystack.includes("razer") || haystack.includes("voucher")) {
    return "/src/assets/images/game_voucher_play_1797539462000.jpg";
  }
  return "";
}
function readStoreData() {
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
    const raw = fs.readFileSync(STORE_FILE, "utf-8");
    const parsed = JSON.parse(raw);
    const rawConfig = { ...DEFAULT_STORE_DATA.config, ...parsed.config ?? {} };
    if (LEGACY_IMAGE_MAP[rawConfig.heroImageUrl]) {
      rawConfig.heroImageUrl = LEGACY_IMAGE_MAP[rawConfig.heroImageUrl];
    }
    const rawCategories = Array.isArray(parsed.categories) ? parsed.categories : DEFAULT_STORE_DATA.categories;
    const categories = rawCategories.map((c) => ({
      ...c,
      imageUrl: LEGACY_IMAGE_MAP[c.imageUrl] ?? c.imageUrl
    }));
    const rawProducts = Array.isArray(parsed.products) ? parsed.products : DEFAULT_STORE_DATA.products;
    const products = rawProducts.map((p) => {
      const mapped = p.imageUrl ? LEGACY_IMAGE_MAP[p.imageUrl] ?? p.imageUrl : "";
      return {
        ...p,
        imageUrl: mapped || inferGameImageUrlServer(p.gameOrBrand, p.name) || void 0
      };
    });
    return {
      config: rawConfig,
      categories,
      products,
      paymentMethods: Array.isArray(parsed.paymentMethods) ? parsed.paymentMethods : DEFAULT_STORE_DATA.paymentMethods,
      orders: Array.isArray(parsed.orders) ? parsed.orders : []
    };
  } catch {
    return structuredClone(DEFAULT_STORE_DATA);
  }
}
function writeStoreData(data) {
  atomicWriteJson(STORE_FILE, data);
}
function normalizeWhatsappNumberServer(raw) {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("0")) return `62${digits.slice(1)}`;
  if (digits.startsWith("8")) return `62${digits}`;
  return digits;
}
function formatIDRServer(amount) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0
  }).format(Math.round(amount));
}
function buildOrderWhatsappUrl(config, order) {
  const greeting = order.serviceType === "topup" ? config.whatsappGreetingTopup : config.whatsappGreetingBongkar;
  const lines = [
    greeting,
    "",
    `Kode Order: ${order.orderCode}`,
    `Layanan: ${order.serviceType === "topup" ? "TOPUP (BELI)" : "BONGKAR (JUAL)"}`,
    `Produk: ${order.productName}`,
    `Jumlah: ${order.quantity}x (${formatIDRServer(order.unitPrice)}/unit)`,
    `${order.serviceType === "topup" ? "Total Bayar" : "Total Pencairan"}: ${formatIDRServer(order.totalAmount)}`
  ];
  if (order.gameId) {
    lines.push(`ID Game / Akun: ${order.gameId}`);
  }
  if (order.nickname) {
    lines.push(`Nickname: ${order.nickname}`);
  }
  if (order.serviceType === "topup") {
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
  lines.push("", "Mohon diproses ya Admin. Terima kasih!");
  const phone = normalizeWhatsappNumberServer(config.whatsappNumber);
  return `https://wa.me/${phone}?text=${encodeURIComponent(lines.join("\n"))}`;
}

// server/auth.ts
var ADMIN_AUTH_FILE = path2.join(DATA_DIR, "admin.json");
var EPHEMERAL_SESSION_SECRET = crypto.randomBytes(32).toString("hex");
function getSessionSecret() {
  const envSecret = process.env.SESSION_SECRET?.trim();
  return envSecret && envSecret.length >= 16 ? envSecret : EPHEMERAL_SESSION_SECRET;
}
function getEnvAdminPasscode() {
  return process.env.ADMIN_PASSCODE?.trim() ?? "";
}
function readStoredCredential() {
  if (!fs2.existsSync(ADMIN_AUTH_FILE)) {
    return null;
  }
  try {
    const raw = fs2.readFileSync(ADMIN_AUTH_FILE, "utf-8");
    const parsed = JSON.parse(raw);
    if (typeof parsed.salt === "string" && typeof parsed.hash === "string") {
      return {
        salt: parsed.salt,
        hash: parsed.hash,
        updatedAt: parsed.updatedAt ?? (/* @__PURE__ */ new Date()).toISOString()
      };
    }
    return null;
  } catch {
    return null;
  }
}
function getAuthStatus() {
  const envPass = getEnvAdminPasscode();
  if (envPass.length > 0) {
    return { needsSetup: false, envOverride: true };
  }
  const stored = readStoredCredential();
  return { needsSetup: stored === null, envOverride: false };
}
function timingSafeStringMatch(a, b) {
  const digestA = crypto.createHash("sha256").update(a).digest();
  const digestB = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(digestA, digestB);
}
function hashPassword(password, salt) {
  return crypto.scryptSync(password, salt, 64).toString("hex");
}
function setupInitialAdminPassword(password) {
  const status = getAuthStatus();
  if (!status.needsSetup) {
    return false;
  }
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = hashPassword(password, salt);
  atomicWriteJson(ADMIN_AUTH_FILE, {
    salt,
    hash,
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  });
  return true;
}
function verifyAdminPassword(password) {
  const envPass = getEnvAdminPasscode();
  if (envPass.length > 0) {
    return timingSafeStringMatch(password, envPass);
  }
  const stored = readStoredCredential();
  if (!stored) {
    return false;
  }
  const derived = crypto.scryptSync(password, stored.salt, 64);
  const storedBuf = Buffer.from(stored.hash, "hex");
  if (derived.length !== storedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(derived, storedBuf);
}
function updateAdminPassword(newPassword) {
  if (getEnvAdminPasscode().length > 0) {
    return {
      ok: false,
      error: "Password admin dikelola oleh environment variable ADMIN_PASSCODE."
    };
  }
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = hashPassword(newPassword, salt);
  atomicWriteJson(ADMIN_AUTH_FILE, {
    salt,
    hash,
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  });
  return { ok: true };
}
function issueAdminToken() {
  const expiresAt = Date.now() + 24 * 60 * 60 * 1e3;
  const payload = Buffer.from(
    JSON.stringify({ role: "admin", exp: expiresAt, nonce: crypto.randomBytes(8).toString("hex") })
  ).toString("base64url");
  const sig = crypto.createHmac("sha256", getSessionSecret()).update(payload).digest("base64url");
  return { token: `${payload}.${sig}`, expiresAt };
}
function verifyAdminToken(token) {
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  if (!payload || !sig) return false;
  const expectedSig = crypto.createHmac("sha256", getSessionSecret()).update(payload).digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return false;
  }
  try {
    const decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf-8"));
    if (decoded.role !== "admin") return false;
    if (typeof decoded.exp !== "number" || decoded.exp < Date.now()) return false;
    return true;
  } catch {
    return false;
  }
}
function requireAdmin(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({ error: "Sesi admin tidak ditemukan atau telah berakhir." });
    return;
  }
  const token = authHeader.slice("Bearer ".length).trim();
  if (!verifyAdminToken(token)) {
    res.status(401).json({ error: "Token admin tidak valid atau sudah kedaluwarsa." });
    return;
  }
  next();
}

// server/createApiApp.ts
function cleanStr(val, maxLen) {
  if (typeof val !== "string") return "";
  return val.trim().slice(0, maxLen);
}
function cleanPositiveInt(val, fallback, min = 0, max = 1e9) {
  const n = typeof val === "number" ? val : Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}
function cleanImageUrl(val, fallback = "") {
  if (typeof val !== "string") return fallback;
  const trimmed = val.trim().slice(0, 500);
  if (!trimmed) return "";
  if (trimmed.startsWith("/")) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
  } catch {
    return fallback;
  }
  return fallback;
}
function detectImageExtension(buf) {
  if (buf.length >= 8 && buf[0] === 137 && buf[1] === 80 && buf[2] === 78 && buf[3] === 71) {
    return "png";
  }
  if (buf.length >= 3 && buf[0] === 255 && buf[1] === 216 && buf[2] === 255) {
    return "jpg";
  }
  if (buf.length >= 6 && buf.subarray(0, 4).toString("ascii") === "GIF8") {
    return "gif";
  }
  if (buf.length >= 12 && buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP") {
    return "webp";
  }
  return null;
}
function createApiApp() {
  ensureUploadDir();
  const app = express();
  app.use("/api/admin/upload-image", express.json({ limit: "4mb" }));
  app.use(express.json({ limit: "1mb" }));
  app.use("/uploads", express.static(UPLOAD_DIR, { maxAge: "7d" }));
  app.use("/api/uploads", express.static(UPLOAD_DIR, { maxAge: "7d" }));
  const seedUploadDir = path3.resolve(process.cwd(), "data", "uploads");
  if (seedUploadDir !== UPLOAD_DIR && fs3.existsSync(seedUploadDir)) {
    app.use("/uploads", express.static(seedUploadDir, { maxAge: "7d" }));
    app.use("/api/uploads", express.static(seedUploadDir, { maxAge: "7d" }));
  }
  app.use("/api", (_req, res, next) => {
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
    res.setHeader("Pragma", "no-cache");
    res.setHeader("Expires", "0");
    next();
  });
  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });
  app.get("/api/store", (_req, res) => {
    const data = readStoreData();
    res.json({
      config: data.config,
      categories: [...data.categories].sort((a, b) => a.order - b.order),
      products: [...data.products].sort((a, b) => a.order - b.order),
      paymentMethods: data.paymentMethods
    });
  });
  app.post("/api/orders", (req, res) => {
    const body = req.body;
    const productId = cleanStr(body.productId, 80);
    const gameId = cleanStr(body.gameId, 100);
    const nickname = cleanStr(body.nickname, 80);
    const paymentOrPayoutMethod = cleanStr(body.paymentOrPayoutMethod, 80);
    const accountNumber = cleanStr(body.accountNumber, 80);
    const accountName = cleanStr(body.accountName, 80);
    const customerWhatsapp = cleanStr(body.customerWhatsapp, 30);
    const notes = cleanStr(body.notes, 300);
    const data = readStoreData();
    const product = data.products.find((p) => p.id === productId && p.isActive);
    if (!product) {
      res.status(404).json({ error: "Produk tidak ditemukan atau sedang nonaktif." });
      return;
    }
    const quantity = cleanPositiveInt(
      body.quantity,
      product.minOrder,
      product.minOrder,
      product.maxOrder
    );
    if (product.requiresGameId && !gameId) {
      res.status(400).json({ error: "ID Game / Akun wajib diisi untuk produk ini." });
      return;
    }
    if (!paymentOrPayoutMethod) {
      res.status(400).json({ error: "Pilih metode pembayaran atau rekening pencairan." });
      return;
    }
    if (product.serviceType === "bongkar" && (!accountNumber || !accountName)) {
      res.status(400).json({
        error: "Nomor rekening / e-wallet dan nama penerima wajib diisi untuk transaksi Bongkar."
      });
      return;
    }
    const category = data.categories.find((c) => c.id === product.categoryId);
    const unitPrice = product.price;
    const totalAmount = unitPrice * quantity;
    const orderCode = `PA-${(/* @__PURE__ */ new Date()).toISOString().slice(2, 10).replace(/-/g, "")}-${crypto2.randomInt(1e3, 9999).toString()}`;
    const newOrder = {
      id: `ord-${crypto2.randomUUID()}`,
      orderCode,
      serviceType: product.serviceType,
      productId: product.id,
      productName: product.name,
      categoryName: category?.name ?? product.gameOrBrand,
      gameId,
      nickname,
      quantity,
      unitPrice,
      totalAmount,
      paymentOrPayoutMethod,
      accountNumber,
      accountName,
      customerWhatsapp,
      notes,
      status: "pending_wa",
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    data.orders = [newOrder, ...data.orders].slice(0, 500);
    writeStoreData(data);
    const whatsappUrl = buildOrderWhatsappUrl(data.config, newOrder);
    res.status(201).json({
      order: newOrder,
      whatsappUrl
    });
  });
  app.post("/api/orders/status-check", (req, res) => {
    const body = req.body;
    const rawCodes = Array.isArray(body.orderCodes) ? body.orderCodes : [];
    const requestedCodes = rawCodes.slice(0, 30).map((c) => cleanStr(c, 30).toUpperCase()).filter((c) => /^PA-\d{6}-\d{4}$/.test(c));
    if (requestedCodes.length === 0) {
      res.json({ statuses: {} });
      return;
    }
    const codeSet = new Set(requestedCodes);
    const data = readStoreData();
    const statuses = {};
    for (const order of data.orders) {
      if (codeSet.has(order.orderCode.toUpperCase())) {
        statuses[order.orderCode] = order.status;
      }
    }
    res.json({ statuses });
  });
  app.get("/api/orders/lookup", (req, res) => {
    const code = cleanStr(req.query.code, 30).toUpperCase();
    if (!/^PA-\d{6}-\d{4}$/.test(code)) {
      res.status(400).json({ error: "Format kode order tidak valid (contoh: PA-261217-1234)." });
      return;
    }
    const data = readStoreData();
    const matched = data.orders.find((o) => o.orderCode.toUpperCase() === code);
    if (!matched) {
      res.status(404).json({ error: "Kode order tidak ditemukan." });
      return;
    }
    res.json({
      summary: {
        orderCode: matched.orderCode,
        serviceType: matched.serviceType,
        productName: matched.productName,
        quantity: matched.quantity,
        totalAmount: matched.totalAmount,
        status: matched.status,
        createdAt: matched.createdAt
      }
    });
  });
  app.get("/api/admin/auth-status", (_req, res) => {
    res.json(getAuthStatus());
  });
  app.post("/api/admin/setup", (req, res) => {
    const body = req.body;
    const password = typeof body.password === "string" ? body.password : "";
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: "Password minimal 6 karakter dan maksimal 128 karakter." });
      return;
    }
    const created = setupInitialAdminPassword(password);
    if (!created) {
      res.status(409).json({ error: "Password admin sudah dikonfigurasi sebelumnya." });
      return;
    }
    const session = issueAdminToken();
    res.status(201).json(session);
  });
  app.post("/api/admin/login", (req, res) => {
    const status = getAuthStatus();
    if (status.needsSetup) {
      res.status(400).json({
        error: "Admin belum diinisialisasi. Buat password admin terlebih dahulu."
      });
      return;
    }
    const body = req.body;
    const password = typeof body.password === "string" ? body.password : "";
    if (!password || !verifyAdminPassword(password)) {
      res.status(401).json({ error: "Password admin tidak sesuai." });
      return;
    }
    const session = issueAdminToken();
    res.json(session);
  });
  app.post("/api/admin/change-password", requireAdmin, (req, res) => {
    const body = req.body;
    const currentPassword = typeof body.currentPassword === "string" ? body.currentPassword : "";
    const newPassword = typeof body.newPassword === "string" ? body.newPassword : "";
    if (!verifyAdminPassword(currentPassword)) {
      res.status(401).json({ error: "Password saat ini salah." });
      return;
    }
    if (newPassword.length < 6 || newPassword.length > 128) {
      res.status(400).json({ error: "Password baru minimal 6 karakter." });
      return;
    }
    const result = updateAdminPassword(newPassword);
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.json({ ok: true });
  });
  app.get("/api/admin/dashboard", requireAdmin, (_req, res) => {
    const data = readStoreData();
    res.json({
      config: data.config,
      categories: [...data.categories].sort((a, b) => a.order - b.order),
      products: [...data.products].sort((a, b) => a.order - b.order),
      paymentMethods: data.paymentMethods,
      orders: data.orders
    });
  });
  app.put("/api/admin/config", requireAdmin, (req, res) => {
    const body = req.body;
    const data = readStoreData();
    const prev = data.config;
    const rawTestimonials = Array.isArray(body.testimonials) ? body.testimonials : prev.testimonials;
    const testimonials = rawTestimonials.slice(0, 12).map((item, idx) => {
      const t = item;
      return {
        id: cleanStr(t.id, 60) || `testi-${idx + 1}`,
        customerName: cleanStr(t.customerName, 80) || "Pelanggan",
        serviceLabel: cleanStr(t.serviceLabel, 80) || "Topup / Bongkar",
        quote: cleanStr(t.quote, 360) || "",
        dateLabel: cleanStr(t.dateLabel, 40) || "2026"
      };
    });
    const nextWa = normalizeWhatsappNumberServer(
      cleanStr(body.whatsappNumber, 25) || prev.whatsappNumber
    );
    if (nextWa.length < 8) {
      res.status(400).json({ error: "Nomor WhatsApp admin tidak valid." });
      return;
    }
    const updatedConfig = {
      storeName: cleanStr(body.storeName, 80) || prev.storeName,
      tagline: cleanStr(body.tagline, 120) || prev.tagline,
      heroTitle: cleanStr(body.heroTitle, 140) || prev.heroTitle,
      heroSubtitle: cleanStr(body.heroSubtitle, 320) || prev.heroSubtitle,
      heroImageUrl: cleanImageUrl(body.heroImageUrl, prev.heroImageUrl) || prev.heroImageUrl,
      whatsappNumber: nextWa,
      whatsappGreetingTopup: cleanStr(body.whatsappGreetingTopup, 200) || prev.whatsappGreetingTopup,
      whatsappGreetingBongkar: cleanStr(body.whatsappGreetingBongkar, 200) || prev.whatsappGreetingBongkar,
      operationalHours: cleanStr(body.operationalHours, 80) || prev.operationalHours,
      announcementEnabled: typeof body.announcementEnabled === "boolean" ? body.announcementEnabled : prev.announcementEnabled,
      announcementText: cleanStr(body.announcementText, 240),
      processTimeLabel: cleanStr(body.processTimeLabel, 40) || prev.processTimeLabel,
      trustBadgeText: cleanStr(body.trustBadgeText, 60) || prev.trustBadgeText,
      footerAddress: cleanStr(body.footerAddress, 160),
      testimonials
    };
    data.config = updatedConfig;
    writeStoreData(data);
    res.json({ config: updatedConfig });
  });
  app.post("/api/admin/categories", requireAdmin, (req, res) => {
    const body = req.body;
    const name = cleanStr(body.name, 80);
    if (!name) {
      res.status(400).json({ error: "Nama kategori wajib diisi." });
      return;
    }
    const typeRaw = cleanStr(body.type, 20);
    const type = typeRaw === "topup" || typeRaw === "bongkar" || typeRaw === "both" ? typeRaw : "both";
    const data = readStoreData();
    const slug = cleanStr(body.slug, 80) || name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
    const category = {
      id: `cat-${crypto2.randomUUID().slice(0, 8)}`,
      name,
      slug,
      type,
      description: cleanStr(body.description, 220),
      imageUrl: cleanImageUrl(
        body.imageUrl,
        "/src/assets/images/game_koin_domino_1797538433539.jpg"
      ),
      order: cleanPositiveInt(body.order, data.categories.length + 1, 1, 999),
      isActive: typeof body.isActive === "boolean" ? body.isActive : true
    };
    data.categories.push(category);
    writeStoreData(data);
    res.status(201).json({ category });
  });
  app.put("/api/admin/categories/:id", requireAdmin, (req, res) => {
    const id = cleanStr(req.params.id, 80);
    const body = req.body;
    const data = readStoreData();
    const idx = data.categories.findIndex((c) => c.id === id);
    if (idx === -1) {
      res.status(404).json({ error: "Kategori tidak ditemukan." });
      return;
    }
    const prev = data.categories[idx];
    const typeRaw = cleanStr(body.type, 20);
    const type = typeRaw === "topup" || typeRaw === "bongkar" || typeRaw === "both" ? typeRaw : prev.type;
    const updated = {
      ...prev,
      name: cleanStr(body.name, 80) || prev.name,
      slug: cleanStr(body.slug, 80) || prev.slug,
      type,
      description: typeof body.description === "string" ? cleanStr(body.description, 220) : prev.description,
      imageUrl: typeof body.imageUrl === "string" ? cleanImageUrl(body.imageUrl, prev.imageUrl) : prev.imageUrl,
      order: body.order !== void 0 ? cleanPositiveInt(body.order, prev.order, 1, 999) : prev.order,
      isActive: typeof body.isActive === "boolean" ? body.isActive : prev.isActive
    };
    data.categories[idx] = updated;
    writeStoreData(data);
    res.json({ category: updated });
  });
  app.delete("/api/admin/categories/:id", requireAdmin, (req, res) => {
    const id = cleanStr(req.params.id, 80);
    const data = readStoreData();
    const hasProducts = data.products.some((p) => p.categoryId === id);
    if (hasProducts) {
      res.status(400).json({
        error: "Kategori masih memiliki produk. Hapus atau pindahkan produk terlebih dahulu."
      });
      return;
    }
    data.categories = data.categories.filter((c) => c.id !== id);
    writeStoreData(data);
    res.json({ ok: true });
  });
  app.post("/api/admin/products", requireAdmin, (req, res) => {
    const body = req.body;
    const name = cleanStr(body.name, 100);
    const categoryId = cleanStr(body.categoryId, 80);
    if (!name || !categoryId) {
      res.status(400).json({ error: "Nama produk dan kategori wajib diisi." });
      return;
    }
    const data = readStoreData();
    if (!data.categories.some((c) => c.id === categoryId)) {
      res.status(400).json({ error: "Kategori yang dipilih tidak ditemukan." });
      return;
    }
    const serviceType = body.serviceType === "bongkar" ? "bongkar" : "topup";
    const minOrder = cleanPositiveInt(body.minOrder, 1, 1, 1e4);
    const maxOrder = Math.max(minOrder, cleanPositiveInt(body.maxOrder, 100, 1, 1e5));
    const originalPriceRaw = body.originalPrice !== null && body.originalPrice !== void 0 && body.originalPrice !== "" ? cleanPositiveInt(body.originalPrice, 0, 0, 1e9) : null;
    const gameOrBrand = cleanStr(body.gameOrBrand, 80) || name;
    const productImageUrl = cleanImageUrl(body.imageUrl, "") || inferGameImageUrlServer(gameOrBrand, name) || void 0;
    const product = {
      id: `prod-${crypto2.randomUUID().slice(0, 8)}`,
      categoryId,
      name,
      serviceType,
      gameOrBrand,
      imageUrl: productImageUrl,
      unitLabel: cleanStr(body.unitLabel, 40) || "1 Unit",
      price: cleanPositiveInt(body.price, 1e3, 100, 1e9),
      originalPrice: originalPriceRaw && originalPriceRaw > 0 ? originalPriceRaw : null,
      minOrder,
      maxOrder,
      badgeText: cleanStr(body.badgeText, 24),
      requiresGameId: typeof body.requiresGameId === "boolean" ? body.requiresGameId : true,
      requiresNickname: typeof body.requiresNickname === "boolean" ? body.requiresNickname : false,
      inputPlaceholder: cleanStr(body.inputPlaceholder, 120) || "Masukkan ID akun game",
      notesHint: cleanStr(body.notesHint, 200),
      isActive: typeof body.isActive === "boolean" ? body.isActive : true,
      isFeatured: typeof body.isFeatured === "boolean" ? body.isFeatured : false,
      order: cleanPositiveInt(body.order, data.products.length + 1, 1, 9999)
    };
    data.products.push(product);
    writeStoreData(data);
    res.status(201).json({ product });
  });
  app.put("/api/admin/products/:id", requireAdmin, (req, res) => {
    const id = cleanStr(req.params.id, 80);
    const body = req.body;
    const data = readStoreData();
    const idx = data.products.findIndex((p) => p.id === id);
    if (idx === -1) {
      res.status(404).json({ error: "Produk tidak ditemukan." });
      return;
    }
    const prev = data.products[idx];
    const nextCategoryId = cleanStr(body.categoryId, 80) || prev.categoryId;
    if (!data.categories.some((c) => c.id === nextCategoryId)) {
      res.status(400).json({ error: "Kategori tidak ditemukan." });
      return;
    }
    const minOrder = body.minOrder !== void 0 ? cleanPositiveInt(body.minOrder, prev.minOrder, 1, 1e4) : prev.minOrder;
    const maxOrder = Math.max(
      minOrder,
      body.maxOrder !== void 0 ? cleanPositiveInt(body.maxOrder, prev.maxOrder, 1, 1e5) : prev.maxOrder
    );
    let originalPrice = prev.originalPrice;
    if (body.originalPrice === null || body.originalPrice === "") {
      originalPrice = null;
    } else if (body.originalPrice !== void 0) {
      const parsedOrig = cleanPositiveInt(body.originalPrice, 0, 0, 1e9);
      originalPrice = parsedOrig > 0 ? parsedOrig : null;
    }
    const nextName = cleanStr(body.name, 100) || prev.name;
    const nextGameOrBrand = cleanStr(body.gameOrBrand, 80) || prev.gameOrBrand;
    const nextImageUrl = typeof body.imageUrl === "string" ? cleanImageUrl(body.imageUrl, "") || inferGameImageUrlServer(nextGameOrBrand, nextName) || void 0 : prev.imageUrl || inferGameImageUrlServer(nextGameOrBrand, nextName) || void 0;
    const updated = {
      ...prev,
      categoryId: nextCategoryId,
      name: nextName,
      serviceType: body.serviceType === "bongkar" || body.serviceType === "topup" ? body.serviceType : prev.serviceType,
      gameOrBrand: nextGameOrBrand,
      imageUrl: nextImageUrl,
      unitLabel: cleanStr(body.unitLabel, 40) || prev.unitLabel,
      price: body.price !== void 0 ? cleanPositiveInt(body.price, prev.price, 100, 1e9) : prev.price,
      originalPrice,
      minOrder,
      maxOrder,
      badgeText: typeof body.badgeText === "string" ? cleanStr(body.badgeText, 24) : prev.badgeText,
      requiresGameId: typeof body.requiresGameId === "boolean" ? body.requiresGameId : prev.requiresGameId,
      requiresNickname: typeof body.requiresNickname === "boolean" ? body.requiresNickname : prev.requiresNickname,
      inputPlaceholder: typeof body.inputPlaceholder === "string" ? cleanStr(body.inputPlaceholder, 120) : prev.inputPlaceholder,
      notesHint: typeof body.notesHint === "string" ? cleanStr(body.notesHint, 200) : prev.notesHint,
      isActive: typeof body.isActive === "boolean" ? body.isActive : prev.isActive,
      isFeatured: typeof body.isFeatured === "boolean" ? body.isFeatured : prev.isFeatured,
      order: body.order !== void 0 ? cleanPositiveInt(body.order, prev.order, 1, 9999) : prev.order
    };
    data.products[idx] = updated;
    writeStoreData(data);
    res.json({ product: updated });
  });
  app.delete("/api/admin/products/:id", requireAdmin, (req, res) => {
    const id = cleanStr(req.params.id, 80);
    const data = readStoreData();
    data.products = data.products.filter((p) => p.id !== id);
    writeStoreData(data);
    res.json({ ok: true });
  });
  app.post("/api/admin/products/bulk-price", requireAdmin, (req, res) => {
    const body = req.body;
    const updates = Array.isArray(body.updates) ? body.updates : [];
    const data = readStoreData();
    const map = /* @__PURE__ */ new Map();
    for (const item of updates) {
      const entry = item;
      const id = cleanStr(entry.id, 80);
      if (!id) continue;
      const price = cleanPositiveInt(entry.price, 0, 100, 1e9);
      if (price < 100) continue;
      let originalPrice = void 0;
      if (entry.originalPrice === null || entry.originalPrice === "") {
        originalPrice = null;
      } else if (entry.originalPrice !== void 0) {
        const parsed = cleanPositiveInt(entry.originalPrice, 0, 0, 1e9);
        originalPrice = parsed > 0 ? parsed : null;
      }
      map.set(id, { price, originalPrice });
    }
    let updatedCount = 0;
    data.products = data.products.map((p) => {
      const patch = map.get(p.id);
      if (!patch) return p;
      updatedCount += 1;
      return {
        ...p,
        price: patch.price,
        originalPrice: patch.originalPrice !== void 0 ? patch.originalPrice : p.originalPrice
      };
    });
    writeStoreData(data);
    res.json({ updatedCount, products: data.products });
  });
  app.post("/api/admin/payment-methods", requireAdmin, (req, res) => {
    const body = req.body;
    const name = cleanStr(body.name, 60);
    if (!name) {
      res.status(400).json({ error: "Nama bank atau e-wallet wajib diisi." });
      return;
    }
    const typeRaw = cleanStr(body.type, 20);
    const type = typeRaw === "ewallet" || typeRaw === "qris" || typeRaw === "bank" ? typeRaw : "bank";
    const supportRaw = cleanStr(body.supportFor, 20);
    const supportFor = supportRaw === "topup" || supportRaw === "bongkar" || supportRaw === "both" ? supportRaw : "both";
    const data = readStoreData();
    const method = {
      id: `pay-${crypto2.randomUUID().slice(0, 8)}`,
      name,
      type,
      supportFor,
      accountNumber: cleanStr(body.accountNumber, 80) || "-",
      accountName: cleanStr(body.accountName, 80) || data.config.storeName,
      isActive: typeof body.isActive === "boolean" ? body.isActive : true
    };
    data.paymentMethods.push(method);
    writeStoreData(data);
    res.status(201).json({ paymentMethod: method });
  });
  app.put("/api/admin/payment-methods/:id", requireAdmin, (req, res) => {
    const id = cleanStr(req.params.id, 80);
    const body = req.body;
    const data = readStoreData();
    const idx = data.paymentMethods.findIndex((m) => m.id === id);
    if (idx === -1) {
      res.status(404).json({ error: "Metode pembayaran tidak ditemukan." });
      return;
    }
    const prev = data.paymentMethods[idx];
    const typeRaw = cleanStr(body.type, 20);
    const type = typeRaw === "ewallet" || typeRaw === "qris" || typeRaw === "bank" ? typeRaw : prev.type;
    const supportRaw = cleanStr(body.supportFor, 20);
    const supportFor = supportRaw === "topup" || supportRaw === "bongkar" || supportRaw === "both" ? supportRaw : prev.supportFor;
    const updated = {
      ...prev,
      name: cleanStr(body.name, 60) || prev.name,
      type,
      supportFor,
      accountNumber: typeof body.accountNumber === "string" ? cleanStr(body.accountNumber, 80) : prev.accountNumber,
      accountName: typeof body.accountName === "string" ? cleanStr(body.accountName, 80) : prev.accountName,
      isActive: typeof body.isActive === "boolean" ? body.isActive : prev.isActive
    };
    data.paymentMethods[idx] = updated;
    writeStoreData(data);
    res.json({ paymentMethod: updated });
  });
  app.delete("/api/admin/payment-methods/:id", requireAdmin, (req, res) => {
    const id = cleanStr(req.params.id, 80);
    const data = readStoreData();
    data.paymentMethods = data.paymentMethods.filter((m) => m.id !== id);
    writeStoreData(data);
    res.json({ ok: true });
  });
  app.patch("/api/admin/orders/:id", requireAdmin, (req, res) => {
    const id = cleanStr(req.params.id, 80);
    const body = req.body;
    const statusRaw = cleanStr(body.status, 30);
    const validStatuses = ["pending_wa", "processed", "completed", "cancelled"];
    if (!validStatuses.includes(statusRaw)) {
      res.status(400).json({ error: "Status pesanan tidak valid." });
      return;
    }
    const data = readStoreData();
    const idx = data.orders.findIndex((o) => o.id === id);
    if (idx === -1) {
      res.status(404).json({ error: "Pesanan tidak ditemukan." });
      return;
    }
    data.orders[idx] = { ...data.orders[idx], status: statusRaw };
    writeStoreData(data);
    res.json({ order: data.orders[idx] });
  });
  app.delete("/api/admin/orders/:id", requireAdmin, (req, res) => {
    const id = cleanStr(req.params.id, 80);
    const data = readStoreData();
    data.orders = data.orders.filter((o) => o.id !== id);
    writeStoreData(data);
    res.json({ ok: true });
  });
  app.post("/api/admin/upload-image", requireAdmin, (req, res) => {
    const body = req.body;
    const dataUrl = typeof body.dataUrl === "string" ? body.dataUrl.trim() : "";
    const match = /^data:image\/(png|jpeg|jpg|webp|gif);base64,([A-Za-z0-9+/=\r\n]+)$/.exec(
      dataUrl
    );
    if (!match) {
      res.status(400).json({ error: "Format gambar harus PNG, JPG, WebP, atau GIF." });
      return;
    }
    const base64Clean = match[2].replace(/\s+/g, "");
    const buffer = Buffer.from(base64Clean, "base64");
    if (buffer.length === 0 || buffer.length > 2 * 1024 * 1024) {
      res.status(400).json({ error: "Ukuran gambar maksimal 2 MB." });
      return;
    }
    const detectedExt = detectImageExtension(buffer);
    if (!detectedExt) {
      res.status(400).json({ error: "Isi file tidak valid sebagai gambar PNG, JPG, WebP, atau GIF." });
      return;
    }
    const safeFilename = `prod-${Date.now()}-${crypto2.randomUUID().slice(0, 8)}.${detectedExt}`;
    const resolvedTarget = path3.resolve(UPLOAD_DIR, safeFilename);
    if (!resolvedTarget.startsWith(UPLOAD_DIR + path3.sep)) {
      res.status(400).json({ error: "Nama file tidak valid." });
      return;
    }
    ensureUploadDir();
    fs3.writeFileSync(resolvedTarget, buffer);
    res.status(201).json({ url: `/uploads/${safeFilename}` });
  });
  return app;
}

// server/vercelHandler.ts
var cachedApp = null;
function getApp() {
  if (!cachedApp) {
    cachedApp = createApiApp();
  }
  return cachedApp;
}
function handler(req, res) {
  try {
    const rawUrl = req.url || "/";
    if (!rawUrl.startsWith("/api") && !rawUrl.startsWith("/uploads")) {
      req.url = `/api${rawUrl.startsWith("/") ? rawUrl : `/${rawUrl}`}`;
    }
    const app = getApp();
    return app(req, res);
  } catch (err) {
    console.error("Vercel API handler error:", err);
    if (!res.headersSent) {
      res.status(500).json({
        error: "Terjadi kesalahan internal pada server API."
      });
    }
  }
}
export {
  handler as default
};
