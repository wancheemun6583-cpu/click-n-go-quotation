"use client";

import { useState } from "react";
import { useStore } from "@/lib/store";
import { statusColors, QuoteStatus } from "@/lib/mockData";
import Link from "next/link";

const ALL_STATUSES: QuoteStatus[] = ["Draft", "Sent", "Accepted", "Rejected"];

function fmt(n: number) {
  return "RM " + n.toLocaleString("en-MY", { minimumFractionDigits: 2 });
}

export default function QuoteRecordsPage() {
  const { quotes, updateQuoteStatus } = useStore();
  const [filter, setFilter] = useState<QuoteStatus | "All">("All");
  const [search, setSearch] = useState("");

  const filtered = quotes.filter((q) => {
    const matchStatus = filter === "All" || q.status === filter;
    const matchSearch =
      q.quoteNumber.toLowerCase().includes(search.toLowerCase()) ||
      q.customerName.toLowerCase().includes(search.toLowerCase());
    return matchStatus && matchSearch;
  });

  const counts: Record<string, number> = {
    All: quotes.length,
    Draft: quotes.filter((q) => q.status === "Draft").length,
    Sent: quotes.filter((q) => q.status === "Sent").length,
    Accepted: quotes.filter((q) => q.status === "Accepted").length,
    Rejected: quotes.filter((q) => q.status === "Rejected").length,
  };

  return (
    <div className="max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-white">Quote Records</h1>
          <p className="text-sm text-slate-500 mt-1">{quotes.length} quotes total</p>
        </div>
        <Link
          href="/quotes/create"
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium px-4 py-2.5 rounded-lg transition-colors"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
          New Quote
        </Link>
      </div>

      {/* Filters + Search */}
      <div className="flex flex-col sm:flex-row gap-3 mb-5">
        <div className="flex gap-2 flex-wrap">
          {(["All", ...ALL_STATUSES] as const).map((s) => (
            <button
              key={s}
              onClick={() => setFilter(s)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                filter === s
                  ? "bg-blue-600 text-white"
                  : "bg-[#161b27] border border-[#252d3d] text-slate-400 hover:text-slate-200"
              }`}
            >
              {s}
              <span className={`ml-1.5 ${filter === s ? "text-blue-200" : "text-slate-600"}`}>
                {counts[s]}
              </span>
            </button>
          ))}
        </div>
        <div className="relative sm:ml-auto">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="text"
            placeholder="Search quotes..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-56 bg-[#161b27] border border-[#252d3d] text-slate-200 text-sm rounded-lg pl-9 pr-4 py-2 placeholder-slate-500 focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 transition-colors"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-[#161b27] border border-[#252d3d] rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[#252d3d]">
              <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Quote #</th>
              <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Customer</th>
              <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Date</th>
              <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Items</th>
              <th className="text-right text-xs font-medium text-slate-500 px-6 py-3">Total</th>
              <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Status</th>
              <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Change Status</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-6 py-10 text-center text-slate-500 text-sm">
                  {search || filter !== "All"
                    ? "No quotes match the current filter."
                    : "No quotes yet. Create one!"}
                </td>
              </tr>
            ) : (
              filtered.map((q, i) => (
                <tr
                  key={q.id}
                  className={`hover:bg-[#1a2035] transition-colors ${i < filtered.length - 1 ? "border-b border-[#1e2535]" : ""}`}
                >
                  <td className="px-6 py-4 font-mono text-xs text-slate-400">{q.quoteNumber}</td>
                  <td className="px-6 py-4 font-medium text-slate-200">{q.customerName}</td>
                  <td className="px-6 py-4 text-slate-400">{q.createdAt}</td>
                  <td className="px-6 py-4 text-slate-400">{q.items.length} item{q.items.length !== 1 ? "s" : ""}</td>
                  <td className="px-6 py-4 text-right font-medium text-slate-200">{fmt(q.total)}</td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${statusColors[q.status]}`}>
                      {q.status}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <select
                      value={q.status}
                      onChange={(e) => updateQuoteStatus(q.id, e.target.value as QuoteStatus)}
                      className="bg-[#0f1117] border border-[#252d3d] text-slate-400 text-xs rounded-lg px-2 py-1.5 focus:outline-none focus:border-blue-600 transition-colors cursor-pointer"
                    >
                      {ALL_STATUSES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
