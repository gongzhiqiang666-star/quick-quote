import { CheckCircle2, Mail, MapPin, Phone, Sparkles } from 'lucide-react';
import {
  calculateLineTotal,
  calculateQuoteTotals,
  computeValidUntilDate,
  formatCurrency,
  formatDisplayDate,
  getBusinessInitials,
  isQuoteExpired,
  sanitizeHexColor,
  sanitizePhoneForHref,
} from '../lib/quote';
import type { ClientApprovalRecord, Quote } from '../types/quote';

interface QuoteDocumentProps {
  quote: Quote;
  approval?: ClientApprovalRecord | null;
  compact?: boolean;
  onRemoveWatermarkClick?: () => void;
  onCreateOwnClick?: () => void;
}

export function QuoteDocument({
  quote,
  approval = null,
  compact = false,
  onRemoveWatermarkClick,
  onCreateOwnClick,
}: QuoteDocumentProps) {
  const accent = sanitizeHexColor(quote.business.accentColor, '#0f172a');
  const totals = calculateQuoteTotals(quote);
  const validUntil = computeValidUntilDate(quote.issueDate, quote.validityDays);
  const expired = isQuoteExpired(quote.issueDate, quote.validityDays);
  const bizName = quote.business.name.trim() || 'Your Business Name';
  const initials = getBusinessInitials(bizName);

  const visibleItems = quote.items.filter(
    (item) => item.description.trim().length > 0 || item.unitPrice > 0,
  );

  return (
    <article className="print-quote-sheet overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      {/* Brand Accent Top Strip */}
      <div className="h-2 w-full" style={{ backgroundColor: accent }} />

      <div className={compact ? 'p-5 sm:p-6' : 'p-6 sm:p-8'}>
        {/* Header: Business Info + Quote Metadata */}
        <div className="flex flex-col gap-5 border-b border-slate-200 pb-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3.5">
            {quote.business.logoDataUrl ? (
              <img
                src={quote.business.logoDataUrl}
                alt={`${bizName} logo`}
                className="h-14 w-14 shrink-0 rounded-xl border border-slate-200 bg-white object-contain p-1"
              />
            ) : (
              <div
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-base font-bold tracking-tight text-white shadow-xs"
                style={{ backgroundColor: accent }}
                aria-hidden="true"
              >
                {initials}
              </div>
            )}

            <div className="min-w-0">
              <h2 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
                {bizName}
              </h2>
              <div className="mt-1 flex flex-col gap-1 text-xs text-slate-600 sm:text-sm">
                {quote.business.phone.trim() && (
                  <a
                    href={`tel:${sanitizePhoneForHref(quote.business.phone)}`}
                    className="inline-flex items-center gap-1.5 hover:text-slate-900"
                  >
                    <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span>{quote.business.phone.trim()}</span>
                  </a>
                )}
                {quote.business.email.trim() && (
                  <a
                    href={`mailto:${quote.business.email.trim()}`}
                    className="inline-flex items-center gap-1.5 break-all hover:text-slate-900"
                  >
                    <Mail className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span>{quote.business.email.trim()}</span>
                  </a>
                )}
                {!quote.business.phone.trim() && !quote.business.email.trim() && (
                  <span className="text-slate-400">Add your phone & email in Business Profile</span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-col items-start sm:items-end">
            <span
              className="inline-flex items-center rounded-md px-2.5 py-0.5 text-xs font-bold tracking-wider uppercase text-white"
              style={{ backgroundColor: accent }}
            >
              Service Quote
            </span>
            <p className="mt-2 font-mono text-sm font-semibold text-slate-900">
              #{quote.quoteNumber}
            </p>
            <dl className="mt-1 space-y-0.5 text-xs text-slate-500 sm:text-right">
              <div>
                <dt className="inline">Issued: </dt>
                <dd className="inline font-medium text-slate-700">
                  {formatDisplayDate(quote.issueDate)}
                </dd>
              </div>
              <div>
                <dt className="inline">Valid until: </dt>
                <dd
                  className={`inline font-semibold ${
                    expired ? 'text-rose-600' : 'text-slate-700'
                  }`}
                >
                  {formatDisplayDate(validUntil)}
                  {expired ? ' (Expired)' : ''}
                </dd>
              </div>
            </dl>
          </div>
        </div>

        {/* Client Block */}
        <div className="mt-5 flex flex-col gap-4 rounded-xl bg-slate-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
              Prepared For
            </p>
            <p className="mt-0.5 text-base font-semibold text-slate-900">
              {quote.client.name.trim() || 'Valued Client'}
            </p>
            {quote.client.address.trim() && (
              <p className="mt-1 flex items-start gap-1.5 text-xs text-slate-600 sm:text-sm">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                <span>{quote.client.address.trim()}</span>
              </p>
            )}
            {(quote.client.phone.trim() || quote.client.email.trim()) && (
              <p className="mt-1 text-xs text-slate-500">
                {[quote.client.phone.trim(), quote.client.email.trim()].filter(Boolean).join(' · ')}
              </p>
            )}
          </div>

          <div className="shrink-0 sm:text-right">
            <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
              Estimated Total
            </p>
            <p
              className="mt-0.5 text-2xl font-extrabold tracking-tight tabular-nums sm:text-3xl"
              style={{ color: accent }}
            >
              {formatCurrency(totals.total, quote.currency)}
            </p>
          </div>
        </div>

        {/* Line Items Table */}
        <div className="mt-6">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                <th className="py-2.5 pr-3">Service / Description</th>
                <th className="w-14 py-2.5 px-2 text-right">Qty</th>
                <th className="hidden w-24 py-2.5 px-2 text-right sm:table-cell">Rate</th>
                <th className="w-24 py-2.5 pl-2 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {visibleItems.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-6 text-center text-sm text-slate-400">
                    Add at least one service line item to build your quote.
                  </td>
                </tr>
              ) : (
                visibleItems.map((item) => {
                  const lineTotal = calculateLineTotal(item);
                  return (
                    <tr key={item.id} className="align-top">
                      <td className="py-3 pr-3">
                        <p className="font-medium text-slate-900">
                          {item.description.trim() || 'Service Item'}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-400 sm:hidden">
                          {item.qty} × {formatCurrency(item.unitPrice, quote.currency)}
                        </p>
                      </td>
                      <td className="py-3 px-2 text-right font-medium text-slate-600 tabular-nums">
                        {item.qty}
                      </td>
                      <td className="hidden py-3 px-2 text-right text-slate-600 tabular-nums sm:table-cell">
                        {formatCurrency(item.unitPrice, quote.currency)}
                      </td>
                      <td className="py-3 pl-2 text-right font-semibold text-slate-900 tabular-nums">
                        {formatCurrency(lineTotal, quote.currency)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Totals Summary */}
        <div className="avoid-break mt-6 flex justify-end border-t border-slate-200 pt-5">
          <div className="w-full max-w-xs space-y-2 text-sm">
            <div className="flex items-center justify-between text-slate-600">
              <span>Subtotal</span>
              <span className="font-medium text-slate-900 tabular-nums">
                {formatCurrency(totals.subtotal, quote.currency)}
              </span>
            </div>

            {totals.discountAmount > 0 && (
              <div className="flex items-center justify-between text-emerald-700">
                <span>
                  Discount
                  {quote.discountType === 'percent' ? ` (${quote.discountValue}%)` : ''}
                </span>
                <span className="font-medium tabular-nums">
                  -{formatCurrency(totals.discountAmount, quote.currency)}
                </span>
              </div>
            )}

            {quote.taxRate > 0 && (
              <div className="flex items-center justify-between text-slate-600">
                <span>Tax ({quote.taxRate}%)</span>
                <span className="font-medium text-slate-900 tabular-nums">
                  {formatCurrency(totals.taxAmount, quote.currency)}
                </span>
              </div>
            )}

            <div
              className="mt-3 flex items-center justify-between rounded-xl px-4 py-3 text-base font-bold text-white"
              style={{ backgroundColor: accent }}
            >
              <span>Total</span>
              <span className="text-lg tabular-nums">
                {formatCurrency(totals.total, quote.currency)}
              </span>
            </div>
          </div>
        </div>

        {/* Notes & Terms */}
        {quote.notes.trim() && (
          <div className="avoid-break mt-6 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <p className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
              Notes &amp; Terms
            </p>
            <p className="mt-1.5 whitespace-pre-line text-xs leading-relaxed text-slate-700 sm:text-sm">
              {quote.notes.trim()}
            </p>
          </div>
        )}

        {/* Approved Stamp (Shown & Printed once client approves) */}
        {approval && (
          <div className="avoid-break mt-6 rounded-xl border-2 border-emerald-500/40 bg-emerald-50 p-4">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
              <div className="min-w-0 flex-1 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-bold text-emerald-900">Quote Approved by Client</p>
                  <span className="rounded-md bg-emerald-100 px-2 py-0.5 font-mono text-xs font-semibold text-emerald-800">
                    {approval.confirmationCode}
                  </span>
                </div>
                <p className="mt-1 text-emerald-800">
                  Signed by <span className="font-semibold">{approval.clientName}</span> on{' '}
                  {new Date(approval.approvedAt).toLocaleString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                    hour: 'numeric',
                    minute: '2-digit',
                  })}
                </p>
                {approval.preferredDate.trim() && (
                  <p className="mt-1 text-xs text-emerald-800">
                    <span className="font-semibold">Preferred Date/Time:</span>{' '}
                    {approval.preferredDate.trim()}
                  </p>
                )}
                {approval.note.trim() && (
                  <p className="mt-1 text-xs text-emerald-800">
                    <span className="font-semibold">Client Note:</span> {approval.note.trim()}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Footer Watermark (Free Tier) */}
        {quote.showWatermark && (
          <div className="avoid-break mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4 text-xs text-slate-400">
            <span className="inline-flex items-start gap-2">
              <span className="mt-1 inline-block h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
              <span>
                Powered by <strong className="font-semibold text-slate-600">QuickBid</strong> —
                30-second quotes for local pros
              </span>
            </span>
            {onRemoveWatermarkClick && (
              <button
                type="button"
                onClick={onRemoveWatermarkClick}
                className="no-print inline-flex items-center gap-1 font-medium text-amber-700 hover:text-amber-800"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Remove watermark (Pro)
              </button>
            )}
            {onCreateOwnClick && !onRemoveWatermarkClick && (
              <button
                type="button"
                onClick={onCreateOwnClick}
                className="no-print font-medium text-slate-500 underline decoration-slate-300 underline-offset-2 hover:text-slate-800"
              >
                Send quotes like this free →
              </button>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
