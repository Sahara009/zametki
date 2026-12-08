/**
 * Адвент-календарь: сезонная секция на главной.
 *
 * Каждый день декабря открывается одно окошко-ящичек, в нём подарок с промокодом.
 * Промокод вписывается в письмо-заказ, сервер (/api/orders) сам проверяет его и пересчитывает сумму.
 *
 * ВНИМАНИЕ: подарки и коды ниже — ЗАГЛУШКИ. Насте нужно прислать свой список (по одному на день),
 * его нужно вписать в GIFTS. Даты сезона — в ADVENT.
 *
 * Про безопасность: список кодов попадает в код страницы, и любой может его подсмотреть.
 * Поэтому сервер принимает код только начиная с его дня и не позже ADVENT.validUntil —
 * «будущий» код раньше времени не сработает.
 */

export type GiftKind = "percent" | "fixed" | "gift";

export interface Gift {
  day: number;
  kind: GiftKind;
  /** % для percent, ₽ для fixed */
  value?: number;
  /** коротко, крупно на билетике */
  title: string;
  /** пояснение от руки */
  note: string;
  code: string;
  /** картинка из брендбука на билетике */
  art: "ladybug" | "ring" | "spiral" | "stamp" | "dots" | "key" | "writer";
}

export const ADVENT = {
  /** год и месяц календаря (месяц 1–12) */
  year: 2026,
  month: 12,
  /** сколько окошек */
  days: 31,
  /** с какого и по какое число секция видна на сайте (по Москве) */
  showFrom: "2026-11-25",
  showUntil: "2027-01-08",
  /** до какого дня включительно действуют все коды */
  validUntil: "2027-01-10",
  tz: "Europe/Moscow",
};

const W = [
  "SNEG", "ELKA", "KLUCH", "SVECHA", "VAREZHKI", "GLINTVEIN", "ZVEZDA", "MANDARIN", "PECHENIE", "SHARF",
  "KOROVKA", "IZMOROZ", "KAKAO", "OTKRYTKA", "LENTA", "SANKI", "IGRUSHKA", "PLED", "KORICA", "FONAR",
  "ZIMA", "SUGROB", "ZVON", "PODAROK", "CHUDO", "BUBENCHIK", "OKNO", "PRYANIK", "GIRLYANDA", "POLNOCH", "ZAMETKI",
];
const code = (day: number) => `ZJ${String(day).padStart(2, "0")}-${W[day - 1]}`;

/** Подарки по дням. Повторяющиеся — нормально, главное, чтобы Настя была готова их выполнить. */
const RAW: Omit<Gift, "code">[] = [
  { day: 1, kind: "percent", value: 5, title: "−5% на весь заказ", note: "для разгона — до 10 января", art: "ladybug" },
  { day: 2, kind: "gift", title: "Шарм в подарок", note: "любой из коллекции — повесим на шнур", art: "ring" },
  { day: 3, kind: "fixed", value: 300, title: "−300 ₽", note: "на любой блокнот", art: "stamp" },
  { day: 4, kind: "gift", title: "Тиснение инициалов", note: "бесплатно — три буквы на обложке", art: "writer" },
  { day: 5, kind: "gift", title: "Открытка от руки", note: "напишем ваше пожелание тому, кому дарите", art: "dots" },
  { day: 6, kind: "percent", value: 7, title: "−7% на заказ", note: "в честь первой недели", art: "key" },
  { day: 7, kind: "gift", title: "Кармашек в подарок", note: "любой — на молнии, для карточек или крафт", art: "spiral" },
  { day: 8, kind: "gift", title: "Набор наклеек", note: "положим в коробку", art: "ladybug" },
  { day: 9, kind: "fixed", value: 400, title: "−400 ₽", note: "на блокнот из конструктора", art: "ring" },
  { day: 10, kind: "gift", title: "Бесплатная доставка", note: "СДЭК по России", art: "stamp" },
  { day: 11, kind: "percent", value: 5, title: "−5% на заказ", note: "маленький, но приятный", art: "dots" },
  { day: 12, kind: "gift", title: "Второй шарм в подарок", note: "если в заказе уже есть один", art: "ring" },
  { day: 13, kind: "gift", title: "Шнур другого цвета", note: "вложим второй шнур на смену", art: "spiral" },
  { day: 14, kind: "percent", value: 10, title: "−10% на заказ", note: "середина месяца — время подарков", art: "key" },
  { day: 15, kind: "gift", title: "Лесная коробка", note: "упакуем в коробку с иллюстрацией", art: "writer" },
  { day: 16, kind: "fixed", value: 300, title: "−300 ₽", note: "на любой блокнот", art: "stamp" },
  { day: 17, kind: "gift", title: "Тиснение инициалов", note: "бесплатно — три буквы на обложке", art: "writer" },
  { day: 18, kind: "gift", title: "Шарм в подарок", note: "любой из коллекции", art: "ring" },
  { day: 19, kind: "percent", value: 7, title: "−7% на заказ", note: "до 10 января", art: "ladybug" },
  { day: 20, kind: "gift", title: "Открытка от руки", note: "с вашим пожеланием", art: "dots" },
  { day: 21, kind: "gift", title: "Кармашек в подарок", note: "любой на выбор", art: "spiral" },
  { day: 22, kind: "fixed", value: 500, title: "−500 ₽", note: "на любой заказ", art: "stamp" },
  { day: 23, kind: "gift", title: "Бесплатная доставка", note: "СДЭК по России", art: "key" },
  { day: 24, kind: "percent", value: 10, title: "−10% на заказ", note: "в сочельник — чуть щедрее", art: "ladybug" },
  { day: 25, kind: "gift", title: "Набор наклеек", note: "и маленький секрет в коробке", art: "dots" },
  { day: 26, kind: "gift", title: "Шарм в подарок", note: "любой из коллекции", art: "ring" },
  { day: 27, kind: "fixed", value: 400, title: "−400 ₽", note: "на любой блокнот", art: "stamp" },
  { day: 28, kind: "gift", title: "Тиснение инициалов", note: "бесплатно", art: "writer" },
  { day: 29, kind: "percent", value: 7, title: "−7% на заказ", note: "почти Новый год", art: "spiral" },
  { day: 30, kind: "gift", title: "Бесплатная доставка", note: "СДЭК по России", art: "key" },
  { day: 31, kind: "percent", value: 15, title: "−15% на заказ", note: "главный ключик года", art: "ladybug" },
];

