// intent.js — understands what the person said, with no AI key.
// A keyword and synonym list per department (English, Hinglish, local names
// and Indian scripts). Strong words score 3, weak words score 1.

const LATIN = /^[a-z0-9 .\-']+$/;

export function normalise(text) {
  return " " + String(text || "").toLowerCase().replace(/[.,!?।॥"]/g, " ").replace(/\s+/g, " ").trim() + " ";
}

// Latin keywords must start at a word edge ("ear" should not match "heart").
// Indian-script keywords match anywhere, because endings change a lot.
export function has(text, kw) {
  const k = kw.toLowerCase();
  if (LATIN.test(k)) {
    const esc = k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp("(^|[^a-z])" + esc).test(text);
  }
  return text.includes(k);
}

function scoreText(text, intents) {
  const t = normalise(text);
  const scores = {};
  for (const [dept, words] of Object.entries(intents)) {
    if (dept.startsWith("_")) continue;
    let s = 0;
    for (const w of words.strong || []) if (has(t, w)) s += 3;
    for (const w of words.weak || []) if (has(t, w)) s += 1;
    if (s > 0) scores[dept] = s;
  }
  return scores;
}

// alternatives: [{text, confidence}] from speech recognition (or one typed/tapped text).
// Returns {status: "ok"|"unsure"|"none", dept, options, heard}
export function matchDepartment(alternatives, intents) {
  if (!alternatives || !alternatives.length) return { status: "none", heard: "" };
  const heard = alternatives[0].text;
  const conf = alternatives[0].confidence ?? 1;

  // Score every alternative; the first one counts most.
  const total = {};
  const perAlt = alternatives.map((alt, i) => {
    const sc = scoreText(alt.text, intents);
    const weight = i === 0 ? 1 : 0.5;
    for (const [d, s] of Object.entries(sc)) total[d] = (total[d] || 0) + s * weight;
    return sc;
  });
  const ranked = Object.entries(total).sort((a, b) => b[1] - a[1]);
  if (!ranked.length) return { status: "none", heard };

  const [best, second] = ranked;
  const topOfFirst = Object.entries(perAlt[0]).sort((a, b) => b[1] - a[1])[0];

  const strong = best[1] >= 3;
  const clearWinner = !second || best[1] - second[1] >= 2;
  // Low confidence: the recogniser was unsure AND the alternatives point to different places.
  const altsDisagree = topOfFirst && perAlt.some((sc) => {
    const top = Object.entries(sc).sort((a, b) => b[1] - a[1])[0];
    return top && top[0] !== topOfFirst[0];
  });
  const lowConfidence = conf > 0 && conf < 0.5 && altsDisagree;

  if (strong && clearWinner && !lowConfidence) return { status: "ok", dept: best[0], heard };
  // "I need to see a doctor" with no body part or illness named: start with the General doctor (OPD).
  // The read-back screen still asks "General doctor?" before anything happens.
  if (!second && best[0] === "medicine") return { status: "ok", dept: "medicine", heard };
  if (second) return { status: "unsure", options: [best[0], second[0]], heard };
  if (best[1] >= 1) return { status: "unsure", options: [best[0], best[0] === "medicine" ? "orthopaedics" : "medicine"], heard };
  return { status: "none", heard };
}

// "Reply in the language the person mostly spoke."
const HINGLISH = ["mujhe", "mujhko", "hai", "hain", "kahan", "kaha", "ke ", "ki ", "ka ", "ko ", "dikhana", "chahiye", "wale", "wala", "mera", "meri", "mein", "jana", "kya", "aur", "nahi", "haan", "doctor ko", "batao"];
export function detectLanguage(text, current) {
  const s = String(text || "");
  if (/[ঀ-৿]/.test(s)) return "bn";
  if (/[஀-௿]/.test(s)) return "ta";
  if (/[ఀ-౿]/.test(s)) return "te";
  if (/[ऀ-ॿ]/.test(s)) return current === "mr" ? "mr" : "hi";
  const t = normalise(s);
  const hits = HINGLISH.filter((w) => t.includes(" " + w.trim() + " ") || t.includes(" " + w)).length;
  if (/[a-z]/.test(t)) {
    if (hits >= 2) return "hi";
    if (hits === 0 && current === "hi") return "en";
  }
  return current;
}

export function matchCommand(text, commands) {
  const t = normalise(text);
  for (const name of ["repeat", "no", "next"]) {
    if ((commands[name] || []).some((w) => has(t, w))) return name;
  }
  return null;
}

// "Khoon ki jaanch aur dawai" -> {tests: ["lab"], medicines: true}
export function parseDoctorSaid(text, hospital) {
  const t = normalise(text);
  const tests = Object.entries(hospital.tests)
    .filter(([, words]) => words.some((w) => has(t, w)))
    .map(([id]) => id);
  // "x-ray" also contains "test"-like words only rarely; keep lab only if a lab word is there.
  const medicines = hospital.medicineWords.some((w) => has(t, w));
  return { tests, medicines };
}
