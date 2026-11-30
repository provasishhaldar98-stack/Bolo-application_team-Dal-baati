# CLAUDE.md — Bolo (Scaler × Wispr "India Runs on Voice" hackathon, Round 2)

This file is the full handoff for this project. Read it fully before writing code. It covers: the hackathon, the submission rules, the product (Bolo), the design spec, every correction made so far, the technical plan, and what is still open.

## 0. TL;DR

- **Build:** a working, voice-first mobile web app prototype called **Bolo** that guides a patient step by step through a visit to a large Indian government hospital.
- **Deadline:** 30 Nov 2026, 11:59 pm IST. One submission only.
- **Submit 3 things:** (1) public GitHub repo with `docker-compose.yml` that starts with one command and needs no secret keys, (2) demo video on YouTube ≤ 3 min, (3) pitch deck PDF.
- **Stack decision:** plain HTML/CSS/JS (no build step), browser Web Speech API for speech-in and speech-out (free, no keys), served by nginx in Docker. Optional AI key → if missing, show "key not set" and fall back to keyword matching.
- **Owner:** Provasish (M.Des Smart Product Design, IIT Jodhpur). Design background, not a full-time developer → explain terminal/Git/Docker steps plainly when needed.

## 1. The hackathon

- Name: India Runs on Voice by Scaler × Wispr — https://hackos.scaler.com/wispr
- Theme: voice-first tools for India, for people shut out because something has to be read, written or typed. Five tracks: civic services, healthcare, education, small business, everyday access. Bolo sits in Healthcare + Everyday Access.
- Participants build "by voice" using Wispr Flow (mandatory tool for dictating). Showing dictated prompts in the repo is a nice touch.
- Timeline: Round 1 (Idea, Prompt, Impact) done. Round 2 = build round. Shortlist 2 Dec. Finale = on-campus live build on 13 Dec.
- Team: solo or up to 3.
- Support: Discord, or wispr.support@scaler.com.

## 2. Round 2 submission rules (hard requirements)

Build a working prototype, not a full product. Send three things. A live link is optional. You can submit only once, by 30 Nov, 11:59 pm.

**1 · Code on GitHub** — "We start your app from this code. If it does not start, your build cannot move ahead."
- Repo must be public.
- Must include `docker-compose.yml` so judges start the app with one command (`docker compose up`).
- App must start and show its main screen without any secret keys. Judges will not add keys. A feature needing a key may show a "key not set" message.
- Write your own code during the hackathon, ~300+ lines. A starter template with small changes will fail.

**2 · Demo video on YouTube** — public or unlisted, ≤ 3 minutes, show the product working.

**3 · Pitch deck (PDF)** — judges read the words, not the pictures; key points as text. Must cover:
1. Problem and solution
2. Who it is for — users and how many there could be
3. What it depends on — voice tools, AI models, services; what happens if they get costly or stop working
4. Launch plan — how to reach first users and grow

Correction: deadline is 30 Nov 11:59 pm (not 29 Nov), and judges run code. Figma alone does not count.

## 3. The product: Bolo

**One line:** You tell Bolo why you came, and it walks you through the whole hospital visit by voice, one step at a time, in your language.

**Problem**
- A big government hospital visit is a sequence: registration → doctor's room → test somewhere else → back to doctor → pharmacy. Each in a different place.
- Signs are text-heavy, blocks look identical, few landmarks. Counters move or close without notice. Medicine may not be in stock — patients learn this only after queuing.
- In one large hospital OPD study, 69.6% of patients relied on human help to navigate (~7 in 10).
- People are lost in the process ("what do I do next?"), not just in space. GPS doesn't work indoors; Google Maps doesn't know the hospital's process.

**Users:** first-time patients and the family member with them (often holding the phone); elderly people, people who can't read English or can't read at all, wheelchair users, parents carrying a child, low-vision users; monthly returning chronic patients. Languages: Hindi, English, Bengali, Tamil, Telugu, Marathi, and mixed speech ("heart wale doctor kahan hai"). Local names ("haddi wala doctor" = Orthopaedics). Strong accents, cheap phones, weak network, noisy corridors.

**Why voice:** hands and eyes are busy; wayfinding is naturally a conversation; one mode works for low-literacy, elderly and blind users alike.

**Scope (correction):** all government hospitals in India (AIIMS, medical colleges, district and regional hospitals). Do not specifically name AIIMS Jodhpur. AIIMS Disha already covers AIIMS campuses with beacons (low usage). Bolo follows the whole visit as a spoken sequence, needs no beacons (staff or a volunteer record routes once by voice), and checks pharmacy stock.

**Naming (correction):** "Saathi" → final name **Bolo**.

**Prescription feature (added by user):** after the doctor, the patient photographs the handwritten prescription. Bolo reads it and says what's next in plain words ("Pehle khoon ki jaanch, counter 3. Phir dawai."). It checks each medicine against the hospital pharmacy list (available + counter, or buy outside). It reads medicine names back so the patient or pharmacist can confirm (safety). The family member can follow the same plan on their own phone.

**Impact (reuse in deck):** UP government hospitals ≈ 26.21 crore OPD visits in 2025-26; AIIMS Delhi ≈ 50 lakh OPD visits/year. Staff answer "where is this?" hundreds of times a day. Pilot targets (our own goals): ≥ 6 in 10 reach the room without asking; one-third less gate-to-doctor time; ≥ 8/10 understood first time in noise; 40% fewer direction questions at help desk; half of monthly patients use it again. Main risk: wrong direction (mishearing, misreading handwriting, stale data). Mitigations: read-back before acting, staff voice updates in seconds, big picture-tile fallback. Business: hospitals or state health departments pay a yearly fee per hospital; no new hardware.

