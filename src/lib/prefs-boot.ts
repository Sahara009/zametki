// Общие для сервера и клиента: типы, значения по умолчанию и inline-скрипт для <head>.
export type CursorMode = "bug" | "companion" | "native";
export type FontMode = "unicase" | "philosopher" | "kurale" | "wremena";
export interface Prefs {
  cursor: CursorMode;
  font: FontMode;
}
export const PREFS_KEY = "zj-prefs-v1";
export const THEME_KEY = "zj-theme";
export type Theme = "dark" | "light";
export const DEFAULT_PREFS: Prefs = { cursor: "bug", font: "wremena" };

/** выставляет атрибуты <html> до первой отрисовки, чтобы не было мигания шрифта/курсора */
export const prefsBootScript = `try{var p=JSON.parse(localStorage.getItem('${PREFS_KEY}')||'{}');document.documentElement.dataset.cursor=p.cursor||'${DEFAULT_PREFS.cursor}';document.documentElement.dataset.font=p.font||'${DEFAULT_PREFS.font}';document.documentElement.dataset.theme=localStorage.getItem('${THEME_KEY}')||'dark'}catch(e){document.documentElement.dataset.theme='dark';document.documentElement.dataset.cursor='${DEFAULT_PREFS.cursor}';document.documentElement.dataset.font='${DEFAULT_PREFS.font}'}`;
