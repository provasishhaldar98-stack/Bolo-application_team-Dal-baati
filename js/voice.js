// voice.js — speech in (SpeechRecognition) and speech out (speechSynthesis).
// Free browser features, no keys. Best in Chrome. Everything also works by tapping.

const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
export const canListen = Boolean(SR);
export const canSpeak = "speechSynthesis" in window;

let voices = [];
function loadVoices() {
  try { voices = window.speechSynthesis.getVoices() || []; } catch { voices = []; }
}
if (canSpeak) {
  loadVoices();
  window.speechSynthesis.onvoiceschanged = loadVoices;
}

export function hasVoiceFor(code) {
  if (!canSpeak) return false;
  const base = code.split("-")[0];
  return voices.some((v) => v.lang === code || v.lang.replace("_", "-") === code)
    || voices.some((v) => v.lang.startsWith(base + "-") || v.lang.startsWith(base + "_"));
}

function findVoice(code) {
  const base = code.split("-")[0];
  return voices.find((v) => v.lang === code)
    || voices.find((v) => v.lang.replace("_", "-") === code)
    || voices.find((v) => v.lang.startsWith(base));
}

// Speak a line. `fallback` = {text, code} used when the phone has no voice for this language.
export function speak(text, code, fallback) {
  return new Promise((resolve) => {
    if (!canSpeak || !text) return resolve();
    try {
      window.speechSynthesis.cancel();
      let useText = text, useCode = code;
      if (!hasVoiceFor(code) && fallback) { useText = fallback.text; useCode = fallback.code; }
      const u = new SpeechSynthesisUtterance(useText.replace(/[💜🙏🔔✓↻]/gu, ""));
      u.lang = useCode;
      const v = findVoice(useCode);
      if (v) u.voice = v;
      u.rate = 0.95;
      u.onend = resolve;
      u.onerror = resolve;
      window.speechSynthesis.speak(u);
      setTimeout(resolve, 12000); // never hang the flow
    } catch { resolve(); }
  });
}

export function stopSpeaking() {
  try { window.speechSynthesis.cancel(); } catch { /* ignore */ }
}

// Listen once. Returns {alternatives: [{text, confidence}], error}
let active = null;
export function listen(code, { onInterim } = {}) {
  return new Promise((resolve) => {
    if (!SR) return resolve({ alternatives: [], error: "unsupported" });
    stopSpeaking();
    const rec = new SR();
    rec.lang = code;
    rec.interimResults = true;
    rec.maxAlternatives = 3;
    rec.continuous = false;
    let finalAlts = null, error = null, lastInterim = "";
    rec.onresult = (e) => {
      const res = e.results[e.results.length - 1];
      if (res.isFinal) {
        finalAlts = Array.from(res).map((a) => ({ text: a.transcript.trim(), confidence: a.confidence }));
      } else {
        lastInterim = Array.from(e.results).map((r) => r[0].transcript).join(" ");
        onInterim && onInterim(lastInterim);
      }
    };
    rec.onerror = (e) => { error = e.error; };
    rec.onend = () => {
      active = null;
      if (!finalAlts && lastInterim) finalAlts = [{ text: lastInterim.trim(), confidence: 0.4 }];
      resolve({ alternatives: finalAlts || [], error });
    };
    try { rec.start(); active = rec; } catch (err) { resolve({ alternatives: [], error: "start-failed" }); }
  });
}

export function stopListening() {
  if (active) { try { active.stop(); } catch { /* ignore */ } }
}

export function isListening() { return Boolean(active); }
