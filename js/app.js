// app.js — Bolo: state, screen router and all screens.
// The screens follow the Figma page "Bolo screens · restyled" one to one:
// 01 Language → 02 Home → 03 Listening → 04 Confirm → 05 Your plan → 06 Walk → 07 Arrived · Registration
// → 08 Walk · Floor 2 → 09 Arrived · Doctor → 10 What did the doctor say? → 11 Plan updated
// → 12 Arrived · Blood test → 13 Medicine check → 14 All done.  Help: 15 Didn't hear, 16 Which one?
// Wheelchair ON swaps 06 and 08 for the step-free versions (06b, 08b).
// Screen text is English, as in the design. Bolo's spoken line (the caption) uses the chosen language.

import { loadStrings, t, pick, speechCode, LANGS } from "./i18n.js";
import { speak, listen, stopListening, stopSpeaking, canListen } from "./voice.js";
import { matchDepartment, detectLanguage, parseDoctorSaid } from "./intent.js";
import { newPlan, addTests, currentIndex, planText } from "./plan.js";
import { checkMedicines, counterFor, readPrescription } from "./prescription.js";
import { loadNotices, addNotice, removeNotice } from "./staff.js";
import { h, art, button, answerButtons, headline, tag, dock, sideButton, journeyBar, caption, setCaption, patientCaption, micButton, toast, confetti, buzz } from "./ui.js";
import * as A from "./art.js";
import { ICON } from "./art.js";

// ---------------------------------------------------------------- state
const state = {
  lang: "hi",
  wheelchair: false,
  family: false,
  dept: null,
  plan: [],
  fails: 0,
  heard: "",
  meds: null,
  greeted: false,
  notices: [],
  listenCtx: null,
};
let H = null;  // hospital.json
let P = null;  // pharmacy.json
const history = [];
let root, cap; // phone element, current caption element

try { const saved = localStorage.getItem("bolo.lang"); if (saved) state.lang = saved; } catch { /* ignore */ }

// ---------------------------------------------------------------- helpers
const place = (id) => H.places[id];
const EN_SHORT = { registration: "Registration", pharmacy: "Medicines", lab: "Blood test", xray: "X-ray" };
const nameEn = (id) => EN_SHORT[id] || place(id).name.en;           // on-screen name (English, as in Figma)
const nameIn = (id, lang) => pick(place(id).name, lang);            // spoken name

function pharmacyCounter() {
  if (state.meds) return state.meds.mainCounter;
  return counterFor(place("pharmacy").label[1], state.notices);
}
function labelEn(id) {
  if (id === "pharmacy") return "Counter " + pharmacyCounter();
  const [kind, n] = place(id).label;
  return (kind === "room" ? "Room " : "Counter ") + n;
}
function labelIn(id, lang) {
  if (id === "pharmacy") return t("label.counter", { n: pharmacyCounter() }, lang);
  const [kind, n] = place(id).label;
  return t("label." + kind, { n }, lang);
}
const ORD_HI = { 1: "पहली", 2: "दूसरी", 3: "तीसरी", 4: "चौथी" };

// Speak a caption line in the chosen language and show it next to the mascot.
// If the phone has no voice for this language, it speaks the English line instead.
let lastSpeech = Promise.resolve();
function say(key, params = {}) {
  const text = t(key, params, state.lang);
  setCaption(cap, text);
  lastSpeech = speak(text, speechCode(state.lang), { text: t(key, params, "en"), code: "en-IN" });
  return lastSpeech;
}

// ---------------------------------------------------------------- router
function go(name, params = {}, opts = {}) {
  if (opts.replace) history.pop();
  if (opts.reset) history.length = 0;
  history.push({ name, params });
  render(false);
}

function back() {
  if (history.length <= 1) return;
  stopListening();
  history.pop();
  buzz(15);
  render(true);
}

function render(isBack) {
  const { name, params } = history[history.length - 1];
  const screen = SCREENS[name](params);
  const el = frame(screen, isBack, name);
  root.querySelector(".screen")?.remove();
  root.append(el);
  if (name !== "listening") stopListening();
  const tok = ++hfToken;
  lastSpeech = Promise.resolve();
  if (screen.onEnter) screen.onEnter();
  armHandsFree(name, params, tok, el);
}

// ---------------------------------------------------------------- hands-free
// After Bolo speaks, the phone keeps listening, so every step can be done by voice:
// "pahunch gaya", "haan", "next", "phir se", "peeche", or a place name. No taps needed
// after the first language tap (browsers need one tap before they allow the mic).
let hfToken = 0;
let unlocked = false;
["pointerdown", "keydown"].forEach((ev) => window.addEventListener(ev, () => { unlocked = true; }, { capture: true }));
const NO_HF = new Set(["language", "listening", "rxread", "staff"]);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function armHandsFree(name, params, tok, el) {
  if (!canListen || !unlocked || NO_HF.has(name)) return;
  await lastSpeech;
  await wait(250);
  const mic = el.querySelector(".dock .mic");
  let quickFails = 0;
  while (tok === hfToken && !document.hidden) {
    const started = Date.now();
    mic && mic.classList.add("listening");
    const res = await listen(speechCode(state.lang));
    mic && mic.classList.remove("listening");
    if (tok !== hfToken) return;
    if (["not-allowed", "service-not-allowed", "unsupported", "network"].includes(res.error)) return;
    if (Date.now() - started < 600) { if (++quickFails > 3) return; await wait(500); continue; }
    quickFails = 0;
    if (!res.alternatives.length || !res.alternatives[0].text) continue;
    if (voiceCommand(name, params, res.alternatives, el)) {
      // Same screen still showing (e.g. "say again" repeated the step): wait for Bolo, then listen again.
      await wait(60);
      if (tok !== hfToken) return;
      await lastSpeech;
      await wait(250);
    }
  }
}

