/**
 * Billing & Freemium Configuration for QuickBid.
 *
 * Replace the placeholder checkout URLs below with your real
 * LemonSqueezy or Stripe Payment Links before launch.
 */
export const BILLING_CONFIG = {
  appName: 'QuickBid',
  freeQuotesPerMonth: 3,

  plans: {
    monthly: {
      name: 'QuickBid Pro',
      priceLabel: '$9',
      cadenceLabel: '/month',
      description: 'Cancel anytime. Pay for itself on your very first won job.',
      // Replace with your live LemonSqueezy or Stripe Payment Link:
      checkoutUrl: 'https://buy.stripe.com/REPLACE_WITH_QUICKBID_MONTHLY_LINK',
    },
    lifetime: {
      name: 'Early-Bird Lifetime',
      priceLabel: '$29',
      cadenceLabel: 'one-time',
      badge: 'Best Value · Launch Offer',
      description: 'Pay once, own QuickBid Pro forever. No monthly CRM tax.',
      // Replace with your live LemonSqueezy or Stripe Payment Link:
      checkoutUrl: 'https://buy.stripe.com/REPLACE_WITH_QUICKBID_LIFETIME_LINK',
    },
  },

  proBenefits: [
    'Remove "Powered by QuickBid" watermark on links & PDFs',
    'Custom brand accent color & business logo',
    'Unlimited monthly quotes & saved quote templates',
    'Instant duplicate & reuse past client quotes',
  ],

  /**
   * Unlock codes you can hand to early-bird buyers (e.g. inside your
   * Stripe/LemonSqueezy receipt email) or use for local testing.
   */
  validUnlockCodes: ['EARLYBIRD', 'QUICKBID-PRO', 'FOUNDER29'] as readonly string[],
} as const;

export function isPlaceholderCheckoutUrl(url: string): boolean {
  return !url || url.includes('REPLACE_WITH_');
}

export function isValidUnlockCode(code: string): boolean {
  const normalized = code.trim().toUpperCase();
  return (BILLING_CONFIG.validUnlockCodes as readonly string[]).includes(normalized);
}
