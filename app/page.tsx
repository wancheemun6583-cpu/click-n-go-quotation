"use client";

import { useState } from "react";
import { useStore } from "@/lib/store";
import Link from "next/link";

const CURRENT_MONTH = new Date().toISOString().slice(0, 7);

function fmt(n: number) {
  return "RM " + n.toLocaleString("en-MY", { minimumFractionDigits: 2 });
}

const statusColors: Record<string, string> = {
  Draft:    "bg-slate-700 text-slate-300",
  Sent:     "bg-blue-900 text-blue-300",
  Accepted: "bg-emerald-900 text-emerald-300",
  Rejected: "bg-red-900 text-red-300",
};

// ── Inline bold renderer — returns a stable, keyed array ─────────────────
function renderInline(text: string): React.ReactNode {
  const parts = text.split(/\*\*(.*?)\*\*/g);
  if (parts.length === 1) return text; // no bold markers
  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <strong key={i} className="text-white font-semibold">{part}</strong>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </>
  );
}

// ── Markdown renderer for Gemini output ──────────────────────────────────
function AnalysisRenderer({ text }: { text: string }) {
  const lines = text.split("\n");
  return (
    <div className="space-y-1.5 text-sm leading-relaxed">
      {lines.map((line, i) => {
        if (line.startsWith("## "))
          return <h3 key={i} className="text-white font-semibold text-base mt-5 mb-1 first:mt-0">{line.slice(3)}</h3>;

        if (line.startsWith("### "))
          return <h4 key={i} className="text-slate-200 font-semibold mt-4 mb-1">{line.slice(4)}</h4>;

        if (line.trim() === "")
          return <div key={i} className="h-2" />;

        if (line.startsWith("* ") || line.startsWith("- "))
          return (
            <p key={i} className="text-slate-300 flex gap-2">
              <span className="text-blue-500 shrink-0 mt-0.5">•</span>
              <span>{renderInline(line.slice(2))}</span>
            </p>
          );

        const numMatch = line.match(/^(\d+)\. (.*)/);
        if (numMatch)
          return (
            <p key={i} className="text-slate-300 flex gap-2">
              <span className="text-blue-500 shrink-0 font-medium w-5">{numMatch[1]}.</span>
              <span>{renderInline(numMatch[2])}</span>
            </p>
          );

        return <p key={i} className="text-slate-300">{renderInline(line)}</p>;
      })}
    </div>
  );
}

