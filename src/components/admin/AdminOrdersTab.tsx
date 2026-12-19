import { MessageCircle, Trash2 } from 'lucide-react';
import { useState } from 'react';
import {
  deleteOrderInFirestore,
  updateOrderStatusInFirestore,
} from '../../lib/storeFirestore';
import type { OrderStatus, WhatsappOrder } from '../../types/store';
import { buildDirectWhatsappUrl, formatIDR, formatShortDate } from '../../utils/format';

interface AdminOrdersTabProps {
  orders: WhatsappOrder[];
  onRefresh: () => Promise<void>;
}

const STATUS_LABELS: Record<OrderStatus, string> = {
  pending_wa: 'Menunggu WA',
  processed: 'Diproses',
  completed: 'Selesai',
  cancelled: 'Dibatalkan',
};

export function AdminOrdersTab({ orders, onRefresh }: AdminOrdersTabProps) {
  const [actionError, setActionError] = useState('');

  const handleStatusChange = async (order: WhatsappOrder, status: OrderStatus) => {
    setActionError('');
    try {
      await updateOrderStatusInFirestore(order, status);
      await onRefresh();
    } catch {
      setActionError('Gagal memperbarui status pesanan. Coba kembali.');
    }
  };

  const handleDelete = async (order: WhatsappOrder) => {
    setActionError('');
    try {
      await deleteOrderInFirestore(order);
      await onRefresh();
    } catch {
      setActionError('Gagal menghapus pesanan. Coba kembali.');
    }
  };

  return (
    <div className="space-y-5">
      <div className="pb-3 border-b border-purple-400/20">
        <h2 className="text-xl font-extrabold text-white tracking-tight">
          Riwayat Pesanan WhatsApp
        </h2>
        <p className="text-xs sm:text-sm text-purple-200/80 mt-0.5">
          Pantau formulir Topup dan Bongkar yang dibuat pelanggan sebelum mengirim pesan WhatsApp.
        </p>
      </div>

      {actionError && (
        <div
          role="alert"
          className="p-3 text-xs sm:text-sm font-semibold text-rose-200 bg-rose-500/15 border border-rose-400/35 rounded-xl"
        >
          {actionError}
        </div>
      )}

      <div className="bg-[#231059]/90 border border-purple-400/30 rounded-xl overflow-hidden shadow">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-purple-400/25 bg-[#180A3F]/90 text-xs font-bold text-purple-200">
                <th className="py-3 px-4">Kode & Waktu</th>
                <th className="py-3 px-4">Produk & Qty</th>
                <th className="py-3 px-4">Data Akun / Rekening</th>
                <th className="py-3 px-4 text-right">Total</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-purple-400/15">
              {orders.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-purple-200/75">
                    Belum ada pesanan masuk dari formulir WhatsApp.
                  </td>
                </tr>
              ) : (
                orders.map((order) => (
                  <tr key={order.id} className="hover:bg-white/5 transition-colors">
                    <td className="py-3.5 px-4">
                      <p className="font-mono font-bold text-emerald-300">{order.orderCode}</p>
                      <p className="text-xs text-purple-200/75 mt-0.5">
                        {formatShortDate(order.createdAt)}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-bold text-white">
                        {order.productName} ({order.quantity}x)
                      </p>
                      <p className="text-xs text-purple-200/75">
                        {order.serviceType === 'topup' ? 'Topup' : 'Bongkar'} ·{' '}
                        {order.paymentOrPayoutMethod}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="text-xs font-mono text-purple-100">
                        {order.gameId ? `ID: ${order.gameId}` : '-'}
                        {order.nickname ? ` (${order.nickname})` : ''}
                      </p>
                      {order.accountNumber ? (
                        <p className="text-xs text-purple-200/80 mt-0.5">
                          Rek: {order.accountNumber} · {order.accountName}
                        </p>
                      ) : null}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums font-bold text-emerald-300">
                      {formatIDR(order.totalAmount)}
                    </td>
                    <td className="py-3.5 px-4">
                      <select
                        value={order.status}
                        onChange={(e) =>
                          void handleStatusChange(order, e.target.value as OrderStatus)
                        }
                        aria-label={`Ubah status pesanan ${order.orderCode}`}
                        className="px-2.5 py-1.5 text-xs font-bold border border-purple-400/30 rounded-lg bg-[#180A3F] text-white focus:outline-none focus:ring-2 focus:ring-emerald-400"
                      >
                        {(Object.keys(STATUS_LABELS) as OrderStatus[]).map((st) => (
                          <option key={st} value={st}>
                            {STATUS_LABELS[st]}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {order.customerWhatsapp ? (
                          <a
                            href={buildDirectWhatsappUrl(
                              order.customerWhatsapp,
                              `Halo kak, terkait pesanan ${order.orderCode} (${order.productName}) saat ini berstatus: ${STATUS_LABELS[order.status]}.`
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Hubungi Pelanggan di WhatsApp"
                            className="p-2 rounded-lg border border-emerald-400/35 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                          </a>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => void handleDelete(order)}
                          title="Hapus Riwayat"
                          className="p-2 rounded-lg border border-rose-400/30 bg-rose-500/10 text-rose-300 hover:bg-rose-500/25 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
