import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase-server";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { company, contact, email, phone } = body;
    if (!company || !contact || !email) {
      return NextResponse.json({ error: "company, contact, email are required" }, { status: 400 });
    }
    const { data, error } = await supabaseServer
      .from("customers")
      .insert({ company, contact, email, phone: phone || null })
      .select()
      .single();
    if (error) throw error;
    return NextResponse.json(data);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
