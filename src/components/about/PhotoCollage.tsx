import ScrollVar from "../ScrollVar";
import s from "./PhotoCollage.module.css";

/**
 * Фотосет на странице «О нас» — коллаж по референсу (открытка-скрапбук на красном):
 * рваный лист бумаги, бирка на бечёвке, серебряные рамки (лента из четырёх кадров и фигурная рамка),
 * записка со скрепкой, серебряные звёздочки и машинописная подпись.
 *
 * Каждый предмет лежит на своей «глубине» (--z): при прокрутке он чуть сдвигается со своей скоростью
 * (ScrollVar ставит --p), при наведении — приподнимается. Координаты — в процентах листа,
 * отдельно для компьютера (--x --y --w --r) и телефона (--mx --my --mw --mr).
 * Фото лежат ПОД рамками и видны в их окнах (окна вырезаны в картинке рамки).
 */

type Item = { x: number; y: number; w: number; r: number; mx: number; my: number; mw: number; mr: number; z: number };
const pos = (i: Item) =>
  ({
    "--x": `${i.x}%`,
    "--y": `${i.y}%`,
    "--w": `${i.w}%`,
    "--r": `${i.r}deg`,
    "--mx": `${i.mx}%`,
    "--my": `${i.my}%`,
    "--mw": `${i.mw}%`,
    "--mr": `${i.mr}deg`,
    "--z": i.z,
  }) as React.CSSProperties;

// окна ленты (в % картинки frame-strip.webp) и фото в них
const STRIP = [
  { src: "/images/about/wink.webp", at: "58% 28%", win: [24.0, 12.6, 50.4, 18.1] },
  { src: "/images/about/journal.webp", at: "45% 62%", win: [25.2, 32.1, 49.6, 17.2] },
  { src: "/images/about/sofa.webp", at: "52% 30%", win: [25.6, 50.8, 49.2, 17.9] },
  { src: "/images/about/snake.webp", at: "50% 42%", win: [25.6, 70.4, 50.4, 21.1] },
];

export default function PhotoCollage() {
  return (
    <section className={s.section} aria-label="Фотосет мастерской">
      <ScrollVar />
      <div className={`container ${s.wrap}`}>
        <p className={s.label}>(фотосет)</p>
        <div className={s.board} data-no-reveal>
          {/* лист бумаги */}
          <img className={`${s.item} ${s.paper}`} style={pos({ x: 27, y: 3, w: 46, r: -2, mx: 3, my: 3, mw: 94, mr: -1.5, z: 0 })} src="/images/collage/paper.webp" alt="" aria-hidden />

          {/* бирка на бечёвке с подписью */}
          <div className={`${s.item} ${s.tag}`} style={pos({ x: 31, y: 0, w: 27, r: -7, mx: 6, my: 0, mw: 58, mr: -6, z: 1 })} data-reveal>
            <img src="/images/collage/tag.webp" alt="" aria-hidden />
            <span className={`hand ${s.tagText}`}>
              наша мастерская
              <br />
              <small>шьём · клеим · записываем</small>
            </span>
          </div>

          {/* лента из четырёх кадров */}
          <figure className={`${s.item} ${s.frame} ${s.strip}`} style={pos({ x: 29, y: 15, w: 13.5, r: 6, mx: 6, my: 16, mw: 27, mr: 4, z: 3 })} data-reveal>
            {STRIP.map((p, i) => (
              <img
                key={p.src}
                className={s.photo}
                src={p.src}
                alt={["Настя подмигивает в кофейне", "разворот блокнота с вклейками", "Настя с ноутбуком на диване", "блокнот из змеиной кожи"][i]}
                loading="lazy"
                style={{ left: `${p.win[0]}%`, top: `${p.win[1]}%`, width: `${p.win[2]}%`, height: `${p.win[3]}%`, objectPosition: p.at }}
              />
            ))}
            <img className={s.frameImg} src="/images/collage/frame-strip.webp" alt="" aria-hidden />
          </figure>

          {/* фигурная рамка */}
          <figure className={`${s.item} ${s.frame}`} style={pos({ x: 45, y: 30, w: 21, r: -5, mx: 38, my: 24, mw: 54, mr: -4, z: 2 })} data-reveal>
            <img className={s.photo} src="/images/about/burgundy.webp" alt="Бордовый блокнот с вышивкой и шармами" loading="lazy" style={{ left: "24.1%", top: "19.1%", width: "52.4%", height: "61.9%" }} />
            <img className={s.frameImg} src="/images/collage/frame-rect.webp" alt="" aria-hidden />
          </figure>

          {/* записка со скрепкой */}
          <div className={`${s.item} ${s.note}`} style={pos({ x: 57, y: 9, w: 31, r: 4, mx: 27, my: 57, mw: 70, mr: 3, z: 4 })} data-reveal>
            <img src="/images/collage/note.webp" alt="" aria-hidden />
            <span className={`hand ${s.noteText}`}>хорошо, что мы это записали ♡</span>
          </div>

          {/* звёздочки */}
          <img className={`${s.item} ${s.star}`} style={pos({ x: 66, y: 36, w: 7, r: 0, mx: 76, my: 17, mw: 15, mr: 0, z: 5 })} src="/images/collage/star-big.webp" alt="" aria-hidden />
          <img className={`${s.item} ${s.star}`} style={pos({ x: 63, y: 32, w: 2.6, r: 0, mx: 70, my: 14, mw: 6, mr: 0, z: 6 })} src="/images/collage/star-a.webp" alt="" aria-hidden />
          <img className={`${s.item} ${s.star}`} style={pos({ x: 72, y: 47, w: 2.6, r: 0, mx: 88, my: 23, mw: 6, mr: 0, z: 6 })} src="/images/collage/star-b.webp" alt="" aria-hidden />
          <img className={`${s.item} ${s.star}`} style={pos({ x: 25, y: 72, w: 3, r: -12, mx: 3, my: 52, mw: 7, mr: -12, z: 4 })} src="/images/collage/star-c.webp" alt="" aria-hidden />
          <img className={`${s.item} ${s.star}`} style={pos({ x: 69, y: 84, w: 2.6, r: 14, mx: 86, my: 79, mw: 6, mr: 14, z: 4 })} src="/images/collage/star-d.webp" alt="" aria-hidden />

          {/* машинописная подпись, как в референсе */}
          <p className={`${s.item} ${s.typed}`} style={pos({ x: 50, y: 68, w: 20, r: 0, mx: 8, my: 81, mw: 84, mr: 0, z: 3 })} data-reveal>
            Спасибо всем, кто носит наши блокноты с собой и пишет в них свою историю.
            <br />
            <br />
            Пусть страниц хватит на всё хорошее!
          </p>
        </div>
      </div>
    </section>
  );
}
