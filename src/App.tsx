import { useCallback, useEffect, useRef, useState } from 'react';
import { BILLING_CONFIG } from './config/billing';
import { TRADE_PRESETS } from './data/presets';
import { copyTextToClipboard } from './lib/clipboard';
import {
  SHARE_HASH_PREFIX,
  buildProSendSmsHref,
  buildShareUrl,
  createQuoteFromPreset,
  decodeQuote,
  encodeQuote,
  extractEncodedQuoteFromHash,
  generateId,
  generateQuoteNumber,
  getTodayIsoDate,
  parsePrefillParams,
} from './lib/quote';
import {
  consumeQuoteQuota,
  deleteSavedQuote,
  getQuotaStatus,
  loadBusinessProfile,
  loadProStatus,
  loadSavedQuotes,
  saveBusinessProfile,
  saveProStatus,
  upsertSavedQuote,
} from './lib/storage';
import type { BusinessProfile, PrefillParams, Quote, TradeId } from './types/quote';
import { ClientQuoteView } from './components/ClientQuoteView';
import { HeroSection } from './components/HeroSection';
import { Navbar } from './components/Navbar';
import { ProspectModal } from './components/ProspectModal';
import { QuoteBuilder } from './components/QuoteBuilder';
import { SavedQuotesDrawer } from './components/SavedQuotesDrawer';
import { Toast, type ToastMessage } from './components/Toast';
import { UpgradeModal } from './components/UpgradeModal';

interface RouteState {
  mode: 'builder' | 'client';
  encodedToken: string;
  isPreviewMode: boolean;
}

function readRouteFromHash(): RouteState {
  if (typeof window === 'undefined') {
    return { mode: 'builder', encodedToken: '', isPreviewMode: false };
  }
  const hash = window.location.hash || '';
  const token = extractEncodedQuoteFromHash(hash);
  if (token) {
    const isPreviewMode = hash.includes('?preview=1');
    return { mode: 'client', encodedToken: token, isPreviewMode };
  }
  return { mode: 'builder', encodedToken: '', isPreviewMode: false };
}

function getBaseUrl(): string {
  if (typeof window === 'undefined') return 'https://quickbid.app/';
  return `${window.location.origin}${window.location.pathname}`;
}

