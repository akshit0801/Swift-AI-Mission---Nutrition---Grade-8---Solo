# The Parent Health Challenge — Screen-by-Screen Build Doc

**A 3-player interactive HTML game · Grade 8 · \~30 minutes · Nutrition & lifestyle**

This document is written to be handed to **Claude Code in VS Code**. It specifies every screen, the interactions, the data, and the calculation logic needed to build a single-page browser game. Assume the three students already understand macros, micros, and nutritional value.

No mascots, no story-world theme — just a clean, modern app using a **sea-green colour scheme**.

---

## Quick facts

- **Players:** 3 students, sharing one screen, each taking one role.  
- **Length:** \~30 minutes.  
- **Tech:** vanilla HTML \+ CSS \+ JavaScript, single-page, runs by double-clicking `index.html`. No frameworks, no build step, no browser storage (`localStorage`/`sessionStorage` forbidden — keep all state in one in-memory `state` object).  
- **Charts (Screen 9):** allowed to load **Chart.js** from a CDN; everything else is self-contained.  
- **Core deliverable:** a screen state machine of 12 screens (0–11).

---

## Colour scheme (sea green — the only theme)

```css
:root{
  --bg:        #F2FAF7;   /* app background */
  --surface:   #FFFFFF;   /* cards */
  --surface-2: #E4F4EF;   /* panels, inputs */
  --sea-900:   #0B3D3A;   /* darkest text / headers */
  --sea-700:   #1F7A6D;   /* primary buttons */
  --sea-600:   #268F7F;
  --sea-500:   #2E8B7F;   /* brand */
  --sea-400:   #3CB4A0;   /* accents, active */
  --sea-300:   #7FD8C4;   /* highlights */
  --ink:       #10322F;   /* body text */
  --muted:     #5C7C77;   /* secondary text */
  --good:      #2E8B7F;   /* healthy / green status */
  --warn:      #E0A93B;   /* caution / amber status */
  --bad:       #D9694E;   /* deficiency / red status (warm, still fits) */
  --shadow:    0 6px 20px rgba(11,61,58,.10);
  --radius:    18px;
}
```

