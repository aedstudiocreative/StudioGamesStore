import type { OrderStatus, WhatsappOrder } from '../types/store';

export interface SavedOrderHistoryItem {
  order: WhatsappOrder;
  whatsappUrl: string;
}

const STORAGE_KEY = 'pa_order_history_v1';
const MAX_HISTORY_ITEMS = 30;

export function loadOrderHistory(): SavedOrderHistoryItem[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SavedOrderHistoryItem =>
        Boolean(item) &&
        typeof item === 'object' &&
        Boolean((item as SavedOrderHistoryItem).order?.orderCode) &&
        typeof (item as SavedOrderHistoryItem).whatsappUrl === 'string'
    );
  } catch {
    return [];
  }
}

export function saveOrderToHistory(order: WhatsappOrder, whatsappUrl: string): void {
  try {
    const existing = loadOrderHistory().filter(
      (item) => item.order.orderCode !== order.orderCode
    );
    const next = [{ order, whatsappUrl }, ...existing].slice(0, MAX_HISTORY_ITEMS);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota or private mode failures
  }
}

export function mergeOrderStatuses(
  items: SavedOrderHistoryItem[],
  statuses: Record<string, OrderStatus>
): SavedOrderHistoryItem[] {
  let changed = false;
  const updated = items.map((item) => {
    const latest = statuses[item.order.orderCode];
    if (latest && latest !== item.order.status) {
      changed = true;
      return {
        ...item,
        order: { ...item.order, status: latest },
      };
    }
    return item;
  });

  if (changed) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Ignore storage failures
    }
  }
  return updated;
}

export function clearOrderHistory(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage failures
  }
}
