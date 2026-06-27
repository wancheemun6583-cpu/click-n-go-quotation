import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase-server";

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN!;

async function sendMessage(chatId: number, text: string) {
  await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text, parse_mode: "HTML" }),
  });
}

function formatRM(amount: number) {
  return `RM ${amount.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",")}`;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const message = body?.message;

    // Ignore non-text messages
    if (!message?.text) return NextResponse.json({ ok: true });

    const chatId: number = message.chat.id;
    const text: string = message.text.trim();
    const from = message.from ?? {};
    const senderName = [from.first_name, from.last_name].filter(Boolean).join(" ") || "Telegram Customer";

    // Help command
    if (text === "/start" || text === "/help") {
      await sendMessage(
        chatId,
        "👋 <b>Welcome to Click N GO Order Bot</b>\n\nTo place an order, send:\n<code>Product Name Quantity</code>\n\nExample:\n<code>iPhone 15 Pro 2</code>\n<code>Samsung TV 1</code>"
      );
      return NextResponse.json({ ok: true });
    }

    // Parse: last token = quantity, rest = product name
    const tokens = text.split(/\s+/);
    const lastToken = tokens[tokens.length - 1];
    const qty = parseFloat(lastToken);

    if (tokens.length < 2 || isNaN(qty) || qty <= 0 || !Number.isInteger(qty)) {
      await sendMessage(
        chatId,
        "❓ Please send your order like this:\n<code>Product Name Quantity</code>\n\nExample: <code>iPhone 15 Pro 2</code>"
      );
      return NextResponse.json({ ok: true });
    }

    const productName = tokens.slice(0, -1).join(" ");

    // Look up product (case-insensitive)
    const { data: product, error: productErr } = await supabaseServer
      .from("products")
      .select("*")
      .ilike("name", productName)
      .maybeSingle();

    if (productErr) throw productErr;

    if (!product) {
      await sendMessage(
        chatId,
        `❌ <b>Product not found</b>\n\n"${productName}" is not in our catalog.\nPlease contact customer service.`
      );
      return NextResponse.json({ ok: true });
    }

    const total = Number(product.price) * qty;

    // Generate quote number
    const { count } = await supabaseServer
      .from("quotes")
      .select("*", { count: "exact", head: true });
    const nextNum = (count ?? 0) + 1;
    const quoteNumber = `QT-${new Date().getFullYear()}-${String(nextNum).padStart(3, "0")}`;

    // Save quote
    const { data: quote, error: quoteErr } = await supabaseServer
      .from("quotes")
      .insert({
        quote_number: quoteNumber,
        customer_name: senderName,
        status: "Draft",
        total,
        notes: `Telegram order — @${from.username || "unknown"} (ID: ${from.id})`,
      })
      .select()
      .single();

    if (quoteErr) throw quoteErr;

    // Save quote item
    const { error: itemErr } = await supabaseServer.from("quote_items").insert({
      quote_id: quote.id,
      description: product.name,
      qty,
      unit_price: Number(product.price),
    });

    if (itemErr) throw itemErr;

    // Reply with clean quote
    const reply =
      `📋 <b>Quote ${quoteNumber}</b>\n` +
      `━━━━━━━━━━━━━━━━━━\n` +
      `📦 Product:    ${product.name}\n` +
      `🔢 Qty:        ${qty} ${product.unit}\n` +
      `💰 Unit Price: ${formatRM(Number(product.price))}\n` +
      `━━━━━━━━━━━━━━━━━━\n` +
      `💵 <b>Total: ${formatRM(total)}</b>\n\n` +
      `✅ Order received! We'll contact you soon.`;

    await sendMessage(chatId, reply);

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[telegram webhook]", err);
    return NextResponse.json({ ok: true }); // always 200 to Telegram
  }
}
