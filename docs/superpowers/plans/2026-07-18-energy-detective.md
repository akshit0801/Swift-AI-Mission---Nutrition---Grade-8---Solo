# Energy Detective Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace Screen 16's profile calculator with "Energy Detective: Same Person, Different Day" — a six-stage predict → compare → test → explain investigation game.

**Architecture:** Screen 16 stays a single registered screen. `state.energy.stage` drives a six-state machine (`compare → variable → sleep → meal → board → result`); `screen16()` dispatches to six sub-renderers, and a single `wireScreen16()` (registered in `SCREEN_WIRERS`) attaches post-lock reveal animations. Content lives in `data.js` constants; render/logic in `app.js`; styles appended to `styles.css`. Full re-render on each action (existing app pattern).

**Tech Stack:** Vanilla JS (no framework, no build), template-string rendering, CSS transitions + `requestAnimationFrame` for animation, existing `wireDropZone` drag helper. No test runner — verification is browser-driven.

## Global Constraints

- **No exact energy number is shown to the student before a prediction** anywhere in the game. Qualitative model only (lower/similar/higher, zone meters).
- **Sleep never adds or subtracts a fixed calorie value.** Stage 3 drives signal indicators only; the calorie meter is never touched on the sleep stage.
- **Comparison rounds change exactly one variable.**
- **All kcal values labelled** "approximate · educational estimate". Nothing framed as medical/dietary advice.
- **Biological sex/body composition** may affect estimates but is never presented as the sole deciding factor.
- Keep the existing dark-green nutrition-lab visual language; large white cards; the question visually dominant; monochrome CSS/SVG icons; one stage visible at a time; no unnecessary scrolling.
- Do not change other screens' numbering, `BG_MAP`, or the topbar progress model.
- Incorrect answers show a targeted nudge, never a bare red X. One retry allowed before the answer is revealed.
- Commit after every task. End commit messages with the Co-Authored-By trailer.

## Verification Setup (used by every task)

Serve the folder and open the in-app browser once, at the start:

```
# from the project root
python -m http.server 8000
# open http://localhost:8000/ in the in-app browser (mcp__Claude_Browser)
```

To reach Screen 16 quickly during development, run this in the browser console after load:

```js
state.screen = 16; state.energy.stage = 'compare'; render();
```

(Adjust `state.energy.stage` to jump to the stage under test.)

## File Structure

- **`data.js`** — replace the old `ENERGY_*` calculator constants with new content constants (Task 1). One responsibility: all Energy Detective content/config data.
- **`app.js`** — replace the old Screen 16 block (`screen16` + `renderEnergyExplore`/`renderEnergyBuild` + handlers) with the stage machine, six sub-renderers, `wireScreen16`, handlers, `energyFeedback` helper, and Energy IQ scoring. Register `wireScreen16` in `SCREEN_WIRERS`.
- **`styles.css`** — append an `/* Energy Detective */` section with stage styles.

---

### Task 1: Data constants, state shape, and stage scaffold

Replace all old Screen 16 data + logic with new content constants, the new `state.energy` shape, the `screen16()` stage dispatcher (placeholder stage bodies), the shared `energyFeedback` helper, and stage-navigation/scoring plumbing. After this task the old BMR UI is gone and Screen 16 shows a working stage shell you can page through.

**Files:**
- Modify: `data.js` (replace `ENERGY_ACTIVITY`, `ENERGY_FACTOR_CHIPS`, `ENERGY_PROFILES`, `ENERGY_DEFAULT_PROFILE`, `ENERGY_BOUNDS`, `ENERGY_EXAMPLE_MEAL` — lines ~519-536)
- Modify: `app.js` (replace the Screen 16 block ~2098-2259; add `wireScreen16` to `SCREEN_WIRERS`; update `freshState()` `energy` init ~62-63)

**Interfaces:**
- Produces:
  - `ED` data namespace in `data.js`: `ED.compareProfiles`, `ED.evidenceChips`, `ED.variableBaseline`, `ED.variableCards`, `ED.sleepDays`, `ED.sleepQ2Options`, `ED.sleepSignals`, `ED.mealProfiles`, `ED.exampleMealKcal`, `ED.boardProfile`, `ED.boardCards`, `ED.boardEvidenceOptions`, `ED.scoreWeights`, `ED.stageOrder`.
  - `freshEnergyState()` → the `state.energy` object (shape in design §3).
  - `energyGoStage(stage)` — sets `state.energy.stage` and re-renders.
  - `energyAddScore(bucket, pts)` — adds to `state.energy.score[bucket]`.
  - `energyFeedback(kind, msg)` → HTML string. `kind ∈ 'good'|'warn'|'partial'`.
  - `screen16()` dispatches on `state.energy.stage`.
  - `wireScreen16()` — dispatches to per-stage wire helpers (no-op placeholders for now).

- [ ] **Step 1: Replace the ENERGY_* constants in `data.js`**

Delete the six old `ENERGY_*` consts (lines ~519-536) and replace with:

```js
/* ---------- Screen 16 : Energy Detective — Same Person, Different Day ---------- */
/* Educational approximations only. No exact estimate is shown before a prediction.
   Sleep NEVER adds/removes a fixed calorie value. */
const ED = {
  // Stage 1 — Compare. Identical bodies; only the day differs.
  compareProfiles: [
    { id:'aarav', name:'Aarav', age:14, heightCm:160, weightKg:50, day:'No sports today', activity:'moderate' },
    { id:'kabir', name:'Kabir', age:14, heightCm:160, weightKg:50, day:'90-minute football practice', activity:'high' },
  ],
  compareAnswer: { profile:'kabir', evidence:'activity' },
  evidenceChips: [
    { key:'age',      label:'Age' },
    { key:'body',     label:'Body size' },
    { key:'activity', label:'Activity' },
    { key:'sleep',    label:'Sleep' },
    { key:'sex',      label:'Biological sex/body composition' },
  ],

  // Stage 2 — Change one variable.
  variableBaseline: { sleep:'8 hours of sleep', commute:'Bus commute', classes:'Mostly seated classes', workout:'No workout' },
  // dir: 'increase' | 'similar' | 'decrease' ; reasons include exactly one correct.
  variableCards: [
    { id:'basketball', label:'60-minute basketball practice', dir:'increase',
      reasons:[ {id:'move', text:'The person moves a lot more than the baseline day', ok:true},
                {id:'sit',  text:'The person sits more than usual', ok:false},
                {id:'same', text:'Nothing about movement changed', ok:false} ] },
    { id:'walk5k', label:'Walked 5 km', dir:'increase',
      reasons:[ {id:'move', text:'Extra walking adds physical activity', ok:true},
                {id:'sit',  text:'Walking replaces movement with rest', ok:false},
                {id:'same', text:'Walking uses no extra energy', ok:false} ] },
    { id:'seated', label:'Mostly seated study day', dir:'decrease',
      reasons:[ {id:'less', text:'Less movement than the baseline day', ok:true},
                {id:'more', text:'Studying burns more than sport', ok:false},
                {id:'same', text:'Sitting and sport use the same energy', ok:false} ] },
    { id:'rest', label:'Rest and recovery day', dir:'decrease',
      reasons:[ {id:'less', text:'A rest day means less physical activity', ok:true},
                {id:'more', text:'Resting increases energy use', ok:false},
                {id:'same', text:'Rest and training are the same', ok:false} ] },
  ],
  variableRounds: 3, // show this many cards, then continue

  // Stage 3 — Sleep trap. Same planned day; only sleep differs.
  sleepDays: [
    { id:'A', label:'Day A', sleep:'8 hours of sleep', rest:'Normal classes', act:'Normal activity' },
    { id:'B', label:'Day B', sleep:'5 hours of sleep', rest:'Same classes', act:'Same planned activity' },
  ],
  sleepQ2Options: [
    { key:'hunger',   label:'Hunger and cravings',           ok:true },
    { key:'food',     label:'Food choices',                  ok:true },
    { key:'recovery', label:'Recovery',                      ok:true },
    { key:'motiv',    label:'Motivation to move',            ok:true },
    { key:'height',   label:'Height overnight',              ok:false },
    { key:'fixedcal', label:'A guaranteed fixed calorie increase', ok:false },
  ],
  // Reveal indicators — signals, NOT the calorie meter.
  sleepSignals: [
    { key:'hunger',   label:'Hunger signal',    dir:'up',   note:'increases' },
    { key:'craving',  label:'Craving signal',   dir:'on',   note:'activates' },
    { key:'recovery', label:'Recovery battery', dir:'down', note:'drops' },
    { key:'activity', label:'Planned activity', dir:'down', note:'becomes harder' },
  ],

  // Stage 4 — Same meal, different impact. Fixed needs so rings match the spec.
  exampleMealKcal: 670,
  mealProfiles: [
    { id:'A', label:'Profile A', day:'Mostly sedentary day',   needKcal:1900 },
    { id:'B', label:'Profile B', day:'Moderately active day',  needKcal:2200 },
    { id:'C', label:'Profile C', day:'Highly active day',      needKcal:2600 },
  ],
  mealAnswer: 'A', // largest share of the day

  // Stage 5 — Evidence board (Meera).
  boardProfile: { name:'Meera', age:16, heightCm:158, weightKg:52,
    facts:['Slept 5 hours','Walked to college','Sat in class for 6 hours','75 minutes of dance practice'] },
  // zone: 'A' factors used directly | 'B' influences balance/behaviour | 'C' not enough info
  boardCards: [
    { id:'age',       label:'Age',                            zone:'A' },
    { id:'body',      label:'Body size',                      zone:'A' },
    { id:'sex',       label:'Biological sex/body composition',zone:'A' },
    { id:'activity',  label:'Physical activity',              zone:'A' },
    { id:'sleep',     label:'Sleep',                          zone:'B' },
    { id:'hunger',    label:'Hunger',                         zone:'B' },
    { id:'food',      label:'Food choices',                   zone:'B' },
    { id:'recovery',  label:'Recovery',                       zone:'B' },
    { id:'routine',   label:'Lifestyle routine',              zone:'B' },
    { id:'favcolour', label:'Favourite colour',               zone:'C' },
    { id:'shoesize',  label:'Shoe size',                      zone:'C' },
  ],
  boardZones: [
    { key:'A', title:'Used directly in estimating energy needs' },
    { key:'B', title:'Influences energy balance and behaviour' },
    { key:'C', title:'Not enough information' },
  ],
  // Two strongest pieces of evidence for Meera's prediction.
  boardEvidenceOptions: [
    { key:'activity', label:'75 minutes of dance practice', ok:true },
    { key:'body',     label:'Her age and body size',        ok:true },
    { key:'colour',   label:'Her favourite colour',         ok:false },
    { key:'seated',   label:'She sat in class',             ok:false },
  ],
  boardPrediction: 'higher', // dance practice + growth → higher need

  stageOrder: ['compare','variable','sleep','meal','board','result'],
  // Max raw points per bucket (normalized to /100 at result).
  scoreWeights: { compare:20, explain:50, apply:30 },
};
```

