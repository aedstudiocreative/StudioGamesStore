export function formatIDR(amount: number): string {
  const safeAmount = Number.isFinite(amount) ? Math.round(amount) : 0;
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(safeAmount);
}

export function formatShortDate(isoString: string): string {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(isoString));
  } catch {
    return isoString;
  }
}

export function sanitizeSafeUrl(url: string | undefined | null): string {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (trimmed.startsWith('/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
}

export function normalizeWhatsappNumber(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.startsWith('0')) {
    return `62${digits.slice(1)}`;
  }
  if (digits.startsWith('8')) {
    return `62${digits}`;
  }
  return digits;
}

export function buildDirectWhatsappUrl(phone: string, text: string): string {
  const normalized = normalizeWhatsappNumber(phone);
  return `https://wa.me/${normalized}?text=${encodeURIComponent(text)}`;
}

export const GAME_IMAGE_PRESETS = [
  { label: 'Royal Dream', url: '/src/assets/images/game_royal_dream_1797539461097.jpg' },
  { label: 'Higgs Domino', url: '/src/assets/images/game_higgs_domino_1797539459875.jpg' },
  { label: 'Mobile Legends', url: '/src/assets/images/game_mobile_legends_1797539462009.jpg' },
  { label: 'Free Fire', url: '/src/assets/images/game_free_fire_1797539461087.jpg' },
  { label: 'Boss Domino', url: '/src/assets/images/game_boss_domino_1797539462450.jpg' },
  { label: 'Google Play / Voucher', url: '/src/assets/images/game_voucher_play_1797539462000.jpg' },
] as const;

export function inferGameImageUrl(gameOrBrand?: string, productName?: string): string {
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

export function resolveProductImageUrl(
  product: { imageUrl?: string; gameOrBrand?: string; name?: string },
  categoryImageUrl?: string
): string {
  const explicit = sanitizeSafeUrl(product.imageUrl);
  if (explicit) return explicit;
  const inferred = inferGameImageUrl(product.gameOrBrand, product.name);
  if (inferred) return inferred;
  return sanitizeSafeUrl(categoryImageUrl);
}

