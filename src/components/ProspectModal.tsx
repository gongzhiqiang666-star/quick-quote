import { useMemo, useState } from 'react';
import { Copy, ExternalLink, MessageSquare, Send, Sparkles, X } from 'lucide-react';
import { TRADE_LIST, TRADE_PRESETS } from '../data/presets';
import { copyTextToClipboard } from '../lib/clipboard';
import {
  buildProspectBuilderUrl,
  buildShareUrl,
  createQuoteFromPreset,
} from '../lib/quote';
import { DEFAULT_BUSINESS_PROFILE } from '../lib/storage';
import type { Quote, TradeId } from '../types/quote';

interface ProspectModalProps {
  open: boolean;
  onClose: () => void;
  onLoadSampleInBuilder: (sampleQuote: Quote) => void;
  onNotify: (message: string, tone?: 'success' | 'info' | 'error') => void;
}

export function ProspectModal({
  open,
  onClose,
  onLoadSampleInBuilder,
  onNotify,
}: ProspectModalProps) {
  const [bizName, setBizName] = useState("Joe's Lawn Care");
  const [trade, setTrade] = useState<TradeId>('lawn');
  const [phone, setPhone] = useState('');

  const baseUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`
      : 'https://quickbid.app/';

  const sampleQuote = useMemo(() => {
    const preset = TRADE_PRESETS[trade];
    return createQuoteFromPreset(trade, DEFAULT_BUSINESS_PROFILE, {
      overrideBizName: bizName.trim() || preset.sampleBusinessName,
      overridePhone: phone.trim() || '(512) 555-0199',
      overrideAccentColor: preset.defaultAccentColor,
      includeSampleClient: true,
      showWatermark: true,
    });
  }, [bizName, phone, trade]);

  const builderUrl = useMemo(
    () =>
      buildProspectBuilderUrl(baseUrl, {
        biz: bizName.trim() || TRADE_PRESETS[trade].sampleBusinessName,
        trade,
        phone: phone.trim() || undefined,
      }),
    [baseUrl, bizName, phone, trade],
  );

  const clientPreviewUrl = useMemo(
    () => buildShareUrl(sampleQuote, baseUrl).url,
    [sampleQuote, baseUrl],
  );

  const coldPitchText = useMemo(() => {
    const name = bizName.trim() || TRADE_PRESETS[trade].sampleBusinessName;
    return `Hey! Saw ${name} locally — built a free 30-second mobile quote tool so you don't have to pay $99/mo for Jobber or text rough estimates. I mocked up a sample quote with your business name already inside:\n\nTry editing yours here: ${builderUrl}\nOr see what your customer sees: ${clientPreviewUrl}\n\nNo login needed, 3 free quotes/mo. Let me know what you think!`;
  }, [bizName, builderUrl, clientPreviewUrl, trade]);

  if (!open) return null;

  async function handleCopy(value: string, label: string) {
    const ok = await copyTextToClipboard(value);
    onNotify(ok ? `${label} copied to clipboard!` : `Could not copy ${label}.`, ok ? 'success' : 'error');
  }

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
      <div className="relative max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 bg-slate-900 px-6 py-4 text-white">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wide text-amber-400 uppercase">
              <Send className="h-3.5 w-3.5" />
              Cold-Outreach Generator
            </span>
            <h2 className="mt-1 text-lg font-extrabold tracking-tight">
              Create a Sample Quote for a Prospect
            </h2>
            <p className="mt-0.5 text-xs text-slate-300">
              Generate personalized <code className="text-amber-300">?biz=...&amp;trade=...</code>{' '}
              links &amp; customer previews in seconds.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="Close outreach helper"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-6">
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Prospect Business Name
              </label>
              <input
                type="text"
                value={bizName}
                onChange={(e) => setBizName(e.target.value)}
                placeholder="e.g., Joe's Lawn Care"
                className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Trade Preset</label>
              <select
                value={trade}
                onChange={(e) => setTrade(e.target.value as TradeId)}
                className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
              >
                {TRADE_LIST.map((preset) => (
                  <option key={preset.id} value={preset.id}>
                    {preset.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Prospect Phone <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="(512) 555-0199"
                className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
              />
            </div>
          </div>

          {/* Link 1: Personalized Prefilled Builder URL */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold text-slate-800">
                1. Personalized Builder Link (URL Prefill)
              </p>
              <a
                href={builderUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 hover:text-slate-900"
              >
                Open <ExternalLink className="h-3 w-3" />
              </a>
            </div>
            <p className="mt-1 break-all rounded-lg bg-white px-2.5 py-2 font-mono text-[11px] text-slate-600 ring-1 ring-slate-200">
              {builderUrl}
            </p>
            <button
              type="button"
              onClick={() => handleCopy(builderUrl, 'Personalized builder link')}
              className="mt-2 inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-800"
            >
              <Copy className="h-3.5 w-3.5" />
              Copy Builder Link
            </button>
          </div>

          {/* Link 2: Ready-to-view Sample Customer Quote */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold text-slate-800">
                2. Ready-Made Sample Customer Quote Link
              </p>
              <a
                href={clientPreviewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 hover:text-slate-900"
              >
                Preview <ExternalLink className="h-3 w-3" />
              </a>
            </div>
            <p className="mt-1 line-clamp-2 break-all rounded-lg bg-white px-2.5 py-2 font-mono text-[11px] text-slate-600 ring-1 ring-slate-200">
              {clientPreviewUrl}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleCopy(clientPreviewUrl, 'Sample client link')}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500"
              >
                <Copy className="h-3.5 w-3.5" />
                Copy Sample Client Link
              </button>
              <button
                type="button"
                onClick={() => {
                  onLoadSampleInBuilder(sampleQuote);
                  onClose();
                }}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                <Sparkles className="h-3.5 w-3.5 text-amber-600" />
                Load Sample in Builder
              </button>
            </div>
          </div>

          {/* Link 3: Cold Outreach Pitch */}
          <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-amber-950">
              <MessageSquare className="h-3.5 w-3.5 text-amber-700" />
              3. Copy-Paste Cold SMS / Facebook DM Pitch
            </div>
            <pre className="mt-2 whitespace-pre-wrap break-words [overflow-wrap:anywhere] rounded-lg bg-white p-2.5 font-sans text-xs leading-relaxed text-slate-700 ring-1 ring-amber-200">
              {coldPitchText}
            </pre>
            <button
              type="button"
              onClick={() => handleCopy(coldPitchText, 'Cold outreach pitch')}
              className="mt-2 inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-1.5 text-xs font-extrabold text-slate-950 hover:bg-amber-400"
            >
              <Copy className="h-3.5 w-3.5" />
              Copy Outreach Pitch
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
