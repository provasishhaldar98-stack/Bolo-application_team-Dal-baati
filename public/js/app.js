// app.js — Bolo: state, screen router and all screens.
// Flow: language → home → listening → confirm → plan → walk … arrive → (doctor)
// → prescription → plan updated → walk … → medicine check → walk → all done.
// Help: two failed tries → picture tiles. Unsure → "Which one?".

import { loadStrings, t, pick, speechCode, LANGS } from "./i18n.js";
import { speak, listen, stopListening, stopSpeaking, canListen } from "./voice.js";
import { matchDepartment, detectLanguage, matchCommand, parseDoctorSaid } from "./intent.js";
import { newPlan, addTests, currentIndex, route, planText } from "./plan.js";
import { readPrescription, checkMedicines, counterFor, aiKeySet } from "./prescription.js";
import { loadNotices, addNotice, removeNotice } from "./staff.js";
import { h, art, button, answerButtons, headline, tag, dock, sideButton, journeyBar, caption, setCaption, micButton, toast, confetti, buzz } from "./ui.js";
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
  againTaps: 0,
  heard: "",
  switchedLang: false,
  rx: null,
  meds: null,
  medChecked: false,
  forcedStop: null,
  greeted: false,
  notices: [],
  pendingSay: null,
  listenCtx: null,
};
let H = null;  // hospital.json
let P = null;  // pharmacy.json
const history = [];
let root, cap; // phone element, current caption element

try { const saved = localStorage.getItem("bolo.lang"); if (saved) state.lang = saved; } catch { /* ignore */ }

// ---------------------------------------------------------------- helpers
const tr = (obj) => pick(obj, state.lang);
const T = (key, params) => t(key, params, state.lang);
const place = (id) => H.places[id];

function labelText(label, lang = state.lang) {
  if (!label) return "";
  const [kind, n] = label;
  return t("label." + kind, { n }, lang);
}

function pharmacyCounter() {
  if (state.meds) return state.meds.mainCounter;
  return counterFor(place("pharmacy").label[1], state.notices);
}

function labelFor(id, lang = state.lang) {
  if (id === "pharmacy") return labelText(["counter", pharmacyCounter()], lang);
  return labelText(place(id).label, lang);
}

// Turn special step params into per-language text.
function resolveParams(params = {}) {
  const out = {};
  for (const [k, v] of Object.entries(params)) {
    if (v && typeof v === "object" && "_side" in v) out[k] = (lang) => t("side." + v._side, {}, lang);
    else if (v && typeof v === "object" && "_lm" in v) out[k] = (lang) => t("lm." + v._lm, {}, lang);
    else if (v && typeof v === "object" && "_label" in v) out[k] = (lang) => labelText(v._label, lang);
    else out[k] = v;
  }
  return out;
}

// Speak a line in the current language and show it as a caption.
// If the phone has no voice for this language, it speaks the English line instead.
function say(key, params = {}) {
  const text = t(key, params, state.lang);
  const en = t(key, params, "en");
  setCaption(cap, text);
  return speak(text, speechCode(state.lang), { text: en, code: "en-IN" });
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
  const el = frame(screen, isBack);
  root.querySelector(".screen")?.remove();
  root.append(el);
  if (name !== "listening") stopListening();
  if (state.pendingSay) {
    const [key, p] = state.pendingSay;
    state.pendingSay = null;
    say(key, p);
  } else if (screen.onEnter) {
    screen.onEnter();
  }
}

// Shared screen frame: top bar (back, title, right slot), content, bottom.
// Screens put CAP in their content where the spoken caption should sit.
const CAP = Symbol("caption");
function frame(s, isBack) {
  const backBtn = h("button", { class: "round back", "aria-label": "Back", onclick: back, html: ICON.back });
  if (history.length <= 1 || s.noBack) backBtn.hidden = true;
  const showTop = !s.noTop;

  cap = caption();
  const content = (s.content || []).map((c) => (c === CAP ? cap : c));
  if (!s.noCaption && !(s.content || []).includes(CAP)) content.push(cap);
  const el = h("section", { class: `screen ${s.tint ? "tint-" + s.tint : ""} ${isBack ? "back-anim" : ""}` },
    showTop ? h("div", { class: "topbar" }, backBtn,
      s.title ? h("div", { class: "top-title" }, s.title) : null,
      h("div", { class: "top-right" }, ...(s.right ? [].concat(s.right) : []))) : null,
    h("div", { class: "content" }, ...content),
    s.bottom && s.bottom.length ? h("div", { class: "bottom" }, ...s.bottom) : null);

  // Swipe from the left edge to go back.
  let sx = null;
  el.addEventListener("touchstart", (e) => { const x = e.touches[0].clientX - el.getBoundingClientRect().left; sx = x < 28 ? e.touches[0].clientX : null; }, { passive: true });
  el.addEventListener("touchend", (e) => { if (sx != null && e.changedTouches[0].clientX - sx > 70) back(); sx = null; });
  return el;
}

