// ui.js — small DOM helpers and the reusable Bolo components.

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

export function buzz(ms = 25) {
  try { navigator.vibrate && navigator.vibrate(ms); } catch { /* not supported */ }
}

const MIC_SVG = `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8.5" y="2.5" width="7" height="12" rx="3.5" fill="#12131f"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3.5M8.5 21.5h7" stroke="#12131f" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`;

// Big round mic. Hold to talk; a quick tap also works (it listens until you stop).
export function micButton({ label, onStart, onStop, small = false }) {
  const btn = h("button", { class: "mic" + (small ? " small" : ""), "aria-label": label, html: MIC_SVG });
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

export function button(label, icon, cls, onClick) {
  return h("button", { class: "btn " + cls, onclick: () => { buzz(); onClick(); } },
    icon ? h("span", { class: "ico", "aria-hidden": "true" }, icon) : null, h("span", {}, label));
}

export function answerButtons({ yesLabel, againLabel, onYes, onAgain }) {
  return h("div", { class: "btn-row" },
    button(yesLabel + " ✓", null, "btn-yes", onYes),
    button(againLabel + " ↻", null, "btn-again", onAgain));
}

export function illustration(emoji, blob = "var(--lavender)", small = false) {
  const size = small === "xs" ? " xs" : small ? " sm" : "";
  return h("div", { class: "illus" + size, style: `--blob:${blob}`, "aria-hidden": "true" },
    h("div", { class: "blob" }),
    h("i", { class: "bit b1" }), h("i", { class: "bit b2" }), h("i", { class: "bit b3" }), h("i", { class: "bit b4" }),
    h("div", { class: "emoji" }, emoji));
}

export function journeyBar(plan, current) {
  const bar = h("div", { class: "journey", role: "img", "aria-label": `Stop ${current + 1} of ${plan.length}` });
  plan.forEach((s, i) => {
    if (i > 0) bar.append(h("span", { class: "line" }));
    const cls = s.status === "done" ? "dot done" : i === current ? "dot now" : "dot";
    bar.append(h("span", { class: cls }, s.status === "done" ? "✓" : i === current ? String(i + 1) : ""));
  });
  return bar;
}

export function caption() {
  return h("div", { class: "caption", "aria-live": "polite" });
}

export function setCaption(el, text) {
  if (!el) return;
  el.innerHTML = "";
  if (text) el.append(h("span", { class: "spk", "aria-hidden": "true" }, "🔊"), h("span", {}, text));
}

export function waveform() {
  return h("div", { class: "wave", "aria-hidden": "true" }, ...Array.from({ length: 7 }, () => h("span")));
}

export function toast(root, text, ms = 2600) {
  const el = h("div", { class: "toast", role: "status" }, text);
  root.append(el);
  setTimeout(() => el.remove(), ms);
}

export function confetti(root) {
  const box = h("div", { class: "confetti", "aria-hidden": "true" });
  const colours = ["#f6a3ea", "#38c6ef", "#3557e8", "#ffc93c", "#2fd3c3", "#f47b3a"];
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
