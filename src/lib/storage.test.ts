import { describe, expect, it } from 'vitest';
import {
  consumeQuoteQuota,
  deleteSavedQuote,
  getQuotaStatus,
  loadBusinessProfile,
  loadProStatus,
  loadSavedQuotes,
  saveBusinessProfile,
  saveProStatus,
  upsertSavedQuote,
  type StorageLike,
} from './storage';
import { createQuoteFromPreset } from './quote';

function createMemoryStorage(): StorageLike {
  const store = new Map<string, string>();
  return {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => {
      store.set(key, value);
    },
    removeItem: (key) => {
      store.delete(key);
    },
  };
}

describe('storage & monthly freemium quota', () => {
  it('allows up to 3 unique free quotes per month and deduplicates repeat actions on the same quote', () => {
    const storage = createMemoryStorage();
    const month = '2025-05';

    expect(consumeQuoteQuota('q1', false, month, storage)).toEqual({
      allowed: true,
      used: 1,
      remaining: 2,
      limit: 3,
    });

    // Re-sharing or downloading PDF for q1 does not consume a second slot
    expect(consumeQuoteQuota('q1', false, month, storage)).toEqual({
      allowed: true,
      used: 1,
      remaining: 2,
      limit: 3,
    });

    expect(consumeQuoteQuota('q2', false, month, storage).remaining).toBe(1);
    expect(consumeQuoteQuota('q3', false, month, storage).remaining).toBe(0);

    // 4th unique quote in the same month is blocked on Free
    expect(consumeQuoteQuota('q4', false, month, storage)).toEqual({
      allowed: false,
      used: 3,
      remaining: 0,
      limit: 3,
    });

    // Next month resets automatically
    expect(consumeQuoteQuota('q4', false, '2025-06', storage)).toEqual({
      allowed: true,
      used: 1,
      remaining: 2,
      limit: 3,
    });
  });

  it('bypasses monthly limits when Pro is unlocked', () => {
    const storage = createMemoryStorage();
    const month = '2025-05';
    consumeQuoteQuota('q1', false, month, storage);
    consumeQuoteQuota('q2', false, month, storage);
    consumeQuoteQuota('q3', false, month, storage);

    expect(consumeQuoteQuota('q4', true, month, storage).allowed).toBe(true);
    expect(getQuotaStatus(true, month, storage).remaining).toBe(Infinity);
  });

  it('persists business profile, pro status, and saved quotes history', () => {
    const storage = createMemoryStorage();
    const profile = loadBusinessProfile(storage);
    saveBusinessProfile({ ...profile, name: 'Bright Yard LLC', accentColor: '#15803d' }, storage);
    expect(loadBusinessProfile(storage).name).toBe('Bright Yard LLC');

    expect(loadProStatus(storage)).toBe(false);
    saveProStatus(true, 'code', storage);
    expect(loadProStatus(storage)).toBe(true);

    const q1 = createQuoteFromPreset('lawn', loadBusinessProfile(storage));
    const q2 = createQuoteFromPreset('handyman', loadBusinessProfile(storage));
    upsertSavedQuote(q1, storage);
    upsertSavedQuote(q2, storage);

    const saved = loadSavedQuotes(storage);
    expect(saved.map((q) => q.id)).toEqual([q2.id, q1.id]);

    deleteSavedQuote(q2.id, storage);
    expect(loadSavedQuotes(storage).map((q) => q.id)).toEqual([q1.id]);
  });
});
