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
import { h, button, answerButtons, illustration, journeyBar, caption, setCaption, micButton, waveform, toast, confetti, buzz } from "./ui.js";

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
const TINT_BLOB = { pink: "var(--pink)", sky: "var(--sky)", aqua: "var(--aqua)", yellow: "var(--yellow)", lavender: "var(--lavender)" };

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

// Shared screen frame: top bar (back, logo, right slot), content, bottom with caption.
function frame(s, isBack) {
  const logo = h("button", { class: "logo", "aria-label": "Bolo. Hold to change language" }, h("span", { class: "dot" }), "Bolo");
  let pressTimer = null;
  logo.addEventListener("pointerdown", () => {
    logo.classList.add("pressing");
    pressTimer = setTimeout(() => { buzz(60); go("language"); }, 700);
  });
  ["pointerup", "pointerleave"].forEach((ev) => logo.addEventListener(ev, () => { logo.classList.remove("pressing"); clearTimeout(pressTimer); }));

  const backBtn = h("button", { class: "back", "aria-label": "Back", onclick: back }, "←");
  if (history.length <= 1 || s.noBack) backBtn.hidden = true;

  cap = caption();
  const el = h("section", { class: `screen ${s.tint ? "tint-" + s.tint : ""} ${isBack ? "back-anim" : ""}` },
    h("div", { class: "topbar" }, backBtn, logo, h("div", { class: "top-right" }, s.right || null)),
    h("div", { class: "content" }, ...(s.content || [])),
    h("div", { class: "bottom" }, s.noCaption ? null : cap, ...(s.bottom || [])));

  // Swipe from the left edge to go back.
  let sx = null;
  el.addEventListener("touchstart", (e) => { const x = e.touches[0].clientX - el.getBoundingClientRect().left; sx = x < 28 ? e.touches[0].clientX : null; }, { passive: true });
  el.addEventListener("touchend", (e) => { if (sx != null && e.changedTouches[0].clientX - sx > 70) back(); sx = null; });
  return el;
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
          say("greet").then(() => {});
          setTimeout(() => {
            if (history.length > 1) back();
            else go("home", {}, { replace: true });
          }, 1100);
        },
      }, t("lang_name", {}, l.code), h("span", { class: "spk" }, "🔊 " + t("greet", {}, l.code).split(/[.।]/)[0]));
      grid.append(tile);
    });
    return {
      noBack: history.length <= 1,
      content: [
        h("h1", { class: "title" }, T("lang_title")),
        state.lang !== "en" ? h("p", { class: "sub" }, "Choose language") : null,
        grid,
      ],
      bottom: [h("button", { class: "link", onclick: () => go("staff") }, "Staff view")],
    };
  },

  // 2. Home
  home() {
    const wc = h("button", { class: "chip", "aria-pressed": String(state.wheelchair), onclick: () => {
      state.wheelchair = !state.wheelchair; wc.setAttribute("aria-pressed", String(state.wheelchair)); buzz();
      if (state.wheelchair) say("step_free");
    } }, "♿ " + T("wheelchair"));
    const fam = h("button", { class: "chip", "aria-pressed": String(state.family), onclick: () => {
      state.family = !state.family; fam.setAttribute("aria-pressed", String(state.family)); buzz();
    } }, "👪 " + T("family"));
    return {
      noBack: true,
      content: [
        illustration("🧑‍⚕️", "var(--sky)", "xs"),
        h("h1", { class: "title" }, T("home_title")),
        h("p", { class: "sub" }, T("home_sub")),
        h("p", { class: "home-hosp" }, "🏥 " + tr(H.name)),
        aiKeySet() ? null : h("span", { class: "pill-note" }, T("ai_off")),
      ],
      bottom: [
        h("div", { class: "mic-wrap" },
          h("div", { class: "mic-arc" }),
          micButton({ label: T("hold_speak"), onStart: () => startListening("home") }),
          h("div", { class: "mic-label" }, T("hold_speak")),
          h("div", { class: "chips" }, wc, fam,
            h("button", { class: "chip", onclick: () => { buzz(); go("tiles", { ctx: "home" }); } }, "👆 " + T("tap_instead")))),
      ],
      onEnter() {
        if (!state.greeted) { state.greeted = true; say("home_spoken"); }
        else setCaption(cap, T("home_sub"));
      },
    };
  },

  // 3. Listening
  listening({ ctx }) {
    const live = h("p", { class: "heard" }, "…");
    let stopped = false;
    const mic = micButton({ label: T("listening"), onStart: () => { stopped = true; stopListening(); }, onStop: () => { stopped = true; stopListening(); } });
    mic.classList.add("listening");
    const title = ctx === "doctor" ? T("tell_title") : ctx === "staff" ? T("staff_hint") : T("listening");
    return {
      noCaption: true,
      content: [
        h("h1", { class: "title center" }, title),
        waveform(),
        live,
      ],
      bottom: [h("div", { class: "mic-wrap" }, mic, h("div", { class: "mic-label" }, T("listening")))],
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
        void stopped;
      },
    };
  },

  // 4. Confirm (read-back before acting)
  confirm({ dept }) {
    const p = place(dept);
    return {
      tint: p.tint === "lavender" ? null : p.tint,
      content: [
        illustration(p.icon, TINT_BLOB[p.tint]),
        h("h1", { class: "title center" }, tr(p.name) + "?"),
        state.heard ? h("p", { class: "heard" }, T("you_said") + ": “" + state.heard + "”") : null,
        state.switchedLang ? h("span", { class: "pill-note" }, "🗣 " + T("lang_name")) : null,
      ],
      bottom: [answerButtons({
        yesLabel: T("yes"), againLabel: T("say_again"),
        onYes: () => { state.switchedLang = false; startPlan(dept); },
        onAgain: () => go("listening", { ctx: "home" }, { replace: true }),
      })],
      onEnter() { say("confirm_spoken", { place: p.name }); },
    };
  },

  // 5 & 11. Your plan / Plan updated
  plan({ updated } = {}) {
    const list = h("div", { class: "plan" });
    state.plan.forEach((s, i) => {
      const p = place(s.id);
      list.append(h("div", { class: `plan-card c-${p.tint} ${s.status === "done" ? "done" : ""}` },
        h("span", { class: "num" }, s.status === "done" ? "✓" : String(i + 1)),
        h("span", { class: "icon", "aria-hidden": "true" }, p.icon),
        h("span", {}, tr(p.name), h("span", { class: "where" }, labelFor(s.id))),
        s.isNew && updated ? h("span", { class: "new" }, T("new_tag")) : null));
    });
    const todo = state.plan.filter((s) => s.status !== "done");
    const joined = (lang) => todo.map((s) => pick(place(s.id).name, lang)).join(", " + t("then", {}, lang) + " ");
    return {
      content: [
        h("h1", { class: "title" }, updated ? T("plan_updated") : T("plan_title")),
        state.wheelchair ? h("span", { class: "pill-note" }, "♿ " + T("step_free")) : null,
        list,
      ],
      bottom: [
        state.family ? button(T("send_family"), "👪", "btn-soft", sharePlan) : null,
        button(T("lets_go"), "→", "btn-primary", nextStop),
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

  // 6 & 8. Walk — one spoken step at a time
  walk({ step = 0 }) {
    const steps = currentSteps();
    const i = Math.min(step, steps.length - 1);
    const s = steps[i];
    const stop = state.plan[stopIndex()];
    const p = place(stop.id);
    const wcBtn = h("button", { class: "wc-badge" + (state.wheelchair ? " on" : ""), "aria-pressed": String(state.wheelchair), "aria-label": T("wheelchair"), onclick: () => {
      state.wheelchair = !state.wheelchair;
      toast(root, state.wheelchair ? "♿ " + T("step_free") : "🚶");
      go("walk", { step: 0 }, { replace: true });
    } }, "♿");
    const notice = stop.id === "pharmacy" ? activeNotice() : null;
    return {
      tint: null,
      right: wcBtn,
      content: [
        journeyBar(state.plan, stopIndex()),
        h("p", { class: "step-count" }, tr(p.name) + " · " + T("step_n", { i: i + 1, n: steps.length })),
        illustration(s.icon, TINT_BLOB[p.tint]),
        h("h1", { class: "instruction center" }, stepText(s)),
        state.wheelchair ? h("span", { class: "pill-note" }, "♿ " + T("step_free")) : null,
        notice ? h("div", { class: "notice-bar" }, "📢 " + notice.text) : null,
      ],
      bottom: [
        answerButtons({
          yesLabel: T("i_see_it"), againLabel: T("say_again"),
          onYes: () => seeIt(),
          onAgain: () => {
            state.againTaps += 1;
            if (state.againTaps >= 2) { state.againTaps = 0; return go("tiles", { ctx: "journey" }); }
            say(s.key, resolveParams(s.params));
          },
        }),
        h("div", { class: "btn-row" },
          h("button", { class: "link", onclick: () => startListening("walk") }, "🎙 " + T("hold_speak")),
          h("button", { class: "link", onclick: () => go("tiles", { ctx: "journey" }) }, "🆘 " + T("help"))),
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
    let tint = "aqua", top, title, sub, action, extraKey, extraParams = {};
    if (p.kind === "registration") {
      top = h("div", { class: "big-tick" }, "✓");
      title = tr(p.name); sub = label + " · " + T("reg_extra").replace(/\.$/, "");
      extraKey = "reg_extra";
      action = button(T("done"), "✓", "btn-primary", () => { markCurrentDone(); nextStop(); });
    } else if (p.kind === "doctor") {
      tint = "yellow";
      top = illustration("👩‍⚕️", "var(--yellow)");
      title = label; sub = tr(p.name) + " · " + T("wait_name");
      extraKey = "doc_extra";
      action = button(T("done_doctor"), "✓", "btn-primary", () => { markCurrentDone(); go("rx"); });
    } else if (p.kind === "lab") {
      tint = "pink";
      top = illustration(p.icon, "var(--pink)");
      title = tr(p.name) + ", " + label; sub = T("report_at", { time });
      extraKey = "lab_extra"; extraParams = { time };
      action = button(T("done"), "✓", "btn-primary", () => { markCurrentDone(); nextStop(); });
    } else {
      top = illustration("💊", "var(--aqua)");
      title = label; sub = T("pharm_extra");
      extraKey = "pharm_extra";
      action = button(T("done"), "✓", "btn-primary", () => { markCurrentDone(); nextStop(); });
    }
    return {
      tint,
      content: [journeyBar(state.plan, stopIndex()), top, h("h1", { class: "title center" }, title), h("p", { class: "sub center" }, sub)],
      bottom: [action],
      onEnter() {
        buzz([40, 60, 40]);
        say("arrived_spoken", { place: p.name, extra: (lang) => t(extraKey, extraParams, lang) });
      },
    };
  },

  // 10. Prescription: photo first, "Tell Bolo instead" second
  rx() {
    const input = h("input", { type: "file", accept: "image/*", capture: "environment", class: "sr-only", onchange: (e) => {
      const f = e.target.files && e.target.files[0];
      if (f) go("reading", { file: f });
    } });
    const photoBtn = h("label", { class: "btn btn-primary" }, input, h("span", { class: "ico" }, "📷"), h("span", {}, T("rx_take")));
    return {
      tint: "sky",
      content: [
        illustration("📄", "var(--sky)"),
        h("h1", { class: "title center" }, T("rx_title")),
        aiKeySet() ? null : h("span", { class: "pill-note" }, T("ai_off")),
      ],
      bottom: [
        photoBtn,
        button(T("rx_tell"), "🎙", "btn-soft", () => startListening("doctor")),
        h("button", { class: "link", onclick: () => go("reading", { file: null }) }, T("rx_sample")),
      ],
      onEnter() { say("rx_spoken"); },
    };
  },

  reading({ file }) {
    const url = file ? URL.createObjectURL(file) : null;
    return {
      tint: "sky",
      content: [
        url ? h("img", { class: "photo-thumb", src: url, alt: "" }) : illustration("📄", "var(--sky)", true),
        h("div", { class: "spinner", role: "progressbar", "aria-label": T("rx_reading") }),
        h("h1", { class: "title center" }, T("rx_reading")),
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
    const testNames = rx.tests.map((id) => tr(place(id).name));
    const medNames = rx.medicines.map((id) => (P.medicines.find((m) => m.id === id) || { name: id }).name);
    const list = h("ul", { class: "med-list" },
      ...testNames.map((n) => h("li", {}, "🧪 " + n, h("span", { class: "tag ok" }, T("rx_tests")))),
      ...medNames.map((n) => h("li", {}, "💊 " + n)),
      rx.fromVoice && state.heard ? h("li", {}, "🗣 “" + state.heard + "”") : null);
    return {
      tint: "sky",
      content: [
        h("h1", { class: "title" }, T("rx_check_title")),
        rx.demo ? h("span", { class: "badge demo" }, "🧪 " + T("rx_demo")) : null,
        list,
        medNames.length ? h("p", { class: "sub" }, "⚕️ " + T("check_pharmacist")) : null,
      ],
      bottom: [answerButtons({
        yesLabel: T("yes"), againLabel: T("say_again"),
        onYes: () => applyRx(),
        onAgain: () => (rx.fromVoice ? go("listening", { ctx: "doctor" }, { replace: true }) : sayRx()),
      })],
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
    const content = [];
    if (m) {
      content.push(h("span", { class: "badge ok" }, "✓ " + T("available") + " · " + m.available.length + "/" + m.items.length));
      content.push(h("h1", { class: "title center" }, T("counter", { n: counter })));
      content.push(h("ul", { class: "med-list" }, ...m.items.map((it) => h("li", {}, it.name,
        it.inStock ? h("span", { class: "tag ok" }, T("counter", { n: it.counter })) : h("span", { class: "tag out" }, T("buy_outside"))))));
    } else {
      content.push(h("h1", { class: "title center" }, T("counter", { n: counter })));
      content.push(h("p", { class: "sub center" }, T("pharm_extra")));
    }
    if (notice) content.push(h("div", { class: "notice-bar" }, "📢 " + notice.text));
    return {
      tint: "aqua",
      content: [h("h1", { class: "title" }, T("med_title")), ...content],
      bottom: [button(T("take_me"), "→", "btn-primary", () => { state.medChecked = true; go("walk", { step: 0 }); })],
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
      content: [
        illustration("🎉", "var(--pink)"),
        h("h1", { class: "title center" }, T("all_done")),
        hadTest ? h("p", { class: "heard" }, "🔔 " + T("report_reminder", { room, time: H.reportTime })) : null,
      ],
      bottom: [
        button(T("send_family"), "👪", "btn-primary", sharePlan),
        button(T("start_again"), "↺", "btn-soft", () => {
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
    const tile = (icon, label, tint, onClick) => h("button", { class: `tile c-${tint}`, onclick: () => { buzz(); onClick(); } }, h("span", { class: "e", "aria-hidden": "true" }, icon), label);
    if (ctx === "home") {
      Object.entries(H.places).filter(([, p]) => p.kind === "doctor").forEach(([id, p]) => {
        grid.append(tile(p.icon, tr(p.name), p.tint, () => { state.heard = ""; startPlan(id); }));
      });
    } else if (ctx === "doctor") {
      ["lab", "xray"].forEach((id) => grid.append(tile(place(id).icon, tr(place(id).name), place(id).tint, () => {
        state.rx = { demo: false, fromVoice: false, tests: [id], medicines: [] }; applyRx();
      })));
      grid.append(tile("💊", tr(place("pharmacy").name), "aqua", () => { state.rx = { demo: false, tests: [], medicines: [] }; applyRx(); }));
    } else {
      // Journey: jump to any stop that is not done yet.
      state.plan.forEach((s) => {
        if (s.status === "done") return;
        const p = place(s.id);
        grid.append(tile(p.icon, tr(p.name), p.tint, () => {
          state.forcedStop = s.id;
          if (s.id === "pharmacy") state.medChecked = true;
          go("walk", { step: 0 });
        }));
      });
    }
    return {
      tint: "yellow",
      content: [
        illustration(noisy ? "👂" : "👆", "var(--yellow)", "xs"),
        h("h1", { class: "instruction center" }, noisy ? T("too_noisy") : T("tap_instead")),
        grid,
      ],
      bottom: [],
      onEnter() { say(noisy ? "tiles_spoken" : "tap_instead"); },
    };
  },

  // 16. Not sure: "Which one?"
  which({ options }) {
    const grid = h("div", { class: "tiles" });
    options.forEach((id) => {
      const p = place(id);
      grid.append(h("button", { class: `tile c-${p.tint}`, style: "min-height:200px", onclick: () => { buzz(); startPlan(id); } },
        h("span", { class: "e", "aria-hidden": "true", style: "font-size:64px" }, p.icon), tr(p.name)));
    });
    return {
      content: [
        h("h1", { class: "title center" }, T("which_one")),
        state.heard ? h("p", { class: "heard" }, "“" + state.heard + "”") : null,
        grid,
      ],
      bottom: [button(T("say_again"), "↻", "btn-again", () => go("listening", { ctx: "home" }, { replace: true }))],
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
        h("button", { onclick: () => { state.notices = removeNotice(n.at); draw(); } }, "✕"))));
    };
    draw();
    return {
      content: [
        h("h1", { class: "title" }, T("staff_title")),
        h("p", { class: "sub" }, T("staff_hint")),
        list,
      ],
      bottom: [
        h("div", { class: "mic-wrap" }, micButton({ label: T("staff_hint"), small: true, onStart: () => startListening("staff") })),
        button("Pharmacy counter 2 closed, use counter 4", "📢", "btn-soft", () => {
          state.notices = addNotice("Pharmacy counter 2 closed, use counter 4"); draw(); toast(root, "✓");
        }),
      ],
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
