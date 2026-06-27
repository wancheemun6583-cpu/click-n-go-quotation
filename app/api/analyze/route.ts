import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { GoogleGenerativeAI } from "@google/generative-ai";

// Server-side Supabase client (uses same anon key — data is not sensitive here)
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export async function POST() {
  try {
    // Fetch all data in parallel
    const [{ data: customers }, { data: quotes }] = await Promise.all([
      supabase.from("customers").select("*"),
      supabase.from("quotes").select("*, quote_items(*)").order("created_at", { ascending: false }),
    ]);

    const c = customers ?? [];
    const q = quotes ?? [];

    // ── Compute metrics ────────────────────────────────────────────────────
    const byStatus = {
      Draft:    q.filter((r) => r.status === "Draft").length,
      Sent:     q.filter((r) => r.status === "Sent").length,
      Accepted: q.filter((r) => r.status === "Accepted").length,
      Rejected: q.filter((r) => r.status === "Rejected").length,
    };

    const acceptedRevenue = q
      .filter((r) => r.status === "Accepted")
      .reduce((s, r) => s + Number(r.total), 0);

    const pendingValue = q
      .filter((r) => r.status === "Sent" || r.status === "Draft")
      .reduce((s, r) => s + Number(r.total), 0);

    const acceptanceRate =
      q.length > 0
        ? ((byStatus.Accepted / q.length) * 100).toFixed(1)
        : "0";

    // Top customers by total quote value
    const custMap: Record<string, { name: string; total: number; quotes: number; accepted: number }> = {};
    q.forEach((r) => {
      if (!custMap[r.customer_id]) {
        custMap[r.customer_id] = { name: r.customer_name, total: 0, quotes: 0, accepted: 0 };
      }
      custMap[r.customer_id].total += Number(r.total);
      custMap[r.customer_id].quotes += 1;
      if (r.status === "Accepted") custMap[r.customer_id].accepted += 1;
    });
    const topCustomers = Object.values(custMap)
      .sort((a, b) => b.total - a.total)
      .slice(0, 5);

    // Most common items quoted
    const itemCount: Record<string, number> = {};
    q.forEach((r) => {
      (r.quote_items ?? []).forEach((item: { description: string }) => {
        const key = item.description.trim();
        itemCount[key] = (itemCount[key] ?? 0) + 1;
      });
    });
    const topItems = Object.entries(itemCount)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    // Monthly quote volume (last 3 months)
    const monthlyMap: Record<string, number> = {};
    q.forEach((r) => {
      const month = r.created_at.slice(0, 7);
      monthlyMap[month] = (monthlyMap[month] ?? 0) + 1;
    });
    const monthlyTrend = Object.entries(monthlyMap)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-3)
      .map(([month, count]) => `${month}: ${count} quote(s)`)
      .join(", ");

    // Customers with no accepted quotes
    const inactiveCustomers = c.filter(
      (cust) =>
        !q.some(
          (r) => r.customer_id === cust.id && r.status === "Accepted"
        )
    ).length;

    // ── Build Gemini prompt ────────────────────────────────────────────────
    const prompt = `You are a sharp business analyst for a Malaysian ecommerce/trading SME that uses a quotation management system. Analyse this data snapshot and deliver concise, actionable intelligence.

── METRICS SNAPSHOT ──
Total customers: ${c.length}
Total quotes all-time: ${q.length}
  • Draft:    ${byStatus.Draft}
  • Sent (awaiting reply): ${byStatus.Sent}
  • Accepted: ${byStatus.Accepted}
  • Rejected: ${byStatus.Rejected}
Overall acceptance rate: ${acceptanceRate}%
Confirmed revenue (Accepted): RM ${acceptedRevenue.toLocaleString("en-MY", { minimumFractionDigits: 2 })}
Pending pipeline value: RM ${pendingValue.toLocaleString("en-MY", { minimumFractionDigits: 2 })}
Customers with zero accepted quotes: ${inactiveCustomers}
Monthly quote volume (recent): ${monthlyTrend || "insufficient data"}

── TOP 5 CUSTOMERS BY QUOTE VALUE ──
${topCustomers.map((c, i) => `${i + 1}. ${c.name} — RM ${c.total.toLocaleString("en-MY", { minimumFractionDigits: 2 })} across ${c.quotes} quote(s), ${c.accepted} accepted`).join("\n")}

── TOP QUOTED ITEMS ──
${topItems.length > 0 ? topItems.map(([desc, cnt], i) => `${i + 1}. "${desc}" — quoted ${cnt}x`).join("\n") : "No item data yet"}

── YOUR TASK ──
Write a business intelligence report with EXACTLY these four sections. Use the actual numbers. Be direct — no filler.

## Performance Summary
2–3 sentences on overall health. Mention acceptance rate and pipeline.

## Key Insights
3 bullet points. Each must reference a specific number from the data.

## Action Items
3 concrete things the sales team should do THIS WEEK. Be specific (e.g. "Follow up on the X Sent quotes worth RM Y").

## Watch List
1–2 risks or opportunities worth monitoring. Reference specific customers or patterns if visible in the data.`;

    // ── Call Gemini ────────────────────────────────────────────────────────
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
    const result = await model.generateContent(prompt);
    const analysis = result.response.text();

    return NextResponse.json({ analysis, metrics: { acceptanceRate, acceptedRevenue, pendingValue, byStatus } });
  } catch (err) {
    console.error("[/api/analyze]", err);
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
