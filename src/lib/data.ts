/**
 * Каталог и опции конструктора.
 * ВНИМАНИЕ: названия, цены и остатки — ЗАГЛУШКИ для разработки.
 * Замените реальными данными (позже — из БД/админки), структура останется той же.
 */

export type TextureId = "croc" | "smooth" | "pebble" | "suede" | "crazy";

export interface Leather {
  id: TextureId;
  name: string;
  note: string;
  priceDelta: number;
}

export interface LeatherColor {
  id: string;
  name: string;
  hex: string;
  /** цвет нитки/края — подбирается к коже */
  thread: string;
}

export interface Format {
  id: string;
  name: string;
  size: string;
  /** пропорции обложки (ширина / высота) для рендера */
  ratio: number;
  basePrice: number;
}

export interface Option {
  id: string;
  name: string;
  note?: string;
  priceDelta: number;
}

export interface Charm {
  id: CharmId;
  name: string;
  price: number;
}

export type CharmId = "ladybug" | "spiral" | "moon" | "key" | "cherry" | "star" | "leaf" | "bead";

export const LEATHERS: Leather[] = [
  { id: "croc", name: "Тиснение «крокодил»", note: "рельеф из нашего паттерна", priceDelta: 900 },
  { id: "smooth", name: "Гладкая", note: "со временем темнеет и набирает патину", priceDelta: 0 },
  { id: "pebble", name: "Флотер", note: "мягкое зерно, не боится царапин", priceDelta: 400 },
  { id: "suede", name: "Замша", note: "бархатистая, тёплая на ощупь", priceDelta: 300 },
  { id: "crazy", name: "Crazy Horse", note: "вощёная, светлеет на сгибах", priceDelta: 700 },
];

export const COLORS: LeatherColor[] = [
  { id: "burgundy", name: "Бордо", hex: "#660c23", thread: "#eda7b1" },
  { id: "olive", name: "Олива", hex: "#7f6d08", thread: "#fafad4" },
  { id: "pink", name: "Пудровая роза", hex: "#d98a99", thread: "#660c23" },
  { id: "black", name: "Чёрная", hex: "#232220", thread: "#a89000" },
  { id: "cognac", name: "Коньяк", hex: "#8a4a22", thread: "#fafad4" },
  { id: "cream", name: "Сливочная", hex: "#e8e1bd", thread: "#660c23" },
];

export const FORMATS: Format[] = [
  { id: "a6", name: "Карманный A6", size: "105 × 148 мм", ratio: 0.71, basePrice: 3200 },
  { id: "b6", name: "B6", size: "125 × 176 мм", ratio: 0.71, basePrice: 3900 },
  { id: "a5", name: "A5", size: "148 × 210 мм", ratio: 0.705, basePrice: 4600 },
  { id: "travel", name: "Тревел", size: "110 × 210 мм", ratio: 0.52, basePrice: 4200 },
];

export const PAPERS: Option[] = [
  { id: "dot", name: "Точка", note: "для списков и скетчей", priceDelta: 0 },
  { id: "line", name: "Линейка", priceDelta: 0 },
  { id: "blank", name: "Чистые листы", priceDelta: 0 },
  { id: "kraft", name: "Крафт + чистые", note: "для вклеек и гербария", priceDelta: 350 },
];

/**
 * У Насти одна застёжка — длинный шнур-обмотка, на нём же висят шармы.
 * В конструкторе выбирается только цвет шнура. ЗАГЛУШКА: замените реальными цветами шнуров.
 */
export interface Cord {
  id: string;
  name: string;
  hex: string;
  priceDelta: number;
}
export const CORDS: Cord[] = [
  { id: "burgundy", name: "Бордо", hex: "#5a0a1f", priceDelta: 0 },
  { id: "pink", name: "Розовый", hex: "#e29aa8", priceDelta: 0 },
  { id: "black", name: "Чёрный", hex: "#1c1b19", priceDelta: 0 },
  { id: "cognac", name: "Коньяк", hex: "#8a4a22", priceDelta: 0 },
  { id: "cream", name: "Сливочный", hex: "#efe6c4", priceDelta: 0 },
  { id: "olive", name: "Олива", hex: "#7f6d08", priceDelta: 0 },
];

export const CHARMS: Charm[] = [
  { id: "ladybug", name: "Коровка", price: 450 },
  { id: "spiral", name: "Спираль", price: 350 },
  { id: "moon", name: "Месяц", price: 400 },
  { id: "key", name: "Ключик", price: 450 },
  { id: "cherry", name: "Вишенки", price: 400 },
  { id: "star", name: "Звезда", price: 350 },
  { id: "leaf", name: "Листик", price: 350 },
  { id: "bead", name: "Бусина-буква", price: 300 },
];

export const MAX_CHARMS = 5;

/**
 * Остальные шармы — не по отдельности, а одной общей фотографией (как в сторис),
 * чтобы было видно, какого они размера относительно друг друга.
 * Положите фото в public/images/charms-all.jpg (можно несколько — добавьте в массив).
 * Покупатель пишет словами, какие хочет; Настя уточняет и согласует при подтверждении заказа.
 */
