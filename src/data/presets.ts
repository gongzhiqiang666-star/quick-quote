import type { CurrencyCode, TradeId, TradePreset } from '../types/quote';

export const BRAND_COLOR_SWATCHES = [
  { name: 'Slate Navy', value: '#0f172a' },
  { name: 'Emerald Pro', value: '#059669' },
  { name: 'Amber Trade', value: '#d97706' },
  { name: 'Cobalt Blue', value: '#1d4ed8' },
  { name: 'Forest Pine', value: '#15803d' },
  { name: 'Steel Teal', value: '#0f766e' },
  { name: 'Brick Red', value: '#b91c1c' },
] as const;

export const CURRENCY_OPTIONS: ReadonlyArray<{
  code: CurrencyCode;
  symbol: string;
  label: string;
}> = [
  { code: 'USD', symbol: '$', label: 'USD ($)' },
  { code: 'GBP', symbol: '£', label: 'GBP (£)' },
  { code: 'AUD', symbol: 'A$', label: 'AUD (A$)' },
  { code: 'CAD', symbol: 'C$', label: 'CAD (C$)' },
];

export const VALIDITY_OPTIONS = [7, 14, 30, 60] as const;

export const TRADE_PRESETS: Record<TradeId, TradePreset> = {
  cleaning: {
    id: 'cleaning',
    label: 'House Cleaning',
    shortLabel: 'Cleaning',
    tagline: 'Residential, deep clean & move-out jobs',
    defaultAccentColor: '#0f766e',
    sampleBusinessName: 'Sparkle & Shine Home Cleaning',
    sampleClient: {
      name: 'Sarah Jenkins',
      address: '418 Maplewood Dr, Austin, TX 78704',
      phone: '(512) 555-0148',
      email: 'sarah.jenkins@example.com',
    },
    defaultNotes:
      'All eco-friendly supplies & equipment included. Payment due upon completion (Zelle, Venmo, Cash, or Card). 24-hour satisfaction re-clean guarantee.',
    services: [
      {
        description: 'Standard 3BR/2BA Clean (kitchen, baths, floors, dusting)',
        qty: 1,
        unitPrice: 165,
        defaultSelected: true,
      },
      {
        description: 'Deep Clean (baseboards, blinds, ceiling fans, heavy build-up)',
        qty: 1,
        unitPrice: 280,
      },
      {
        description: 'Oven & Fridge Interior Add-on',
        qty: 1,
        unitPrice: 65,
        defaultSelected: true,
      },
      {
        description: 'Move-Out / Move-In Empty Home Clean',
        qty: 1,
        unitPrice: 360,
      },
      {
        description: 'Interior Window Sills & Glass (up to 12 windows)',
        qty: 1,
        unitPrice: 55,
      },
    ],
  },
  lawn: {
    id: 'lawn',
    label: 'Lawn Care & Landscaping',
    shortLabel: 'Lawn Care',
    tagline: 'Mowing, edging, mulch & seasonal cleanups',
    defaultAccentColor: '#15803d',
    sampleBusinessName: "Joe's Lawn & Yard Care",
    sampleClient: {
      name: 'David Miller',
      address: '1024 Cedar Creek Ln, Charlotte, NC 28205',
      phone: '(704) 555-0192',
      email: 'david.miller@example.com',
    },
    defaultNotes:
      'Price includes full blow-off of walkways, driveway, and patio. Green waste haul-away included. Payment due upon completion.',
    services: [
      {
        description: 'Weekly Mow & Edge (front & backyard + trim & blow)',
        qty: 1,
        unitPrice: 65,
        defaultSelected: true,
      },
      {
        description: 'Hedge Trimming & Shrub Shaping (with debris cleanup)',
        qty: 1,
        unitPrice: 120,
        defaultSelected: true,
      },
      {
        description: 'Leaf Cleanup & Curbside Haul-Away',
        qty: 1,
        unitPrice: 185,
      },
      {
        description: 'Mulch Installation (per cubic yard, dark hardwood)',
        qty: 3,
        unitPrice: 95,
      },
      {
        description: 'Flower Bed Weeding & Re-Edging',
        qty: 1,
        unitPrice: 90,
      },
    ],
  },
  handyman: {
    id: 'handyman',
    label: 'Handyman',
    shortLabel: 'Handyman',
    tagline: 'Repairs, installations & home maintenance',
    defaultAccentColor: '#d97706',
    sampleBusinessName: 'Summit Home Repair & Handyman',
    sampleClient: {
      name: 'Rachel Morales',
      address: '732 Birchwood Ave, Denver, CO 80211',
      phone: '(303) 555-0164',
      email: 'rachel.m@example.com',
    },
    defaultNotes:
      'Quote covers labor and standard fasteners/hardware. Specialty parts or fixtures billed at receipt cost with prior approval. 90-day workmanship warranty.',
    services: [
      {
        description: 'TV Wall Mount Installation (up to 75", stud-mounted & leveled)',
        qty: 1,
        unitPrice: 135,
        defaultSelected: true,
      },
      {
        description: 'Faucet Replacement (kitchen or bathroom, leak-tested)',
        qty: 1,
        unitPrice: 150,
      },
      {
        description: 'Drywall Patch & Texture Blend (up to 12" hole, paint-ready)',
        qty: 1,
        unitPrice: 125,
        defaultSelected: true,
      },
      {
        description: 'General Handyman Hourly Labor',
        qty: 2,
        unitPrice: 85,
      },
      {
        description: 'Ceiling Fan or Light Fixture Swap',
        qty: 1,
        unitPrice: 115,
      },
    ],
  },
  custom: {
    id: 'custom',
    label: 'General / Custom',
    shortLabel: 'Custom',
    tagline: 'Mobile detailing, pressure washing & any service',
    defaultAccentColor: '#0f172a',
    sampleBusinessName: 'Apex Mobile Auto Detailing',
    sampleClient: {
      name: 'Marcus Bennett',
      address: '215 Oakridge Ct, Tampa, FL 33609',
      phone: '(813) 555-0137',
      email: 'm.bennett@example.com',
    },
    defaultNotes:
      'We bring our own power & water to your driveway. Quote valid through the date shown above. Payment accepted via Card, Zelle, or Cash upon completion.',
    services: [
      {
        description: 'Full Interior & Exterior Mobile Detail (SUV / Sedan)',
        qty: 1,
        unitPrice: 220,
        defaultSelected: true,
      },
      {
        description: 'Ceramic Spray Sealant & Paint Gloss Protection',
        qty: 1,
        unitPrice: 65,
        defaultSelected: true,
      },
      {
        description: 'Driveway & Walkway Pressure Washing (up to 1,000 sq ft)',
        qty: 1,
        unitPrice: 175,
      },
      {
        description: 'Custom On-Site Service / Flat Rate Job',
        qty: 1,
        unitPrice: 150,
      },
      {
        description: 'Pet Hair & Stain Extraction Add-on',
        qty: 1,
        unitPrice: 50,
      },
    ],
  },
};

export const TRADE_LIST: TradePreset[] = [
  TRADE_PRESETS.cleaning,
  TRADE_PRESETS.lawn,
  TRADE_PRESETS.handyman,
  TRADE_PRESETS.custom,
];
