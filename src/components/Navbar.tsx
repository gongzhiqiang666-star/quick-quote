import { Crown, FileCheck2, FolderClock, Send, Sparkles } from 'lucide-react';

interface NavbarProps {
  isPro: boolean;
  quotaUsed: number;
  quotaLimit: number;
  savedCount: number;
  onOpenSaved: () => void;
  onOpenUpgrade: () => void;
  onOpenProspect: () => void;
  onJumpToBuilder: () => void;
}

export function Navbar({
  isPro,
  quotaUsed,
  quotaLimit,
  savedCount,
  onOpenSaved,
  onOpenUpgrade,
  onOpenProspect,
  onJumpToBuilder,
}: NavbarProps) {
  const remaining = Math.max(0, quotaLimit - quotaUsed);

  return (
    <header className="no-print sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-3 sm:px-6">
        {/* Brand */}
        <button
          type="button"
          onClick={onJumpToBuilder}
          className="flex items-center gap-2.5 text-left focus:outline-none"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white shadow-xs">
            <FileCheck2 className="h-5 w-5 text-emerald-400" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-base font-extrabold tracking-tight text-slate-900 sm:text-lg">
                QuickBid
              </span>
              {isPro ? (
                <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold tracking-wide text-emerald-800 uppercase">
                  <Crown className="h-2.5 w-2.5" />
                  Pro
                </span>
              ) : (
                <span className="hidden rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600 sm:inline-block">
                  {remaining}/{quotaLimit} free left
                </span>
              )}
            </div>
            <p className="hidden text-[11px] text-slate-500 sm:block">
              30-second mobile quotes for local pros
            </p>
          </div>
        </button>

        {/* Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onOpenProspect}
            className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 sm:px-3"
            title="Create a personalized sample quote link for cold outreach"
          >
            <Send className="h-3.5 w-3.5 text-amber-600" />
            <span className="hidden md:inline">Outreach Helper</span>
            <span className="md:hidden">Prospect</span>
          </button>

          <button
            type="button"
            onClick={onOpenSaved}
            className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 sm:px-3"
          >
            <FolderClock className="h-3.5 w-3.5 text-slate-500" />
            <span className="hidden sm:inline">Saved</span>
            <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[11px] font-bold text-slate-700">
              {savedCount}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenUpgrade}
            className={`inline-flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-bold transition shadow-xs sm:px-3 ${
              isPro
                ? 'border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                : 'bg-amber-500 text-slate-950 hover:bg-amber-400'
            }`}
          >
            {isPro ? (
              <>
                <Crown className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Pro Active</span>
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5" />
                <span>Go Pro</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