/** Фото всех шармов (из актуальных «шармы» в инсте). Номер фото покупатель пишет в комментарии. */
export type CharmPhoto = { src: string; title: string; note?: string; group: "metal" | "stone" };
export const CHARMS_PHOTOS: CharmPhoto[] = [
  { src: "/images/charms/01-gold.webp", title: "Золото", group: "metal" },
  { src: "/images/charms/02-silver.webp", title: "Серебро", group: "metal" },
  { src: "/images/charms/03-antique.webp", title: "Антик", group: "metal" },
  { src: "/images/charms/04-lockets.webp", title: "Медальоны", note: "золото · 200 ₽ штука", group: "metal" },
  { src: "/images/charms/05-extra.webp", title: "Дополнительные", note: "маленькие, золото и серебро", group: "metal" },
  { src: "/images/charms/06-double.webp", title: "Камни с двойным ушком", note: "золото", group: "stone" },
  { src: "/images/charms/07-beige-orange.webp", title: "Бежево-оранжевые сердца", note: "выбирается случайный", group: "stone" },
  { src: "/images/charms/08-grey-burgundy.webp", title: "Серо-бордовые сердца", note: "выбирается случайный", group: "stone" },
  { src: "/images/charms/09-burgundy-beige.webp", title: "Бордово-бежево-чёрные", note: "можно выбрать точный", group: "stone" },
  { src: "/images/charms/10-pink-white.webp", title: "Розовые / белые", note: "можно выбрать точный", group: "stone" },
  { src: "/images/charms/11-black-burgundy.webp", title: "Чёрные / бургунди", note: "можно выбрать точный", group: "stone" },
  { src: "/images/charms/12-blue-pink.webp", title: "Синие / розовые", group: "stone" },
  { src: "/images/charms/13-green.webp", title: "Зелёные с вкраплениями", note: "можно выбрать точный", group: "stone" },
  { src: "/images/charms/14-spotted.webp", title: "Пятнистые и полосатые", group: "stone" },
];

/**
 * Вся коллекция шармов для карусели на главной.
 * ЗАГЛУШКА: пока это наши 8 рисунков, повторённые 3 раза, — заказчица заменит своими
 * (добавьте новые id в CharmId и рисунок в components/charms/CharmArt.tsx).
 */
export const CHARM_COLLECTION: Charm[] = [...CHARMS, ...CHARMS, ...CHARMS];
export const EMBOSS_PRICE = 400;

export interface NotebookConfig {
  format: string;
  leather: TextureId;
  color: string;
  paper: string;
  /** цвет шнура-обмотки (id из CORDS); пустая строка — рисовать без шнура (образцы кожи) */
  cord: string;
  initials: string;
  charms: CharmId[];
  /** кармашки-вкладыши внутри (id из POCKETS); можно несколько */
  pockets?: string[];
  /** «другие шармы» с общего фото — словами; цену Настя согласует при подтверждении заказа */
  charmNote?: string;
}

/**
 * Кармашки внутри блокнота. ЗАГЛУШКА: замените названиями и ценами Насти.
 * kind задаёт, как кармашек выглядит в конструкторе (выглядывает из-за обложки).
 */
export interface Pocket {
  id: string;
  name: string;
  note: string;
  price: number;
  kind: "zip" | "cards" | "kraft" | "leather" | "clear";
}
export const POCKETS: Pocket[] = [
  { id: "zip", name: "На молнии", note: "для мелочей, наклеек и монеток", price: 450, kind: "zip" },
  { id: "cards", name: "Для карточек", note: "кармашки для карт и билетов", price: 350, kind: "cards" },
  { id: "kraft", name: "Крафт-папка", note: "два кармашка для записок и чеков", price: 300, kind: "kraft" },
  { id: "leather", name: "Кожаный конверт", note: "из той же кожи, что обложка", price: 600, kind: "leather" },
  { id: "clear", name: "Прозрачный", note: "для фото и открыток", price: 250, kind: "clear" },
];
export const MAX_POCKETS = 3;

export const DEFAULT_CONFIG: NotebookConfig = {
  format: "b6",
  leather: "croc",
  color: "burgundy",
  paper: "dot",
  cord: "pink",
  initials: "",
  charms: [],
};

/**
 * Модель — образец, который Настя готова повторить. Остатков у моделей нет:
 * всё готовое разлетается в сторис, поэтому на сайте модели шьются под заказ.
 * Готовые блокноты продаются только дропами — у них есть stock.
 */
export interface Product {
  slug: string;
  name: string;
  story: string;
  price: number;
  /** срок пошива, если отличается от общего LEAD_TIME */
  days?: string;
  /** только для дропа: сколько штук в партии осталось */
  stock?: number;
  drop?: boolean;
  config: NotebookConfig;
}