**Writing style rule:** user-facing and submission text must be very simple, very human. Short sentences, plain words, no jargon, no hype.

## 4. Design spec

Figma blueprint: https://www.figma.com/design/qHDTG6pj7KWTjzltjeTAiL/Bolo-Application_Scaler-Hackathon

- iPhone 16 frame, 393 × 852. Safe area 59 top, 34 bottom, 20 sides. Main buttons in the bottom third. Haptics (`navigator.vibrate`) and swipe-back. On desktop, center a 393×852 phone frame.
- Max 8 words per screen. One main action per screen. No menus, tabs, maps or forms.
- Fonts: Poppins + Noto Sans for Indian scripts. Title 34, instruction 30, buttons 22, nothing below 18.
- Buttons: full-width pills, 72 tall, 28 radius, icon + label. One illustration per screen, top half. Every icon has a label. Contrast ≥ 4.5:1. Every spoken line also shown as a caption.
- **Palette update (Pro, 29 Nov):** take colours and feel from Pro's reference UI: soft lavender background, sky blue, royal blue, pink, rounded cards, big round mic, black text. The earlier cream/brown palette stays dropped. No brown, beige or green.

Components: mic button (big circle, "Hold and speak"), listening state with waveform, answer buttons ("Yes ✓" and "Say again ↻"), journey bar (dots, current large, finished ticked), back arrow top-left.

Screens: 1 Language · 2 Home · 3 Listening · 4 Confirm · 5 Your plan · 6 Walk · 7 Arrived Registration · 8 Walk · 9 Arrived Doctor · 10 Prescription photo · 11 Plan updated · 12 Arrived Blood test · 13 Medicine check · 14 All done · 15 Didn't hear (picture tiles) · 16 Not sure (which one?).

Voice behaviour: always read back before acting; reply in the language the user mostly spoke; two failed tries → tap tiles; low confidence → "Which one?"; wheelchair ON → lift and ramp, never stairs; long-press the logo to change language.

Staff update (optional): separate staff view with mic + live notices, e.g. "Pharmacy counter 2 closed, use counter 4".

## 5. Technical plan

Constraints: `docker compose up` must work on a clean machine; main screen loads with zero keys; ≥ 300 lines of original code; no framework, no build step.

- Frontend: `public/index.html`, `styles.css`, `js/*.js` (ES modules).
- Speech-to-text: Web Speech API (`hi-IN`, `en-IN`, `bn-IN`, `ta-IN`, `te-IN`, `mr-IN`), `maxAlternatives` + `confidence`. Missing API → friendly notice + tap tiles.
- Text-to-speech: `speechSynthesis`; if a language voice is missing, speak the English line and still show the native caption.
- Intent matching (no key): keyword/synonym dictionary per department incl. Hinglish and local names. Tie or weak score → "Which one?"; no match twice → tiles.
- Optional AI layer: `public/config.js` → `aiKey`. Not set → "AI key not set — using simple matching". Never block startup. Never commit keys.
- Prescription photo: `<input type="file" accept="image/*" capture="environment">`. Without a key: demo read clearly labelled "demo", check against `pharmacy.json`, read names back, "confirm with pharmacist".
- Data: `data/hospital.json`, `data/pharmacy.json`, `data/i18n.json`. Generic fictional "Government Medical College Hospital".
- State in memory; `localStorage` only for language and staff notices, wrapped in try/catch.
- "Send plan to family": `navigator.share`, fallback copy to clipboard.
- Serving: nginx:alpine. Open http://localhost:8080 in Chrome.

## 6. Build order

1. Scaffold, Docker. 2. Router, tokens, components. 3. Screens tap-only end to end. 4. Voice. 5. Intent + data + plan + wheelchair. 6. Prescription + medicine check. 7. Family share, staff view. 8. Judge test (fresh clone, no keys). 9. README, screenshots, push.

## 7. Remaining deliverables after code

- Demo video (≤ 3 min): problem ~20 s → speak "Mujhe heart ke doctor ko dikhana hai" → read-back → plan → walk → prescription photo → plan updates → medicine at counter 4 → one failure + recovery (tap tiles) → close.
- Pitch deck PDF: 4 sections as text. Dependencies: browser speech (free) / optional AI / route + pharmacy data; if costly or down → keyword matching + tap tiles + stored routes keep working. Launch: one hospital → help-desk partnership → QR codes at entrance → medical-college and district hospitals.
- Final check: GitHub + YouTube links in incognito, PDF opens. Submit once.

## 8. Decisions log

1. **Screen 10:** "Photo of your prescription" is the main action; "Tell Bolo instead" (voice) is secondary. (Recommended, built this way 29 Nov; confirm with Pro.)
2. Team members and roles — not confirmed.
3. **AI key:** keyword-only + clearly labelled demo prescription read; optional key path stubbed with "key not set".
4. Docker Desktop + Git + GitHub account on Pro's laptop — to check.
5. Translations for bn/ta/te/mr were written by Claude and should be checked by a native speaker.
6. **Flow (Pro, 29 Nov):** design around the real visit: gate → registration (OPD slip) → doctor's room → tests → pharmacy → bring report back. Wheelchair-friendly routes are a must.
