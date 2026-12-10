import { describe, expect, it } from 'vitest';
import {
  MAX_SHARE_LINK_LOGO_LENGTH,
  buildClientApprovalMailtoHref,
  buildClientApprovalSmsHref,
  buildProSendSmsHref,
  buildProspectBuilderUrl,
  buildShareUrl,
  calculateLineTotal,
  calculateQuoteTotals,
  computeValidUntilDate,
  createQuoteFromPreset,
  decodeQuote,
  encodeQuote,
  extractEncodedQuoteFromHash,
  formatCurrency,
  getBusinessInitials,
  isQuoteExpired,
  parsePrefillParams,
} from './quote';
import { DEFAULT_BUSINESS_PROFILE } from './storage';
import type { ClientApprovalRecord, Quote } from '../types/quote';

function makeSampleQuote(overrides?: Partial<Quote>): Quote {
  return {
    id: 'q_test123',
    quoteNumber: 'QB-2505-101',
    issueDate: '2025-05-10',
    validityDays: 14,
    currency: 'USD',
    trade: 'lawn',
    business: {
      name: "Joe's Lawn & Yard Care",
      phone: '(512) 555-0199',
      email: 'joe@joeslawn.com',
      logoDataUrl: '',
      accentColor: '#15803d',
    },
    client: {
      name: 'Sarah Miller',
      address: '412 Oak St, Austin, TX 78704',
      phone: '(512) 555-0148',
      email: 'sarah@example.com',
    },
    items: [
      { id: '1', description: 'Weekly Mow & Edge', qty: 1, unitPrice: 65 },
      { id: '2', description: 'Mulch Installation (cubic yd)', qty: 3, unitPrice: 95 },
    ],
    taxRate: 8.25,
    discountValue: 25,
    discountType: 'amount',
    notes: 'Includes full blow-off of walkways & driveway.',
    showWatermark: true,
    ...overrides,
  };
}

describe('quote math & totals', () => {
  it('calculates line totals accurately and clamps invalid/negative inputs', () => {
    expect(calculateLineTotal({ qty: 3, unitPrice: 95 })).toBe(285);
    expect(calculateLineTotal({ qty: 2.5, unitPrice: 19.99 })).toBe(49.98);
    expect(calculateLineTotal({ qty: 1, unitPrice: 1.005 })).toBe(1.01);
    expect(calculateLineTotal({ qty: -2, unitPrice: 50 })).toBe(0);
    expect(calculateLineTotal({ qty: 2, unitPrice: -10 })).toBe(0);
    expect(calculateLineTotal({ qty: Number.NaN, unitPrice: 100 })).toBe(0);
  });

  it('calculates subtotal, fixed discount, tax, and grand total', () => {
    // Subtotal = 65 + 285 = 350
    // Discount = 25 -> Taxable = 325
    // Tax = 325 * 8.25% = 26.8125 -> 26.81
    // Total = 351.81
    const totals = calculateQuoteTotals(makeSampleQuote());
    expect(totals).toEqual({
      subtotal: 350,
      discountAmount: 25,
      taxableAmount: 325,
      taxAmount: 26.81,
      total: 351.81,
    });
  });

  it('calculates percentage discounts and applies tax on post-discount amount', () => {
    // Subtotal = 200, 15% discount = 30, Taxable = 170, 10% tax = 17, Total = 187
    const totals = calculateQuoteTotals({
      items: [{ id: '1', description: 'Deep Clean', qty: 1, unitPrice: 200 }],
      discountType: 'percent',
      discountValue: 15,
      taxRate: 10,
    });
    expect(totals).toEqual({
      subtotal: 200,
      discountAmount: 30,
      taxableAmount: 170,
      taxAmount: 17,
      total: 187,
    });
  });

  it('caps fixed discount at subtotal and percentage discount at 100%', () => {
    const fixedCapped = calculateQuoteTotals({
      items: [{ id: '1', description: 'Faucet Swap', qty: 1, unitPrice: 100 }],
      discountType: 'amount',
      discountValue: 500,
      taxRate: 8,
    });
    expect(fixedCapped.discountAmount).toBe(100);
    expect(fixedCapped.taxableAmount).toBe(0);
    expect(fixedCapped.taxAmount).toBe(0);
    expect(fixedCapped.total).toBe(0);

    const pctCapped = calculateQuoteTotals({
      items: [{ id: '1', description: 'Faucet Swap', qty: 1, unitPrice: 100 }],
      discountType: 'percent',
      discountValue: 140,
      taxRate: 8,
    });
    expect(pctCapped.discountAmount).toBe(100);
    expect(pctCapped.total).toBe(0);
  });

  it('handles floating-point precision cleanly', () => {
    const totals = calculateQuoteTotals({
      items: [
        { id: '1', description: 'A', qty: 1, unitPrice: 0.1 },
        { id: '2', description: 'B', qty: 1, unitPrice: 0.2 },
      ],
      discountType: 'amount',
      discountValue: 0,
      taxRate: 0,
    });
    expect(totals.subtotal).toBe(0.3);
    expect(totals.total).toBe(0.3);
  });

  it('formats currencies with expected symbols', () => {
    expect(formatCurrency(1250.5, 'USD')).toBe('$1,250.50');
    expect(formatCurrency(85, 'GBP')).toBe('£85.00');
    expect(formatCurrency(199.9, 'AUD')).toBe('A$199.90');
    expect(formatCurrency(42, 'CAD')).toBe('C$42.00');
  });

  it('extracts clean business initials skipping punctuation tokens', () => {
    expect(getBusinessInitials('Sparkle & Shine Home Cleaning')).toBe('SS');
    expect(getBusinessInitials("Joe's Lawn Care")).toBe('JL');
    expect(getBusinessInitials('QuickBid')).toBe('QU');
    expect(getBusinessInitials('')).toBe('QB');
  });
});

