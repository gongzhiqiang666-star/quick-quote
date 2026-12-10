import { ArrowDown, Check, Eye, ShieldCheck, Smartphone, Zap } from 'lucide-react';
import type { PrefillParams } from '../types/quote';

interface HeroSectionProps {
  prefill: PrefillParams | null;
  onStartBuilding: () => void;
  onPreviewSampleClient: () => void;
  onDismissPrefill?: () => void;
}

export function HeroSection({
  prefill,
  onStartBuilding,
  onPreviewSampleClient,
  onDismissPrefill,
}: HeroSectionProps) {
  if (prefill?.biz) {
    return (
      <section className="no-print border-b border-emerald-200 bg-gradient-to-r from-slate-900 via-slate-900 to-emerald-950 text-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-xs font-semibold text-emerald-300 ring-1 ring-emerald-400/30">
              <Zap className="h-3.5 w-3.5" />
              Personalized Sample Workspace
            </span>
            <h1 className="mt-1.5 text-xl font-extrabold tracking-tight sm:text-2xl">
              Ready-to-send quote builder for <span className="text-amber-400">{prefill.biz}</span>
            </h1>
            <p className="mt-1 text-sm text-slate-300">
              Edit the line items below, tap <strong>Copy Client Link</strong>, or preview what your
              customer sees on their phone.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onPreviewSampleClient}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-sm font-bold text-slate-950 transition hover:bg-emerald-400"
            >
              <Eye className="h-4 w-4" />
              See Customer View
            </button>
            {onDismissPrefill && (
              <button
                type="button"
                onClick={onDismissPrefill}
                className="inline-flex min-h-[42px] items-center rounded-xl border border-slate-700 px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="no-print relative overflow-hidden border-b border-slate-200 bg-slate-950 text-white">
      {/* Subtle trade-friendly ambient glow */}
      <div
        className="pointer-events-none absolute -top-24 right-0 h-72 w-72 rounded-full bg-emerald-500/15 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-24 left-0 h-72 w-72 rounded-full bg-amber-500/15 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative mx-auto max-w-7xl px-4 py-9 sm:px-6 sm:py-12">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full bg-slate-800/90 px-3 py-1 text-xs font-semibold text-amber-300 ring-1 ring-slate-700">
            <Smartphone className="h-3.5 w-3.5" />
            Built for cleaners, lawn pros, handymen &amp; mobile detailers
          </div>

          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-[2.75rem] lg:leading-[1.12]">
            Send Professional Job Quotes from Your Phone in 30 Seconds{' '}
            <span className="text-amber-400">— No $99/mo CRM</span>
          </h1>

          <p className="mt-3.5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
            Stop losing jobs with rough text-message estimates. Pick your trade, tap your services,
            and text a clean branded link your client can approve in one tap — or download a sharp
            PDF instantly.
          </p>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={onStartBuilding}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-amber-400 px-6 py-3 text-sm font-extrabold text-slate-950 shadow-sm transition hover:bg-amber-300 active:scale-[0.99]"
            >
              Build a Free Quote Now
              <ArrowDown className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={onPreviewSampleClient}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900/80 px-5 py-3 text-sm font-semibold text-white transition hover:border-slate-500 hover:bg-slate-800"
            >
              <Eye className="h-4 w-4 text-emerald-400" />
              Preview Client Approval View
            </button>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-slate-300 sm:text-sm">
            <span className="inline-flex items-center gap-1.5">
              <Check className="h-4 w-4 text-emerald-400" />
              Zero login required
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Check className="h-4 w-4 text-emerald-400" />
              Text via SMS or WhatsApp
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Check className="h-4 w-4 text-emerald-400" />
              1-tap client approval &amp; PDF
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-amber-400" />
              3 free quotes/mo · Pro $9/mo or $29 lifetime
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
