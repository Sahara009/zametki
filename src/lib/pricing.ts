import {
  CHARMS,
  CORDS,
  EMBOSS_PRICE,
  FORMATS,
  LEATHERS,
  MAX_CHARMS,
  PAPERS,
  POCKETS,
  MAX_POCKETS,
  COLORS,
  byId,
  type NotebookConfig,
} from "./data";

/** Общая формула цены — одна и та же на клиенте и на сервере. */
export function priceOf(c: NotebookConfig): number {
  const f = byId(FORMATS, c.format)?.basePrice ?? 0;
  const l = LEATHERS.find((x) => x.id === c.leather)?.priceDelta ?? 0;
  const p = byId(PAPERS, c.paper)?.priceDelta ?? 0;
  const cl = byId(CORDS, c.cord)?.priceDelta ?? 0;
  const e = c.initials.trim() ? EMBOSS_PRICE : 0;
  const ch = c.charms.reduce((s, id) => s + (CHARMS.find((x) => x.id === id)?.price ?? 0), 0);
  const pk = (c.pockets ?? []).reduce((s, id) => s + (POCKETS.find((x) => x.id === id)?.price ?? 0), 0);
  return f + l + p + cl + e + ch + pk;
}

/** Нормализует и проверяет конфиг, пришедший от клиента. Возвращает null, если он невалиден. */
export function sanitizeConfig(raw: unknown): NotebookConfig | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const str = (v: unknown) => (typeof v === "string" ? v : "");
  const cfg: NotebookConfig = {
    format: str(r.format),
    leather: str(r.leather) as NotebookConfig["leather"],
    color: str(r.color),
    paper: str(r.paper),
    // старые черновики без шнура получают шнур по умолчанию
    cord: byId(CORDS, str(r.cord)) ? str(r.cord) : CORDS[1].id,
    initials: str(r.initials).replace(/[^\p{L}\p{N}.&]/gu, "").slice(0, 3).toUpperCase(),
    charms: Array.isArray(r.charms)
      ? (r.charms.filter((x) => CHARMS.some((c) => c.id === x)).slice(0, MAX_CHARMS) as NotebookConfig["charms"])
      : [],
    charmNote: str(r.charmNote).replace(/\s+/g, " ").trim().slice(0, 300),
    pockets: Array.isArray(r.pockets)
      ? [...new Set(r.pockets.filter((x): x is string => typeof x === "string" && POCKETS.some((p) => p.id === x)))].slice(0, MAX_POCKETS)
      : [],
  };
  const ok =
    byId(FORMATS, cfg.format) &&
    LEATHERS.some((l) => l.id === cfg.leather) &&
    byId(COLORS, cfg.color) &&
    byId(PAPERS, cfg.paper);
  return ok ? cfg : null;
}

export const rub = (n: number) =>
  new Intl.NumberFormat("ru-RU", { style: "currency", currency: "RUB", maximumFractionDigits: 0 }).format(n);