Typography: a clean rounded sans (e.g. **Inter** or **Poppins** headings \+ **Nunito**/**Inter** body). Base font 18px (shared screen). Big buttons, rounded corners, soft shadows, generous spacing. Subtle 200–250ms fade/slide between screens.

---

## The three roles (assigned on Screen 3\)

Roles map 1:1 to the three health categories the whole game revolves around, so every later screen naturally has an "owner":

| Role | Owns | Focus areas across the game |
| :---- | :---- | :---- |
| **Muscle Lead** | Muscle system | protein needs, strength issues, muscle-building foods & workouts |
| **Bone Lead** | Skeletal system | calcium/Vitamin D, bone density, weight-bearing activity |
| **Heart Lead** | Cardiovascular system | BP, cholesterol, blood sugar, cardio & heart-healthy foods |

All three collaborate on every screen, but the "Lead" reads out and drives decisions for their category. This gives structure to the group work and to the final conversation (Screen 10).

---

## Screen map & timing (30-min budget)

| \# | Screen | \~Time | Maps to your step |
| :---- | :---- | :---- | :---- |
| 0 | Title / Start | 0:30 | — |
| 1 | Introduction & invitation | 1:30 | 1 |
| 2 | Calorie Guess Challenge | 4:30 | 2 |
| 3 | Mission intro \+ role assignment | 2:30 | 3 |
| 4 | The Report — 3 categories \+ body diagrams | 4:00 | 4 |
| 5 | Study the issues \+ long-term effects | 3:30 | 5 |
| 6 | Lifestyle intake (metrics, activity, 30-food drag-drop) | 4:30 | 6 |
| 7 | Set goal → calorie needs → healthy sources (gamified) | 4:00 | 7 |
| 8 | Build the activity plan | 3:00 | 8 |
| 9 | Choose metrics to track \+ visualisations | 2:30 | 9 |
| 10 | The conversation (convince the parent) | 3:30 | 10 |
| 11 | Wrap-up & score | 1:00 | — |

Persistent UI: a slim top bar showing the 3 role names once assigned, a step progress indicator (1–10), and a soft count-up timer.

---

# Screen-by-screen

Each screen lists: **Purpose · Layout · Interactions · Data / logic · Who leads · Transition out.** All numbers referenced (foods, report, formulas) are in the **Appendix**.

═══════════════ SCREEN 0 · TITLE / START ═══════════════

**Purpose:** Set tone in a few seconds. **Layout:** Full sea-green gradient background (`--sea-900` → `--sea-700`). Centered app title **"The Parent Health Challenge"**, one-line subtitle "A 3-player mission to help someone you love live longer & stronger." One large button **▶ Start**. **Interactions:** Any player clicks Start. **Transition out:** Fade → Screen 1\.

═══════════════ SCREEN 1 · INTRODUCTION & INVITATION ═══════════════

**Purpose:** Bring the three players in as "health-conscious teammates" and capture names. **Layout:** Card with a short welcome: *"You three care about health. Today you'll use what you know about food and the body to change one real life — a parent's. Ready?"* Below: three name inputs (Player 1 / 2 / 3), each showing a small check when filled. **Interactions:** Type up to 3 names (or "Skip"). Button **Let's begin →** enables once at least one name is entered. **Data / logic:** store `state.players = [{name}, {name}, {name}]`. **Transition out:** Slide → Screen 2\.

═══════════════ SCREEN 2 · CALORIE GUESS CHALLENGE ═══════════════

**Purpose:** Fun warm-up \+ a lesson in how unreliable calorie intuition is. (Your step 2.) **Layout:** Progress dots 1–10 at top. Center: a large food card \= food image/emoji \+ name \+ portion label (e.g. "1 plate · Masala Dosa"). Below the card: a **guess slider (0–900 kcal)** with the live number shown big, and a **Lock guess** button. A "whose turn" chip rotates Player 1 → 2 → 3 → 1… so all three participate. **Interactions:** For each of the 10 foods (Appendix A1), the active player discusses with the team, sets a guess, and locks it. On lock, the true value flips up with the per-item error and a running total. Small feedback line ("Sharp\!" if within 10%, "Way off — now you know" if off by \>40%). **Data / logic:** for each food `error_i = |guess_i − actual_i|`. **`EyeScore = Σ error_i` (lower is better).** Convert to points via Appendix A1 bands. Store `state.eyeScore` and `state.eyePoints`. **Transition out:** Score tally animates → Screen 3\.

═══════════════ SCREEN 3 · MISSION INTRO \+ ROLE ASSIGNMENT ═══════════════

**Purpose:** Reveal the real mission and give each player a job. (Your step 3.) **Layout:** Short mission brief card: *"One of your parents — age 44 — just got a full-body checkup back. The results aren't good, but almost everything is reversible. Your team is going to build the plan."* Then three role cards: **Muscle Lead**, **Bone Lead**, **Heart Lead** (see roles table above), each with a one-line responsibility and a **"\[Player\] takes this role"** picker. **Interactions:** Assign each of the 3 players to one role (tap-to-claim; each role taken once). **Begin mission →** enables when all three are claimed. Assigned names dock into the persistent top bar. **Data / logic:** store `state.roles = {muscle:playerName, bone:playerName, heart:playerName}`. **Transition out:** → Screen 4\.

═══════════════ SCREEN 4 · THE REPORT — 3 CATEGORIES \+ BODY DIAGRAMS ═══════════════

**Purpose:** Present the checkup grouped into three systems, with an interactive body view per system. (Your step 4.) **Layout:** A "Checkup Report — Parent, 44" header. Three large clickable category tiles in a row:

- 🫀 **Cardiovascular issues** (Heart Lead)  
- 🦴 **Bone issues** (Bone Lead)  
- 💪 **Muscle issues** (Muscle Lead)

Each tile shows a status pill (all "Needs attention"). **Clicking a tile opens a detail view** where a **full-body human diagram for that system loads** on one side (muscular figure / skeleton / cardiovascular figure) and the flagged findings for that system list on the other. Affected regions on the diagram are **highlighted** (e.g. thighs & core glow on the muscular view, spine & hips on the skeleton, heart & major vessels on the cardio view). Tapping a highlighted region shows the specific finding. **Interactions:** Players must open all three categories (a check appears on each once viewed). A back button returns to the three tiles. **Continue →** enables after all three viewed. **Data / logic:** report findings grouped by system in Appendix A2. Diagram approach: each system is an SVG body outline with named `<g>` regions that get a `.flagged` class (see Appendix A6 for the interactive-SVG pattern; Claude Code should build three simple labelled body SVGs — outline-level detail is enough, not medical illustration). **Who leads:** each category's Lead reads its findings aloud. **Transition out:** → Screen 5\.

═══════════════ SCREEN 5 · STUDY THE ISSUES \+ LONG-TERM EFFECTS ═══════════════

**Purpose:** Turn findings into understanding — what each issue means for the parent and where it leads if ignored. (Your step 5.) **Layout:** Three stacked accordions (Muscle / Bone / Heart). Each expands to show, per finding: **"What it means"** (plain language) and **"If nothing changes… (10–20 yrs)"** (the long-term effect). Example for muscle: *low muscle mass → weaker, slower metabolism, higher fall/injury risk and frailty by their 60s.* Content in Appendix A2. **Interactions:** Each Lead opens their accordion and reads the long-term effect aloud. A short 1-question check per category ("Which of these is the biggest long-term risk?") reinforces learning and nudges attention (optional, low-stakes, no failing). **Data / logic:** mark `state.studied = true` when all three opened. **Transition out:** → Screen 6\.

═══════════════ SCREEN 6 · LIFESTYLE INTAKE ═══════════════

**Purpose:** Capture the parent's real life so the plan is personalised. (Your step 6.) **Layout — three sub-steps with a progress checklist:**

**6A · Body metrics** — steppers/dials for weight (default 82 kg), height (168 cm), age (44), sex toggle (affects BMR), waist (optional). Some pre-filled from the report, all editable.

**6B · Activity level** — a 4-stop slider: *Sedentary · Light · Moderate · Active* (used as the TDEE multiplier), plus "current strength training: none / 1× / 2×+ per week."

**6C · A day on the plate** — a **drag-and-drop tray of 30 food items** (Appendix A3). Players drag a typical day's foods (breakfast/lunch/snacks/dinner) onto a "Daily Plate" drop zone. A live readout tallies estimated **kcal and protein** as items are added, so students *see* the gaps (usually high refined carbs, low protein, low veg). Each food chip carries hidden tags: `kcal, protein, calcium, ironVitD, sodium, addedSugar, fibre` used later. **Interactions:** complete all three sub-steps; **Analyse →** enables when the plate has ≥5 items and metrics \+ activity are set. **Data / logic:** store `state.parent = {weightKg, heightCm, age, sex, activity, strengthFreq, plate:[foodIds]}`. Sum plate tags into `state.currentIntake`. **Transition out:** plate "scans" → Screen 7\.

═══════════════ SCREEN 7 · SET GOAL → CALORIE NEEDS → HEALTHY SOURCES (GAMIFIED) ═══════════════

**Purpose:** Pick a goal, compute the calorie target, then earn those calories from *healthy* sources split across the three systems. (Your step 7.) **Layout — two beats:**

**7A · Choose a goal** (three cards): **Build Strength & Energy** / **Lose Fat Safely** / **Fix the Deficiencies First**. Selecting one sets the calorie strategy (Appendix A4). PEARL-free explainer line shows the trade-off.

**7B · The Sourcing Game.** The engine computes the **daily calorie target** (BMR → TDEE → goal adjustment, Appendix A4) and shows it as a "budget" plus three **category targets**:

- 💪 **Muscle:** hit a **protein** target (grams) from muscle-friendly foods.  
- 🦴 **Bone:** hit **calcium \+ Vitamin D** targets from bone-friendly foods.  
- 🫀 **Heart:** hit a **fibre / healthy-fat** target while staying under sodium & added-sugar caps.

Players **drag healthy foods (from the same 30-item set, Appendix A3, tagged) into three category baskets.** Progress bars fill toward each category target; the overall calorie meter must land within ±10% of the budget. Over-shooting sodium/sugar turns the heart bar amber. This is the core "gamified" screen — it's a resource-allocation puzzle: fill all three nutrient goals *and* respect the calorie budget. **Interactions:** drag foods into baskets; bars update live; **Lock the diet →** enables when all three category bars ≥ target and total kcal within ±10%. A **hint** button suggests a food if stuck. **Data / logic:** targets from Appendix A4; each basket sums the relevant tag. **Nutrition Score** \= how close to targets without breaking caps (Appendix A5). **Who leads:** each Lead fills their own basket. **Transition out:** → Screen 8\.

═══════════════ SCREEN 8 · BUILD THE ACTIVITY PLAN ═══════════════

**Purpose:** Design a weekly activity plan that strengthens all three systems while keeping a mild calorie deficit. (Your step 8.) **Layout:** A weekly grid (Mon–Sun) and a palette of **activity blocks** tagged by which system they help and their calorie burn:

- Muscle: strength session, resistance band, bodyweight circuit  
- Bone: weight-bearing walk, stair climbing, light jump/step  
- Heart: brisk walk, cycling, swimming  
- Recovery: mobility/stretch, rest Each block shows: systems helped (💪/🦴/🫀 icons), minutes, and est. kcal burned. **Interactions:** drag blocks onto weekdays. Live indicators: **coverage** (each of the 3 systems hit at least 2×/week?), **weekly burn**, and a **net calorie line** (intake − burn) that should sit in a mild deficit for the fat-loss goal (or maintenance for others). A "long-term benefit" tag pops for balanced plans (e.g. "3× strength → muscle & bone density rebuild over months"). **Data / logic:** validate coverage \+ deficit; store `state.activityPlan`. **Activity Score** \= coverage \+ deficit correctness (Appendix A5). **Transition out:** → Screen 9\.

═══════════════ SCREEN 9 · CHOOSE METRICS TO TRACK \+ VISUALISATIONS ═══════════════

**Purpose:** As a caring kid, decide what to monitor and how to show it. (Your step 9.) **Layout:** A menu of trackable metrics, each with a checkbox and a **chart-type picker** (line / bar): sleep score, resting heart rate, intensity minutes, blood pressure, blood sugar, weight, daily steps, muscle mass. For each metric selected, the player picks the visualisation they think fits best (e.g. BP → line over time; intensity minutes → weekly bar). A small **preview chart renders with sample/projected data (Chart.js)** so they see their choice. **Interactions:** select ≥4 metrics, pick a chart type for each; previews render into a mini "Parent Dashboard." Optional light feedback if a chart type is a poor fit (e.g. a single BP snapshot as a pie), phrased as a nudge, not a fail. **Data / logic:** store `state.dashboard = [{metric, chartType}]`; render with Chart.js using plausible sample series (Appendix A on suggested defaults). **Insight Score** \= number of sensible metric+chart pairings (Appendix A5). **Transition out:** → Screen 10\.

═══════════════ SCREEN 10 · THE CONVERSATION (CONVINCE THE PARENT) ═══════════════

**Purpose:** The emotional core — the kid explains why this matters and convinces a busy, set-in-their-ways 44-year-old to change. (Your step 10.) **Layout:** A simple conversation view: the **parent's line** appears in a card, and the player gets **3 response choices** per beat. A **"Parent's openness" meter** starts low (\~40/100) and moves with each choice. 4 short beats of resistance; each has one nagging option, one fear-based option, and one that blends respect \+ a concrete small step \+ genuine care (the winning tone). The three Leads can each add one supportive "assist" line tied to their system ("Strong muscles now mean you can still play with grandkids at 70"). **Beats (parent lines):**

1. *"I feel fine, I don't need a diet."*  
2. *"I don't have time for gym and fancy food."*  
3. *"I've eaten this way my whole life."*  
4. *Turn:* if openness ≥ 65 → *"Okay… I'll try. For you."* else one heartfelt-retry line, then resolve. **Interactions:** read the parent line aloud, discuss, pick a response; the meter animates. Full choice/mood table in Appendix A5. **Data / logic:** **Persuasion Score** from the openness path (Appendix A5). **Transition out:** warm confirmation → Screen 11\.

═══════════════ SCREEN 11 · WRAP-UP & SCORE ═══════════════

**Purpose:** Reward, summarise, reflect. **Layout:** A results card: the three player names \+ roles, and the **Total Score** \= Eye \+ Nutrition \+ Activity \+ Insight \+ Persuasion (Appendix A5), with a band label (Gold / Silver / Rising). A one-line recap of the plan the team built, and two reflection prompts read aloud: *"What surprised you most about the report?"* and *"What's one thing you'll do for your own health this week?"* Buttons: **Play again** (reset `state` → Screen 0\) and **Print** (`window.print`). **Transition out:** end / replay.

---

# Appendix — data & logic

### A1 · Calorie Guess Challenge foods (Screen 2\)

Portion → typical kcal (rounded; fine for the lesson). Mix "looks light but isn't" with "looks heavy but isn't."

| \# | Food (portion) | True kcal |
| :---- | :---- | :---- |
| 1 | Masala Dosa (1 plate) | 390 |
| 2 | Banana (1 medium) | 105 |
| 3 | Samosa (1 piece) | 260 |
| 4 | Boiled egg (1) | 78 |
| 5 | Plain roti/chapati (1) | 120 |
| 6 | Tea with sugar & milk (1 cup) | 90 |
| 7 | Paneer butter masala (1 bowl) | 350 |
| 8 | Apple (1 medium) | 95 |
| 9 | Cheese pizza (1 slice) | 285 |
| 10 | Dal (1 katori) | 150 |

**Eye Score → points:** ≤400 err \= 20 pts · 401–800 \= 15 · 801–1300 \= 10 · \>1300 \= 6\. Show raw error too, with the line "most people are off by \~1000 total — which is exactly why we measure."

### A2 · The report, grouped by system (Screens 4 & 5\)

Each finding: status \+ plain meaning \+ long-term effect if ignored.

**💪 Muscle issues** (muscular diagram — highlight thighs, core, arms)

- **Low muscle mass (red):** less strength & a slower metabolism → *frailty, easy weight gain, higher fall/injury risk by 60s.*  
- **Poor grip strength (red):** a whole-body strength marker → *linked to lower independence and higher health risk later.*  
- **Low protein intake (amber):** not enough raw material to keep muscle → *accelerates age-related muscle loss (sarcopenia).*

**🦴 Bone issues** (skeleton diagram — highlight spine, hips, wrists)

- **Vitamin D deficient — 14 ng/ml (red):** poor calcium absorption → *weak bones, osteoporosis and fracture risk after 50\.*  
- **Low calcium intake (amber):** bones lose density → *height loss, stooped posture, easy fractures later.*  
- **Sedentary / no weight-bearing activity (amber):** bones aren't stimulated → *faster bone-density loss with age.*

**🫀 Cardiovascular issues** (cardio diagram — highlight heart, aorta, major vessels)

- **High visceral fat / BMI 29 (red):** fat around organs → *strains the heart, raises heart-disease & diabetes risk.*  
- **Borderline blood sugar — 108 mg/dl fasting (amber):** early warning → *can progress to type-2 diabetes.*  
- **Resting HR 82 & low fitness (amber):** heart works harder at rest → *lower cardio fitness, higher long-term heart risk.*

### A3 · The 30 drag-and-drop foods (Screens 6 & 7\)

Each carries tags used by the plate tally and the sourcing game. Tags: `kcal, protein(g), calcium(mg), vitD(IU), fibre(g), sodium(mg), addedSugar(g)`. (Values approximate per typical serving — Claude Code can store as a `FOODS` array; adjust freely.)

**Muscle-friendly (protein):** eggs, grilled chicken, paneer, tofu, Greek yogurt, dal/lentils, chickpeas, fish, milk, peanuts. **Bone-friendly (calcium / Vit D):** milk, cheese, yogurt, ragi, fortified cereal, almonds, sesame (til), spinach, tofu, egg yolk. **Heart-friendly (fibre / good fats):** oats, apple, banana, spinach, brown rice, walnuts, olive-oil salad, whole-grain roti, berries, beans. **"Watch these" (high refined carb / sugar / sodium):** samosa, jalebi, chips, white bread, sugary tea, soft drink, instant noodles, biscuits, fried snacks, pizza.

*(Foods repeat across groups where realistic — e.g. milk, tofu, spinach count for more than one system. Give each a small icon/emoji and the 7 numeric tags.)*

### A4 · Calorie & nutrient logic (Screen 7\)

**BMR (Mifflin-St Jeor):**

- Male: `10·kg + 6.25·cm − 5·age + 5`  
- Female: `10·kg + 6.25·cm − 5·age − 161`

**TDEE \= BMR × activity factor:** Sedentary 1.2 · Light 1.375 · Moderate 1.55 · Active 1.725.

**Calorie target by goal:**

- Build Strength & Energy → `TDEE × 1.05`  
- Lose Fat Safely → `TDEE × 0.80`  
- Fix Deficiencies First → `TDEE × 1.0` Round to nearest 10\.

**Category nutrient targets for the sourcing game:**

- **Muscle — protein:** `1.6 g/kg` bodyweight (strength/fat-loss) or `1.4 g/kg` (fix-deficiencies).  
- **Bone — calcium/Vit D:** \~`1000 mg` calcium \+ `800 IU` Vitamin D per day.  
- **Heart — fibre \+ caps:** ≥`30 g` fibre; keep sodium \< `2000 mg` and added sugar \< `25 g`.

Default patient (82 kg, 168 cm, 44, male, moderate) → BMR ≈ 1655, TDEE ≈ 2565; fat-loss target ≈ 2050 kcal, protein ≈ 131 g. (Have Claude Code log these to console as a sanity check.)

### A5 · Scoring (all screens) → final score /100

| Component | Screen | Points | How |
| :---- | :---- | :---- | :---- |
| Eye Score | 2 | 20 | calorie-guess accuracy band (A1) |
| Nutrition Score | 7 | 25 | all 3 category bars meet target \+ total kcal within ±10% \+ caps respected |
| Activity Score | 8 | 20 | each system hit ≥2×/week \+ correct calorie deficit/maintenance |
| Insight Score | 9 | 15 | number of sensible metric \+ chart-type pairings (≥4) |
| Persuasion | 10 | 20 | parent-openness path |
| **Total** |  | **100** | Gold ≥80 · Silver 60–79 · Rising \<60 |

**Persuasion detail (Screen 10):** openness starts 40 (0–100). Each **connect** choice \+15, **fear/scare** −5, **nag/blame** −12. Each Lead's supportive assist \+8 (max 3). Final: ≥80 → 20 pts, 65–79 → 15, 50–64 → 10, else 6 (after one heartfelt retry). Provide 3 choices per beat wired to these deltas.

### A6 · Interactive body-diagram pattern (Screen 4\)

Build three simple SVG body figures (muscular, skeleton, cardiovascular) — outline level, not medical art. Wrap each flag-able region in a `<g class="region" data-finding="...">`. On load, add `.flagged` to affected regions; on click, show that region's finding.

```html
<svg viewBox="0 0 200 400" class="bodyDiagram" data-system="muscle">
  <g class="region flagged" data-finding="low-muscle-thighs"><!-- thigh paths --></g>
  <g class="region flagged" data-finding="low-core"><!-- core paths --></g>
  <!-- ...more regions... -->
</svg>
```

```css
.region { fill: var(--surface-2); stroke: var(--sea-500); transition: .2s; cursor: pointer; }
.region.flagged { fill: var(--bad); opacity:.85; animation: pulse 1.6s infinite; }
@keyframes pulse { 50% { opacity:.55 } }
```

Swap the three SVGs when a category tile is opened. Keep them lightweight; Claude Code can draw basic front-view outlines with a few labelled regions each.

---

