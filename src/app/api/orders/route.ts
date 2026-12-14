import { NextResponse } from "next/server";
import { PRODUCTS } from "@/lib/data";
import { priceOf, rub, sanitizeConfig } from "@/lib/pricing";
import { applyGift, checkPromo } from "@/lib/advent";
import { makeId, notifyTelegram, rateLimited, saveRecord, str } from "@/lib/server";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
  if (rateLimited(ip)) return NextResponse.json({ error: "Слишком много попыток, попробуйте через минуту" }, { status: 429 });

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Некорректный запрос" }, { status: 400 });
  }

  const c = (body.customer ?? {}) as Record<string, unknown>;
  const customer = {
    name: str(c.name, 80),
    contact: str(c.contact, 80),
    email: str(c.email, 120),
    delivery: ["cdek", "post", "pickup"].includes(str(c.delivery)) ? str(c.delivery) : "cdek",
    address: str(c.address, 240),
    comment: str(c.comment, 1000),
  };
  if (!customer.name || !customer.contact) return NextResponse.json({ error: "Укажите имя и контакт" }, { status: 400 });

  // цены пересчитываем на сервере — клиенту не доверяем
  const raw = Array.isArray(body.items) ? body.items.slice(0, 20) : [];
  const items = [];
  for (const it of raw as Record<string, unknown>[]) {
    const qty = Math.max(1, Math.min(9, Number(it.qty) || 1));
    if (it.kind === "product") {
      const p = PRODUCTS.find((x) => x.slug === it.slug);
      if (!p) continue;
      items.push({ kind: "product", slug: p.slug, title: p.name, qty, price: p.price, config: p.config });
    } else {
      const cfg = sanitizeConfig(it.config);
      if (!cfg) continue;
      items.push({ kind: "custom", title: "Свой блокнот", qty, price: priceOf(cfg), config: cfg });
    }
  }
  if (!items.length) return NextResponse.json({ error: "Корзина пуста" }, { status: 400 });

  const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);

  // промокод из адвент-календаря: проверяем дату и пересчитываем сумму сами
  let promo: { code: string; title: string; discount: number } | null = null;
  const rawPromo = str(body.promo, 24);
  if (rawPromo) {
    const chk = checkPromo(rawPromo);
    if (!chk.ok) return NextResponse.json({ error: chk.reason }, { status: 400 });
    const { discount } = applyGift(subtotal, chk.gift);
    promo = { code: chk.gift.code, title: chk.gift.title, discount };
  }
  const total = subtotal - (promo?.discount ?? 0);

  const id = makeId("ZJ");
  const order = { id, createdAt: new Date().toISOString(), status: "new", customer, items, subtotal, promo, total };

  await saveRecord("orders", id, order);
  await notifyTelegram(
    [
      `🐞 Новый заказ ${id} — ${rub(total)}`,
      `${customer.name} · ${customer.contact}${customer.email ? " · " + customer.email : ""}`,
      `Доставка: ${customer.delivery} ${customer.address}`,
      ...items.map(
        (i) =>
          `• ${i.title} ×${i.qty} — ${rub(i.price * i.qty)} [${i.config.format}/${i.config.leather}/${i.config.color}/${i.config.paper}/шнур ${i.config.cord}${i.config.pockets?.length ? `, кармашки: ${i.config.pockets.join("/")}` : ""}${i.config.initials ? "/" + i.config.initials : ""}${i.config.charms.length ? "/шармы: " + i.config.charms.join(",") : ""}]${i.config.charmNote ? `\n   ✨ другие шармы (с фото): ${i.config.charmNote}` : ""}`,
      ),
      promo ? `🗝 Адвент: ${promo.code} — ${promo.title}${promo.discount ? ` (−${rub(promo.discount)})` : " — положить в коробку"}` : "",
      customer.comment ? `Комментарий: ${customer.comment}` : "",
    ]
      .filter(Boolean)
      .join("\n"),
  );

  return NextResponse.json({ ok: true, id });
}
