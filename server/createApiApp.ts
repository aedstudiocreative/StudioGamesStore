import crypto from 'crypto';
import express, { type Express } from 'express';
import fs from 'fs';
import path from 'path';
import {
  getAuthStatus,
  issueAdminToken,
  requireAdmin,
  setupInitialAdminPassword,
  updateAdminPassword,
  verifyAdminPassword,
} from './auth';
import {
  UPLOAD_DIR,
  buildOrderWhatsappUrl,
  ensureUploadDir,
  inferGameImageUrlServer,
  normalizeWhatsappNumberServer,
  readStoreData,
  writeStoreData,
} from './storeDb';
import type {
  Category,
  OrderStatus,
  PaymentMethod,
  Product,
  StoreConfig,
  WhatsappOrder,
} from '../src/types/store';

function cleanStr(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function cleanPositiveInt(val: unknown, fallback: number, min = 0, max = 1_000_000_000): number {
  const n = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

function cleanImageUrl(val: unknown, fallback = ''): string {
  if (typeof val !== 'string') return fallback;
  const trimmed = val.trim().slice(0, 500);
  if (!trimmed) return '';
  if (trimmed.startsWith('/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return fallback;
  }
  return fallback;
}

function detectImageExtension(buf: Buffer): 'png' | 'jpg' | 'webp' | 'gif' | null {
  if (buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return 'png';
  }
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'jpg';
  }
  if (buf.length >= 6 && buf.subarray(0, 4).toString('ascii') === 'GIF8') {
    return 'gif';
  }
  if (
    buf.length >= 12 &&
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }
  return null;
}

export function createApiApp(): Express {
  ensureUploadDir();
  const app = express();
  app.use('/api/admin/upload-image', express.json({ limit: '4mb' }));
  app.use(express.json({ limit: '1mb' }));
  app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '7d' }));
  app.use('/api/uploads', express.static(UPLOAD_DIR, { maxAge: '7d' }));

  const seedUploadDir = path.resolve(process.cwd(), 'data', 'uploads');
  if (seedUploadDir !== UPLOAD_DIR && fs.existsSync(seedUploadDir)) {
    app.use('/uploads', express.static(seedUploadDir, { maxAge: '7d' }));
    app.use('/api/uploads', express.static(seedUploadDir, { maxAge: '7d' }));
  }

  app.use('/api', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    next();
  });

  // Health endpoint
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Public Storefront Data (omits orders & admin credentials)
  app.get('/api/store', (_req, res) => {
    const data = readStoreData();
    res.json({
      config: data.config,
      categories: [...data.categories].sort((a, b) => a.order - b.order),
      products: [...data.products].sort((a, b) => a.order - b.order),
      paymentMethods: data.paymentMethods,
    });
  });

  // Public Order Intent -> Logs order and returns authoritative WhatsApp URL
  app.post('/api/orders', (req, res) => {
    const body = req.body as Record<string, unknown>;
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
      res.status(404).json({ error: 'Produk tidak ditemukan atau sedang nonaktif.' });
      return;
    }

    const quantity = cleanPositiveInt(
      body.quantity,
      product.minOrder,
      product.minOrder,
      product.maxOrder
    );
    if (product.requiresGameId && !gameId) {
      res.status(400).json({ error: 'ID Game / Akun wajib diisi untuk produk ini.' });
      return;
    }
    if (!paymentOrPayoutMethod) {
      res.status(400).json({ error: 'Pilih metode pembayaran atau rekening pencairan.' });
      return;
    }
    if (product.serviceType === 'bongkar' && (!accountNumber || !accountName)) {
      res.status(400).json({
        error: 'Nomor rekening / e-wallet dan nama penerima wajib diisi untuk transaksi Bongkar.',
      });
      return;
    }

    const category = data.categories.find((c) => c.id === product.categoryId);
    const unitPrice = product.price;
    const totalAmount = unitPrice * quantity;
    const orderCode = `PA-${new Date().toISOString().slice(2, 10).replace(/-/g, '')}-${crypto
      .randomInt(1000, 9999)
      .toString()}`;

    const newOrder: WhatsappOrder = {
      id: `ord-${crypto.randomUUID()}`,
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
      status: 'pending_wa',
      createdAt: new Date().toISOString(),
    };

    data.orders = [newOrder, ...data.orders].slice(0, 500);
    writeStoreData(data);

    const whatsappUrl = buildOrderWhatsappUrl(data.config, newOrder);
    res.status(201).json({
      order: newOrder,
      whatsappUrl,
    });
  });

  // Public Status Sync for caller's own saved order codes (omits PII)
  app.post('/api/orders/status-check', (req, res) => {
    const body = req.body as Record<string, unknown>;
    const rawCodes = Array.isArray(body.orderCodes) ? body.orderCodes : [];
    const requestedCodes = rawCodes
      .slice(0, 30)
      .map((c) => cleanStr(c, 30).toUpperCase())
      .filter((c) => /^PA-\d{6}-\d{4}$/.test(c));

    if (requestedCodes.length === 0) {
      res.json({ statuses: {} });
      return;
    }

    const codeSet = new Set(requestedCodes);
    const data = readStoreData();
    const statuses: Record<string, OrderStatus> = {};
    for (const order of data.orders) {
      if (codeSet.has(order.orderCode.toUpperCase())) {
        statuses[order.orderCode] = order.status;
      }
    }
    res.json({ statuses });
  });

  // Public Exact Order Code Lookup (omits customer PII)
  app.get('/api/orders/lookup', (req, res) => {
    const code = cleanStr(req.query.code, 30).toUpperCase();
    if (!/^PA-\d{6}-\d{4}$/.test(code)) {
      res.status(400).json({ error: 'Format kode order tidak valid (contoh: PA-261217-1234).' });
      return;
    }

    const data = readStoreData();
    const matched = data.orders.find((o) => o.orderCode.toUpperCase() === code);
    if (!matched) {
      res.status(404).json({ error: 'Kode order tidak ditemukan.' });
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
        createdAt: matched.createdAt,
      },
    });
  });

  // Admin Auth Status
  app.get('/api/admin/auth-status', (_req, res) => {
    res.json(getAuthStatus());
  });

  // First-Run Admin Password Setup (only works once when no password exists)
  app.post('/api/admin/setup', (req, res) => {
    const body = req.body as Record<string, unknown>;
    const password = typeof body.password === 'string' ? body.password : '';
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Password minimal 6 karakter dan maksimal 128 karakter.' });
      return;
    }
    const created = setupInitialAdminPassword(password);
    if (!created) {
      res.status(409).json({ error: 'Password admin sudah dikonfigurasi sebelumnya.' });
      return;
    }
    const session = issueAdminToken();
    res.status(201).json(session);
  });

  // Admin Login
  app.post('/api/admin/login', (req, res) => {
    const status = getAuthStatus();
    if (status.needsSetup) {
      res.status(400).json({
        error: 'Admin belum diinisialisasi. Buat password admin terlebih dahulu.',
      });
      return;
    }
    const body = req.body as Record<string, unknown>;
    const password = typeof body.password === 'string' ? body.password : '';
    if (!password || !verifyAdminPassword(password)) {
      res.status(401).json({ error: 'Password admin tidak sesuai.' });
      return;
    }
    const session = issueAdminToken();
    res.json(session);
  });

  // Change Admin Password (authenticated)
  app.post('/api/admin/change-password', requireAdmin, (req, res) => {
    const body = req.body as Record<string, unknown>;
    const currentPassword = typeof body.currentPassword === 'string' ? body.currentPassword : '';
    const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';
    if (!verifyAdminPassword(currentPassword)) {
      res.status(401).json({ error: 'Password saat ini salah.' });
      return;
    }
    if (newPassword.length < 6 || newPassword.length > 128) {
      res.status(400).json({ error: 'Password baru minimal 6 karakter.' });
      return;
    }
    const result = updateAdminPassword(newPassword);
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.json({ ok: true });
  });

  // Admin Full Dashboard Payload
  app.get('/api/admin/dashboard', requireAdmin, (_req, res) => {
    const data = readStoreData();
    res.json({
      config: data.config,
      categories: [...data.categories].sort((a, b) => a.order - b.order),
      products: [...data.products].sort((a, b) => a.order - b.order),
      paymentMethods: data.paymentMethods,
      orders: data.orders,
    });
  });

  // Admin: Update Store Config
  app.put('/api/admin/config', requireAdmin, (req, res) => {
    const body = req.body as Record<string, unknown>;
    const data = readStoreData();
    const prev = data.config;

    const rawTestimonials = Array.isArray(body.testimonials)
      ? body.testimonials
      : prev.testimonials;
    const testimonials = rawTestimonials.slice(0, 12).map((item, idx) => {
      const t = item as Record<string, unknown>;
      return {
        id: cleanStr(t.id, 60) || `testi-${idx + 1}`,
        customerName: cleanStr(t.customerName, 80) || 'Pelanggan',
        serviceLabel: cleanStr(t.serviceLabel, 80) || 'Topup / Bongkar',
        quote: cleanStr(t.quote, 360) || '',
        dateLabel: cleanStr(t.dateLabel, 40) || '2026',
      };
    });

    const nextWa = normalizeWhatsappNumberServer(
      cleanStr(body.whatsappNumber, 25) || prev.whatsappNumber
    );
    if (nextWa.length < 8) {
      res.status(400).json({ error: 'Nomor WhatsApp admin tidak valid.' });
      return;
    }

    const updatedConfig: StoreConfig = {
      storeName: cleanStr(body.storeName, 80) || prev.storeName,
      tagline: cleanStr(body.tagline, 120) || prev.tagline,
      heroTitle: cleanStr(body.heroTitle, 140) || prev.heroTitle,
      heroSubtitle: cleanStr(body.heroSubtitle, 320) || prev.heroSubtitle,
      heroImageUrl: cleanImageUrl(body.heroImageUrl, prev.heroImageUrl) || prev.heroImageUrl,
      whatsappNumber: nextWa,
      whatsappGreetingTopup: cleanStr(body.whatsappGreetingTopup, 200) || prev.whatsappGreetingTopup,
      whatsappGreetingBongkar:
        cleanStr(body.whatsappGreetingBongkar, 200) || prev.whatsappGreetingBongkar,
      operationalHours: cleanStr(body.operationalHours, 80) || prev.operationalHours,
      announcementEnabled:
        typeof body.announcementEnabled === 'boolean'
          ? body.announcementEnabled
          : prev.announcementEnabled,
      announcementText: cleanStr(body.announcementText, 240),
      processTimeLabel: cleanStr(body.processTimeLabel, 40) || prev.processTimeLabel,
      trustBadgeText: cleanStr(body.trustBadgeText, 60) || prev.trustBadgeText,
      footerAddress: cleanStr(body.footerAddress, 160),
      testimonials,
    };

    data.config = updatedConfig;
    writeStoreData(data);
    res.json({ config: updatedConfig });
  });

  // Admin: Categories CRUD
  app.post('/api/admin/categories', requireAdmin, (req, res) => {
    const body = req.body as Record<string, unknown>;
    const name = cleanStr(body.name, 80);
    if (!name) {
      res.status(400).json({ error: 'Nama kategori wajib diisi.' });
      return;
    }
    const typeRaw = cleanStr(body.type, 20);
    const type =
      typeRaw === 'topup' || typeRaw === 'bongkar' || typeRaw === 'both' ? typeRaw : 'both';

    const data = readStoreData();
    const slug =
      cleanStr(body.slug, 80) ||
      name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');

    const category: Category = {
      id: `cat-${crypto.randomUUID().slice(0, 8)}`,
      name,
      slug,
      type,
      description: cleanStr(body.description, 220),
      imageUrl: cleanImageUrl(
        body.imageUrl,
        '/src/assets/images/game_koin_domino_1797538433539.jpg'
      ),
      order: cleanPositiveInt(body.order, data.categories.length + 1, 1, 999),
      isActive: typeof body.isActive === 'boolean' ? body.isActive : true,
    };

    data.categories.push(category);
    writeStoreData(data);
    res.status(201).json({ category });
  });

  app.put('/api/admin/categories/:id', requireAdmin, (req, res) => {
    const id = cleanStr(req.params.id, 80);
    const body = req.body as Record<string, unknown>;
    const data = readStoreData();
    const idx = data.categories.findIndex((c) => c.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Kategori tidak ditemukan.' });
      return;
    }
    const prev = data.categories[idx];
    const typeRaw = cleanStr(body.type, 20);
    const type =
      typeRaw === 'topup' || typeRaw === 'bongkar' || typeRaw === 'both' ? typeRaw : prev.type;

    const updated: Category = {
      ...prev,
      name: cleanStr(body.name, 80) || prev.name,
      slug: cleanStr(body.slug, 80) || prev.slug,
      type,
      description:
        typeof body.description === 'string' ? cleanStr(body.description, 220) : prev.description,
      imageUrl:
        typeof body.imageUrl === 'string'
          ? cleanImageUrl(body.imageUrl, prev.imageUrl)
          : prev.imageUrl,
      order:
        body.order !== undefined ? cleanPositiveInt(body.order, prev.order, 1, 999) : prev.order,
      isActive: typeof body.isActive === 'boolean' ? body.isActive : prev.isActive,
    };
    data.categories[idx] = updated;
    writeStoreData(data);
    res.json({ category: updated });
  });

  app.delete('/api/admin/categories/:id', requireAdmin, (req, res) => {
    const id = cleanStr(req.params.id, 80);
    const data = readStoreData();
    const hasProducts = data.products.some((p) => p.categoryId === id);
    if (hasProducts) {
      res.status(400).json({
        error: 'Kategori masih memiliki produk. Hapus atau pindahkan produk terlebih dahulu.',
      });
      return;
    }
    data.categories = data.categories.filter((c) => c.id !== id);
    writeStoreData(data);
    res.json({ ok: true });
  });

  // Admin: Products CRUD
  app.post('/api/admin/products', requireAdmin, (req, res) => {
    const body = req.body as Record<string, unknown>;
    const name = cleanStr(body.name, 100);
    const categoryId = cleanStr(body.categoryId, 80);
    if (!name || !categoryId) {
      res.status(400).json({ error: 'Nama produk dan kategori wajib diisi.' });
      return;
    }
    const data = readStoreData();
    if (!data.categories.some((c) => c.id === categoryId)) {
      res.status(400).json({ error: 'Kategori yang dipilih tidak ditemukan.' });
      return;
    }

    const serviceType = body.serviceType === 'bongkar' ? 'bongkar' : 'topup';
    const minOrder = cleanPositiveInt(body.minOrder, 1, 1, 10000);
    const maxOrder = Math.max(minOrder, cleanPositiveInt(body.maxOrder, 100, 1, 100000));
    const originalPriceRaw =
      body.originalPrice !== null && body.originalPrice !== undefined && body.originalPrice !== ''
        ? cleanPositiveInt(body.originalPrice, 0, 0, 1_000_000_000)
        : null;

    const gameOrBrand = cleanStr(body.gameOrBrand, 80) || name;
    const productImageUrl =
      cleanImageUrl(body.imageUrl, '') || inferGameImageUrlServer(gameOrBrand, name) || undefined;

    const product: Product = {
      id: `prod-${crypto.randomUUID().slice(0, 8)}`,
      categoryId,
      name,
      serviceType,
      gameOrBrand,
      imageUrl: productImageUrl,
      unitLabel: cleanStr(body.unitLabel, 40) || '1 Unit',
      price: cleanPositiveInt(body.price, 1000, 100, 1_000_000_000),
      originalPrice: originalPriceRaw && originalPriceRaw > 0 ? originalPriceRaw : null,
      minOrder,
      maxOrder,
      badgeText: cleanStr(body.badgeText, 24),
      requiresGameId: typeof body.requiresGameId === 'boolean' ? body.requiresGameId : true,
      requiresNickname: typeof body.requiresNickname === 'boolean' ? body.requiresNickname : false,
      inputPlaceholder: cleanStr(body.inputPlaceholder, 120) || 'Masukkan ID akun game',
      notesHint: cleanStr(body.notesHint, 200),
      isActive: typeof body.isActive === 'boolean' ? body.isActive : true,
      isFeatured: typeof body.isFeatured === 'boolean' ? body.isFeatured : false,
      order: cleanPositiveInt(body.order, data.products.length + 1, 1, 9999),
    };

    data.products.push(product);
    writeStoreData(data);
    res.status(201).json({ product });
  });

  app.put('/api/admin/products/:id', requireAdmin, (req, res) => {
    const id = cleanStr(req.params.id, 80);
    const body = req.body as Record<string, unknown>;
    const data = readStoreData();
    const idx = data.products.findIndex((p) => p.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Produk tidak ditemukan.' });
      return;
    }
    const prev = data.products[idx];
    const nextCategoryId = cleanStr(body.categoryId, 80) || prev.categoryId;
    if (!data.categories.some((c) => c.id === nextCategoryId)) {
      res.status(400).json({ error: 'Kategori tidak ditemukan.' });
      return;
    }

    const minOrder =
      body.minOrder !== undefined
        ? cleanPositiveInt(body.minOrder, prev.minOrder, 1, 10000)
        : prev.minOrder;
    const maxOrder = Math.max(
      minOrder,
      body.maxOrder !== undefined
        ? cleanPositiveInt(body.maxOrder, prev.maxOrder, 1, 100000)
        : prev.maxOrder
    );

    let originalPrice = prev.originalPrice;
    if (body.originalPrice === null || body.originalPrice === '') {
      originalPrice = null;
    } else if (body.originalPrice !== undefined) {
      const parsedOrig = cleanPositiveInt(body.originalPrice, 0, 0, 1_000_000_000);
      originalPrice = parsedOrig > 0 ? parsedOrig : null;
    }

    const nextName = cleanStr(body.name, 100) || prev.name;
    const nextGameOrBrand = cleanStr(body.gameOrBrand, 80) || prev.gameOrBrand;
    const nextImageUrl =
      typeof body.imageUrl === 'string'
        ? cleanImageUrl(body.imageUrl, '') ||
          inferGameImageUrlServer(nextGameOrBrand, nextName) ||
          undefined
        : prev.imageUrl || inferGameImageUrlServer(nextGameOrBrand, nextName) || undefined;

    const updated: Product = {
      ...prev,
      categoryId: nextCategoryId,
      name: nextName,
      serviceType:
        body.serviceType === 'bongkar' || body.serviceType === 'topup'
          ? body.serviceType
          : prev.serviceType,
      gameOrBrand: nextGameOrBrand,
      imageUrl: nextImageUrl,
      unitLabel: cleanStr(body.unitLabel, 40) || prev.unitLabel,
      price:
        body.price !== undefined
          ? cleanPositiveInt(body.price, prev.price, 100, 1_000_000_000)
          : prev.price,
      originalPrice,
      minOrder,
      maxOrder,
      badgeText: typeof body.badgeText === 'string' ? cleanStr(body.badgeText, 24) : prev.badgeText,
      requiresGameId:
        typeof body.requiresGameId === 'boolean' ? body.requiresGameId : prev.requiresGameId,
      requiresNickname:
        typeof body.requiresNickname === 'boolean' ? body.requiresNickname : prev.requiresNickname,
      inputPlaceholder:
        typeof body.inputPlaceholder === 'string'
          ? cleanStr(body.inputPlaceholder, 120)
          : prev.inputPlaceholder,
      notesHint:
        typeof body.notesHint === 'string' ? cleanStr(body.notesHint, 200) : prev.notesHint,
      isActive: typeof body.isActive === 'boolean' ? body.isActive : prev.isActive,
      isFeatured: typeof body.isFeatured === 'boolean' ? body.isFeatured : prev.isFeatured,
      order: body.order !== undefined ? cleanPositiveInt(body.order, prev.order, 1, 9999) : prev.order,
    };

    data.products[idx] = updated;
    writeStoreData(data);
    res.json({ product: updated });
  });

  app.delete('/api/admin/products/:id', requireAdmin, (req, res) => {
    const id = cleanStr(req.params.id, 80);
    const data = readStoreData();
    data.products = data.products.filter((p) => p.id !== id);
    writeStoreData(data);
    res.json({ ok: true });
  });

  // Admin: Bulk Price Update
  app.post('/api/admin/products/bulk-price', requireAdmin, (req, res) => {
    const body = req.body as Record<string, unknown>;
    const updates = Array.isArray(body.updates) ? body.updates : [];
    const data = readStoreData();
    const map = new Map<string, { price: number; originalPrice?: number | null }>();

    for (const item of updates) {
      const entry = item as Record<string, unknown>;
      const id = cleanStr(entry.id, 80);
      if (!id) continue;
      const price = cleanPositiveInt(entry.price, 0, 100, 1_000_000_000);
      if (price < 100) continue;
      let originalPrice: number | null | undefined = undefined;
      if (entry.originalPrice === null || entry.originalPrice === '') {
        originalPrice = null;
      } else if (entry.originalPrice !== undefined) {
        const parsed = cleanPositiveInt(entry.originalPrice, 0, 0, 1_000_000_000);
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
        originalPrice: patch.originalPrice !== undefined ? patch.originalPrice : p.originalPrice,
      };
    });

    writeStoreData(data);
    res.json({ updatedCount, products: data.products });
  });

  // Admin: Payment & Payout Methods CRUD
  app.post('/api/admin/payment-methods', requireAdmin, (req, res) => {
    const body = req.body as Record<string, unknown>;
    const name = cleanStr(body.name, 60);
    if (!name) {
      res.status(400).json({ error: 'Nama bank atau e-wallet wajib diisi.' });
      return;
    }
    const typeRaw = cleanStr(body.type, 20);
    const type =
      typeRaw === 'ewallet' || typeRaw === 'qris' || typeRaw === 'bank' ? typeRaw : 'bank';
    const supportRaw = cleanStr(body.supportFor, 20);
    const supportFor =
      supportRaw === 'topup' || supportRaw === 'bongkar' || supportRaw === 'both'
        ? supportRaw
        : 'both';

    const data = readStoreData();
    const method: PaymentMethod = {
      id: `pay-${crypto.randomUUID().slice(0, 8)}`,
      name,
      type,
      supportFor,
      accountNumber: cleanStr(body.accountNumber, 80) || '-',
      accountName: cleanStr(body.accountName, 80) || data.config.storeName,
      isActive: typeof body.isActive === 'boolean' ? body.isActive : true,
    };
    data.paymentMethods.push(method);
    writeStoreData(data);
    res.status(201).json({ paymentMethod: method });
  });

  app.put('/api/admin/payment-methods/:id', requireAdmin, (req, res) => {
    const id = cleanStr(req.params.id, 80);
    const body = req.body as Record<string, unknown>;
    const data = readStoreData();
    const idx = data.paymentMethods.findIndex((m) => m.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Metode pembayaran tidak ditemukan.' });
      return;
    }
    const prev = data.paymentMethods[idx];
    const typeRaw = cleanStr(body.type, 20);
    const type =
      typeRaw === 'ewallet' || typeRaw === 'qris' || typeRaw === 'bank' ? typeRaw : prev.type;
    const supportRaw = cleanStr(body.supportFor, 20);
    const supportFor =
      supportRaw === 'topup' || supportRaw === 'bongkar' || supportRaw === 'both'
        ? supportRaw
        : prev.supportFor;

    const updated: PaymentMethod = {
      ...prev,
      name: cleanStr(body.name, 60) || prev.name,
      type,
      supportFor,
      accountNumber:
        typeof body.accountNumber === 'string'
          ? cleanStr(body.accountNumber, 80)
          : prev.accountNumber,
      accountName:
        typeof body.accountName === 'string' ? cleanStr(body.accountName, 80) : prev.accountName,
      isActive: typeof body.isActive === 'boolean' ? body.isActive : prev.isActive,
    };
    data.paymentMethods[idx] = updated;
    writeStoreData(data);
    res.json({ paymentMethod: updated });
  });

  app.delete('/api/admin/payment-methods/:id', requireAdmin, (req, res) => {
    const id = cleanStr(req.params.id, 80);
    const data = readStoreData();
    data.paymentMethods = data.paymentMethods.filter((m) => m.id !== id);
    writeStoreData(data);
    res.json({ ok: true });
  });

  // Admin: Update / Delete Order Status
  app.patch('/api/admin/orders/:id', requireAdmin, (req, res) => {
    const id = cleanStr(req.params.id, 80);
    const body = req.body as Record<string, unknown>;
    const statusRaw = cleanStr(body.status, 30);
    const validStatuses: OrderStatus[] = ['pending_wa', 'processed', 'completed', 'cancelled'];
    if (!validStatuses.includes(statusRaw as OrderStatus)) {
      res.status(400).json({ error: 'Status pesanan tidak valid.' });
      return;
    }

    const data = readStoreData();
    const idx = data.orders.findIndex((o) => o.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Pesanan tidak ditemukan.' });
      return;
    }
    data.orders[idx] = { ...data.orders[idx], status: statusRaw as OrderStatus };
    writeStoreData(data);
    res.json({ order: data.orders[idx] });
  });

  app.delete('/api/admin/orders/:id', requireAdmin, (req, res) => {
    const id = cleanStr(req.params.id, 80);
    const data = readStoreData();
    data.orders = data.orders.filter((o) => o.id !== id);
    writeStoreData(data);
    res.json({ ok: true });
  });

  // Admin: Upload Product Image (PNG/JPG/WebP/GIF, max 2MB)
  app.post('/api/admin/upload-image', requireAdmin, (req, res) => {
    const body = req.body as Record<string, unknown>;
    const dataUrl = typeof body.dataUrl === 'string' ? body.dataUrl.trim() : '';
    const match = /^data:image\/(png|jpeg|jpg|webp|gif);base64,([A-Za-z0-9+/=\r\n]+)$/.exec(
      dataUrl
    );
    if (!match) {
      res.status(400).json({ error: 'Format gambar harus PNG, JPG, WebP, atau GIF.' });
      return;
    }

    const base64Clean = match[2].replace(/\s+/g, '');
    const buffer = Buffer.from(base64Clean, 'base64');
    if (buffer.length === 0 || buffer.length > 2 * 1024 * 1024) {
      res.status(400).json({ error: 'Ukuran gambar maksimal 2 MB.' });
      return;
    }

    const detectedExt = detectImageExtension(buffer);
    if (!detectedExt) {
      res.status(400).json({ error: 'Isi file tidak valid sebagai gambar PNG, JPG, WebP, atau GIF.' });
      return;
    }

    const safeFilename = `prod-${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${detectedExt}`;
    const resolvedTarget = path.resolve(UPLOAD_DIR, safeFilename);
    if (!resolvedTarget.startsWith(UPLOAD_DIR + path.sep)) {
      res.status(400).json({ error: 'Nama file tidak valid.' });
      return;
    }

    ensureUploadDir();
    fs.writeFileSync(resolvedTarget, buffer);
    res.status(201).json({ url: `/uploads/${safeFilename}` });
  });

  return app;
}