/** Общий срок пошива модели. ЗАГЛУШКА — уточнить у Насти. */
export const LEAD_TIME = "2–3 недели";

export const PRODUCTS: Product[] = [
  {
    slug: "lesnaya-tishina",
    name: "Лесная тишина",
    story: "Бордовый «крокодил» и сливочная нить — как поляна из нашей сказки.",
    price: 5600,
    config: { ...DEFAULT_CONFIG, format: "b6", leather: "croc", color: "burgundy", charms: ["ladybug"] },
  },
  {
    slug: "olivkovye-zapiski",
    name: "Оливковые записки",
    story: "Флотер цвета старого сада, бумага в точку.",
    price: 4800,
    config: { ...DEFAULT_CONFIG, format: "a5", leather: "pebble", color: "olive", cord: "cream", charms: [] },
  },
  {
    slug: "rozovyy-bilet",
    name: "Розовый билет",
    story: "Карманный, для билетиков, чеков и записок на бегу.",
    price: 3900,
    config: { ...DEFAULT_CONFIG, format: "a6", leather: "smooth", color: "pink", cord: "burgundy", charms: ["cherry"] },
  },
  {
    slug: "nochnoy-sad",
    name: "Ночной сад",
    story: "Чёрная замша и золотистая нить. Для мыслей после полуночи.",
    price: 5100,
    config: { ...DEFAULT_CONFIG, format: "b6", leather: "suede", color: "black", cord: "black", charms: ["moon"] },
  },
  {
    slug: "dolgaya-doroga",
    name: "Долгая дорога",
    story: "Тревел-формат из вощёной кожи — светлеет там, где вы его держите.",
    price: 5400,
    config: { ...DEFAULT_CONFIG, format: "travel", leather: "crazy", color: "cognac", cord: "cream", paper: "kraft", charms: ["key"] },
  },
  {
    slug: "slivochnyy-gerbariy",
    name: "Сливочный гербарий",
    story: "Крафтовые вклейки для засушенных листьев и находок.",
    price: 5200,
    config: { ...DEFAULT_CONFIG, format: "a5", leather: "smooth", color: "cream", paper: "kraft", cord: "cognac", charms: ["leaf"] },
  },
  {
    slug: "drop-spiral",
    name: "Спираль времени",
    story: "Из дропа: бордовый флотер, тиснение спирали.",
    price: 5900,
    stock: 4,
    drop: true,
    config: { ...DEFAULT_CONFIG, format: "b6", leather: "pebble", color: "burgundy", charms: ["spiral", "star"] },
  },
  {
    slug: "drop-zvezdochet",
    name: "Звездочёт",
    story: "Из дропа: оливковый «крокодил» с ремешком.",
    price: 6200,
    stock: 3,
    drop: true,
    config: { ...DEFAULT_CONFIG, format: "a5", leather: "croc", color: "olive", charms: ["star", "moon"] },
  },
];

/**
 * «Уже улетели» — то, что разошлось в сторис. Настя присылает фото (необязательно)
 * и из чего был блокнот — по кнопке «Хочу такой же» откроется конструктор с той же сборкой.
 * ЗАГЛУШКА: примеры, заменить реальными.
 */
export interface Gone {
  id: string;
  name: string;
  /** подпись от руки: «улетел за 4 минуты», «12 ноября» и т.п. */
  when: string;
  /** фото из сторис: /images/gone/<id>.jpg (необязательно — иначе рисуем блокнот) */
  photo?: string;
  config: NotebookConfig;
}
export const GONE: Gone[] = [
  { id: "g1", name: "Вишнёвый сад", when: "улетел за 4 минуты", config: { ...DEFAULT_CONFIG, format: "a6", leather: "smooth", color: "pink", cord: "burgundy", charms: ["cherry"] } },
  { id: "g2", name: "Осенний чай", when: "улетел за 12 минут", config: { ...DEFAULT_CONFIG, format: "b6", leather: "crazy", color: "cognac", cord: "cream", paper: "kraft", charms: ["leaf"] } },
  { id: "g3", name: "Полночь", when: "улетел за 7 минут", config: { ...DEFAULT_CONFIG, format: "b6", leather: "croc", color: "black", cord: "black", charms: ["moon", "star"] } },
  { id: "g4", name: "Мох", when: "улетел за 3 минуты", config: { ...DEFAULT_CONFIG, format: "travel", leather: "pebble", color: "olive", cord: "olive", charms: ["ladybug"] } },
  { id: "g5", name: "Сливки", when: "улетел за 9 минут", config: { ...DEFAULT_CONFIG, format: "a5", leather: "suede", color: "cream", cord: "pink", charms: ["spiral"] } },
];

/** Дата ближайшего дропа (условно 25.07) — поменяйте под реальный релиз. */
export const DROP = {
  date: "2027-07-25T19:00:00+03:00",
  label: "25.07",
  title: "Летний дроп",
};

export const byId = <T extends { id: string }>(list: T[], id: string): T | undefined =>
  list.find((x) => x.id === id);
