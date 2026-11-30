// i18n.js — loads all strings and fills in {placeholders}.
// Params can be plain values or per-language objects like {en: "...", hi: "..."}.

let STRINGS = {};
export const LANGS = [
  { code: "hi", speech: "hi-IN", tint: "t-cyan" },
  { code: "bn", speech: "bn-IN", tint: "t-pink" },
  { code: "ta", speech: "ta-IN", tint: "t-peri" },
  { code: "te", speech: "te-IN", tint: "t-blue" },
  { code: "mr", speech: "mr-IN", tint: "t-pink" },
  { code: "en", speech: "en-IN", tint: "t-white" },
];

export async function loadStrings() {
  const res = await fetch("data/i18n.json");
  STRINGS = await res.json();
}

export function speechCode(lang) {
  return (LANGS.find((l) => l.code === lang) || LANGS[LANGS.length - 1]).speech;
}

// Pick the right language from a {en, hi, ...} object.
export function pick(obj, lang) {
  if (obj == null) return "";
  if (typeof obj !== "object") return String(obj);
  return obj[lang] ?? obj.en ?? Object.values(obj)[0] ?? "";
}

export function t(key, params = {}, lang = "en") {
  const table = STRINGS[lang] || {};
  let s = table[key] ?? (STRINGS.en || {})[key] ?? key;
  return s.replace(/\{(\w+)\}/g, (_, name) => {
    const v = params[name];
    if (v === undefined) return "";
    if (typeof v === "function") return v(lang);
    return pick(v, lang);
  });
}

// True when this language has its own string for the key (not an English fallback).
export function hasOwn(key, lang) {
  return Boolean(STRINGS[lang] && STRINGS[lang][key]);
}
