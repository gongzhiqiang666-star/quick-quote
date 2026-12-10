import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Copy,
  Mail,
  MessageSquare,
  Phone,
  Printer,
  ShieldCheck,
} from 'lucide-react';
import { copyTextToClipboard } from '../lib/clipboard';
import {
  buildClientApprovalMailtoHref,
  buildClientApprovalSmsHref,
  buildClientApprovalSummaryText,
  calculateQuoteTotals,
  formatCurrency,
  generateConfirmationCode,
  sanitizePhoneForHref,
} from '../lib/quote';
import { loadClientApproval, saveClientApproval } from '../lib/storage';
import type { ClientApprovalRecord, Quote } from '../types/quote';
import { QuoteDocument } from './QuoteDocument';

interface ClientQuoteViewProps {
  quote: Quote | null;
  encodedToken: string;
  isPreviewMode: boolean;
  onBackToBuilder: () => void;
  onCopyShareLink?: () => void;
  onNotify: (message: string, tone?: 'success' | 'info' | 'error') => void;
}

export function ClientQuoteView({
  quote,
  encodedToken,
  isPreviewMode,
  onBackToBuilder,
  onCopyShareLink,
  onNotify,
}: ClientQuoteViewProps) {
  const approvalStorageKey = quote ? `${quote.id}:${quote.quoteNumber}` : encodedToken;
  const [approval, setApproval] = useState<ClientApprovalRecord | null>(() =>
    quote ? loadClientApproval(approvalStorageKey) : null,
  );
  const [showApprovalForm, setShowApprovalForm] = useState(false);
  const [clientName, setClientName] = useState(quote?.client.name ?? '');
  const [preferredDate, setPreferredDate] = useState('');
  const [note, setNote] = useState('');
  const [nameError, setNameError] = useState('');

  useEffect(() => {
    if (!quote) return;
    setApproval(loadClientApproval(approvalStorageKey));
    setClientName(quote.client.name || '');
    setShowApprovalForm(false);
    setPreferredDate('');
    setNote('');
    setNameError('');
  }, [approvalStorageKey, quote]);

  if (!quote) {
    return (
      <div className="mx-auto flex min-h-screen max-w-lg flex-col items-center justify-center px-4 py-12 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
          <AlertTriangle className="h-7 w-7" />
        </div>
        <h1 className="mt-4 text-xl font-extrabold text-slate-900">
          This quote link looks incomplete
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          The link may have been cut off when copied or texted. Ask your service pro to resend the
          full QuickBid link.
        </p>
        <button
          type="button"
          onClick={onBackToBuilder}
          className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-slate-800"
        >
          Open QuickBid Builder
        </button>
      </div>
    );
  }

  const totals = calculateQuoteTotals(quote);
  const formattedTotal = formatCurrency(totals.total, quote.currency);
  const bizName = quote.business.name.trim() || 'your service pro';

  function handleConfirmApproval(event: React.FormEvent) {
    event.preventDefault();
    const trimmedName = clientName.trim();
    if (!trimmedName) {
      setNameError('Please type your full name to approve this quote.');
      return;
    }

    const record: ClientApprovalRecord = {
      clientName: trimmedName,
      preferredDate: preferredDate.trim(),
      note: note.trim(),
      approvedAt: new Date().toISOString(),
      confirmationCode: generateConfirmationCode(),
    };

    saveClientApproval(approvalStorageKey, record);
    setApproval(record);
    setShowApprovalForm(false);
    setNameError('');
    onNotify('Quote approved! Tap below to notify your service pro.', 'success');
  }

  async function handleCopyApprovalMessage() {
    if (!quote || !approval) return;
    const text = buildClientApprovalSummaryText(quote, approval);
    const ok = await copyTextToClipboard(text);
    onNotify(
      ok ? 'Approval message copied — paste into SMS or WhatsApp!' : 'Could not copy message.',
      ok ? 'success' : 'error',
    );
  }

  function handlePrint() {
    window.print();
  }

  return (
    <div className="min-h-screen bg-slate-100 pb-16">
      {/* Preview Mode Return Bar (never shown to real clients opening a clean link) */}
      {isPreviewMode && (
        <div className="no-print sticky top-0 z-30 border-b border-amber-300 bg-amber-50/95 backdrop-blur-md">
          <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-2 px-4 py-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-950">
              <button
                type="button"
                onClick={onBackToBuilder}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-800"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Builder
              </button>
              <span className="hidden sm:inline">
                Client Preview — this is exactly what your customer sees.
              </span>
            </div>
            {onCopyShareLink && (
              <button
                type="button"
                onClick={onCopyShareLink}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500"
              >
                <Copy className="h-3.5 w-3.5" />
                Copy Client Link
              </button>
            )}
          </div>
        </div>
      )}

      <div className="mx-auto max-w-3xl px-3.5 pt-5 sm:px-6 sm:pt-8">
        {/* Top Utility Strip (Print / Contact Pro) */}
        <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            <span>Secure quote from {bizName}</span>
          </div>
          <div className="flex items-center gap-2">
            {quote.business.phone.trim() && (
              <a
                href={`tel:${sanitizePhoneForHref(quote.business.phone)}`}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50"
              >
                <Phone className="h-3.5 w-3.5 text-slate-500" />
                Call Pro
              </a>
            )}
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50"
            >
              <Printer className="h-3.5 w-3.5 text-slate-500" />
              Print / Save PDF
            </button>
          </div>
        </div>

        {/* Main Branded Quote Document (Also serves as Print / PDF target) */}
        <QuoteDocument
          quote={quote}
          approval={approval}
          onCreateOwnClick={onBackToBuilder}
        />

        {/* Client Approval Card */}
        <section className="no-print mt-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          {approval ? (
            <div>
              <div className="flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900">
                    Quote Approved — You&apos;re All Set!
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">
                    Send your quick confirmation reply to <strong>{bizName}</strong> so they can
                    lock in your spot on the schedule.
                  </p>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <a
                  href={buildClientApprovalSmsHref(quote, approval)}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-xs transition hover:bg-emerald-500"
                >
                  <MessageSquare className="h-4 w-4" />
                  Text &ldquo;I Approved Your Quote&rdquo;
                </a>

                <a
                  href={buildClientApprovalMailtoHref(quote, approval)}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-bold text-white shadow-xs transition hover:bg-slate-800"
                >
                  <Mail className="h-4 w-4" />
                  Email Confirmation Reply
                </a>

                <button
                  type="button"
                  onClick={handleCopyApprovalMessage}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-50"
                >
                  <Copy className="h-4 w-4 text-slate-500" />
                  Copy Reply Message (WhatsApp / Text)
                </button>

                <button
                  type="button"
                  onClick={handlePrint}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-50"
                >
                  <Printer className="h-4 w-4 text-slate-500" />
                  Print / Save Approved PDF
                </button>
              </div>
            </div>
          ) : !showApprovalForm ? (
            <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-base font-extrabold text-slate-900 sm:text-lg">
                  Ready to move forward?
                </h2>
                <p className="mt-0.5 text-sm text-slate-600">
                  Approve this <strong>{formattedTotal}</strong> quote in seconds — no account
                  needed.
                </p>
              </div>
              <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
                <button
                  type="button"
                  onClick={() => setShowApprovalForm(true)}
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-emerald-500 active:scale-[0.99] sm:w-auto"
                >
                  <CheckCircle2 className="h-5 w-5" />
                  Approve Quote
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleConfirmApproval} className="space-y-4">
              <div>
                <h2 className="text-base font-extrabold text-slate-900 sm:text-lg">
                  Confirm Quote Approval ({formattedTotal})
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Type your name to approve Quote #{quote.quoteNumber}. You&apos;ll get an instant
                  confirmation message to text or email back to {bizName}.
                </p>
              </div>

              <div>
                <label
                  htmlFor="client-approval-name"
                  className="mb-1 block text-xs font-semibold text-slate-700"
                >
                  Your Full Name <span className="text-rose-600">*</span>
                </label>
                <input
                  id="client-approval-name"
                  type="text"
                  value={clientName}
                  onChange={(e) => {
                    setClientName(e.target.value);
                    if (nameError) setNameError('');
                  }}
                  placeholder="e.g., Sarah Jenkins"
                  autoFocus
                  className="min-h-[46px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                />
                {nameError && <p className="mt-1 text-xs font-medium text-rose-600">{nameError}</p>}
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="client-approval-date"
                    className="mb-1 flex items-center gap-1 text-xs font-semibold text-slate-700"
                  >
                    <Calendar className="h-3.5 w-3.5 text-slate-400" />
                    Preferred Date / Time <span className="font-normal text-slate-400">(optional)</span>
                  </label>
                  <input
                    id="client-approval-date"
                    type="text"
                    value={preferredDate}
                    onChange={(e) => setPreferredDate(e.target.value)}
                    placeholder="e.g., This Thursday morning"
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                  />
                </div>

                <div>
                  <label
                    htmlFor="client-approval-note"
                    className="mb-1 block text-xs font-semibold text-slate-700"
                  >
                    Note for {bizName}{' '}
                    <span className="font-normal text-slate-400">(optional)</span>
                  </label>
                  <input
                    id="client-approval-note"
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Gate code, pets, parking info..."
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                  />
                </div>
              </div>

              <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setShowApprovalForm(false)}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-extrabold text-white shadow-xs transition hover:bg-emerald-500"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Confirm Approval
                </button>
              </div>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}