- [ ] **Step 2: Verify old references are gone**

Run: `grep -n "estimateDailyEnergy\|renderEnergyBuild\|renderEnergyExplore\|ENERGY_ACTIVITY\|ENERGY_PROFILES\|ENERGY_BOUNDS\|isValidProfile\|adjustEnergyMetric\|setEnergyActivity\|toggleEnergyFactor\|answerEnergyPart1\|energyToBuild\|energyToExplore\|checkEnergyComparison" app.js data.js`

Expected: matches only inside the `app.js` Screen 16 block you are about to replace in Step 4 (none in `data.js`). Note the line range they occupy.

- [ ] **Step 3: Update `freshState()` energy init in `app.js`**

Find the `energy:` init in `freshState()` (~line 62) and replace with:

```js
    energy: freshEnergyState(),
```

Add `freshEnergyState()` near the top of the Screen 16 block:

```js
function freshEnergyState(){
  return {
    stage: 'compare',
    score: { compare:0, explain:0, apply:0 },
    compare:  { profile:null, evidence:null, locked:false, tries:0 },
    variable: { cardIdx:0, prediction:null, reason:null, locked:false, tries:0, done:0 },
    sleep:    { q1:null, q2:[], locked:false, tries:0 },
    meal:     { dropped:null, locked:false, tries:0 },
    board:    { zones:{}, prediction:null, evidence:[], locked:false, tries:0 },
  };
}
```

- [ ] **Step 4: Replace the Screen 16 block in `app.js`**

Delete everything from `function screen16(){` through `function setEnergyActivity(...){...}` (the whole old block ~2122-2259, plus the now-unused `estimateDailyEnergy`/`isValidProfile` at ~2103-2112; keep `currentMealKcal` — it is reused). Replace with the scaffold:

```js
/* ---- shared helpers ---- */
function energyGoStage(stage){ state.energy.stage = stage; render(); }
function energyAddScore(bucket, pts){ state.energy.score[bucket] = Math.min(state.energy.score[bucket] + pts, ED.scoreWeights[bucket]); }
function energyFeedback(kind, msg){
  return `<div class="ed-feedback ed-${kind}">${msg}</div>`;
}
function edNav(backStage, nextStage, nextEnabled, nextLabel){
  const back = backStage
    ? `<button class="btn btn-secondary" onclick="energyGoStage('${backStage}')">← Back</button>`
    : `<button class="btn btn-secondary" onclick="goTo(18)">← Back</button>`;
  return `<div class="btn-block-nav">${back}
    <button class="btn btn-lg" ${nextEnabled ? '' : 'disabled'} onclick="${nextStage.startsWith('goTo') ? nextStage : `energyGoStage('${nextStage}')`}">${nextLabel}</button></div>`;
}

function screen16(){
  const s = state.energy.stage;
  const body =
    s === 'compare'  ? edCompare()  :
    s === 'variable' ? edVariable() :
    s === 'sleep'    ? edSleep()    :
    s === 'meal'     ? edMeal()     :
    s === 'board'    ? edBoard()    :
    s === 'result'   ? edResult()   : edCompare();
  return `<div class="ed">${body}</div>`;
}

/* placeholder stage bodies — replaced in later tasks */
function edCompare(){  return `<div class="ed-stage"><h3>Stage 1 — Who Needs More?</h3>${edNav(null,'variable',true,'Next →')}</div>`; }
function edVariable(){ return `<div class="ed-stage"><h3>Stage 2 — Change One Variable</h3>${edNav('compare','sleep',true,'Next →')}</div>`; }
function edSleep(){    return `<div class="ed-stage"><h3>Stage 3 — Sleep Trap</h3>${edNav('variable','meal',true,'Next →')}</div>`; }
function edMeal(){     return `<div class="ed-stage"><h3>Stage 4 — Same Meal</h3>${edNav('sleep','board',true,'Next →')}</div>`; }
function edBoard(){    return `<div class="ed-stage"><h3>Final — Evidence Board</h3>${edNav('meal','result',true,'See Result →')}</div>`; }
function edResult(){   return `<div class="ed-stage"><h3>Energy IQ</h3>${edNav('board','goTo(19)',true,'Complete the Mission →')}</div>`; }

/* per-stage wire dispatch (fleshed out in later tasks) */
function wireScreen16(){
  const s = state.energy.stage;
  if(s === 'compare')  wireEdCompare && wireEdCompare();
  if(s === 'variable') wireEdVariable && wireEdVariable();
  if(s === 'sleep')    wireEdSleep && wireEdSleep();
  if(s === 'meal')     wireEdMeal && wireEdMeal();
  if(s === 'board')    wireEdBoard && wireEdBoard();
  if(s === 'result')   wireEdResult && wireEdResult();
}
```

Note: the `edNav` `nextStage.startsWith('goTo')` branch lets the result stage pass `'goTo(19)'`. For placeholder wire helpers not yet defined, guard with `typeof`:

```js
  if(s === 'compare' && typeof wireEdCompare === 'function')  wireEdCompare();
```

