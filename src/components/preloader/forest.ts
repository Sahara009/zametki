/**
 * Полёт сквозь густой лес — 2.5D на Canvas2D.
 * Элементы леса — нарисованный атлас /images/forest/atlas.webp (стволы, кроны, ветка,
 * кусты, камни, грибы, травы, бабочки, искры). Пока атлас не загрузился (или если не загрузился),
 * используются процедурные спрайты. Каждый кадр — только перспективная проекция и drawImage.
 * В конце камера «выходит» к лужайке — картинке hero, кадр совпадает с её раскладкой.
 */

type Kind = "trunk" | "canopy" | "wall" | "near" | "bush" | "plant" | "fly" | "spark" | "mote";
interface Obj {
  kind: Kind;
  flip?: boolean;
  x: number; // мир: x вправо, y вниз, z вглубь
  y: number;
  z: number;
  s: number; // размер в мировых единицах
  v: number; // вариант спрайта
  r: number; // поворот
}

const SKY = [34, 7, 16];
const rand = mulberry(7);

function mulberry(a: number) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

/* ── спрайты в духе иллюстрации коробки ── */
function trunkSprite(seed: number) {
  const r = mulberry(seed);
  const c = canvas(220, 1000);
  const g = c.getContext("2d")!;
  const base = ["#5c1229", "#6b1631", "#4d0c20"][seed % 3];
  const grad = g.createLinearGradient(40, 0, 180, 0);
  grad.addColorStop(0, "#250510");
  grad.addColorStop(0.35, base);
  grad.addColorStop(0.7, base);
  grad.addColorStop(1, "#1c040c");
  g.fillStyle = grad;
  // ствол с развилкой как на коробке
  g.beginPath();
  g.moveTo(70, 1000);
  g.bezierCurveTo(78, 700, 82, 460, 92, 330);
  g.bezierCurveTo(60, 200, 30, 90, 10, 0);
  g.lineTo(52, 0);
  g.bezierCurveTo(70, 90, 96, 200, 112, 280);
  g.bezierCurveTo(130, 190, 160, 90, 182, 0);
  g.lineTo(214, 0);
  g.bezierCurveTo(186, 110, 150, 230, 134, 340);
  g.bezierCurveTo(140, 470, 146, 700, 156, 1000);
  g.closePath();
  g.fill();
  // штрихи коры
  g.strokeStyle = "rgba(40,0,12,.35)";
  g.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const y = 360 + r() * 620;
    const x = 84 + r() * 60;
    g.beginPath();
    g.moveTo(x, y);
    g.bezierCurveTo(x + 2, y + 30, x - 2, y + 60, x + 1, y + 80 + r() * 60);
    g.stroke();
  }
  return c;
}

function leafBlob(g: CanvasRenderingContext2D, x: number, y: number, s: number, rot: number, color: string) {
  // кленовый лист из 5 лопастей
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  g.fillStyle = color;
  g.beginPath();
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i - 2) * 0.62;
    const l = s * (i === 2 ? 1 : i % 2 ? 0.78 : 0.6);
    g.moveTo(0, 0);
    g.quadraticCurveTo(Math.cos(a - 0.35) * l * 0.7, Math.sin(a - 0.35) * l * 0.7, Math.cos(a) * l, Math.sin(a) * l);
    g.quadraticCurveTo(Math.cos(a + 0.35) * l * 0.7, Math.sin(a + 0.35) * l * 0.7, 0, 0);
  }
  g.fill();
  g.restore();
}

function foliageSprite(seed: number, dark: boolean) {
  const r = mulberry(seed * 13 + 1);
  const c = canvas(520, 380);
  const g = c.getContext("2d")!;
  const lit = ["#d9c84a", "#bfae2a", "#a89000", "#e8dc78"];
  const shade = ["#1d1d1b", "#2b2a12", "#3c3608"];
  for (let i = 0; i < 230; i++) {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r());
    const x = 260 + Math.cos(a) * d * 230;
    const y = 190 + Math.sin(a) * d * 160;
    const top = 1 - (y - 30) / 320;
    const useLit = !dark && r() < 0.12 + top * 0.32;
    const col = useLit ? lit[(r() * lit.length) | 0] : shade[(r() * shade.length) | 0];
    leafBlob(g, x, y, 14 + r() * 18, r() * 6.28, col);
  }
  return c;
}