export const GIFTS: Gift[] = RAW.map((g) => ({ ...g, code: code(g.day) }));

export const ART: Record<Gift["art"], string> = {
  ladybug: "/brand/ladybug.svg",
  ring: "/brand/ill-ring.svg",
  spiral: "/brand/spiral.svg",
  stamp: "/brand/logo-stamp.svg",
  dots: "/brand/ill-dots.svg",
  key: "/brand/key.svg",
  writer: "/brand/ill-writer.svg",
};

/* ── даты по Москве ── */

/** «ГГГГ-ММ-ДД» сегодняшнего дня в часовом поясе календаря */
export function todayKey(now: Date = new Date()): string {
  // en-CA даёт ровно ГГГГ-ММ-ДД
  return new Intl.DateTimeFormat("en-CA", { timeZone: ADVENT.tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}
const keyOf = (day: number) => `${ADVENT.year}-${String(ADVENT.month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

export function isSeason(now: Date = new Date()): boolean {
  const t = todayKey(now);
  return t >= ADVENT.showFrom && t <= ADVENT.showUntil;
}

/** номер сегодняшнего окошка или 0, если сегодня окошек нет (до или после месяца) */
export function todayDay(now: Date = new Date()): number {
  const t = todayKey(now);
  for (let d = 1; d <= ADVENT.days; d++) if (keyOf(d) === t) return d;
  return 0;
}

/** календарь уже начался? (для дней «до» — все окошки будущие, «после» — все прошедшие) */
export function phase(now: Date = new Date()): "before" | "during" | "after" {
  const t = todayKey(now);
  if (t < keyOf(1)) return "before";
  if (t > keyOf(ADVENT.days)) return "after";
  return "during";
}

export const dayLabel = (day: number) =>
  new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long", timeZone: "UTC" }).format(
    new Date(Date.UTC(ADVENT.year, ADVENT.month - 1, day)),
  );

/* ── промокоды ── */

export const normCode = (c: string) => c.trim().toUpperCase().replace(/\s+/g, "");
export const giftByCode = (c: string) => GIFTS.find((g) => g.code === normCode(c));

export type PromoCheck = { ok: true; gift: Gift } | { ok: false; reason: string };

export function checkPromo(raw: string, now: Date = new Date()): PromoCheck {
  const gift = giftByCode(raw);
  if (!gift) return { ok: false, reason: "Такого ключика у нас нет — проверьте промокод" };
  const t = todayKey(now);
  if (t < keyOf(gift.day)) return { ok: false, reason: "Этот ключик ещё не открылся" };
  if (t > ADVENT.validUntil) return { ok: false, reason: "Срок промокода закончился" };
  return { ok: true, gift };
}

/** сумма со скидкой; подарки-«вещи» сумму не меняют — Настя добавит их в заказ */
export function applyGift(total: number, gift: Gift): { total: number; discount: number } {
  let discount = 0;
  if (gift.kind === "percent") discount = Math.round((total * (gift.value ?? 0)) / 100);
  if (gift.kind === "fixed") discount = Math.min(total, gift.value ?? 0);
  return { total: total - discount, discount };
}

export const validUntilLabel = () =>
  new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(ADVENT.validUntil + "T12:00:00Z"));

/* ── что уже открыто (в браузере) ── */
export const OPENED_KEY = `zj-advent-${ADVENT.year}`;
export const PROMO_KEY = "zj-promo";