// Long press helper (Home: press the hospital card to change language).
function longPress(el, ms, fn) {
  let timer = null;
  el.addEventListener("pointerdown", () => { el.classList.add("pressing"); timer = setTimeout(() => { buzz(60); fn(); }, ms); });
  ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => el.addEventListener(ev, () => { el.classList.remove("pressing"); clearTimeout(timer); }));
}

// ---------------------------------------------------------------- art per place / step
const STOP_KIND = { registration: "reg", cardiology: "heart", lab: "blood", pharmacy: "med" };
const TONE = { aqua: "cyan", sky: "cyan", pink: "pink", yellow: "peri", lavender: "peri" };

function placeIcon(id) {
  const kind = STOP_KIND[id];
  if (kind) return h("span", { class: "ic", "aria-hidden": "true", html: A.stopIcon(kind) });
  return h("span", { class: "ic emoji", "aria-hidden": "true" }, place(id).icon);
}

function deptArt(id) {
  if (id === "orthopaedics") return A.boneArt();
  if (id === "dermatology") return A.handArt();
  return A.doctorArt(id === "cardiology" ? "heart" : place(id).icon);
}

function stepArt(step, stop) {
  const side = step.params && step.params.side ? step.params.side._side : "right";
  const floor = step.params && step.params.floor != null ? step.params.floor : place(stop.id).floor;
  const wc = state.wheelchair;
  switch (step.key) {
    case "t.enter_gate": return A.hospitalArt();
    case "t.go_lift": case "t.lift_down": return A.liftArt(wc, side);
    case "t.lift_to": return A.stairsLiftArt(wc, floor);
    case "t.stairs_to": case "t.stairs_down": case "t.front_steps": return A.stairsLiftArt(false, floor || 1);
    case "t.ramp_gate": case "t.cross_ramp": return A.liftArt(true, "right");
    case "t.find": if (place(stop.id).kind === "doctor") return A.doctorDoorArt(String(place(stop.id).label[1])); return A.walkArt(side, wc);
    default: return A.walkArt(side, wc);
  }
}

// ---------------------------------------------------------------- journey logic
function stopIndex() {
  if (state.forcedStop) {
    const i = state.plan.findIndex((s) => s.id === state.forcedStop);
    if (i !== -1 && state.plan[i].status !== "done") return i;
    state.forcedStop = null;
  }
  return currentIndex(state.plan);
}

function previousPlaceId() {
  const done = state.plan.filter((s) => s.status === "done");
  return done.length ? done[done.length - 1].id : "gate";
}

function currentSteps() {
  const stop = state.plan[stopIndex()];
  const labelOverride = stop.id === "pharmacy" ? ["counter", pharmacyCounter()] : null;
  return route(H.places, previousPlaceId(), stop.id, state.wheelchair, labelOverride);
}

function stepText(step, lang = state.lang) {
  return t(step.key, resolveParams(step.params), lang);
}

function nextStop() {
  state.againTaps = 0;
  const i = stopIndex();
  if (i >= state.plan.length) return go("alldone");
  const stop = state.plan[i];
  if (stop.id === "pharmacy" && !state.medChecked) return go("medcheck");
  go("walk", { step: 0 });
}

function markCurrentDone() {
  const i = stopIndex();
  if (state.plan[i]) state.plan[i].status = "done";
  state.forcedStop = null;
}

function startPlan(dept) {
  state.dept = dept;
  state.plan = newPlan(dept);
  state.rx = null; state.meds = null; state.medChecked = false; state.fails = 0;
  go("plan");
}

