"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { clamp, damp, onFrame, prefersReducedMotion } from "@/lib/motion";
import TornEdge from "../paper/TornEdge";
import { SCRIPT_META } from "./scriptMeta";
import s from "./ScriptWriting.module.css";

/**
 * «Страница пишется»: рукописный текст из брендбука появляется строка за строкой, пока листаешь.
 * По строке идёт божья коровка — она и «пишет». На мобильном камера едет за ней по строке.
 * В конце справа выезжает бордовая плашка, как на странице брендбука.
 *
 * Режиссура (vizavi-motion): 1) проявление всего листа; 2) строки шторками;
 * 3) **письмо по словам: у каждого пикселя чернил своё «время» (номер строки + место в строке),
 * шейдер открывает всё, что «написано» к текущему моменту, у свежей кромки чернила чуть темнее — ещё мокрые**;
 * 4) лупа, под которой каракули становятся читаемыми. Выбран 3 — это действительно выглядит как письмо,
 * а прокрутка становится ручкой: назад — текст «стирается».
 *
 * Техника: WebGL1, два текста — растеризованный svg (чернила) и карта строк (public/images/script-lines.png),
 * из неё на CPU один раз считается карта времени. Рисуем только когда меняется прогресс.
 */

const VS = `attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`;
const FS = `precision mediump float;
uniform sampler2D uInk;uniform sampler2D uTime;
uniform vec4 uRect;uniform vec2 uRes;uniform float uP;uniform vec3 uCol;uniform vec3 uWet;
void main(){
  vec2 fc=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y);
  vec2 uv=(fc-uRect.xy)/uRect.zw;
  if(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.){gl_FragColor=vec4(0.);return;}
  float ink=texture2D(uInk,uv).a;
  vec4 tt=texture2D(uTime,uv);
  float t=(tt.r*255.*256.+tt.g*255.)/65535.;
  float a=ink*tt.a*(1.-smoothstep(uP-0.0025,uP,t));
  float wet=1.-smoothstep(0.,0.012,uP-t);
  vec3 c=mix(uCol,uWet,wet*0.85);
  gl_FragColor=vec4(c*a,a);
}`;

const N = SCRIPT_META.n;

/** где перо в момент p (0…1): строка и точка на ней, в долях листа */
function penAt(p: number) {
  const f = clamp(p, 0, 0.99999) * N;
  const k = Math.floor(f);
  const pts = SCRIPT_META.pen[k];
  const u = f - k;
  const pos = u * (pts.length - 1);
  const i = Math.min(pts.length - 2, Math.floor(pos));
  const w = pos - i;
  return {
    x: pts[i][0] + (pts[i + 1][0] - pts[i][0]) * w,
    y: pts[i][1] + (pts[i + 1][1] - pts[i][1]) * w,
    dy: pts[i + 1][1] - pts[i][1],
  };
}

function loadImg(src: string) {
  return new Promise<HTMLImageElement>((res, rej) => {
    const i = new Image();
    i.decoding = "async";
    i.onload = () => res(i);
    i.onerror = rej;
    i.src = src;
  });
}

