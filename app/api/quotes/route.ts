import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase-server";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { customerId, customerName, status, total, notes, items } = body;

  if (!customerName || !items?.length) {
    return NextResponse.json({ error: "customerName and items are required" }, { status: 400 });
  }

  const { count } = await supabaseServer
    .from("quotes")
    .select("*", { count: "exact", head: true });
  const nextNum = (count ?? 0) + 1;
  const quoteNumber = `QT-${new Date().getFullYear()}-${String(nextNum).padStart(3, "0")}`;

  const { data: quoteRow, error: quoteErr } = await supabaseServer
    .from("quotes")
    .insert({
      quote_number: quoteNumber,
      customer_id: customerId ?? null,
      customer_name: customerName,
      status,
      total,
      notes: notes ?? null,
    })
    .select()
    .single();
  if (quoteErr) return NextResponse.json({ error: quoteErr.message }, { status: 500 });

  const { error: itemsErr } = await supabaseServer.from("quote_items").insert(
    items.map((item: { description: string; qty: number; unitPrice: number }) => ({
      quote_id: quoteRow.id,
      description: item.description,
      qty: item.qty,
      unit_price: item.unitPrice,
    }))
  );
  if (itemsErr) return NextResponse.json({ error: itemsErr.message }, { status: 500 });

  const { data: full, error: fullErr } = await supabaseServer
    .from("quotes")
    .select("*, quote_items(*)")
    .eq("id", quoteRow.id)
    .single();
  if (fullErr) return NextResponse.json({ error: fullErr.message }, { status: 500 });

  return NextResponse.json(full);
}