export default function DashboardPage() {
  const { quotes, customers, loading } = useStore();

  // AI analysis state
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);

  async function runAnalysis() {
    setAnalyzing(true);
    setAnalysis(null);
    setAnalyzeError(null);
    try {
      const res = await fetch("/api/analyze", { method: "POST" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Request failed");
      setAnalysis(json.analysis);
    } catch (err) {
      setAnalyzeError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setAnalyzing(false);
    }
  }

  const thisMonth   = quotes.filter((q) => q.createdAt.startsWith(CURRENT_MONTH));
  const accepted    = thisMonth.filter((q) => q.status === "Accepted");
  const pending     = thisMonth.filter((q) => q.status === "Draft" || q.status === "Sent");
  const rejected    = thisMonth.filter((q) => q.status === "Rejected");
  const revenue     = accepted.reduce((s, q) => s + q.total, 0);
  const monthLabel  = new Date().toLocaleString("en-MY", { month: "long", year: "numeric" });

  const allAccepted     = quotes.filter((q) => q.status === "Accepted");
  const allPending      = quotes.filter((q) => q.status === "Sent" || q.status === "Draft");
  const totalRevenue    = allAccepted.reduce((s, q) => s + q.total, 0);
  const pendingPipeline = allPending.reduce((s, q) => s + q.total, 0);

  const stats = [
    {
      label: "Quotes This Month",
      value: thisMonth.length,
      sub: `Total created in ${monthLabel}`,
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
      ),
      accent: "text-blue-400", ring: "border-blue-600/20", bg: "bg-blue-600/10",
    },
    {
      label: "Closed (Accepted)",
      value: accepted.length,
      sub: fmt(revenue) + " this month",
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      accent: "text-emerald-400", ring: "border-emerald-600/20", bg: "bg-emerald-600/10",
    },
    {
      label: "Pending",
      value: pending.length,
      sub: "Draft or Sent — awaiting reply",
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      accent: "text-amber-400", ring: "border-amber-600/20", bg: "bg-amber-600/10",
    },
    {
      label: "Rejected",
      value: rejected.length,
      sub: "Quotes declined this month",
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      accent: "text-red-400", ring: "border-red-600/20", bg: "bg-red-600/10",
    },
  ];

  const recent = [...quotes]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 5);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Dashboard</h1>
          <p className="text-sm text-slate-500 mt-1">{monthLabel} overview</p>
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

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s) => (
          <div key={s.label} className={`bg-[#161b27] border ${s.ring} rounded-xl p-5`}>
            <div className={`w-9 h-9 rounded-lg ${s.bg} border ${s.ring} flex items-center justify-center ${s.accent} mb-3`}>
              {s.icon}
            </div>
            <p className="text-2xl font-bold text-white">{loading ? "—" : s.value}</p>
            <p className="text-sm font-medium text-slate-300 mt-0.5">{s.label}</p>
            <p className="text-xs text-slate-500 mt-1">{s.sub}</p>
          </div>
        ))}
      </div>

      {/* All-time summary strip */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: "Total Customers",    value: loading ? "—" : customers.length.toString() },
          { label: "All-time Revenue",   value: loading ? "—" : fmt(totalRevenue) },
          { label: "Pipeline Value",     value: loading ? "—" : fmt(pendingPipeline) },
        ].map((item) => (
          <div key={item.label} className="bg-[#161b27] border border-[#252d3d] rounded-xl px-5 py-4 flex items-center justify-between">
            <span className="text-sm text-slate-400">{item.label}</span>
            <span className="text-base font-semibold text-white">{item.value}</span>
          </div>
        ))}
      </div>

      {/* Recent Quotes */}
      <div className="bg-[#161b27] border border-[#252d3d] rounded-xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#252d3d]">
          <h2 className="text-sm font-semibold text-white">Recent Quotes</h2>
          <Link href="/quotes" className="text-xs text-blue-400 hover:text-blue-300 transition-colors">
            View all →
          </Link>
        </div>
        <div className="overflow-x-auto">
          {loading ? (
            <div className="py-10 text-center text-slate-500 text-sm">Loading…</div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#252d3d]">
                  <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Quote #</th>
                  <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Customer</th>
                  <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Date</th>
                  <th className="text-right text-xs font-medium text-slate-500 px-6 py-3">Amount</th>
                  <th className="text-left text-xs font-medium text-slate-500 px-6 py-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {recent.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-8 text-center text-slate-500 text-sm">No quotes yet.</td>
                  </tr>
                ) : (
                  recent.map((q, i) => (
                    <tr key={q.id} className={`hover:bg-[#1a2035] transition-colors ${i < recent.length - 1 ? "border-b border-[#1e2535]" : ""}`}>
                      <td className="px-6 py-3.5 font-mono text-xs text-slate-400">{q.quoteNumber}</td>
                      <td className="px-6 py-3.5 text-slate-200">{q.customerName}</td>
                      <td className="px-6 py-3.5 text-slate-400">{q.createdAt}</td>
                      <td className="px-6 py-3.5 text-right font-medium text-slate-200">{fmt(q.total)}</td>
                      <td className="px-6 py-3.5">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${statusColors[q.status]}`}>
                          {q.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* ── AI Analysis ───────────────────────────────────────────────────── */}
      <div className="bg-[#161b27] border border-[#252d3d] rounded-xl overflow-hidden">
        {/* Panel header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#252d3d]">
          <div className="flex items-center gap-2.5">
            <div className="w-6 h-6 rounded-md bg-violet-600/20 border border-violet-600/30 flex items-center justify-center">
              <svg className="w-3.5 h-3.5 text-violet-400" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
              </svg>
            </div>
            <h2 className="text-sm font-semibold text-white">AI Business Analysis</h2>
            <span className="text-xs text-slate-500 bg-[#1e2535] px-2 py-0.5 rounded-full">Gemini 2.5 Flash</span>
          </div>
          <button
            onClick={runAnalysis}
            disabled={analyzing}
            className="flex items-center gap-2 bg-violet-700 hover:bg-violet-600 disabled:bg-violet-900/50 disabled:cursor-not-allowed text-white text-xs font-medium px-3.5 py-2 rounded-lg transition-colors"
          >
            {analyzing ? (
              <>
                <svg className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                </svg>
                Analysing…
              </>
            ) : (
              <>
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
                </svg>
                {analysis ? "Re-analyse" : "Run Analysis"}
              </>
            )}
          </button>
        </div>

        {/* Panel body */}
        <div className="px-6 py-5">
          {!analysis && !analyzing && !analyzeError && (
            <div className="flex flex-col items-center justify-center py-10 text-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-violet-600/10 border border-violet-600/20 flex items-center justify-center">
                <svg className="w-6 h-6 text-violet-400" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456z" />
                </svg>
              </div>
              <div>
                <p className="text-slate-300 text-sm font-medium">Analyse your business data with AI</p>
                <p className="text-slate-500 text-xs mt-1">
                  Gemini will read your quotes, customers, and pipeline to give you actionable insights.
                </p>
              </div>
            </div>
          )}

          {analyzing && (
            <div className="flex flex-col items-center justify-center py-12 gap-4">
              <div className="relative w-10 h-10">
                <div className="absolute inset-0 rounded-full border-2 border-violet-600/20" />
                <div className="absolute inset-0 rounded-full border-2 border-t-violet-500 animate-spin" />
              </div>
              <div className="text-center">
                <p className="text-slate-300 text-sm font-medium">Analysing your data…</p>
                <p className="text-slate-500 text-xs mt-1">Reading quotes, customers, and pipeline</p>
              </div>
            </div>
          )}

          {analyzeError && (
            <div className="flex items-start gap-3 p-4 bg-red-900/20 border border-red-700/40 rounded-lg">
              <svg className="w-5 h-5 text-red-400 shrink-0 mt-0.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
              </svg>
              <div>
                <p className="text-red-300 text-sm font-medium">Analysis failed</p>
                <p className="text-red-400/70 text-xs mt-1">{analyzeError}</p>
                <button onClick={runAnalysis} className="text-xs text-red-300 hover:text-red-200 mt-2 underline">
                  Try again
                </button>
              </div>
            </div>
          )}

          {analysis && !analyzing && (
            <div>
              <AnalysisRenderer text={analysis} />
              <p className="text-xs text-slate-600 mt-6 pt-4 border-t border-[#1e2535]">
                Generated by Gemini 2.5 Flash · Based on live data from Supabase · {new Date().toLocaleString("en-MY")}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
