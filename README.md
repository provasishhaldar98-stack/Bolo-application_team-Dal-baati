# Bolo 🎙️

**Tell Bolo why you came. It walks you through the whole hospital visit by voice, one step at a time, in your language.**

Built for *India Runs on Voice* by Scaler × Wispr (Round 2). Tracks: Healthcare and Everyday Access.

<p>
  <img src="docs/screens/02-home.png" width="190" alt="Home screen with the big mic" />
  <img src="docs/screens/05-plan.png" width="190" alt="Your plan" />
  <img src="docs/screens/06-walk-wheelchair.png" width="190" alt="Walk step with step-free route" />
  <img src="docs/screens/13-medicine-check.png" width="190" alt="Medicine check" />
</p>

## The problem

A visit to a big government hospital is a chain of places: registration, the doctor's room, a test in another block, then the pharmacy. Signs are full of text, blocks look the same, and counters move. In one large hospital study, about 7 in 10 patients had to ask someone for the way. People are not only lost in space. They are lost in the process: *"What do I do next?"*

## Who it is for

First-time patients and the family member holding the phone. Elderly people. People who can't read English, or can't read at all. Wheelchair users. Parents carrying a child. People with low vision.

## What Bolo does

1. **Pick your language.** Hindi, English, Bengali, Tamil, Telugu or Marathi.
2. **Say why you came.** For example: *"Mujhe heart ke doctor ko dikhana hai."*
3. **Bolo reads it back.** "Heart doctor?" Tap Yes, or say it again.
4. **You get a plan.** Registration, then Heart doctor (Room 14), then Medicines.
5. **Walk, one spoken step at a time.** "Go to the lift, turn right." Tap *I see it* for the next step.
6. **After the doctor, tell Bolo what the doctor said.** Hold the mic and speak, or tap *Photo* to snap the prescription (or *Sample* to try a demo one). Bolo reads the medicine names back and asks you to check them with the pharmacist.
7. **The plan updates.** The blood test at Counter 3 is added (report at 2 PM).
8. **Medicine check.** See what is in stock and at which counter, and what you must buy outside.
9. **All done.** A reminder to bring the report back, and *Send plan to family*.

**Wheelchair-friendly routes.** Tap the *Wheelchair* button on the home screen, or the wheelchair button on any walking step. Every route then uses ramps and lifts, never stairs or steps, and shows a *Step-free route* badge.

**When voice fails.** If Bolo can't hear you twice, it shows big picture tiles you can tap. If two places sound alike, it asks *"Which one?"* with two big cards.

**Staff notices.** Open `http://localhost:8080/#staff` in a second tab and add *"Pharmacy counter 2 closed, use counter 4"*. The patient tab moves the medicines to counter 4 right away.

**Change language.** Long-press the *You are at* hospital card on the home screen.

## Design

The look follows our Figma file ([Bolo screens · restyled](https://www.figma.com/design/qHDTG6pj7KWTjzltjeTAiL/Bolo-Application_Scaler-Hackathon)): soft lavender background, flat illustrations drawn as inline SVG (`public/js/art.js`), pill buttons with a round icon, a big pink mic on a lavender arc, and every spoken line shown as a caption next to the Bolo mascot.

## How to run it (judges)

You need Docker. No keys are needed.

```bash
docker compose up
```

Then open **http://localhost:8080** in **Google Chrome** and allow the microphone.

The main screen loads with no keys and no internet setup. The whole app also works by tapping.

### Step by step, in plain words (for the team)

1. Install **Docker Desktop** from docker.com and open it. Wait until it says it is running.
2. Open **Terminal** (Mac) or **PowerShell** (Windows).
3. Go into this folder. Type `cd ` (with a space), drag the `bolo` folder into the window, and press Enter.
4. Type `docker compose up` and press Enter. The first time takes a minute.
5. Open Chrome and go to `http://localhost:8080`.
6. To stop it, go back to the Terminal and press `Ctrl + C`.

## Voice vs tap

| What | By voice | By tap |
|---|---|---|
| Say why you came | ✅ Hold the mic and speak | ✅ *Tap instead* → picture tiles |
| Confirm | ✅ Read back aloud | ✅ Yes / Say again |
| Walking steps | ✅ Spoken + "haan, dikh gaya" | ✅ I see it / Say again |
| After the doctor | ✅ "Khoon ki jaanch aur dawai" | ✅ Photo, sample prescription, or tiles |
| Every spoken line | ✅ Also shown as a caption | — |

Voice uses the free speech features built into the browser (Web Speech API). It works best in Chrome. Chrome sends the audio to Google to turn it into text, so it needs internet, but no key. In browsers without voice (like Firefox), Bolo says so and goes straight to tap tiles.

If the phone has no voice for a language (for example Tamil on some laptops), Bolo speaks the English line and still shows the caption in your language.

## The optional AI key

Bolo works fully without any key.

- **Understanding speech:** a keyword list per department in 6 languages, including Hinglish and local names ("haddi wala doctor" → Bone doctor). See `public/data/hospital.json`.
- **Reading the prescription:** without a key, Bolo shows a **demo read**. It uses a sample prescription for that doctor and labels it clearly: *"Demo read · AI key not set"*. The medicine check against the hospital pharmacy list is real.
- **With a key (planned for the finale):** `public/config.js` has an `aiKey` field. When set, messy speech and real prescription photos would go to an AI model. Never commit a real key.

## How it is built

- Plain HTML, CSS and JavaScript. No framework and no build step, so there is less to break.
- Served by `nginx:alpine` in Docker.
- Mock data for a fictional *Government Medical College Hospital*: `public/data/hospital.json` (places, routes, keywords), `pharmacy.json` (stock), `i18n.json` (all words in 6 languages).
- Routes are built from block, floor and landmark. In a real hospital, staff or a volunteer would record each route once by voice. No beacons or new hardware are needed.

```
public/
├── index.html, styles.css, config.js
├── js/  app.js (screens) · voice.js · intent.js · plan.js · prescription.js · staff.js · ui.js · i18n.js
└── data/ hospital.json · pharmacy.json · i18n.json
```

## Notes

- The Bengali, Tamil, Telugu and Marathi text was written with AI help and needs a check by native speakers.
- Design blueprint (Figma): https://www.figma.com/design/qHDTG6pj7KWTjzltjeTAiL/Bolo-Application_Scaler-Hackathon
- Demo video: *link coming*
- Team: *to add*
- Built by voice with **Wispr Flow**. See `prompts/` for the dictated prompts.