Apply the `typeof ... === 'function'` guard to all six wire dispatch lines.

- [ ] **Step 5: Register `wireScreen16` in `SCREEN_WIRERS`**

`SCREEN_WIRERS` (app.js:244) currently has **no** entry for 16 — add it:

```js
const SCREEN_WIRERS = { 1:wireScreen1, 2:wireScreen2, 4:wireScreen4, 6:wireScreen6, 7:wireScreen7, 8:wireScreen8, 9:wireScreen9, 12:wireScreen12, 14:wireScreen14, 16:wireScreen16, 17:wireLab, 18:wireDecision };
```

- [ ] **Step 6: Browser verification**

Load `http://localhost:8000/`, then in console: `state.screen = 16; render();`
Expected: Screen 16 shows "Stage 1 — Who Needs More?" with a Back and Next button. Clicking Next pages through all six placeholder stages to "Energy IQ", and "Complete the Mission →" calls `goTo(19)`. No console errors. No BMR stepper anywhere.

- [ ] **Step 7: Add base Energy Detective styles to `styles.css`**

Append:

```css
/* ===== Energy Detective (Screen 16) ===== */
.ed{ max-width:960px; margin:0 auto; }
.ed-stage{ display:flex; flex-direction:column; gap:18px; }
.ed-q{ font-size:1.25rem; font-weight:700; text-align:center; margin:4px 0 8px; }
.ed-feedback{ border-radius:12px; padding:12px 16px; font-weight:600; animation:edFade .25s ease; }
.ed-good{ background:rgba(46,160,90,.15); color:#1f7a44; }
.ed-warn{ background:rgba(214,158,46,.15); color:#9a6b00; }
.ed-partial{ background:rgba(66,120,200,.15); color:#2b5aa0; }
@keyframes edFade{ from{opacity:0; transform:translateY(4px);} to{opacity:1; transform:none;} }
.ed-card-enter{ animation:edFade .3s ease; }
@keyframes edPulse{ 0%{box-shadow:0 0 0 0 rgba(46,160,90,.5);} 100%{box-shadow:0 0 0 14px rgba(46,160,90,0);} }
.ed-pulse{ animation:edPulse .6s ease-out; }
```

- [ ] **Step 8: Commit**

```bash
git add data.js app.js styles.css
git commit -m "$(cat <<'EOF'
Scaffold Energy Detective: data, state, six-stage machine

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>
EOF
)"
```

---

### Task 2: Stage 1 — Who Needs More? (Compare)

**Files:**
- Modify: `app.js` (`edCompare`, add `wireEdCompare`, add `edSelectProfile`/`edSelectEvidence`/`edLockCompare`)
- Modify: `styles.css` (compare layout, energy zone meter, evidence chips)

**Interfaces:**
- Consumes: `ED.compareProfiles`, `ED.compareAnswer`, `ED.evidenceChips`, `energyFeedback`, `energyAddScore`, `edNav`.
- Produces: `edSelectProfile(id)`, `edSelectEvidence(key)`, `edLockCompare()`, `wireEdCompare()`.

- [ ] **Step 1: Define expected behavior (manual test)**

On Stage 1: two profile cards (Aarav/Kabir, identical body, different day), a central zone meter with **no number**, five evidence chips, and the question "Who is likely to need more energy today?". Selecting a profile + a chip enables Lock. Locking with Kabir+Activity → correct: Kabir's meter rises + pulse + `energyFeedback('good', ...)`, Compare bucket scores. Wrong first try → nudge "Both profiles are the same age and body size. What changed in their day?", one retry; second wrong → reveal correct answer (no score for compare on reveal). Next enabled only after lock.

- [ ] **Step 2: Confirm absent**

Browser: on Stage 1 there is currently only a heading (placeholder). Confirm no profile cards yet.

- [ ] **Step 3: Implement `edCompare()`**

Replace the placeholder `edCompare`:

```js
function edCompare(){
  const c = state.energy.compare;
  const ans = ED.compareAnswer;
  const correct = c.locked && c.profile === ans.profile && c.evidence === ans.evidence;
  const revealed = c.locked && !correct && c.tries >= 2;
  return `<div class="ed-stage ed-card-enter">
    <p class="ed-q">Who is likely to need more energy today?</p>
    <div class="ed-compare">
      ${ED.compareProfiles.map(p => `
        <button class="ed-profile ${c.profile===p.id?'sel':''} ${ (correct||revealed) && p.id===ans.profile ? 'win':''}"
          ${c.locked?'disabled':''} onclick="edSelectProfile('${p.id}')">
          <span class="ed-profile-name">${p.name}</span>
          <span class="ed-profile-meta">${p.age} yrs · ${p.heightCm} cm · ${p.weightKg} kg</span>
          <span class="ed-profile-day">${p.day}</span>
          <span class="ed-meter"><i class="ed-meter-fill" data-level="${p.id===ans.profile?'high':'base'}"></i></span>
        </button>`).join('')}
    </div>
    <div class="ed-meter-scale"><span>Lower need</span><span>Estimated zone</span><span>Higher need</span></div>
    <p class="ed-sub">Pick the strongest piece of evidence:</p>
    <div class="ed-chips">
      ${ED.evidenceChips.map(e => `<button class="ed-chip ${c.evidence===e.key?'sel':''} ${ (correct||revealed) && e.key===ans.evidence ? 'win':''}"
        ${c.locked?'disabled':''} onclick="edSelectEvidence('${e.key}')">${e.label}</button>`).join('')}
    </div>
    ${!c.locked ? `<div class="btn-block-nav"><button class="btn btn-secondary" onclick="goTo(18)">← Back</button>
      <button class="btn btn-lg" ${(c.profile&&c.evidence)?'':'disabled'} onclick="edLockCompare()">Lock it in</button></div>`
    : `${correct ? energyFeedback('good','Kabir is likely to need more energy today because his activity level is higher.')
        : revealed ? energyFeedback('warn','The answer: Kabir needs more today because his activity level is higher.')
        : energyFeedback('warn','Both profiles are the same age and body size. What changed in their day? Try once more.')}
      ${edNav(null,'variable', (correct||revealed), 'Next →')}` }
  </div>`;
}
```

- [ ] **Step 4: Implement handlers**

```js
function edSelectProfile(id){ if(state.energy.compare.locked) return; state.energy.compare.profile = id; render(); }
function edSelectEvidence(key){ if(state.energy.compare.locked) return; state.energy.compare.evidence = key; render(); }
function edLockCompare(){
  const c = state.energy.compare, ans = ED.compareAnswer;
  const correct = c.profile === ans.profile && c.evidence === ans.evidence;
  c.tries += 1;
  if(correct){
    c.locked = true;
    energyAddScore('compare', c.tries === 1 ? ED.scoreWeights.compare : Math.round(ED.scoreWeights.compare/2));
    energyAddScore('explain', c.tries === 1 ? 10 : 5); // evidence identified
  } else if(c.tries >= 2){
    c.locked = true; // reveal, no score
  } // else: stay unlocked for one retry
  render();
}
```

- [ ] **Step 5: Implement `wireEdCompare()` (post-lock meter animation)**

```js
function wireEdCompare(){
  const c = state.energy.compare;
  if(!c.locked) return;
  document.querySelectorAll('.ed-meter-fill').forEach(el => {
    const target = el.dataset.level === 'high' ? 92 : 55;
    requestAnimationFrame(() => { el.style.height = target + '%'; });
  });
  const win = document.querySelector('.ed-profile.win');
  if(win) win.classList.add('ed-pulse');
}
```

- [ ] **Step 6: Add styles**