// ---------------------------------------------------------------- voice handling
function failed(ctx) {
  state.fails += 1;
  if (state.fails >= 2) {
    state.fails = 0;
    state.pendingSay = null;
    go("tiles", { ctx, noisy: true }, { replace: history[history.length - 1].name === "listening" });
  } else {
    state.pendingSay = ["not_heard", {}];
    if (history[history.length - 1].name === "listening") back();
    else render(false);
  }
}

async function handleHeard(ctx, alternatives) {
  const heard = alternatives[0]?.text || "";
  if (!heard) return failed(ctx);

  if (ctx === "staff") {
    state.notices = addNotice(heard);
    toast(root, "✓ " + heard);
    return back();
  }

  // Reply in the language the person mostly spoke.
  const spoken = detectLanguage(heard, state.lang);
  if (spoken !== state.lang) { state.lang = spoken; state.switchedLang = true; }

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
    state.heard = heard;
    state.rx = { demo: false, fromVoice: true, tests: r.tests, medicines: [] };
    return go("rxcheck", {}, { replace: true });
  }

  if (ctx === "walk") {
    const cmd = matchCommand(heard, H.commands);
    if (cmd === "next") { history.pop(); return seeIt(); }
    if (cmd === "repeat") { state.pendingSay = null; back(); return; }
    return failed(ctx);
  }
}

function startListening(ctx) {
  if (!canListen) {
    toast(root, T("no_voice"));
    return go("tiles", { ctx, noisy: false });
  }
  go("listening", { ctx });
}

// Test hook: window.bolo.hear("mujhe heart ke doctor ko dikhana hai")
window.bolo = {
  hear(text, confidence = 0.9) {
    const ctx = state.listenCtx || "home";
    stopListening();
    handleHeard(ctx, [{ text, confidence }]);
  },
  state,
};

