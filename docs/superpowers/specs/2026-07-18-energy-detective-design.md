# Energy Detective: Same Person, Different Day — Design

**Date:** 2026-07-18
**Replaces:** Screen 16 ("Energy Needs Explorer", the two-phase explore → BMR-calculator flow)
**Type:** Single-screen investigation game with six internal stages

---

## 1. Goal & Learning Outcome

Replace the profile calculator with a short (5–7 min) predict → compare → test → explain
investigation. Students learn that daily energy needs are shaped by age/growth, height/weight/body
size, biological sex/body composition, physical activity/lifestyle, and that sleep influences energy
**indirectly** (hunger, cravings, recovery, motivation to move) — **not** as a fixed calorie bonus.

**Hard content rules (non-negotiable):**
- Students must predict **before** seeing any estimate.
- Comparison rounds change exactly **one** variable.
- Sleep must **never** add or subtract a fixed calorie value; it drives *signal* indicators only.
- Lifestyle = total movement, commute, sports, study pattern, routine.
- Biological sex/body composition can affect estimates but is never the sole deciding factor.
- All kcal values labelled "approximate · educational estimate". Nothing framed as medical/dietary advice.

---

## 2. Integration Decisions

| Decision | Choice |
|---|---|
| Screen mapping | **One registered screen (16)** with six internal stages. No renumbering of screens 17–20; one progress dot; `BG_MAP` unchanged. Mirrors the existing `explore → build` phase pattern. |
| Old BMR UI | **Fully removed** — `renderEnergyBuild`, `estimateDailyEnergy`, `isValidProfile`, the metric steppers, and the numeric daily-estimate readout. No exact number is shown before a prediction anywhere. |
| Meal source (Stage 4) | **Reuse real plate kcal** (`state.finalPlate` / `state.freePlate` via existing `currentMealKcal()` logic) if present, else fall back to the spec's ~670 kcal. Profile needs stay fixed at 1900/2200/2600 so the % rings match the spec (35/30/26). |
| Scoring | **Weighted across stages**, normalized to /100; first-try correct scores higher than post-retry; tailored result message. |

---

## 3. State Shape

Replaces the current `state.energy`. Held in the global `state` object; full re-render on each action
(existing pattern). One `stage` machine plus per-stage sub-state:

```
energy: {
  stage: 'compare',        // compare | variable | sleep | meal | board | result
  score: { compare:0, explain:0, apply:0 },   // raw points, normalized to /100 at result
  compare:  { profile:null, evidence:null, locked:false, tries:0 },
  variable: { cardIdx:0, prediction:null, reason:null, locked:false, tries:0 },
  sleep:    { q1:null, q2:[], locked:false, tries:0 },
  meal:     { dropped:null, locked:false, tries:0 },
  board:    { zones:{}, prediction:null, evidence:[], locked:false, tries:0 },  // zones: cardId -> 'A'|'B'|'C'
}
```

`freshState()` initializes this; re-entering Screen 16 resets it. `locked` flags gate reveal
animations so meters/rings animate only **after** the answer is committed.

---

## 4. Stage Mechanics

Each stage = one sub-renderer returning HTML + one shared wirer (`wireScreen16`) that attaches
post-render animations. One stage visible at a time; stage change re-renders with a card-entry transition.

### Stage 1 — Compare (Who Needs More?)
- Two profile cards (Aarav vs Kabir — identical 14y/160cm/50kg; Kabir has 90-min football, Aarav none).
  Central energy meter (zone bar, no number). Evidence chips below: Age, Body size, Activity, Sleep,
  Biological sex/body composition.
- Action: select one profile + strongest evidence chip → lock.
- Correct = Kabir + Activity. Reveal: Kabir's meter rises + pulse; feedback explains activity.
- Wrong: nudge ("Both are the same age and body size. What changed in their day?"), one retry, then reveal.
- Scores **Compare** (identified who) + **Explain** (correct evidence).

### Stage 2 — Change One Variable
- Baseline profile (8h sleep, bus commute, seated classes, no workout) + one day-change card revealed
  at a time (60-min basketball / walked 5 km / strength session / seated study day / rest & recovery /
  active commute). Each card has a correct direction (increase/similar/decrease).
- Action: pick Decrease / Similar / Increase **and** a reason → lock. Card animates into the meter only
  after lock; meter moves accordingly.
- Correct/incorrect feedback per spec. One retry. Advancing offers the next card; a small set is enough
  to demonstrate cause-and-effect (default: show 2–3 cards, then continue).
