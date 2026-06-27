"use client";

import { useState } from "react";
import { useStore } from "@/lib/store";
import { QuoteStatus } from "@/lib/mockData";
import { useRouter } from "next/navigation";

interface LineItem {
  id: string;
  description: string;
  qty: string;
  unitPrice: string;
}

function uid() {
  return Math.random().toString(36).slice(2, 9);
}

function fmt(n: number) {
  return "RM " + n.toLocaleString("en-MY", { minimumFractionDigits: 2 });
}

export default function CreateQuotePage() {
  const router = useRouter();
  const { customers, addQuote, loading } = useStore();

  const [customerId, setCustomerId] = useState("");
  const [status, setStatus] = useState<QuoteStatus>("Draft");
  const [notes, setNotes] = useState("");
  const [rows, setRows] = useState<LineItem[]>([
    { id: uid(), description: "", qty: "1", unitPrice: "" },
  ]);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  function addRow() {
    setRows((prev) => [...prev, { id: uid(), description: "", qty: "1", unitPrice: "" }]);
  }

  function removeRow(id: string) {
    if (rows.length === 1) return;
    setRows((prev) => prev.filter((r) => r.id !== id));
  }

  function updateRow(id: string, field: keyof LineItem, value: string) {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: value } : r)));
  }

  const computed = rows.map((r) => ({
    ...r,
    rowTotal: (parseFloat(r.qty) || 0) * (parseFloat(r.unitPrice) || 0),
  }));

  const grandTotal = computed.reduce((s, r) => s + r.rowTotal, 0);

  const isValid =
    !!customerId && rows.every((r) => r.description.trim() && r.qty && r.unitPrice);

  const selectedCustomer = customers.find((c) => c.id === customerId);

  async function handleSave() {
    if (!isValid || !selectedCustomer || saving) return;
    setSaving(true);
    try {
      await addQuote({
        customerId,
        customerName: selectedCustomer.company,
        status,
        total: grandTotal,
        notes,
        items: rows.map((r) => ({
          description: r.description,
          qty: parseFloat(r.qty) || 0,
          unitPrice: parseFloat(r.unitPrice) || 0,
        })),
      });
      setSaved(true);
      setTimeout(() => router.push("/quotes"), 900);
    } catch (err) {
      console.error("Failed to save quote:", err);
      setSaving(false);
    }
  }

  const statusOptions: { value: QuoteStatus; activeClass: string }[] = [
    { value: "Draft",    activeClass: "bg-slate-700 border-slate-600 text-slate-200" },
    { value: "Sent",     activeClass: "bg-blue-900 border-blue-700 text-blue-300" },
    { value: "Accepted", activeClass: "bg-emerald-900 border-emerald-700 text-emerald-300" },
    { value: "Rejected", activeClass: "bg-red-900 border-red-700 text-red-300" },
  ];

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-white">Create Quote</h1>
          <p className="text-sm text-slate-500 mt-1">Fill in the details below</p>
        </div>
        <button
          onClick={() => router.push("/quotes")}
          className="text-sm text-slate-400 hover:text-slate-200 transition-colors flex items-center gap-1.5"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
          Back
        </button>
      </div>

      <div className="space-y-5">
        {/* Customer + Status */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="bg-[#161b27] border border-[#252d3d] rounded-xl p-5">
            <label className="block text-xs font-medium text-slate-400 mb-2">
              Customer <span className="text-red-500">*</span>
            </label>
            <select
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
              disabled={loading}
              className="w-full bg-[#0f1117] border border-[#252d3d] text-slate-200 text-sm rounded-lg px-3 py-2.5 focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 transition-colors disabled:opacity-50"
            >
              <option value="">{loading ? "Loading customers…" : "— Select a customer —"}</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>{c.company}</option>
              ))}
            </select>
            {selectedCustomer && (
              <div className="mt-3 p-3 bg-[#0f1117] rounded-lg border border-[#1e2535] text-xs space-y-1">
                <p className="text-slate-300 font-medium">{selectedCustomer.contact}</p>
                <p className="text-slate-500">{selectedCustomer.email}</p>
                <p className="text-slate-500">{selectedCustomer.phone}</p>
              </div>
            )}
          </div>

          <div className="bg-[#161b27] border border-[#252d3d] rounded-xl p-5 space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-2">Status</label>
              <div className="flex gap-2 flex-wrap">
                {statusOptions.map(({ value, activeClass }) => (
                  <button
                    key={value}
                    onClick={() => setStatus(value)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors border ${
                      status === value
                        ? activeClass
                        : "bg-[#0f1117] border-[#252d3d] text-slate-500 hover:text-slate-300"
                    }`}
                  >
                    {value}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-2">Notes (optional)</label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={2}
                placeholder="Any notes for this quote..."
                className="w-full bg-[#0f1117] border border-[#252d3d] text-slate-200 text-sm rounded-lg px-3 py-2.5 placeholder-slate-600 focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 transition-colors resize-none"
              />
            </div>
          </div>
        </div>

        {/* Line Items */}
        <div className="bg-[#161b27] border border-[#252d3d] rounded-xl overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-[#252d3d]">
            <h2 className="text-sm font-semibold text-white">Line Items</h2>
            <button
              onClick={addRow}
              className="flex items-center gap-1.5 text-xs text-blue-400 hover:text-blue-300 transition-colors font-medium"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
              </svg>
              Add Row
            </button>
          </div>

          <div className="grid grid-cols-12 gap-3 px-6 py-2 border-b border-[#1e2535]">
            <div className="col-span-5 text-xs font-medium text-slate-500">Description</div>
            <div className="col-span-2 text-xs font-medium text-slate-500">Qty</div>
            <div className="col-span-2 text-xs font-medium text-slate-500">Unit Price (RM)</div>
            <div className="col-span-2 text-xs font-medium text-slate-500 text-right">Total</div>
            <div className="col-span-1" />
          </div>

          <div className="divide-y divide-[#1e2535]">
            {computed.map((row, i) => (
              <div key={row.id} className="grid grid-cols-12 gap-3 px-6 py-3 items-center">
                <div className="col-span-5">
                  <input
                    type="text"
                    value={row.description}
                    onChange={(e) => updateRow(row.id, "description", e.target.value)}
                    placeholder={`Item ${i + 1}`}
                    className="w-full bg-[#0f1117] border border-[#252d3d] text-slate-200 text-sm rounded-lg px-3 py-2 placeholder-slate-600 focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 transition-colors"
                  />
                </div>
                <div className="col-span-2">
                  <input
                    type="number"
                    min="1"
                    value={row.qty}
                    onChange={(e) => updateRow(row.id, "qty", e.target.value)}
                    className="w-full bg-[#0f1117] border border-[#252d3d] text-slate-200 text-sm rounded-lg px-3 py-2 focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 transition-colors"
                  />
                </div>
                <div className="col-span-2">
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={row.unitPrice}
                    onChange={(e) => updateRow(row.id, "unitPrice", e.target.value)}
                    placeholder="0.00"
                    className="w-full bg-[#0f1117] border border-[#252d3d] text-slate-200 text-sm rounded-lg px-3 py-2 placeholder-slate-600 focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 transition-colors"
                  />
                </div>
                <div className="col-span-2 text-right text-sm font-medium text-slate-200">
                  {row.rowTotal > 0 ? fmt(row.rowTotal) : <span className="text-slate-600">—</span>}
                </div>
                <div className="col-span-1 flex justify-end">
                  <button
                    onClick={() => removeRow(row.id)}
                    disabled={rows.length === 1}
                    className="text-slate-600 hover:text-red-400 disabled:opacity-20 disabled:cursor-not-allowed transition-colors"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="border-t border-[#252d3d] px-6 py-4 flex items-center justify-end gap-6">
            <span className="text-sm font-medium text-slate-400">Grand Total</span>
            <span className="text-xl font-bold text-white">{fmt(grandTotal)}</span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-3 pb-4">
          <button
            onClick={() => router.push("/quotes")}
            disabled={saving}
            className="bg-[#1e2535] hover:bg-[#252d3d] text-slate-300 text-sm font-medium px-5 py-2.5 rounded-lg transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={!isValid || saving || saved}
            className={`flex items-center gap-2 text-sm font-medium px-5 py-2.5 rounded-lg transition-colors ${
              saved
                ? "bg-emerald-700 text-emerald-200 cursor-default"
                : isValid
                ? "bg-blue-600 hover:bg-blue-500 text-white"
                : "bg-blue-900/40 text-blue-800 cursor-not-allowed"
            }`}
          >
            {saving && !saved && (
              <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
              </svg>
            )}
            {saved ? (
              <>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.2} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
                Saved! Redirecting…
              </>
            ) : saving ? (
              "Saving…"
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
                </svg>
                Save Quote
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
