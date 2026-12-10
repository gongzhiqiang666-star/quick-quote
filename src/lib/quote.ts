import LZString from 'lz-string';
import { TRADE_PRESETS } from '../data/presets';
import type {
  BusinessProfile,
  ClientApprovalRecord,
  CurrencyCode,
  DiscountType,
  PrefillParams,
  Quote,
  QuoteLineItem,
  QuoteTotals,
  TradeId,
} from '../types/quote';

export const SHARE_HASH_PREFIX = '#/q/';
export const MAX_SHARE_LINK_LOGO_LENGTH = 1600;

const VALID_CURRENCIES: readonly CurrencyCode[] = ['USD', 'GBP', 'AUD', 'CAD'];
const VALID_TRADES: readonly TradeId[] = ['cleaning', 'lawn', 'handyman', 'custom'];
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

interface CompactQuotePayloadV1 {
  v: 1;
  id: string;
  n: string;
  d: string;
  vd: number;
  cur?: CurrencyCode;
  t?: TradeId;
  b: {
    n: string;
    p?: string;
    e?: string;
    c?: string;
    l?: string;
  };
  c: {
    n: string;
    a?: string;
    p?: string;
    e?: string;
  };
  i: Array<[string, number, number]>;
  tx?: number;
  da?: number;
  dt?: 'a' | 'p';
  nt?: string;
  wm?: 0 | 1;
}

export function safeNumber(value: unknown, fallback = 0): number {
  const num = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(num) ? num : fallback;
}

