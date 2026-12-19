export type ServiceType = 'topup' | 'bongkar';

export type CategoryScope = 'topup' | 'bongkar' | 'both';

export interface Category {
  id: string;
  name: string;
  slug: string;
  type: CategoryScope;
  description: string;
  imageUrl: string;
  order: number;
  isActive: boolean;
}

export interface Product {
  id: string;
  categoryId: string;
  name: string;
  serviceType: ServiceType;
  gameOrBrand: string;
  imageUrl?: string;
  unitLabel: string;
  price: number;
  originalPrice: number | null;
  minOrder: number;
  maxOrder: number;
  badgeText: string;
  requiresGameId: boolean;
  requiresNickname: boolean;
  inputPlaceholder: string;
  notesHint: string;
  isActive: boolean;
  isFeatured: boolean;
  order: number;
}

export interface PaymentMethod {
  id: string;
  name: string;
  type: 'bank' | 'ewallet' | 'qris';
  supportFor: 'topup' | 'bongkar' | 'both';
  accountNumber: string;
  accountName: string;
  isActive: boolean;
}

export interface Testimonial {
  id: string;
  customerName: string;
  serviceLabel: string;
  quote: string;
  dateLabel: string;
}

export interface StoreConfig {
  storeName: string;
  tagline: string;
  heroTitle: string;
  heroSubtitle: string;
  heroImageUrl: string;
  whatsappNumber: string;
  whatsappGreetingTopup: string;
  whatsappGreetingBongkar: string;
  operationalHours: string;
  announcementEnabled: boolean;
  announcementText: string;
  processTimeLabel: string;
  trustBadgeText: string;
  footerAddress: string;
  testimonials: Testimonial[];
}

export type OrderStatus = 'pending_wa' | 'processed' | 'completed' | 'cancelled';

export interface WhatsappOrder {
  id: string;
  orderCode: string;
  serviceType: ServiceType;
  productId: string;
  productName: string;
  categoryName: string;
  gameId: string;
  nickname: string;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
  paymentOrPayoutMethod: string;
  accountNumber: string;
  accountName: string;
  customerWhatsapp: string;
  notes: string;
  status: OrderStatus;
  createdAt: string;
}

export interface PublicStorePayload {
  config: StoreConfig;
  categories: Category[];
  products: Product[];
  paymentMethods: PaymentMethod[];
}

export interface AdminDashboardPayload extends PublicStorePayload {
  orders: WhatsappOrder[];
}
