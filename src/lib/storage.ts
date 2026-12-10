import { BILLING_CONFIG } from '../config/billing';
import type {
  BusinessProfile,
  ClientApprovalRecord,
  MonthlyQuotaRecord,
  Quote,
} from '../types/quote';
import { getMonthKey } from './quote';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const KEYS = {
  businessProfile: 'quickbid:business_profile:v1',
  savedQuotes: 'quickbid:saved_quotes:v1',
  monthlyQuota: 'quickbid:monthly_quota:v1',
  proUnlocked: 'quickbid:pro_unlocked:v1',
  clientApprovals: 'quickbid:client_approvals:v1',
} as const;

const MAX_SAVED_QUOTES = 50;

export const DEFAULT_BUSINESS_PROFILE: BusinessProfile = {
  name: '',
  phone: '',
  email: '',
  logoDataUrl: '',
  accentColor: '#0f172a',
  validityDays: 14,
  currency: 'USD',
  defaultNotes: '',
};

function getBrowserStorage(): StorageLike | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // Storage disabled (e.g., private mode restriction)
  }
  return null;
}

function safeReadJson<T>(storage: StorageLike | null, key: string, fallback: T): T {
  if (!storage) return fallback;
  try {
    const raw = storage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJson(storage: StorageLike | null, key: string, value: unknown): boolean {
  if (!storage) return false;
  try {
    storage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function loadBusinessProfile(storage = getBrowserStorage()): BusinessProfile {
  const stored = safeReadJson<Partial<BusinessProfile>>(storage, KEYS.businessProfile, {});
  return {
    ...DEFAULT_BUSINESS_PROFILE,
    ...stored,
    validityDays:
      typeof stored.validityDays === 'number' && stored.validityDays > 0
        ? stored.validityDays
        : DEFAULT_BUSINESS_PROFILE.validityDays,
  };
}

export function saveBusinessProfile(
  profile: BusinessProfile,
  storage = getBrowserStorage(),
): boolean {
  return safeWriteJson(storage, KEYS.businessProfile, profile);
}

export function loadSavedQuotes(storage = getBrowserStorage()): Quote[] {
  const list = safeReadJson<Quote[]>(storage, KEYS.savedQuotes, []);
  return Array.isArray(list) ? list : [];
}

export function upsertSavedQuote(quote: Quote, storage = getBrowserStorage()): Quote[] {
  const existing = loadSavedQuotes(storage);
  const stamped: Quote = {
    ...quote,
    updatedAt: new Date().toISOString(),
  };
  const next = [stamped, ...existing.filter((q) => q.id !== quote.id)].slice(0, MAX_SAVED_QUOTES);
  safeWriteJson(storage, KEYS.savedQuotes, next);
  return next;
}

export function deleteSavedQuote(quoteId: string, storage = getBrowserStorage()): Quote[] {
  const existing = loadSavedQuotes(storage);
  const next = existing.filter((q) => q.id !== quoteId);
  safeWriteJson(storage, KEYS.savedQuotes, next);
  return next;
}

export function loadProStatus(storage = getBrowserStorage()): boolean {
  const value = safeReadJson<{ unlocked?: boolean }>(storage, KEYS.proUnlocked, {});
  return Boolean(value.unlocked);
}

export function saveProStatus(
  unlocked: boolean,
  source: 'demo' | 'code' = 'demo',
  storage = getBrowserStorage(),
): boolean {
  return safeWriteJson(storage, KEYS.proUnlocked, {
    unlocked,
    source,
    updatedAt: new Date().toISOString(),
  });
}

export function loadMonthlyQuota(
  monthKey = getMonthKey(),
  storage = getBrowserStorage(),
): MonthlyQuotaRecord {
  const stored = safeReadJson<Partial<MonthlyQuotaRecord>>(storage, KEYS.monthlyQuota, {});
  if (stored.month === monthKey && Array.isArray(stored.quoteIds)) {
    return {
      month: monthKey,
      quoteIds: stored.quoteIds.filter((id): id is string => typeof id === 'string'),
    };
  }
  return {
    month: monthKey,
    quoteIds: [],
  };
}

export function getQuotaStatus(
  isPro: boolean,
  monthKey = getMonthKey(),
  storage = getBrowserStorage(),
): {
  used: number;
  limit: number;
  remaining: number;
  isPro: boolean;
  quoteIds: string[];
} {
  const record = loadMonthlyQuota(monthKey, storage);
  const limit = BILLING_CONFIG.freeQuotesPerMonth;
  const used = record.quoteIds.length;
  return {
    used,
    limit,
    remaining: isPro ? Infinity : Math.max(0, limit - used),
    isPro,
    quoteIds: record.quoteIds,
  };
}

/**
 * Checks whether the pro can export/share `quoteId`, and records it against
 * the monthly free quota if not already counted.
 */
export function consumeQuoteQuota(
  quoteId: string,
  isPro: boolean,
  monthKey = getMonthKey(),
  storage = getBrowserStorage(),
): { allowed: boolean; used: number; remaining: number; limit: number } {
  const limit = BILLING_CONFIG.freeQuotesPerMonth;
  const record = loadMonthlyQuota(monthKey, storage);

  if (isPro) {
    return {
      allowed: true,
      used: record.quoteIds.length,
      remaining: Infinity,
      limit,
    };
  }

  if (record.quoteIds.includes(quoteId)) {
    return {
      allowed: true,
      used: record.quoteIds.length,
      remaining: Math.max(0, limit - record.quoteIds.length),
      limit,
    };
  }

  if (record.quoteIds.length >= limit) {
    return {
      allowed: false,
      used: record.quoteIds.length,
      remaining: 0,
      limit,
    };
  }

  const nextRecord: MonthlyQuotaRecord = {
    month: monthKey,
    quoteIds: [...record.quoteIds, quoteId],
  };
  safeWriteJson(storage, KEYS.monthlyQuota, nextRecord);

  return {
    allowed: true,
    used: nextRecord.quoteIds.length,
    remaining: Math.max(0, limit - nextRecord.quoteIds.length),
    limit,
  };
}

export function loadClientApproval(
  quoteKey: string,
  storage = getBrowserStorage(),
): ClientApprovalRecord | null {
  const map = safeReadJson<Record<string, ClientApprovalRecord>>(
    storage,
    KEYS.clientApprovals,
    {},
  );
  return map[quoteKey] ?? null;
}

export function saveClientApproval(
  quoteKey: string,
  approval: ClientApprovalRecord,
  storage = getBrowserStorage(),
): boolean {
  const map = safeReadJson<Record<string, ClientApprovalRecord>>(
    storage,
    KEYS.clientApprovals,
    {},
  );
  map[quoteKey] = approval;
  return safeWriteJson(storage, KEYS.clientApprovals, map);
}