describe('date & validity helpers', () => {
  it('computes valid-until dates accurately across month boundaries', () => {
    expect(computeValidUntilDate('2025-05-25', 14)).toBe('2025-06-08');
    expect(computeValidUntilDate('2024-02-25', 5)).toBe('2024-03-01');
  });

  it('detects expired vs active quotes', () => {
    expect(isQuoteExpired('2025-05-01', 14, '2025-05-15')).toBe(false);
    expect(isQuoteExpired('2025-05-01', 14, '2025-05-16')).toBe(true);
  });
});

describe('share link encode / decode round-trip', () => {
  it('encodes and decodes a full quote accurately with SMS-safe token', () => {
    const original = makeSampleQuote({
      currency: 'AUD',
      discountType: 'percent',
      discountValue: 10,
      showWatermark: false,
      notes: 'Includes eco-safe wash & 100% guarantee — call Joe anytime!',
    });

    const { encoded, logoOmittedForLength } = encodeQuote(original);
    expect(logoOmittedForLength).toBe(false);
    // Strictly unreserved RFC 3986 chars so SMS/WhatsApp linkifiers never break it
    expect(encoded).toMatch(/^[A-Za-z0-9\-_~]+$/);
    expect(encoded.length).toBeLessThan(650);

    const decoded = decodeQuote(encoded);
    expect(decoded).not.toBeNull();
    expect(decoded?.id).toBe(original.id);
    expect(decoded?.quoteNumber).toBe(original.quoteNumber);
    expect(decoded?.issueDate).toBe(original.issueDate);
    expect(decoded?.validityDays).toBe(original.validityDays);
    expect(decoded?.currency).toBe('AUD');
    expect(decoded?.trade).toBe('lawn');
    expect(decoded?.business).toEqual(original.business);
    expect(decoded?.client).toEqual(original.client);
    expect(decoded?.taxRate).toBe(original.taxRate);
    expect(decoded?.discountValue).toBe(10);
    expect(decoded?.discountType).toBe('percent');
    expect(decoded?.notes).toBe(original.notes);
    expect(decoded?.showWatermark).toBe(false);
    expect(decoded?.items.map(({ description, qty, unitPrice }) => ({ description, qty, unitPrice }))).toEqual(
      original.items.map(({ description, qty, unitPrice }) => ({ description, qty, unitPrice })),
    );
  });

  it('omits oversized logos from URL while preserving compact SVG logos', () => {
    const tinySvgLogo = 'data:image/svg+xml;base64,PHN2Zy8+';
    const withTiny = makeSampleQuote({
      business: { ...makeSampleQuote().business, logoDataUrl: tinySvgLogo },
    });
    const resTiny = encodeQuote(withTiny);
    expect(resTiny.logoOmittedForLength).toBe(false);
    expect(decodeQuote(resTiny.encoded)?.business.logoDataUrl).toBe(tinySvgLogo);

    const hugeLogo = `data:image/png;base64,${'A'.repeat(MAX_SHARE_LINK_LOGO_LENGTH + 500)}`;
    const withHuge = makeSampleQuote({
      business: { ...makeSampleQuote().business, logoDataUrl: hugeLogo },
    });
    const resHuge = encodeQuote(withHuge);
    expect(resHuge.logoOmittedForLength).toBe(true);
    expect(decodeQuote(resHuge.encoded)?.business.logoDataUrl).toBe('');
  });

  it('returns null safely for invalid or corrupted share tokens', () => {
    expect(decodeQuote('')).toBeNull();
    expect(decodeQuote('not-a-valid-quote-token!!!')).toBeNull();
    expect(decodeQuote('N4IgDgpgTgLg')).toBeNull();
  });

  it('extracts encoded token from hash and builds clean share URLs', () => {
    const quote = makeSampleQuote();
    const { url, encoded } = buildShareUrl(quote, 'https://quickbid.app/?biz=Test#old');
    expect(url).toBe(`https://quickbid.app/#/q/${encoded}`);
    expect(extractEncodedQuoteFromHash(`#/q/${encoded}`)).toBe(encoded);
    expect(extractEncodedQuoteFromHash(`#/q/${encoded}?preview=1`)).toBe(encoded);
    expect(extractEncodedQuoteFromHash('#/other')).toBeNull();
  });
});