export function App() {
  const [route, setRoute] = useState<RouteState>(() => readRouteFromHash());
  const [prefill, setPrefill] = useState<PrefillParams | null>(() => {
    if (typeof window === 'undefined') return null;
    const parsed = parsePrefillParams(window.location.search);
    return Object.keys(parsed).length > 0 ? parsed : null;
  });

  const [profile, setProfile] = useState<BusinessProfile>(() => loadBusinessProfile());
  const [isPro, setIsPro] = useState<boolean>(() => loadProStatus());
  const [savedQuotes, setSavedQuotes] = useState<Quote[]>(() => loadSavedQuotes());
  const [quotaUsed, setQuotaUsed] = useState<number>(() => getQuotaStatus(loadProStatus()).used);

  const [quote, setQuote] = useState<Quote>(() => {
    const initialProfile = loadBusinessProfile();
    const initialPro = loadProStatus();
    const urlPrefill =
      typeof window !== 'undefined' ? parsePrefillParams(window.location.search) : {};
    const initialTrade: TradeId = urlPrefill.trade ?? 'cleaning';
    const preset = TRADE_PRESETS[initialTrade];

    return createQuoteFromPreset(initialTrade, initialProfile, {
      showWatermark: !initialPro,
      includeSampleClient: Boolean(urlPrefill.biz),
      overrideBizName: urlPrefill.biz ?? initialProfile.name,
      overridePhone: urlPrefill.phone ?? initialProfile.phone,
      overrideEmail: urlPrefill.email ?? initialProfile.email,
      overrideAccentColor:
        urlPrefill.color ?? (urlPrefill.biz ? preset.defaultAccentColor : initialProfile.accentColor),
      overrideClientName: urlPrefill.client,
      overrideClientAddress: urlPrefill.address,
    });
  });

  const [savedDrawerOpen, setSavedDrawerOpen] = useState(false);
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);
  const [upgradeReason, setUpgradeReason] = useState<string | undefined>(undefined);
  const [prospectModalOpen, setProspectModalOpen] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const notify = useCallback((message: string, tone: ToastMessage['tone'] = 'info') => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), message, tone });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3600);
  }, []);

  useEffect(() => {
    function handleHashChange() {
      setRoute(readRouteFromHash());
    }
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  function handleUpdateProfile(updater: (prev: BusinessProfile) => BusinessProfile) {
    setProfile((prev) => {
      const next = updater(prev);
      saveBusinessProfile(next);
      return next;
    });
  }

  function handleSelectTrade(trade: TradeId) {
    const preset = TRADE_PRESETS[trade];
    setQuote((prev) => {
      const fresh = createQuoteFromPreset(trade, profile, {
        showWatermark: !isPro,
        overrideBizName: prev.business.name || profile.name,
        overridePhone: prev.business.phone || profile.phone,
        overrideEmail: prev.business.email || profile.email,
        overrideAccentColor:
          profile.name.trim() ? profile.accentColor : preset.defaultAccentColor,
      });
      return {
        ...fresh,
        client: prev.client,
      };
    });
    notify(`Loaded ${preset.label} preset items.`, 'info');
  }

  function handleNewQuote() {
    setQuote((prev) =>
      createQuoteFromPreset(prev.trade, profile, {
        showWatermark: !isPro,
      }),
    );
    notify('Started a fresh quote.', 'info');
  }

  function ensureQuotaAndSave(targetQuote: Quote): boolean {
    const result = consumeQuoteQuota(targetQuote.id, isPro);
    setQuotaUsed(result.used);

    if (!result.allowed) {
      setUpgradeReason(
        `You've used all ${result.limit} free quotes for this month. Upgrade to QuickBid Pro ($9/mo or $29 lifetime) for unlimited quotes and watermark-free links.`,
      );
      setUpgradeModalOpen(true);
      return false;
    }

    const updatedList = upsertSavedQuote(targetQuote);
    setSavedQuotes(updatedList);
    return true;
  }

  async function handleCopyClientLink(targetQuote: Quote = quote) {
    const readyQuote: Quote = { ...targetQuote, showWatermark: !isPro };
    if (!ensureQuotaAndSave(readyQuote)) return;

    const { url, logoOmittedForLength } = buildShareUrl(readyQuote, getBaseUrl());
    const copied = await copyTextToClipboard(url);
    if (!copied) {
      notify('Could not access clipboard. Try Preview Client View and copy the URL.', 'error');
      return;
    }
    notify(
      logoOmittedForLength
        ? 'Client link copied! (Logo prints on PDF; link stays short for SMS)'
        : 'Client approval link copied — paste into SMS or WhatsApp!',
      'success',
    );
  }

  function handleTextQuote() {
    const readyQuote: Quote = { ...quote, showWatermark: !isPro };
    if (!ensureQuotaAndSave(readyQuote)) return;

    const { url } = buildShareUrl(readyQuote, getBaseUrl());
    const smsHref = buildProSendSmsHref(readyQuote, url);
    window.location.href = smsHref;
    notify('Opening SMS app with your quote link...', 'info');
  }

  function handleDownloadPdf() {
    const readyQuote: Quote = { ...quote, showWatermark: !isPro };
    if (!ensureQuotaAndSave(readyQuote)) return;

    const prevTitle = document.title;
    const safeClient = (readyQuote.client.name.trim() || 'Client').replace(/[^a-zA-Z0-9 -]/g, '');
    document.title = `Quote-${readyQuote.quoteNumber}-${safeClient}`;
    window.print();
    window.setTimeout(() => {
      document.title = prevTitle;
    }, 500);
  }

  function handleSaveQuote() {
    const readyQuote: Quote = { ...quote, showWatermark: !isPro };
    if (!ensureQuotaAndSave(readyQuote)) return;
    notify(`Saved Quote #${readyQuote.quoteNumber} to history.`, 'success');
  }

  function openClientPreview(targetQuote: Quote) {
    const { encoded } = encodeQuote({ ...targetQuote, showWatermark: !isPro });
    window.location.hash = `${SHARE_HASH_PREFIX}${encoded}?preview=1`;
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function handlePreviewCurrentQuote() {
    openClientPreview(quote);
  }

  function handlePreviewSampleClient() {
    const preset = TRADE_PRESETS[quote.trade];
    const hasCustomData = Boolean(quote.business.name.trim() || quote.client.name.trim());
    const previewQuote: Quote = hasCustomData
      ? {
          ...quote,
          business: {
            ...quote.business,
            name: quote.business.name.trim() || preset.sampleBusinessName,
            phone: quote.business.phone.trim() || '(512) 555-0199',
            email: quote.business.email.trim() || 'quotes@quickbid-demo.com',
          },
          client: {
            ...quote.client,
            name: quote.client.name.trim() || preset.sampleClient.name,
            address: quote.client.address.trim() || preset.sampleClient.address,
          },
        }
      : createQuoteFromPreset(quote.trade, profile, {
          overrideBizName: preset.sampleBusinessName,
          overridePhone: '(512) 555-0199',
          overrideEmail: 'quotes@quickbid-demo.com',
          overrideAccentColor: preset.defaultAccentColor,
          includeSampleClient: true,
          showWatermark: !isPro,
        });

    openClientPreview(previewQuote);
  }

  function handleBackToBuilder() {
    if (typeof window !== 'undefined') {
      window.history.pushState(null, '', `${window.location.pathname}${window.location.search}`);
      setRoute({ mode: 'builder', encodedToken: '', isPreviewMode: false });
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }

  function handleTogglePro(unlocked: boolean, source: 'demo' | 'code') {
    saveProStatus(unlocked, source);
    setIsPro(unlocked);
    setQuote((prev) => ({ ...prev, showWatermark: !unlocked }));
    setQuotaUsed(getQuotaStatus(unlocked).used);
  }

  function handleLoadSavedQuote(saved: Quote) {
    setQuote({ ...saved, showWatermark: !isPro });
    notify(`Loaded Quote #${saved.quoteNumber}.`, 'info');
  }

  function handleDuplicateSavedQuote(saved: Quote) {
    const duplicated: Quote = {
      ...saved,
      id: generateId('q'),
      quoteNumber: generateQuoteNumber(),
      issueDate: getTodayIsoDate(),
      showWatermark: !isPro,
      items: saved.items.map((item) => ({ ...item, id: generateId('li') })),
    };
    setQuote(duplicated);
    notify(`Duplicated as new Quote #${duplicated.quoteNumber}.`, 'success');
  }

  function handleDeleteSavedQuote(quoteId: string) {
    const next = deleteSavedQuote(quoteId);
    setSavedQuotes(next);
    notify('Quote removed from history.', 'info');
  }

  function handleJumpToBuilder() {
    const el = document.getElementById('quote-builder');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function handleDismissPrefill() {
    if (typeof window !== 'undefined') {
      window.history.replaceState(null, '', window.location.pathname);
    }
    setPrefill(null);
    setQuote(createQuoteFromPreset('cleaning', profile, { showWatermark: !isPro }));
  }

  // Client Approval View (#/q/<encoded>)
  if (route.mode === 'client') {
    const decodedQuote = decodeQuote(route.encodedToken);
    return (
      <>
        <ClientQuoteView
          quote={decodedQuote}
          encodedToken={route.encodedToken}
          isPreviewMode={route.isPreviewMode}
          onBackToBuilder={handleBackToBuilder}
          onCopyShareLink={
            decodedQuote
              ? () => {
                  const cleanUrl = `${getBaseUrl()}${SHARE_HASH_PREFIX}${route.encodedToken}`;
                  copyTextToClipboard(cleanUrl).then((ok) =>
                    notify(
                      ok ? 'Client approval link copied!' : 'Could not copy link.',
                      ok ? 'success' : 'error',
                    ),
                  );
                }
              : undefined
          }
          onNotify={notify}
        />
        <Toast toast={toast} onDismiss={() => setToast(null)} />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar
        isPro={isPro}
        quotaUsed={quotaUsed}
        quotaLimit={BILLING_CONFIG.freeQuotesPerMonth}
        savedCount={savedQuotes.length}
        onOpenSaved={() => setSavedDrawerOpen(true)}
        onOpenUpgrade={() => {
          setUpgradeReason(undefined);
          setUpgradeModalOpen(true);
        }}
        onOpenProspect={() => setProspectModalOpen(true)}
        onJumpToBuilder={handleJumpToBuilder}
      />

      <HeroSection
        prefill={prefill}
        onStartBuilding={handleJumpToBuilder}
        onPreviewSampleClient={handlePreviewSampleClient}
        onDismissPrefill={prefill ? handleDismissPrefill : undefined}
      />

      <QuoteBuilder
        quote={quote}
        profile={profile}
        isPro={isPro}
        quotaUsed={quotaUsed}
        quotaLimit={BILLING_CONFIG.freeQuotesPerMonth}
        onUpdateQuote={setQuote}
        onUpdateProfile={handleUpdateProfile}
        onSelectTrade={handleSelectTrade}
        onCopyClientLink={() => handleCopyClientLink(quote)}
        onTextQuote={handleTextQuote}
        onDownloadPdf={handleDownloadPdf}
        onSaveQuote={handleSaveQuote}
        onPreviewClient={handlePreviewCurrentQuote}
        onNewQuote={handleNewQuote}
        onOpenUpgrade={() => {
          setUpgradeReason(undefined);
          setUpgradeModalOpen(true);
        }}
        onNotify={notify}
      />

      <footer className="no-print border-t border-slate-200 bg-white py-8 pb-24 lg:pb-8">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:px-6">
          <div>
            <p className="font-bold text-slate-800">QuickBid — 30-Second Quotes for Local Pros</p>
            <p className="mt-0.5">
              Zero-backend privacy: your business profile &amp; saved quotes stay in your browser.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 font-semibold text-slate-600">
            <button
              type="button"
              onClick={() => setProspectModalOpen(true)}
              className="hover:text-slate-900"
            >
              Create Sample Quote for a Prospect
            </button>
            <button
              type="button"
              onClick={() => {
                setUpgradeReason(undefined);
                setUpgradeModalOpen(true);
              }}
              className="text-amber-700 hover:text-amber-800"
            >
              {isPro ? 'Manage Pro Mode' : 'Upgrade ($9/mo or $29 Lifetime)'}
            </button>
          </div>
        </div>
      </footer>

      <SavedQuotesDrawer
        open={savedDrawerOpen}
        quotes={savedQuotes}
        currentQuoteId={quote.id}
        onClose={() => setSavedDrawerOpen(false)}
        onLoadQuote={handleLoadSavedQuote}
        onDuplicateQuote={handleDuplicateSavedQuote}
        onCopyQuoteLink={(saved) => handleCopyClientLink(saved)}
        onDeleteQuote={handleDeleteSavedQuote}
      />

      <UpgradeModal
        open={upgradeModalOpen}
        isPro={isPro}
        quotaUsed={quotaUsed}
        quotaLimit={BILLING_CONFIG.freeQuotesPerMonth}
        triggerReason={upgradeReason}
        onClose={() => setUpgradeModalOpen(false)}
        onTogglePro={handleTogglePro}
        onNotify={notify}
      />

      <ProspectModal
        open={prospectModalOpen}
        onClose={() => setProspectModalOpen(false)}
        onLoadSampleInBuilder={(sample) => {
          setQuote({ ...sample, showWatermark: !isPro });
          handleJumpToBuilder();
          notify(`Loaded sample quote for ${sample.business.name}.`, 'success');
        }}
        onNotify={notify}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}

export default App;