// ---------------------------------------------------------------- screens
const SCREENS = {
  // 1. Language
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
          setTimeout(() => {
            if (history.length > 1) back();
            else go("home", {}, { replace: true });
          }, 1100);
        },
      }, h("span", {}, t("lang_name", {}, l.code)),
      h("span", { class: "foot" }, t("listen", {}, l.code), h("span", { class: "spk", html: ICON.speaker })));
      grid.append(tile);
    });
    return {
      noTop: history.length <= 1,
      content: [
        h("h1", { class: "headline" }, "Choose ", h("b", {}, "your language")),
        h("p", { class: "sub", style: "margin-top:-8px" }, "Tap one. Bolo will speak it."),
        art(A.languageArt(), "art lang"),
        CAP,
        grid,
      ],
      bottom: [h("div", { class: "links" }, h("button", { class: "link", onclick: () => go("staff") }, "Staff view"))],
      onEnter() { setCaption(cap, T("lang_title") + "?"); },
    };
  },

  // 2. Home
  home() {
    const hosp = h("button", { class: "hosp", "aria-label": T("you_at") + " " + tr(H.name) + ". Long press to change language" },
      h("span", { class: "pin", html: ICON.pin }),
      h("span", {}, h("small", {}, T("you_at")), h("strong", {}, tr(H.name))));
    longPress(hosp, 700, () => go("language"));
    const wc = sideButton({ side: "l", tone: "blue", markup: A.wheelchairChip(), label: T("wheelchair"), pressed: state.wheelchair, onClick: (b) => {
      state.wheelchair = !state.wheelchair; b.setAttribute("aria-pressed", String(state.wheelchair));
      if (state.wheelchair) say("step_free"); else setCaption(cap, T("home_sub"));
    } });
    const fam = sideButton({ side: "r", tone: "cyan", markup: A.familyChip(), label: T("family"), pressed: state.family, onClick: (b) => {
      state.family = !state.family; b.setAttribute("aria-pressed", String(state.family));
    } });
    return {
      noTop: true,
      content: [
        hosp,
        art(A.hospitalArt(), "art home"),
        headline(T("home_title").replace(/\s*🙏\s*/u, "") + ",", state.lang === "en" ? T("home_sub").replace(/^W/, "w") : T("home_sub")),
        CAP,
        h("div", { class: "home-row" },
          aiKeySet() ? h("span") : h("span", { class: "ai-note" }, T("ai_off")),
          h("button", { class: "link", onclick: () => { buzz(); go("tiles", { ctx: "home" }); } }, T("tap_instead"))),
        h("div", { class: "grow" }),
      ],
      bottom: [dock({ mic: micButton({ label: T("hold_speak"), onStart: () => startListening("home") }), label: T("hold_speak"), left: wc, right: fam })],
      onEnter() {
        if (!state.greeted) { state.greeted = true; say("home_spoken"); }
        else setCaption(cap, T("home_sub"));
      },
    };
  },

  // 3. Listening
  listening({ ctx }) {
    const live = h("p", {}, "…");
    const stop = () => stopListening();
    const mic = micButton({ label: T("listening"), onStart: stop, onStop: stop });
    mic.classList.add("listening");
    const title = ctx === "doctor" ? headline(T("tell_title")) : ctx === "staff" ? headline(T("staff_hint")) : headline(T("listening_h"));
    return {
      noCaption: true,
      content: [
        art(A.listenArt(), "art listen"),
        title,
        h("div", { class: "live" }, live, h("span", { class: "mini", html: ICON.mic })),
      ],
      bottom: [dock({ mic, label: T("release_send") })],
      async onEnter() {
        state.listenCtx = ctx;
        const res = await listen(speechCode(state.lang), { onInterim: (txt) => { live.textContent = "“" + txt + "”"; } });
        if (history[history.length - 1].name !== "listening") return; // left the screen already
        state.listenCtx = null;
        if (res.error === "not-allowed" || res.error === "service-not-allowed" || res.error === "unsupported" || res.error === "start-failed") {
          toast(root, T("mic_blocked"));
          return go("tiles", { ctx, noisy: false }, { replace: true });
        }
        if (res.error === "network") {
          toast(root, T("no_voice"));
          return go("tiles", { ctx, noisy: false }, { replace: true });
        }
        handleHeard(ctx, res.alternatives);
      },
    };
  },

  // 4. Confirm (read-back before acting)
  confirm({ dept }) {
    const p = place(dept);
    return {
      content: [
        h("div", { class: "card c-blue" },
          h("div", { class: "tags" }, tag(T("you_said")), state.switchedLang ? tag(T("lang_name"), "pink") : null),
          art(deptArt(dept))),
        h("div", { class: "after-card" }, headline(tr(p.name) + "?")),
        CAP,
      ],
      bottom: answerButtons({
        yesLabel: T("yes"), againLabel: T("say_again"),
        onYes: () => { state.switchedLang = false; startPlan(dept); },
        onAgain: () => go("listening", { ctx: "home" }, { replace: true }),
      }),
      onEnter() {
        say("confirm_spoken", { place: p.name });
        if (state.heard) setCaption(cap, T("you_said") + ": “" + state.heard + "”");
      },
    };
  },

  // 5 & 11. Your plan / Plan updated
  plan({ updated } = {}) {
    const list = h("div", { class: "plan" });
    const cur = stopIndex();
    state.plan.forEach((s, i) => {
      const done = s.status === "done";
      const now = i === cur;
      const tags = h("span", { class: "tags" });
      if (done) tags.append(tag(T("done"), "cyan"));
      else if (s.isNew && updated) tags.append(tag(T("new_tag"), "pink"));
      if (!done) {
        tags.append(tag(labelFor(s.id), now ? "" : "peri"));
        const fl = place(s.id).floor;
        if (fl > 0 && place(s.id).kind === "doctor") tags.append(tag(T("floor_n", { n: fl }), now ? "" : "peri"));
      }
      list.append(h("div", { class: `plan-card ${done ? "done" : ""} ${now ? "now" + (updated ? " peri" : "") : ""}` },
        placeIcon(s.id),
        h("span", { class: "txt" }, h("span", { class: "name" }, tr(place(s.id).short || place(s.id).name)), tags),
        h("span", { class: "num", html: done ? ICON.check : "" }, done ? null : String(i + 1))));
    });
    const todo = state.plan.filter((s) => s.status !== "done");
    const joined = (lang) => todo.map((s) => pick(place(s.id).name, lang)).join(", " + t("then", {}, lang) + " ");
    return {
      title: T("plan_title"),
      content: [
        headline(updated ? T("new_added") : T("stops_today", { n: todo.length })),
        list,
        CAP,
      ],
      bottom: [
        state.family ? button(T("send_family"), "send", "white", sharePlan) : null,
        button(T("lets_go"), "arrow", "dark", nextStop),
      ],
      onEnter() {
        if (updated) {
          const added = state.plan.filter((s) => s.isNew).map((s) => s.id);
          if (added.length) return say("plan_updated_spoken", { place: (lang) => added.map((id) => pick(place(id).name, lang)).join(", ") });
        }
        say("plan_spoken", { list: joined });
      },
    };
  },

  // 6 & 8. Walk: one spoken step at a time
  walk({ step = 0 }) {
    const steps = currentSteps();
    const i = Math.min(step, steps.length - 1);
    const s = steps[i];
    const stop = state.plan[stopIndex()];
    const p = place(stop.id);
    const wcBtn = h("button", { class: "round" + (state.wheelchair ? " on" : ""), "aria-pressed": String(state.wheelchair), "aria-label": T("wheelchair"), html: ICON.wheel, onclick: () => {
      state.wheelchair = !state.wheelchair; buzz();
      toast(root, state.wheelchair ? T("step_free") : T("wheelchair") + " ✕");
      go("walk", { step: 0 }, { replace: true });
    } });
    const notice = stop.id === "pharmacy" ? activeNotice() : null;
    return {
      right: [wcBtn, journeyBar(state.plan, stopIndex())],
      content: [
        h("div", { class: "card walk c-peri" },
          h("div", { class: "tags" }, tag(T("next_stop", { place: tr(p.short || p.name) })),
            state.wheelchair ? tag(T("step_free"), "pink") : tag(T("step_n", { i: i + 1, n: steps.length }), "peri")),
          art(stepArt(s, stop))),
        h("div", { class: "after-card" }, headline(stepText(s), null, "sm")),
        CAP,
        notice ? h("div", { class: "notice-bar" }, "📢 " + notice.text) : null,
      ],
      bottom: [
        ...answerButtons({
          yesLabel: T("i_see_it"), againLabel: T("say_again"),
          onYes: () => seeIt(),
          onAgain: () => {
            state.againTaps += 1;
            if (state.againTaps >= 2) { state.againTaps = 0; return go("tiles", { ctx: "journey" }); }
            say(s.key, resolveParams(s.params));
          },
        }),
        h("div", { class: "links" },
          h("button", { class: "link", onclick: () => startListening("walk"), html: ICON.mic }, T("hold_speak")),
          h("button", { class: "link", onclick: () => go("tiles", { ctx: "journey" }), html: ICON.help }, T("help"))),
      ],
      onEnter() { say(s.key, resolveParams(s.params)); },
    };
  },

  // 7, 9, 12 + pharmacy. Arrived
  arrived() {
    const stop = state.plan[stopIndex()];
    const p = place(stop.id);
    const label = labelFor(stop.id);
    const time = H.reportTime;
    let tone, tint = null, picture, title, tags, action, extraKey, extraParams = {};
    if (p.kind === "registration") {
      tone = "cyan"; tint = "cyan"; picture = A.tickArt();
      title = tr(p.name); tags = [tag(T("reg_extra").replace(/[.।]$/, ""))];
      extraKey = "reg_extra";
      action = button(T("done"), "check", "dark", () => { markCurrentDone(); nextStop(); });
    } else if (p.kind === "doctor") {
      tone = "blue"; picture = A.doctorDoorArt(String(p.label[1]));
      title = label; tags = [p.floor > 0 ? tag(T("floor_n", { n: p.floor })) : null, tag(T("wait_name"))];
      extraKey = "doc_extra";
      action = button(T("done_doctor"), "check", "dark", () => { markCurrentDone(); go("rx"); });
    } else if (p.kind === "lab") {
      tone = "pink"; tint = "pink"; picture = A.testTubeArt();
      title = tr(p.name) + ", " + label; tags = [tag(T("report_at", { time }))];
      extraKey = "lab_extra"; extraParams = { time };
      action = button(T("done"), "check", "dark", () => { markCurrentDone(); nextStop(); });
    } else {
      tone = "peri"; picture = A.medicineArt();
      title = label; tags = [tag(T("pharm_extra").replace(/[.।]$/, ""))];
      extraKey = "pharm_extra";
      action = button(T("done"), "check", "dark", () => { markCurrentDone(); nextStop(); });
    }
    return {
      tint,
      right: journeyBar(state.plan, stopIndex()),
      content: [
        h("div", { class: `card arrive c-${tone}` },
          h("div", { class: "tags" }, tag("✓ " + T("youre_here"))),
          art(picture),
          h("h2", {}, title),
          h("div", { class: "tags" }, ...tags)),
        CAP,
      ],
      bottom: [action],
      onEnter() {
        buzz([40, 60, 40]);
        say("arrived_spoken", { place: p.name, extra: (lang) => t(extraKey, extraParams, lang) });
      },
    };
  },

  // 10. Tell Bolo what the doctor said (voice first). Photo and sample at the sides.
  rx() {
    const input = h("input", { type: "file", accept: "image/*", capture: "environment", class: "sr-only", onchange: (e) => {
      const f = e.target.files && e.target.files[0];
      if (f) go("reading", { file: f });
    } });
    const photo = sideButton({ side: "l", tone: "blue", markup: ICON.camera, isIcon: true, label: T("photo"), onClick: () => input.click() });
    const sample = sideButton({ side: "r", tone: "dark", markup: "℞", isIcon: true, label: T("sample"), onClick: () => go("reading", { file: null }) });
    return {
      right: journeyBar(state.plan, stopIndex()),
      content: [
        headline(T("tell_title")),
        h("div", { class: "card c-white", style: "margin-bottom:16px" }, art(A.doctorTalkArt())),
        CAP,
        aiKeySet() ? null : h("span", { class: "ai-note" }, T("ai_off")),
        input,
      ],
      bottom: [dock({ mic: micButton({ label: T("hold_speak"), onStart: () => startListening("doctor") }), label: T("hold_speak"), left: photo, right: sample })],
      onEnter() { say("rx_spoken"); },
    };
  },

  reading({ file }) {
    const url = file ? URL.createObjectURL(file) : null;
    return {
      content: [
        url ? h("img", { class: "photo-thumb", src: url, alt: "" }) : h("div", { class: "card c-white" }, art(A.paperArt())),
        h("div", { class: "spinner", role: "progressbar", "aria-label": T("rx_reading") }),
        headline(T("rx_reading"), null, "center"),
        CAP,
      ],
      bottom: [],
      async onEnter() {
        setCaption(cap, T("rx_reading"));
        const result = await readPrescription(file, state.dept, P);
        if (history[history.length - 1].name !== "reading") return;
        state.rx = result;
        go("rxcheck", {}, { replace: true });
      },
    };
  },

  // Read-back of the prescription (safety step)
  rxcheck() {
    const rx = state.rx;
    const medNames = rx.medicines.map((id) => (P.medicines.find((m) => m.id === id) || { name: id }).name);
    const row = (iconMarkup, text, right) => h("li", {}, h("span", { class: "l" }, h("span", { html: iconMarkup }), text), right || null);
    const list = h("ul", { class: "med-list" },
      ...rx.tests.map((id) => row(A.stopIcon(STOP_KIND[id] || "blood"), tr(place(id).name), tag(T("rx_tests"), "cyan"))),
      ...medNames.map((n) => row(A.stopIcon("med"), n, tag(T("rx_meds"), "peri"))),
      rx.fromVoice && state.heard ? h("li", {}, "“" + state.heard + "”") : null);
    return {
      content: [
        headline(T("rx_check_title")),
        rx.demo ? h("div", { class: "tags", style: "margin-bottom:8px" }, tag(T("rx_demo"), "pink")) : null,
        list,
        CAP,
        medNames.length ? h("p", { class: "sub" }, T("check_pharmacist")) : null,
      ],
      bottom: answerButtons({
        yesLabel: T("yes"), againLabel: T("say_again"),
        onYes: () => applyRx(),
        onAgain: () => (rx.fromVoice ? go("listening", { ctx: "doctor" }, { replace: true }) : sayRx()),
      }),
      onEnter() { sayRx(); },
    };

    function sayRx() {
      if (medNames.length) return say("rx_check_spoken", { list: medNames.join(", ") });
      const words = (lang) => [...rx.tests.map((id) => pick(place(id).name, lang)), pick(place("pharmacy").name, lang)].join(", ");
      say("confirm_spoken", { place: words });
    }
  },

  // 13. Medicine check
  medcheck() {
    const m = state.meds;
    const counter = pharmacyCounter();
    const notice = activeNotice();
    const outside = m ? m.items.filter((it) => !it.inStock) : [];
    const topTags = m
      ? [tag("✓ " + T("available") + " " + m.available.length + "/" + m.items.length, "cyan"), tag(T("in_stock"))]
      : [tag("✓ " + T("available"), "cyan"), tag(T("in_stock"))];
    return {
      right: journeyBar(state.plan, stopIndex()),
      content: [
        h("div", { class: "card c-peri" }, h("div", { class: "tags" }, ...topTags), art(A.medicineArt())),
        h("div", { class: "after-card" }, headline(T("collect_at", { place: T("counter", { n: counter }) }))),
        CAP,
        outside.length ? h("ul", { class: "med-list", style: "margin-top:12px" }, ...outside.map((it) => h("li", {}, it.name, tag(T("buy_outside"), "out")))) : null,
        notice ? h("div", { class: "notice-bar" }, "📢 " + notice.text) : null,
      ],
      bottom: [button(T("take_me"), "arrow", "dark", () => { state.medChecked = true; go("walk", { step: 0 }); })],
      onEnter() {
        if (m && m.outside.length) say("med_spoken", { a: m.available.length, b: m.outside.map((x) => x.name).join(", "), c: counter });
        else say("med_spoken_all", { c: counter });
      },
    };
  },

  // 14. All done
  alldone() {
    const doctorId = state.dept;
    const hadTest = state.plan.some((s) => place(s.id).kind === "lab");
    const room = labelFor(doctorId);
    return {
      tint: "pink",
      noTop: true,
      content: [
        art(A.celebrateArt(), "art home"),
        headline(T("all_done")),
        CAP,
        hadTest ? h("div", { class: "tags", style: "margin-top:12px" }, tag("🔔 " + T("report_reminder", { room, time: H.reportTime }))) : null,
      ],
      bottom: [
        button(T("send_family"), "send", "dark", sharePlan),
        button(T("start_again"), "again", "white", () => {
          Object.assign(state, { dept: null, plan: [], rx: null, meds: null, medChecked: false, fails: 0, heard: "", forcedStop: null, greeted: false });
          go("home", {}, { reset: true });
        }),
      ],
      onEnter() {
        confetti(root);
        buzz([30, 40, 30, 40, 60]);
        if (hadTest) say("all_done_spoken", { room: (lang) => labelFor(doctorId, lang), time: H.reportTime });
        else say("all_done");
      },
    };
  },

  // 15. Didn't hear / Help: big picture tiles
  tiles({ ctx, noisy }) {
    const grid = h("div", { class: "tiles" });
    const tones = ["cyan", "blue", "pink", "peri"];
    const tile = (id, label, n, onClick) => h("button", { class: `tile c-${tones[n % 4]}`, onclick: () => { buzz(); onClick(); } },
      placeIcon(id), h("span", { class: "foot" }, h("span", {}, label), h("span", { class: "go", html: ICON.arrow })));
    let n = 0;
    if (ctx === "home") {
      Object.entries(H.places).filter(([, p]) => p.kind === "doctor").forEach(([id, p]) => {
        grid.append(tile(id, tr(p.name), n++, () => { state.heard = ""; startPlan(id); }));
      });
    } else if (ctx === "doctor") {
      ["lab", "xray"].forEach((id) => grid.append(tile(id, tr(place(id).name), n++, () => {
        state.rx = { demo: false, fromVoice: false, tests: [id], medicines: [] }; applyRx();
      })));
      grid.append(tile("pharmacy", tr(place("pharmacy").name), n++, () => { state.rx = { demo: false, tests: [], medicines: [] }; applyRx(); }));
    } else {
      // Journey: jump to any stop that is not done yet.
      state.plan.forEach((s) => {
        if (s.status === "done") return;
        grid.append(tile(s.id, tr(place(s.id).short || place(s.id).name), n++, () => {
          state.forcedStop = s.id;
          if (s.id === "pharmacy") state.medChecked = true;
          go("walk", { step: 0 });
        }));
      });
    }
    return {
      tint: "pink",
      content: [
        noisy ? art(A.earArt(), "ear") : null,
        noisy ? headline(T("too_noisy")) : headline(T("tap_instead")),
        CAP,
        grid,
      ],
      bottom: [],
      onEnter() { say(noisy ? "tiles_spoken" : "tap_instead"); },
    };
  },

  // 16. Not sure: "Which one?"
  which({ options }) {
    const grid = h("div", { class: "tiles big" });
    options.forEach((id, n) => {
      grid.append(h("button", { class: `tile c-${n % 2 ? "pink" : "cyan"}`, onclick: () => { buzz(); startPlan(id); } },
        art(deptArt(id)), h("span", { class: "foot" }, h("span", {}, tr(place(id).name)), h("span", { class: "go", html: ICON.arrow }))));
    });
    return {
      content: [headline(T("which_one")), CAP, grid],
      bottom: [],
      onEnter() { say("which_spoken", { a: place(options[0]).name, b: place(options[1]).name }); },
    };
  },

  // Staff view: live notices (shows how stale data gets fixed in seconds)
  staff() {
    const list = h("ul", { class: "notice-list" });
    const draw = () => {
      list.innerHTML = "";
      if (!state.notices.length) list.append(h("li", {}, T("staff_empty")));
      state.notices.forEach((n) => list.append(h("li", {}, "📢 " + n.text,
        h("button", { "aria-label": "Remove", html: ICON.close, onclick: () => { state.notices = removeNotice(n.at); draw(); } }))));
    };
    draw();
    return {
      content: [
        headline(T("staff_title")),
        CAP,
        list,
        button("Pharmacy counter 2 closed, use counter 4", "check", "white", () => {
          state.notices = addNotice("Pharmacy counter 2 closed, use counter 4"); draw(); toast(root, "✓");
        }),
      ],
      bottom: [dock({ mic: micButton({ label: T("staff_hint"), onStart: () => startListening("staff") }), label: T("staff_hint") })],
      onEnter() { setCaption(cap, T("staff_hint")); },
    };
  },
};

