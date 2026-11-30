# Bolo 🎙️

**Tell Bolo why you came. It walks you through the whole hospital visit by voice, one step at a time, in your language.**

Built for *India Runs on Voice* by Scaler × Wispr (Round 2). Tracks: Healthcare and Everyday Access.

**Try it live:** https://provasishhaldar98-stack.github.io/Bolo-application_team-Dal-baati/ (open in Chrome; allow the mic)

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
2. **Say why you came, in your own words.** For example: *"Mujhe heart ke doctor ko dikhana hai"*, *"bukhar hai"*, or just *"I need to see a doctor"* (that goes to the General doctor).
3. **Bolo reads it back.** "Heart doctor?" Tap Yes, or say it again.
4. **You get a plan.** Registration, then Heart doctor (Room 14), then Medicines.
5. **Walk, one spoken step at a time.** "Go to the lift, turn right." Tap *I see it* for the next step.
6. **After the doctor, tell Bolo where the doctor sent you.** Hold the mic and speak, for example *"Khoon ki jaanch aur dawai."* Or tap *Add prescription photo*. Bolo reads it, says the tests and medicines back, and asks you to check them with the pharmacist. Without an AI key this is a clearly labelled demo read.
7. **The plan updates.** The blood test at Counter 3 is added (report at 2 PM). Bolo walks you there ("Turn right, go to Counter 3"), then tells you when you have reached.
8. **Medicine check, then the walk to the pharmacy.** See what is in stock and at which counter, and what you must buy outside. Say *"le chalo"* and Bolo guides you there ("Turn left, go to Counter 4"), then tells you when you have reached.
9. **All done.** A reminder to bring the report back, and *Send plan to family*.

**Fully hands-free.** After the first tap on your language, you never have to touch the screen. After Bolo speaks, it keeps listening. Say *"pahunch gaya"*, *"I have reached"*, *"ho gaya"*, *"haan"* or *"chalo"* to move to the next step. Say *"aage kya?"* for the next direction, *"phir se"* to hear a step again, or *"peeche"* to go back. Every screen shows a small *Say "…"* line, so people know what to say. On the home screen and after the doctor, just say where you need to go. Hold the phone to your ear in a noisy corridor; earphones work best.

**Wheelchair-friendly routes.** Tap the *Wheelchair* button on the home screen. Every route then uses ramps and lifts, never stairs or steps, and shows a *Step-free route* badge.

**When voice fails.** If Bolo can't hear you twice, it shows big picture tiles you can tap. If two places sound alike, it asks *"Which one?"* with two big cards.

**Staff notices.** Open `http://localhost:8080/#staff` in a second tab and add *"Pharmacy counter 2 closed, use counter 4"*. The patient tab moves the medicines to counter 4 right away.

**Change language.** Long-press the *You are at* hospital card on the home screen.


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
