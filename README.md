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

Bolo turns a hospital visit into a short, spoken list of steps. It tells you one step at a time, waits until you say you are there, and then tells you the next one. You do not need to read signs, type, or know how the hospital works.

Below is a full visit, the way a patient uses it. The example is a heart patient, Hindi speaker.

### The visit, step by step

**1. Pick your language (the only tap).**
Six big tiles: Hindi, Bengali, Tamil, Telugu, Marathi, English. Tap one and Bolo says hello in that language.
*Why:* browsers allow the microphone only after one tap, so we made that tap useful. Tiles show each language in its own script, so people find theirs without reading English.

**2. Say why you came, in your own words.**
Bolo asks *"बोलिए, कहाँ जाना है?"* and starts listening by itself. You can say *"मुझे दिल के डॉक्टर को दिखाना है"*, *"heart ke doctor"*, *"bukhar hai"*, *"haddi wala doctor"*, or just *"I need to see a doctor"*.
*Why:* people describe a problem, not a department. Bolo understands body parts, illnesses, local names and mixed Hindi-English. If nothing specific is said, it starts with the General doctor, because that is where an OPD visit usually begins.

**3. Bolo reads it back: "Heart doctor?"**
Say *"हाँ"* to go on, or *"नहीं"* to say it again.
*Why:* a wrong place costs a patient an hour in the wrong queue. Bolo never acts on what it heard without checking first.

**4. You get the plan for today.**
"3 stops for today": Registration, Heart doctor (Room 14, Floor 2), Medicines. Say *"आगे क्या?"* to start.
*Why:* people are not only lost in the building, they are lost in the process. Seeing the whole visit up front answers *"what happens after this?"* before it is asked.

**5. Walk to Registration.**
One instruction per screen, with a picture: *"Go to the lift, turn right."* When you are there, say *"पहुँच गया"*.
*Why:* one short step is easy to remember while walking in a crowd. Each walk screen shows a landmark and a turn, not a map, because many people cannot read maps.

**6. "You're here": Registration counter.**
Bolo confirms you arrived and tells you what to do: *"Get your slip here."* Say *"हो गया"* when done.
*Why:* arriving is not the end of a step. The patient also needs to know what to do at the counter.

**7. Walk to the doctor: "Take the lift to floor 2."** Say *"पहुँच गया"*.
**8. "You're here": Room 14, Floor 2.** *"Wait for your name."* Say *"हो गया"* after the doctor.

**9. "What did the doctor say? Where do you need to go next?"**
Say it, for example *"खून की जाँच और दवाई"*. Or tap *Add prescription photo*. Bolo reads the prescription and shows each test and medicine, with its counter, and asks *"Is this right?"*.
*Why:* the next steps come from the doctor, not from Bolo. We ask the specific question "where do you need to go next?", so the patient answers with a place, not the whole conversation. Medicine names are read back so the patient or pharmacist can catch a mistake.

**10. The plan updates: "New step added."**
Blood test, Counter 3, is added before Medicines.
*Why:* the visit changes after the doctor. Bolo updates the list instead of the patient keeping it in their head.

**11. Walk to the blood test: "Turn right, go to Counter 3."** Bolo adds the landmark: *"Walk to the canteen and turn right."* Say *"पहुँच गया"*.
**12. "You're here": Blood test, Counter 3.** *"Report at 2 PM. I will remind you."* Say *"हो गया"*.

**13. Medicine check.**
Before you walk, Bolo checks the hospital pharmacy: *"Available, in stock today. Collect it at Counter 4."* Medicines that are not in stock are named, so you know to buy them outside.
*Why:* patients often learn a medicine is out of stock only after standing in the queue. Checking first saves that wait.

**14. Walk to the pharmacy: "Turn left, go to Counter 4."** Say *"le chalo"*, then *"पहुँच गया"*.
**15. "You're here": Medicines, Counter 4.** *"Show your slip, and check the medicine names with the pharmacist."* Say *"हो गया"*.

**16. All done. Get well soon.**
Say *"family ko bhejo"* to share the plan with a family member, or *"फिर से शुरू"* to start again.

### How you talk to Bolo

- **No tapping after the language.** After Bolo speaks, it keeps listening. Every step moves on by voice.
- **Every screen shows what to say.** A small line like *Say "पहुँच गया" or "आगे क्या?"* sits above the buttons, in your language. *Why:* people should never have to guess the right words.
- **A few words work everywhere:** *"आगे क्या?"* (what next / repeat the direction), *"पहुँच गया"* (I have reached), *"हो गया"* (done), *"हाँ"* / *"नहीं"*, *"फिर से"* (say it again), *"पीछे"* (go back). English works too: *"what's next"*, *"I have reached"*, *"done"*.
- **Every spoken line is also written** next to the Bolo mascot. *Why:* for people who cannot hear well, and for loud corridors.
- **Hold the phone to your ear in a crowd.** Bolo still hears you. Earphones work best.
- **Buttons are still there.** Every voice step also has a big button, for anyone who prefers to tap.

### When things go wrong

- **Bolo could not hear you twice:** it says *"Too noisy. Hold phone to ear."* and shows four big picture tiles: Registration, Doctor, Blood test, Medicines. Say or tap one. *Why:* a patient must never get stuck because of noise.
- **Two places sound alike:** for example *"pair mein sujan"* could be bone or skin. Bolo asks *"Which one?"* with two big picture cards. *Why:* asking is safer than guessing.

### Made for everyone

- **Wheelchair users:** tap *Wheelchair* on the home screen. Every route then uses ramps and lifts, never stairs, and shows a *Step-free route* badge: *"Ramp to the lift, turn right."*
- **Family:** tap *Family* on the home screen, and the plan gets a *Send plan to family* button, so the person helping can follow the same steps on their own phone.
- **Six languages,** including mixed Hindi-English speech. Bolo replies in the language you mostly spoke. To change language, long-press the *You are at* card on the home screen.
- **Hospital staff** can update Bolo by voice when something changes, for example *"Pharmacy counter 2 closed, use counter 4"*. Open `http://localhost:8080/#staff` in a second tab to try it. Patients are sent to the new counter right away.
- **Big text, big buttons, one action per screen,** and high contrast colours, for older people and low vision.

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