// Word lists: whole words, or the start of a longer word (so "pahunch" also catches "pahunche").
const W = {
  no: ["no", "nahi", "nahin", "nai", "galat", "wrong", "नहीं", "नही", "गलत", "না", "இல்லை", "కాదు", "లేదు", "नाही", "चूक"],
  again: ["again", "repeat", "say again", "once more", "phir se", "fir se", "dobara", "dubara", "samjha nahi", "फिर से", "दोबारा", "दुबारा", "आবার", "আবার", "மீண்டும்", "మళ్ళీ", "पुन्हा"],
  back: ["back", "go back", "peeche", "piche", "pichhe", "wapas", "vapas", "पीछे", "वापस", "পেছনে", "பின்னால்", "వెనక్కి", "मागे"],
  next: ["aage kya", "aage kia", "age kya", "ab kya", "what next", "what's next", "whats next", "what now", "next step", "aage kahan",
    "आगे क्या", "अब क्या", "आगे कहाँ", "আরপর কী", "এরপর কী", "এবার কী", "அடுத்து என்ன", "తర్వాత ఏంటి", "తర్వాత ఏమిటి", "पुढे काय"],
  yes: ["le chalo", "ले चलो", "নিয়ে চলো", "கூட்டிச் செல்", "తీసుకెళ్ళు", "घेऊन चला", "पोहोचलो", "पोहोचले", "পৌঁছে গেছি",
    "yes", "yeah", "yep", "ok", "okay", "haan", "han", "haa", "ji", "haanji", "sahi", "theek", "thik", "correct", "right", "sure",
    "reached", "reach", "i am here", "i'm here", "here", "pahunch", "pahuch", "puhunch", "aa gaya", "aa gayi", "aa gaye", "aagaya",
    "dikh gaya", "dikh gayi", "dikh raha", "see it", "i see", "found", "done", "finished", "ho gaya", "hogaya", "ho gayi", "mil gaya",
    "next", "aage", "chalo", "let's go", "lets go", "go", "start", "take me", "le chalo", "got it",
    "हाँ", "हां", "जी", "सही", "ठीक", "पहुँच", "पहुंच", "पहुच", "आ गया", "आ गई", "आ गए", "आ गयी", "दिख गया", "दिख गई", "दिख रहा",
    "हो गया", "हो गई", "मिल गया", "अगला", "आगे", "चलो", "चलिए", "ओके", "यस", "डन", "नेक्स्ट", "रीच",
    "হ্যাঁ", "ঠিক", "পৌঁছে", "এসে গেছি", "হয়ে গেছে", "চলো", "ஆம்", "சரி", "வந்துட்டேன்", "வந்தேன்", "முடிந்தது",
    "అవును", "సరే", "చేరుకున్నాను", "వచ్చాను", "అయిపోయింది", "बरोबर", "पोहोचलो", "पोहोचले", "आलो", "झालं", "झाले"],
};
const TILE_WORDS = [
  ["registration", "register", "parchi", "slip", "पर्ची", "रजिस्ट्रेशन", "निबंधन"],
  ["doctor", "daktar", "डॉक्टर", "डाक्टर", "ডাক্তার", "மருத்துவர்", "డాక్టర్"],
  ["blood", "khoon", "test", "jaanch", "jaanch", "खून", "जांच", "जाँच", "रक्त", "রক্ত", "இரத்த", "రక్త"],
  ["medicine", "medicines", "dawai", "dawa", "pharmacy", "दवा", "दवाई", "औषध", "ওষুধ", "மருந்து", "మందు"],
];
function tokensOf(text) { return String(text).toLowerCase().replace(/[.,!?।॥"“”]/g, " ").replace(/\s+/g, " ").trim(); }
function said(text, list) {
  const sp = " " + text + " ";
  const toks = text.split(" ");
  return list.some((w) => {
    const k = w.toLowerCase();
    if (k.includes(" ")) return sp.includes(" " + k + " ") || sp.includes(" " + k);
    return toks.some((tk) => tk === k || (k.length >= 4 && tk.startsWith(k)));
  });
}

// Runs the screen's action for what was said. Returns true when it acted.
function voiceCommand(name, params, alternatives, el) {
  const text = alternatives.map((a) => tokensOf(a.text)).join(" ");
  const fire = (btn) => { if (!btn) return false; btn.click(); return true; };
  const btns = [...el.querySelectorAll(".btn")];
  const primary = btns.find((b) => !b.classList.contains("btn-white"));
  const secondary = btns.find((b) => b.classList.contains("btn-white"));

  if (name === "home" || name === "rx") {
    if (said(text, W.back) && name === "rx") { back(); return true; }
    const ctx = name === "home" ? "home" : "doctor";
    history.push({ name: "listening", params: { ctx } });
    handleHeard(ctx, alternatives);
    return true;
  }
  if (name === "which") {
    const r = matchDepartment(alternatives, H.intents);
    const opts = params.options;
    let pick = r.dept && opts.includes(r.dept) ? r.dept : r.options && r.options.find((o) => opts.includes(o));
    if (!pick && said(text, ["first", "pehla", "pehle", "पहला", "पहले"])) pick = opts[0];
    if (!pick && said(text, ["second", "doosra", "dusra", "दूसरा", "दूसरे"])) pick = opts[1];
    if (pick) { startPlan(pick); return true; }
    if (said(text, W.back)) { back(); return true; }
    return false;
  }
  if (name === "tiles") {
    const i = TILE_WORDS.findIndex((words) => said(text, words));
    if (i >= 0) return fire(el.querySelectorAll(".tile")[i]);
    if (said(text, W.back)) { back(); return true; }
    return false;
  }
  // A button's own words ("start again", "take me there", "send plan to family").
  const byLabel = btns.find((b) => { const l = tokensOf(b.textContent); return l.length > 3 && (" " + text + " ").includes(" " + l + " "); });
  if (byLabel) return fire(byLabel);
  if (name === "alldone") {
    if (said(text, ["family", "send", "bhejo", "share", "परिवार", "भेजो", "भेजें"])) return fire(primary);
    if (said(text, ["home", "होम", "घर", "ghar", "होम पेज"])) { go("home", {}, { reset: true }); return true; }
    if (said(text, W.again) || said(text, ["start", "new", "naya", "नया", "शुरू", "শুরু", "தொடங்கு", "మొదలు", "सुरू"])) return fire(secondary);
    return false;
  }
  if (said(text, W.back)) { back(); return true; }
  // "Aage kya?" = tell me the next direction. While walking, that means repeat the direction.
  if (said(text, W.next)) {
    if (name === "walk") { render(false); return true; }
    return fire(primary);
  }
  if (said(text, W.no) || said(text, W.again)) {
    if (secondary) return fire(secondary);
    render(false); return true;          // say this step again
  }
  if (said(text, W.yes)) return fire(primary);
  return false;
}

// Shared frame: header (back + title or journey), body, footer.
// Screens put CAP where the caption sits.
const CAP = Symbol("caption");
// What to say on each screen (shown as a small "Say …" line above the buttons or mic).
const CUES = {
  home: ["q_where"], confirm: ["q_yes", "q_no"], plan: ["q_next"], walk: ["q_reached", "q_next"],
  arrived: ["q_done", "q_next"], rx: ["q_doctor"], rxcheck: ["q_yes"], medcheck: ["q_buy", "q_next"],
  alldone: ["q_new"], tiles: ["q_place"],
};
function withCue(s, name) {
  const bottom = (s.bottom || []).map((c) => (c === CAP ? cap : c)).filter(Boolean);
  if (!CUES[name] || !canListen) return bottom;
  const cue = sayCue(CUES[name]);
  const label = s.dock && s.dock.querySelector(".label");
  if (label) { label.replaceChildren(cue); label.classList.add("cue"); return bottom; }   // mic screens: the cue sits under the mic
  const i = bottom.findIndex((el) => el.classList && ["btn", "tiles", "pair"].some((c) => el.classList.contains(c)));
  if (i < 0) bottom.push(cue); else bottom.splice(i, 0, cue);
  return bottom;
}
function frame(s, isBack, name) {
  const backBtn = h("button", { class: "back", "aria-label": "Back", onclick: back, html: ICON.back });
  const header = s.header === false ? null : h("div", { class: "header" },
    s.noBack ? null : backBtn,
    s.title ? h("div", { class: "top-title" }, s.title) : null,
    s.right || null);
  cap = caption();
  const body = (s.content || []).map((c) => (c === CAP ? cap : c));
  const el = h("section", { class: `screen bg-${s.bg || "peri"} ${s.cls || ""} ${isBack ? "back-anim" : ""}` },
    header, ...body, h("div", { class: "flex" }), ...withCue(s, name), s.dock || null);
  if (s.dock) el.classList.add("has-dock");

  // Swipe from the left edge to go back.
  let sx = null;
  el.addEventListener("touchstart", (e) => { const x = e.touches[0].clientX - el.getBoundingClientRect().left; sx = x < 28 ? e.touches[0].clientX : null; }, { passive: true });
  el.addEventListener("touchend", (e) => { if (sx != null && e.changedTouches[0].clientX - sx > 70) back(); sx = null; });
  return el;
}

// Voice cue: tells people what they can say on this screen, in their language.
function sayCue(keys) {
  const parts = [];
  keys.forEach((k, i) => { if (i) parts.push(" or "); parts.push(h("b", { lang: state.lang }, "“" + t(k, {}, state.lang) + "”")); });
  return h("p", { class: "say-cue" }, h("span", { class: "say-mic", "aria-hidden": "true", html: ICON.mic }), "Say ", ...parts);
}

function longPress(el, ms, fn) {
  let timer = null;
  el.addEventListener("pointerdown", () => { el.classList.add("pressing"); timer = setTimeout(() => { buzz(60); fn(); }, ms); });
  ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => el.addEventListener(ev, () => { el.classList.remove("pressing"); clearTimeout(timer); }));
}

// ---------------------------------------------------------------- art per place
const STOP_KIND = { registration: "reg", cardiology: "heart", lab: "blood", pharmacy: "med" };
function stopIcon(id) {
  const kind = STOP_KIND[id];
  if (kind) return h("span", { class: "stop-ic", "aria-hidden": "true", html: A.stopIcon(kind) });
  return h("span", { class: "stop-ic emoji", "aria-hidden": "true" }, place(id).icon);
}
function deptArt(id) {
  if (id === "orthopaedics") return A.boneArt();
  if (id === "dermatology") return A.handArt();
  return A.doctorArt(id === "cardiology" ? "heart" : place(id).icon);
}

// ---------------------------------------------------------------- journey logic
const stopIndex = () => currentIndex(state.plan);
const currentStop = () => state.plan[stopIndex()];

function markCurrentDone() {
  const s = currentStop();
  if (s) s.status = "done";
}

function startPlan(dept) {
  state.dept = dept;
  state.plan = newPlan(dept);
  state.meds = null; state.fails = 0;
  go("plan");
}

// What to do after a stop is done, following the Figma flow.
function nextStop() {
  const s = currentStop();
  if (!s) return go("alldone");
  const kind = place(s.id).kind;
  if (kind === "registration" || kind === "doctor") return go("walk");
  if (kind === "lab") return go("walk");                 // 11 → 12
  return go("medcheck");                                    // 12 → 13
}

// One walk screen per stop, as in the design.
function walkCopy() {
  const s = currentStop();
  const p = place(s.id);
  const wc = state.wheelchair;
  if (p.kind === "registration") {
    return wc
      ? { a: "Ramp to the lift,", b: "turn right", key: "c_walk_ramp", params: {}, art: A.liftArt(true, "right"), ok: "I see it" }
      : { a: "Go to the lift,", b: "turn right", key: "c_walk_lift", params: {}, art: A.liftArt(false, "right"), ok: "I see it" };
  }
  if (p.kind === "lab") {
    const n = p.label[1];
    return { a: `Turn ${p.side},`, b: `go to Counter ${n}`, key: "c_walk_lab",
      params: { n, side: (lang) => t("side." + p.side, {}, lang) }, art: A.walkArt(p.side, wc), ok: "Reached" };
  }
  if (p.kind === "pharmacy") {
    const n = pharmacyCounter();
    return { a: `Turn ${p.side},`, b: `go to Counter ${n}`, key: "c_walk_pharm",
      params: { n, side: (lang) => t("side." + p.side, {}, lang) }, art: A.walkArt(p.side, wc), ok: "Reached" };
  }
  if (p.floor > 0) {
    const n = p.floor;
    const params = { n, o: ORD_HI[n] || String(n) };
    return wc
      ? { a: "Cross the ramp,", b: `lift to floor ${n}`, key: "c_walk_floor_wc", params, art: A.stairsLiftArt(true, n), ok: "Reached" }
      : { a: "Take the lift to", b: `floor ${n}`, key: "c_walk_floor", params, art: A.stairsLiftArt(false, n), ok: "Reached" };
  }
  const side = p.side;
  return { a: "Walk to", b: labelEn(s.id), key: "c_walk_ground",
    params: { label: (lang) => labelIn(s.id, lang), side: (lang) => t("side." + side, {}, lang) },
    art: A.walkArt(side, wc), ok: "Reached" };
}

// ---------------------------------------------------------------- voice handling
function failed(ctx) {
  state.fails += 1;
  if (state.fails >= 2) {
    state.fails = 0;
    return go("tiles", { ctx, noisy: true }, { replace: true });
  }
  back();
  say("c_heard_not");
}

function handleHeard(ctx, alternatives) {
  const heard = alternatives[0]?.text || "";
  if (!heard) return failed(ctx);

  if (ctx === "staff") {
    state.notices = addNotice(heard);
    toast(root, "✓ " + heard);
    return back();
  }

  // Reply in the language the person mostly spoke.
  state.lang = detectLanguage(heard, state.lang);

  if (ctx === "home") {
    const r = matchDepartment(alternatives, H.intents);
    state.heard = heard;
    if (r.status === "ok") { state.fails = 0; return go("confirm", { dept: r.dept }, { replace: true }); }
    if (r.status === "unsure") { state.fails = 0; return go("which", { options: r.options }, { replace: true }); }
    return failed(ctx);
  }

  if (ctx === "doctor") {
    const r = parseDoctorSaid(heard, H);
    if (!r.tests.length && !r.medicines) return failed(ctx);
    state.fails = 0;
    return applyDoctor(r.tests, { replace: true });
  }
}

function startListening(ctx) {
  if (!canListen) {
    toast(root, t("no_voice", {}, state.lang));
    return go("tiles", { ctx, noisy: false });
  }
  go("listening", { ctx });
}

function applyDoctor(tests, opts = {}) {
  state.plan.forEach((s) => { s.isNew = false; });
  state.plan = addTests(state.plan, tests);
  go("plan", { updated: true }, opts);
}

// Test hook: window.bolo.hear("mujhe heart ke doctor ko dikhana hai")
window.bolo = {
  hear(text, confidence = 0.9) {
    const ctx = state.listenCtx || (history[history.length - 1]?.name === "rx" ? "doctor" : "home");
    stopListening();
    if (history[history.length - 1]?.name !== "listening") history.push({ name: "listening", params: { ctx } });
    handleHeard(ctx, [{ text, confidence }]);
  },
  // Test hook: window.bolo.voice("pahunch gaya") runs a hands-free voice command on this screen.
  voice(text) {
    const { name, params } = history[history.length - 1];
    return voiceCommand(name, params, [{ text, confidence: 0.9 }], root.querySelector(".screen"));
  },
  state,
};

// ---------------------------------------------------------------- screens
const SCREENS = {
  // 01 · Language
  language() {
    const grid = h("div", { class: "lang-grid" });
    LANGS.forEach((l) => {
      const tile = h("button", {
        class: `lang-tile ${l.tint} ${l.code === state.lang ? "sel" : ""}`,
        lang: l.code,
        onclick: () => {
          buzz();
          state.lang = l.code;
          try { localStorage.setItem("bolo.lang", l.code); } catch { /* ignore */ }
          grid.querySelectorAll(".lang-tile").forEach((x) => x.classList.toggle("sel", x === tile));
          say("greet");
          setTimeout(() => { if (history.length > 1) back(); else go("home", {}, { replace: true }); }, 1100);
        },
      }, h("span", { class: "lang-name" }, t("lang_name", {}, l.code)),
      h("span", { class: "listen" }, "Listen", h("span", { class: "play", html: ICON.speaker })));
      grid.append(tile);
    });
    return {
      header: history.length > 1 ? undefined : false,
      content: [
        h("div", { style: "height:8px" }),
        headline("Choose", "your language", "h36"),
        h("p", { class: "sub" }, "Tap one. Bolo will speak it."),
        art(A.languageArt(), "art lang"),
        CAP,
      ],
      bottom: [grid],
      onEnter() { setCaption(cap, t("c_lang", {}, state.lang)); },
    };
  },

  // 02 · Home
  home() {
    const hosp = h("button", { class: "hosp", "aria-label": "You are at " + H.name.en + ". Long press to change language" },
      h("span", { class: "pin", html: ICON.pin }),
      h("span", { class: "hosp-text" }, h("small", {}, "You are at"), h("strong", {}, H.shortName || H.name.en)));
    longPress(hosp, 700, () => go("language"));
    const wc = sideButton({ side: "l", tone: "blue", markup: '<img src="assets/toggle-wheelchair.svg" alt="" width="64" height="64">', label: "Wheelchair", pressed: state.wheelchair, onClick: (b) => {
      state.wheelchair = !state.wheelchair; b.setAttribute("aria-pressed", String(state.wheelchair));
      if (state.wheelchair) say("step_free"); else setCaption(cap, t("c_home", {}, state.lang));
    } });
    const fam = sideButton({ side: "r", tone: "cyan", markup: '<img src="assets/toggle-family.svg" alt="" width="64" height="64">', label: "Family", pressed: state.family, onClick: (b) => {
      state.family = !state.family; b.setAttribute("aria-pressed", String(state.family));
    } });
    return {
      header: false,
      content: [
        hosp,
        h("div", { style: "height:4px" }),
        art(A.hospitalArt(), "art home"),
        h("div", { style: "height:14px" }),
        headline("Namaste,\nwhere do you", "need to go?", "h34"),
        h("div", { style: "height:12px" }),
        CAP,
      ],
      dock: dock({ mic: micButton({ label: "Hold and speak", onStart: () => startListening("home") }), label: "Hold and speak", left: wc, right: fam }),
      onEnter() {
        if (!state.greeted) { state.greeted = true; say("c_home"); }
        else setCaption(cap, t("c_home", {}, state.lang));
      },
    };
  },

  // 03 · Listening
  listening({ ctx }) {
    const bubble = patientCaption("…");
    const stop = () => stopListening();
    const mic = micButton({ label: "Release to send", onStart: stop, onStop: stop, listening: true });
    return {
      content: [
        h("div", { style: "height:8px" }),
        art(A.listenArt(), "art listen"),
        h("div", { style: "height:12px" }),
        ctx === "doctor" ? headline("What did the", "doctor say?", "h34") : headline("I am", "listening…", "h34"),
        h("div", { style: "height:14px" }),
        bubble,
      ],
      dock: dock({ mic, label: "Release to send" }),
      async onEnter() {
        state.listenCtx = ctx;
        const res = await listen(speechCode(state.lang), { onInterim: (txt) => { bubble.querySelector("p").textContent = "“" + txt + "”"; } });
        if (history[history.length - 1].name !== "listening") return; // left the screen already
        state.listenCtx = null;
        if (["not-allowed", "service-not-allowed", "unsupported", "start-failed", "network"].includes(res.error)) {
          toast(root, t(res.error === "network" ? "no_voice" : "mic_blocked", {}, state.lang));
          return go("tiles", { ctx, noisy: false }, { replace: true });
        }
        handleHeard(ctx, res.alternatives);
      },
    };
  },

  // 04 · Confirm (read-back before acting)
  confirm({ dept }) {
    const [a, ...rest] = nameEn(dept).split(" ");
    return {
      bg: "blue",
      content: [
        h("div", { style: "height:14px" }),
        h("div", { class: "card hero c-blue" },
          h("div", { class: "tags" }, tag("You said")),
          art(deptArt(dept), "art a230 bottom")),
        h("div", { style: "height:20px" }),
        headline(rest.length ? a : "", (rest.length ? rest.join(" ") : a) + "?", "h34"),
        h("div", { style: "height:10px" }),
        CAP,
      ],
      bottom: answerButtons({
        yesLabel: "Yes", againLabel: "Say again",
        onYes: () => startPlan(dept),
        onAgain: () => go("listening", { ctx: "home" }, { replace: true }),
      }),
      onEnter() { say("c_confirm", { place: (lang) => nameIn(dept, lang) }); },
    };
  },

  // 05 · Your plan  /  11 · Plan updated
  plan({ updated } = {}) {
    const list = h("div", { class: "plan" + (state.plan.length > 3 ? " compact" : "") });
    const cur = stopIndex();
    state.plan.forEach((s, i) => {
      const p = place(s.id);
      const done = s.status === "done";
      const now = i === cur;
      const tone = now ? "" : "peri";
      const tags = h("div", { class: "tags" });
      if (done) tags.append(tag("Done", "cyan"));
      else {
        if (s.isNew && updated) tags.append(tag("New", "pink"));
        if (p.kind === "registration") tags.append(tag("Get your slip", tone));
        else tags.append(tag(labelEn(s.id), tone));
        if (p.kind === "doctor" && p.floor > 0) tags.append(tag("Floor " + p.floor, tone));
      }
      const cls = done ? "done" : now ? (updated ? "now peri" : "now aqua") : "";
      list.append(h("div", { class: "plan-card " + cls },
        h("span", { class: "plan-ic" }, stopIcon(s.id)),
        h("div", { class: "plan-txt" }, h("p", { class: "plan-name" }, nameEn(s.id)), tags),
        h("span", { class: "plan-num", html: done ? ICON.check : "" }, done ? null : String(i + 1))));
    });
    const added = state.plan.filter((s) => s.isNew);
    const todo = state.plan.filter((s) => s.status !== "done").length;
    return {
      title: "Your plan",
      content: [
        h("div", { style: "height:18px" }),
        updated ? headline("New step", "added", "h32") : headline(`${todo} stops`, "for today", "h32"),
        h("div", { style: "height:16px" }),
        list,
      ],
      bottom: [
        CAP,
        h("div", { style: "height:14px" }),
        state.family && !updated ? h("div", { class: "pair" }, button("Send plan to family", "send", "white", sharePlan)) : null,
        button("Let's go", "arrow", "dark", nextStop),
      ],
      onEnter() {
        if (updated && added.length) return say("c_plan_new", { test: (lang) => added.map((s) => nameIn(s.id, lang)).join(", ") });
        if (updated) return say("c_plan_meds");
        say("c_plan");
      },
    };
  },

  // 06 / 06b / 08 / 08b · Walk
  walk() {
    const s = currentStop();
    const c = walkCopy();
    return {
      right: journeyBar(state.plan, stopIndex()),
      content: [
        h("div", { style: "height:14px" }),
        h("div", { class: "card route" },
          h("div", { class: "tags" }, tag("Next: " + nameEn(s.id)), state.wheelchair ? tag("Step-free route", "pink") : null),
          art(c.art, "art a230")),
        h("div", { style: "height:20px" }),
        headline(c.a, c.b, "h32"),
        h("div", { style: "height:10px" }),
        CAP,
      ],
      bottom: answerButtons({
        yesLabel: c.ok, againLabel: "Say again",
        onYes: () => go("arrived", { id: s.id }),
        onAgain: () => say(c.key, c.params),
      }),
      onEnter() { say(c.key, c.params); },
    };
  },

  // 07 · 09 · 12 · Arrived
  arrived({ id } = {}) {
    // The stop this screen is about (stays right when someone goes back to it).
    const s = state.plan.find((x) => x.id === id) || currentStop();
    const markCurrentDone = () => { s.status = "done"; };
    const p = place(s.id);
    let tone, bg, picture, title, details, action, key, params = {};
    if (p.kind === "registration") {
      tone = "cyan"; bg = "cyan"; picture = A.tickArt(); title = ["Registration", "counter"];
      details = [tag("Get your slip here")]; key = "c_arr_reg";
      action = button("Done", "check", "dark", () => { markCurrentDone(); nextStop(); });
    } else if (p.kind === "doctor") {
      tone = "blue"; bg = "peri"; picture = A.doctorDoorArt(String(p.label[1])); title = [labelEn(s.id)];
      details = [p.floor > 0 ? tag("Floor " + p.floor) : null, tag("Wait for your name")];
      key = "c_arr_doc"; params = { room: (lang) => labelIn(s.id, lang) };
      action = button("Done with doctor", "check", "dark", () => { markCurrentDone(); go("rx"); });
    } else if (p.kind === "pharmacy") {
      tone = "peri"; bg = "peri"; picture = A.medicineArt(); title = ["Medicines,", labelEn(s.id)];
      details = [tag("Show your slip"), tag("Check names with pharmacist")];
      key = "c_arr_pharm"; params = { n: pharmacyCounter() };
      action = button("Done", "check", "dark", () => { markCurrentDone(); nextStop(); });
    } else {
      tone = "pink"; bg = "pink"; picture = A.testTubeArt(); title = [nameEn(s.id) + ",", labelEn(s.id)];
      details = [tag("🔔 Report at " + H.reportTime)];
      key = "c_arr_lab"; params = { time: (lang) => (lang === "en" ? H.reportTime : H.reportTime.replace(/\s*PM$/i, "")) };
      action = button("Done", "check", "dark", () => { markCurrentDone(); nextStop(); });
    }
    return {
      bg,
      right: journeyBar(state.plan, stopIndex()),
      content: [
        h("div", { style: "height:14px" }),
        h("div", { class: `card arrive c-${tone}` },
          h("div", { class: "tags" }, tag("✓ You're here")),
          art(picture, "art a220"),
          h("h2", { class: "arrive-title" }, ...title.map((x, i) => (i ? [h("br"), x] : x)).flat()),
          h("div", { class: "tags" }, ...details)),
        h("div", { style: "height:16px" }),
        CAP,
      ],
      bottom: [action],
      onEnter() { buzz([40, 60, 40]); say(key, params); },
    };
  },

  // 10 · What did the doctor say?  Speak, or add a photo of the prescription.
  rx() {
    const file = h("input", { type: "file", accept: "image/*", capture: "environment", class: "sr-only", "aria-hidden": "true", tabindex: "-1" });
    file.addEventListener("change", () => { const f = file.files && file.files[0]; if (f) go("rxread", { file: f }); });
    const upload = h("button", { class: "card talk upload", "aria-label": "Add a photo of the prescription", onclick: () => { buzz(); file.click(); } },
      art(A.doctorTalkArt(), "art a110"),
      h("span", { class: "upload-pill" }, h("span", { class: "ico", html: ICON.camera }), "Add prescription photo"));
    return {
      right: journeyBar(state.plan, stopIndex()),
      content: [
        h("div", { style: "height:14px" }),
        headline("What did the", "doctor say?", "h32"),
        h("p", { class: "sub" }, "Where do you need to go next? A test, or medicines?"),
        h("div", { style: "height:14px" }),
        upload, file,
        h("div", { style: "height:14px" }),
        CAP,
      ],
      dock: dock({ mic: micButton({ label: "Hold and speak", onStart: () => startListening("doctor") }), label: "Hold and speak" }),
      onEnter() { say("c_tell"); },
    };
  },

  // 10a · Reading the prescription photo
  rxread({ file }) {
    const url = file ? URL.createObjectURL(file) : null;
    return {
      right: journeyBar(state.plan, stopIndex()),
      content: [
        h("div", { style: "height:14px" }),
        headline("Reading your", "prescription…", "h32"),
        h("div", { style: "height:18px" }),
        h("div", { class: "card talk rx-photo" },
          url ? h("img", { src: url, alt: "Your prescription photo" }) : art(A.paperArt(), "art a150"),
          h("span", { class: "spinner", "aria-hidden": "true" })),
        h("div", { style: "height:14px" }),
        CAP,
      ],
      async onEnter() {
        say("rx_reading");
        const r = await readPrescription(file, state.dept, P);
        if (history[history.length - 1].name !== "rxread") return;
        go("rxcheck", { tests: r.tests, medicines: r.medicines, demo: r.demo }, { replace: true });
      },
    };
  },

  // 10b · Read-back: Bolo says what it read, before changing the plan.
  rxcheck({ tests, medicines, demo }) {
    const meds = checkMedicines(medicines, P, state.notices);
    const list = h("div", { class: "rx-list" });
    tests.forEach((id) => list.append(h("div", { class: "rx-row" },
      h("span", { class: "plan-ic" }, stopIcon(id)),
      h("span", { class: "rx-name" }, nameEn(id)),
      tag("Test", "pink"))));
    meds.items.forEach((m) => list.append(h("div", { class: "rx-row" },
      h("span", { class: "plan-ic" }, h("span", { class: "stop-ic", html: A.stopIcon("med") })),
      h("span", { class: "rx-name" }, m.name),
      m.inStock ? tag("Counter " + m.counter, "cyan") : tag("Buy outside", "peri"))));
    return {
      right: journeyBar(state.plan, stopIndex()),
      content: [
        h("div", { style: "height:14px" }),
        headline("Is this", "right?", "h30"),
        h("div", { style: "height:6px" }),
        demo ? h("div", { class: "tags" }, tag("Demo read · AI key not set", "peri")) : null,
        h("div", { style: "height:12px" }),
        list,
        h("div", { style: "height:10px" }),
        CAP,
      ],
      cls: "rxcheck",
      bottom: answerButtons({
        yesLabel: "Yes, that's right", againLabel: "Retake photo",
        onYes: () => { state.meds = meds; applyDoctor(tests, { replace: true }); },
        onAgain: () => back(),
      }),
      onEnter() {
        const names = [...tests.map((id) => nameIn(id, state.lang)), ...meds.items.map((m) => m.name)].join(", ");
        say("rx_check_spoken", { list: names });
      },
    };
  },

  // 13 · Medicine check
  medcheck() {
    const counter = pharmacyCounter();
    return {
      right: journeyBar(state.plan, stopIndex()),
      content: [
        h("div", { style: "height:14px" }),
        h("div", { class: "card med" },
          h("div", { class: "tags" }, tag("✓ Available", "cyan"), tag("In stock today")),
          art(A.medicineArt(), "art a230")),
        h("div", { style: "height:20px" }),
        headline("Collect it at", "Counter " + counter, "h32"),
        h("div", { style: "height:10px" }),
        CAP,
      ],
      bottom: [button("Take me there", "arrow", "dark", () => go("walk"))],
      onEnter() {
        const m = state.meds;
        if (m && m.outside.length) say("c_med_out", { n: counter, b: m.outside.map((x) => x.name).join(", ") });
        else say("c_med", { n: counter });
      },
    };
  },

  // 14 · All done
  alldone() {
    return {
      bg: "pink",
      header: false,
      content: [
        art(A.celebrateArt(), "art done"),
        h("div", { style: "height:16px" }),
        headline("All done.", "Get well soon 💜", "h34"),
        h("div", { style: "height:12px" }),
        CAP,
      ],
      bottom: [
        button("Send plan to family", "send", "dark", sharePlan),
        button("Start again", "again", "white", () => {
          Object.assign(state, { dept: null, plan: [], meds: null, fails: 0, heard: "", greeted: false });
          go("home", {}, { reset: true });
        }),
        button("Go to Home", "arrow", "white", () => go("home", {}, { reset: true })),
      ],
      onEnter() { confetti(root); buzz([30, 40, 30, 40, 60]); say("c_done"); },
    };
  },

  // 15 · Help: didn't hear, tap a picture
  tiles({ ctx, noisy }) {
    const items = [
      { id: "registration", label: "Registration", tone: "cyan" },
      { id: "cardiology", label: "Doctor", tone: "blue" },
      { id: "lab", label: "Blood test", tone: "pink" },
      { id: "pharmacy", label: "Medicines", tone: "peri" },
    ];
    const pickTile = (id) => {
      if (ctx === "doctor") {
        if (id === "lab") return applyDoctor(["lab"]);
        if (id === "pharmacy") return applyDoctor([]);
        return back();
      }
      if (ctx === "home") return startPlan(id === "cardiology" || id === "registration" ? "medicine" : "medicine");
      back();
    };
    const grid = h("div", { class: "tiles" }, ...items.map((it) =>
      h("button", { class: `tile t-${it.tone}`, onclick: () => { buzz(); pickTile(it.id); } },
        h("span", { class: "tile-ic", html: A.stopIcon(STOP_KIND[it.id]) }),
        h("span", { class: "tile-row" }, h("span", {}, it.label), h("span", { class: "go", html: ICON.arrow })))));
    return {
      bg: "pink",
      content: [
        h("div", { style: "height:4px" }),
        art(A.earArt(), "art ear"),
        h("div", { style: "height:12px" }),
        noisy ? headline("Too noisy.", "Hold phone to ear.", "h30") : headline("Tap", "a picture", "h30"),
        h("div", { style: "height:10px" }),
        CAP,
      ],
      bottom: [grid],
      onEnter() { say(noisy ? "c_noisy" : "c_tap"); },
    };
  },

  // 16 · Help: not sure, which one?
  which({ options }) {
    const tones = ["cyan", "pink"];
    return {
      content: [
        h("div", { style: "height:14px" }),
        headline("Which", "one?", "h34"),
        h("div", { style: "height:10px" }),
        CAP,
        h("div", { style: "height:16px" }),
        ...options.slice(0, 2).map((id, i) => h("button", { class: `which t-${tones[i]}`, onclick: () => { buzz(); startPlan(id); } },
          art(deptArt(id), "art which-art"),
          h("span", { class: "tile-row" }, h("span", {}, nameEn(id)), h("span", { class: "go", html: ICON.arrow })))),
      ],
      onEnter() { say("c_which", { a: (lang) => nameIn(options[0], lang), b: (lang) => nameIn(options[1], lang) }); },
    };
  },

  // Staff view (not in the patient flow): live notices. Open with #staff.
  staff() {
    const list = h("ul", { class: "notice-list" });
    const draw = () => {
      list.innerHTML = "";
      if (!state.notices.length) list.append(h("li", {}, "No notices yet"));
      state.notices.forEach((n) => list.append(h("li", {}, "📢 " + n.text,
        h("button", { "aria-label": "Remove", html: ICON.close, onclick: () => { state.notices = removeNotice(n.at); draw(); } }))));
    };
    draw();
    return {
      title: "Staff",
      content: [
        h("div", { style: "height:18px" }),
        headline("Staff", "notices", "h32"),
        CAP,
        list,
        button("Counter 2 closed, use counter 4", "check", "white", () => {
          state.notices = addNotice("Pharmacy counter 2 closed, use counter 4"); draw(); toast(root, "✓");
        }),
      ],
      dock: dock({ mic: micButton({ label: "Hold and say the update", onStart: () => startListening("staff") }), label: "Hold and say the update" }),
      onEnter() { setCaption(cap, "Hold and say the update"); },
    };
  },
};

async function sharePlan() {
  const tr = (obj) => pick(obj, state.lang);
  const hadTest = state.plan.some((s) => place(s.id).kind === "lab");
  let text = planText(state.plan, H.places, H.name, state.lang, tr, (id) => labelIn(id, state.lang));
  if (hadTest && state.dept) text += "\n🔔 " + t("report_reminder", { room: labelIn(state.dept, state.lang), time: H.reportTime }, state.lang);
  try {
    if (navigator.share) { await navigator.share({ title: "Bolo plan", text }); return; }
  } catch (e) { if (e && e.name === "AbortError") return; }
  try { await navigator.clipboard.writeText(text); toast(root, t("copied", {}, state.lang)); }
  catch { toast(root, text, 5000); }
}

// When staff add a notice in another tab, update counters here.
window.addEventListener("storage", (e) => {
  if (e.key !== "bolo.notices") return;
  state.notices = loadNotices();
  const cur = history[history.length - 1];
  if (cur && ["medcheck", "plan"].includes(cur.name)) {
    toast(root, "📢 " + (state.notices[0]?.text || ""));
    render(false);
  }
});

// ---------------------------------------------------------------- start
async function start() {
  root = document.getElementById("phone");
  try {
    const [hosp, pharm] = await Promise.all([
      fetch("data/hospital.json").then((r) => r.json()),
      fetch("data/pharmacy.json").then((r) => r.json()),
      loadStrings(),
    ]);
    H = hosp; P = pharm;
  } catch (err) {
    root.innerHTML = "<p style='padding:80px 24px;font-size:20px'>Could not load Bolo data. Please open it through <b>docker compose up</b> at http://localhost:8080.</p>";
    return;
  }
  state.notices = loadNotices();
  if (location.hash === "#staff") go("staff");
  else go("language");
}

window.addEventListener("hashchange", () => { if (location.hash === "#staff") go("staff"); });
document.addEventListener("visibilitychange", () => { if (document.hidden) stopSpeaking(); });
start();
