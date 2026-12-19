import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import type {
  AdminDashboardPayload,
  Category,
  OrderStatus,
  PaymentMethod,
  Product,
  PublicStorePayload,
  ServiceType,
  StoreConfig,
  WhatsappOrder,
} from '../types/store';
import { inferGameImageUrl, normalizeWhatsappNumber } from '../utils/format';
import { DEFAULT_STORE_DATA, buildOrderWhatsappUrlClient } from './defaultStoreData';
import { OperationType, db, handleFirestoreError } from './firebase';

const ORDER_CODE_RE = /^PA-\d{6}-\d{4}$/;

function cleanStr(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function cleanInt(val: unknown, fallback: number, min = 0, max = 1_000_000_000): number {
  const n = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

function cleanId(prefix: string): string {
  const raw =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}-${raw}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

function cleanUrl(val: unknown, fallback = ''): string {
  const trimmed = cleanStr(val, 500);
  if (!trimmed) return '';
  if (trimmed.startsWith('/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return parsed.toString();
  } catch {
    return fallback;
  }
  return fallback;
}

function cleanProductImageUrl(val: unknown, fallback = ''): string {
  if (typeof val !== 'string') return fallback;
  const trimmed = val.trim();
  if (!trimmed) return '';
  if (trimmed.length <= 160000 && /^data:image\/(webp|jpeg|png|gif);base64,[A-Za-z0-9+/=]+$/.test(trimmed)) {
    return trimmed;
  }
  return cleanUrl(trimmed, fallback);
}

function timestampToIso(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string' && val.length > 0) return val;
  return new Date().toISOString();
}

function generateOrderCode(): string {
  const datePart = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `PA-${datePart}-${rand}`;
}

function normalizeConfigPayload(raw: StoreConfig): Omit<StoreConfig, never> {
  const prev = DEFAULT_STORE_DATA.config;
  const digits = normalizeWhatsappNumber(raw.whatsappNumber || prev.whatsappNumber).slice(0, 25);
  const whatsappNumber = digits.length >= 8 ? digits : prev.whatsappNumber;
  const testimonials = (Array.isArray(raw.testimonials) ? raw.testimonials : prev.testimonials)
    .slice(0, 12)
    .map((t, idx) => ({
      id: cleanStr(t.id, 60) || `testi-${idx + 1}`,
      customerName: cleanStr(t.customerName, 80) || 'Pelanggan',
      serviceLabel: cleanStr(t.serviceLabel, 80) || 'Topup / Bongkar',
      quote: cleanStr(t.quote, 360),
      dateLabel: cleanStr(t.dateLabel, 40) || '2026',
    }));

  return {
    storeName: cleanStr(raw.storeName, 80) || prev.storeName,
    tagline: cleanStr(raw.tagline, 120) || prev.tagline,
    heroTitle: cleanStr(raw.heroTitle, 140) || prev.heroTitle,
    heroSubtitle: cleanStr(raw.heroSubtitle, 320) || prev.heroSubtitle,
    heroImageUrl: cleanUrl(raw.heroImageUrl, prev.heroImageUrl) || prev.heroImageUrl,
    whatsappNumber,
    whatsappGreetingTopup: cleanStr(raw.whatsappGreetingTopup, 200) || prev.whatsappGreetingTopup,
    whatsappGreetingBongkar:
      cleanStr(raw.whatsappGreetingBongkar, 200) || prev.whatsappGreetingBongkar,
    operationalHours: cleanStr(raw.operationalHours, 80) || prev.operationalHours,
    announcementEnabled: Boolean(raw.announcementEnabled),
    announcementText: cleanStr(raw.announcementText, 240),
    processTimeLabel: cleanStr(raw.processTimeLabel, 40) || prev.processTimeLabel,
    trustBadgeText: cleanStr(raw.trustBadgeText, 60) || prev.trustBadgeText,
    footerAddress: cleanStr(raw.footerAddress, 160),
    testimonials,
  };
}

function mapDocToConfig(data: Record<string, unknown>): StoreConfig {
  const prev = DEFAULT_STORE_DATA.config;
  return {
    storeName: typeof data.storeName === 'string' ? data.storeName : prev.storeName,
    tagline: typeof data.tagline === 'string' ? data.tagline : prev.tagline,
    heroTitle: typeof data.heroTitle === 'string' ? data.heroTitle : prev.heroTitle,
    heroSubtitle: typeof data.heroSubtitle === 'string' ? data.heroSubtitle : prev.heroSubtitle,
    heroImageUrl: typeof data.heroImageUrl === 'string' ? data.heroImageUrl : prev.heroImageUrl,
    whatsappNumber: typeof data.whatsappNumber === 'string' ? data.whatsappNumber : prev.whatsappNumber,
    whatsappGreetingTopup:
      typeof data.whatsappGreetingTopup === 'string'
        ? data.whatsappGreetingTopup
        : prev.whatsappGreetingTopup,
    whatsappGreetingBongkar:
      typeof data.whatsappGreetingBongkar === 'string'
        ? data.whatsappGreetingBongkar
        : prev.whatsappGreetingBongkar,
    operationalHours:
      typeof data.operationalHours === 'string' ? data.operationalHours : prev.operationalHours,
    announcementEnabled:
      typeof data.announcementEnabled === 'boolean'
        ? data.announcementEnabled
        : prev.announcementEnabled,
    announcementText:
      typeof data.announcementText === 'string' ? data.announcementText : prev.announcementText,
    processTimeLabel:
      typeof data.processTimeLabel === 'string' ? data.processTimeLabel : prev.processTimeLabel,
    trustBadgeText:
      typeof data.trustBadgeText === 'string' ? data.trustBadgeText : prev.trustBadgeText,
    footerAddress: typeof data.footerAddress === 'string' ? data.footerAddress : prev.footerAddress,
    testimonials: Array.isArray(data.testimonials)
      ? (data.testimonials as StoreConfig['testimonials'])
      : prev.testimonials,
  };
}

export async function fetchPublicStoreFromFirestore(): Promise<PublicStorePayload> {
  const configRef = doc(db, 'config', 'store');
  let configSnap;
  try {
    configSnap = await getDoc(configRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, 'config/store');
  }

  if (!configSnap.exists()) {
    return {
      config: DEFAULT_STORE_DATA.config,
      categories: [...DEFAULT_STORE_DATA.categories].sort((a, b) => a.order - b.order),
      products: [...DEFAULT_STORE_DATA.products].sort((a, b) => a.order - b.order),
      paymentMethods: DEFAULT_STORE_DATA.paymentMethods,
    };
  }

  const [catSnap, prodSnap, paySnap] = await Promise.all([
    getDocs(query(collection(db, 'categories'), limit(50))).catch((err) =>
      handleFirestoreError(err, OperationType.LIST, 'categories')
    ),
    getDocs(query(collection(db, 'products'), limit(200))).catch((err) =>
      handleFirestoreError(err, OperationType.LIST, 'products')
    ),
    getDocs(query(collection(db, 'paymentMethods'), limit(50))).catch((err) =>
      handleFirestoreError(err, OperationType.LIST, 'paymentMethods')
    ),
  ]);

  const categories = catSnap.docs
    .map((d) => d.data() as unknown as Category)
    .sort((a, b) => a.order - b.order);
  const products = prodSnap.docs
    .map((d) => d.data() as unknown as Product)
    .sort((a, b) => a.order - b.order);
  const paymentMethods = paySnap.docs.map((d) => d.data() as unknown as PaymentMethod);

  return {
    config: mapDocToConfig(configSnap.data() as Record<string, unknown>),
    categories,
    products,
    paymentMethods,
  };
}

export interface AdminDashboardResult {
  payload: AdminDashboardPayload;
  needsSeed: boolean;
}

export async function fetchAdminDashboardFromFirestore(): Promise<AdminDashboardResult> {
  const configSnap = await getDoc(doc(db, 'config', 'store')).catch((err) =>
    handleFirestoreError(err, OperationType.GET, 'config/store')
  );

  if (!configSnap.exists()) {
    return {
      payload: DEFAULT_STORE_DATA,
      needsSeed: true,
    };
  }

  const [catSnap, prodSnap, paySnap, orderSnap] = await Promise.all([
    getDocs(query(collection(db, 'categories'), limit(50))).catch((err) =>
      handleFirestoreError(err, OperationType.LIST, 'categories')
    ),
    getDocs(query(collection(db, 'products'), limit(200))).catch((err) =>
      handleFirestoreError(err, OperationType.LIST, 'products')
    ),
    getDocs(query(collection(db, 'paymentMethods'), limit(50))).catch((err) =>
      handleFirestoreError(err, OperationType.LIST, 'paymentMethods')
    ),
    getDocs(query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(200))).catch((err) =>
      handleFirestoreError(err, OperationType.LIST, 'orders')
    ),
  ]);

  const orders: WhatsappOrder[] = orderSnap.docs.map((d) => {
    const raw = d.data() as Record<string, unknown>;
    return {
      id: String(raw.id ?? d.id),
      orderCode: String(raw.orderCode ?? ''),
      serviceType: raw.serviceType === 'bongkar' ? 'bongkar' : 'topup',
      productId: String(raw.productId ?? ''),
      productName: String(raw.productName ?? ''),
      categoryName: String(raw.categoryName ?? ''),
      gameId: String(raw.gameId ?? ''),
      nickname: String(raw.nickname ?? ''),
      quantity: Number(raw.quantity ?? 1),
      unitPrice: Number(raw.unitPrice ?? 0),
      totalAmount: Number(raw.totalAmount ?? 0),
      paymentOrPayoutMethod: String(raw.paymentOrPayoutMethod ?? ''),
      accountNumber: String(raw.accountNumber ?? ''),
      accountName: String(raw.accountName ?? ''),
      customerWhatsapp: String(raw.customerWhatsapp ?? ''),
      notes: String(raw.notes ?? ''),
      status: (raw.status as OrderStatus) ?? 'pending_wa',
      createdAt: timestampToIso(raw.createdAt),
    };
  });

  return {
    needsSeed: false,
    payload: {
      config: mapDocToConfig(configSnap.data() as Record<string, unknown>),
      categories: catSnap.docs
        .map((d) => d.data() as unknown as Category)
        .sort((a, b) => a.order - b.order),
      products: prodSnap.docs
        .map((d) => d.data() as unknown as Product)
        .sort((a, b) => a.order - b.order),
      paymentMethods: paySnap.docs.map((d) => d.data() as unknown as PaymentMethod),
      orders,
    },
  };
}

export async function seedStoreDefaultsToFirestore(): Promise<void> {
  const configSnap = await getDoc(doc(db, 'config', 'store')).catch((err) =>
    handleFirestoreError(err, OperationType.GET, 'config/store')
  );
  if (configSnap.exists()) return;

  // Step 1: seed categories and paymentMethods first so category foreign-key checks pass
  const baseBatch = writeBatch(db);
  for (const cat of DEFAULT_STORE_DATA.categories) {
    baseBatch.set(doc(db, 'categories', cat.id), {
      id: cat.id,
      name: cleanStr(cat.name, 80),
      slug: cleanStr(cat.slug, 80),
      type: cat.type,
      description: cleanStr(cat.description, 220),
      imageUrl: cleanUrl(cat.imageUrl),
      order: cleanInt(cat.order, 1, 1, 999),
      isActive: Boolean(cat.isActive),
      updatedAt: serverTimestamp(),
    });
  }

  for (const method of DEFAULT_STORE_DATA.paymentMethods) {
    baseBatch.set(doc(db, 'paymentMethods', method.id), {
      id: method.id,
      name: cleanStr(method.name, 60),
      type: method.type,
      supportFor: method.supportFor,
      accountNumber: cleanStr(method.accountNumber, 80) || '-',
      accountName: cleanStr(method.accountName, 80),
      isActive: Boolean(method.isActive),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await baseBatch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'categories');
  }

  // Step 2: seed products now that categories exist in Firestore
  const productBatch = writeBatch(db);
  for (const prod of DEFAULT_STORE_DATA.products) {
    productBatch.set(doc(db, 'products', prod.id), {
      id: prod.id,
      categoryId: prod.categoryId,
      name: cleanStr(prod.name, 100),
      serviceType: prod.serviceType,
      gameOrBrand: cleanStr(prod.gameOrBrand, 80),
      imageUrl: cleanProductImageUrl(prod.imageUrl ?? ''),
      unitLabel: cleanStr(prod.unitLabel, 40),
      price: cleanInt(prod.price, 1000, 100, 1_000_000_000),
      originalPrice:
        prod.originalPrice && prod.originalPrice > 0
          ? cleanInt(prod.originalPrice, 0, 0, 1_000_000_000)
          : null,
      minOrder: cleanInt(prod.minOrder, 1, 1, 10000),
      maxOrder: cleanInt(prod.maxOrder, 100, 1, 100000),
      badgeText: cleanStr(prod.badgeText, 24),
      requiresGameId: Boolean(prod.requiresGameId),
      requiresNickname: Boolean(prod.requiresNickname),
      inputPlaceholder: cleanStr(prod.inputPlaceholder, 120),
      notesHint: cleanStr(prod.notesHint, 200),
      isActive: Boolean(prod.isActive),
      isFeatured: Boolean(prod.isFeatured),
      order: cleanInt(prod.order, 1, 1, 9999),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await productBatch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'products');
  }

  // Step 3: write config/store last so initialization only flips complete once all data is saved
  try {
    await setDoc(doc(db, 'config', 'store'), {
      ...normalizeConfigPayload(DEFAULT_STORE_DATA.config),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'config/store');
  }
}

export async function saveStoreConfigToFirestore(config: StoreConfig): Promise<StoreConfig> {
  const payload = normalizeConfigPayload(config);
  try {
    await setDoc(doc(db, 'config', 'store'), {
      ...payload,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'config/store');
  }
  return payload;
}

export async function createCategoryInFirestore(
  input: Omit<Category, 'id' | 'slug'> & { slug?: string }
): Promise<Category> {
  const id = cleanId('cat');
  const name = cleanStr(input.name, 80);
  const slug =
    cleanStr(input.slug, 80) ||
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') ||
    id;

  const docData: Category = {
    id,
    name,
    slug,
    type: input.type,
    description: cleanStr(input.description, 220),
    imageUrl: cleanUrl(input.imageUrl, '/src/assets/images/game_koin_domino_1797538433539.jpg'),
    order: cleanInt(input.order, 1, 1, 999),
    isActive: Boolean(input.isActive),
  };

  try {
    await setDoc(doc(db, 'categories', id), {
      ...docData,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `categories/${id}`);
  }
  return docData;
}

export async function updateCategoryInFirestore(
  id: string,
  input: Omit<Category, 'id' | 'slug'> & { slug?: string }
): Promise<void> {
  const name = cleanStr(input.name, 80);
  const slug =
    cleanStr(input.slug, 80) ||
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') ||
    id;

  try {
    await updateDoc(doc(db, 'categories', id), {
      name,
      slug,
      type: input.type,
      description: cleanStr(input.description, 220),
      imageUrl: cleanUrl(input.imageUrl, '/src/assets/images/game_koin_domino_1797538433539.jpg'),
      order: cleanInt(input.order, 1, 1, 999),
      isActive: Boolean(input.isActive),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `categories/${id}`);
  }
}

export async function deleteCategoryInFirestore(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'categories', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `categories/${id}`);
  }
}

export async function createProductInFirestore(input: Omit<Product, 'id'>): Promise<Product> {
  const id = cleanId('prod');
  const name = cleanStr(input.name, 100);
  const gameOrBrand = cleanStr(input.gameOrBrand, 80) || name;
  const minOrder = cleanInt(input.minOrder, 1, 1, 10000);
  const maxOrder = Math.max(minOrder, cleanInt(input.maxOrder, 100, 1, 100000));
  const originalPrice =
    input.originalPrice && input.originalPrice > 0
      ? cleanInt(input.originalPrice, 0, 0, 1_000_000_000)
      : null;

  const docData: Product = {
    id,
    categoryId: cleanStr(input.categoryId, 80),
    name,
    serviceType: input.serviceType === 'bongkar' ? 'bongkar' : 'topup',
    gameOrBrand,
    imageUrl: cleanProductImageUrl(input.imageUrl, '') || inferGameImageUrl(gameOrBrand, name) || '',
    unitLabel: cleanStr(input.unitLabel, 40) || '1 Unit',
    price: cleanInt(input.price, 1000, 100, 1_000_000_000),
    originalPrice,
    minOrder,
    maxOrder,
    badgeText: cleanStr(input.badgeText, 24),
    requiresGameId: Boolean(input.requiresGameId),
    requiresNickname: Boolean(input.requiresNickname),
    inputPlaceholder: cleanStr(input.inputPlaceholder, 120) || 'Masukkan ID akun game',
    notesHint: cleanStr(input.notesHint, 200),
    isActive: Boolean(input.isActive),
    isFeatured: Boolean(input.isFeatured),
    order: cleanInt(input.order, 1, 1, 9999),
  };

  try {
    await setDoc(doc(db, 'products', id), {
      ...docData,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `products/${id}`);
  }
  return docData;
}

export async function updateProductInFirestore(
  id: string,
  input: Omit<Product, 'id'>
): Promise<void> {
  const name = cleanStr(input.name, 100);
  const gameOrBrand = cleanStr(input.gameOrBrand, 80) || name;
  const minOrder = cleanInt(input.minOrder, 1, 1, 10000);
  const maxOrder = Math.max(minOrder, cleanInt(input.maxOrder, 100, 1, 100000));
  const originalPrice =
    input.originalPrice && input.originalPrice > 0
      ? cleanInt(input.originalPrice, 0, 0, 1_000_000_000)
      : null;

  try {
    await updateDoc(doc(db, 'products', id), {
      categoryId: cleanStr(input.categoryId, 80),
      name,
      serviceType: input.serviceType === 'bongkar' ? 'bongkar' : 'topup',
      gameOrBrand,
      imageUrl: cleanProductImageUrl(input.imageUrl, '') || inferGameImageUrl(gameOrBrand, name) || '',
      unitLabel: cleanStr(input.unitLabel, 40) || '1 Unit',
      price: cleanInt(input.price, 1000, 100, 1_000_000_000),
      originalPrice,
      minOrder,
      maxOrder,
      badgeText: cleanStr(input.badgeText, 24),
      requiresGameId: Boolean(input.requiresGameId),
      requiresNickname: Boolean(input.requiresNickname),
      inputPlaceholder: cleanStr(input.inputPlaceholder, 120) || 'Masukkan ID akun game',
      notesHint: cleanStr(input.notesHint, 200),
      isActive: Boolean(input.isActive),
      isFeatured: Boolean(input.isFeatured),
      order: cleanInt(input.order, 1, 1, 9999),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `products/${id}`);
  }
}

export async function toggleProductActiveInFirestore(product: Product): Promise<void> {
  await updateProductInFirestore(product.id, {
    categoryId: product.categoryId,
    name: product.name,
    serviceType: product.serviceType,
    gameOrBrand: product.gameOrBrand,
    imageUrl: product.imageUrl ?? '',
    unitLabel: product.unitLabel,
    price: product.price,
    originalPrice: product.originalPrice,
    minOrder: product.minOrder,
    maxOrder: product.maxOrder,
    badgeText: product.badgeText,
    requiresGameId: product.requiresGameId,
    requiresNickname: product.requiresNickname,
    inputPlaceholder: product.inputPlaceholder,
    notesHint: product.notesHint,
    isActive: !product.isActive,
    isFeatured: product.isFeatured,
    order: product.order,
  });
}

export async function deleteProductInFirestore(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'products', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `products/${id}`);
  }
}

export async function bulkUpdatePricesInFirestore(
  updates: { id: string; price: number; originalPrice: number | null }[]
): Promise<void> {
  const batch = writeBatch(db);
  for (const item of updates) {
    const price = cleanInt(item.price, 1000, 100, 1_000_000_000);
    const originalPrice =
      item.originalPrice && item.originalPrice > 0
        ? cleanInt(item.originalPrice, 0, 0, 1_000_000_000)
        : null;
    batch.update(doc(db, 'products', item.id), {
      price,
      originalPrice,
      updatedAt: serverTimestamp(),
    });
  }
  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, 'products');
  }
}

export async function createPaymentMethodInFirestore(
  input: Omit<PaymentMethod, 'id'>
): Promise<PaymentMethod> {
  const id = cleanId('pay');
  const docData: PaymentMethod = {
    id,
    name: cleanStr(input.name, 60),
    type: input.type,
    supportFor: input.supportFor,
    accountNumber: cleanStr(input.accountNumber, 80) || '-',
    accountName: cleanStr(input.accountName, 80),
    isActive: Boolean(input.isActive),
  };
  try {
    await setDoc(doc(db, 'paymentMethods', id), {
      ...docData,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `paymentMethods/${id}`);
  }
  return docData;
}

export async function updatePaymentMethodInFirestore(
  id: string,
  input: Omit<PaymentMethod, 'id'>
): Promise<void> {
  try {
    await updateDoc(doc(db, 'paymentMethods', id), {
      name: cleanStr(input.name, 60),
      type: input.type,
      supportFor: input.supportFor,
      accountNumber: cleanStr(input.accountNumber, 80) || '-',
      accountName: cleanStr(input.accountName, 80),
      isActive: Boolean(input.isActive),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `paymentMethods/${id}`);
  }
}

export async function deletePaymentMethodInFirestore(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'paymentMethods', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `paymentMethods/${id}`);
  }
}

export async function createOrderInFirestore(
  config: StoreConfig,
  categories: Category[],
  fallbackProduct: Product,
  input: {
    quantity: number;
    gameId: string;
    nickname: string;
    paymentOrPayoutMethod: string;
    accountNumber: string;
    accountName: string;
    customerWhatsapp: string;
    notes: string;
  }
): Promise<{ order: WhatsappOrder; whatsappUrl: string }> {
  const prodSnap = await getDoc(doc(db, 'products', fallbackProduct.id)).catch((err) =>
    handleFirestoreError(err, OperationType.GET, `products/${fallbackProduct.id}`)
  );

  // If Firestore hasn't been initialized by admin yet, fall back to generating WA intent without DB write
  if (!prodSnap.exists()) {
    const orderCode = generateOrderCode();
    const quantity = cleanInt(
      input.quantity,
      fallbackProduct.minOrder,
      fallbackProduct.minOrder,
      fallbackProduct.maxOrder
    );
    const category = categories.find((c) => c.id === fallbackProduct.categoryId);
    const order: WhatsappOrder = {
      id: cleanId('ord'),
      orderCode,
      serviceType: fallbackProduct.serviceType,
      productId: fallbackProduct.id,
      productName: fallbackProduct.name,
      categoryName: category?.name ?? fallbackProduct.gameOrBrand,
      gameId: cleanStr(input.gameId, 100),
      nickname: cleanStr(input.nickname, 80),
      quantity,
      unitPrice: cleanInt(fallbackProduct.price, 1000, 100, 1_000_000_000),
      totalAmount: cleanInt(fallbackProduct.price, 1000, 100, 1_000_000_000) * quantity,
      paymentOrPayoutMethod: cleanStr(input.paymentOrPayoutMethod, 80),
      accountNumber: cleanStr(input.accountNumber, 80),
      accountName: cleanStr(input.accountName, 80),
      customerWhatsapp: cleanStr(input.customerWhatsapp, 30),
      notes: cleanStr(input.notes, 300),
      status: 'pending_wa',
      createdAt: new Date().toISOString(),
    };
    return { order, whatsappUrl: buildOrderWhatsappUrlClient(config, order) };
  }

  const product = prodSnap.data() as Product;
  if (!product.isActive) {
    throw new Error('Produk sedang tidak aktif. Silakan pilih produk lain.');
  }

  const id = cleanId('ord');
  const orderCode = generateOrderCode();
  const quantity = cleanInt(input.quantity, product.minOrder, product.minOrder, product.maxOrder);
  const unitPrice = cleanInt(product.price, 1000, 100, 1_000_000_000);
  const totalAmount = unitPrice * quantity;
  const category = categories.find((c) => c.id === product.categoryId);
  const createdIso = new Date().toISOString();

  const order: WhatsappOrder = {
    id,
    orderCode,
    serviceType: product.serviceType,
    productId: product.id,
    productName: cleanStr(product.name, 100),
    categoryName: cleanStr(category?.name ?? product.gameOrBrand, 80),
    gameId: cleanStr(input.gameId, 100),
    nickname: cleanStr(input.nickname, 80),
    quantity,
    unitPrice,
    totalAmount,
    paymentOrPayoutMethod: cleanStr(input.paymentOrPayoutMethod, 80),
    accountNumber: cleanStr(input.accountNumber, 80),
    accountName: cleanStr(input.accountName, 80),
    customerWhatsapp: cleanStr(input.customerWhatsapp, 30),
    notes: cleanStr(input.notes, 300),
    status: 'pending_wa',
    createdAt: createdIso,
  };

  const batch = writeBatch(db);
  batch.set(doc(db, 'orders', id), {
    ...order,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(db, 'orderStatuses', orderCode), {
    orderId: id,
    orderCode,
    serviceType: order.serviceType,
    productName: order.productName,
    quantity: order.quantity,
    totalAmount: order.totalAmount,
    status: order.status,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `orders/${id}`);
  }

  return { order, whatsappUrl: buildOrderWhatsappUrlClient(config, order) };
}

export async function updateOrderStatusInFirestore(
  order: WhatsappOrder,
  status: OrderStatus
): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, 'orders', order.id), {
    status,
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, 'orderStatuses', order.orderCode), {
    status,
    updatedAt: serverTimestamp(),
  });
  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `orders/${order.id}`);
  }
}