```css
.ed-compare{ display:grid; grid-template-columns:1fr 1fr; gap:16px; }
.ed-profile{ background:#fff; border:2px solid #e3e8e3; border-radius:16px; padding:16px; display:flex; flex-direction:column; gap:6px; align-items:center; cursor:pointer; transition:border-color .2s, transform .2s; }
.ed-profile.sel{ border-color:#2ea05a; }
.ed-profile.win{ border-color:#2ea05a; }
.ed-profile:disabled{ cursor:default; }
.ed-profile-name{ font-weight:800; font-size:1.1rem; }
.ed-profile-meta{ color:#5f6b60; font-size:.85rem; }
.ed-profile-day{ font-weight:600; }
.ed-meter{ width:26px; height:120px; background:#eef2ee; border-radius:13px; display:flex; align-items:flex-end; overflow:hidden; margin-top:8px; }
.ed-meter-fill{ width:100%; height:0; background:linear-gradient(#7fd8a0,#2ea05a); transition:height .8s cubic-bezier(.2,.7,.2,1); }
.ed-meter-scale{ display:flex; justify-content:space-between; color:#5f6b60; font-size:.8rem; }
.ed-chips{ display:flex; flex-wrap:wrap; gap:10px; justify-content:center; }
.ed-chip{ background:#fff; border:2px solid #e3e8e3; border-radius:999px; padding:8px 16px; font-weight:600; cursor:pointer; transition:border-color .2s; }
.ed-chip.sel{ border-color:#2ea05a; background:rgba(46,160,90,.08); }
.ed-chip.win{ border-color:#2ea05a; }
```

- [ ] **Step 7: Browser verification**

On Stage 1: pick Kabir + Activity → Lock → Kabir's meter animates up, pulse fires, green feedback, Next enabled. Reload, pick Aarav + Sleep → Lock → warn nudge, Next disabled, retry available; wrong again → answer revealed, Next enabled. Confirm no number shows on the meter.

- [ ] **Step 8: Commit**

```bash
git add app.js styles.css
git commit -m "$(cat <<'EOF'
Add Energy Detective Stage 1: Who Needs More?

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>
EOF
)"
```

---

### Task 3: Stage 2 — Change One Variable

**Files:**
- Modify: `app.js` (`edVariable`, `wireEdVariable`, `edPickPrediction`/`edPickReason`/`edLockVariable`/`edNextCard`)
- Modify: `styles.css` (baseline card, day-change card, prediction buttons)

**Interfaces:**
- Consumes: `ED.variableBaseline`, `ED.variableCards`, `ED.variableRounds`, `energyFeedback`, `energyAddScore`.
- Produces: `edPickPrediction(dir)`, `edPickReason(id)`, `edLockVariable()`, `edNextCard()`, `wireEdVariable()`.

- [ ] **Step 1: Expected behavior**

Shows the baseline profile + the current day-change card. Student picks Decrease/Similar/Increase **and** a reason, then Locks. Card animates into the meter only after lock; meter moves per the card's `dir`. Correct → "Correct. More physical activity generally increases energy use." (or the decrease equivalent). Incorrect → "Look at what changed. Did the person move more, less, or about the same?", one retry, then reveal. After `ED.variableRounds` cards locked, the primary button becomes "Next →" to Stage 3; otherwise "Next card".

- [ ] **Step 2: Confirm absent** — Stage 2 shows only the placeholder heading.

- [ ] **Step 3: Implement `edVariable()`**

```js
function edVariable(){
  const v = state.energy.variable;
  const card = ED.variableCards[v.cardIdx % ED.variableCards.length];
  const correct = v.locked && v.prediction === card.dir && (v.reason && card.reasons.find(r=>r.id===v.reason)?.ok);
  const revealed = v.locked && !correct && v.tries >= 2;
  const finished = (v.done + (v.locked ? 1 : 0)) >= ED.variableRounds;
  const dirLabel = { increase:'Increase', similar:'Stay approximately similar', decrease:'Decrease' };
  const b = ED.variableBaseline;
  return `<div class="ed-stage ed-card-enter">
    <p class="ed-q">How will this change affect the person's estimated energy need today?</p>
    <div class="ed-var-grid">
      <div class="ed-baseline card">
        <span class="ed-baseline-h">Baseline day</span>
        <span>${b.sleep}</span><span>${b.commute}</span><span>${b.classes}</span><span>${b.workout}</span>
      </div>
      <div class="ed-change ${v.locked?'locked':''}">
        <span class="ed-change-h">Day change</span>
        <span class="ed-change-label">${card.label}</span>
        <span class="ed-mini-meter"><i class="ed-mini-fill" data-dir="${card.dir}"></i></span>
      </div>
    </div>
    <div class="ed-preds">
      ${['decrease','similar','increase'].map(d => `<button class="ed-pred ${v.prediction===d?'sel':''} ${(correct||revealed)&&d===card.dir?'win':''}"
        ${v.locked?'disabled':''} onclick="edPickPrediction('${d}')">${dirLabel[d]}</button>`).join('')}
    </div>
    <div class="ed-reasons">
      ${card.reasons.map(r => `<button class="ed-reason ${v.reason===r.id?'sel':''} ${(correct||revealed)&&r.ok?'win':''}"
        ${v.locked?'disabled':''} onclick="edPickReason('${r.id}')">${r.text}</button>`).join('')}
    </div>
    ${!v.locked ? `<div class="btn-block-nav"><button class="btn btn-secondary" onclick="energyGoStage('compare')">← Back</button>
      <button class="btn btn-lg" ${(v.prediction&&v.reason)?'':'disabled'} onclick="edLockVariable()">Lock it in</button></div>`
    : `${correct ? energyFeedback('good', card.dir==='decrease' ? 'Correct. Less physical activity generally decreases energy use.' : 'Correct. More physical activity generally increases energy use.')
        : revealed ? energyFeedback('warn', `The answer is "${dirLabel[card.dir]}". Look at what changed — did the person move more, less, or about the same?`)
        : energyFeedback('warn','Look at what changed. Did the person move more, less, or about the same? Try once more.')}
      ${ (correct||revealed)
        ? (finished ? edNav('compare','sleep',true,'Next →')
            : `<div class="btn-block-nav"><button class="btn btn-secondary" onclick="energyGoStage('compare')">← Back</button>
               <button class="btn btn-lg" onclick="edNextCard()">Next card →</button></div>`)
        : edNav('compare','sleep',false,'Next →') }` }
  </div>`;
}
```

- [ ] **Step 4: Handlers**

```js
function edPickPrediction(d){ if(state.energy.variable.locked) return; state.energy.variable.prediction = d; render(); }
function edPickReason(id){ if(state.energy.variable.locked) return; state.energy.variable.reason = id; render(); }
function edLockVariable(){
  const v = state.energy.variable, card = ED.variableCards[v.cardIdx % ED.variableCards.length];
  const correct = v.prediction === card.dir && card.reasons.find(r=>r.id===v.reason)?.ok;
  v.tries += 1;
  if(correct){ v.locked = true; energyAddScore('explain', v.tries===1 ? 12 : 6); }
  else if(v.tries >= 2){ v.locked = true; }
  render();
}
function edNextCard(){
  const v = state.energy.variable;
  v.done += 1; v.cardIdx += 1; v.prediction = null; v.reason = null; v.locked = false; v.tries = 0;
  render();
}
```

- [ ] **Step 5: `wireEdVariable()`**

```js
function wireEdVariable(){
  const v = state.energy.variable;
  if(!v.locked) return;
  const fill = document.querySelector('.ed-mini-fill');
  if(!fill) return;
  const dir = fill.dataset.dir;
  const target = dir === 'increase' ? 90 : dir === 'decrease' ? 25 : 55;
  requestAnimationFrame(() => { fill.style.height = target + '%'; });
  const change = document.querySelector('.ed-change.locked');
  if(change) change.classList.add('ed-pulse');
}
```

- [ ] **Step 6: Styles**

