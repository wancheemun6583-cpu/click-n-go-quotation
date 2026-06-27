"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { Customer, Quote, QuoteStatus } from "./mockData";
import * as api from "./api";

type NewCustomer = Omit<Customer, "id" | "createdAt">;

type StoreContextType = {
  customers: Customer[];
  quotes: Quote[];
  loading: boolean;
  addCustomer: (data: NewCustomer) => Promise<void>;
  updateCustomer: (id: string, data: Partial<NewCustomer>) => Promise<void>;
  deleteCustomer: (id: string) => Promise<void>;
  addQuote: (data: api.NewQuoteInput) => Promise<void>;
  updateQuoteStatus: (id: string, status: QuoteStatus) => Promise<void>;
};

const StoreContext = createContext<StoreContextType | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [loading, setLoading] = useState(true);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [c, q] = await Promise.all([api.fetchCustomers(), api.fetchQuotes()]);
      setCustomers(c);
      setQuotes(q);
    } catch (err) {
      console.error("[store] Failed to load data:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function addCustomer(data: NewCustomer) {
    const created = await api.createCustomer(data);
    setCustomers((prev) => [created, ...prev]);
  }

  async function updateCustomer(id: string, data: Partial<NewCustomer>) {
    const updated = await api.updateCustomer(id, data);
    setCustomers((prev) => prev.map((c) => (c.id === id ? updated : c)));
  }

  async function deleteCustomer(id: string) {
    await api.deleteCustomer(id);
    setCustomers((prev) => prev.filter((c) => c.id !== id));
  }

  async function addQuote(data: api.NewQuoteInput) {
    const created = await api.createQuote(data);
    setQuotes((prev) => [created, ...prev]);
  }

  async function updateQuoteStatus(id: string, status: QuoteStatus) {
    await api.updateQuoteStatus(id, status);
    setQuotes((prev) => prev.map((q) => (q.id === id ? { ...q, status } : q)));
  }

  return (
    <StoreContext.Provider
      value={{
        customers,
        quotes,
        loading,
        addCustomer,
        updateCustomer,
        deleteCustomer,
        addQuote,
        updateQuoteStatus,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}
