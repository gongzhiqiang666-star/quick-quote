import { useRef, useState } from 'react';
import {
  Briefcase,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Eye,
  FilePlus2,
  ImagePlus,
  MessageSquare,
  Plus,
  Printer,
  Save,
  Sparkles,
  Trash2,
  Trees,
  Wrench,
  X,
} from 'lucide-react';
import {
  BRAND_COLOR_SWATCHES,
  CURRENCY_OPTIONS,
  TRADE_LIST,
  TRADE_PRESETS,
  VALIDITY_OPTIONS,
} from '../data/presets';
import { processLogoFile } from '../lib/image';
import {
  calculateLineTotal,
  calculateQuoteTotals,
  formatCurrency,
  generateId,
  getCurrencySymbol,
} from '../lib/quote';
import type {
  BusinessProfile,
  CurrencyCode,
  DiscountType,
  Quote,
  QuoteLineItem,
  TradeId,
} from '../types/quote';
import { QuoteDocument } from './QuoteDocument';

interface QuoteBuilderProps {
  quote: Quote;
  profile: BusinessProfile;
  isPro: boolean;
  quotaUsed: number;
  quotaLimit: number;
  onUpdateQuote: (updater: (prev: Quote) => Quote) => void;
  onUpdateProfile: (updater: (prev: BusinessProfile) => BusinessProfile) => void;
  onSelectTrade: (trade: TradeId) => void;
  onCopyClientLink: () => void;
  onTextQuote: () => void;
  onDownloadPdf: () => void;
  onSaveQuote: () => void;
  onPreviewClient: () => void;
  onNewQuote: () => void;
  onOpenUpgrade: () => void;
  onNotify: (message: string, tone?: 'success' | 'info' | 'error') => void;
}

const TRADE_ICONS: Record<TradeId, typeof Sparkles> = {
  cleaning: Sparkles,
  lawn: Trees,
  handyman: Wrench,
  custom: Briefcase,
};