function seeIt() {
  const steps = currentSteps();
  const { params } = history[history.length - 1];
  const i = (params.step || 0) + 1;
  state.againTaps = 0;
  buzz();
  if (i >= steps.length) go("arrived");
  else go("walk", { step: i });
}

function applyRx() {
  const rx = state.rx;
  state.plan.forEach((s) => { s.isNew = false; });
  state.plan = addTests(state.plan, rx.tests);
  state.meds = rx.medicines && rx.medicines.length ? checkMedicines(rx.medicines, P, state.notices) : null;
  state.medChecked = false;
  go("plan", { updated: true });
}

function activeNotice() {
  return state.notices.find((n) => n.closed != null) || null;
}

async function sharePlan() {
  const doctorRoom = state.dept ? labelFor(state.dept, "en") : "";
  const hadTest = state.plan.some((s) => place(s.id).kind === "lab");
  let text = planText(state.plan, H.places, H.name, state.lang, tr, (id) => labelFor(id));
  if (hadTest) text += "\n🔔 " + t("report_reminder", { room: doctorRoom, time: H.reportTime }, state.lang);
  try {
    if (navigator.share) { await navigator.share({ title: "Bolo plan", text }); return; }
  } catch (e) { if (e && e.name === "AbortError") return; }
  try { await navigator.clipboard.writeText(text); toast(root, T("copied")); }
  catch { toast(root, text, 5000); }
}

// When staff add a notice in another tab, update counters here.
window.addEventListener("storage", (e) => {
  if (e.key !== "bolo.notices") return;
  state.notices = loadNotices();
  if (state.meds && state.rx) state.meds = checkMedicines(state.rx.medicines, P, state.notices);
  const cur = history[history.length - 1];
  if (cur && ["medcheck", "walk", "plan", "arrived"].includes(cur.name)) {
    toast(root, "📢 " + T("notice") + ": " + (state.notices[0]?.text || ""));
    history.pop(); history.push(cur); render(false);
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