describe('cold outreach prefill & messaging helpers', () => {
  it('parses ?biz and ?trade query params with friendly aliases', () => {
    const prefill = parsePrefillParams(
      "?biz=Joe's+Lawn+Care&trade=landscaping&phone=512-555-0199&color=15803d",
    );
    expect(prefill).toEqual({
      biz: "Joe's Lawn Care",
      trade: 'lawn',
      phone: '512-555-0199',
      color: '#15803d',
    });

    expect(parsePrefillParams('?trade=house-cleaning').trade).toBe('cleaning');
    expect(parsePrefillParams('?trade=repair').trade).toBe('handyman');
    expect(parsePrefillParams('?trade=detailing').trade).toBe('custom');
    expect(parsePrefillParams('?color=invalid').color).toBeUndefined();
  });

  it('builds prospect builder URLs that round-trip through parsePrefillParams', () => {
    const url = buildProspectBuilderUrl('https://quickbid.app/#/q/abc', {
      biz: "Mike's Handyman Pro",
      trade: 'handyman',
      phone: '(303) 555-0100',
    });
    const parsedUrl = new URL(url);
    expect(parsedUrl.origin + parsedUrl.pathname).toBe('https://quickbid.app/');
    expect(parsePrefillParams(parsedUrl.search)).toEqual({
      biz: "Mike's Handyman Pro",
      trade: 'handyman',
      phone: '(303) 555-0100',
    });
  });

  it('creates trade preset quotes and builds valid SMS/Email reply links', () => {
    const quote = createQuoteFromPreset('cleaning', DEFAULT_BUSINESS_PROFILE, {
      overrideBizName: 'Sparkle Clean',
      overridePhone: '(512) 555-0111',
      overrideEmail: 'hello@sparkle.test',
      includeSampleClient: true,
    });
    expect(quote.items.length).toBeGreaterThanOrEqual(2);
    expect(quote.business.name).toBe('Sparkle Clean');

    const proSms = buildProSendSmsHref(quote, 'https://quickbid.app/#/q/xyz');
    expect(proSms).toContain('sms:5125550111'.replace('0111', '0148'));
    expect(decodeURIComponent(proSms)).toContain('https://quickbid.app/#/q/xyz');

    const approval: ClientApprovalRecord = {
      clientName: 'Sarah Jenkins',
      preferredDate: 'Thursday 10am',
      note: 'Gate code is 1234',
      approvedAt: '2025-05-10T15:00:00.000Z',
      confirmationCode: 'OK-9K2M4P',
    };
    const smsReply = buildClientApprovalSmsHref(quote, approval);
    expect(smsReply.startsWith('sms:5125550111?body=')).toBe(true);
    expect(decodeURIComponent(smsReply)).toContain('OK-9K2M4P');
    expect(decodeURIComponent(smsReply)).toContain('Gate code is 1234');

    const mailReply = buildClientApprovalMailtoHref(quote, approval);
    expect(mailReply.startsWith('mailto:hello%40sparkle.test?subject=')).toBe(true);
    expect(decodeURIComponent(mailReply)).toContain('Sarah Jenkins');
  });
});
