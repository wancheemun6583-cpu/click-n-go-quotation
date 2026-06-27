import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase-server";

export async function POST(req: NextRequest) {
  const { company, contact, email, phone } = await req.json();
  if (!company || !contact || !email) {
    return NextResponse.json({ error: "company, contact, email are required" }, { status: 400 });
  }
  const { data, error } = await supabaseServer
    .from("customers")
    .insert({ company, contact, email, phone: phone || null })
    .select()
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}
