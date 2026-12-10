import { useState } from 'react';
import { Check, Crown, ExternalLink, KeyRound, Sparkles, X } from 'lucide-react';
import {
  BILLING_CONFIG,
  isPlaceholderCheckoutUrl,
  isValidUnlockCode,
} from '../config/billing';

interface UpgradeModalProps {
  open: boolean;
  isPro: boolean;
  quotaUsed: number;
  quotaLimit: number;
  triggerReason?: string;
  onClose: () => void;
  onTogglePro: (unlocked: boolean, source: 'demo' | 'code') => void;
  onNotify: (message: string, tone?: 'success' | 'info' | 'error') => void;
}

export function UpgradeModal({
  open,
  isPro,
  quotaUsed,
  quotaLimit,
  triggerReason,
  onClose,
  onTogglePro,
  onNotify,
}: UpgradeModalProps) {
  const [unlockCode, setUnlockCode] = useState('');
  const [codeError, setCodeError] = useState('');
  const [checkoutNotice, setCheckoutNotice] = useState('');

  if (!open) return null;

  function handleCheckoutClick(planKey: 'monthly' | 'lifetime') {
    const plan = BILLING_CONFIG.plans[planKey];
    if (isPlaceholderCheckoutUrl(plan.checkoutUrl)) {
      setCheckoutNotice(
        `Checkout URL not configured yet. Update src/config/billing.ts with your live Stripe or LemonSqueezy link — or use Demo Pro below to test Pro features right now.`,
      );
      return;
    }
    window.open(plan.checkoutUrl, '_blank', 'noopener,noreferrer');
  }

  function handleApplyCode(event: React.FormEvent) {
    event.preventDefault();
    if (!unlockCode.trim()) {
      setCodeError('Enter your unlock code first.');
      return;
    }
    if (!isValidUnlockCode(unlockCode)) {
      setCodeError('Code not recognized. Try EARLYBIRD or use the Demo Pro toggle below.');
      return;
    }
    setCodeError('');
    setUnlockCode('');
    onTogglePro(true, 'code');
    onNotify('QuickBid Pro unlocked! Watermark removed and unlimited quotes enabled.', 'success');
    onClose();
  }

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
      <div className="relative max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="bg-slate-950 px-6 py-5 text-white">
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="Close upgrade modal"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/15 px-3 py-1 text-xs font-bold text-amber-300 ring-1 ring-amber-400/30">
            <Crown className="h-3.5 w-3.5" />
            {isPro ? 'QuickBid Pro Active' : 'Upgrade to QuickBid Pro'}
          </div>

          <h2 className="mt-3 text-xl font-extrabold tracking-tight sm:text-2xl">
            {isPro
              ? 'You have unlimited quotes & clean branding.'
              : 'Look like a $500k crew — without paying $99/mo'}
          </h2>
          <p className="mt-1 text-sm text-slate-300">
            {triggerReason ||
              `Free plan includes ${quotaLimit} quotes/month (${quotaUsed}/${quotaLimit} used this month) with a small QuickBid footer.`}
          </p>
        </div>

        <div className="p-6">
          {/* Benefits List */}
          <ul className="space-y-2.5 text-sm text-slate-700">
            {BILLING_CONFIG.proBenefits.map((benefit) => (
              <li key={benefit} className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                  <Check className="h-3.5 w-3.5" />
                </span>
                <span className="font-medium">{benefit}</span>
              </li>
            ))}
          </ul>

          {/* Pricing Cards */}
          <div className="mt-6 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            {/* Monthly */}
            <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <div>
                <p className="text-xs font-bold tracking-wider text-slate-500 uppercase">
                  {BILLING_CONFIG.plans.monthly.name}
                </p>
                <div className="mt-2 flex items-baseline gap-1">
                  <span className="text-3xl font-extrabold text-slate-900">
                    {BILLING_CONFIG.plans.monthly.priceLabel}
                  </span>
                  <span className="text-xs font-semibold text-slate-500">
                    {BILLING_CONFIG.plans.monthly.cadenceLabel}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  {BILLING_CONFIG.plans.monthly.description}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleCheckoutClick('monthly')}
                className="mt-4 inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white transition hover:bg-slate-800"
              >
                Choose Monthly
                <ExternalLink className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Early-Bird Lifetime */}
            <div className="relative flex flex-col justify-between rounded-2xl border-2 border-amber-400 bg-amber-50/50 p-4 shadow-xs">
              <span className="absolute -top-2.5 right-3 rounded-full bg-amber-400 px-2.5 py-0.5 text-[10px] font-extrabold tracking-wide text-slate-950 uppercase">
                {BILLING_CONFIG.plans.lifetime.badge}
              </span>
              <div>
                <p className="text-xs font-bold tracking-wider text-amber-800 uppercase">
                  {BILLING_CONFIG.plans.lifetime.name}
                </p>
                <div className="mt-2 flex items-baseline gap-1">
                  <span className="text-3xl font-extrabold text-slate-900">
                    {BILLING_CONFIG.plans.lifetime.priceLabel}
                  </span>
                  <span className="text-xs font-semibold text-slate-600">
                    {BILLING_CONFIG.plans.lifetime.cadenceLabel}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                  {BILLING_CONFIG.plans.lifetime.description}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleCheckoutClick('lifetime')}
                className="mt-4 inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-extrabold text-slate-950 transition hover:bg-amber-400"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Get Lifetime Deal
                <ExternalLink className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {checkoutNotice && (
            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-900">
              {checkoutNotice}
            </div>
          )}

          {/* Unlock Code + Demo Toggle */}
          <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
              <KeyRound className="h-3.5 w-3.5 text-slate-500" />
              Already purchased or testing?
            </div>

            <form onSubmit={handleApplyCode} className="mt-2.5 flex gap-2">
              <input
                type="text"
                value={unlockCode}
                onChange={(e) => {
                  setUnlockCode(e.target.value);
                  if (codeError) setCodeError('');
                }}
                placeholder="Enter unlock code (e.g. EARLYBIRD)"
                className="min-h-[40px] flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-slate-900 placeholder:normal-case placeholder:font-normal placeholder:tracking-normal focus:border-slate-900 focus:outline-none"
              />
              <button
                type="submit"
                className="min-h-[40px] rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-slate-800"
              >
                Unlock
              </button>
            </form>
            {codeError && <p className="mt-1.5 text-xs font-medium text-rose-600">{codeError}</p>}

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3">
              <span className="text-[11px] text-slate-500">
                Instant local toggle to test Free vs. Pro watermark &amp; limits:
              </span>
              <button
                type="button"
                onClick={() => {
                  const next = !isPro;
                  onTogglePro(next, 'demo');
                  onNotify(
                    next
                      ? 'Demo Pro enabled — watermark removed & unlimited quotes active.'
                      : 'Switched back to Free tier (3 quotes/mo + QuickBid watermark).',
                    'info',
                  );
                  if (next) onClose();
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  isPro
                    ? 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                    : 'bg-emerald-600 text-white hover:bg-emerald-500'
                }`}
              >
                {isPro ? 'Switch Back to Free' : 'Enable Demo Pro'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
