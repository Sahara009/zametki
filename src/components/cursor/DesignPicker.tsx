"use client";

import { useEffect, useState } from "react";
import { prefs, usePrefs, type CursorMode } from "@/lib/prefs";
import CursorBug from "./CursorBug";
import CursorCompanion from "./CursorCompanion";
import s from "./DesignPicker.module.css";

const CURSORS: { id: CursorMode; label: string }[] = [
  { id: "bug", label: "Коровка" },
  { id: "companion", label: "Спутник" },
  { id: "native", label: "Обычный" },
];

/**
 * Включает выбранный курсор и показывает панельку, где заказчица переключает варианты.
 * Когда выбор сделан — выставьте DEFAULT_PREFS в lib/prefs-boot.ts и SHOW_PICKER = false.
 */
export const SHOW_PICKER = true;

export default function DesignPicker() {
  const p = usePrefs();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;

  return (
    <>
      {p.cursor === "bug" && <CursorBug />}
      {p.cursor === "companion" && <CursorCompanion />}
      {SHOW_PICKER && (
        <div className={s.picker} data-open={open ? "1" : "0"} data-hide-loading>
          <button className={s.toggle} onClick={() => setOpen((o) => !o)} aria-expanded={open}>
            {open ? "×" : "Варианты"}
          </button>
          {open && (
            <div className={s.body}>
              <p className={s.title}>выбор для заказчицы</p>
              <p className={s.label}>курсор</p>
              <div className={s.seg}>
                {CURSORS.map((c) => (
                  <button key={c.id} data-on={p.cursor === c.id ? "1" : "0"} onClick={() => prefs.set({ cursor: c.id })}>
                    {c.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
}