- Scores **Explain**.

### Stage 3 — Sleep Trap
- Same profile, Day A (8h) vs Day B (5h), same classes/planned activity.
- Q1: "Does sleeping less automatically mean +500 kcal fixed?" → correct **No**.
- Q2 (multi-select): what poor sleep can influence → correct set = Hunger/cravings, Food choices,
  Recovery, Motivation to move. Distractors: Height overnight, Guaranteed fixed calorie increase.
- Reveal drives four **signal indicators** — hunger↑, craving activates, recovery battery drops,
  planned activity harder. **The calorie meter is never touched.** Learning message per spec.
- Scores **Explain**.

### Stage 4 — Same Meal, Different Impact
- Meal kcal from `currentMealKcal()` (real plate else ~670). Three profiles A/B/C with fixed needs
  1900 / 2200 / 2600 kcal (sedentary / moderate / highly active).
- Action: drag the meal chip onto the profile for whom it is the **largest share** (correct = Profile A).
  Reveal % rings: A 35% · B 30% · C 26% (rings computed from meal/need, displayed to match spec).
- Key message: "The meal stayed the same. The person's estimated daily energy need changed."
- Uses existing `wireDropZone` drag helper. Scores **Apply**.

### Stage 5 — Final: Build the Evidence Board (Meera)
- Meera: 16y, 158cm, 52kg, 5h sleep, walked to college, 6h seated class, 75-min dance practice.
- Task 1 — sort evidence cards into 3 zones:
  - A. Used directly in estimating needs: Age, Body size, Biological sex/body composition, Physical activity
  - B. Influences energy balance & behaviour: Sleep, Hunger, Food choices, Recovery, Lifestyle routine
  - C. Not enough information (irrelevant/unclear cards)
- Task 2 — predict lower / medium / higher.
- Task 3 — select the two strongest pieces of evidence.
- Completion feedback per spec. Scores **Apply** (sort correctness) + **Explain** (evidence choice).

### Stage 6 — Energy IQ Result
- Energy IQ = normalized `score` → /100 (Compare + Explain + Apply buckets, first-try weighted higher).
- Tailored message referencing what they got right and what to revisit (e.g. sleep's indirect role).
- Final takeaway card (energy needs are personal and dynamic; same meal affects people differently).
- Advances to Screen 19 (reflection) via existing nav.

---

## 5. Feedback System (shared helper)

- **Correct:** positive pulse, meter/ring responds, chip/card locks, short explanation.
- **Incorrect:** targeted nudge (never a bare red X); increment `tries`.
- **Partial:** "Activity is relevant. There is one more factor affecting the estimate."
- **Retry:** one retry allowed, then reveal the answer.

Implemented as `energyFeedback(kind, msg)` returning consistent markup + CSS classes reused across stages.

---

## 6. File Layout

- **`data.js`** — new content constants (replacing the old `ENERGY_*` calculator config):
  compare profiles, day-change cards (+ correct direction & reasons), sleep signals & option sets,
  meal profiles (fixed needs + target %s), board cards (+ correct zone), evidence options, scoring weights.
- **`app.js`** — `screen16()` dispatch + six sub-renderers, `wireScreen16` (registered in `SCREEN_WIRERS`),
  stage-transition/answer/lock/score handlers, `energyFeedback` helper, Energy IQ computation.
  Remove old `renderEnergyExplore`, `renderEnergyBuild`, `estimateDailyEnergy`, `isValidProfile`,
  `toggleEnergyFactor`, `answerEnergyPart1`, `energyToBuild`, `energyToExplore`, `checkEnergyComparison`,
  `adjustEnergyMetric`, `setEnergyActivity`.
- **`styles.css`** — appended stage styles: profile cards, zone/energy meter, signal indicators,
  % rings, drag zones, evidence board, result card, pulse/lock/entry animations. Reuse existing
  card/lab tokens and dark-green palette.

---

## 7. Visual Direction

Dark-green nutrition-lab language; large white cards; question visually dominant; monochrome CSS/SVG
icons (extend `ICONS`); smooth meter/card/pulse/lock animations; one challenge state at a time; existing
background/character assets; no unnecessary scrolling.

---

## 8. Out of Scope

- No changes to other screens' numbering, `BG_MAP`, or the topbar progress model.
- No persistence beyond the session `state` object.
- No real BMR/calorie computation surfaced to the student (qualitative model only).
