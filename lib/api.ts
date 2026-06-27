import { supabase } from "./supabase";
import { Customer, Product, Quote, QuoteItem, QuoteStatus } from "./mockData";

// ── Mappers (snake_case DB → camelCase app) ──────────────────────────────────

function mapCustomer(row: Record<string, unknown>): Customer {
  return {
    id: row.id as string,
    company: row.company as string,
    contact: row.contact as string,
    email: row.email as string,
    phone: (row.phone as string) ?? "",
    createdAt: (row.created_at as string).slice(0, 10),
  };
}

function mapItem(row: Record<string, unknown>): QuoteItem {
  return {
    id: row.id as string,
    description: row.description as string,
    qty: Number(row.qty),
    unitPrice: Number(row.unit_price),
  };
}

function mapQuote(row: Record<string, unknown>): Quote {
  const rawItems = (row.quote_items ?? []) as Record<string, unknown>[];
  return {
    id: row.id as string,
    quoteNumber: row.quote_number as string,
    customerId: row.customer_id as string,
    customerName: row.customer_name as string,
    status: row.status as QuoteStatus,
    total: Number(row.total),
    notes: (row.notes as string) ?? "",
    createdAt: (row.created_at as string).slice(0, 10),
    items: rawItems.map(mapItem),
  };
}

// ── Reads — use anon key client-side (RLS: anon_read policies) ───────────────

export async function fetchCustomers(): Promise<Customer[]> {
  const { data, error } = await supabase
    .from("customers")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []).map(mapCustomer);
}

export async function fetchQuotes(): Promise<Quote[]> {
  const { data, error } = await supabase
    .from("quotes")
    .select("*, quote_items(*)")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []).map(mapQuote);
}

// ── Writes — go through server-side API routes (service_role key, never in browser) ──

export type NewQuoteInput = {
  customerId: string;
  customerName: string;
  status: QuoteStatus;
  total: number;
  notes?: string;
  items: Array<{ description: string; qty: number; unitPrice: number }>;
};

export async function createCustomer(
  input: Omit<Customer, "id" | "createdAt">
): Promise<Customer> {
  const res = await fetch("/api/customers", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? "Failed to create customer");
  return mapCustomer(data);
}

export async function updateCustomer(
  id: string,
  input: Partial<Omit<Customer, "id" | "createdAt">>
): Promise<Customer> {
  const res = await fetch(`/api/customers/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? "Failed to update customer");
  return mapCustomer(data);
}

export async function deleteCustomer(id: string): Promise<void> {
  const res = await fetch(`/api/customers/${id}`, { method: "DELETE" });
  if (!res.ok) {
    const data = await res.json();
    throw new Error(data.error ?? "Failed to delete customer");
  }
}

export async function createQuote(input: NewQuoteInput): Promise<Quote> {
  const res = await fetch("/api/quotes", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? "Failed to create quote");
  return mapQuote(data);
}

// ── Products ─────────────────────────────────────────────────────────────────

function mapProduct(row: Record<string, unknown>): Product {
  return {
    id: row.id as string,
    name: row.name as string,
    price: Number(row.price),
    unit: (row.unit as string) ?? "unit",
    createdAt: (row.created_at as string).slice(0, 10),
  };
}

export async function fetchProducts(): Promise<Product[]> {
  const { data, error } = await supabase
    .from("products")
    .select("*")
    .order("name", { ascending: true });
  if (error) throw error;
  return (data ?? []).map(mapProduct);
}

export async function createProduct(
  input: Omit<Product, "id" | "createdAt">
): Promise<Product> {
  const res = await fetch("/api/products", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? "Failed to create product");
  return mapProduct(data);
}

export async function updateProduct(
  id: string,
  input: Partial<Omit<Product, "id" | "createdAt">>
): Promise<Product> {
  const res = await fetch(`/api/products/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? "Failed to update product");
  return mapProduct(data);
}

export async function deleteProduct(id: string): Promise<void> {
  const res = await fetch(`/api/products/${id}`, { method: "DELETE" });
  if (!res.ok) {
    const data = await res.json();
    throw new Error(data.error ?? "Failed to delete product");
  }
}

export async function updateQuoteStatus(
  id: string,
  status: QuoteStatus
): Promise<void> {
  const res = await fetch(`/api/quotes/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });
  if (!res.ok) {
    const data = await res.json();
    throw new Error(data.error ?? "Failed to update status");
  }
}