function bushSprite(seed: number) {
  const r = mulberry(seed * 31 + 5);
  const c = canvas(600, 300);
  const g = c.getContext("2d")!;
  for (let i = 0; i < 260; i++) {
    const x = 30 + r() * 540;
    const y = 80 + r() * 220 - Math.sin((x / 600) * Math.PI) * 60;
    const lit = r() < 0.16;
    leafBlob(g, x, y, 16 + r() * 20, r() * 6.28, lit ? "#c9b636" : r() < 0.5 ? "#141311" : "#22210f");
  }
  return c;
}

function moteSprite() {
  const c = canvas(64, 64);
  const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, "rgba(255,248,200,1)");
  gr.addColorStop(0.3, "rgba(240,220,120,.45)");
  gr.addColorStop(1, "rgba(240,220,120,0)");
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  return c;
}

/** прямоугольники спрайтов в атласе (x, y, w, h) — генерируются вместе с atlas.webp */
const ATLAS: Record<string, [number, number, number, number]> = {
  trunk_a: [0, 0, 172, 743], trunk_b: [176, 0, 153, 724], trunk_d: [333, 0, 93, 722], trunk_h: [430, 0, 108, 700],
  trunk_e: [542, 0, 287, 694], trunk_c: [833, 0, 108, 635], trunk_i: [945, 0, 102, 464], trunk_g: [1051, 0, 105, 412],
  mush_d: [1160, 0, 256, 393], canopy_d: [1420, 0, 520, 300], canopy_a: [0, 747, 188, 291], branch_a: [192, 747, 343, 278],
  bush_d: [539, 747, 255, 275], canopy_b: [798, 747, 361, 239], grass_f: [1163, 747, 450, 231], canopy_e: [1617, 747, 289, 218],
  rock_b: [0, 1042, 288, 215], foliage_a: [292, 1042, 351, 203], bush_c: [647, 1042, 304, 192], fern_b: [955, 1042, 194, 192],
  bush_e: [1153, 1042, 264, 185], grass_a: [1421, 1042, 331, 184], grass_b: [0, 1261, 361, 178], bush_a: [365, 1261, 280, 171],
  rock_c: [649, 1261, 413, 171], grass_d: [1066, 1261, 265, 170], branch_b: [1335, 1261, 359, 167],
  flower_b: [1698, 1261, 120, 166], bush_b: [0, 1443, 273, 164], flower_a: [277, 1443, 153, 161], mush_a: [434, 1443, 121, 159],
  branch_c: [559, 1443, 260, 154], fern_a: [823, 1443, 145, 151], plant_i: [972, 1443, 68, 148], rock_e: [1044, 1443, 264, 144],
  grass_c: [1312, 1443, 236, 144], foliage_b: [1552, 1443, 213, 143], mush_b: [1769, 1443, 182, 143], rock_a: [0, 1611, 388, 140],
  canopy_c: [392, 1611, 223, 138], grass_e: [619, 1611, 192, 135], mush_e: [815, 1611, 140, 130], mush_c: [959, 1611, 162, 126],
  bush_f: [1125, 1611, 326, 115], bush_g: [1455, 1611, 195, 115], flower_c: [1654, 1611, 54, 114], plant_c: [1712, 1611, 81, 88],
  fly_d: [1797, 1611, 89, 88], fly_e: [1890, 1611, 87, 85], plant_d: [1981, 1611, 27, 80], plant_h: [0, 1755, 92, 76],
  plant_a: [96, 1755, 57, 68], plant_b: [157, 1755, 37, 67], plant_e: [198, 1755, 30, 63], rock_d: [232, 1755, 129, 58],
  plant_f: [365, 1755, 22, 58], rock_f: [391, 1755, 101, 56], plant_g: [496, 1755, 32, 52], fly_b: [532, 1755, 52, 49],
  fly_c: [588, 1755, 49, 48], fly_a: [641, 1755, 41, 46], spark_a: [686, 1755, 27, 31], spark_b: [717, 1755, 25, 31],
  spark_c: [746, 1755, 14, 17], spark_d: [764, 1755, 13, 16],
};
const GROUPS: Record<Exclude<Kind, "mote">, string[]> = {
  trunk: ["trunk_a", "trunk_b", "trunk_c", "trunk_d", "trunk_e", "trunk_g", "trunk_h", "trunk_i"],
  canopy: ["canopy_a", "canopy_b", "canopy_c", "foliage_a", "branch_a", "canopy_d", "canopy_e", "branch_b", "branch_c"],
  wall: ["foliage_a", "foliage_b", "canopy_a", "canopy_b", "fern_a", "bush_c", "fern_b", "canopy_e"],
  near: ["branch_a", "fern_a", "foliage_b", "plant_h", "branch_b", "branch_c", "fern_b"],
  bush: ["bush_a", "bush_b", "grass_a", "grass_b", "rock_a", "rock_c", "mush_b", "rock_b", "bush_c", "bush_d", "bush_e", "bush_f", "bush_g", "grass_c", "grass_d", "grass_e", "grass_f", "rock_e"],
  plant: ["plant_a", "plant_b", "plant_c", "plant_d", "plant_e", "plant_f", "plant_g", "mush_a", "rock_d", "fern_a", "flower_a", "flower_b", "flower_c", "plant_i", "mush_c", "mush_e", "rock_f", "mush_d"],
  fly: ["fly_a", "fly_b", "fly_c", "fly_d", "fly_e"],
  spark: ["spark_a", "spark_b", "spark_c", "spark_d"],
};
interface Sprite {
  src: CanvasImageSource;
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}
const whole = (c: HTMLCanvasElement): Sprite => ({ src: c, sx: 0, sy: 0, sw: c.width, sh: c.height });