export default function ScriptWriting() {
  const root = useRef<HTMLElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const bug = useRef<HTMLSpanElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const hint = useRef<HTMLParagraphElement>(null);
  const [mode, setMode] = useState<"gl" | "still">("gl");

  useEffect(() => {
    const sec = root.current!;
    const canvas = cv.current!;
    if (prefersReducedMotion()) {
      setMode("still");
      return;
    }
    const gl = canvas.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: false });
    if (!gl) {
      setMode("still");
      return;
    }

    let alive = true;
    let stop: (() => void) | null = null;
    let ready = false;
    let p = 0,
      target = 0,
      drawn = -1;
    let camX = 0;
    let rect = { x: 0, y: 0, w: 1, h: 1 };
    let uP: WebGLUniformLocation | null = null,
      uRect: WebGLUniformLocation | null = null,
      uRes: WebGLUniformLocation | null = null;
    const IW = 2048,
      IH = Math.round((2048 * 718.92) / 1282.2);

    const sh = (type: number, src: string) => {
      const o = gl.createShader(type)!;
      gl.shaderSource(o, src);
      gl.compileShader(o);
      return o;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      setMode("still");
      return;
    }
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    uP = gl.getUniformLocation(prog, "uP");
    uRect = gl.getUniformLocation(prog, "uRect");
    uRes = gl.getUniformLocation(prog, "uRes");
    gl.uniform3f(gl.getUniformLocation(prog, "uCol"), 0x66 / 255, 0x0c / 255, 0x23 / 255);
    gl.uniform3f(gl.getUniformLocation(prog, "uWet"), 0x2e / 255, 0x03 / 255, 0x0d / 255);
    gl.uniform1i(gl.getUniformLocation(prog, "uInk"), 0);
    gl.uniform1i(gl.getUniformLocation(prog, "uTime"), 1);

    const tex = (unit: number, src: TexImageSource | ImageData, linear: boolean) => {
      const t = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, linear ? gl.LINEAR : gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, linear ? gl.LINEAR : gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src as TexImageSource);
    };

    const layout = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth,
        h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      // лист во всю ширину; если по высоте не влезает (телефон) — крупнее, и камера едет за пером
      const sc = w >= 760 ? Math.min((w * 0.94) / IW, (h * 0.86) / IH) : (h * 0.6) / IH;
      const dw = IW * sc,
        dh = IH * sc;
      rect = { x: (w - dw) / 2, y: (h - dh) / 2, w: dw, h: dh };
      drawn = -1;
      return dpr;
    };
    let dpr = layout();

    const draw = () => {
      const pen = penAt(p);
      const w = canvas.clientWidth;
      // камера: на узком экране держим перо ближе к центру
      let ox = rect.x;
      if (rect.w > w) {
        const want = w * 0.5 - pen.x * rect.w;
        camX = damp(camX, clamp(want, w - rect.w, 0), 5, 1 / 60);
        ox = camX;
      }
      gl.uniform1f(uP, p);
      gl.uniform4f(uRect, ox * dpr, rect.y * dpr, rect.w * dpr, rect.h * dpr);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      // коровка-перо
      const b = bug.current;
      if (b) {
        const bx = ox + pen.x * rect.w,
          by = rect.y + pen.y * rect.h;
        const on = p > 0.002 && p < 0.998;
        b.style.transform = `translate3d(${bx.toFixed(1)}px, ${by.toFixed(1)}px, 0) rotate(${(78 + pen.dy * 900).toFixed(1)}deg)`;
        b.style.opacity = on ? "1" : "0";
      }
    };

    const read = () => {
      const r = sec.getBoundingClientRect();
      const run = r.height - window.innerHeight;
      const q = clamp(-r.top / Math.max(1, run), 0, 1);
      // письмо — на первых 78% прокрутки, потом выезжает плашка
      target = clamp((q - 0.04) / 0.74, 0, 1);
      card.current?.style.setProperty("--k", clamp((q - 0.8) / 0.16, 0, 1).toFixed(3));
      if (hint.current) hint.current.style.opacity = q < 0.04 ? "" : "0";
    };

    const tick = (dt: number) => {
      if (!ready) return;
      read();
      p = damp(p, target, 7, dt);
      if (Math.abs(p - target) < 0.0004) p = target;
      if (p !== drawn || rect.w > canvas.clientWidth) {
        draw();
        drawn = p;
      }
    };

    // текстуры: svg → холст 2048 (чернила) и карта строк → карта времени
    Promise.all([loadImg("/brand/pattern-script.svg"), loadImg("/images/script-lines.png")]).then(([svg, lines]) => {
      if (!alive) return;
      const c = document.createElement("canvas");
      c.width = IW;
      c.height = IH;
      c.getContext("2d")!.drawImage(svg, 0, 0, IW, IH);
      tex(0, c, true);

      const lw = lines.naturalWidth,
        lh = lines.naturalHeight;
      const lc = document.createElement("canvas");
      lc.width = lw;
      lc.height = lh;
      const lx = lc.getContext("2d", { willReadFrequently: true })!;
      lx.drawImage(lines, 0, 0);
      const src = lx.getImageData(0, 0, lw, lh).data;
      const out = new ImageData(lw, lh);
      const o = out.data;
      for (let y = 0; y < lh; y++)
        for (let x = 0; x < lw; x++) {
          const i = (y * lw + x) * 4;
          const k = src[i]; // номер строки + 1, 0 — пусто
          if (!k) continue;
          const L = k - 1;
          const x0 = SCRIPT_META.x0[L],
            x1 = SCRIPT_META.x1[L];
          const fx = clamp((x / lw - x0) / Math.max(0.001, x1 - x0), 0, 1);
          const t = Math.round(((L + fx) / N) * 65535);
          o[i] = t >> 8;
          o[i + 1] = t & 255;
          o[i + 3] = 255;
        }
      tex(1, out, false);
      ready = true;
      read();
      p = target;
      draw();
    });

    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !stop) stop = onFrame(tick);
      else if (!e.isIntersecting && stop) {
        stop();
        stop = null;
      }
    });
    io.observe(sec);
    const ro = new ResizeObserver(() => {
      dpr = layout();
      if (ready) draw();
    });
    ro.observe(canvas);

    return () => {
      alive = false;
      stop?.();
      io.disconnect();
      ro.disconnect();
    };
  }, []);

  return (
    <section ref={root} className={s.writing} data-mode={mode} aria-label="Страница пишется">
      <TornEdge seed={21} color="var(--cream)" core="rgba(255,255,250,.9)" />
      <div className={s.pin}>
        <div className={s.page}>
          <canvas ref={cv} className={s.canvas} aria-hidden />
          <span className={s.still} aria-hidden />
          <span ref={bug} className={`mask ${s.bug}`} style={{ ["--m" as string]: "url(/brand/ladybug.svg)" }} aria-hidden />
        </div>
        <p ref={hint} className={`hand ${s.hint}`} aria-hidden>
          листайте — страница допишется сама
        </p>
        <div ref={card} className={s.card}>
          <p className="eyebrow">made to be carried · made to be kept</p>
          <h2 className={s.cardTitle}>Каждая страница — чья-то история</h2>
          <p className={s.cardText}>Нам кажется, блокнот только тогда настоящий, когда в нём не осталось чистых страниц.</p>
          <Link href="/constructor" className="btn btn--pink">
            Начать свою
          </Link>
        </div>
      </div>
    </section>
  );
}