export async function deleteOrderInFirestore(order: WhatsappOrder): Promise<void> {
  const batch = writeBatch(db);
  batch.delete(doc(db, 'orders', order.id));
  if (ORDER_CODE_RE.test(order.orderCode)) {
    batch.delete(doc(db, 'orderStatuses', order.orderCode));
  }
  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `orders/${order.id}`);
  }
}

export async function checkOrderStatusesFromFirestore(
  orderCodes: string[]
): Promise<Record<string, OrderStatus>> {
  const validCodes = orderCodes
    .slice(0, 20)
    .map((c) => c.trim().toUpperCase())
    .filter((c) => ORDER_CODE_RE.test(c));

  const statuses: Record<string, OrderStatus> = {};
  await Promise.all(
    validCodes.map(async (code) => {
      try {
        const snap = await getDoc(doc(db, 'orderStatuses', code));
        if (snap.exists()) {
          const st = snap.data().status;
          if (st === 'pending_wa' || st === 'processed' || st === 'completed' || st === 'cancelled') {
            statuses[code] = st;
          }
        }
      } catch {
        // Ignore individual lookup failure
      }
    })
  );
  return statuses;
}

export interface OrderLookupSummary {
  orderCode: string;
  serviceType: ServiceType;
  productName: string;
  quantity: number;
  totalAmount: number;
  status: OrderStatus;
  createdAt: string;
}