```css
.ed-var-grid{ display:grid; grid-template-columns:1fr 1fr; gap:16px; }
.ed-baseline{ display:flex; flex-direction:column; gap:6px; }
.ed-baseline-h,.ed-change-h{ font-weight:800; text-transform:uppercase; font-size:.75rem; letter-spacing:.05em; color:#5f6b60; }
.ed-change{ background:#fff; border:2px solid #e3e8e3; border-radius:16px; padding:16px; display:flex; flex-direction:column; gap:8px; align-items:center; }
.ed-change-label{ font-weight:700; font-size:1.05rem; text-align:center; }
.ed-mini-meter{ width:24px; height:90px; background:#eef2ee; border-radius:12px; display:flex; align-items:flex-end; overflow:hidden; }
.ed-mini-fill{ width:100%; height:55%; background:linear-gradient(#7fd8a0,#2ea05a); transition:height .8s cubic-bezier(.2,.7,.2,1); }
.ed-preds{ display:flex; gap:10px; justify-content:center; }
.ed-pred{ flex:1; max-width:220px; background:#fff; border:2px solid #e3e8e3; border-radius:12px; padding:12px; font-weight:700; cursor:pointer; }
.ed-pred.sel{ border-color:#2ea05a; background:rgba(46,160,90,.08); }
.ed-pred.win{ border-color:#2ea05a; }
.ed-reasons{ display:flex; flex-direction:column; gap:8px; }
.ed-reason{ text-align:left; background:#fff; border:2px solid #e3e8e3; border-radius:10px; padding:10px 14px; cursor:pointer; }
.ed-reason.sel{ border-color:#2ea05a; }
.ed-reason.win{ border-color:#2ea05a; background:rgba(46,160,90,.08); }
```

- [ ] **Step 7: Browser verification**

Stage 2: with `basketball` card, pick Increase + "moves a lot more" → Lock → mini-meter rises, green feedback, "Next card". Advance through `ED.variableRounds` cards; the last locked card shows "Next →" to Stage 3. Try a wrong direction → warn nudge + retry, then reveal. Confirm meter animates only after lock.

- [ ] **Step 8: Commit**

```bash
git add app.js styles.css
git commit -m "$(cat <<'EOF'
Add Energy Detective Stage 2: Change One Variable

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>
EOF
)"
```

---

### Task 4: Stage 3 — Sleep Trap

**Files:**
- Modify: `app.js` (`edSleep`, `wireEdSleep`, `edAnswerSleepQ1`/`edToggleSleepQ2`/`edLockSleep`)
- Modify: `styles.css` (two-day cards, Q2 options, signal indicators)

**Interfaces:**
- Consumes: `ED.sleepDays`, `ED.sleepQ2Options`, `ED.sleepSignals`, helpers.
- Produces: `edAnswerSleepQ1(v)`, `edToggleSleepQ2(key)`, `edLockSleep()`, `wireEdSleep()`.

- [ ] **Step 1: Expected behavior**

Day A (8h) vs Day B (5h), same classes/planned activity. Q1: "Does sleeping less automatically mean +500 kcal fixed?" Yes/No → correct **No**. Q2 multi-select: correct set = hunger/food/recovery/motiv; distractors height & fixedcal wrong. Lock enabled when Q1 answered and ≥1 Q2 selected. On lock: reveal the four **signal indicators** (hunger↑, craving on, recovery↓, activity harder) with animation — **the calorie meter is never shown or touched**. Learning message per spec. Q2 scored on set match (partial credit for mostly-right).

- [ ] **Step 2: Confirm absent** — placeholder heading only.

- [ ] **Step 3: Implement `edSleep()`**

```js
function edSleep(){
  const s = state.energy.sleep;
  const q1ok = s.q1 === 'no';
  const q2ok = ED.sleepQ2Options.every(o => o.ok === s.q2.includes(o.key));
  const q2partial = !q2ok && ED.sleepQ2Options.some(o => o.ok && s.q2.includes(o.key)) && !s.q2.some(k => !ED.sleepQ2Options.find(o=>o.key===k).ok);
  return `<div class="ed-stage ed-card-enter">
    <div class="ed-sleep-days">
      ${ED.sleepDays.map(d => `<div class="ed-day card"><span class="ed-day-h">${d.label}</span>
        <span>${d.sleep}</span><span>${d.rest}</span><span>${d.act}</span></div>`).join('')}
    </div>
    <p class="ed-q">Does sleeping less automatically mean the person should add a fixed 500 kcal?</p>
    <div class="ed-preds">
      <button class="ed-pred ${s.q1==='yes'?'sel':''} ${s.locked&&'no'==='no'?'':''}" ${s.locked?'disabled':''} onclick="edAnswerSleepQ1('yes')">Yes</button>
      <button class="ed-pred ${s.q1==='no'?'sel':''} ${s.locked?'win':''}" ${s.locked?'disabled':''} onclick="edAnswerSleepQ1('no')">No</button>
    </div>
    <p class="ed-sub">What can poor sleep influence? Select all that apply.</p>
    <div class="ed-chips">
      ${ED.sleepQ2Options.map(o => `<button class="ed-chip ${s.q2.includes(o.key)?'sel':''} ${s.locked&&o.ok?'win':''} ${s.locked&&!o.ok&&s.q2.includes(o.key)?'wrong':''}"
        ${s.locked?'disabled':''} onclick="edToggleSleepQ2('${o.key}')">${o.label}</button>`).join('')}
    </div>
    ${!s.locked ? `<div class="btn-block-nav"><button class="btn btn-secondary" onclick="energyGoStage('variable')">← Back</button>
      <button class="btn btn-lg" ${(s.q1&&s.q2.length)?'':'disabled'} onclick="edLockSleep()">Lock it in</button></div>`
    : `<div class="ed-signals">
        ${ED.sleepSignals.map(sig => `<div class="ed-signal ${sig.dir}"><span class="ed-signal-label">${sig.label}</span>
          <span class="ed-signal-bar"><i class="ed-signal-fill" data-dir="${sig.dir}"></i></span>
          <span class="ed-signal-note">${sig.note}</span></div>`).join('')}
      </div>
      ${energyFeedback(q1ok&&q2ok?'good':q2partial?'partial':'warn',
        q1ok&&q2ok ? 'Sleep affects how the body manages energy — hunger, choices, recovery, and activity — but it is not a fixed calorie bonus.'
        : q2partial ? 'Close. Poor sleep influences hunger, food choices, recovery and motivation to move — but not height or a fixed calorie increase.'
        : 'Poor sleep affects appetite and recovery, but it does not create one guaranteed calorie increase. It influences hunger, food choices, recovery and motivation to move.')}
      ${edNav('variable','meal',true,'Next →')}` }
  </div>`;
}
```

- [ ] **Step 4: Handlers**

```js
function edAnswerSleepQ1(v){ if(state.energy.sleep.locked) return; state.energy.sleep.q1 = v; render(); }
function edToggleSleepQ2(key){
  if(state.energy.sleep.locked) return;
  const arr = state.energy.sleep.q2, i = arr.indexOf(key);
  if(i>=0) arr.splice(i,1); else arr.push(key);
  render();
}
function edLockSleep(){
  const s = state.energy.sleep;
  s.locked = true;
  const q1ok = s.q1 === 'no';
  const correctSet = ED.sleepQ2Options.filter(o=>o.ok).map(o=>o.key);
  const chosenOk = s.q2.filter(k => correctSet.includes(k)).length;
  const chosenBad = s.q2.filter(k => !correctSet.includes(k)).length;
  if(q1ok) energyAddScore('explain', 6);
  // proportional Q2 credit, penalized by wrong picks, max 12
  const q2pts = Math.max(0, Math.round((chosenOk/correctSet.length)*12) - chosenBad*3);
  energyAddScore('explain', q2pts);
  render();
}
```

- [ ] **Step 5: `wireEdSleep()`**

```js
function wireEdSleep(){
  if(!state.energy.sleep.locked) return;
  document.querySelectorAll('.ed-signal-fill').forEach(el => {
    const up = el.dataset.dir === 'up' || el.dataset.dir === 'on';
    requestAnimationFrame(() => { el.style.width = (up ? 85 : 30) + '%'; });
  });
}
```

- [ ] **Step 6: Styles**