export function QuoteBuilder({
  quote,
  profile,
  isPro,
  quotaUsed,
  quotaLimit,
  onUpdateQuote,
  onUpdateProfile,
  onSelectTrade,
  onCopyClientLink,
  onTextQuote,
  onDownloadPdf,
  onSaveQuote,
  onPreviewClient,
  onNewQuote,
  onOpenUpgrade,
  onNotify,
}: QuoteBuilderProps) {
  const [profileExpanded, setProfileExpanded] = useState<boolean>(() => !profile.name.trim());
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const totals = calculateQuoteTotals(quote);
  const activePreset = TRADE_PRESETS[quote.trade];
  const currencySymbol = getCurrencySymbol(quote.currency);
  const remainingFree = Math.max(0, quotaLimit - quotaUsed);

  function handleBusinessFieldChange<K extends keyof BusinessProfile>(
    key: K,
    value: BusinessProfile[K],
  ) {
    onUpdateProfile((prev) => ({ ...prev, [key]: value }));
    onUpdateQuote((prev) => {
      if (key === 'validityDays') {
        return { ...prev, validityDays: value as number };
      }
      if (key === 'currency') {
        return { ...prev, currency: value as CurrencyCode };
      }
      if (key === 'defaultNotes') {
        return prev;
      }
      return {
        ...prev,
        business: {
          ...prev.business,
          [key]: value,
        },
      };
    });
  }

  async function handleLogoUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploadingLogo(true);
    try {
      const dataUrl = await processLogoFile(file);
      handleBusinessFieldChange('logoDataUrl', dataUrl);
      onNotify('Logo saved to your business profile.', 'success');
    } catch (error) {
      onNotify(
        error instanceof Error ? error.message : 'Could not load that image.',
        'error',
      );
    } finally {
      setUploadingLogo(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  }

  function handleAddQuickService(description: string, qty: number, unitPrice: number) {
    onUpdateQuote((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        {
          id: generateId('li'),
          description,
          qty,
          unitPrice,
        },
      ],
    }));
  }

  function handleAddBlankItem() {
    onUpdateQuote((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        {
          id: generateId('li'),
          description: '',
          qty: 1,
          unitPrice: 0,
        },
      ],
    }));
  }

  function handleUpdateItem(id: string, patch: Partial<QuoteLineItem>) {
    onUpdateQuote((prev) => ({
      ...prev,
      items: prev.items.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    }));
  }

  function handleRemoveItem(id: string) {
    onUpdateQuote((prev) => ({
      ...prev,
      items: prev.items.filter((item) => item.id !== id),
    }));
  }

  function handleDiscountTypeChange(type: DiscountType) {
    onUpdateQuote((prev) => ({ ...prev, discountType: type }));
  }

  return (
    <>
      <main id="quote-builder" className="no-print mx-auto max-w-7xl px-4 py-6 pb-32 sm:px-6 lg:py-8 lg:pb-14">
        <div className="grid grid-cols-1 gap-7 lg:grid-cols-12 lg:items-start">
          {/* LEFT COLUMN: Mobile-first Builder Form */}
          <div className="space-y-5 lg:col-span-7">
            {/* Step 1: One-Tap Trade Presets */}
            <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold tracking-tight text-slate-900 sm:text-base">
                    1. Pick Your Trade Preset
                  </h2>
                  <p className="text-xs text-slate-500">
                    One tap loads realistic services &amp; pricing you can customize in seconds.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onNewQuote}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
                >
                  <FilePlus2 className="h-3.5 w-3.5" />
                  Fresh Quote
                </button>
              </div>

              <div className="mt-3.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {TRADE_LIST.map((preset) => {
                  const Icon = TRADE_ICONS[preset.id];
                  const active = quote.trade === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onSelectTrade(preset.id)}
                      className={`group flex flex-col items-start rounded-xl border p-3 text-left transition ${
                        active
                          ? 'border-slate-900 bg-slate-900 text-white shadow-xs'
                          : 'border-slate-200 bg-slate-50/70 text-slate-800 hover:border-slate-300 hover:bg-white'
                      }`}
                    >
                      <div
                        className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                          active ? 'bg-amber-400 text-slate-950' : 'bg-white text-slate-700 ring-1 ring-slate-200'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      <span className="mt-2.5 text-xs font-bold leading-snug sm:text-sm">
                        {preset.shortLabel}
                      </span>
                      <span
                        className={`mt-0.5 line-clamp-2 text-[11px] leading-tight ${
                          active ? 'text-slate-300' : 'text-slate-500'
                        }`}
                      >
                        {preset.tagline}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Step 2: Business Profile (Auto-saved in localStorage) */}
            <section className="rounded-2xl border border-slate-200 bg-white shadow-xs">
              <button
                type="button"
                onClick={() => setProfileExpanded((prev) => !prev)}
                className="flex w-full items-center justify-between gap-3 p-4 text-left sm:p-5"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-sm font-bold tracking-tight text-slate-900 sm:text-base">
                      2. Your Business Profile
                    </h2>
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                      <Check className="h-3 w-3" />
                      Auto-saved
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-slate-500">
                    {quote.business.name.trim()
                      ? `${quote.business.name}${quote.business.phone ? ` · ${quote.business.phone}` : ''}`
                      : 'Add your business name, phone, logo & brand color once — remembered automatically.'}
                  </p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700">
                  {profileExpanded ? (
                    <>
                      Hide <ChevronUp className="h-3.5 w-3.5" />
                    </>
                  ) : (
                    <>
                      Edit <ChevronDown className="h-3.5 w-3.5" />
                    </>
                  )}
                </span>
              </button>

              {profileExpanded && (
                <div className="space-y-4 border-t border-slate-100 p-4 pt-4 sm:p-5">
                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Business Name
                      </label>
                      <input
                        type="text"
                        value={quote.business.name}
                        onChange={(e) => handleBusinessFieldChange('name', e.target.value)}
                        placeholder={activePreset.sampleBusinessName}
                        className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Business Phone (for SMS approvals)
                      </label>
                      <input
                        type="tel"
                        value={quote.business.phone}
                        onChange={(e) => handleBusinessFieldChange('phone', e.target.value)}
                        placeholder="(512) 555-0199"
                        className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Business Email
                      </label>
                      <input
                        type="email"
                        value={quote.business.email}
                        onChange={(e) => handleBusinessFieldChange('email', e.target.value)}
                        placeholder="quotes@yourbusiness.com"
                        className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                      />
                    </div>
                  </div>

                  {/* Logo Upload + Brand Color + Currency / Validity */}
                  <div className="grid grid-cols-1 gap-4 pt-1 sm:grid-cols-2">
                    {/* Logo upload */}
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                        Business Logo <span className="font-normal text-slate-400">(optional)</span>
                      </label>
                      <div className="flex items-center gap-3">
                        {quote.business.logoDataUrl ? (
                          <div className="relative">
                            <img
                              src={quote.business.logoDataUrl}
                              alt="Uploaded business logo"
                              className="h-12 w-12 rounded-xl border border-slate-200 bg-white object-contain p-1"
                            />
                            <button
                              type="button"
                              onClick={() => handleBusinessFieldChange('logoDataUrl', '')}
                              className="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-slate-900 text-white hover:bg-rose-600"
                              aria-label="Remove logo"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </div>
                        ) : null}

                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/*"
                          onChange={handleLogoUpload}
                          className="hidden"
                        />
                        <button
                          type="button"
                          disabled={uploadingLogo}
                          onClick={() => fileInputRef.current?.click()}
                          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-100 disabled:opacity-60"
                        >
                          <ImagePlus className="h-4 w-4 text-slate-500" />
                          {uploadingLogo
                            ? 'Processing...'
                            : quote.business.logoDataUrl
                              ? 'Change Logo'
                              : 'Upload Logo'}
                        </button>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-400">
                        Prints crisp on PDFs; ultra-short SMS links fall back to your brand badge if
                        the image is large.
                      </p>
                    </div>

                    {/* Brand Accent Color */}
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                        Brand Accent Color
                      </label>
                      <div className="flex flex-wrap items-center gap-2">
                        {BRAND_COLOR_SWATCHES.map((swatch) => {
                          const selected =
                            quote.business.accentColor.toLowerCase() === swatch.value.toLowerCase();
                          return (
                            <button
                              key={swatch.value}
                              type="button"
                              onClick={() => handleBusinessFieldChange('accentColor', swatch.value)}
                              title={swatch.name}
                              aria-label={swatch.name}
                              className={`flex h-8 w-8 items-center justify-center rounded-full border-2 transition ${
                                selected
                                  ? 'scale-110 border-slate-900 ring-2 ring-slate-900/20'
                                  : 'border-white shadow-xs hover:scale-105'
                              }`}
                              style={{ backgroundColor: swatch.value }}
                            >
                              {selected && <Check className="h-3.5 w-3.5 text-white" />}
                            </button>
                          );
                        })}
                        <label
                          className="relative flex h-8 w-8 cursor-pointer items-center justify-center overflow-hidden rounded-full border border-slate-300 bg-white text-[10px] font-bold text-slate-600 hover:border-slate-500"
                          title="Pick custom hex color"
                        >
                          <span>+</span>
                          <input
                            type="color"
                            value={quote.business.accentColor}
                            onChange={(e) =>
                              handleBusinessFieldChange('accentColor', e.target.value)
                            }
                            className="absolute inset-0 cursor-pointer opacity-0"
                            aria-label="Custom brand color"
                          />
                        </label>
                      </div>
                    </div>

                    {/* Currency */}
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Currency
                      </label>
                      <select
                        value={quote.currency}
                        onChange={(e) =>
                          handleBusinessFieldChange('currency', e.target.value as CurrencyCode)
                        }
                        className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                      >
                        {CURRENCY_OPTIONS.map((opt) => (
                          <option key={opt.code} value={opt.code}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Quote Validity */}
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Quote Valid For
                      </label>
                      <div className="grid grid-cols-4 gap-1.5">
                        {VALIDITY_OPTIONS.map((days) => {
                          const active = quote.validityDays === days;
                          return (
                            <button
                              key={days}
                              type="button"
                              onClick={() => handleBusinessFieldChange('validityDays', days)}
                              className={`min-h-[42px] rounded-xl border text-xs font-bold transition ${
                                active
                                  ? 'border-slate-900 bg-slate-900 text-white'
                                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                              }`}
                            >
                              {days}d
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </section>

            {/* Step 3: Client Details */}
            <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-bold tracking-tight text-slate-900 sm:text-base">
                  3. Client &amp; Property Details
                </h2>
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <label className="sr-only" htmlFor="quote-number-input">
                    Quote number
                  </label>
                  <input
                    id="quote-number-input"
                    type="text"
                    value={quote.quoteNumber}
                    onChange={(e) =>
                      onUpdateQuote((prev) => ({ ...prev, quoteNumber: e.target.value }))
                    }
                    className="w-32 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-xs font-semibold text-slate-700 focus:border-slate-900 focus:bg-white focus:outline-none"
                    title="Quote Number"
                  />
                </div>
              </div>

              <div className="mt-3.5 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Client Name
                  </label>
                  <input
                    type="text"
                    value={quote.client.name}
                    onChange={(e) =>
                      onUpdateQuote((prev) => ({
                        ...prev,
                        client: { ...prev.client, name: e.target.value },
                      }))
                    }
                    placeholder={activePreset.sampleClient.name}
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Client Phone <span className="font-normal text-slate-400">(optional)</span>
                  </label>
                  <input
                    type="tel"
                    value={quote.client.phone}
                    onChange={(e) =>
                      onUpdateQuote((prev) => ({
                        ...prev,
                        client: { ...prev.client, phone: e.target.value },
                      }))
                    }
                    placeholder={activePreset.sampleClient.phone}
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Property / Service Address
                  </label>
                  <input
                    type="text"
                    value={quote.client.address}
                    onChange={(e) =>
                      onUpdateQuote((prev) => ({
                        ...prev,
                        client: { ...prev.client, address: e.target.value },
                      }))
                    }
                    placeholder={activePreset.sampleClient.address}
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Client Email <span className="font-normal text-slate-400">(optional)</span>
                  </label>
                  <input
                    type="email"
                    value={quote.client.email}
                    onChange={(e) =>
                      onUpdateQuote((prev) => ({
                        ...prev,
                        client: { ...prev.client, email: e.target.value },
                      }))
                    }
                    placeholder="client@example.com"
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Issue Date
                  </label>
                  <input
                    type="date"
                    value={quote.issueDate}
                    onChange={(e) =>
                      onUpdateQuote((prev) => ({ ...prev, issueDate: e.target.value }))
                    }
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                  />
                </div>
              </div>
            </section>

            {/* Step 4: Services & Pricing */}
            <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold tracking-tight text-slate-900 sm:text-base">
                    4. Services &amp; Pricing
                  </h2>
                  <p className="text-xs text-slate-500">
                    Tap a quick-add {activePreset.shortLabel.toLowerCase()} service or enter custom
                    line items.
                  </p>
                </div>
              </div>

              {/* 1-tap quick-add service chips */}
              <div className="mt-3 flex flex-wrap gap-1.5">
                {activePreset.services.map((svc) => (
                  <button
                    key={svc.description}
                    type="button"
                    onClick={() => handleAddQuickService(svc.description, svc.qty, svc.unitPrice)}
                    className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 transition hover:border-amber-400 hover:bg-amber-50 hover:text-slate-900 active:scale-[0.98]"
                  >
                    <Plus className="h-3.5 w-3.5 text-amber-600" />
                    <span className="max-w-[200px] truncate">{svc.description.split('(')[0].trim()}</span>
                    <span className="font-bold text-slate-900">
                      {currencySymbol}
                      {svc.unitPrice}
                    </span>
                  </button>
                ))}
              </div>

              {/* Line Items List */}
              <div className="mt-4 space-y-3">
                {quote.items.map((item, idx) => {
                  const lineTotal = calculateLineTotal(item);
                  return (
                    <div
                      key={item.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 transition focus-within:border-slate-400 focus-within:bg-white"
                    >
                      <div className="flex items-start gap-2">
                        <div className="min-w-0 flex-1">
                          <label className="sr-only" htmlFor={`desc-${item.id}`}>
                            Item {idx + 1} description
                          </label>
                          <input
                            id={`desc-${item.id}`}
                            type="text"
                            value={item.description}
                            onChange={(e) =>
                              handleUpdateItem(item.id, { description: e.target.value })
                            }
                            placeholder="Service description (e.g., Standard 3BR/2BA Clean)"
                            className="min-h-[42px] w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(item.id)}
                          className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-lg border border-transparent text-slate-400 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                          aria-label={`Remove line item ${idx + 1}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="mt-2.5 grid grid-cols-12 items-end gap-2.5">
                        <div className="col-span-4 sm:col-span-3">
                          <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                            Qty
                          </label>
                          <input
                            type="number"
                            inputMode="decimal"
                            min="0"
                            step="any"
                            value={item.qty === 0 ? '' : item.qty}
                            onChange={(e) =>
                              handleUpdateItem(item.id, {
                                qty: e.target.value === '' ? 0 : Number(e.target.value),
                              })
                            }
                            placeholder="1"
                            className="min-h-[40px] w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-semibold text-slate-900 tabular-nums focus:border-slate-900 focus:outline-none"
                          />
                        </div>

                        <div className="col-span-4 sm:col-span-5">
                          <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                            Unit Price ({currencySymbol})
                          </label>
                          <input
                            type="number"
                            inputMode="decimal"
                            min="0"
                            step="any"
                            value={item.unitPrice === 0 ? '' : item.unitPrice}
                            onChange={(e) =>
                              handleUpdateItem(item.id, {
                                unitPrice: e.target.value === '' ? 0 : Number(e.target.value),
                              })
                            }
                            placeholder="0.00"
                            className="min-h-[40px] w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-semibold text-slate-900 tabular-nums focus:border-slate-900 focus:outline-none"
                          />
                        </div>

                        <div className="col-span-4 text-right">
                          <span className="block text-[11px] font-semibold text-slate-400">
                            Line Total
                          </span>
                          <span className="mt-1 inline-block text-base font-bold text-slate-900 tabular-nums">
                            {formatCurrency(lineTotal, quote.currency)}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={handleAddBlankItem}
                className="mt-3 inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-100"
              >
                <Plus className="h-4 w-4" />
                Add Custom Line Item
              </button>

              {/* Discount & Tax Controls */}
              <div className="mt-5 grid grid-cols-1 gap-3.5 border-t border-slate-100 pt-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Discount <span className="font-normal text-slate-400">(optional)</span>
                  </label>
                  <div className="flex overflow-hidden rounded-xl border border-slate-300 bg-white focus-within:border-slate-900 focus-within:ring-2 focus-within:ring-slate-900/10">
                    <input
                      type="number"
                      inputMode="decimal"
                      min="0"
                      step="any"
                      value={quote.discountValue === 0 ? '' : quote.discountValue}
                      onChange={(e) =>
                        onUpdateQuote((prev) => ({
                          ...prev,
                          discountValue: e.target.value === '' ? 0 : Number(e.target.value),
                        }))
                      }
                      placeholder="0"
                      className="min-h-[42px] min-w-0 flex-1 px-3 py-2 text-sm font-semibold text-slate-900 tabular-nums focus:outline-none"
                    />
                    <div className="flex border-l border-slate-200 bg-slate-50 p-1">
                      <button
                        type="button"
                        onClick={() => handleDiscountTypeChange('amount')}
                        className={`rounded-lg px-2.5 text-xs font-bold transition ${
                          quote.discountType === 'amount'
                            ? 'bg-slate-900 text-white'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {currencySymbol}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDiscountTypeChange('percent')}
                        className={`rounded-lg px-2.5 text-xs font-bold transition ${
                          quote.discountType === 'percent'
                            ? 'bg-slate-900 text-white'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        %
                      </button>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Sales Tax % <span className="font-normal text-slate-400">(optional)</span>
                  </label>
                  <div className="flex items-center overflow-hidden rounded-xl border border-slate-300 bg-white focus-within:border-slate-900 focus-within:ring-2 focus-within:ring-slate-900/10">
                    <input
                      type="number"
                      inputMode="decimal"
                      min="0"
                      max="100"
                      step="any"
                      value={quote.taxRate === 0 ? '' : quote.taxRate}
                      onChange={(e) =>
                        onUpdateQuote((prev) => ({
                          ...prev,
                          taxRate: e.target.value === '' ? 0 : Number(e.target.value),
                        }))
                      }
                      placeholder="0"
                      className="min-h-[42px] min-w-0 flex-1 px-3 py-2 text-sm font-semibold text-slate-900 tabular-nums focus:outline-none"
                    />
                    <span className="pr-3.5 text-sm font-bold text-slate-400">%</span>
                  </div>
                </div>
              </div>

              {/* Mobile Live Totals Box */}
              <div className="mt-4 rounded-xl bg-slate-900 p-4 text-white">
                <div className="space-y-1.5 text-xs text-slate-300 sm:text-sm">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span className="font-medium tabular-nums">
                      {formatCurrency(totals.subtotal, quote.currency)}
                    </span>
                  </div>
                  {totals.discountAmount > 0 && (
                    <div className="flex justify-between text-emerald-300">
                      <span>Discount</span>
                      <span className="font-medium tabular-nums">
                        -{formatCurrency(totals.discountAmount, quote.currency)}
                      </span>
                    </div>
                  )}
                  {quote.taxRate > 0 && (
                    <div className="flex justify-between">
                      <span>Tax ({quote.taxRate}%)</span>
                      <span className="font-medium tabular-nums">
                        {formatCurrency(totals.taxAmount, quote.currency)}
                      </span>
                    </div>
                  )}
                </div>
                <div className="mt-3 flex items-baseline justify-between border-t border-slate-700 pt-3">
                  <span className="text-sm font-bold text-slate-200">Grand Total</span>
                  <span className="text-2xl font-extrabold tracking-tight text-amber-400 tabular-nums">
                    {formatCurrency(totals.total, quote.currency)}
                  </span>
                </div>
              </div>
            </section>

            {/* Step 5: Notes & Terms */}
            <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold tracking-tight text-slate-900 sm:text-base">
                  5. Notes &amp; Payment Terms
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    onUpdateProfile((prev) => ({ ...prev, defaultNotes: quote.notes }));
                    onNotify('Saved as your default quote terms.', 'success');
                  }}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-900"
                >
                  Save as default
                </button>
              </div>
              <textarea
                rows={3}
                value={quote.notes}
                onChange={(e) => onUpdateQuote((prev) => ({ ...prev, notes: e.target.value }))}
                placeholder="Payment terms, warranty, scheduling details..."
                className="mt-2.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
              />

              {/* Mobile Action Buttons Grid */}
              <div className="mt-4 grid grid-cols-2 gap-2.5 lg:hidden">
                <button
                  type="button"
                  onClick={onTextQuote}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50"
                >
                  <MessageSquare className="h-4 w-4 text-emerald-600" />
                  Text via SMS
                </button>
                <button
                  type="button"
                  onClick={onSaveQuote}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50"
                >
                  <Save className="h-4 w-4 text-slate-600" />
                  Save to History
                </button>
              </div>
            </section>
          </div>

          {/* RIGHT COLUMN: Sticky Live Invoice Preview & Share Actions */}
          <aside className="lg:sticky lg:top-20 lg:col-span-5">
            <div className="mb-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold tracking-wider text-slate-500 uppercase">
                  Ready to Send
                </span>
                {!isPro && (
                  <button
                    type="button"
                    onClick={onOpenUpgrade}
                    className="text-xs font-semibold text-amber-700 hover:text-amber-800"
                  >
                    {remainingFree} of {quotaLimit} free quotes left this month
                  </button>
                )}
              </div>

              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={onCopyClientLink}
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-emerald-500 active:scale-[0.99] sm:col-span-2"
                >
                  <Copy className="h-4 w-4" />
                  Copy Client Approval Link
                </button>

                <button
                  type="button"
                  onClick={onDownloadPdf}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-slate-800"
                >
                  <Printer className="h-4 w-4" />
                  Download / Print PDF
                </button>

                <button
                  type="button"
                  onClick={onTextQuote}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 transition hover:bg-slate-50"
                >
                  <MessageSquare className="h-4 w-4 text-emerald-600" />
                  Text Quote (SMS)
                </button>

                <button
                  type="button"
                  onClick={onPreviewClient}
                  className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
                >
                  <Eye className="h-4 w-4 text-slate-500" />
                  Client View
                </button>

                <button
                  type="button"
                  onClick={onSaveQuote}
                  className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
                >
                  <Save className="h-4 w-4 text-slate-500" />
                  Save Quote
                </button>
              </div>
            </div>

            <QuoteDocument
              quote={quote}
              compact
              onRemoveWatermarkClick={!isPro ? onOpenUpgrade : undefined}
            />
          </aside>
        </div>
      </main>

      {/* Mobile Sticky Bottom Action Bar */}
      <div className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 px-3 py-2.5 shadow-[0_-4px_20px_rgba(15,23,42,0.08)] backdrop-blur-md lg:hidden">
        <div className="mx-auto flex max-w-xl items-center gap-2">
          <div className="min-w-0 pr-1">
            <p className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
              Total
            </p>
            <p className="truncate text-base font-extrabold text-slate-900 tabular-nums">
              {formatCurrency(totals.total, quote.currency)}
            </p>
          </div>
          <button
            type="button"
            onClick={onCopyClientLink}
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs active:scale-[0.98]"
          >
            <Copy className="h-4 w-4" />
            Copy Link
          </button>
          <button
            type="button"
            onClick={onDownloadPdf}
            className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white active:scale-[0.98]"
            aria-label="Download or print PDF"
          >
            <Printer className="h-4 w-4" />
            PDF
          </button>
          <button
            type="button"
            onClick={onPreviewClient}
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700"
            aria-label="Preview client view"
          >
            <Eye className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Dedicated Clean Print Layout for PDF Export */}
      <div className="print-only">
        <QuoteDocument quote={quote} />
      </div>
    </>
  );
}