export interface Forest {
  /** p — прогресс полёта 0..1 */
  render(p: number, t: number): void;
  resize(): void;
}

export const DEPTH = 26;

/** траектория камеры: петляет между стволами, к выходу выравнивается в центр */
function pathX(z: number) {
  const fade = Math.max(0, 1 - z / (DEPTH - 2));
  return (Math.sin(z * 0.42) * 0.7 + Math.sin(z * 0.17 + 1) * 0.4) * fade;
}

/** цвет CSS-переменной → rgba с заданной прозрачностью */
function hexA(c: string, a: number) {
  const m = c.trim().match(/^#?([0-9a-f]{6})$/i);
  if (!m) return a ? c : "rgba(0,0,0,0)";
  const n = parseInt(m[1], 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
}

export function createForest(
  cv: HTMLCanvasElement,
  glade: HTMLImageElement | null,
  gladeFg?: HTMLImageElement | null,
  atlas?: HTMLImageElement | null,
): Forest {
  const ctx = cv.getContext("2d", { alpha: false })!;
  const bgColor = getComputedStyle(document.documentElement).getPropertyValue("--bg") || "#1d1d1b";
  // мягкая (растушёванная) версия лужайки для дальнего плана — «просвет», а не рамка
  let feather: HTMLCanvasElement | null = null;
  if (glade && glade.naturalWidth) {
    feather = canvas(800, Math.round((800 * glade.naturalHeight) / glade.naturalWidth));
    const fg = feather.getContext("2d")!;
    fg.drawImage(glade, 0, 0, feather.width, feather.height);
    fg.globalCompositeOperation = "destination-in";
    const rg = fg.createRadialGradient(feather.width / 2, feather.height * 0.55, 0, feather.width / 2, feather.height * 0.55, feather.width * 0.55);
    rg.addColorStop(0, "rgba(0,0,0,1)");
    rg.addColorStop(0.35, "rgba(0,0,0,.85)");
    rg.addColorStop(0.85, "rgba(0,0,0,0)");
    fg.fillStyle = rg;
    fg.fillRect(0, 0, feather.width, feather.height);
  }
  // спрайты: нарисованный атлас, а без него — процедурные
  // атлас может быть 1x (2048 px) или 2x — координаты в ATLAS заданы для 1x
  const useAtlas = !!(atlas && atlas.naturalWidth);
  const ak = useAtlas ? atlas!.naturalWidth / 2048 : 1;
  // дальние планы тонут в бордовом тумане: вместо прозрачности (она даёт «мутную кашу» из слоёв)
  // рисуем заранее подкрашенные копии атласа — так всё остаётся плотным и сочным.
  // Копии — в 1x: дальние элементы на экране маленькие, большего им не нужно.
  const fogSrc: CanvasImageSource[] = [];
  if (useAtlas) {
    const fw = 2048;
    const fh = Math.round(atlas!.naturalHeight / ak);
    for (const lvl of [0.4, 0.7]) {
      const c = canvas(fw, fh);
      const g = c.getContext("2d")!;
      g.drawImage(atlas!, 0, 0, fw, fh);
      g.globalCompositeOperation = "source-atop";
      g.fillStyle = `rgba(${SKY.join(",")},${lvl})`;
      g.fillRect(0, 0, fw, fh);
      fogSrc.push(c);
    }
  }
  // глубина резкости: ближний план (у самой камеры) рисуется из размытой копии атласа.
  // Копия уменьшенная — даунскейл сам по себе мягкий, плюс фильтр, где он есть
  const BLUR_W = 768;
  let blurSrc: CanvasImageSource | null = null;
  if (useAtlas) {
    const bh = Math.round((atlas!.naturalHeight / ak) * (BLUR_W / 2048));
    const c = canvas(BLUR_W, bh);
    const g = c.getContext("2d")!;
    if ("filter" in g) g.filter = "blur(2.5px)";
    g.drawImage(atlas!, 0, 0, BLUR_W, bh);
    blurSrc = c;
  }
  const fromAtlas = (names: string[]): Sprite[] => names.map((n) => ({ src: atlas!, sx: ATLAS[n][0], sy: ATLAS[n][1], sw: ATLAS[n][2], sh: ATLAS[n][3] }));
  let sprites: Record<Kind, Sprite[]>;
  if (useAtlas) {
    const mote = [whole(moteSprite())];
    sprites = {
      trunk: fromAtlas(GROUPS.trunk),
      canopy: fromAtlas(GROUPS.canopy),
      wall: fromAtlas(GROUPS.wall),
      near: fromAtlas(GROUPS.near),
      bush: fromAtlas(GROUPS.bush),
      plant: fromAtlas(GROUPS.plant),
      fly: fromAtlas(GROUPS.fly),
      spark: fromAtlas(GROUPS.spark),
      mote,
    };
  } else {
    // запасной вариант без атласа — процедурные спрайты (создаются только в этом случае)
    const leaf = [0, 1, 2].map((i) => foliageSprite(i, false)).concat([foliageSprite(9, true)]).map(whole);
    const bush = [0, 1, 2].map(bushSprite).map(whole);
    const mote = [whole(moteSprite())];
    sprites = {
      trunk: [0, 1, 2, 3].map(trunkSprite).map(whole),
      canopy: leaf,
      wall: leaf,
      near: [leaf[3]],
      bush,
      plant: bush,
      fly: mote,
      spark: mote,
      mote,
    };
  }
  const pick = (k: Kind) => (rand() * sprites[k].length) | 0;

  // густой тёмный лес: камера петляет между стволами, стволы стоят и по бокам, и прямо на пути
  // (но не на самой траектории), сверху — сплошной полог, снизу — кусты. В конце — просвет.
  const objs: Obj[] = [];
  const EXIT = DEPTH - 3.2; // дальше — поляна, без деревьев в центре
  for (let z = 0.8; z < DEPTH - 0.8; z += 0.22 + rand() * 0.22) {
    const px = pathX(z);
    const clearing = z > EXIT;
    // стволы: 1–2 на каждом шаге глубины
    for (let k = 0; k < 2; k++) {
      let x = (rand() - 0.5) * 5.2;
      if (Math.abs(x - px) < 0.42) x += x > px ? 0.42 : -0.42;
      if (clearing && Math.abs(x - px) < 1.4) continue;
      if (rand() < 0.75) objs.push({ kind: "trunk", x, y: 0, z: z + rand() * 0.2, s: 0.9 + rand() * 0.7, v: pick("trunk"), r: 0, flip: rand() < 0.5 });
    }
    // полог
    objs.push({ kind: "canopy", x: px + (rand() - 0.5) * 4, y: -0.95 - rand() * 0.6, z: z + rand() * 0.2, s: 1.3 + rand() * 1.4, v: pick("canopy"), r: (rand() - 0.5) * 0.5, flip: rand() < 0.5 });
    // боковые стены листвы
    const side = rand() < 0.5 ? -1 : 1;
    objs.push({ kind: "wall", x: px + side * (0.9 + rand() * 1.4), y: -0.35 + rand() * 0.7, z: z + 0.1, s: 1 + rand() * 1.1, v: pick("wall"), r: (rand() - 0.5) * 0.6, flip: side > 0 });
    // ветки, проносящиеся у самой камеры
    if (!clearing && rand() < 0.35)
      objs.push({ kind: "near", x: px + (rand() < 0.5 ? -1 : 1) * (0.22 + rand() * 0.35), y: -0.5 + rand() * 0.5, z: z + 0.05, s: 0.45 + rand() * 0.45, v: pick("near"), r: (rand() - 0.5) * 1.2, flip: rand() < 0.5 });
    // кусты, камни, грибы внизу
    // у выхода тропинка к поляне свободна — ничего не закрывает кадр hero
    const keepOut = (x: number, d: number) => (clearing && Math.abs(x - px) < d ? x + (x > px ? d : -d) : x);
    objs.push({ kind: "bush", x: keepOut(px + (rand() - 0.5) * 3.6, 1.1), y: 0.9 + rand() * 0.25, z: z + rand() * 0.2, s: 1.4 + rand() * 1.1, v: pick("bush"), r: 0, flip: rand() < 0.5 });
    // травинки и цветы у самой тропинки
    for (let k = 0; k < 2; k++)
      if (rand() < 0.7)
        objs.push({ kind: "plant", x: keepOut(px + (rand() - 0.5) * 2.4, 0.9), y: 0.92 + rand() * 0.12, z: z + rand() * 0.2, s: 0.16 + rand() * 0.3, v: pick("plant"), r: 0, flip: rand() < 0.5 });
    // бабочки и искры — ближе к поляне их больше
    const late = z / DEPTH;
    if (rand() < 0.05 + late * 0.18) objs.push({ kind: "fly", x: px + (rand() - 0.5) * 2.2, y: -0.3 + rand() * 0.7, z: z + rand() * 0.3, s: 0.07 + rand() * 0.06, v: pick("fly"), r: rand() * 6, flip: rand() < 0.5 });
    if (rand() < 0.1 + late * 0.2) objs.push({ kind: "spark", x: px + (rand() - 0.5) * 2.6, y: -0.4 + rand() * 1.1, z: z + rand() * 0.4, s: 0.03 + rand() * 0.04, v: pick("spark"), r: rand() * 6 });
    if (rand() < 0.5) objs.push({ kind: "mote", x: px + (rand() - 0.5) * 2, y: (rand() - 0.6) * 1.2, z: z + rand(), s: 0.025 + rand() * 0.04, v: 0, r: rand() * 6 });
  }

  // сортируем один раз; в кадре берём только окно видимых по глубине (без filter/sort на каждый кадр)
  objs.sort((a, b) => a.z - b.z);
  const firstAfter = (z: number) => {
    let lo = 0;
    let hi = objs.length;
    while (lo < hi) {
      const m = (lo + hi) >> 1;
      if (objs[m].z <= z) lo = m + 1;
      else hi = m;
    }
    return lo;
  };
  let vignette: CanvasGradient | null = null;
  let vW = 0;
  let vH = 0;

  let W = 0;
  let H = 0;
  let dpr = 1;
  const resize = () => {
    // слабые/мобильные устройства — без ретины: лес в движении, разницы не видно, а кадры ровнее
    const weak = window.innerWidth < 700 || (navigator.hardwareConcurrency || 8) <= 4;
    dpr = weak ? 1 : Math.min(1.25, window.devicePixelRatio || 1);
    W = cv.clientWidth;
    H = cv.clientHeight;
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
  };
  resize();

  // финальный прямоугольник картинки = раскладка hero (.bg: inset −4%, scale 1.08, cover, 50% 62%)
  const gladeRect = () => {
    if (!glade || !glade.naturalWidth) return null;
    const bw = W * 1.08 * 1.08;
    const bh = H * 1.08 * 1.08;
    const k = Math.max(bw / glade.naturalWidth, bh / glade.naturalHeight);
    const iw = glade.naturalWidth * k;
    const ih = glade.naturalHeight * k;
    const bx = (W - bw) / 2;
    const by = (H - bh) / 2;
    return { x: bx + (bw - iw) * 0.5, y: by + (bh - ih) * 0.62, w: iw, h: ih };
  };

  // кривая скорости с «дыханием»: влетаем на ходу после нырка, разгон, короткий вдох-замедление
  // в середине (бабочки и цветы успевают читаться), второй разгон и долгое торможение к поляне.
  // Скорость задана профилем, путь — его интеграл (таблица), поэтому нигде нет рывков.
  const camTable = (() => {
    const N = 240;
    const bump = (x: number, c: number, w: number) => Math.exp(-((x - c) * (x - c)) / (2 * w * w));
    const v = (x: number) => {
      // к 0.88 полёт почти стоит: последние кадры — только спокойная «посадка» на кадр hero
      const u = Math.min(1, Math.max(0, (x - 0.5) / 0.38));
      const tail = 1 - u * u * (3 - 2 * u);
      return (0.85 + 0.75 * bump(x, 0.2, 0.09) - 0.42 * bump(x, 0.43, 0.06) + 0.45 * bump(x, 0.57, 0.07)) * Math.max(0.002, tail);
    };
    const z = new Float32Array(N + 1);
    for (let i = 1; i <= N; i++) z[i] = z[i - 1] + v((i - 0.5) / N);
    for (let i = 0; i <= N; i++) z[i] = (z[i] / z[N]) * (DEPTH - 0.6);
    return z;
  })();
  const camZ = (p: number) => {
    const x = Math.min(1, Math.max(0, p)) * (camTable.length - 1);
    const i = Math.min(camTable.length - 2, Math.floor(x));
    return camTable[i] + (camTable[i + 1] - camTable[i]) * (x - i);
  };

  const render = (p: number, t: number) => {
    const z0 = camZ(p);
    const vz = (camZ(Math.min(1, p + 0.01)) - z0) * 100; // скорость для смаза
    const f = Math.min(W, H) * 0.9;
    // к выходу камера плавно выравнивается: без крена и бокового смещения,
    // иначе последний кадр не совпадает с hero и при передаче «прыгает»
    const ex = Math.min(1, Math.max(0, (p - 0.6) / 0.4));
    const settle = 1 - ex * ex * (3 - 2 * ex);
    const swayX = pathX(z0 + 0.6) * settle; // камера смотрит чуть вперёд по траектории
    const bank = (pathX(z0 + 1.4) - pathX(z0 + 0.6)) * -0.12 * settle; // крен на поворотах
    const swayY = Math.cos(p * Math.PI * 1.3) * 0.06 * (1 - p);
    const cx = W / 2;
    const cy = H * 0.5;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // небо-глубина: бордовый туман + свет лужайки, растущий к концу
    const sky = ctx.createRadialGradient(cx, cy * 0.95, 0, cx, cy, Math.max(W, H) * 0.8);
    // в чаще почти темно; свет поляны появляется только ближе к выходу
    const glow = Math.max(0, (p - 0.45) / 0.55);
    sky.addColorStop(0, `rgba(${70 + 170 * glow},${30 + 160 * glow},${20 + 80 * glow},1)`);
    sky.addColorStop(0.12 + glow * 0.3, `rgb(${SKY.join(",")})`);
    sky.addColorStop(1, "#070506");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(bank);
    ctx.translate(-cx, -cy);

    // проём-лужайка: картинка hero на дальнем плане; у выхода кадр совпадает с hero
    const R = gladeRect();
    if (R && glade) {
      const zi = Math.max(0.6, DEPTH - z0);
      const kz = Math.min(1, 1.2 / (zi + 0.6));
      // выход: долгое мягкое торможение (ease-out), без рывка в последние кадры
      // smootherstep на длинном отрезке: нулевая скорость и ускорение на обоих концах
      const sm = Math.min(1, Math.max(0, (p - 0.45) / 0.55));
      const k = kz + (1 - kz) * sm * sm * sm * (sm * (sm * 6 - 15) + 10);
      const ox = cx + (R.x + R.w / 2 - cx) * k - (R.w * k) / 2 - swayX * f * k * 0.15;
      const oy = cy + (R.y + R.h / 2 - cy) * k - (R.h * k) / 2;
      const sharp = Math.min(1, Math.max(0, (k - 0.78) / 0.2));
      ctx.globalAlpha = Math.min(1, 0.4 + p * 1.4);
      if (sharp < 1) ctx.drawImage(feather!, ox, oy, R.w * k, R.h * k);
      if (sharp > 0) {
        ctx.globalAlpha = sharp;
        ctx.drawImage(glade, ox, oy, R.w * k, R.h * k);
        if (gladeFg?.complete && gladeFg.naturalWidth) ctx.drawImage(gladeFg, ox, oy, R.w * k, R.h * k);
      }
      ctx.globalAlpha = 1;
    }

    // объекты от дальних к ближним — прямые матрицы setTransform вместо save/rotate/restore
    const cb = Math.cos(bank);
    const sbk = Math.sin(bank);
    const i0 = firstAfter(z0 + 0.22);
    const i1 = firstAfter(z0 + 9);
    for (let idx = i1 - 1; idx >= i0; idx--) {
      const o = objs[idx];
      const dz = o.z - z0;
      const sc = f / dz;
      const sx = cx + (o.x - swayX) * sc;
      const sy = cy + (o.y - swayY) * sc;
      const fog = Math.min(1, Math.max(0, (dz - 2) / 7)); // дальние тонут в тумане
      const spr = sprites[o.kind][o.v % sprites[o.kind].length];
      const asp = spr.sh / spr.sw;
      let w: number;
      let h: number;
      let ay = 0.5;
      let rot = o.r;
      let flutter = 1;
      let light = false;
      let fx = 0;
      let fy = 0;
      switch (o.kind) {
        case "trunk":
          h = o.s * 1.9 * sc;
          w = h / asp;
          ay = 0.62;
          rot = 0;
          break;
        case "bush":
          w = o.s * sc;
          h = w * asp;
          ay = 0.65;
          rot = 0;
          break;
        case "plant":
          w = o.s * sc;
          h = w * asp;
          ay = 0.95;
          rot = Math.sin(t / 700 + o.z * 3) * 0.06;
          break;
        case "fly":
          // бабочка порхает: крылья «схлопываются» по ширине, сама дрейфует по восьмёрке
          w = Math.min(o.s * sc, 90);
          h = w * asp;
          flutter = 0.35 + 0.65 * Math.abs(Math.sin(t / 110 + o.r * 5));
          fx = Math.sin(t / 900 + o.r) * 0.12 * sc;
          fy = Math.sin(t / 450 + o.r * 2) * 0.06 * sc;
          rot = Math.sin(t / 600 + o.r) * 0.3;
          light = true;
          break;
        case "spark":
        case "mote":
          w = o.kind === "spark" ? Math.min(o.s * sc, 46) : o.s * sc;
          h = w * asp;
          rot = o.kind === "spark" ? 0 : o.r;
          light = true;
          break;
        default:
          // canopy / wall / near — кроны и ветки, чуть покачиваются
          w = o.s * sc;
          h = w * asp;
          rot = o.r + Math.sin(t / 900 + o.z) * 0.04;
      }
      if (sx + w < -W * 0.5 || sx - w > W * 1.5 || sy + h < -H * 0.5 || sy - h > H * 1.5) continue;

      // прозрачность: только появление вдали и растворение у самой камеры; в середине — плотно
      let alpha: number;
      let src: CanvasImageSource = spr.src;
      let k = 1; // масштаб координат источника
      if (useAtlas && spr.src === atlas) {
        alpha = fog < 0.75 ? 1 : 1 - (fog - 0.75) / 0.25;
        if (!light && fog > 0.55) src = fogSrc[1];
        else if (!light && fog > 0.22) src = fogSrc[0];
        else k = ak;
      } else {
        const near = Math.max(0, 1.4 - dz) / 1.15;
        alpha = (1 - fog * 0.92) * (1 - near * 0.35);
      }
      if (o.kind === "spark") alpha *= 0.55 + 0.45 * Math.sin(t / 260 + o.r * 7);
      if (o.kind !== "trunk") {
        const q = Math.min(1, Math.max(0, (dz - 0.3) / 0.75));
        alpha *= q * q * (3 - 2 * q);
      }
      if (alpha < 0.02) continue;

      // ближний план — вне фокуса: размытая копия атласа
      if (blurSrc && !light && dz < 0.95 && src !== fogSrc[0] && src !== fogSrc[1]) {
        src = blurSrc;
        k = BLUR_W / 2048;
      }
      ctx.globalCompositeOperation = light ? "lighter" : "source-over";
      // смаз движения: ближние объекты «растягиваются» от центра по ходу полёта,
      // на торможении смаз сам сходит на нет (он зависит от скорости камеры)
      const smear = Math.min(1, vz / 22);
      const copies = !light && dz < 1.5 && smear > 0.15 ? 3 : 1;
      const a = bank + rot;
      const ca = Math.cos(a) * dpr;
      const sa = Math.sin(a) * dpr;
      const scx = (o.flip ? -1 : 1) * flutter;
      for (let c = 0; c < copies; c++) {
        const kk = 1 + c * 0.045 * smear * (1.5 - dz * 0.6);
        // первая копия плотная, хвост — тающий
        ctx.globalAlpha = copies === 1 ? alpha : alpha * (c === 0 ? 0.62 : c === 1 ? 0.3 : 0.18);
        const ww = w * kk;
        const hh = h * kk;
        const qx = cx + (sx + fx - cx) * kk - cx;
        const qy = cy + (sy + fy - cy) * kk - cy;
        // позиция с учётом крена камеры вокруг центра экрана
        const X = dpr * (cx + qx * cb - qy * sbk);
        const Y = dpr * (cy + qx * sbk + qy * cb);
        ctx.setTransform(ca * scx, sa * scx, -sa, ca, X, Y);
        ctx.drawImage(src, spr.sx * k, spr.sy * k, spr.sw * k, spr.sh * k, -ww * 0.5, -hh * ay, ww, hh);
      }
    }
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.restore();

    // у выхода — те же градиенты, что лежат поверх hero (.vignette в Hero.module.css),
    // цвет низа берём из темы, чтобы и в светлой теме передача была бесшовной
    if (p > 0.7) {
      const a = Math.min(1, (p - 0.7) / 0.3);
      const e = a * a * (3 - 2 * a);
      ctx.globalAlpha = e;
      // radial-gradient(80% 60% at 50% 38%, transparent 30%, rgba(29,29,27,.35) 100%)
      ctx.save();
      ctx.translate(W * 0.5, H * 0.38);
      ctx.scale(W * 0.8, H * 0.6);
      const rg = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      rg.addColorStop(0.3, "rgba(29,29,27,0)");
      rg.addColorStop(1, "rgba(29,29,27,.35)");
      ctx.fillStyle = rg;
      ctx.fillRect(-2, -2, 4, 4);
      ctx.restore();
      const lg = ctx.createLinearGradient(0, 0, 0, H);
      lg.addColorStop(0, "rgba(29,29,27,.45)");
      lg.addColorStop(0.18, "rgba(29,29,27,0)");
      lg.addColorStop(0.7, hexA(bgColor, 0));
      lg.addColorStop(1, hexA(bgColor, 1));
      ctx.fillStyle = lg;
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;
    }

    // виньетка
    if (!vignette || vW !== W || vH !== H) {
      vignette = ctx.createRadialGradient(cx, cy, Math.min(W, H) * 0.3, cx, cy, Math.max(W, H) * 0.75);
      vignette.addColorStop(0, "rgba(0,0,0,0)");
      vignette.addColorStop(1, "rgba(10,4,6,0.65)");
      vW = W;
      vH = H;
    }
    ctx.globalAlpha = 1 - p;
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 1;
  };

  return { render, resize };
}
