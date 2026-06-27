import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase-server";

export async function GET() {
  const { data, error } = await supabaseServer
    .from("products")
    .select("*")
    .order("name", { ascending: true });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function POST(req: NextRequest) {
  try {
    const { name, price, unit } = await req.json();
    if (!name || price == null) {
      return NextResponse.json({ error: "name and price are required" }, { status: 400 });
    }
    const { data, error } = await supabaseServer
      .from("products")
      .insert({ name: name.trim(), price: Number(price), unit: unit?.trim() || "unit" })
      .select()
      .single();
    if (error) throw error;
    return NextResponse.json(data);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