```css
.ed-sleep-days{ display:grid; grid-template-columns:1fr 1fr; gap:16px; }
.ed-day{ display:flex; flex-direction:column; gap:6px; }
.ed-day-h{ font-weight:800; }
.ed-chip.wrong{ border-color:#c0392b; background:rgba(192,57,43,.08); }
.ed-signals{ display:grid; grid-template-columns:1fr 1fr; gap:12px; }
.ed-signal{ background:#fff; border:2px solid #e3e8e3; border-radius:12px; padding:12px; display:flex; flex-direction:column; gap:6px; }
.ed-signal-label{ font-weight:700; }
.ed-signal-bar{ height:10px; background:#eef2ee; border-radius:6px; overflow:hidden; }
.ed-signal-fill{ display:block; height:100%; width:0; transition:width .8s ease; }
.ed-signal.up .ed-signal-fill,.ed-signal.on .ed-signal-fill{ background:#d69e2e; }
.ed-signal.down .ed-signal-fill{ background:#4278c8; }
.ed-signal-note{ color:#5f6b60; font-size:.85rem; }
```

- [ ] **Step 7: Browser verification**

Stage 3: pick No + the four correct options → Lock → four signal bars animate, **no calorie meter appears**, green learning message. Reload; pick Yes + include "Height overnight" → warn feedback, wrong option marked. Pick No + only two correct → partial feedback.

- [ ] **Step 8: Commit**

```bash
git add app.js styles.css
git commit -m "$(cat <<'EOF'
Add Energy Detective Stage 3: Sleep Trap

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>
EOF
)"
```

---

### Task 5: Stage 4 — Same Meal, Different Impact

**Files:**
- Modify: `app.js` (`edMeal`, `wireEdMeal`, `edDropMeal`; reuse `currentMealKcal`, `wireDropZone`)
- Modify: `styles.css` (meal chip, profile drop targets, percentage rings)

**Interfaces:**
- Consumes: `ED.mealProfiles`, `ED.mealAnswer`, `ED.exampleMealKcal`, `currentMealKcal()`, `wireDropZone()`.
- Produces: `edDropMeal(id)`, `edMealKcal()`, `wireEdMeal()`.

- [ ] **Step 1: Expected behavior**

A draggable meal chip labelled with its kcal (real plate via `currentMealKcal()`, else `ED.exampleMealKcal`). Three profile drop targets A/B/C with fixed needs. Student drags the meal onto the profile where it is the **largest share** (correct = A). On drop: reveal a percentage ring around each profile (share = meal/need), correct profile pulses. Key message: "The meal stayed the same. The person's estimated daily energy need changed." Advancing enabled after drop.

- [ ] **Step 2: Confirm absent** — placeholder heading only.

- [ ] **Step 3: Implement `edMealKcal()` and `edMeal()`**

```js
function edMealKcal(){
  const m = (typeof currentMealKcal === 'function') ? currentMealKcal() : null;
  return (m && m.kcal) ? m.kcal : ED.exampleMealKcal;
}
function edMeal(){
  const md = state.energy.meal;
  const kcal = edMealKcal();
  const dropped = md.dropped;
  return `<div class="ed-stage ed-card-enter">
    <p class="ed-q">Drag the meal to the person for whom it is the largest share of the day's energy.</p>
    ${!dropped ? `<div class="ed-meal-chip" draggable="true" data-meal="1">Meal · ~${kcal} kcal <small>approximate · educational estimate</small></div>` : ''}
    <div class="ed-meal-profiles">
      ${ED.mealProfiles.map(p => {
        const pct = Math.round((kcal / p.needKcal) * 100);
        const win = dropped && p.id === ED.mealAnswer;
        return `<div class="ed-meal-profile ${md.dropped===p.id?'chosen':''} ${win?'win':''}" data-drop="${p.id}">
          <div class="ed-ring" data-pct="${pct}" style="--pct:${dropped?pct:0}">
            <span class="ed-ring-num">${dropped?pct+'%':'?'}</span>
          </div>
          <span class="ed-meal-name">${p.label}</span>
          <span class="ed-meal-day">${p.day}</span>
          <span class="ed-meal-need">~${p.needKcal} kcal/day</span>
        </div>`;
      }).join('')}
    </div>
    ${dropped ? `${energyFeedback('good','The meal stayed the same. The person\\'s estimated daily energy need changed, so the same meal is a different share for each.')}
      ${edNav('sleep','board',true,'Next →')}`
    : `<div class="ed-note-line">Approximate · educational estimate · not a medical recommendation.</div>
       ${edNav('sleep','board',false,'Next →')}`}
  </div>`;
}
```

- [ ] **Step 4: Handler**

```js
function edDropMeal(id){
  const md = state.energy.meal;
  if(md.dropped) return;
  md.dropped = id;
  if(id === ED.mealAnswer) energyAddScore('apply', 15);
  else energyAddScore('apply', 7); // still engaged with the concept
  render();
}
```

- [ ] **Step 5: `wireEdMeal()` (drag + ring animation)**

```js
function wireEdMeal(){
  const md = state.energy.meal;
  if(!md.dropped){
    const chip = document.querySelector('.ed-meal-chip');
    document.querySelectorAll('.ed-meal-profile').forEach(zone => {
      if(typeof wireDropZone === 'function'){
        wireDropZone(zone, () => edDropMeal(zone.dataset.drop));
      } else {
        zone.addEventListener('dragover', e => e.preventDefault());
        zone.addEventListener('drop', e => { e.preventDefault(); edDropMeal(zone.dataset.drop); });
      }
    });
    if(chip) chip.addEventListener('dragstart', e => e.dataTransfer.setData('text/plain','meal'));
    return;
  }
  // reveal rings
  document.querySelectorAll('.ed-ring').forEach(r => {
    const pct = +r.dataset.pct;
    requestAnimationFrame(() => { r.style.setProperty('--pct', pct); });
  });
  const win = document.querySelector('.ed-meal-profile.win');
  if(win) win.classList.add('ed-pulse');
}
```

Confirmed: `wireDropZone(el, onDrop)` (app.js:216) reads `e.dataTransfer.getData('text/plain')` and calls `onDrop(id)` only when that data is non-empty. So the meal chip's `dragstart` **must** call `e.dataTransfer.setData('text/plain','meal')` (done above) or the drop never fires; the passed `id` is ignored in favour of `zone.dataset.drop`.

- [ ] **Step 6: Styles (conic-gradient ring)**

```css
.ed-meal-chip{ align-self:center; background:#2ea05a; color:#fff; border-radius:14px; padding:14px 22px; font-weight:800; cursor:grab; display:flex; flex-direction:column; align-items:center; }
.ed-meal-chip small{ font-weight:500; opacity:.85; font-size:.7rem; }
.ed-meal-profiles{ display:grid; grid-template-columns:repeat(3,1fr); gap:16px; }
.ed-meal-profile{ background:#fff; border:2px dashed #cdd6cd; border-radius:16px; padding:16px; display:flex; flex-direction:column; gap:6px; align-items:center; }
.ed-meal-profile.chosen{ border-style:solid; border-color:#2ea05a; }
.ed-meal-profile.win{ border-color:#2ea05a; }
.ed-ring{ width:96px; height:96px; border-radius:50%; display:grid; place-items:center;
  background:conic-gradient(#2ea05a calc(var(--pct,0)*1%), #eef2ee 0);
  transition:--pct .8s ease; }
.ed-ring-num{ width:70px; height:70px; border-radius:50%; background:#fff; display:grid; place-items:center; font-weight:800; }
.ed-meal-name{ font-weight:800; }
.ed-meal-day,.ed-meal-need{ color:#5f6b60; font-size:.85rem; }
```

(If the browser does not animate the `--pct` custom property, the ring still renders its final value on drop; the transition is a progressive enhancement.)

- [ ] **Step 7: Browser verification**

Stage 4: with no prior plate, chip reads ~670 kcal; rings compute A 35% / B 30% / C 26%. Drag onto Profile A → rings reveal, A pulses, green key message, Next enabled. Reload after building a real plate on Screen 17 and confirm the chip reflects that plate's kcal.

- [ ] **Step 8: Commit**

```bash
git add app.js styles.css
git commit -m "$(cat <<'EOF'
Add Energy Detective Stage 4: Same Meal, Different Impact

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>
EOF
)"
```

