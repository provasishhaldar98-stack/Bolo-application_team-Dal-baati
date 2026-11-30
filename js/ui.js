// ui.js — small DOM helpers and the reusable Bolo components
// (Soft/Button, Soft/Tag, Soft/Caption, Soft/Mic, journey pill, voice dock).

import { ICON, mascot } from "./art.js";

export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === "class") el.className = v;
    else if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === "html") el.innerHTML = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const c of children.flat()) {
    if (c == null || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

// An element holding trusted SVG markup from art.js.
export const art = (markup, cls = "art") => h("div", { class: cls, "aria-hidden": "true", html: markup });
export const icon = (name) => h("span", { class: "i", "aria-hidden": "true", html: ICON[name] });

export function buzz(ms = 25) {
  try { navigator.vibrate && navigator.vibrate(ms); } catch { /* not supported */ }
}

// Headline: first part Regular, last part SemiBold (as in Figma).
// Pass two strings, or one string to split before its last two words.
export function headline(a, b, cls = "") {
  let first = a, second = b;
  const sentence = String(a).match(/^(.+?[.।])\s+(.+)$/u);
  if (second == null && String(a).includes("|")) [first, second] = String(a).split("|");
  else if (second == null && sentence) [, first, second] = sentence;
  else if (second == null) {
    const words = String(a).trim().split(/\s+/);
    const cut = words.length <= 2 ? words.length - 1 : words.length - 2;
    first = words.slice(0, cut).join(" ");
    second = words.slice(cut).join(" ");
  }
  return h("h1", { class: "headline " + cls }, first ? first + " " : "", h("b", {}, second));
}

// Big round mic. Hold to talk; a quick tap also works (it listens until you stop).
export function micButton({ label, onStart, onStop, listening }) {
  const btn = h("button", { class: "mic" + (listening ? " listening" : ""), "aria-label": label, html: ICON.mic });
  let downAt = 0;
  const start = (e) => {
    e.preventDefault();
    if (btn.classList.contains("listening")) { onStop && onStop(); return; }
    downAt = Date.now();
    buzz(30);
    onStart && onStart();
  };
  const end = () => {
    // Held for a while = push-to-talk: stop when released.
    if (downAt && Date.now() - downAt > 450) onStop && onStop();
    downAt = 0;
  };
  btn.addEventListener("pointerdown", start);
  btn.addEventListener("pointerup", end);
  btn.addEventListener("pointerleave", end);
  btn.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") start(e); });
  return btn;
}

// Voice dock: lavender arc, big pink mic in the middle, optional round buttons left/right.
export function dock({ mic, label, left, right }) {
  return h("div", { class: "dock" }, h("div", { class: "arc" }), mic, left || null, right || null,
    h("div", { class: "label" }, label));
}

// Round button with a label under it, used at the sides of the dock.
export function sideButton({ side, tone, markup, isIcon, label, pressed, onClick }) {
  const b = h("button", { class: `side ${side} ${tone}`, "aria-label": label, onclick: () => { buzz(); onClick(b); } },
    h("span", { class: "disc" + (isIcon ? " icon" : ""), html: markup }), h("span", {}, label));
  if (pressed != null) b.setAttribute("aria-pressed", String(pressed));
  return b;
}

// Pill button: label on the left, round icon on the right.
export function button(label, iconName, tone, onClick) {
  return h("button", { class: "btn btn-" + tone, onclick: () => { buzz(); onClick(); } },
    h("span", {}, label), iconName ? h("span", { class: "ico", "aria-hidden": "true", html: ICON[iconName] }) : null);
}

export function answerButtons({ yesLabel, againLabel, onYes, onAgain }) {
  return [button(yesLabel, "check", "cyan", onYes), button(againLabel, "again", "white", onAgain)];
}

export function tag(text, tone = "") {
  return h("span", { class: "tag " + tone }, text);
}

// Journey pill (top right): done = cyan tick, current = big ink ring, later = small dot.
export function journeyBar(plan, current) {
  const bar = h("div", { class: "journey", role: "img", "aria-label": `Stop ${Math.min(current + 1, plan.length)} of ${plan.length}` });
  plan.forEach((s, i) => {
    if (i > 0) bar.append(h("span", { class: "link" + (i <= current ? " on" : "") }));
    if (s.status === "done") bar.append(h("span", { class: "dot done", html: ICON.check }));
    else bar.append(h("span", { class: i === current ? "dot now" : "dot" }));
  });
  return bar;
}

export function caption() {
  return h("div", { class: "caption", "aria-live": "polite" });
}

export function setCaption(el, text) {
  if (!el) return;
  el.innerHTML = "";
  if (text) el.append(h("span", { class: "m", "aria-hidden": "true", html: mascot() }), h("span", { class: "bubble" }, text));
}

// What the patient said (Listening): dark bubble with a small pink mic avatar on the right.
export function patientCaption(text) {
  return h("div", { class: "pcap", "aria-live": "polite" },
    h("p", {}, text), h("span", { class: "mini", "aria-hidden": "true", html: ICON.mic }));
}

export function toast(root, text, ms = 2600) {
  const el = h("div", { class: "toast", role: "status" }, text);
  root.append(el);
  setTimeout(() => el.remove(), ms);
}

export function confetti(root) {
  const box = h("div", { class: "confetti", "aria-hidden": "true" });
  const colours = ["#f5a3ee", "#3ccdf0", "#3d63e6", "#ffc93c", "#14c8b4", "#6d4aff"];
  for (let i = 0; i < 60; i++) {
    const p = h("i");
    p.style.left = Math.random() * 100 + "%";
    p.style.background = colours[i % colours.length];
    p.style.animationDuration = 2 + Math.random() * 2.5 + "s";
    p.style.animationDelay = Math.random() * 0.8 + "s";
    box.append(p);
  }
  root.append(box);
  setTimeout(() => box.remove(), 5500);
}