export async function lookupOrderStatusFromFirestore(
  rawCode: string
): Promise<OrderLookupSummary | null> {
  const code = rawCode.trim().toUpperCase();
  if (!ORDER_CODE_RE.test(code)) {
    throw new Error('Format kode order tidak valid (contoh: PA-261217-1234).');
  }

  let snap;
  try {
    snap = await getDoc(doc(db, 'orderStatuses', code));
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `orderStatuses/${code}`);
  }
  if (!snap.exists()) return null;

  const data = snap.data() as Record<string, unknown>;
  return {
    orderCode: String(data.orderCode ?? code),
    serviceType: data.serviceType === 'bongkar' ? 'bongkar' : 'topup',
    productName: String(data.productName ?? ''),
    quantity: Number(data.quantity ?? 1),
    totalAmount: Number(data.totalAmount ?? 0),
    status: (data.status as OrderStatus) ?? 'pending_wa',
    createdAt: timestampToIso(data.createdAt),
  };
}

/**
 * Compresses an uploaded image in-browser into a compact WebP/JPEG data URL
 * so custom product thumbnails persist permanently in Firestore on Vercel too.
 */
export async function compressProductImageToDataUrl(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      typeof reader.result === 'string'
        ? resolve(reader.result)
        : reject(new Error('Gagal membaca file gambar.'));
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('File bukan gambar yang valid.'));
    el.src = dataUrl;
  });

  const maxSide = 360;
  const scale = Math.min(1, maxSide / Math.max(img.width, img.height, 1));
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Browser tidak mendukung pemrosesan gambar.');
  ctx.drawImage(img, 0, 0, width, height);

  let out = canvas.toDataURL('image/webp', 0.78);
  if (out.length > 150000 || !out.startsWith('data:image/webp')) {
    out = canvas.toDataURL('image/jpeg', 0.72);
  }
  if (out.length > 155000) {
    out = canvas.toDataURL('image/jpeg', 0.5);
  }
  if (out.length > 158000) {
    throw new Error('Ukuran gambar setelah kompresi masih terlalu besar. Gunakan gambar lebih kecil.');
  }
  return out;
}