---

### Task 6: Stage 5 — Build the Evidence Board (Meera)

**Files:**
- Modify: `app.js` (`edBoard`, `wireEdBoard`, `edDropCard`/`edBoardPredict`/`edToggleBoardEvidence`/`edLockBoard`)
- Modify: `styles.css` (evidence cards, three drop zones, prediction + evidence pick)

**Interfaces:**
- Consumes: `ED.boardProfile`, `ED.boardCards`, `ED.boardZones`, `ED.boardEvidenceOptions`, `ED.boardPrediction`, `wireDropZone`.
- Produces: `edDropCard(cardId, zone)`, `edBoardPredict(dir)`, `edToggleBoardEvidence(key)`, `edLockBoard()`, `wireEdBoard()`.

- [ ] **Step 1: Expected behavior**

Meera's profile shown. Task 1: drag each evidence card into zone A/B/C (correct zones per `ED.boardCards`). Task 2: predict lower/medium/higher (correct = higher). Task 3: pick exactly two strongest evidence options (correct = activity + body). Lock enabled when all cards placed, a prediction chosen, and exactly two evidence picked. On lock: mark each card correct/incorrect by zone, score Apply (sort) + Explain (evidence + prediction), show completion feedback, enable "See Result →".

- [ ] **Step 2: Confirm absent** — placeholder heading only.

- [ ] **Step 3: Implement `edBoard()`**

```js
function edBoard(){
  const bd = state.energy.board;
  const p = ED.boardProfile;
  const placed = ED.boardCards.filter(c => bd.zones[c.id]).length;
  const allPlaced = placed === ED.boardCards.length;
  const canLock = allPlaced && bd.prediction && bd.evidence.length === 2;
  const dirLabel = { lower:'Lower', medium:'Medium', higher:'Higher' };
  return `<div class="ed-stage ed-card-enter">
    <div class="ed-meera card">
      <span class="ed-baseline-h">${p.name}'s day</span>
      <span>${p.age} yrs · ${p.heightCm} cm · ${p.weightKg} kg</span>
      <ul>${p.facts.map(f=>`<li>${f}</li>`).join('')}</ul>
    </div>
    <p class="ed-sub">Sort the evidence — drag each card into a zone.</p>
    <div class="ed-unsorted">
      ${ED.boardCards.filter(c=>!bd.zones[c.id]).map(c=>`<div class="ed-evcard" draggable="${bd.locked?'false':'true'}" data-card="${c.id}">${c.label}</div>`).join('') || '<span class="ed-muted">All cards sorted</span>'}
    </div>
    <div class="ed-zones">
      ${ED.boardZones.map(z=>`<div class="ed-zone" data-zone="${z.key}">
        <span class="ed-zone-title">${z.title}</span>
        <div class="ed-zone-drop">
          ${ED.boardCards.filter(c=>bd.zones[c.id]===z.key).map(c=>{
            const st = bd.locked ? (c.zone===z.key?'ok':'bad') : '';
            return `<div class="ed-evcard placed ${st}" ${bd.locked?'':`draggable="true"`} data-card="${c.id}">${c.label}</div>`;
          }).join('')}
        </div>
      </div>`).join('')}
    </div>
    <p class="ed-sub">Is Meera's energy need today likely to be lower, medium, or higher?</p>
    <div class="ed-preds">
      ${['lower','medium','higher'].map(d=>`<button class="ed-pred ${bd.prediction===d?'sel':''} ${bd.locked&&d===ED.boardPrediction?'win':''}"
        ${bd.locked?'disabled':''} onclick="edBoardPredict('${d}')">${dirLabel[d]}</button>`).join('')}
    </div>
    <p class="ed-sub">Select the two strongest pieces of evidence.</p>
    <div class="ed-chips">
      ${ED.boardEvidenceOptions.map(o=>`<button class="ed-chip ${bd.evidence.includes(o.key)?'sel':''} ${bd.locked&&o.ok?'win':''} ${bd.locked&&!o.ok&&bd.evidence.includes(o.key)?'wrong':''}"
        ${bd.locked?'disabled':''} onclick="edToggleBoardEvidence('${o.key}')">${o.label}</button>`).join('')}
    </div>
    ${!bd.locked ? `<div class="btn-block-nav"><button class="btn btn-secondary" onclick="energyGoStage('meal')">← Back</button>
      <button class="btn btn-lg" ${canLock?'':'disabled'} onclick="edLockBoard()">Lock the board</button></div>`
    : `${energyFeedback('good','Strong reasoning. You used the person\\'s body, activity, and daily routine instead of relying on one number.')}
       ${edNav('meal','result',true,'See Result →')}`}
  </div>`;
}
```

- [ ] **Step 4: Handlers**

```js
function edDropCard(cardId, zone){ if(state.energy.board.locked) return; state.energy.board.zones[cardId] = zone; render(); }
function edBoardPredict(d){ if(state.energy.board.locked) return; state.energy.board.prediction = d; render(); }
function edToggleBoardEvidence(key){
  if(state.energy.board.locked) return;
  const arr = state.energy.board.evidence, i = arr.indexOf(key);
  if(i>=0) arr.splice(i,1); else if(arr.length < 2) arr.push(key);
  render();
}
function edLockBoard(){
  const bd = state.energy.board;
  bd.locked = true;
  const correctSort = ED.boardCards.filter(c => bd.zones[c.id] === c.zone).length;
  energyAddScore('apply', Math.round((correctSort/ED.boardCards.length) * 15));
  if(bd.prediction === ED.boardPrediction) energyAddScore('explain', 8);
  const evOk = bd.evidence.filter(k => ED.boardEvidenceOptions.find(o=>o.key===k)?.ok).length;
  energyAddScore('explain', evOk === 2 ? 14 : evOk === 1 ? 7 : 0);
  render();
}
```

- [ ] **Step 5: `wireEdBoard()` (drag placement)**

```js
function wireEdBoard(){
  if(state.energy.board.locked) return;
  let dragId = null;
  document.querySelectorAll('.ed-evcard[draggable="true"]').forEach(card => {
    card.addEventListener('dragstart', () => { dragId = card.dataset.card; });
  });
  document.querySelectorAll('.ed-zone').forEach(zone => {
    zone.addEventListener('dragover', e => e.preventDefault());
    zone.addEventListener('drop', e => { e.preventDefault(); if(dragId) edDropCard(dragId, zone.dataset.zone); });
  });
}
```

- [ ] **Step 6: Styles**

```css
.ed-meera ul{ margin:6px 0 0; padding-left:18px; }
.ed-unsorted{ display:flex; flex-wrap:wrap; gap:8px; min-height:44px; }
.ed-evcard{ background:#fff; border:2px solid #e3e8e3; border-radius:10px; padding:8px 12px; font-weight:600; cursor:grab; }
.ed-evcard.placed{ cursor:default; }
.ed-evcard.ok{ border-color:#2ea05a; background:rgba(46,160,90,.08); }
.ed-evcard.bad{ border-color:#c0392b; background:rgba(192,57,43,.08); }
.ed-zones{ display:grid; grid-template-columns:repeat(3,1fr); gap:12px; }
.ed-zone{ background:#f4f7f4; border:2px dashed #cdd6cd; border-radius:14px; padding:12px; min-height:120px; }
.ed-zone-title{ font-weight:700; font-size:.85rem; display:block; margin-bottom:8px; }
.ed-zone-drop{ display:flex; flex-direction:column; gap:6px; }
.ed-muted{ color:#8a948a; }
```

- [ ] **Step 7: Browser verification**

Stage 5: drag all 11 cards into zones, pick "higher", pick exactly two evidence (chip picker caps at 2) → Lock → correctly-zoned cards turn green, misplaced red, evidence marks, completion feedback, "See Result →" enabled. Confirm Lock is disabled until all cards placed + prediction + two evidence.

- [ ] **Step 8: Commit**

```bash
git add app.js styles.css
git commit -m "$(cat <<'EOF'
Add Energy Detective Stage 5: Build the Evidence Board

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>
EOF
)"
```

