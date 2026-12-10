# QuickBid — 30-Second Mobile Quotes for Local Service Pros

Mobile-first, zero-backend micro-SaaS web app built for solo US/UK/AU local service pros (house cleaners, lawn care/landscapers, handymen, and mobile detailers) to send clean, branded client approval links and instant single-page quote PDFs from their phone.

## Features
- **30-Second Mobile-First Quote Builder**: Zero login required. 4 one-tap trade presets (*House Cleaning*, *Lawn Care & Landscaping*, *Handyman*, *General / Custom*) with quick-add service chips, auto-saved business profile (name, phone, email, logo upload, brand color, currency, quote validity), client details, dynamic line items, `$`/`%` discount, tax %, and notes.
- **Zero-Backend Shareable Client Approval Link (`#/q/<encoded>`)**: Compresses the full quote into an SMS/WhatsApp-safe URL hash. Customers see a clean branded quote and can tap **Approve Quote** (typed name + optional preferred date/note) to get an instant confirmation screen with pre-filled SMS / Email / Copy reply buttons back to the pro.
- **Instant Browser PDF Export**: Invoice-grade `@media print` stylesheet producing clean single-page PDFs from both the builder and approved client view.
- **Saved Quotes History**: Stored locally in `localStorage` for 1-tap open, duplicate, link copy, and delete.
- **Freemium / Early-Bird Paywall**: Tracks 3 free quotes/month per browser with a subtle QuickBid footer watermark, plus a **$9/mo or $29 Early-Bird Lifetime** upgrade modal wired to `src/config/billing.ts` (Stripe / LemonSqueezy) and a local Demo Pro / unlock code (`EARLYBIRD`) toggle for testing.
- **Cold-Outreach Mode**: Supports `?biz=Joe's+Lawn+Care&trade=lawn` URL prefill (plus optional `&phone=`, `&email=`, `&client=`, `&address=`, `&color=`) and an in-app **Outreach Helper** modal to generate personalized builder links, sample customer quotes, and copy-paste SMS/DM pitches.

## Local Development & Verification

```bash
npm install
npm test
npm run build
npm run dev
```

Or preview the production bundle in one command:

```bash
npm run build && npm run preview
```

## $0/mo Static Deployment

QuickBid builds to a pure static `dist/` folder with zero backend requirements.

### Vercel (Free Hobby Plan)
```bash
npx vercel --prod
```
(Or import the GitHub repo in Vercel — framework preset **Vite**, build command `npm run build`, output directory `dist`.)

### Cloudflare Pages (Free Plan)
```bash
npx wrangler pages deploy dist --project-name quickbid
```
(Or connect the GitHub repo in Cloudflare Pages — build command `npm run build`, build output directory `dist`.)

## Launch Checklist
1. Open `src/config/billing.ts` and replace `monthly.checkoutUrl` and `lifetime.checkoutUrl` with your live Stripe Payment Links or LemonSqueezy checkout URLs.
2. Put an early-bird unlock code (e.g. `EARLYBIRD` or your own code added to `validUnlockCodes`) inside your Stripe/LemonSqueezy purchase confirmation email.
3. Attach your custom domain in Vercel or Cloudflare Pages.
4. Use the in-app **Outreach Helper** or craft links like `https://yourdomain.com/?biz=Joe's+Lawn+Care&trade=lawn` for cold outreach.
