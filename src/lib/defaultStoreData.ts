import seedData from '../../data/store.json';
import type {
  AdminDashboardPayload,
  Category,
  PaymentMethod,
  Product,
  StoreConfig,
  WhatsappOrder,
} from '../types/store';
import { formatIDR, normalizeWhatsappNumber } from '../utils/format';

export const DEFAULT_STORE_DATA: AdminDashboardPayload = {
  config: seedData.config as StoreConfig,
  categories: seedData.categories as Category[],
  products: seedData.products as Product[],
  paymentMethods: seedData.paymentMethods as PaymentMethod[],
  orders: [],
};

export function buildOrderWhatsappUrlClient(config: StoreConfig, order: WhatsappOrder): string {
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
    `Jumlah: ${order.quantity}x (${formatIDR(order.unitPrice)}/unit)`,
    `${order.serviceType === 'topup' ? 'Total Bayar' : 'Total Pencairan'}: ${formatIDR(order.totalAmount)}`,
  ];

  if (order.gameId) lines.push(`ID Game / Akun: ${order.gameId}`);
  if (order.nickname) lines.push(`Nickname: ${order.nickname}`);

  if (order.serviceType === 'topup') {
    lines.push(`Metode Pembayaran: ${order.paymentOrPayoutMethod}`);
  } else {
    lines.push(`Bank / E-Wallet Tujuan: ${order.paymentOrPayoutMethod}`);
    if (order.accountNumber) lines.push(`No. Rekening / HP: ${order.accountNumber}`);
    if (order.accountName) lines.push(`Atas Nama: ${order.accountName}`);
  }

  if (order.customerWhatsapp) lines.push(`WhatsApp Pemesan: ${order.customerWhatsapp}`);
  if (order.notes) lines.push(`Catatan: ${order.notes}`);

  lines.push('', 'Mohon diproses ya Admin. Terima kasih!');

  const phone = normalizeWhatsappNumber(config.whatsappNumber);
  return `https://wa.me/${phone}?text=${encodeURIComponent(lines.join('\n'))}`;
}
