"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import TornEdge from "../paper/TornEdge";
import type { PaperCrumpleState } from "../react-bits/PaperCrumple/PaperCrumple";
import s from "./CrumpleRitual.module.css";

// three.js грузится только когда секция понадобилась (не тормозит первую загрузку)
const PaperCrumple = dynamic(() => import("../react-bits/PaperCrumple/PaperCrumple"), { ssr: false });

/**
 * «Скомкать и отпустить» — журналинг-ритуал на библиотечном PaperCrumple (React Bits).
 * 1) пишешь на листе, 2) жмёшь «скомкать» — лист становится 3D-бумагой, зажимаешь и тянешь,
 * 3) комок можно бросить — он улетает, приходит новый чистый лист.
 */

const PROMPTS = ["то, что не даёт уснуть", "обиду, которую пора отпустить", "«я не успею»", "чужое мнение", "вчерашнюю ошибку"];
const W = 768;
const H = 998;

function paintSheet(text: string, font: string) {
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  g.fillStyle = "#fafad4";
  g.fillRect(0, 0, W, H);
  g.strokeStyle = "rgba(102,12,35,.16)";
  g.lineWidth = 2;
  for (let y = 120; y < H; y += 52) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(W, y);
    g.stroke();
  }
  g.strokeStyle = "rgba(237,167,177,.95)";
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(84, 0);
  g.lineTo(84, H);
  g.stroke();
  g.fillStyle = "#660c23";
  g.font = `46px ${font}`;
  const words = (text || "…").split(/\s+/);
  let line = "";
  let y = 160;
  for (const w of words) {
    const t = line ? `${line} ${w}` : w;
    if (g.measureText(t).width > W - 140 && line) {
      g.fillText(line, 104, y);
      line = w;
      y += 52;
      if (y > H - 40) break;
    } else line = t;
  }
  g.fillText(line, 104, y);
  return c.toDataURL("image/png");
}

type Phase = "write" | "paper" | "crumpled" | "flying";

export default function CrumpleRitual() {
  const ta = useRef<HTMLTextAreaElement>(null);
  const [text, setText] = useState("");
  const [phase, setPhase] = useState<Phase>("write");
  const [src, setSrc] = useState("");
  const [released, setReleased] = useState(0);
  const [resetKey, setResetKey] = useState(0);
  const prompt = PROMPTS[released % PROMPTS.length];

  const toPaper = () => {
    const font = ta.current ? getComputedStyle(ta.current).fontFamily : "cursive";
    setSrc(paintSheet(text.trim(), font));
    setPhase("paper");
  };

  const onState = (st: PaperCrumpleState) => {
    if (st === "crumpled") setPhase("crumpled");
  };

  const throwAway = () => {
    setPhase("flying");
  };

  useEffect(() => {
    if (phase !== "flying") return;
    const t = setTimeout(() => {
      setReleased((n) => n + 1);
      setText("");
      setResetKey((k) => k + 1);
      setPhase("write");
    }, 1100);
    return () => clearTimeout(t);
  }, [phase]);

  return (
    <section className={`section paper-grain ${s.section}`}>
      <TornEdge seed={31} color="var(--bg)" core="rgba(250,250,212,.5)" />
      <div className={`container ${s.grid}`}>
        <div className={s.copy} data-reveal>
          <p className="eyebrow">ритуал</p>
          <h2 className="h2">Скомкать и отпустить</h2>
          <p className="lead">Старая практика тех, кто ведёт дневник: записать то, что тяготит, — и скомкать лист. Попробуйте прямо здесь.</p>
          <ol className={s.steps}>
            <li data-on={phase === "write" ? "1" : "0"}>
              <span className="hand">1</span> напишите на листе {prompt}
            </li>
            <li data-on={phase === "paper" ? "1" : "0"}>
              <span className="hand">2</span> зажмите лист и потяните — он сомнётся
            </li>
            <li data-on={phase === "crumpled" ? "1" : "0"}>
              <span className="hand">3</span> бросьте комок
            </li>
          </ol>
          <p className={`hand ${s.after}`} data-show={released > 0 ? "1" : "0"}>
            отпустили: {released}. а хорошее — записывайте в блокнот ♡
          </p>
          {released > 0 && (
            <Link href="/catalog" className="btn btn--pink">
              Выбрать блокнот
            </Link>
          )}
        </div>

        <div className={s.stage} data-phase={phase}>
          {phase === "write" ? (
            <div className={s.sheetWrap}>
              <div className={s.sheet}>
                <textarea
                  ref={ta}
                  className={`hand ${s.ta}`}
                  value={text}
                  maxLength={160}
                  onChange={(e) => setText(e.target.value)}
                  placeholder={`напишите ${prompt}…`}
                  aria-label="Что вы хотите отпустить"
                />
              </div>
              <button className="btn btn--pink" onClick={toPaper} disabled={!text.trim()}>
                Готово — скомкать
              </button>
            </div>
          ) : (
            <div className={s.paper} data-fly={phase === "flying" ? "1" : "0"}>
              <PaperCrumple
                src={src}
                alt={text || "лист из блокнота"}
                width={320}
                height={416}
                sceneHeight={560}
                releaseBehavior="stay"
                crumpleAmount={1}
                crumpleDuration={1.6}
                foldCount={9}
                wrinkleDepth={0.9}
                paperColor="#f3efc9"
                lightIntensity={1.9}
                shadowOpacity={0.25}
                returnToOrigin={false}
                dragRadius={220}
                resetKey={resetKey}
                onStateChange={onState}
              />
              <div className={s.paperUi}>
                {phase === "paper" && <p className={`hand ${s.hint}`}>зажмите и держите ↘</p>}
                {phase === "crumpled" && (
                  <>
                    <button className="btn btn--pink" onClick={throwAway}>
                      Бросить в лес
                    </button>
                    <button className={`hand ${s.more}`} onClick={() => { setResetKey((k) => k + 1); setPhase("paper"); }}>
                      ещё помять
                    </button>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