---

### Task 7: Stage 6 — Energy IQ Result + takeaway, and full playthrough

**Files:**
- Modify: `app.js` (`edResult`, `edEnergyIQ`, `wireEdResult` optional count-up)
- Modify: `styles.css` (result card, score ring, takeaway)

**Interfaces:**
- Consumes: `state.energy.score`, `ED.scoreWeights`.
- Produces: `edEnergyIQ()` → `{ score, message }`, `edResult()`, `wireEdResult()`.

- [ ] **Step 1: Expected behavior**

Compute Energy IQ /100 from the three buckets (each bucket contributes its share of 100 proportional to `ED.scoreWeights`). Show the number, a tailored message referencing strengths + what to revisit (sleep's indirect role if the sleep bucket was weak), and the final takeaway card. "Complete the Mission →" calls `goTo(19)`.

- [ ] **Step 2: Implement `edEnergyIQ()`**

```js
function edEnergyIQ(){
  const sc = state.energy.score, w = ED.scoreWeights;
  // each bucket already capped at its weight; total weights sum to 100
  const total = Math.round(sc.compare + sc.explain + sc.apply);
  const strong = [];
  if(sc.compare >= w.compare*0.7) strong.push('who needs more energy');
  if(sc.apply   >= w.apply*0.7)   strong.push('applying it to a new profile');
  const revisit = [];
  if(sc.explain < w.explain*0.7)  revisit.push('how sleep influences appetite and recovery');
  const msg = `You scored strongly on ${strong.length?strong.join(' and '):'engaging with the investigation'}.`
    + (revisit.length ? ` Revisit ${revisit.join(' and ')}.` : ' Excellent reasoning across the board.');
  return { score: Math.max(0, Math.min(100, total)), message: msg };
}
```

Confirm `ED.scoreWeights` sums to 100 (20+50+30). If weights change, adjust so buckets still normalize to 100.

- [ ] **Step 3: Implement `edResult()`**

```js
function edResult(){
  const { score, message } = edEnergyIQ();
  return `<div class="ed-stage ed-card-enter">
    <div class="ed-result card">
      <span class="ed-result-h">Energy IQ</span>
      <div class="ed-score-ring" style="--pct:${score}"><span class="ed-score-num" data-to="${score}">0</span><small>/100</small></div>
      <p class="ed-result-msg">${message}</p>
    </div>
    <div class="ed-takeaway card">
      <h3>Energy needs are personal and dynamic.</h3>
      <p>Your body, growth, activity, and daily routine affect how much energy you use. Sleep also influences hunger, food choices, recovery, and movement.</p>
      <p><b>The same meal can affect different people differently because their daily energy needs are not the same.</b></p>
      <p class="ed-note-line">Approximate · educational estimates · not medical or dietary advice.</p>
    </div>
    <div class="btn-block-nav"><button class="btn btn-secondary" onclick="energyGoStage('board')">← Back</button>
      <button class="btn btn-lg" onclick="goTo(19)">Complete the Mission →</button></div>
  </div>`;
}
```

- [ ] **Step 4: `wireEdResult()` count-up + ring**

```js
function wireEdResult(){
  const el = document.querySelector('.ed-score-num');
  if(!el) return;
  const to = +el.dataset.to; let start = null;
  function step(ts){ if(!start) start = ts; const t = Math.min((ts-start)/800,1);
    el.textContent = Math.round(t*to); if(t<1) requestAnimationFrame(step); }
  requestAnimationFrame(step);
}
```

- [ ] **Step 5: Styles**

```css
.ed-result{ display:flex; flex-direction:column; align-items:center; gap:12px; text-align:center; }
.ed-result-h{ font-weight:800; text-transform:uppercase; letter-spacing:.05em; color:#5f6b60; }
.ed-score-ring{ width:140px; height:140px; border-radius:50%; display:grid; place-items:center;
  background:conic-gradient(#2ea05a calc(var(--pct)*1%), #eef2ee 0); position:relative; }
.ed-score-ring::before{ content:''; position:absolute; inset:14px; background:#fff; border-radius:50%; }
.ed-score-num{ position:relative; font-size:2.4rem; font-weight:800; }
.ed-score-ring small{ position:relative; color:#5f6b60; }
.ed-takeaway h3{ margin:0 0 8px; }
```

- [ ] **Step 6: Full playthrough verification**

From `state.screen=16; state.energy = freshEnergyState(); render();` play all six stages end to end with correct answers. Expected: Energy IQ near 100, count-up animates, takeaway shows, "Complete the Mission →" advances to Screen 19. Then replay making deliberate mistakes (wrong compare, include a wrong sleep option, misplace board cards) and confirm the score drops and the message names sleep as a revisit area. Confirm no console errors and no horizontal scroll on any stage.

- [ ] **Step 7: Commit**

```bash
git add app.js styles.css
git commit -m "$(cat <<'EOF'
Add Energy Detective Stage 6: Energy IQ result and takeaway

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>
EOF
)"
```

---

### Task 8: Responsive polish, topbar title, and asset/label audit

**Files:**
- Modify: `styles.css` (mobile stacking for `.ed-compare`, `.ed-var-grid`, `.ed-meal-profiles`, `.ed-zones`, `.ed-signals`)
- Modify: `app.js` only if the Screen 16 topbar title (`~line 121`) needs the new game name

**Interfaces:** none new.

- [ ] **Step 1: Confirm the topbar entry for Screen 16**

`app.js:121` returns `{ label:'Energy Needs Explorer', title:'Energy Needs Explorer' }`. Update to the new game name:

```js
    case 16: return { label:'Energy Detective', title:'Energy Detective: Same Person, Different Day' };
```

- [ ] **Step 2: Add responsive rules**

```css
@media (max-width:720px){
  .ed-compare,.ed-var-grid,.ed-sleep-days,.ed-signals{ grid-template-columns:1fr; }
  .ed-meal-profiles,.ed-zones{ grid-template-columns:1fr; }
  .ed-preds{ flex-direction:column; }
}
```

- [ ] **Step 3: Label/rule audit (read-through, no code)**

Grep the new code for compliance with Global Constraints:
- No numeric kcal appears before a lock/prediction: `grep -n "kcal" app.js` — every occurrence in the ED block is either post-lock or on the always-approximate meal chip. Confirm.
- Sleep stage renders no `.ed-meter`/calorie bar: confirm `edSleep` contains only `.ed-signal*`.
- Every kcal surface carries an "approximate · educational estimate" label. Confirm on meal chip and result takeaway.

- [ ] **Step 4: Browser verification at mobile width**

Resize the in-app browser to 375px. Play through all stages; confirm cards stack, nothing overflows horizontally, buttons remain tappable.

- [ ] **Step 5: Commit**

```bash
git add app.js styles.css
git commit -m "$(cat <<'EOF'
Polish Energy Detective: responsive layout, topbar title, label audit

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>
EOF
)"
```

---

## Self-Review Notes

- **Spec coverage:** Screens 1–5 + final + result + feedback system + scoring + UI structure + takeaway all map to Tasks 2–7; Task 1 covers data/state/removal of the old calculator; Task 8 covers UI-structure "no scrolling"/visual-direction items.
- **One-variable rule:** Stage 1 profiles differ only in the day; Stage 2 changes one day-card against a fixed baseline — enforced by data, not UI.
- **Sleep rule:** Stage 3 has no calorie meter in markup or wiring; only signal bars. Verified in Task 4 Step 7 and Task 8 Step 3.
- **Predict-before-estimate:** No numeric estimate anywhere; meters are zone-only and animate post-lock.
- **Type consistency:** handler/renderer names (`edCompare`/`wireEdCompare`, `edLockVariable`, `edToggleSleepQ2`, `edDropCard`, `edEnergyIQ`) are used identically across tasks; `ED.*` keys match between `data.js` (Task 1) and consumers (Tasks 2–7); `energyAddScore` buckets (`compare`/`explain`/`apply`) match `scoreWeights`.
