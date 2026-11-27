import { NextResponse } from "next/server";
import { makeId, notifyTelegram, rateLimited, saveRecord, str } from "@/lib/server";

export const runtime = "nodejs";

/** Сообщения со страницы контактов и подписка на дроп. */
export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
  if (rateLimited(ip)) return NextResponse.json({ error: "Слишком много попыток" }, { status: 429 });
  let b: Record<string, unknown>;
  try {
    b = await req.json();
  } catch {
    return NextResponse.json({ error: "Некорректный запрос" }, { status: 400 });
  }
  if (str(b.website)) return NextResponse.json({ ok: true }); // ловушка для ботов

  const kind = b.kind === "drop" ? "drop" : "message";
  const msg = { name: str(b.name, 80), contact: str(b.contact, 120), text: str(b.text, 2000) };
  if (!msg.contact || (kind === "message" && !msg.text)) return NextResponse.json({ error: "Заполните контакт и сообщение" }, { status: 400 });

  const id = makeId(kind === "drop" ? "DR" : "MSG");
  await saveRecord("messages", id, { id, kind, createdAt: new Date().toISOString(), ...msg });
  await notifyTelegram(kind === "drop" ? `🔔 Подписка на дроп: ${msg.contact}` : `✉️ ${msg.name} (${msg.contact}):\n${msg.text}`);
  return NextResponse.json({ ok: true, id });
}
