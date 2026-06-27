export interface Customer {
  id: string;
  company: string;
  contact: string;
  email: string;
  phone: string;
  createdAt: string;
}

export interface QuoteItem {
  id: string;
  description: string;
  qty: number;
  unitPrice: number;
}

export type QuoteStatus = "Draft" | "Sent" | "Accepted" | "Rejected";

export interface Quote {
  id: string;
  quoteNumber: string;
  customerId: string;
  customerName: string;
  items: QuoteItem[];
  total: number;
  status: QuoteStatus;
  createdAt: string;
  notes?: string;
}


export interface Product {
  id: string;
  name: string;
  price: number;
  unit: string;
  createdAt: string;
}

export const statusColors: Record<QuoteStatus, string> = {
  Draft: "bg-slate-700 text-slate-300",
  Sent: "bg-blue-900 text-blue-300",
  Accepted: "bg-emerald-900 text-emerald-300",
  Rejected: "bg-red-900 text-red-300",
};
