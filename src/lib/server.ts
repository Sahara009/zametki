import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

/**
 * Простое хранилище заявок на диске (data/orders, data/messages) + уведомление в Telegram.
 * Для продакшена на serverless-хостинге замените запись в файл на БД (Postgres/Prisma и т. п.).
 */
export async function saveRecord(kind: "orders" | "messages", id: string, data: unknown) {
  const dir = path.join(process.cwd(), "data", kind);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, `${id}.json`), JSON.stringify(data, null, 2), "utf8");
}

export async function notifyTelegram(text: string) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chat = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chat) return;
  try {
    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ chat_id: chat, text, disable_web_page_preview: true }),
    });
  } catch (e) {
    console.error("telegram notify failed", e);
  }
}

export function makeId(prefix: string) {
  const d = new Date();
  const ymd = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  return `${prefix}-${ymd}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
}

export const str = (v: unknown, max = 200) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Примитивный лимит частоты по IP (в памяти процесса). */
const hits = new Map<string, number[]>();
export function rateLimited(ip: string, limit = 5, windowMs = 60_000) {
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < windowMs);
  list.push(now);
  hits.set(ip, list);
  return list.length > limit;
}
