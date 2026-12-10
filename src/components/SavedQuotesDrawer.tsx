import { Copy, CopyPlus, FileEdit, FolderClock, Trash2, X } from 'lucide-react';
import { TRADE_PRESETS } from '../data/presets';
import { calculateQuoteTotals, formatCurrency, formatDisplayDate } from '../lib/quote';
import type { Quote } from '../types/quote';

interface SavedQuotesDrawerProps {
  open: boolean;
  quotes: Quote[];
  currentQuoteId: string;
  onClose: () => void;
  onLoadQuote: (quote: Quote) => void;
  onDuplicateQuote: (quote: Quote) => void;
  onCopyQuoteLink: (quote: Quote) => void;
  onDeleteQuote: (quoteId: string) => void;
}

export function SavedQuotesDrawer({
  open,
  quotes,
  currentQuoteId,
  onClose,
  onLoadQuote,
  onDuplicateQuote,
  onCopyQuoteLink,
  onDeleteQuote,
}: SavedQuotesDrawerProps) {
  if (!open) return null;

  return (
    <div className="no-print fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-xs">
      <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <FolderClock className="h-5 w-5 text-slate-700" />
            <h2 className="text-base font-extrabold text-slate-900">
              Saved Quotes ({quotes.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            aria-label="Close saved quotes"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {quotes.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-6 py-12 text-center">
              <FolderClock className="h-9 w-9 text-slate-300" />
              <p className="mt-3 text-sm font-bold text-slate-800">No saved quotes yet</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">
                Quotes are automatically saved here whenever you copy a client link, download a PDF,
                or tap Save Quote — making repeat jobs 1 tap away.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {quotes.map((saved) => {
                const totals = calculateQuoteTotals(saved);
                const isCurrent = saved.id === currentQuoteId;
                const tradeLabel = TRADE_PRESETS[saved.trade]?.shortLabel ?? 'Custom';
                return (
                  <div
                    key={saved.id}
                    className={`rounded-xl border p-3.5 transition ${
                      isCurrent
                        ? 'border-slate-900 bg-slate-50'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono text-xs font-bold text-slate-900">
                            #{saved.quoteNumber}
                          </span>
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                            {tradeLabel}
                          </span>
                          {isCurrent && (
                            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                              Open
                            </span>
                          )}
                        </div>
                        <p className="mt-1 truncate text-sm font-bold text-slate-900">
                          {saved.client.name.trim() || 'Unnamed Client'}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {formatDisplayDate(saved.issueDate)} · {saved.items.length}{' '}
                          {saved.items.length === 1 ? 'item' : 'items'}
                        </p>
                      </div>

                      <div className="text-right">
                        <p className="text-base font-extrabold text-slate-900 tabular-nums">
                          {formatCurrency(totals.total, saved.currency)}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          onLoadQuote(saved);
                          onClose();
                        }}
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-semibold text-white hover:bg-slate-800"
                      >
                        <FileEdit className="h-3.5 w-3.5" />
                        Open
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          onDuplicateQuote(saved);
                          onClose();
                        }}
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <CopyPlus className="h-3.5 w-3.5" />
                        Duplicate
                      </button>

                      <button
                        type="button"
                        onClick={() => onCopyQuoteLink(saved)}
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        Link
                      </button>

                      <button
                        type="button"
                        onClick={() => onDeleteQuote(saved.id)}
                        className="ml-auto inline-flex min-h-[34px] items-center justify-center rounded-lg px-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        aria-label={`Delete quote ${saved.quoteNumber}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
