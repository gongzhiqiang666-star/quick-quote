export type TradeId = 'cleaning' | 'lawn' | 'handyman' | 'custom';

export type CurrencyCode = 'USD' | 'GBP' | 'AUD' | 'CAD';

export type DiscountType = 'amount' | 'percent';

export interface BusinessProfile {
  name: string;
  phone: string;
  email: string;
  logoDataUrl: string;
  accentColor: string;
  validityDays: number;
  currency: CurrencyCode;
  defaultNotes: string;
}

export interface ClientInfo {
  name: string;
  address: string;
  phone: string;
  email: string;
}

export interface QuoteLineItem {
  id: string;
  description: string;
  qty: number;
  unitPrice: number;
}

export interface Quote {
  id: string;
  quoteNumber: string;
  issueDate: string; // YYYY-MM-DD
  validityDays: number;
  currency: CurrencyCode;
  trade: TradeId;
  business: {
    name: string;
    phone: string;
    email: string;
    logoDataUrl: string;
    accentColor: string;
  };
  client: ClientInfo;
  items: QuoteLineItem[];
  taxRate: number;
  discountValue: number;
  discountType: DiscountType;
  notes: string;
  showWatermark: boolean;
  updatedAt?: string;
}

export interface QuoteTotals {
  subtotal: number;
  discountAmount: number;
  taxableAmount: number;
  taxAmount: number;
  total: number;
}

export interface ClientApprovalRecord {
  clientName: string;
  preferredDate: string;
  note: string;
  approvedAt: string; // ISO string
  confirmationCode: string;
}

export interface TradeServiceTemplate {
  description: string;
  qty: number;
  unitPrice: number;
  defaultSelected?: boolean;
}

export interface TradePreset {
  id: TradeId;
  label: string;
  shortLabel: string;
  tagline: string;
  defaultAccentColor: string;
  sampleBusinessName: string;
  sampleClient: ClientInfo;
  defaultNotes: string;
  services: TradeServiceTemplate[];
}

export interface PrefillParams {
  biz?: string;
  trade?: TradeId;
  phone?: string;
  email?: string;
  client?: string;
  address?: string;
  color?: string;
}

export interface MonthlyQuotaRecord {
  month: string; // YYYY-MM
  quoteIds: string[];
}