export function roundCurrency(value: number): number {
  if (!Number.isFinite(value)) return 0;
  const scaled = Number((value * 100).toPrecision(12));
  const rounded = Math.round(scaled) / 100;
  return Object.is(rounded, -0) ? 0 : rounded;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export function calculateLineTotal(item: Pick<QuoteLineItem, 'qty' | 'unitPrice'>): number {
  const qty = Math.max(0, safeNumber(item.qty));
  const unitPrice = Math.max(0, safeNumber(item.unitPrice));
  return roundCurrency(qty * unitPrice);
}

export function calculateQuoteTotals(
  quote: Pick<Quote, 'items' | 'taxRate' | 'discountValue' | 'discountType'>,
): QuoteTotals {
  const subtotal = roundCurrency(
    quote.items.reduce((sum, item) => sum + calculateLineTotal(item), 0),
  );

  const rawDiscount = Math.max(0, safeNumber(quote.discountValue));
  let discountAmount = 0;

  if (quote.discountType === 'percent') {
    const pct = clamp(rawDiscount, 0, 100);
    discountAmount = roundCurrency(subtotal * (pct / 100));
  } else {
    discountAmount = roundCurrency(Math.min(subtotal, rawDiscount));
  }

  const taxableAmount = roundCurrency(Math.max(0, subtotal - discountAmount));
  const taxRate = clamp(safeNumber(quote.taxRate), 0, 100);
  const taxAmount = roundCurrency(taxableAmount * (taxRate / 100));
  const total = roundCurrency(taxableAmount + taxAmount);

  return {
    subtotal,
    discountAmount,
    taxableAmount,
    taxAmount,
    total,
  };
}

export function getCurrencySymbol(currency: CurrencyCode = 'USD'): string {
  switch (currency) {
    case 'GBP':
      return '£';
    case 'AUD':
      return 'A$';
    case 'CAD':
      return 'C$';
    case 'USD':
    default:
      return '$';
  }
}

export function formatCurrency(amount: number, currency: CurrencyCode = 'USD'): string {
  const safe = roundCurrency(safeNumber(amount));
  const formatted = safe.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${getCurrencySymbol(currency)}${formatted}`;
}

export function generateId(prefix = 'q'): string {
  const rand = Math.random().toString(36).slice(2, 8);
  const ts = Date.now().toString(36).slice(-4);
  return `${prefix}_${ts}${rand}`;
}

export function generateQuoteNumber(date = new Date()): string {
  const yy = String(date.getFullYear()).slice(-2);
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const seq = String(Math.floor(100 + Math.random() * 900));
  return `QB-${yy}${mm}-${seq}`;
}

export function getTodayIsoDate(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getMonthKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export function computeValidUntilDate(issueDate: string, validityDays: number): string {
  const parts = issueDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some((p) => !Number.isFinite(p))) {
    return issueDate;
  }
  const [year, month, day] = parts;
  const days = Math.max(0, Math.round(safeNumber(validityDays, 14)));
  const utcDate = new Date(Date.UTC(year, month - 1, day + days));
  const y = utcDate.getUTCFullYear();
  const m = String(utcDate.getUTCMonth() + 1).padStart(2, '0');
  const d = String(utcDate.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isQuoteExpired(
  issueDate: string,
  validityDays: number,
  todayIso = getTodayIsoDate(),
): boolean {
  const validUntil = computeValidUntilDate(issueDate, validityDays);
  return validUntil < todayIso;
}

export function formatDisplayDate(isoDate: string): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some((p) => !Number.isFinite(p))) {
    return isoDate;
  }
  const [year, month, day] = parts;
  const utcDate = new Date(Date.UTC(year, month - 1, day));
  return utcDate.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function getBusinessInitials(name: string): string {
  const cleaned = name.trim();
  if (!cleaned) return 'QB';
  const words = cleaned
    .split(/\s+/)
    .map((w) => w.replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9]+$/g, ''))
    .filter(Boolean);
  if (words.length === 0) return 'QB';
  if (words.length === 1) {
    return words[0].slice(0, 2).toUpperCase();
  }
  return `${words[0][0] ?? ''}${words[1][0] ?? ''}`.toUpperCase();
}

export function sanitizeHexColor(color: string | undefined, fallback = '#0f172a'): string {
  if (!color) return fallback;
  const trimmed = color.trim();
  return HEX_COLOR_RE.test(trimmed) ? trimmed : fallback;
}

function toSmsSafeToken(lzToken: string): string {
  return lzToken.replace(/\+/g, '_').replace(/\$/g, '~');
}

function fromSmsSafeToken(token: string): string {
  return token.replace(/_/g, '+').replace(/~/g, '$');
}

export interface EncodeQuoteResult {
  encoded: string;
  logoOmittedForLength: boolean;
}

export function encodeQuote(quote: Quote): EncodeQuoteResult {
  const hasLogo = Boolean(quote.business.logoDataUrl);
  const includeLogo =
    hasLogo && quote.business.logoDataUrl.length <= MAX_SHARE_LINK_LOGO_LENGTH;

  const payload: CompactQuotePayloadV1 = {
    v: 1,
    id: quote.id || generateId('q'),
    n: quote.quoteNumber || generateQuoteNumber(),
    d: quote.issueDate || getTodayIsoDate(),
    vd: Math.max(1, Math.round(safeNumber(quote.validityDays, 14))),
    b: {
      n: quote.business.name.trim(),
    },
    c: {
      n: quote.client.name.trim(),
    },
    i: quote.items
      .filter((item) => item.description.trim().length > 0 || safeNumber(item.unitPrice) > 0)
      .map((item) => [
        item.description.trim(),
        Math.max(0, safeNumber(item.qty, 1)),
        Math.max(0, safeNumber(item.unitPrice, 0)),
      ]),
  };

  if (quote.currency !== 'USD') payload.cur = quote.currency;
  if (quote.trade !== 'custom') payload.t = quote.trade;

  if (quote.business.phone.trim()) payload.b.p = quote.business.phone.trim();
  if (quote.business.email.trim()) payload.b.e = quote.business.email.trim();
  const safeColor = sanitizeHexColor(quote.business.accentColor);
  if (safeColor !== '#0f172a') payload.b.c = safeColor;
  if (includeLogo) payload.b.l = quote.business.logoDataUrl;

  if (quote.client.address.trim()) payload.c.a = quote.client.address.trim();
  if (quote.client.phone.trim()) payload.c.p = quote.client.phone.trim();
  if (quote.client.email.trim()) payload.c.e = quote.client.email.trim();

  const taxRate = clamp(safeNumber(quote.taxRate), 0, 100);
  if (taxRate > 0) payload.tx = taxRate;

  const discountVal = Math.max(0, safeNumber(quote.discountValue));
  if (discountVal > 0) {
    payload.da = discountVal;
    if (quote.discountType === 'percent') payload.dt = 'p';
  }

  if (quote.notes.trim()) payload.nt = quote.notes.trim();
  payload.wm = quote.showWatermark ? 1 : 0;

  const json = JSON.stringify(payload);
  const compressed = LZString.compressToEncodedURIComponent(json);

  return {
    encoded: toSmsSafeToken(compressed),
    logoOmittedForLength: hasLogo && !includeLogo,
  };
}

export function decodeQuote(encoded: string): Quote | null {
  if (!encoded || typeof encoded !== 'string') return null;
  const cleaned = encoded.trim();
  if (!cleaned) return null;

  try {
    const restored = fromSmsSafeToken(cleaned);
    const json = LZString.decompressFromEncodedURIComponent(restored);
    if (!json) return null;

    const parsed: unknown = JSON.parse(json);
    if (!parsed || typeof parsed !== 'object') return null;

    const raw = parsed as Partial<CompactQuotePayloadV1>;
    if (raw.v !== 1 || !raw.b || !raw.c || !Array.isArray(raw.i)) {
      return null;
    }

    const currency: CurrencyCode = VALID_CURRENCIES.includes(raw.cur as CurrencyCode)
      ? (raw.cur as CurrencyCode)
      : 'USD';

    const trade: TradeId = VALID_TRADES.includes(raw.t as TradeId)
      ? (raw.t as TradeId)
      : 'custom';

    const discountType: DiscountType = raw.dt === 'p' ? 'percent' : 'amount';

    const items: QuoteLineItem[] = raw.i
      .filter((tuple): tuple is [string, number, number] => Array.isArray(tuple) && tuple.length >= 3)
      .map((tuple, idx) => ({
        id: `item_${idx + 1}`,
        description: String(tuple[0] ?? ''),
        qty: Math.max(0, safeNumber(tuple[1], 1)),
        unitPrice: Math.max(0, safeNumber(tuple[2], 0)),
      }));

    return {
      id: typeof raw.id === 'string' && raw.id ? raw.id : generateId('q'),
      quoteNumber: typeof raw.n === 'string' && raw.n ? raw.n : generateQuoteNumber(),
      issueDate: typeof raw.d === 'string' && raw.d ? raw.d : getTodayIsoDate(),
      validityDays: Math.max(1, Math.round(safeNumber(raw.vd, 14))),
      currency,
      trade,
      business: {
        name: typeof raw.b.n === 'string' ? raw.b.n : '',
        phone: typeof raw.b.p === 'string' ? raw.b.p : '',
        email: typeof raw.b.e === 'string' ? raw.b.e : '',
        accentColor: sanitizeHexColor(raw.b.c, '#0f172a'),
        logoDataUrl: typeof raw.b.l === 'string' ? raw.b.l : '',
      },
      client: {
        name: typeof raw.c.n === 'string' ? raw.c.n : '',
        address: typeof raw.c.a === 'string' ? raw.c.a : '',
        phone: typeof raw.c.p === 'string' ? raw.c.p : '',
        email: typeof raw.c.e === 'string' ? raw.c.e : '',
      },
      items,
      taxRate: clamp(safeNumber(raw.tx, 0), 0, 100),
      discountValue: Math.max(0, safeNumber(raw.da, 0)),
      discountType,
      notes: typeof raw.nt === 'string' ? raw.nt : '',
      showWatermark: raw.wm !== 0,
    };
  } catch {
    return null;
  }
}

export function extractEncodedQuoteFromHash(hash: string): string | null {
  if (!hash) return null;
  const normalized = hash.startsWith('#') ? hash : `#${hash}`;
  if (!normalized.startsWith(SHARE_HASH_PREFIX)) return null;
  const rest = normalized.slice(SHARE_HASH_PREFIX.length);
  // Strip any optional query suffix inside hash (e.g. ?preview=1)
  const [token] = rest.split('?');
  return token ? token.trim() : null;
}

export function buildShareUrl(
  quote: Quote,
  originAndPath: string,
): { url: string; encoded: string; logoOmittedForLength: boolean } {
  const { encoded, logoOmittedForLength } = encodeQuote(quote);
  const cleanBase = originAndPath.split('#')[0].split('?')[0];
  return {
    url: `${cleanBase}${SHARE_HASH_PREFIX}${encoded}`,
    encoded,
    logoOmittedForLength,
  };
}

export function normalizeTradeAlias(value: string | null | undefined): TradeId | undefined {
  if (!value) return undefined;
  const normalized = value.trim().toLowerCase();
  if (!normalized) return undefined;

  if (['cleaning', 'clean', 'house', 'house-cleaning', 'maid', 'janitorial'].includes(normalized)) {
    return 'cleaning';
  }
  if (
    ['lawn', 'lawncare', 'lawn-care', 'landscaping', 'landscape', 'yard', 'mowing'].includes(
      normalized,
    )
  ) {
    return 'lawn';
  }
  if (['handyman', 'repair', 'repairs', 'maintenance', 'home-repair'].includes(normalized)) {
    return 'handyman';
  }
  if (['custom', 'general', 'detailing', 'auto', 'pressure-washing', 'other'].includes(normalized)) {
    return 'custom';
  }
  return undefined;
}

export function parsePrefillParams(search: string): PrefillParams {
  const params = new URLSearchParams(search.startsWith('?') ? search : `?${search}`);
  const result: PrefillParams = {};

  const biz = params.get('biz')?.trim();
  if (biz) result.biz = biz;

  const trade = normalizeTradeAlias(params.get('trade'));
  if (trade) result.trade = trade;

  const phone = params.get('phone')?.trim();
  if (phone) result.phone = phone;

  const email = params.get('email')?.trim();
  if (email) result.email = email;

  const client = params.get('client')?.trim();
  if (client) result.client = client;

  const address = params.get('address')?.trim();
  if (address) result.address = address;

  const color = params.get('color')?.trim();
  if (color) {
    const withHash = color.startsWith('#') ? color : `#${color}`;
    if (HEX_COLOR_RE.test(withHash)) {
      result.color = withHash;
    }
  }

  return result;
}

export function buildProspectBuilderUrl(
  baseUrl: string,
  params: {
    biz: string;
    trade: TradeId;
    phone?: string;
    email?: string;
  },
): string {
  const cleanBase = baseUrl.split('#')[0].split('?')[0];
  const query = new URLSearchParams();
  if (params.biz.trim()) query.set('biz', params.biz.trim());
  query.set('trade', params.trade);
  if (params.phone?.trim()) query.set('phone', params.phone.trim());
  if (params.email?.trim()) query.set('email', params.email.trim());
  return `${cleanBase}?${query.toString()}`;
}

export function createQuoteFromPreset(
  trade: TradeId,
  profile: BusinessProfile,
  options?: {
    showWatermark?: boolean;
    includeSampleClient?: boolean;
    overrideBizName?: string;
    overridePhone?: string;
    overrideEmail?: string;
    overrideAccentColor?: string;
    overrideClientName?: string;
    overrideClientAddress?: string;
  },
): Quote {
  const preset = TRADE_PRESETS[trade];
  const defaultItems = preset.services.filter((s) => s.defaultSelected);
  const chosenItems = defaultItems.length > 0 ? defaultItems : preset.services.slice(0, 2);

  const items: QuoteLineItem[] = chosenItems.map((svc, index) => ({
    id: generateId(`li${index}`),
    description: svc.description,
    qty: svc.qty,
    unitPrice: svc.unitPrice,
  }));

  const client = options?.includeSampleClient
    ? { ...preset.sampleClient }
    : {
        name: options?.overrideClientName ?? '',
        address: options?.overrideClientAddress ?? '',
        phone: '',
        email: '',
      };

  if (options?.overrideClientName) client.name = options.overrideClientName;
  if (options?.overrideClientAddress) client.address = options.overrideClientAddress;

  return {
    id: generateId('q'),
    quoteNumber: generateQuoteNumber(),
    issueDate: getTodayIsoDate(),
    validityDays: profile.validityDays || 14,
    currency: profile.currency || 'USD',
    trade,
    business: {
      name: options?.overrideBizName ?? profile.name,
      phone: options?.overridePhone ?? profile.phone,
      email: options?.overrideEmail ?? profile.email,
      logoDataUrl: profile.logoDataUrl,
      accentColor: sanitizeHexColor(
        options?.overrideAccentColor ?? profile.accentColor,
        preset.defaultAccentColor,
      ),
    },
    client,
    items,
    taxRate: 0,
    discountValue: 0,
    discountType: 'amount',
    notes: profile.defaultNotes.trim() || preset.defaultNotes,
    showWatermark: options?.showWatermark ?? true,
  };
}

export function sanitizePhoneForHref(phone: string): string {
  return phone.replace(/[^\d+]/g, '');
}

export function buildProSendSmsHref(quote: Quote, shareUrl: string): string {
  const totals = calculateQuoteTotals(quote);
  const formattedTotal = formatCurrency(totals.total, quote.currency);
  const greeting = quote.client.name.trim() ? `Hi ${quote.client.name.trim()}, ` : 'Hi, ';
  const biz = quote.business.name.trim() ? `from ${quote.business.name.trim()} ` : '';
  const body = `${greeting}here is your quote ${biz}(${quote.quoteNumber}) for ${formattedTotal}. View & approve in one tap: ${shareUrl}`;
  const phone = sanitizePhoneForHref(quote.client.phone);
  return phone ? `sms:${phone}?body=${encodeURIComponent(body)}` : `sms:?&body=${encodeURIComponent(body)}`;
}

export function buildClientApprovalSummaryText(
  quote: Quote,
  approval: ClientApprovalRecord,
): string {
  const totals = calculateQuoteTotals(quote);
  const formattedTotal = formatCurrency(totals.total, quote.currency);
  const bizName = quote.business.name.trim() || 'there';
  const lines = [
    `Hi ${bizName}, I approved Quote #${quote.quoteNumber} (${formattedTotal}).`,
    `Approved by: ${approval.clientName}`,
  ];
  if (approval.preferredDate.trim()) {
    lines.push(`Preferred date/time: ${approval.preferredDate.trim()}`);
  }
  if (approval.note.trim()) {
    lines.push(`Note: ${approval.note.trim()}`);
  }
  lines.push(`Confirmation #: ${approval.confirmationCode}`);
  return lines.join('\n');
}

export function buildClientApprovalSmsHref(
  quote: Quote,
  approval: ClientApprovalRecord,
): string {
  const body = buildClientApprovalSummaryText(quote, approval);
  const phone = sanitizePhoneForHref(quote.business.phone);
  return phone ? `sms:${phone}?body=${encodeURIComponent(body)}` : `sms:?&body=${encodeURIComponent(body)}`;
}

export function buildClientApprovalMailtoHref(
  quote: Quote,
  approval: ClientApprovalRecord,
): string {
  const totals = calculateQuoteTotals(quote);
  const formattedTotal = formatCurrency(totals.total, quote.currency);
  const subject = `Quote Approved: #${quote.quoteNumber} (${formattedTotal}) — ${approval.clientName}`;
  const body = buildClientApprovalSummaryText(quote, approval);
  const recipient = quote.business.email.trim();
  return `mailto:${encodeURIComponent(recipient)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function generateConfirmationCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = 'OK-';
  for (let i = 0; i < 6; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}
