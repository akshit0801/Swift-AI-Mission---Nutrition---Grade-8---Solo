/* ============================================================
   The Parent Health Challenge — state machine & screen logic
   ============================================================ */

/* ---------------- generic helpers ---------------- */
function $(sel, root = document){ return root.querySelector(sel); }
function $all(sel, root = document){ return Array.from(root.querySelectorAll(sel)); }
function escapeHtml(s){
  return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
function clamp(v, min, max){ return Math.max(min, Math.min(max, v)); }
function fmtTime(sec){
  const m = Math.floor(sec/60).toString().padStart(2,'0');
  const s = Math.floor(sec%60).toString().padStart(2,'0');
  return `${m}:${s}`;
}
function playerLabel(i){ return (state.players[i]||'').trim() || `Player ${i+1}`; }
function sumFoodTags(ids, fields){
  const out = {}; fields.forEach(f => out[f] = 0);
  ids.forEach(id => { const f = FOOD_BY_ID[id]; if(!f) return; fields.forEach(field => out[field] += (f[field]||0)); });
  return out;
}

/* ---------------- goal definitions (Appendix A4) ---------------- */
const GOALS = [
  { key:'strength',   name:'Build Strength & Energy', desc:'A slight surplus to fuel workouts and muscle repair.', trade:'Trade-off: slower fat loss, faster strength gains.', mult:1.05, proteinPerKg:1.6 },
  { key:'fatloss',     name:'Lose Fat Safely',         desc:'A moderate deficit that still protects muscle.',        trade:'Trade-off: slower strength gains, steady fat loss.', mult:0.80, proteinPerKg:1.6 },
  { key:'deficiency',  name:'Fix the Deficiencies First', desc:'Maintenance calories while correcting calcium, Vitamin D & protein gaps.', trade:'Trade-off: no fat loss yet, fastest deficiency correction.', mult:1.0, proteinPerKg:1.4 },
];
const ACTIVITY_FACTORS = { sedentary:1.2, light:1.375, moderate:1.55, active:1.725 };
const ACTIVITY_LEVELS = ['sedentary','light','moderate','active'];
const ACTIVITY_LABELS = { sedentary:'Sedentary', light:'Light', moderate:'Moderate', active:'Active' };
const CALCIUM_TARGET = 1000, VITD_TARGET = 800, FIBRE_TARGET = 30, SODIUM_CAP = 2000, SUGAR_CAP = 25;

function calcBMR(){
  const p = state.parent;
  return p.sex === 'male'
    ? 10*p.weightKg + 6.25*p.heightCm - 5*p.age + 5
    : 10*p.weightKg + 6.25*p.heightCm - 5*p.age - 161;
}
function calcTDEE(){ return calcBMR() * ACTIVITY_FACTORS[state.parent.activity]; }
function calcCalorieTarget(){
  const g = GOALS.find(x => x.key === state.goal) || GOALS[2];
  return Math.round((calcTDEE() * g.mult) / 10) * 10;
}
function calcProteinTarget(){
  const g = GOALS.find(x => x.key === state.goal) || GOALS[2];
  return Math.round(state.parent.weightKg * g.proteinPerKg);
}

/* ---------------- state ---------------- */
let state = null;
function freshState(){
  return {
    screen: 0,
    timerStart: null,
    players: ['','',''],
    roles: { muscle:'', bone:'', heart:'' },
    plateScan: { phase:'arrival', idx:0, selections:[], submitted:false, done:[], animate:null, selNutrient:null },
    macroMicro: { step:1, placed:{}, sel:null, locked:false, claim:0, claimAns:[null,null,null] },
    compare: { phase:'guess', guess:null, flipped:false, counted:false },
    energy: freshEnergyState(),
    freePlate: { items:[...FREE_PLATE_START], prev:null, msg:'', lastAction:null, history:[], recentOpen:false,
      guide:{ step:0, done:false, doneSteps:[false, false, false] } },
    decision: {
      idx:0, phase:'edit', attempts:0, submission:null,
      hintIndex:0, hintOpen:false, reviewOpen:false,
      done:[false, false, false], reflection:[null, null, null], reflectionTries:[0, 0, 0],
      completed:false, started:false,
      startItems:[...DECISION_CHALLENGES[0].startPlate],
      builder:{ items:[...DECISION_CHALLENGES[0].startPlate] },
      log:[], lastChange:null,
      finalPlate:null,
    },
    finalPlate: null,
    reflect: { step:'reflect', answers:{}, finished:false },
    guess: { index:0, value:250, phase:'guessing', log:[], totalError:0 },
    report: { openCategory:null, viewed:{muscle:false,bone:false,heart:false}, activeFinding:{muscle:null,bone:null,heart:null} },
    study: { expanded:{muscle:false,bone:false,heart:false}, viewed:{muscle:false,bone:false,heart:false}, picked:{muscle:null,bone:null,heart:null} },
    parent: { weightKg:82, heightCm:168, age:44, sex:'male', activity:'moderate', strengthFreq:'none', plate:[] },
    intake: { substep:'a' },
    goal: null,
    sourcing: { phase:'goal', baskets:{muscle:[],bone:[],heart:[]}, locked:false },
    activityPlan: Object.fromEntries(WEEK_DAYS.map(d => [d, []])),
    dashboard: {},
    convo: { beat:0, openness:40, assistUsed:{muscle:false,bone:false,heart:false}, turnState:'active', retryUsed:false, log:[] },
    scores: { eye:0, nutrition:0, activity:0, insight:0, persuasion:0 },
    lastFactIndex: -1,
  };
}

/* ---------------- background layer crossfade ---------------- */
const BG_MAP = {0:'gym', 1:'home', 2:'home', 3:'healthy', 4:'healthy', 5:'home', 6:'home', 7:'healthy', 8:'healthy', 9:'home', 10:'home', 11:'healthy', 12:'home', 13:'home', 14:'home', 16:'home', 17:'home', 18:'home', 19:'healthy', 20:'healthy'};
/* Ordered learning flow (title screen 0 excluded). Screen indices are dispatch slots, not flow order.
   Legacy parent/role/strategy screens (6,7,8,9,10) and the old temp completion (11) are out of the
   active flow. The mission ends at The Bigger Health Picture (20). */
const FLOW = [12, 13, 2, 14, 17, 18, 16, 19];
const BG_FILES = { gym:'assets/gym theme.png', healthy:'assets/Healthy theme.png', home:'assets/home background.png' };
let currentBgLayer = 'A';
let currentBgKey = null;
function updateBackground(){
  const key = BG_MAP[state.screen];
  if(key === currentBgKey) return;
  currentBgKey = key;
  const showEl = document.getElementById(currentBgLayer === 'A' ? 'bgB' : 'bgA');
  const hideEl = document.getElementById(currentBgLayer === 'A' ? 'bgA' : 'bgB');
  showEl.style.backgroundImage = `url("${BG_FILES[key]}")`;
  showEl.classList.add('show');
  hideEl.classList.remove('show');
  currentBgLayer = currentBgLayer === 'A' ? 'B' : 'A';
}

/* ---------------- header (step + title) ---------------- */
function getScreenHeader(){
  switch(state.screen){
    case 12: return { label:'Plate Power Scan', title:'Plate Power Scan' };
    case 13: return { label:'Decode Macro & Micro', title:'Decode Macro & Micro Nutrients' };
    case 2:  return { label:'Guess the Calorie', title:'Guess the Calorie' };
    case 14: return { label:'Same Calories?', title:'Same Calories, Different Nutrition' };
    case 16: return { label:'Energy Detective', title:'Energy Detective' };
    case 17: return { label:'Plate Impact Lab', title:'Plate Impact Lab' };
    case 18: return { label:'Decision Challenge', title:'Plate Decision Challenge' };
    case 19: return { label:'What Did You Discover?', title:'What Did You Discover?' };
    case 20: return { label:'The Bigger Picture', title:'The Bigger Health Picture' };
    case 1:  return { step:'Step 1',  label:'Introduction',             title:'Assemble Your Team' };
    case 3:  return { step:'Step 3',  label:'The Mission',              title:'Choose Your Roles' };
    case 4:  return state.report.openCategory
      ? { step:'Step 4', label:'The Report', title:`${REPORT[state.report.openCategory].label} Findings` }
      : { step:'Step 4',  label:'The Report',                title:'Checkup Report — Parent, 44' };
    case 5:  return { step:'Step 5',  label:'Study the Issues',         title:'What Happens If Nothing Changes?' };
    case 6:  return { step:'Step 6',  label:'Lifestyle Intake',         title:"Capture the Parent's Real Life" };
    case 7:  return state.sourcing.phase === 'goal'
      ? { step:'Step 7', label:'Set the Goal',   title:'Pick Your Strategy' }
      : { step:'Step 7', label:'Source It Right', title:'Earn the Calories from Healthy Places' };
    case 8:  return { step:'Step 8',  label:'Build the Activity Plan',  title:'A Week That Strengthens Everything' };
    case 9:  return { step:'Step 9',  label:'Choose What to Track',     title:'Build the Parent Dashboard' };
    case 10: return { step:'Step 10', label:'The Conversation',         title:'Convince the Parent' };
    case 11: return { step:'Step 11', label:'Wrap-Up',                  title:'Mission Complete' };
    default: return null;
  }
}

/* ---------------- topbar ---------------- */
function updateTopbar(){
  const bar = document.getElementById('topbar');
  if(state.screen === 0){ bar.classList.add('hidden'); return; }
  bar.classList.remove('hidden');
  const dotsEl = document.getElementById('progressDots');
  const pos = FLOW.indexOf(state.screen);
  let dots = '';
  FLOW.forEach((sc, i) => {
    let cls = 'dot';
    if(pos > i) cls += ' done';
    else if(pos === i) cls += ' active';
    dots += `<div class="${cls}"></div>`;
  });
  dotsEl.innerHTML = dots;
  document.getElementById('timerText').textContent = fmtTime(getElapsed());
  const h = getScreenHeader();
  const titleEl = document.getElementById('topbarTitlebar');
  if(h){
    titleEl.classList.remove('hidden');
    const stepTxt = pos >= 0 ? `Step ${pos+1}` : (h.step || '');
    titleEl.innerHTML = `<span class="topbar-step">${stepTxt} · ${h.label}</span><h1 class="topbar-h1">${h.title}</h1>`;
  } else {
    titleEl.classList.add('hidden');
  }
  // expose the live topbar height so the sticky nav can sit just below it
  document.documentElement.style.setProperty('--topbar-h', bar.offsetHeight + 'px');
}

/* ---------------- timer ---------------- */
let timerInterval = null;
function startTimer(){
  state.timerStart = Date.now();
  if(timerInterval) clearInterval(timerInterval);
  timerInterval = setInterval(() => {
    const el = document.getElementById('timerText');
    if(el) el.textContent = fmtTime(getElapsed());
  }, 1000);
}
function stopTimer(){ if(timerInterval){ clearInterval(timerInterval); timerInterval = null; } }
function getElapsed(){ return state.timerStart ? (Date.now() - state.timerStart) / 1000 : 0; }

/* ---------------- avatar coach ---------------- */
function updateAvatarVisibility(){
  const w = document.getElementById('avatarWidget');
  if(state.screen === 0) w.classList.add('hidden'); else w.classList.remove('hidden');
}
function toggleAvatarFact(){
  const bubble = document.getElementById('avatarBubble');
  if(bubble.classList.contains('hidden')) showAvatarFact(); else bubble.classList.add('hidden');
}
function showAvatarFact(){
  let idx;
  do { idx = Math.floor(Math.random() * HEALTH_FACTS.length); } while(idx === state.lastFactIndex && HEALTH_FACTS.length > 1);
  state.lastFactIndex = idx;
  document.getElementById('avatarFact').textContent = HEALTH_FACTS[idx];
  document.getElementById('avatarBubble').classList.remove('hidden');
}
function showAvatarMessage(text){
  document.getElementById('avatarFact').textContent = text;
  document.getElementById('avatarBubble').classList.remove('hidden');
}

/* ---------------- drag & drop helpers ---------------- */
function makeDraggable(container, attr){
  if(!container) return;
  $all('[draggable="true"]', container).forEach(chip => {
    chip.addEventListener('dragstart', e => {
      e.dataTransfer.setData('text/plain', chip.dataset[attr]);
      chip.classList.add('dragging');
    });
    chip.addEventListener('dragend', () => chip.classList.remove('dragging'));
  });
}
function wireDropZone(el, onDrop){
  if(!el) return;
  el.addEventListener('dragover', e => { e.preventDefault(); el.classList.add('drag-over'); });
  el.addEventListener('dragleave', () => el.classList.remove('drag-over'));
  el.addEventListener('drop', e => {
    e.preventDefault();
    el.classList.remove('drag-over');
    const id = e.dataTransfer.getData('text/plain');
    if(id) onDrop(id);
  });
}
/* ---------------- shared instruction component ----------------
   One uniform, prominent instruction card used before every interaction.
   Same card style, same placement (top of the activity), clear icon,
   short action-based text. Never styled as secondary text. */
const INSTRUCTION_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 11.5 11 13.5 15.5 9"/><circle cx="12" cy="12" r="9"/></svg>`;
function instructionCard(text){
  return `<div class="instruction-card" role="note">
    <span class="ins-ic">${INSTRUCTION_ICON}</span>
    <p class="ins-tx">${text}</p>
  </div>`;
}

function foodChipHtml(f){
  const primary = f.groups[0];
  const groupClass = 'tag-' + (primary === 'watch' ? 'watch' : primary === 'muscle' ? 'protein' : primary === 'bone' ? 'calcium' : 'heart');
  const iconKey = primary === 'watch' ? 'watch' : primary === 'muscle' ? 'muscle' : primary === 'bone' ? 'drop' : 'leaf';
  return `<div class="food-chip ${groupClass}" draggable="true" data-food="${f.id}"><span class="fc-dot">${ICONS[iconKey]}</span>${f.name}</div>`;
}

/* ---------------- navigation & render dispatch ---------------- */
/* Dispatch table is index-addressed (SCREEN_RENDERERS[state.screen]), so slots keep their positions.
   Slots 1,3,4,5,6,7,8,9,10 are INACTIVE legacy screens (Assemble Team, Roles, Report, Study,
   Capture Parent's Real Life, Pick Your Strategy, Activity Plan, Dashboard, Conversation). They are
   NOT in FLOW and unreachable by any Next/Back/restart path. They are kept only as reference and as
   reusable source for the future standalone "A Day on the Plate" activity (scenario + plate scoring
   in screen6/screen7) — do not render or route to them. */
/* index 15 is a retired slot ("What Does the Body Receive?" was removed); the empty
   placeholder keeps every later screen's index stable in this index-addressed table. */
const SCREEN_RENDERERS = [screen0, screen1, screen2, screen3, screen4, screen5, screen6, screen7, screen8, screen9, screen10, screen11, screen12, screen13, screen14, () => '', screen16, screen17, screen18, screen19];
const SCREEN_WIRERS = { 1:wireScreen1, 2:wireScreen2, 4:wireScreen4, 6:wireScreen6, 7:wireScreen7, 8:wireScreen8, 9:wireScreen9, 12:wireScreen12, 14:wireScreen14, 16:wireScreen16, 17:wireLab, 18:wireDecision };

function goTo(n){
  /* A section transition = any FORWARD step to the next screen in the learning flow.
     Every such step shows the full-screen Loader overlay (spec: loader on every
     section transition, not only when the background theme changes). Back-navigation
     and non-flow jumps (title, restart) never trigger it. */
  const prevPos = FLOW.indexOf(state.screen);
  const nextPos = FLOW.indexOf(n);
  const isSectionBoundary = prevPos >= 0 && nextPos === prevPos + 1;
  if(isSectionBoundary){
    playSectionTransition(n);
    return;
  }
  const cur = document.getElementById('screenRoot');
  state.screen = n;
  if(cur){
    cur.classList.add('screen-exit');
    setTimeout(render, 200);
  } else {
    render();
  }
}
function playSectionTransition(n){
  const overlay = document.getElementById('ecgTransition');
  overlay.classList.add('show');            // fade the loader in
  setTimeout(() => {
    state.screen = n;
    render();                                // swap screens while the loader covers the view
    setTimeout(() => overlay.classList.remove('show'), 260);  // fade the loader out
  }, 520);
}
let lastRenderedScreen = null;
/* Hoist a screen's primary Back/Next row into a sticky bar at the top of the content, so the
   navigation is always reachable (Back top-left, Next top-right) without scrolling. */
function hoistScreenNav(){
  const app = document.getElementById('app');
  const root = document.getElementById('screenRoot');
  if(!root) return;
  const sel = '.btn-block-nav, .pps-d-nav, .pps-area-nav, .ppo-nav, .pps-n-nav, .mmx-nav, .dc-actions';
  let nav = null;
  root.querySelectorAll(sel).forEach(n => { if(!nav && !n.closest('.dc-overlay')) nav = n; });
  if(!nav) return;
  const bar = document.createElement('div');
  bar.className = 'screen-nav';
  bar.appendChild(nav);                 // moving the element preserves inline onclick handlers
  app.insertBefore(bar, root);
}
function render(){
  const sameScreen = (lastRenderedScreen === state.screen);
  const scrollY = window.scrollY;        // preserve scroll position across same-screen re-renders
  document.body.classList.toggle('is-title', state.screen === 0);
  updateBackground();
  updateTopbar();
  updateAvatarVisibility();
  const app = document.getElementById('app');
  app.innerHTML = `<div class="screen" id="screenRoot">${SCREEN_RENDERERS[state.screen]()}</div>`;
  hoistScreenNav();
  if(SCREEN_WIRERS[state.screen]) SCREEN_WIRERS[state.screen]();
  if(sameScreen) window.scrollTo(0, scrollY); else window.scrollTo(0, 0);
  lastRenderedScreen = state.screen;
}

document.addEventListener('DOMContentLoaded', () => {
  state = freshState();
  document.getElementById('avatarBtn').addEventListener('click', toggleAvatarFact);
  render();
});

/* ============================================================
   SCREEN 0 — Title
   ============================================================ */
function screen0(){
  return `
  <div class="title-screen">
    <div class="title-plate">
      <div class="title-badge">Grade 8 · Nutrition Mission</div>
      <h1 class="title-main">Decode Your <span>Plate</span></h1>
      <p class="title-sub">Look beyond calories to discover what the food on your plate really does for your body.</p>
      <button class="btn btn-lg" onclick="startGame()">${ICONS.play} Start Mission</button>
    </div>
  </div>`;
}
function startGame(){ startTimer(); goTo(12); }

/* ============================================================
   SCREEN 1 — Introduction & invitation
   ============================================================ */
function screen1(){
  return `
  <div class="card center-col" style="max-width:760px;margin:0 auto;">
    <p class="subtitle" style="max-width:520px;">You three care about health. Today you'll use what you know about food and the body to change one real life — a parent's. Ready?</p>
    <div class="name-grid">
      ${[0,1,2].map(i => `
        <div class="name-field">
          <label>Player ${i+1}</label>
          <input type="text" id="nameInput${i}" placeholder="Type a name… (or skip)" value="${escapeHtml(state.players[i]||'')}" maxlength="18">
          <span class="name-check ${state.players[i] ? 'show' : ''}" id="nameCheck${i}">${ICONS.check}</span>
        </div>`).join('')}
    </div>
    <div class="btn-block-nav" style="width:100%;">
      <button class="btn btn-secondary" onclick="goTo(0)">← Back</button>
      <button class="btn btn-lg" id="beginBtn" ${state.players.some(p=>p.trim()) ? '' : 'disabled'} onclick="goTo(2)">Let's begin →</button>
    </div>
  </div>`;
}
function wireScreen1(){
  [0,1,2].forEach(i => {
    const input = document.getElementById('nameInput'+i);
    input.addEventListener('input', e => {
      state.players[i] = e.target.value;
      document.getElementById('nameCheck'+i).classList.toggle('show', !!e.target.value.trim());
      document.getElementById('beginBtn').toggleAttribute('disabled', !state.players.some(p=>p.trim()));
    });
  });
}

/* ============================================================
   SCREEN 2 — Calorie Guess Challenge (Appendix A1)
   ============================================================ */
function guessHeaderHtml(food, idx){
  return `
    <div class="food-card">
      <div class="food-emoji-badge">${food.img ? `<img src="${food.img}" alt="${escapeHtml(food.name)}">` : ICONS.leaf}</div>
      <div>
        <div class="food-name">${food.name}</div>
        <div class="food-portion">${food.portion}</div>
      </div>
      <div class="food-counter">Food<b>${idx+1}/10</b></div>
    </div>`;
}
function screen2(){
  const g = state.guess;
  if(g.phase === 'score') return renderGuessScore();
  const food = GUESS_FOODS[g.index];
  const revealed = g.phase === 'revealed';
  return `
  <div>
    ${instructionCard('Drag the slider to estimate each food’s calories, then lock your guess to reveal the actual value.')}
    <div class="guess-flip ${revealed ? 'is-flipped' : ''}" id="guessFlip">
      <div class="guess-flip-inner">
        <section class="guess-face guess-front card" id="guessFront" aria-label="Calorie guess" ${revealed ? 'aria-hidden="true"' : ''}>
          ${guessHeaderHtml(food, g.index)}
          <div class="slider-wrap">
            <div class="slider-readout"><span class="big-num" id="guessBigNum">${g.value}</span><span class="unit">kcal</span></div>
            <input type="range" class="guess-slider" id="guessSlider" min="0" max="900" step="5" value="${g.value}" ${revealed ? 'disabled' : ''}>
          </div>
          <div class="center-col"><button class="btn" id="lockBtn" onclick="lockGuess()" ${revealed ? 'disabled' : ''}>Lock guess</button></div>
        </section>
        <section class="guess-face guess-back card" id="guessBack" aria-label="Calorie result" ${revealed ? '' : 'aria-hidden="true"'}>
          ${revealed ? guessHeaderHtml(food, g.index) + renderGuessReveal(food, g.log[g.log.length-1]) : ''}
        </section>
      </div>
    </div>
    <div class="running-total">Running total error: ${state.guess.totalError} kcal</div>
    <div class="btn-block-nav" style="max-width:640px;margin:18px auto 0;">
      <button class="btn btn-secondary" onclick="goTo(13)">← Back</button>
      <div></div>
    </div>
  </div>`;
}
function renderGuessReveal(food, entry){
  const pct = entry.error / food.kcal;
  let fbClass = 'mid', fbText = "Recorded — you'll get sharper as we go.";
  if(pct <= 0.10){ fbClass = 'sharp'; fbText = "Sharp! That's a well-tuned gut instinct."; }
  else if(pct > 0.40){ fbClass = 'off'; fbText = "Way off — now you know, and that's the whole point."; }
  const isLast = state.guess.index === GUESS_FOODS.length - 1;
  return `
    <div class="reveal-row">
      <div class="reveal-tile guess"><div class="lbl">Your guess</div><div class="val">${entry.guess}</div></div>
      <div class="reveal-tile actual"><div class="lbl">Actual</div><div class="val">${food.kcal}</div></div>
      <div class="reveal-tile error"><div class="lbl">Off by</div><div class="val">${entry.error}</div></div>
    </div>
    <div class="feedback-line ${fbClass}">${fbText}</div>
    <div class="center-col" style="margin-top:18px;">
      <button class="btn" onclick="nextGuessFood()">${isLast ? 'See your score →' : 'Next food →'}</button>
    </div>`;
}
function wireScreen2(){
  const g = state.guess;
  if(g.phase !== 'guessing') return;
  const slider = document.getElementById('guessSlider');
  slider.addEventListener('input', e => {
    g.value = parseInt(e.target.value, 10);
    document.getElementById('guessBigNum').textContent = g.value;
  });
}
function lockGuess(){
  const g = state.guess;
  if(g.phase !== 'guessing') return;            // prevent duplicate submissions
  const food = GUESS_FOODS[g.index];
  const error = Math.abs(g.value - food.kcal);
  g.log.push({ foodId:food.id, guess:g.value, actual:food.kcal, error });
  g.totalError += error;
  g.phase = 'revealed';
  // Flip the same card in place — populate the back face, then rotate. No re-render, no scroll.
  const flip = document.getElementById('guessFlip');
  const front = document.getElementById('guessFront');
  const back = document.getElementById('guessBack');
  if(!flip || !back){ render(); return; }
  const lockBtn = document.getElementById('lockBtn');
  const slider = document.getElementById('guessSlider');
  if(lockBtn) lockBtn.disabled = true;
  if(slider) slider.disabled = true;
  back.innerHTML = guessHeaderHtml(food, g.index) + renderGuessReveal(food, g.log[g.log.length-1]);
  back.setAttribute('aria-hidden', 'false');
  if(front) front.setAttribute('aria-hidden', 'true');
  flip.classList.add('is-flipped');
  const nextBtn = back.querySelector('.btn');
  if(nextBtn){
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setTimeout(() => nextBtn.focus(), reduce ? 0 : 340);
  }
}
function nextGuessFood(){
  const g = state.guess;
  if(g.index >= GUESS_FOODS.length - 1){
    finalizeEyeScore();
    g.phase = 'score';         // show the final score screen before the next section
    render();
    return;
  }
  g.index++;
  g.value = 250;
  g.phase = 'guessing';
  render();
}
function finalizeEyeScore(){
  const err = state.guess.totalError;
  state.scores.eye = err <= 400 ? 20 : err <= 800 ? 15 : err <= 1300 ? 10 : 6;
}
/* Final score summary — computed from the recorded guesses. */
function guessScoreData(){
  const log = state.guess.log;
  let correct = 0, close = 0, accSum = 0, largest = { error:-1, name:'' };
  log.forEach(e => {
    const r = e.error / e.actual;
    if(r <= 0.10) correct++;
    else if(r <= 0.25) close++;
    accSum += Math.max(0, 1 - r);
    if(e.error > largest.error){ largest = { error:e.error, name:(GUESS_FOODS.find(f => f.id === e.foodId) || {}).name || '' }; }
  });
  const score = Math.round(100 * accSum / (log.length || 1));
  let title, feedback;
  if(score >= 72){ title = 'Calorie Spotter'; feedback = 'You estimated most foods accurately and noticed how portion size affects calories.'; }
  else if(score >= 45){ title = 'Close Observer'; feedback = 'Many of your guesses were close. A small change in quantity can still change the calorie value.'; }
  else { title = 'Keep Decoding'; feedback = 'Food appearance alone does not always reveal its calorie content.'; }
  return { score, correct, close, largest, total:log.length, title, feedback };
}
function renderGuessScore(){
  const d = guessScoreData();
  return `
  <div class="gs">
    <div class="gs-card card center-col">
      <div class="gs-badge">${d.title}</div>
      <div class="gs-score"><b>${d.score}</b><span>/ 100</span></div>
      <div class="gs-stats">
        <div class="gs-stat"><b>${d.correct}<i>/ ${d.total}</i></b><span>Accurate guesses</span></div>
        <div class="gs-stat"><b>${d.close}</b><span>Close guesses</span></div>
        <div class="gs-stat"><b>${d.largest.error}<i>kcal</i></b><span>Largest gap${d.largest.name ? ` · ${d.largest.name}` : ''}</span></div>
      </div>
      <p class="gs-fb">${d.feedback}</p>
      <button class="btn btn-lg" onclick="goTo(14)">Continue to Meal Comparison →</button>
    </div>
  </div>`;
}

/* ============================================================
   SCREEN 3 — Mission intro + role assignment
   ============================================================ */
function screen3(){
  const roleDefs = [
    { key:'muscle', name:'Muscle Lead', focus:'Protein needs, strength issues, muscle-building foods & workouts.' },
    { key:'bone', name:'Bone Lead', focus:'Calcium & Vitamin D, bone density, weight-bearing activity.' },
    { key:'heart', name:'Heart Lead', focus:'Blood pressure, cholesterol, blood sugar, cardio & heart-healthy foods.' },
  ];
  const takenNames = Object.values(state.roles).filter(Boolean);
  const allTaken = ['muscle','bone','heart'].every(k => state.roles[k]);
  return `
  <div>
    <div class="card mission-brief" style="max-width:820px;margin:0 auto 26px;">
      <h2 style="font-size:24px;">One of your parents — age 44 — just got a full-body checkup back.</h2>
      <p class="subtitle">The results aren't good, but almost everything is reversible. Your team is going to build the plan.</p>
    </div>
    <div class="grid-3">
      ${roleDefs.map(r => `
        <div class="role-card ${state.roles[r.key] ? 'taken' : ''}">
          <div class="role-icon-lg">${ICONS[r.key]}</div>
          <h3>${r.name}</h3>
          <div class="role-focus">${r.focus}</div>
          <div class="player-pick-row">
            ${[0,1,2].map(i => {
              const name = playerLabel(i);
              const chosenHere = state.roles[r.key] === name;
              const takenElsewhere = takenNames.includes(name) && !chosenHere;
              return `<button class="player-pick ${chosenHere ? 'chosen' : ''}" ${takenElsewhere ? 'disabled' : ''} onclick="pickRole('${r.key}', ${i})">${escapeHtml(name)}</button>`;
            }).join('')}
          </div>
        </div>`).join('')}
    </div>
    <div class="center-col" style="margin-top:28px;">
      <button class="btn btn-lg" ${allTaken ? '' : 'disabled'} onclick="goTo(4)">Begin mission →</button>
    </div>
  </div>`;
}
function pickRole(roleKey, playerIdx){
  const name = playerLabel(playerIdx);
  if(state.roles[roleKey] === name){ state.roles[roleKey] = ''; render(); return; }
  Object.keys(state.roles).forEach(k => { if(state.roles[k] === name) state.roles[k] = ''; });
  state.roles[roleKey] = name;
  render();
}

/* ============================================================
   SCREEN 4 — The report: 3 categories + body diagrams
   ============================================================ */
function screen4(){
  if(state.report.openCategory) return renderReportDetail(state.report.openCategory);
  const cats = ['muscle','bone','heart'];
  const allViewed = cats.every(k => state.report.viewed[k]);
  return `
  <div>
    <div class="center-col" style="margin-bottom:24px;">
      <p class="subtitle">Open each category to see the findings on a body diagram.</p>
    </div>
    <div class="grid-3">
      ${cats.map(k => {
        const r = REPORT[k];
        const v = SYSTEM_VISUALS[k];
        return `
        <div class="report-tile sys-tile ${state.report.viewed[k] ? 'viewed' : ''}" style="background-image:${v.wash}, url('${v.img}');" onclick="openReportCategory('${k}')">
          <span class="check-badge">${ICONS.check}</span>
          <div class="role-icon-lg frosted">${ICONS[k]}</div>
          <h3>${r.label}</h3>
          <div class="status-pill">Needs attention</div>
        </div>`;
      }).join('')}
    </div>
    <div class="btn-block-nav">
      <button class="btn btn-secondary" onclick="goTo(14)">← Back</button>
      <button class="btn btn-lg" ${allViewed ? '' : 'disabled'} onclick="goTo(5)">Continue →</button>
    </div>
  </div>`;
}
function openReportCategory(k){ state.report.openCategory = k; state.report.viewed[k] = true; render(); }
function closeReportCategory(){ state.report.openCategory = null; render(); }
function renderReportDetail(k){
  const r = REPORT[k];
  const v = SYSTEM_VISUALS[k];
  const activeFindingId = state.report.activeFinding[k];
  const findingByRegion = REGION_TO_FINDING[k];
  const glowDots = Object.keys(findingByRegion).map(region => {
    const findingId = findingByRegion[region];
    const finding = r.findings.find(f => f.id === findingId);
    const points = REGION_HOTSPOTS[k][region] || [];
    const isActive = activeFindingId === findingId;
    return points.map(p => `<div class="body-glow ${finding.status} ${isActive ? 'active' : ''}" style="left:${p.x}%;top:${p.y}%" data-finding="${findingId}" title="${escapeHtml(finding.title)}"></div>`).join('');
  }).join('');
  return `
  <div>
    <div class="body-detail">
      <div class="body-gif-wrap sys-${k}">
        <img src="${v.img}" alt="${r.label} system" class="body-gif-img">
        ${glowDots}
      </div>
      <div class="finding-list">
        ${r.findings.map(f => `
          <div class="finding-item ${f.status} ${activeFindingId === f.id ? 'active' : ''}" onclick="toggleFinding('${k}','${f.id}')">
            <span class="f-title">${f.title}</span><span class="f-status">${f.status === 'red' ? 'Flagged' : 'Caution'}</span>
            <div class="f-detail">${f.meaning}</div>
          </div>`).join('')}
      </div>
    </div>
    <div class="btn-block-nav">
      <button class="btn btn-secondary" onclick="closeReportCategory()">← Back to categories</button>
    </div>
  </div>`;
}
function toggleFinding(k, findingId){
  state.report.activeFinding[k] = state.report.activeFinding[k] === findingId ? null : findingId;
  render();
}
function wireScreen4(){
  const k = state.report.openCategory;
  if(!k) return;
  $all('.body-gif-wrap .body-glow').forEach(dot => {
    const findingId = dot.getAttribute('data-finding');
    if(findingId) dot.addEventListener('click', () => toggleFinding(k, findingId));
  });
}

/* ============================================================
   SCREEN 5 — Study the issues + long-term effects
   ============================================================ */
function screen5(){
  const cats = ['muscle','bone','heart'];
  const allStudied = cats.every(k => state.study.viewed[k]);
  return `
  <div>
    ${cats.map(k => renderAccordion(k)).join('')}
    <div class="btn-block-nav">
      <button class="btn btn-secondary" onclick="goTo(4)">← Back</button>
      <button class="btn btn-lg" ${allStudied ? '' : 'disabled'} onclick="goTo(6)">Continue →</button>
    </div>
  </div>`;
}
function renderAccordion(k){
  const r = REPORT[k];
  const open = state.study.expanded[k];
  const cq = r.check;
  const picked = state.study.picked[k];
  let feedback = '';
  if(picked !== null && picked !== undefined){
    feedback = picked === cq.correct
      ? `<div class="metric-hint" style="color:var(--good);font-weight:700;">Good instinct — that lines up with the flagged long-term risk above.</div>`
      : `<div class="metric-hint" style="color:var(--warn);font-weight:700;">Worth a re-read — check the long-term effects above again.</div>`;
  }
  return `
  <div class="accordion ${open ? 'open' : ''}">
    <div class="accordion-head" onclick="toggleStudy('${k}')">
      <div class="role-icon-lg">${ICONS[k]}</div>
      <h3>${r.label} — ${r.role}</h3>
      <span class="chev">${ICONS.chevron}</span>
    </div>
    <div class="accordion-body">
      ${r.findings.map(f => `
        <div class="study-finding">
          <div class="sf-title">${f.title}</div>
          <div class="study-block">
            <div><div class="lbl">What it means</div><p>${f.meaning}</p></div>
            <div><div class="lbl warn">If nothing changes… (10–20 yrs)</div><p>${f.longterm}</p></div>
          </div>
        </div>`).join('')}
      <div class="study-finding">
        <div class="check-question">
          <div class="sf-title">${cq.question}</div>
          ${cq.options.map((opt,i) => `<button class="cq-opt ${picked===i?'picked':''}" onclick="pickStudyAnswer('${k}',${i})">${opt}</button>`).join('')}
          ${feedback}
        </div>
      </div>
    </div>
  </div>`;
}
function toggleStudy(k){
  state.study.expanded[k] = !state.study.expanded[k];
  if(state.study.expanded[k]) state.study.viewed[k] = true;
  render();
}
function pickStudyAnswer(k, i){ state.study.picked[k] = i; render(); }

/* ============================================================
   SCREEN 6 — Lifestyle intake
   ============================================================ */
function screen6(){
  const step = state.intake.substep;
  return `
  <div>
    <div class="substep-checklist">
      ${renderSubstepChip('a','Body metrics', step)}
      ${renderSubstepChip('b','Activity level', step)}
      ${renderSubstepChip('c','A day on the plate', step)}
    </div>
    <div class="card">
      ${step === 'a' ? renderIntakeMetrics() : step === 'b' ? renderIntakeActivity() : renderIntakePlate()}
    </div>
    <div class="btn-block-nav">
      <button class="btn btn-secondary" onclick="${step === 'a' ? 'goTo(14)' : 'prevIntakeStep()'}">← Back</button>
      ${step !== 'c'
        ? `<button class="btn" onclick="nextIntakeStep()">Next →</button>`
        : `<button class="btn btn-lg" id="analyseBtn" ${canAnalyse() ? '' : 'disabled'} onclick="goTo(7)">Analyse →</button>`}
    </div>
  </div>`;
}
function renderSubstepChip(key, label, current){
  const order = ['a','b','c'];
  const done = order.indexOf(key) < order.indexOf(current);
  return `<div class="substep-chip ${current===key?'active':''} ${done?'done':''}"><span class="num">${done?'✓':order.indexOf(key)+1}</span>${label}</div>`;
}
function nextIntakeStep(){ state.intake.substep = state.intake.substep === 'a' ? 'b' : 'c'; render(); }
function prevIntakeStep(){ state.intake.substep = state.intake.substep === 'c' ? 'b' : 'a'; render(); }

function renderIntakeMetrics(){
  const p = state.parent;
  return `
  <div class="metric-grid">
    ${metricStepper('weightKg','Weight (kg)', p.weightKg, 1, 40, 150)}
    ${metricStepper('heightCm','Height (cm)', p.heightCm, 1, 130, 210)}
    ${metricStepper('age','Age (yrs)', p.age, 1, 10, 80)}
    <div class="metric-stepper">
      <div class="lbl">Sex</div>
      <div class="sex-toggle">
        <button class="${p.sex==='male'?'active':''}" onclick="setSex('male')">Male</button>
        <button class="${p.sex==='female'?'active':''}" onclick="setSex('female')">Female</button>
      </div>
    </div>
  </div>`;
}
function metricStepper(field, label, val, step, min, max){
  return `
  <div class="metric-stepper">
    <div class="lbl">${label}</div>
    <div class="stepper-row">
      <button class="stepper-btn" onclick="adjustMetric('${field}',${-step},${min},${max})">−</button>
      <div class="stepper-val">${val}</div>
      <button class="stepper-btn" onclick="adjustMetric('${field}',${step},${min},${max})">+</button>
    </div>
  </div>`;
}
function adjustMetric(field, delta, min, max){
  state.parent[field] = clamp(state.parent[field] + delta, min, max);
  render();
}
function setSex(s){ state.parent.sex = s; render(); }

function renderIntakeActivity(){
  const p = state.parent;
  const idx = ACTIVITY_LEVELS.indexOf(p.activity);
  return `
  <div>
    <div class="lbl" style="font-size:12px;font-weight:800;text-transform:uppercase;color:var(--muted);">Activity level</div>
    <input type="range" class="guess-slider" id="activitySlider" min="0" max="3" step="1" value="${idx}" style="margin-top:14px;">
    <div class="activity-slider-track" id="activityTrack">
      ${ACTIVITY_LEVELS.map((a,i) => `<span class="${i===idx?'active':''}">${ACTIVITY_LABELS[a]}</span>`).join('')}
    </div>
    <div class="lbl" style="font-size:12px;font-weight:800;text-transform:uppercase;color:var(--muted);margin-top:24px;">Current strength training</div>
    <div class="strength-freq-row">
      <button class="${p.strengthFreq==='none'?'active':''}" onclick="setStrengthFreq('none')">None</button>
      <button class="${p.strengthFreq==='1x'?'active':''}" onclick="setStrengthFreq('1x')">1× / week</button>
      <button class="${p.strengthFreq==='2x'?'active':''}" onclick="setStrengthFreq('2x')">2×+ / week</button>
    </div>
  </div>`;
}
function setStrengthFreq(v){ state.parent.strengthFreq = v; render(); }

function renderIntakePlate(){
  const plate = state.parent.plate;
  const trayFoods = FOODS.filter(f => !plate.includes(f.id));
  const totals = sumFoodTags(plate, ['kcal','protein']);
  return `
  <div class="plate-layout">
    <div>
      <div class="lbl" style="font-size:12px;font-weight:800;text-transform:uppercase;color:var(--muted);margin-bottom:10px;">Food tray — drag a typical day onto the plate</div>
      <div class="food-tray" id="foodTray">
        ${trayFoods.map(f => foodChipHtml(f)).join('') || '<div class="drop-zone-empty">Tray empty</div>'}
      </div>
    </div>
    <div>
      <div class="lbl" style="font-size:12px;font-weight:800;text-transform:uppercase;color:var(--muted);margin-bottom:10px;">Daily Plate</div>
      <div class="drop-zone" id="plateDropZone">
        ${plate.length ? plate.map(id => foodChipHtml(FOOD_BY_ID[id])).join('') : '<div class="drop-zone-empty">Drag foods here to build a typical day</div>'}
      </div>
      <div class="plate-readout">
        <div class="ro-tile"><b>${Math.round(totals.kcal)}</b><span>kcal</span></div>
        <div class="ro-tile"><b>${Math.round(totals.protein)}g</b><span>protein</span></div>
        <div class="ro-tile"><b>${plate.length}</b><span>items</span></div>
      </div>
    </div>
  </div>`;
}
function canAnalyse(){ return state.parent.plate.length >= 5; }
function wireScreen6(){
  if(state.intake.substep === 'b'){
    const slider = document.getElementById('activitySlider');
    if(slider){
      slider.addEventListener('input', e => {
        const idx = parseInt(e.target.value, 10);
        state.parent.activity = ACTIVITY_LEVELS[idx];
        $all('#activityTrack span').forEach((el,i) => el.classList.toggle('active', i === idx));
      });
    }
  }
  if(state.intake.substep === 'c'){
    const tray = document.getElementById('foodTray');
    const zone = document.getElementById('plateDropZone');
    makeDraggable(tray, 'food');
    makeDraggable(zone, 'food');
    $all('.food-chip', zone).forEach(chip => chip.addEventListener('click', () => removeFromPlate(chip.dataset.food)));
    wireDropZone(zone, id => { if(!state.parent.plate.includes(id)){ state.parent.plate.push(id); render(); } });
    wireDropZone(tray, id => { if(state.parent.plate.includes(id)) removeFromPlate(id); });
  }
}
function removeFromPlate(id){ state.parent.plate = state.parent.plate.filter(x => x !== id); render(); }

/* ============================================================
   SCREEN 7 — Set goal → calorie needs → healthy sources
   ============================================================ */
function screen7(){
  return state.sourcing.phase === 'goal' ? renderGoalPick() : renderSourcingGame();
}
function renderGoalPick(){
  return `
  <div>
    <div class="grid-3">
      ${GOALS.map(g => `
        <div class="goal-card ${state.goal===g.key?'selected':''}" onclick="pickGoal('${g.key}')">
          <h3>${g.name}</h3>
          <p>${g.desc}</p>
          <div class="goal-trade">${g.trade}</div>
        </div>`).join('')}
    </div>
    <div class="btn-block-nav">
      <button class="btn btn-secondary" onclick="goTo(6)">← Back</button>
      <button class="btn btn-lg" ${state.goal ? '' : 'disabled'} onclick="enterSourcing()">Continue →</button>
    </div>
  </div>`;
}
function pickGoal(key){ state.goal = key; render(); }
function enterSourcing(){ state.sourcing.phase = 'sourcing'; render(); }
function backToGoal(){ state.sourcing.phase = 'goal'; render(); }

function renderSourcingGame(){
  const budget = calcCalorieTarget();
  const proteinTarget = calcProteinTarget();
  const b = state.sourcing.baskets;
  const allUsed = [...b.muscle, ...b.bone, ...b.heart];
  const tray = FOODS.filter(f => !allUsed.includes(f.id));
  const muscleProtein = sumFoodTags(b.muscle, ['protein']).protein;
  const boneTotals = sumFoodTags(b.bone, ['calcium','vitD']);
  const heartFibre = sumFoodTags(b.heart, ['fibre']).fibre;
  const totalKcal = sumFoodTags(allUsed, ['kcal']).kcal;
  const totalSodium = sumFoodTags(allUsed, ['sodium']).sodium;
  const totalSugar = sumFoodTags(allUsed, ['sugar']).sugar;
  const kcalPct = clamp(totalKcal / budget, 0, 1.4);
  const kcalOver = Math.abs(totalKcal - budget) > budget * 0.10;
  const capsOver = totalSodium > SODIUM_CAP || totalSugar > SUGAR_CAP;
  const targetsMet = muscleProtein >= proteinTarget && boneTotals.calcium >= CALCIUM_TARGET && boneTotals.vitD >= VITD_TARGET && heartFibre >= FIBRE_TARGET;
  const canLock = targetsMet && !kcalOver;

  return `
  <div>
    <div class="budget-bar">
      <div><div class="bb-lbl">Daily Budget</div><div class="bb-num">${budget} kcal</div></div>
      <div class="budget-meter"><div class="budget-meter-fill ${kcalOver?'over':''}" style="width:${clamp(kcalPct*100,0,100)}%"></div></div>
      <div><div class="bb-lbl">So Far</div><div class="bb-num">${Math.round(totalKcal)}</div></div>
    </div>
    <div class="basket-grid">
      ${basketHtml('muscle','Muscle', proteinTarget, muscleProtein, 'Protein', 'g', null, null)}
      ${basketHtml('bone','Bone', null, null, null, null, boneTotals, null)}
      ${basketHtml('heart','Heart', FIBRE_TARGET, heartFibre, 'Fibre', 'g', null, {sodium:totalSodium, sugar:totalSugar, capsOver})}
    </div>
    <div>
      <div class="lbl" style="font-size:12px;font-weight:800;text-transform:uppercase;color:var(--muted);margin-bottom:10px;">Food tray</div>
      <div class="food-tray" id="sourceTray">${tray.map(f => foodChipHtml(f)).join('') || '<div class="drop-zone-empty">Tray empty</div>'}</div>
    </div>
    <div class="btn-row" style="justify-content:center;margin-top:20px;">
      <button class="btn btn-secondary btn-sm hint-btn" onclick="giveSourcingHint()">${ICONS.bulb} Hint</button>
    </div>
    <div class="btn-block-nav">
      <button class="btn btn-secondary" onclick="backToGoal()">← Back</button>
      <button class="btn btn-lg" ${canLock ? '' : 'disabled'} onclick="lockDiet()">Lock the diet →</button>
    </div>
  </div>`;
}
function basketRow(label, current, target, unit){
  const pct = target ? clamp((current/target)*100, 0, 100) : 0;
  return `<div class="bp-row"><span>${label}</span><div class="bp-track"><div class="bp-fill" style="width:${pct}%"></div></div><span>${Math.round(current)}/${target}${unit}</span></div>`;
}
function basketHtml(key, label, target, current, rowLabel, unit, boneTotals, heartCaps){
  let rows = '';
  if(key === 'bone' && boneTotals){
    rows += basketRow('Calcium', boneTotals.calcium, CALCIUM_TARGET, 'mg');
    rows += basketRow('Vitamin D', boneTotals.vitD, VITD_TARGET, 'IU');
  } else {
    rows += basketRow(rowLabel, current, target, unit);
  }
  if(key === 'heart' && heartCaps){
    rows += `<div class="bp-row"><span>Sodium / sugar caps</span><span style="color:${heartCaps.capsOver ? 'var(--bad)' : 'var(--good)'};font-weight:800;">${heartCaps.capsOver ? 'Over cap' : 'Within caps'}</span></div>`;
  }
  const owner = state.roles[key] || REPORT[key].role;
  return `
  <div class="basket">
    <div class="basket-head"><div class="role-icon-lg">${ICONS[key]}</div><h4>${label}</h4><span class="basket-owner">${escapeHtml(owner)}</span></div>
    <div class="basket-progress">${rows}</div>
    <div class="basket-drop" id="basket-${key}" data-basket="${key}">
      ${state.sourcing.baskets[key].map(id => foodChipHtml(FOOD_BY_ID[id])).join('')}
    </div>
  </div>`;
}
function isFoodInAnyBasket(id){
  const b = state.sourcing.baskets;
  return b.muscle.includes(id) || b.bone.includes(id) || b.heart.includes(id);
}
function removeFromBasket(k, id){ state.sourcing.baskets[k] = state.sourcing.baskets[k].filter(x => x !== id); render(); }
function wireScreen7(){
  if(state.sourcing.phase !== 'sourcing') return;
  makeDraggable(document.getElementById('sourceTray'), 'food');
  ['muscle','bone','heart'].forEach(k => {
    const el = document.getElementById('basket-'+k);
    makeDraggable(el, 'food');
    $all('.food-chip', el).forEach(chip => chip.addEventListener('click', () => removeFromBasket(k, chip.dataset.food)));
    wireDropZone(el, id => {
      if(isFoodInAnyBasket(id)) return;
      state.sourcing.baskets[k].push(id);
      render();
    });
  });
  wireDropZone(document.getElementById('sourceTray'), id => {
    ['muscle','bone','heart'].forEach(k => { state.sourcing.baskets[k] = state.sourcing.baskets[k].filter(x => x !== id); });
    render();
  });
}
function giveSourcingHint(){
  const proteinTarget = calcProteinTarget();
  const b = state.sourcing.baskets;
  const allUsed = [...b.muscle, ...b.bone, ...b.heart];
  const muscleProtein = sumFoodTags(b.muscle, ['protein']).protein;
  const boneTotals = sumFoodTags(b.bone, ['calcium','vitD']);
  const heartFibre = sumFoodTags(b.heart, ['fibre']).fibre;
  const ratios = {
    muscle: muscleProtein / proteinTarget,
    bone: Math.min(boneTotals.calcium / CALCIUM_TARGET, boneTotals.vitD / VITD_TARGET),
    heart: heartFibre / FIBRE_TARGET,
  };
  const weakest = Object.keys(ratios).reduce((a,c) => ratios[a] <= ratios[c] ? a : c);
  const sortKey = weakest === 'muscle' ? 'protein' : weakest === 'bone' ? 'calcium' : 'fibre';
  const candidates = FOODS.filter(f => f.groups.includes(weakest) && !allUsed.includes(f.id)).sort((a,b) => b[sortKey]-a[sortKey]);
  const pick = candidates[0];
  showAvatarMessage(pick
    ? `Try dragging "${pick.name}" into the ${REPORT[weakest].label} basket — it's the biggest lever right now.`
    : `You're close! Check the calorie budget meter before locking it in.`);
}
function lockDiet(){
  const b = state.sourcing.baskets;
  const allUsed = [...b.muscle, ...b.bone, ...b.heart];
  const totalSodium = sumFoodTags(allUsed, ['sodium']).sodium;
  const totalSugar = sumFoodTags(allUsed, ['sugar']).sugar;
  const capsOk = totalSodium <= SODIUM_CAP && totalSugar <= SUGAR_CAP;
  state.scores.nutrition = capsOk ? 25 : 18;
  state.sourcing.locked = true;
  goTo(8);
}

/* ============================================================
   SCREEN 8 — Build the activity plan
   ============================================================ */
function screen8(){
  const plan = state.activityPlan;
  const coverage = computeCoverage();
  const burn = computeWeeklyBurn();
  const fitGood = netLooksRight(burn);
  const fitLabel = state.goal === 'fatloss'
    ? (fitGood ? 'On track for fat loss' : (burn < 700 ? 'Add more sessions' : 'A bit much — ease back'))
    : (fitGood ? 'Good for maintenance' : (burn < 200 ? 'Add a little more' : 'Trim it back a touch'));
  return `
  <div>
    <div class="activity-palette" id="activityPalette">
      ${ACTIVITY_BLOCKS.map(a => activityBlockHtml(a)).join('')}
    </div>
    <div class="week-grid">
      ${WEEK_DAYS.map(day => `
        <div class="day-col">
          <h5>${day}</h5>
          <div class="day-drop" id="day-${day}" data-day="${day}">
            ${plan[day].map((blockId,idx) => dayBlockHtml(day, blockId, idx)).join('')}
          </div>
        </div>`).join('')}
    </div>
    <div class="plan-stats">
      <div class="stat-tile ${coverage.allHit ? 'good' : ''}">
        <b>${coverage.hitCount}/3</b><span>Systems covered 2×/wk</span>
        <div class="coverage-row">
          ${['muscle','bone','heart'].map(k => `<div class="coverage-pip ${coverage[k]?'hit':''}">${ICONS[k]}</div>`).join('')}
        </div>
      </div>
      <div class="stat-tile"><b>${Math.round(burn)}</b><span>kcal burned / week</span></div>
      <div class="stat-tile ${fitGood ? 'good' : 'bad'}"><b>${fitGood ? '✓' : '!'}</b><span>${fitLabel}</span></div>
    </div>
    <div class="btn-block-nav">
      <button class="btn btn-secondary" onclick="goTo(7)">← Back</button>
      <button class="btn btn-lg" onclick="finalizeActivityAndContinue()">Continue →</button>
    </div>
  </div>`;
}
function activityBlockHtml(a){
  return `<div class="activity-block ab-${a.system}" draggable="true" data-block="${a.id}">
    <div class="ab-icon">${ICONS[a.icon]}</div>
    <div><div class="ab-name">${a.name}</div><div class="ab-meta">${a.minutes>0 ? a.minutes+' min · ' : ''}${a.kcal} kcal</div></div>
  </div>`;
}
function dayBlockHtml(day, blockId, idx){
  const a = ACTIVITY_BY_ID[blockId];
  return `<div class="activity-block ab-${a.system}">
    <div class="ab-icon">${ICONS[a.icon]}</div>
    <div><div class="ab-name">${a.name}</div><div class="ab-meta">${a.kcal} kcal</div></div>
    <span class="rm-x" onclick="removeActivity('${day}',${idx})">✕</span>
  </div>`;
}
function computeCoverage(){
  const counts = { muscle:0, bone:0, heart:0 };
  WEEK_DAYS.forEach(day => state.activityPlan[day].forEach(id => {
    const sys = ACTIVITY_BY_ID[id].system;
    if(counts[sys] !== undefined) counts[sys]++;
  }));
  const result = { muscle: counts.muscle>=2, bone: counts.bone>=2, heart: counts.heart>=2 };
  result.hitCount = [result.muscle, result.bone, result.heart].filter(Boolean).length;
  result.allHit = result.hitCount === 3;
  return result;
}
function computeWeeklyBurn(){
  let sum = 0;
  WEEK_DAYS.forEach(day => state.activityPlan[day].forEach(id => sum += ACTIVITY_BY_ID[id].kcal));
  return sum;
}
function netLooksRight(weeklyBurn){
  return state.goal === 'fatloss' ? (weeklyBurn >= 700 && weeklyBurn <= 3000) : (weeklyBurn >= 200 && weeklyBurn <= 2200);
}
function removeActivity(day, idx){ state.activityPlan[day].splice(idx,1); render(); }
function finalizeActivityAndContinue(){
  const coverage = computeCoverage();
  const burn = computeWeeklyBurn();
  const coveragePts = Math.round(10 * coverage.hitCount / 3);
  const deficitPts = netLooksRight(burn) ? 10 : 4;
  state.scores.activity = coveragePts + deficitPts;
  goTo(9);
}
function wireScreen8(){
  makeDraggable(document.getElementById('activityPalette'), 'block');
  WEEK_DAYS.forEach(day => {
    wireDropZone(document.getElementById('day-'+day), blockId => {
      if(ACTIVITY_BY_ID[blockId]){ state.activityPlan[day].push(blockId); render(); }
    });
  });
}

/* ============================================================
   SCREEN 9 — Choose metrics to track + visualisations
   ============================================================ */
function screen9(){
  const selectedCount = Object.keys(state.dashboard).length;
  const canContinue = selectedCount >= 4;
  return `
  <div>
    <div class="center-col" style="margin-bottom:18px;">
      <p class="subtitle">Pick at least 4 metrics and choose how each should be visualised.</p>
    </div>
    <div class="metric-picker-grid">
      ${DASHBOARD_METRICS.map(m => metricPickCardHtml(m)).join('')}
    </div>
    ${selectedCount > 0 ? `
    <div class="dashboard-preview">
      <div class="eyebrow" style="margin-bottom:14px;">Live preview</div>
      <div class="dash-grid">
        ${DASHBOARD_METRICS.filter(m => state.dashboard[m.id]).map(m => `
          <div class="dash-card"><h5>${m.label}</h5><div style="height:160px;position:relative;"><canvas id="chart-${m.id}"></canvas></div></div>`).join('')}
      </div>
    </div>` : ''}
    <div class="btn-block-nav">
      <button class="btn btn-secondary" onclick="goTo(8)">← Back</button>
      <button class="btn btn-lg" ${canContinue ? '' : 'disabled'} onclick="finalizeInsightAndContinue()">Continue →</button>
    </div>
  </div>`;
}
function metricPickCardHtml(m){
  const selected = m.id in state.dashboard;
  const chartType = state.dashboard[m.id];
  let hint = '';
  if(selected){
    hint = chartType === m.recommend
      ? `Good fit — a ${chartType} chart suits ${m.label.toLowerCase()} well.`
      : `Worth a rethink — ${m.label.toLowerCase()} is usually clearer as a ${m.recommend} chart.`;
  }
  return `
  <div class="metric-pick-card ${selected ? 'selected' : ''}">
    <div class="metric-pick-head">
      <span class="chk ${selected?'checked':''}" onclick="toggleMetric('${m.id}')">${selected ? ICONS.check : ''}</span>
      <b>${m.label}</b>
    </div>
    ${selected ? `
    <div class="chart-type-row">
      <button class="${chartType==='line'?'active':''}" onclick="setMetricChart('${m.id}','line')">Line</button>
      <button class="${chartType==='bar'?'active':''}" onclick="setMetricChart('${m.id}','bar')">Bar</button>
    </div>
    <div class="metric-hint">${hint}</div>` : ''}
  </div>`;
}
function toggleMetric(id){
  if(state.dashboard[id]) delete state.dashboard[id];
  else { const m = DASHBOARD_METRICS.find(x => x.id === id); state.dashboard[id] = m.recommend; }
  render();
}
function setMetricChart(id, type){ state.dashboard[id] = type; render(); }
function finalizeInsightAndContinue(){
  const entries = Object.entries(state.dashboard);
  const sensible = entries.filter(([id,type]) => DASHBOARD_METRICS.find(m => m.id === id).recommend === type).length;
  state.scores.insight = Math.min(15, Math.round(15 * sensible / Math.max(4, entries.length)));
  goTo(10);
}
let chartInstances = {};
function wireScreen9(){
  Object.values(chartInstances).forEach(c => c.destroy());
  chartInstances = {};
  Object.entries(state.dashboard).forEach(([id,type]) => {
    const m = DASHBOARD_METRICS.find(x => x.id === id);
    const ctx = document.getElementById('chart-'+id);
    if(!ctx) return;
    chartInstances[id] = new Chart(ctx, {
      type: type,
      data: {
        labels: ['Wk1','Wk2','Wk3','Wk4','Wk5','Wk6','Wk7'],
        datasets: [{ label:m.label, data:m.sample, borderColor:'#2E8B7F', backgroundColor: type==='bar' ? 'rgba(46,139,127,.55)' : 'rgba(46,139,127,.15)', tension:.35, fill: type==='line' }]
      },
      options: { responsive:true, maintainAspectRatio:false, plugins:{ legend:{ display:false } }, scales:{ y:{ beginAtZero:false } } }
    });
  });
}

/* ============================================================
   SCREEN 10 — The conversation
   ============================================================ */
function screen10(){
  const c = state.convo;
  return `
  <div>
    <div class="openness-meter-wrap" style="max-width:640px;margin:0 auto 20px;">
      <div class="openness-label"><span>Parent's openness</span><span>${Math.round(c.openness)}/100</span></div>
      <div class="openness-track"><div class="openness-fill" style="width:${clamp(c.openness,0,100)}%"></div></div>
    </div>
    ${renderConvoBeat()}
    <div class="assist-row">
      ${['muscle','bone','heart'].map(k => `
        <button class="assist-btn" ${c.assistUsed[k] ? 'disabled' : ''} onclick="useAssist('${k}')">
          <span class="role-icon">${ICONS[k]}</span> ${REPORT[k].role} assist
        </button>`).join('')}
    </div>
    <div class="btn-block-nav" style="max-width:640px;margin:18px auto 0;">
      <button class="btn btn-secondary" onclick="goTo(9)">← Back</button>
      <div></div>
    </div>
  </div>`;
}
function renderConvoBeat(){
  const c = state.convo;
  if(c.beat < CONVERSATION.length){
    const beat = CONVERSATION[c.beat];
    return `
    <div class="parent-bubble"><div class="p-label">Parent says</div><div class="p-line">"${beat.parent}"</div></div>
    <div class="response-choices">
      ${beat.choices.map((ch,i) => `<button class="response-choice" onclick="pickResponse(${i})">${ch.text}</button>`).join('')}
    </div>`;
  }
  if(c.turnState === 'retry'){
    return `
    <div class="parent-bubble"><div class="p-label">One more try</div><div class="p-line">${CONVERSATION_TURN.retryPrompt}</div></div>
    <div class="response-choices">
      <button class="response-choice" onclick="playRetryLine()">${CONVERSATION_TURN.retry.text}</button>
    </div>`;
  }
  const line = c.retryUsed ? CONVERSATION_TURN.successAfterRetry : CONVERSATION_TURN.success;
  return `
    <div class="parent-bubble"><div class="p-label">Parent says</div><div class="p-line">"${line}"</div></div>
    <div class="center-col"><button class="btn btn-lg" onclick="finishConversation()">Continue →</button></div>`;
}
function pickResponse(choiceIdx){
  const c = state.convo;
  const beat = CONVERSATION[c.beat];
  const choice = beat.choices[choiceIdx];
  c.openness = clamp(c.openness + choice.delta, 0, 100);
  c.log.push({ beat:c.beat, type:choice.type, delta:choice.delta });
  c.beat++;
  if(c.beat >= CONVERSATION.length) c.turnState = c.openness >= 65 ? 'resolvingSuccess' : 'retry';
  render();
}
function playRetryLine(){
  const c = state.convo;
  c.openness = clamp(c.openness + CONVERSATION_TURN.retry.delta, 0, 100);
  c.retryUsed = true;
  c.turnState = 'resolvingSuccess';
  render();
}
function useAssist(k){
  const c = state.convo;
  if(c.assistUsed[k]) return;
  c.assistUsed[k] = true;
  c.openness = clamp(c.openness + 8, 0, 100);
  render();
  showAvatarMessage(ASSIST_LINES[k]);
}
function finishConversation(){
  const c = state.convo;
  state.scores.persuasion = c.openness >= 80 ? 20 : c.openness >= 65 ? 15 : c.openness >= 50 ? 10 : 6;
  goTo(11);
}

/* ============================================================
   SCREEN 11 — Wrap-up & score
   ============================================================ */
function screen11(){
  stopTimer();
  const s = state.scores;
  const total = s.eye + s.nutrition + s.activity + s.insight + s.persuasion;
  const band = total >= 80 ? { cls:'band-gold', label:'Gold' } : total >= 60 ? { cls:'band-silver', label:'Silver' } : { cls:'band-rising', label:'Rising' };
  const circumference = 2 * Math.PI * 80;
  const offset = circumference * (1 - clamp(total,0,100) / 100);
  const goalName = (GOALS.find(g => g.key === state.goal) || {}).name || 'personalised';
  return `
  <div class="card card-dark" style="max-width:900px;margin:0 auto;">
    <div class="score-hero">
      <div class="score-ring">
        <svg width="190" height="190" viewBox="0 0 190 190">
          <defs><linearGradient id="scoreGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#7FD8C4"/><stop offset="100%" stop-color="#1F7A6D"/>
          </linearGradient></defs>
          <circle class="track" cx="95" cy="95" r="80" fill="none" stroke-width="14"/>
          <circle class="fill" cx="95" cy="95" r="80" fill="none" stroke-width="14" stroke-dasharray="${circumference}" stroke-dashoffset="${offset}"/>
        </svg>
        <div class="score-ring-num"><b>${total}</b><span>/ 100</span></div>
      </div>
      <div class="band-tag ${band.cls}">${band.label}</div>
    </div>
    <div class="score-breakdown">
      <div class="score-item"><b>${s.eye}</b><span>Eye score</span></div>
      <div class="score-item"><b>${s.nutrition}</b><span>Nutrition</span></div>
      <div class="score-item"><b>${s.activity}</b><span>Activity</span></div>
      <div class="score-item"><b>${s.insight}</b><span>Insight</span></div>
      <div class="score-item"><b>${s.persuasion}</b><span>Persuasion</span></div>
    </div>
    <div class="roster-row">
      ${[0,1,2].map(i => {
        const name = playerLabel(i);
        const roleKey = Object.keys(state.roles).find(k => state.roles[k] === name);
        return `<div class="roster-card"><b>${escapeHtml(name)}</b><span>${roleKey ? REPORT[roleKey].role : 'Teammate'}</span></div>`;
      }).join('')}
    </div>
    <p style="text-align:center;color:#EAF6F2;max-width:640px;margin:0 auto 20px;">
      Your team built a ${goalName.toLowerCase()} plan around ${calcCalorieTarget()} kcal/day, sourced from real foods,
      backed by a weekly activity plan, and tracked with a dashboard of ${Object.keys(state.dashboard).length} metrics.
    </p>
    <div class="reflection-box">
      <div class="rq">What surprised you most about the report?</div>
      <textarea rows="2" placeholder="Type here…"></textarea>
    </div>
    <div class="reflection-box">
      <div class="rq">What's one thing you'll do for your own health this week?</div>
      <textarea rows="2" placeholder="Type here…"></textarea>
    </div>
    <div class="btn-row" style="justify-content:center;margin-top:10px;">
      <button class="btn btn-secondary" onclick="goTo(16)">← Back</button>
      <button class="btn btn-secondary" onclick="window.print()">Print</button>
      <button class="btn btn-lg" onclick="playAgain()">Play again</button>
    </div>
  </div>`;
}
function playAgain(){
  stopTimer();
  state = freshState();
  render();
}

/* ============================================================
   SCREEN 12 — The Plate Challenge (decode the whole plate)
   ============================================================ */
function plateFoodBadge(f, sm){
  const inner = f.img ? `<img src="${f.img}" alt="">` : (ICONS[f.icon] || ICONS.leaf);
  return `<span class="pc-food-badge ${sm ? 'sm' : ''}">${inner}</span>`;
}
/* ---- plate geometry helpers — all overlays read the shared plateSectors config ---- */
function ppsPolar(angleDeg, r){
  const a = angleDeg * Math.PI / 180;
  return [PLATE_GEO.cx + r * Math.sin(a), PLATE_GEO.cy - r * Math.cos(a)];
}
function ppsSector(id){ return plateSectors[id]; }

/* meter value = how many decoded foods contribute to a function */
function ppsMeterVal(key, done){
  return PLATE_SCAN_FOODS.filter(f => done.includes(f.id) && f.functions.includes(key)).length;
}
function ppsMeterTotal(key){
  return PLATE_SCAN_FOODS.filter(f => f.functions.includes(key)).length;
}

function ppsCurrentFood(st){ return PLATE_SCAN_FOODS[st.idx]; }
function ppsOptionsFor(f){
  const base = ['energy', 'build', 'protect'];
  return f.functions.includes('digest') ? [...base, 'digest'] : base;
}

/* ---- invisible centroid anchors (particle origins), placed at each section centroid ---- */
function ppsAnchors(){
  return PLATE_SCAN_FOODS.map(f => {
    const s = ppsSector(f.id);
    return `<span class="pps-anchor" id="ppsAnchor-${f.id}" style="left:${s.labelX}%;top:${s.labelY}%;"></span>`;
  }).join('');
}

/* ---- the plate + aligned overlays. One wrapper, one coordinate system (0..100 viewBox).
   The photo and the food-aligned geometry share `.pps-plate-core` so they scale/rotate
   together; the scanner ring/grid sit in a sibling overlay centred on the same point. ---- */
function ppsPlate(st){
  const cur = ppsCurrentFood(st);
  const scanning = st.phase === 'scan' || st.phase === 'reveal';
  const spread = st.phase === 'overlap' || st.phase === 'nutrient';
  const g = PLATE_GEO;

  // dim every section except the active one (uses the real measured wedge, not a pie slice)
  const scrims = scanning
    ? PLATE_SCAN_FOODS.map(f => {
        const active = f.id === cur.id;
        return `<path class="pps-scrim ${active ? 'active' : ''}" d="${ppsSector(f.id).clipPath}"/>`;
      }).join('')
    : '';

  // active section highlight ("beam"): bright animated outline tracing the real boundary
  const highlight = scanning
    ? `<path class="pps-highlight" d="${ppsSector(cur.id).clipPath}"/>` : '';

  // completed sections: thin outline + subtle glow + monochrome check at the true centroid
  const marks = st.done.map(id => {
    const s = ppsSector(id);
    const isActive = scanning && id === cur.id;
    return `
      <path class="pps-done-outline ${isActive ? 'muted' : ''}" d="${s.clipPath}"/>
      <g class="pps-check ${isActive ? 'muted' : ''}" transform="translate(${s.labelX} ${s.labelY})">
        <circle r="5.2"/>
        <path class="pps-check-tick" d="M -2.4 0.2 L -0.7 2 L 2.6 -1.8"/>
      </g>`;
  }).join('');

  // overlap: thin lines from each section centroid to its function badge on the ring
  let connections = '';
  if(spread){
    connections = PLATE_SCAN_FOODS.map(f => {
      const s = ppsSector(f.id);
      return f.functions.map(fn => {
        const [tx, ty] = ppsPolar(ppsFnAngle(fn), 55);
        return `<line class="pps-link ${fn}" x1="${s.labelX}" y1="${s.labelY}" x2="${tx.toFixed(2)}" y2="${ty.toFixed(2)}"/>`;
      }).join('');
    }).join('');
  }
  const fnBadges = spread ? ppsFnBadges() : '';

  /* Anchored name labels sit ON each food's own section (its measured centroid), so the
     name always appears beside the correct food and moves with the plate. During scanning we
     show the food being scanned plus every food already decoded; the centroids are spread
     across the five sections so the labels never overlap. */
  const tagIds = scanning ? [...new Set([...st.done, cur.id])] : [];
  const nameLabel = tagIds.map(id => {
    const f = PLATE_SCAN_FOODS.find(x => x.id === id);
    const s = ppsSector(id);
    const isCur = id === cur.id;
    return `<div class="pps-food-tag ${isCur ? 'current' : 'done'}" style="left:${s.labelX}%;top:${s.labelY}%;"${isCur ? ' aria-live="polite"' : ''}>${f.name}</div>`;
  }).join('');

  return `
  <div class="pps-plate-wrap ${st.phase}" data-phase="${st.phase}">
    <div class="pps-plate-core">
      <img class="pps-plate-img" src="assets/Plate.png" alt="A balanced meal: roti, dal, paneer, vegetables and curd">
      <svg class="pps-geo" viewBox="0 0 100 100" aria-hidden="true" preserveAspectRatio="xMidYMid meet">
        ${scrims}
        ${highlight}
        ${connections}
        ${marks}
        ${fnBadges}
        ${st.phase === 'nutrient' ? `<g class="pps-molecule" transform="translate(${g.cx} ${g.cy})">${ppsMoleculeSvg()}</g>` : ''}
      </svg>
    </div>
    <svg class="pps-overlay" viewBox="0 0 100 100" aria-hidden="true" preserveAspectRatio="xMidYMid meet">
      <g class="pps-grid">
        <circle cx="${g.cx}" cy="${g.cy}" r="${g.rFood}" class="pps-grid-ring"/>
        <circle cx="${g.cx}" cy="${g.cy}" r="27" class="pps-grid-ring"/>
      </g>
      <g class="pps-ring"><circle cx="${g.cx}" cy="${g.cy}" r="${g.ringR}"/></g>
    </svg>
    ${ppsAnchors()}
    <div class="pps-fx" id="ppsFx"></div>
    ${nameLabel}
  </div>`;
}

/* function badge ring positions for the overlap reveal (angles clockwise from top) */
function ppsFnAngle(fn){ return { energy:335, build:55, protect:250, digest:160 }[fn]; }
function ppsFnBadges(){
  return Object.keys(PLATE_SCAN_FUNCTIONS).map(fn => {
    const [x, y] = ppsPolar(ppsFnAngle(fn), 55);
    return `<foreignObject x="${(x - 9).toFixed(2)}" y="${(y - 4.5).toFixed(2)}" width="18" height="9" class="pps-fnbadge-fo">
      <div xmlns="http://www.w3.org/1999/xhtml" class="pps-fnbadge ${fn}">${lucide(PLATE_SCAN_FUNCTIONS[fn].icon)}</div>
    </foreignObject>`;
  }).join('');
}
function ppsMoleculeSvg(){
  return `<circle class="pps-mol-node" cx="0" cy="-9" r="3"/><circle class="pps-mol-node" cx="8" cy="4" r="3"/>
    <circle class="pps-mol-node" cx="-8" cy="4" r="3"/><circle class="pps-mol-core" cx="0" cy="0" r="3.6"/>
    <line class="pps-mol-bond" x1="0" y1="0" x2="0" y2="-9"/><line class="pps-mol-bond" x1="0" y1="0" x2="8" y2="4"/>
    <line class="pps-mol-bond" x1="0" y1="0" x2="-8" y2="4"/>`;
}

/* ---- side-panel meters (the persistent "nutrient panel") ---- */
function ppsMeters(st){
  const cur = ppsCurrentFood(st);
  const showDigest = st.done.includes('curd') || (st.phase === 'scan' && cur.id === 'curd')
    || st.phase === 'reveal' && cur.id === 'curd' || st.phase === 'overlap' || st.phase === 'nutrient';
  const revealFns = st.phase === 'reveal' ? cur.functions : [];
  return `
  <div class="pps-meters ${st.phase === 'nutrient' ? 'faded' : ''}" aria-label="Body function meters">
    ${PLATE_SCAN_METERS.map(key => {
      if(key === 'digest' && !showDigest) return '';
      const total = ppsMeterTotal(key);
      const val = ppsMeterVal(key, st.done);
      const prev = ppsMeterVal(key, st.done.filter(id => id !== cur.id));
      const pct = total ? Math.round(val / total * 100) : 0;
      const prevPct = total ? Math.round(prev / total * 100) : 0;
      const fn = PLATE_SCAN_FUNCTIONS[key];
      const glow = revealFns.includes(key) ? 'glow' : '';
      return `
      <div class="pps-meter ${key} ${glow}">
        <div class="pps-meter-icon">${lucide(fn.icon)}</div>
        <div class="pps-meter-body">
          <div class="pps-meter-label">${fn.short}</div>
          <div class="pps-meter-track"><div class="pps-meter-fill" data-fill="${pct}" data-prev="${prevPct}" style="width:${pct}%"></div></div>
        </div>
      </div>`;
    }).join('')}
  </div>`;
}

/* ---- nutrient meter (extreme-right Nutrient -> Function list; accumulates) ---- */
function ppsDiscoveredNutrients(doneIds){
  return PLATE_METER_ORDER.filter(k =>
    PLATE_SCAN_FOODS.some(f => doneIds.includes(f.id) && (f.nutrients || []).includes(k)));
}
function ppsNutrientMeter(st){
  const cur = ppsCurrentFood(st);
  const revealed = st.phase === 'reveal';
  // during guessing show only nutrients from already-decoded foods (never the current answer)
  const pastDone = st.done.filter(id => id !== cur.id);
  const shown = revealed ? ppsDiscoveredNutrients(st.done) : ppsDiscoveredNutrients(pastDone);
  const justAdded = revealed
    ? shown.filter(k => !ppsDiscoveredNutrients(pastDone).includes(k)) : [];
  return `
  <div class="pps-nmeter" aria-label="Nutrients discovered">
    <h3 class="pps-nmeter-title">${lucide('atom')} What nutrients does this plate have?</h3>
    <div class="pps-nmeter-rows">
      ${shown.length ? shown.map(k => {
        const n = PLATE_METER_NUTRIENTS[k];
        return `<div class="pps-nrow ${justAdded.includes(k) ? 'is-new' : ''}">
          <span class="pps-nrow-ic">${lucide(n.icon)}</span>
          <span class="pps-nrow-txt"><b>${n.name}</b><small>${n.fn}</small></span>
        </div>`;
      }).join('') : `<p class="pps-nmeter-empty">Nutrients you decode will appear here.</p>`}
    </div>
  </div>`;
}

/* ============================================================
   SCREEN 12 — Plate Power Scan
   Decode states (arrival/scan/reveal) share one fixed layout:
   Question above the plate · plate left/centre · answer options near the
   plate · nutrient meter on the extreme right · Back + CTA below.
   Overlap and Nutrient are separate concept states.
   ============================================================ */
function screen12(){
  const st = state.plateScan;
  if(st.phase === 'overlap')  return ppsOverlapView(st);
  if(st.phase === 'nutrient') return ppsNutrientView(st);
  return ppsDecodeView(st); // arrival, scan, reveal
}

function ppsDecodeView(st){
  const isScan = st.phase === 'scan' || st.phase === 'reveal';
  const cur = ppsCurrentFood(st);
  const question = isScan
    ? `<p class="pps-prompt">What does <b>${cur.name}</b> help your body do?</p>`
    : `<p class="pps-intro">This meal is doing several jobs inside your body. Let’s decode them.</p>`;
  const near = isScan
    ? ppsOptionsBlock(st)
    : `<p class="pps-panel-hint">Guess what each food powers inside your body. The nutrient list on the right builds as you decode.</p>`;
  const progress = isScan
    ? `<div class="pps-progress"><b>${st.done.length}/${PLATE_SCAN_FOODS.length}</b> foods decoded</div>` : '';
  // DOM order = responsive stack order: instruction, question, plate, options, meter, nav
  const intro = st.phase === 'arrival'
    ? instructionCard('Scan each food on the plate and select the body jobs it powers, then check your guess.')
    : '';
  return `
  ${intro}
  <div class="pps pps-decode" data-phase="${st.phase}">
    <div class="pps-d-question">${question}</div>
    <div class="pps-d-plate">${ppsPlate(st)}${progress}</div>
    <div class="pps-d-options">${near}</div>
    <div class="pps-d-meter">${ppsNutrientMeter(st)}</div>
    <div class="pps-d-nav">${ppsNav(st)}</div>
  </div>`;
}

function ppsOptionsBlock(st){
  const cur = ppsCurrentFood(st);
  const revealed = st.phase === 'reveal';
  const opts = ppsOptionsFor(cur);
  return `
    <div class="pps-quiz ${revealed ? 'revealed' : ''}">
      <div class="pps-options">
        ${opts.map(key => {
          const fn = PLATE_SCAN_FUNCTIONS[key];
          const chosen = st.selections.includes(key);
          const correct = cur.functions.includes(key);
          let cls = '';
          if(revealed){
            if(correct) cls = 'correct';
            else if(chosen) cls = 'wrong';
            else cls = 'dim';
          } else if(chosen){ cls = 'chosen'; }
          return `<button class="pps-opt ${cls}" ${revealed ? 'disabled' : ''} onclick="ppsToggle('${key}')" aria-pressed="${chosen}">
            <span class="pps-opt-ic">${lucide(fn.icon)}</span><span class="pps-opt-lbl">${fn.label}</span>
            <span class="pps-opt-tick">${revealed && correct ? lucide('check') : ''}</span>
          </button>`;
        }).join('')}
      </div>
      ${revealed ? `<div class="pps-reveal-pop" id="ppsRevealPop" role="status">${cur.popup}</div>` : ''}
    </div>`;
}

/* Overlap — "One Plate. Many Powers." The whole plate sits centred; each food carries an
   anchored label (name + its body function) connected to the correct section by a leader
   line, with the labels distributed evenly around the plate. Summary sits below. */
function ppsOverlapView(st){
  const scale = 0.66, off = 17;              // plate photo occupies the central 66% of the stage
  const R = 45;                              // label ring radius (container coords, centre 50,50)
  const MID = { roti:324, dal:37, paneer:110, veg:251.5, curd:181.5 };  // section mid-angles (cw from top)
  const rad = d => d * Math.PI / 180;
  const items = PLATE_SCAN_FOODS.map(f => {
    const s = ppsSector(f.id);
    const a = rad(MID[f.id]);
    return {
      name: f.name,
      fns: f.functions.map(fn => PLATE_SCAN_FUNCTIONS[fn].short).join(' · '),
      fcx: off + scale * s.labelX, fcy: off + scale * s.labelY,   // food centroid → stage coords
      lx: 50 + R * Math.sin(a),   ly: 50 - R * Math.cos(a),        // label anchor on the ring
    };
  });
  const lines = items.map(it =>
    `<line class="ppo-lead" x1="${it.fcx.toFixed(1)}" y1="${it.fcy.toFixed(1)}" x2="${it.lx.toFixed(1)}" y2="${it.ly.toFixed(1)}"/>
     <circle class="ppo-dot" cx="${it.fcx.toFixed(1)}" cy="${it.fcy.toFixed(1)}" r="1.3"/>`).join('');
  const labels = items.map((it, i) =>
    `<div class="ppo-label" style="left:${it.lx.toFixed(1)}%;top:${it.ly.toFixed(1)}%;--d:${180 + i * 90}ms">
      <b>${it.name}</b><span>${it.fns}</span>
    </div>`).join('');
  return `
  <div class="pps ppo" data-phase="overlap">
    <div class="pps-area-head"><h2 class="pc-title pps-head-title">One Plate. Many Powers.</h2></div>
    <div class="ppo-stage">
      <img class="ppo-plate" src="assets/Plate.png" alt="A balanced meal: roti, dal, paneer, vegetables and curd">
      <svg class="ppo-svg" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${lines}</svg>
      ${labels}
    </div>
    <p class="ppo-summary">One plate can support energy, growth, repair, digestion and protection because different foods provide different nutrients.</p>
    <div class="ppo-nav">${ppsNav(st)}</div>
  </div>`;
}

/* Nutrient introduction — a separate, cleared state: well-spaced nutrient cards, each with
   its job and real food-source examples. No overlapping nodes. */
function ppsNutrientView(st){
  return `
  <div class="pps pps-nutrient" data-phase="nutrient">
    <div class="pps-n-head"><h2 class="pc-title pps-head-title">What gives food these powers?</h2></div>
    <div class="pps-n-visual">${ppsNutrientVisual(st)}</div>
    <div class="pps-n-copy">
      <p class="pps-transition-line">Nutrients are grouped by how much the body needs. Let us decode macros and micros.</p>
    </div>
    <div class="pps-n-nav">${ppsNav(st)}</div>
  </div>`;
}

/* Nutrient cards — one per nutrient type, generously spaced, each showing the job it does
   and example foods that are rich in it. */
function ppsNutrientVisual(st){
  return `<div class="pps-ncards">
    ${NUTRIENT_VISUAL.primary.map((p, i) => `
      <div class="pps-ncard" style="--d:${120 + i * 80}ms">
        <span class="pps-ncard-ic">${lucide(p.icon)}</span>
        <div class="pps-ncard-body">
          <b class="pps-ncard-name">${p.name}</b>
          <span class="pps-ncard-fn">${p.fn}</span>
          <span class="pps-ncard-ex"><em>Found in:</em> ${p.examples}</span>
        </div>
      </div>`).join('')}
  </div>`;
}

function ppsNav(st){
  const back = `<button class="btn btn-secondary" onclick="ppsBack()">← Back</button>`;
  let cta = '';
  const lastFood = st.idx >= PLATE_SCAN_FOODS.length - 1;
  if(st.phase === 'arrival') cta = `<button class="btn btn-lg" onclick="ppsBegin()">${lucide('scan')} Begin Scan</button>`;
  else if(st.phase === 'scan') cta = `<button class="btn btn-lg" ${st.selections.length ? '' : 'disabled'} onclick="ppsCheck()">Check My Guess</button>`;
  else if(st.phase === 'reveal') cta = `<button class="btn btn-lg" onclick="ppsNext()">${lastFood ? 'See the Whole Plate' : 'Scan Next'} ${lucide('arrow')}</button>`;
  else if(st.phase === 'overlap') cta = `<button class="btn btn-lg" onclick="ppsToNutrient()">Continue ${lucide('arrow')}</button>`;
  else if(st.phase === 'nutrient') cta = `<button class="btn btn-lg" onclick="ppsDecode()">${lucide('atom')} Decode Nutrients</button>`;
  return back + cta;
}

/* ---- interaction handlers ---- */
function ppsBegin(){ state.plateScan.phase = 'scan'; render(); }
/* Back exactly reverses each forward transition so state stays consistent. */
function ppsBack(){
  const st = state.plateScan;
  if(st.phase === 'arrival'){ goTo(0); return; }
  if(st.phase === 'nutrient'){ st.phase = 'overlap'; st.animate = { type:'overlap' }; render(); return; }
  if(st.phase === 'overlap'){ st.phase = 'reveal'; st.idx = PLATE_SCAN_FOODS.length - 1; st.submitted = true; st.selections = []; render(); return; }
  if(st.phase === 'reveal'){
    const cur = ppsCurrentFood(st);
    st.done = st.done.filter(id => id !== cur.id);   // undo the decode
    st.phase = 'scan'; st.submitted = false; st.selections = []; render(); return;
  }
  if(st.phase === 'scan'){
    if(st.idx === 0){ st.phase = 'arrival'; st.selections = []; st.submitted = false; render(); return; }
    st.idx -= 1; st.phase = 'reveal'; st.submitted = true; st.selections = []; render(); return;
  }
}
function ppsToggle(key){
  const st = state.plateScan;
  if(st.submitted) return;
  const i = st.selections.indexOf(key);
  if(i >= 0) st.selections.splice(i, 1); else st.selections.push(key);
  render();
}
function ppsCheck(){
  const st = state.plateScan;
  if(!st.selections.length) return;
  const cur = ppsCurrentFood(st);
  st.submitted = true;
  st.phase = 'reveal';
  if(!st.done.includes(cur.id)) st.done.push(cur.id);
  st.animate = { type:'reveal', foodId:cur.id, fns:[...cur.functions] };
  render();
}
function ppsNext(){
  const st = state.plateScan;
  if(st.idx >= PLATE_SCAN_FOODS.length - 1){
    st.phase = 'overlap';
    st.animate = { type:'overlap' };
  } else {
    st.idx += 1;
    st.selections = [];
    st.submitted = false;
    st.phase = 'scan';
  }
  render();
}
function ppsToNutrient(){
  state.plateScan.phase = 'nutrient';
  state.plateScan.animate = { type:'nutrient' };
  render();
}
function ppsDecode(){ goTo(13); }

/* ---- post-render wiring: meter-fill transitions + particle bursts ---- */
function wireScreen12(){
  const st = state.plateScan;
  const anim = st.animate;
  st.animate = null;
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if(anim && anim.type === 'reveal'){
    if(!reduce) ppsLaunchParticles(anim.foodId);  // burst from food toward the nutrient meter
    ppsScheduleRevealPopHide();                    // compact nutrient pop-up auto-hides after 5s
  }
}

/* auto-hide the nutrient reveal pop-up 5s after it appears */
let ppsRevealPopTimer = null;
function ppsScheduleRevealPopHide(){
  if(ppsRevealPopTimer){ clearTimeout(ppsRevealPopTimer); ppsRevealPopTimer = null; }
  const pop = document.getElementById('ppsRevealPop');
  if(!pop) return;
  ppsRevealPopTimer = setTimeout(() => {
    const el = document.getElementById('ppsRevealPop');
    if(el) el.classList.add('hide');
    ppsRevealPopTimer = null;
  }, 5000);
}

function ppsLaunchParticles(foodId){
  const fx = document.getElementById('ppsFx');
  const src = document.getElementById('ppsAnchor-' + foodId);
  const target = document.querySelector('.pps-nrow.is-new') || document.querySelector('.pps-nmeter');
  if(!fx || !src || !target) return;
  const fxRect = fx.getBoundingClientRect();
  const s = src.getBoundingClientRect();
  const m = target.getBoundingClientRect();
  const sx = s.left + s.width / 2 - fxRect.left;
  const sy = s.top + s.height / 2 - fxRect.top;
  const tx = m.left + 20 - fxRect.left;
  const ty = m.top + m.height / 2 - fxRect.top;
  for(let i = 0; i < 6; i++){
    const p = document.createElement('span');
    p.className = 'pps-particle';
    p.style.left = sx + 'px';
    p.style.top = sy + 'px';
    p.style.setProperty('--dx', (tx - sx) + 'px');
    p.style.setProperty('--dy', (ty - sy) + 'px');
    p.style.animationDelay = (i * 70) + 'ms';
    fx.appendChild(p);
    setTimeout(() => p.remove(), 900 + i * 70);
  }
}

/* ============================================================
   SCREEN 13 — Beyond Macro vs Micro (4-state analytical activity)
   State 1 Decode the profile · State 2 Interpret the pattern
   State 3 Spot the misleading claim · State 4 Final takeaway
   ============================================================ */
function mm(){ return state.macroMicro; }
const MM_STEPS = [
  { n:1, kicker:'Classify' },
  { n:2, kicker:'Fact-check' },
  { n:3, kicker:'Takeaway' },
];
function mmShell(step, heading, prompt, body, nav){
  const meta = MM_STEPS[step-1];
  const rail = MM_STEPS.map(s =>
    `<i class="${s.n === step ? 'on' : (s.n < step ? 'done' : '')}"></i>`).join('');
  return `
  <div class="mmx">
    <div class="mmx-head">
      <div class="mmx-kicker"><span>${meta.kicker}</span><span class="mmx-count">${String(step).padStart(2,'0')} / ${String(MM_STEPS.length).padStart(2,'0')}</span></div>
      <h2 class="mmx-title">${heading}</h2>
      ${prompt ? `<p class="mmx-prompt">${prompt}</p>` : ''}
      <div class="mmx-rail">${rail}</div>
    </div>
    <div class="mmx-body">${body}</div>
    <div class="mmx-nav">${nav}</div>
  </div>`;
}

function screen13(){
  switch(mm().step){
    case 2:  return mm13Claims();
    case 3:  return mm13Takeaway();
    default: return mm13Decode();
  }
}

/* ---- State 1 : Classify Macro & Micronutrients (drag-and-drop, lock-then-check) ----
   Students drag every nutrient tile into either destination card. Drops into either
   card are always accepted (never bounced). Nothing is evaluated until "Lock My Answer",
   which is enabled only once all tiles are placed. */
function mm13Decode(){
  const s = mm();
  const total = MM_NUTRIENTS.length;
  const allPlaced = MM_NUTRIENTS.every(n => s.placed[n.id]);
  const correctCount = MM_NUTRIENTS.filter(n => s.placed[n.id] === n.cat).length;
  const pct = Math.round(correctCount / total * 100);

  const unplaced = MM_NUTRIENTS.filter(n => !s.placed[n.id]);
  const tile = (n) => `
    <button class="mm-tile ${s.sel === n.id ? 'sel' : ''}" draggable="true"
      ondragstart="mmDragStart(event,'${n.id}')" onclick="mmTapTile('${n.id}')">
      <span class="mm-tile-name">${n.name}</span>
      <span class="mm-tile-amt">${n.amount}<em>${n.unit}</em></span>
    </button>`;

  const source = `
    <div class="mm-source ${s.locked ? 'is-empty' : ''}">
      <div class="mm-source-h">Nutrient tiles${s.sel ? ' · tap a card to place' : ''}</div>
      <div class="mm-source-tiles">
        ${unplaced.length ? unplaced.map(tile).join('')
          : `<span class="mm-source-empty">${lucide('check')} All tiles placed</span>`}
      </div>
    </div>`;

  const bin = (key) => {
    const c = MM_CATS[key];
    const chips = MM_NUTRIENTS.filter(n => s.placed[n.id] === key).map(n => {
      const ok = n.cat === key;
      const cls = s.locked ? (ok ? 'ok' : 'bad') : '';
      const mark = s.locked
        ? (ok ? `<span class="mm-chip-mark ok">${lucide('check')}</span>` : `<span class="mm-chip-mark bad">✕</span>`)
        : '';
      const drag = s.locked ? '' : `draggable="true" ondragstart="mmDragStart(event,'${n.id}')"`;
      return `<span class="mchip ${cls}" ${drag}>
        <span class="mchip-name">${n.name}</span>
        <span class="mchip-amt">${n.amount}<em class="unit">${n.unit}</em></span>${mark}</span>`;
    }).join('');
    return `
    <div class="mmbin ${key} ${s.sel && !s.locked ? 'armed' : ''}"
      ondragover="event.preventDefault()" ondrop="mmDropDrag(event,'${key}')"
      onclick="mmTapBin('${key}')" aria-label="${c.title}">
      <div class="mmbin-head"><h3>${c.title}</h3><p>${c.line}</p></div>
      <div class="mmbin-slot">${chips || `<span class="mmbin-hint">Drag nutrients here</span>`}</div>
    </div>`;
  };

  const classify = `${source}<div class="mmbins mmbins-row">${bin('macro')}${bin('micro')}</div>`;

  const result = s.locked ? `
    <div class="mm-result">
      <div class="mm-score">
        <span class="mm-score-num">${correctCount}<i>/ ${total}</i></span>
        <span class="mm-score-lbl">correct · ${pct}% accuracy</span>
      </div>
      ${mmExplain()}
    </div>` : '';

  const body = s.locked
    ? `<div class="mm-classify locked">${classify}${result}</div>`
    : `${instructionCard('Drag each nutrient into <b>Macronutrients</b> or <b>Micronutrients</b>. Place all six tiles, then lock your answer to check.')}
       <div class="mm-classify">${classify}</div>`;

  const nav = s.locked
    ? `<button class="btn btn-secondary" onclick="mmResetDecode()">Try Again</button>
       <button class="btn btn-lg" onclick="mmGo(2)">Continue ${lucide('arrow')}</button>`
    : `<button class="btn btn-secondary" onclick="goTo(12)">← Back</button>
       <button class="btn btn-lg" ${allPlaced ? '' : 'disabled'} onclick="mmLock()">Lock My Answer</button>`;

  return mmShell(1, s.locked ? 'Your Classification' : 'Sort Macro & Micronutrients', '', body, nav);
}

/* Explanation shown only after the answer is locked. */
function mmExplain(){
  return `
  <div class="mm-explain">
    <div class="mm-ex-cols">
      <div class="mm-ex-col macro">
        <h4>Macronutrients</h4>
        <ul>
          <li>Needed by the body in larger quantities</li>
          <li>Support energy, growth and body structure</li>
          <li>Carbohydrates, protein and fats</li>
        </ul>
      </div>
      <div class="mm-ex-col micro">
        <h4>Micronutrients</h4>
        <ul>
          <li>Needed by the body in smaller quantities</li>
          <li>Help regulate body processes and health</li>
          <li>Vitamins and minerals</li>
        </ul>
      </div>
    </div>
    <div class="mm-rule">${lucide('check')} Macro and micro describe the <b>quantity</b> the body needs — not the importance of the nutrient.</div>
    <div class="mm-scale" aria-hidden="true">
      <span class="mm-scale-end macro"><b>Macro</b><small>Larger quantity needed</small></span>
      <span class="mm-scale-bar"></span>
      <span class="mm-scale-end micro"><b>Micro</b><small>Smaller quantity needed</small></span>
    </div>
  </div>`;
}

let mmDragId = null;
function mmDragStart(ev, id){
  if(mm().locked){ ev.preventDefault(); return; }
  mmDragId = id;
  if(ev.dataTransfer) ev.dataTransfer.effectAllowed = 'move';
}
function mmDropDrag(ev, cat){
  ev.preventDefault();
  if(mm().locked) return;
  const id = mmDragId || mm().sel;
  mmDragId = null;
  if(id) mmPlace(id, cat);
}
function mmTapTile(id){
  if(mm().locked) return;
  const s = mm();
  s.sel = (s.sel === id) ? null : id;
  render();
}
function mmTapBin(cat){
  if(mm().locked) return;
  const s = mm();
  if(s.sel) mmPlace(s.sel, cat);
}
/* Place a tile into a card regardless of correctness — never rejected or bounced. */
function mmPlace(id, cat){
  const s = mm();
  s.placed[id] = cat;
  s.sel = null;
  render();
}
function mmLock(){
  const s = mm();
  if(!MM_NUTRIENTS.every(n => s.placed[n.id])) return;
  s.locked = true;
  render();
}
function mmResetDecode(){
  const s = mm();
  s.placed = {}; s.sel = null; s.locked = false;
  render();
}
function mmGo(step){ mm().step = step; render(); }

/* ---- State 2 : Spot the Misleading Claim (unchanged interaction) ---- */
function mm13Claims(){
  const s = mm();
  const i = s.claim;
  const c = MM_CLAIMS[i];
  const chosen = s.claimAns[i];
  const answered = chosen !== null;
  const isLast = i === MM_CLAIMS.length - 1;

  const buttons = MM_CLAIM_OPTIONS.map(o => {
    let cls = 'claim-opt';
    if(answered){
      if(o.key === c.correct) cls += ' correct';
      else if(o.key === chosen) cls += ' wrong';
      else cls += ' muted';
    }
    return `<button class="${cls}" ${answered ? 'disabled' : ''} onclick="mmClaim('${o.key}')">${o.label}</button>`;
  }).join('');

  const reveal = answered ? `
    <div class="claim-explain">
      ${c.reveal.length ? `<div class="claim-reveal">
        ${c.reveal.map((r, k) => `
          <span class="rchip ${k === 0 ? 'lead' : ''}">
            <b>${r.label}</b><em>${r.note}</em>
          </span>`).join('')}
      </div>` : ''}
      <p class="claim-fb ${chosen === c.correct ? 'good' : 'warn'}">${c.feedback}</p>
    </div>` : '';

  const body = `
    <div class="claimcard claim-anim" data-c="${i}">
      <div class="claimcard-meta"><span class="claim-tag">Claim ${i+1} of 3</span><span class="claim-sub">Fact check</span></div>
      <p class="claimcard-text">“${c.text}”</p>
      <div class="claim-opts">${buttons}</div>
      ${reveal}
    </div>`;

  const nav = `
    <button class="btn btn-secondary" onclick="mmGo(1)">← Back</button>
    <button class="btn btn-lg" ${answered ? '' : 'disabled'} onclick="mmClaimNext()">${isLast ? 'See the takeaway' : 'Continue'} ${lucide('arrow')}</button>`;

  return mmShell(2, 'Spot the Misleading Claim',
    'Nutrition statements may be incorrect or simply incomplete.', body, nav);
}
function mmClaim(key){
  const s = mm();
  if(s.claimAns[s.claim] !== null) return;
  s.claimAns[s.claim] = key;
  render();
}
function mmClaimNext(){
  const s = mm();
  if(s.claim < MM_CLAIMS.length - 1){ s.claim++; render(); }
  else mmGo(3);
}

/* ---- State 4 : Final Takeaway ---- */
function mm13Takeaway(){
  const points = MM_TAKEAWAYS.map((t, i) => `
    <div class="mm-point">
      <span class="mm-point-n">${i+1}</span>
      <span class="mm-point-body"><b>${t.lead}</b><em>${t.sub}</em></span>
    </div>`).join('');

  const body = `
    <div class="mm-final">
      ${points}
      <p class="mm-transition">Nutrients explain what food provides. Calories explain how much energy it provides.</p>
    </div>`;

  const nav = `
    <button class="btn btn-secondary" onclick="mmGo(2)">← Back</button>
    <button class="btn btn-lg" onclick="goTo(2)">Continue to Guess the Calorie ${lucide('arrow')}</button>`;

  return mmShell(3, 'The Nutrient Profile Matters', '', body, nav);
}

/* ============================================================
   SCREEN 14 — Same Calories, Same Nutrition?
   ============================================================ */
/* status -> colour class + short word shown alongside the colour (colour is a cue only) */
const NUTRI_STATUS = {
  good:       { cls:'good', word:'Good' },
  borderline: { cls:'warn', word:'Borderline' },
  low:        { cls:'bad',  word:'Low' },
  high:       { cls:'bad',  word:'High' },
};
function scnMealCard(meal, mode){
  // mode: 'masked' (??? kcal) | 'count' (animated 0->650) | 'static' (650 kcal)
  const kcal = MEAL_COMPARISON.kcal;
  const cal = mode === 'masked'
    ? `<span class="scn-cal masked">Calories<b>??? kcal</b></span>`
    : mode === 'count'
    ? `<span class="scn-cal"><span>Calories</span><b class="scn-count" data-target="${kcal}">0 kcal</b></span>`
    : `<span class="scn-cal"><span>Calories</span><b>${kcal} kcal</b></span>`;
  return `
  <div class="scn-meal">
    <div class="scn-photo"><img src="${encodeURI(meal.img)}" alt="${escapeHtml(meal.name)}"></div>
    <h4 class="scn-meal-name">${meal.name}</h4>
    <div class="scn-food-list">${meal.items.map(it => `<span>${it.name}</span>`).join(' · ')}</div>
    ${cal}
  </div>`;
}
function scnLegend(){
  return `<div class="scn-legend" aria-label="Nutrient status colours">
    ${MEAL_COMPARISON.legend.map(l => `<span class="scn-leg-item ${l.status}"><i></i>${l.label}</span>`).join('')}
  </div>`;
}
function scnCell(cell){
  const s = NUTRI_STATUS[cell.status] || NUTRI_STATUS.good;
  return `<span class="scn-val ${s.cls}"><b>${cell.value} ${cell.unit}</b><span class="scn-status"><i></i>${s.word}</span></span>`;
}
function screen14(){
  const c = state.compare;
  const M = MEAL_COMPARISON;
  const phase = c.phase; // 'guess' | 'reveal' | 'compare'
  const mode = phase === 'guess' ? 'masked' : phase === 'reveal' ? 'count' : 'static';

  const guessBlock = `
    <div class="scn-ask">
      <p class="scn-question">${M.guessQuestion}</p>
      <div class="scn-answers">
        ${M.guessOptions.map(o => `<button class="scn-ans" onclick="guessCompare('${o.key}')">${o.label}</button>`).join('')}
      </div>
    </div>`;

  const revealBlock = `
    <div class="scn-reveal-cal">
      <div class="scn-correct">${M.revealTitle}</div>
      <p class="scn-reveal-line">${M.revealLine}</p>
      <button class="btn btn-lg" onclick="advanceCompare()">Compare the nutrients →</button>
    </div>`;

  const nutrientRows = M.nutrients.map((n, i) => `
    <div class="scn-nrow" style="--i:${i}">
      <span class="scn-a">${scnCell(n.a)}</span>
      <span class="scn-mid">${n.name}</span>
      <span class="scn-b">${scnCell(n.b)}</span>
    </div>`).join('');

  const compareBlock = `
    <div class="scn-reveal">
      ${scnLegend()}
      <div class="scn-grid">
        <div class="scn-nrow header"><span class="scn-a">Meal A</span><span class="scn-mid">Nutrient</span><span class="scn-b">Meal B</span></div>
        ${nutrientRows}
      </div>
      <p class="scn-summary">${M.nutrientSummary}</p>
      <div class="scn-flip-wrap">
        <button class="scn-flip ${c.flipped ? 'flipped' : ''}" onclick="flipCompareCard()" aria-pressed="${c.flipped}">
          <span class="scn-flip-inner">
            <span class="scn-flip-face front">
              <b>${M.flip.front}</b>
              <span>${M.flip.frontSub}</span>
              <em>${M.flip.cta} ↻</em>
            </span>
            <span class="scn-flip-face back">
              <b>${M.flip.back}</b>
              <span>${M.flip.backSub}</span>
            </span>
          </span>
        </button>
      </div>
      <div class="scn-transition ${c.flipped ? 'show' : ''}">
        <p>${M.transitionLine}</p>
      </div>
    </div>`;

  const instruction = phase === 'guess'
    ? instructionCard('Look at both meals and select which one you think has more calories.')
    : phase === 'compare'
      ? instructionCard('Compare the two nutrient profiles side by side. Use the colour key to see where each meal is strong or lacking.')
      : '';
  // Meal photos appear only while guessing / revealing calories — never on the comparison screen.
  const meals = phase !== 'compare'
    ? `<div class="scn-meals">${scnMealCard(M.mealA, mode)}${scnMealCard(M.mealB, mode)}</div>`
    : '';
  return `
  <div class="same-cal">
    ${instruction}
    ${meals}
    ${phase === 'guess' ? guessBlock : phase === 'reveal' ? revealBlock : compareBlock}
    <div class="btn-block-nav">
      <button class="btn btn-secondary" onclick="goTo(2)">← Back</button>
      ${(phase === 'compare' && c.flipped) ? `<button class="btn btn-lg" onclick="goTo(17)">${M.transitionCta} →</button>` : `<div></div>`}
    </div>
  </div>`;
}
function guessCompare(key){
  const c = state.compare;
  c.guess = key;
  c.phase = 'reveal';
  c.counted = false;   // let the wirer animate the calorie count-up once
  render();
}
function advanceCompare(){
  state.compare.phase = 'compare';
  render();
}
function flipCompareCard(){
  state.compare.flipped = !state.compare.flipped;
  render();
}
/* Post-render: animate the two calorie counters 0 -> 650 the first time the
   reveal state is shown (skipped when the user prefers reduced motion). */
function wireScreen14(){
  const c = state.compare;
  if(c.phase !== 'reveal' || c.counted) return;
  c.counted = true;
  const els = document.querySelectorAll('#screenRoot .scn-count');
  if(!els.length) return;
  const target = MEAL_COMPARISON.kcal;
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(reduce){ els.forEach(el => el.textContent = target + ' kcal'); return; }
  const dur = 850;
  let start = null;
  function step(ts){
    if(start === null) start = ts;
    const t = Math.min(1, (ts - start) / dur);
    const eased = 1 - Math.pow(1 - t, 3);
    const val = Math.round(eased * target);
    els.forEach(el => el.textContent = val + ' kcal');
    if(t < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
  // guarantee the final value lands even if rAF is throttled (e.g. the tab is backgrounded)
  setTimeout(() => els.forEach(el => el.textContent = target + ' kcal'), dur + 150);
}

/* ============================================================
   SCREEN 16 — Energy Detective: Same Person, Different Day
   ============================================================ */
function freshEnergyState(){
  return {
    activity: 'A',          // 'A' = compare two people · 'B' = same person, different day
    round: 0,               // index into ED.personaPairs
    pick: null, locked: false,
    correct: 0, answered: 0,
    dayPick: null, dayLocked: false,
  };
}

/* ---- shared helpers ---- */
function energyFeedback(kind, msg){ return `<div class="ed-feedback ed-${kind}">${msg}</div>`; }
/* Overall Energy-Need Awareness (0..100) — feeds the final result in Section 7. */
function energyAwareness(){
  const e = state.energy;
  return e.answered ? Math.round(100 * e.correct / e.answered) : 0;
}

function screen16(){
  return `<div class="ed">${state.energy.activity === 'B' ? edDay() : edCompare()}</div>`;
}

/* ---- Activity A : Compare Two People ---- */
function personaCard(p, sel, locked, isAnswer){
  return `<button class="ed-persona ${sel ? 'sel' : ''} ${locked && isAnswer ? 'win' : ''} ${locked && sel && !isAnswer ? 'miss' : ''}"
      ${locked ? 'disabled' : ''} onclick="edPickPerson('${p.id}')" aria-pressed="${sel}">
    <span class="ed-persona-name">${p.name}</span>
    <span class="ed-persona-rows">
      <span><em>Age</em>${p.age}</span>
      <span><em>Sex</em>${p.sex}</span>
      <span><em>Body</em>${p.size}</span>
      <span><em>Life</em>${p.life}</span>
      <span class="ed-persona-act"><em>Today</em>${p.activity}</span>
    </span>
  </button>`;
}
function edCompare(){
  const e = state.energy;
  const pair = ED.personaPairs[e.round];
  const total = ED.personaPairs.length;
  const locked = e.locked;
  const correct = locked && e.pick === pair.answer;
  const isLast = e.round >= total - 1;
  const ans = pair.answer === pair.a.id ? pair.a : pair.b;
  return `
    ${instructionCard('Read both people, then select the one who is likely to need more energy today.')}
    <div class="ed-round">Activity A · Comparison ${e.round + 1} of ${total}</div>
    <p class="ed-q">Who is likely to need more energy today?</p>
    <div class="ed-compare">
      ${personaCard(pair.a, e.pick === pair.a.id, locked, pair.answer === pair.a.id)}
      ${personaCard(pair.b, e.pick === pair.b.id, locked, pair.answer === pair.b.id)}
    </div>
    ${locked ? `
      ${energyFeedback(correct ? 'good' : 'warn', (correct ? 'Correct. ' : `Not quite — ${ans.name} is likely to need more. `) + pair.explain)}
      <div class="ed-factor"><span class="ed-factor-l">Strongest deciding factor</span><b>${pair.factor}</b></div>
      <p class="ed-note-line">Energy needs depend on a combination of factors — age, body size, growth and activity — not any single one, and not gender alone.</p>
      <div class="btn-block-nav">
        <button class="btn btn-secondary" onclick="goTo(18)">← Back</button>
        <button class="btn btn-lg" onclick="edCompareNext()">${isLast ? 'Next activity →' : 'Next comparison →'}</button>
      </div>`
    : `<div class="btn-block-nav">
        <button class="btn btn-secondary" onclick="goTo(18)">← Back</button>
        <button class="btn btn-lg" ${e.pick ? '' : 'disabled'} onclick="edLockPerson()">Lock it in</button>
      </div>`}
  `;
}
function edPickPerson(id){ if(state.energy.locked) return; state.energy.pick = id; render(); }
function edLockPerson(){
  const e = state.energy;
  if(!e.pick || e.locked) return;
  const pair = ED.personaPairs[e.round];
  e.locked = true; e.answered++;
  if(e.pick === pair.answer) e.correct++;
  render();
}
function edCompareNext(){
  const e = state.energy;
  if(e.round >= ED.personaPairs.length - 1){ e.activity = 'B'; }
  else { e.round++; }
  e.pick = null; e.locked = false;
  render();
}

/* ---- Activity B : Same Person, Different Day ---- */
function dayCard(d, sel, locked, isAnswer){
  return `<button class="ed-day-card ${sel ? 'sel' : ''} ${locked && isAnswer ? 'win' : ''} ${locked && sel && !isAnswer ? 'miss' : ''}"
      ${locked ? 'disabled' : ''} onclick="edPickDay('${d.id}')" aria-pressed="${sel}">
    <span class="ed-day-h">${d.label}</span>
    <ul>${d.points.map(p => `<li>${p}</li>`).join('')}</ul>
  </button>`;
}
function edDay(){
  const e = state.energy;
  const D = ED.dayCompare;
  const locked = e.dayLocked;
  const correct = locked && e.dayPick === D.answer;
  return `
    ${instructionCard('This is the same person on two days. Select the day they are likely to need more energy.')}
    <div class="ed-round">Activity B · Same person, different day</div>
    <p class="ed-q">On which day is this person likely to need more energy?</p>
    <div class="ed-days">
      ${dayCard(D.a, e.dayPick === D.a.id, locked, D.answer === D.a.id)}
      ${dayCard(D.b, e.dayPick === D.b.id, locked, D.answer === D.b.id)}
    </div>
    ${locked ? `
      ${energyFeedback(correct ? 'good' : 'warn', (correct ? 'Correct. ' : 'Look at the movement. ') + D.explain)}
      <div class="ed-factor"><span class="ed-factor-l">What changed</span><b>${D.factor}</b></div>
      <p class="ed-transition-line">You have decoded food powers, nutrients, calories and energy needs. Now review what you discovered.</p>
      <div class="btn-block-nav">
        <button class="btn btn-secondary" onclick="edBackToCompare()">← Back</button>
        <button class="btn btn-lg" onclick="goTo(19)">Review What You Discovered →</button>
      </div>`
    : `<div class="btn-block-nav">
        <button class="btn btn-secondary" onclick="edBackToCompare()">← Back</button>
        <button class="btn btn-lg" ${e.dayPick ? '' : 'disabled'} onclick="edLockDay()">Lock it in</button>
      </div>`}
  `;
}
function edPickDay(id){ if(state.energy.dayLocked) return; state.energy.dayPick = id; render(); }
function edLockDay(){
  const e = state.energy;
  if(!e.dayPick || e.dayLocked) return;
  e.dayLocked = true; e.answered++;
  if(e.dayPick === ED.dayCompare.answer) e.correct++;
  render();
}
function edBackToCompare(){
  const e = state.energy;
  e.activity = 'A'; e.round = ED.personaPairs.length - 1; e.pick = null; e.locked = false;
  render();
}

/* Simplified activities need no post-render wiring. */
function wireScreen16(){}

/* ============================================================
   SHARED plate builder + live dashboard (Screens 17 & 18)
   One food library, one calculation utility, one dashboard.
   ============================================================ */
function foodNutrientTags(f){
  const t = [];
  if(f.protein >= 10) t.push('protein');
  if(f.carbs   >= 20) t.push('carbs');
  if(f.fat     >= 10) t.push('fats');
  if(f.calcium >= 150) t.push('calcium');
  if(f.vitD    >= 50) t.push('vitamin D');
  if(f.fibre   >= 4) t.push('fibre');
  return t;
}
/* Single source of truth for plate nutrition. Used by Free Experiment AND Decision Challenge. */
function computePlate(ids){
  const s = sumFoodTags(ids, ['kcal', 'carbs', 'protein', 'fat', 'fibre', 'calcium', 'iron']);
  const tags = new Set(), groups = new Set();
  ids.forEach(id => { const f = FOOD_BY_ID[id]; if(!f) return; foodNutrientTags(f).forEach(x => tags.add(x)); (f.groups || []).forEach(g => groups.add(g)); });
  return { kcal:Math.round(s.kcal), carbs:Math.round(s.carbs), protein:Math.round(s.protein), fat:Math.round(s.fat),
    fibre:Math.round(s.fibre), calcium:Math.round(s.calcium), iron:Math.round(s.iron * 10) / 10,
    variety:tags.size, tags:[...tags], diversity:groups.size };
}
/* Compact Before/After tile — kept for the final reflection plate (Screen 19). */
function dashTile(label, cur, prev, unit){
  let d = '';
  if(prev != null && cur !== prev){ d = cur > prev
    ? '<span class="dt-arw up" aria-label="increased">▲</span>'
    : '<span class="dt-arw down" aria-label="decreased">▼</span>'; }
  return `<div class="dash-tile"><span class="dt-lbl">${label}</span><b>${cur}${unit ? `<i>${unit}</i>` : ''}${d}</b></div>`;
}

/* ============================================================
   SCREEN 17 — Plate Impact Lab — Free Experiment
   A two-column lab: food options + plate (left) and a persistent
   Live Nutrition Impact Dashboard (right, ~38% of the layout).
   ============================================================ */

/* ---- number & status helpers ---- */
function labFmt(v, dp){ return dp ? (Math.round(v * 10) / 10).toFixed(dp) : String(Math.round(v)); }
function labSigned(v, dp){ const a = labFmt(Math.abs(v), dp); return (v > 0 ? '+' : '−') + a; }
function labPct(cfg, v){ return clamp((v / cfg.max) * 100, 0, 100); }
/* status text + colour band for one nutrient value (see LAB_NUTRIENTS doc). */
function nutrientStatus(cfg, v){
  if(!v) return { key:'none', text:'No value yet' };
  if(v < cfg.balLo) return { key: v < cfg.redLow  ? 'bad' : 'warn', text:'Low' };
  if(v <= cfg.balHi) return { key:'good', text:'Balanced' };
  return { key: v > cfg.redHigh ? 'bad' : 'warn', text:'High' };
}
function shortFoodName(f){ return f.name.replace(/\s*\(.*?\)\s*/g, '').trim(); }
function labQtyOf(id){ return state.freePlate.items.filter(x => x === id).length; }
/* preserve first-seen order while collapsing duplicates into quantities */
function labGroups(items){
  const order = [], counts = {};
  items.forEach(id => { if(counts[id] == null){ counts[id] = 0; order.push(id); } counts[id]++; });
  return order.map(id => ({ id, qty:counts[id] }));
}
/* non-zero per-nutrient deltas between two computePlate() results, in dashboard order */
function labDeltas(before, after){
  return LAB_NUTRIENTS
    .map(n => ({ key:n.key, label:n.label, unit:n.unit, dp:n.dp, delta:Math.round((after[n.key] - before[n.key]) * 10) / 10 }))
    .filter(x => x.delta !== 0);
}
function buildLabAction(dir, id, before, after){
  const f = FOOD_BY_ID[id];
  return { dir, id, name:shortFoodName(f), qty:labQtyOf(id),
    deltas:labDeltas(before, after), insight: dir === 'add' ? (FOOD_INSIGHTS[id] || '') : '' };
}
function pushLabHistory(s, action){ s.history = [action, ...s.history].slice(0, 3); }

/* ---- guided exploration helpers ---- */
function labGuideStep(){ const g = state.freePlate.guide; return (g && g.step < LAB_GUIDE.length) ? LAB_GUIDE[g.step] : null; }
/* During a guided prompt only the prompt's exact food+action is permitted. Returns true if
   the action should be blocked. */
function labGuideBlocks(action, id){
  const g = state.freePlate.guide;
  const step = labGuideStep();
  if(!step) return false;                        // exploration finished — free use
  if(g.done) return true;                        // current prompt already satisfied; wait for Next
  return !(step.action === action && step.food === id);
}
function labGuideMark(action, id){
  const g = state.freePlate.guide;
  const step = labGuideStep();
  if(step && !g.done && step.action === action && step.food === id) g.done = true;
}
function labGuideNext(){
  const g = state.freePlate.guide;
  g.doneSteps[g.step] = true;
  g.step += 1;
  g.done = false;
  render();
}

/* ---- add / remove (quantity via array duplicates) ---- */
function labAdd(id){
  if(!FOOD_BY_ID[id] || labGuideBlocks('add', id)) return;
  const s = state.freePlate;
  const before = computePlate(s.items);
  s.items.push(id);
  s.prev = before;
  s.lastAction = buildLabAction('add', id, before, computePlate(s.items));
  pushLabHistory(s, s.lastAction);
  labGuideMark('add', id);
  render();
}
function labRemove(id){
  if(labGuideBlocks('remove', id)) return;
  const s = state.freePlate;
  const idx = s.items.lastIndexOf(id);
  if(idx < 0) return;
  const before = computePlate(s.items);
  s.items.splice(idx, 1);
  s.prev = before;
  s.lastAction = buildLabAction('remove', id, before, computePlate(s.items));
  pushLabHistory(s, s.lastAction);
  labGuideMark('remove', id);
  render();
}
function toggleRecent(){ state.freePlate.recentOpen = !state.freePlate.recentOpen; render(); }

/* ---- left column : food library + plate ---- */
function labLibraryHtml(){
  const step = labGuideStep();
  const g = state.freePlate.guide;
  return `
  <div class="lab-panel card">
    <div class="cmp-lbl">Food options <span>tap ＋ to add · − to remove</span></div>
    <div class="lab-lib" id="cmpLib">
      ${FOODS.map(f => {
        const q = labQtyOf(f.id);
        const primary = f.groups[0];
        const groupClass = 'tag-' + (primary === 'watch' ? 'watch' : primary === 'muscle' ? 'protein' : primary === 'bone' ? 'calcium' : 'heart');
        const isTarget = step && step.food === f.id;
        const dim = step && !isTarget;
        const minusOff = !q || (step && (g.done || !(isTarget && step.action === 'remove')));
        const plusOff  = step && (g.done || !(isTarget && step.action === 'add'));
        return `<div class="lab-food ${groupClass} ${q ? 'on' : ''} ${isTarget ? 'lab-target' : ''} ${dim ? 'lab-dim' : ''}" data-food="${f.id}">
          <div class="lab-food-txt"><b>${shortFoodName(f)}</b><span>${f.kcal} kcal</span></div>
          <div class="lab-step">
            <button class="lab-pm" ${minusOff ? 'disabled' : ''} onclick="labRemove('${f.id}')" aria-label="Remove one ${escapeHtml(shortFoodName(f))}">−</button>
            <span class="lab-qty">${q}</span>
            <button class="lab-pm add" ${plusOff ? 'disabled' : ''} onclick="labAdd('${f.id}')" aria-label="Add one ${escapeHtml(shortFoodName(f))}">＋</button>
          </div>
        </div>`;
      }).join('')}
    </div>
  </div>`;
}
function labPlateHtml(){
  const groups = labGroups(state.freePlate.items);
  return `
  <div class="lab-panel card">
    <div class="cmp-lbl">Your plate <span>${state.freePlate.items.length} item${state.freePlate.items.length === 1 ? '' : 's'}</span></div>
    <div class="lab-plate" id="cmpPlate">
      ${groups.length ? groups.map(g => {
        const f = FOOD_BY_ID[g.id];
        return `<div class="lab-pchip">
          <span class="lab-pchip-name">${shortFoodName(f)}${g.qty > 1 ? ` <b>×${g.qty}</b>` : ''}</span>
          <span class="lab-pchip-kcal">${f.kcal * g.qty} kcal</span>
          <span class="lab-pchip-step">
            <button class="lab-pm" onclick="labRemove('${g.id}')" aria-label="Remove one ${escapeHtml(shortFoodName(f))}">−</button>
            <button class="lab-pm add" onclick="labAdd('${g.id}')" aria-label="Add one ${escapeHtml(shortFoodName(f))}">＋</button>
          </span>
        </div>`;
      }).join('') : '<div class="cmp-empty">Add foods from the options to build a plate</div>'}
    </div>
  </div>`;
}

/* ---- right column : Live Nutrition Impact Dashboard ---- */
function labCardsHtml(){
  const s = state.freePlate;
  const cur = computePlate(s.items);
  const prev = s.prev;   // totals before the most recent action (null on first load)
  return `<div class="lab-cards">
    ${LAB_NUTRIENTS.map(cfg => {
      const now = cur[cfg.key], was = prev ? prev[cfg.key] : now;
      const changed = prev != null && now !== was;
      const st = nutrientStatus(cfg, now);
      const chgClass = changed ? (now > was ? 'chg-up' : 'chg-down') : '';
      const deltaHtml = changed
        ? `<span class="lab-delta ${now > was ? 'up' : 'down'}">${now > was ? '▲' : '▼'} ${labSigned(now - was, cfg.dp)} ${cfg.unit}</span>`
        : '';
      const foot = changed
        ? `<span class="lab-transition">${labFmt(was, cfg.dp)} ${cfg.unit} → ${labFmt(now, cfg.dp)} ${cfg.unit}</span>`
        : `<span class="lab-transition muted">Latest change: none</span>`;
      return `<div class="lab-card ${st.key} ${chgClass}">
        <div class="lab-c-top">
          <span class="lab-c-label">${cfg.label}</span>
          <span class="lab-status ${st.key}">${st.text}</span>
        </div>
        <div class="lab-val-row">
          <b class="lab-val"><span class="lab-num" data-from="${was}" data-to="${now}" data-dp="${cfg.dp}">${labFmt(changed ? was : now, cfg.dp)}</span><i>${cfg.unit}</i></b>
          ${deltaHtml}
        </div>
        <div class="lab-bar"><i class="lab-bar-fill ${st.key}" style="width:${labPct(cfg, was)}%" data-w="${labPct(cfg, now)}"></i></div>
        <div class="lab-c-foot">${foot}</div>
      </div>`;
    }).join('')}
  </div>`;
}
function labStripHtml(){
  const a = state.freePlate.lastAction;
  if(!a) return '';
  const rows = a.deltas.length
    ? a.deltas.map(d => `<span class="lab-sr-name">${d.label}</span><span class="lab-sr-val ${d.delta > 0 ? 'up' : 'down'}">${d.delta > 0 ? '▲' : '▼'} ${labSigned(d.delta, d.dp)} ${d.unit}</span>`).join('')
    : '<span class="lab-sr-name">Totals unchanged</span><span class="lab-sr-val">—</span>';
  return `<div class="lab-strip ${a.dir === 'remove' ? 'rm' : ''}" id="labStrip">
    <div class="lab-strip-h">${escapeHtml(a.name.toUpperCase())} ${a.dir === 'add' ? 'ADDED' : 'REMOVED'}${a.qty > 1 ? ` · ${a.qty} on plate` : ''}</div>
    <div class="lab-strip-rows">${rows}</div>
  </div>`;
}
function labInsightHtml(){
  const a = state.freePlate.lastAction;
  if(!a || a.dir !== 'add' || !a.insight) return '';
  return `<div class="lab-insight"><span class="lab-insight-l">Food insight · ${escapeHtml(a.name)}</span>${a.insight}</div>`;
}
function labRecentHtml(){
  const s = state.freePlate;
  if(!s.history.length) return '';
  return `<div class="lab-recent">
    <button class="lab-recent-h" onclick="toggleRecent()" aria-expanded="${s.recentOpen}">
      <span>Recent changes</span><span class="lab-chev ${s.recentOpen ? 'open' : ''}">${ICONS.chevron}</span>
    </button>
    ${s.recentOpen ? `<div class="lab-recent-body">
      ${s.history.map(h => `<div class="lab-rc">
        <div class="lab-rc-h">${h.dir === 'add' ? '+' : '−'} ${escapeHtml(h.name)}</div>
        <div class="lab-rc-d">${h.deltas.length ? h.deltas.slice(0, 3).map(d => `${d.label} ${labSigned(d.delta, d.dp)} ${d.unit}`).join(' | ') : 'Totals unchanged'}</div>
      </div>`).join('')}
    </div>` : ''}
  </div>`;
}
function labSummaryHtml(){
  const items = state.freePlate.items;
  if(items.length < 3) return '';
  const t = computePlate(items);
  const energy = [
    { label:'Carbohydrates', kcal:t.carbs * 4 },
    { label:'Protein',       kcal:t.protein * 4 },
    { label:'Fat',           kcal:t.fat * 9 },
  ].sort((a, b) => b.kcal - a.kcal)[0].label;
  const nuts = LAB_NUTRIENTS.filter(n => n.key !== 'kcal').map(n => ({
    label:n.label,
    fill:t[n.key] / n.balHi,                                   // how fully the nutrient is delivered
    shortfall:t[n.key] < n.balLo ? (n.balLo - t[n.key]) / n.balLo : -1,  // >0 only when below balanced
  }));
  const strongest = nuts.slice().sort((a, b) => b.fill - a.fill)[0].label;
  const low = nuts.filter(n => n.shortfall > 0).sort((a, b) => b.shortfall - a.shortfall)[0];
  const attention = low ? low.label : 'No shortfalls — plate is well balanced';
  const topFood = labGroups(items)
    .map(g => ({ name:shortFoodName(FOOD_BY_ID[g.id]), kcal:(FOOD_BY_ID[g.id].kcal || 0) * g.qty }))
    .sort((a, b) => b.kcal - a.kcal)[0];
  const row = (k, v) => `<div class="lab-sum-row"><span>${k}</span><b>${v}</b></div>`;
  return `<div class="lab-summary">
    <div class="lab-summary-h">Your plate so far</div>
    ${row('Highest contribution', energy)}
    ${row('Strongest nutrient', strongest)}
    ${row('Needs attention', attention)}
    ${row('Largest calorie contributor', topFood ? topFood.name : '—')}
  </div>`;
}
function labDashboardHtml(){
  return `
  <div class="lab-right">
    <div class="lab-dash-h">Live Nutrition Impact</div>
    ${labStripHtml()}
    ${labCardsHtml()}
    ${labInsightHtml()}
    ${labSummaryHtml()}
    ${labRecentHtml()}
  </div>`;
}

function labGuidePanel(){
  const g = state.freePlate.guide;
  const step = labGuideStep();
  const dots = LAB_GUIDE.map((_, i) =>
    `<span class="lg-dot ${g.doneSteps[i] ? 'done' : ''} ${step && i === g.step ? 'cur' : ''}"></span>`).join('');
  if(!step){
    return `<div class="lab-guide complete">
      <div class="lg-top"><span class="lg-chip">Exploration complete</span><span class="lg-dots">${dots}</span></div>
      <p class="lg-observe">${INSTRUCTION_ICON} You saw how single foods move the nutrition values. Now take the challenge.</p>
    </div>`;
  }
  const f = FOOD_BY_ID[step.food];
  return `<div class="lab-guide">
    <div class="lg-top"><span class="lg-chip">Guided step ${g.step + 1} of ${LAB_GUIDE.length}</span><span class="lg-dots">${dots}</span></div>
    <p class="lg-prompt">${step.instruction}</p>
    ${g.done
      ? `<p class="lg-observe">${INSTRUCTION_ICON} ${step.done}</p>`
      : `<p class="lg-hint">Tap <b>${step.action === 'add' ? '＋' : '−'}</b> on <b>${shortFoodName(f)}</b> in the food list.</p>`}
  </div>`;
}
function labGuideCta(){
  const g = state.freePlate.guide;
  const step = labGuideStep();
  if(!step) return `<button class="btn btn-lg" onclick="beginDecision()">Take the Challenge →</button>`;
  if(g.done){
    const isLast = g.step >= LAB_GUIDE.length - 1;
    return `<button class="btn btn-lg" onclick="labGuideNext()">${isLast ? 'Finish exploration' : 'Next prompt'} →</button>`;
  }
  return `<button class="btn btn-lg" disabled title="Complete the current prompt first">Take the Challenge →</button>`;
}
function screen17(){
  return `
  <div class="lab">
    ${instructionCard('Add or remove foods and observe which nutrient values increase or decrease in the dashboard.')}
    ${labGuidePanel()}
    <div class="lab-grid">
      <div class="lab-left">${labLibraryHtml()}</div>
      ${labDashboardHtml()}
    </div>
    <div class="btn-block-nav">
      <button class="btn btn-secondary" onclick="goTo(14)">← Back</button>
      ${labGuideCta()}
    </div>
  </div>`;
}
function animateNumber(el, from, to, dp){
  const dur = 620, t0 = performance.now();
  const ease = x => 1 - Math.pow(1 - x, 3);
  function step(now){
    const p = Math.min(1, (now - t0) / dur);
    el.textContent = labFmt(from + (to - from) * ease(p), dp);
    if(p < 1) requestAnimationFrame(step);
    else el.textContent = labFmt(to, dp);
  }
  requestAnimationFrame(step);
}
function wireLab(){
  const lib = document.getElementById('cmpLib');
  const plate = document.getElementById('cmpPlate');
  makeDraggable(lib, 'food');
  wireDropZone(plate, id => labAdd(id));
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  $all('.lab-num').forEach(el => {
    const from = parseFloat(el.dataset.from), to = parseFloat(el.dataset.to), dp = +el.dataset.dp;
    if(reduce || from === to){ el.textContent = labFmt(to, dp); return; }
    animateNumber(el, from, to, dp);
  });
  $all('.lab-bar-fill').forEach(el => {
    const w = el.dataset.w; if(w == null) return;
    if(reduce){ el.style.width = w + '%'; return; }
    requestAnimationFrame(() => { el.style.width = w + '%'; });
  });
  const strip = document.getElementById('labStrip');
  if(strip) setTimeout(() => strip.classList.add('hide'), 3600);
}

/* ============================================================
   SCREEN 18 — Create My Plate — Decision Challenge
   ============================================================ */
/* ---- monochromatic inline icons used only by this screen ---- */
const DC_ICONS = {
  target: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/></svg>`,
  bulb:   `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6"/><path d="M10 21h4"/><path d="M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.4 1 2.5h6c0-1.1.3-1.8 1-2.5A6 6 0 0 0 12 3z"/></svg>`,
  check:  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13l4 4L19 7"/></svg>`,
  arrowUp:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5"/><path d="M6 11l6-6 6 6"/></svg>`,
  arrowDn:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14"/><path d="M6 13l6 6 6-6"/></svg>`,
  dash:   `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 12h12"/></svg>`,
};

/* ============================================================
   Change tracking — every metric is measured against the CAPTURED
   starting plate, so a multiset diff gives us added/removed foods
   and the number of "food changes" used.
   ============================================================ */
function multiset(ids){ const m = {}; ids.forEach(id => m[id] = (m[id] || 0) + 1); return m; }
function plateDiff(startIds, curIds){
  const s = multiset(startIds), c = multiset(curIds), added = [], removed = [];
  Object.keys(c).forEach(id => { for(let i = 0; i < (c[id] - (s[id] || 0)); i++) added.push(id); });
  Object.keys(s).forEach(id => { for(let i = 0; i < (s[id] - (c[id] || 0)); i++) removed.push(id); });
  return { added, removed, count:added.length + removed.length };
}
function decChanges(){ return plateDiff(state.decision.startItems, state.decision.builder.items); }
function decStartTotals(){ return computePlate(state.decision.startItems); }
function decNowTotals(){ return computePlate(state.decision.builder.items); }

/* ---- add / remove foods (locked once the challenge is solved) ---- */
function decRecordChange(dir, id, before, after){
  const d = state.decision, f = FOOD_BY_ID[id];
  const deltas = [];
  const push = (k, lbl, unit) => { const dv = after[k] - before[k]; if(dv) deltas.push({ lbl, dv, unit }); };
  push('kcal', 'Calories', ''); push('protein', 'Protein', 'g'); push('carbs', 'Carbs', 'g'); push('fat', 'Fats', 'g');
  if(after.variety !== before.variety) deltas.push({ lbl:'Variety', dv:after.variety - before.variety, unit:'' });
  const change = { dir, id, name:shortFoodName(f), deltas, before, sentence:decChangeSentence(f, dir, deltas) };
  d.lastChange = change;
  d.log = [change, ...d.log].slice(0, 6);
}
function decChangeSentence(f, dir, deltas){
  const name = shortFoodName(f);
  if(!deltas.length) return `${name} ${dir === 'add' ? 'added' : 'removed'}: the totals did not change.`;
  const up = deltas.filter(x => x.dv > 0).map(x => x.lbl);
  const down = deltas.filter(x => x.dv < 0).map(x => x.lbl);
  const list = arr => arr.length === 1 ? arr[0] : arr.slice(0, -1).join(', ') + ' and ' + arr[arr.length - 1];
  const parts = [];
  if(up.length) parts.push(`${list(up)} increased`);
  if(down.length) parts.push(`${list(down)} decreased`);
  return `${name} ${dir === 'add' ? 'added' : 'removed'}: ${parts.join(', but ')}.`;
}
function decAdd(id){
  const d = state.decision;
  if(!FOOD_BY_ID[id] || d.done[d.idx]) return;
  const before = decNowTotals();
  d.builder.items.push(id);
  d.submission = null;                       // any edit dismisses a retry banner
  decRecordChange('add', id, before, decNowTotals());
  render();
}
function decRemove(i){
  const d = state.decision;
  if(d.done[d.idx]) return;
  const id = d.builder.items[i]; if(id == null) return;
  const before = decNowTotals();
  d.builder.items.splice(i, 1);
  d.submission = null;
  decRecordChange('remove', id, before, decNowTotals());
  render();
}

/* ---- live status: is the success condition currently met? ---- */
function decTargetMet(ch){
  const start = decStartTotals(), now = decNowTotals();
  switch(ch.type){
    case 'protein':  return now.protein - start.protein >= ch.minDelta;
    case 'calories': return (now.kcal - start.kcal) <= ch.calDelta && Math.abs(now.protein - start.protein) <= ch.proteinTol;
    case 'balance':  return now.variety >= ch.minVariety && now.kcal <= ch.calLimit;
  }
  return false;
}
/* colour band for one dashboard row (see spec §5): good = helps the goal,
   warn = trade-off/caution, bad = rule broken / wrong direction, flat = neutral. */
function decSemantic(ch, key, before, after){
  const delta = after - before;
  if(delta === 0) return 'flat';
  switch(ch.type){
    case 'protein':
      if(key === 'protein') return delta > 0 ? 'good' : 'bad';
      if(key === 'kcal' || key === 'fat') return delta > 0 ? 'warn' : 'flat';
      return 'flat';
    case 'calories':
      if(key === 'kcal') return delta < 0 ? 'good' : 'bad';
      if(key === 'protein') return Math.abs(after - before) > ch.proteinTol ? 'bad' : 'flat';
      if(key === 'fat') return delta < 0 ? 'good' : 'warn';
      return 'flat';
    case 'balance':
      if(key === 'variety') return delta > 0 ? 'good' : 'warn';
      if(key === 'kcal') return after > ch.calLimit ? 'bad' : 'flat';
      return 'flat';
  }
  return 'flat';
}

/* ============================================================
   Enter / advance / reset
   ============================================================ */
function decStart(i, seed){
  const d = state.decision, ch = DECISION_CHALLENGES[i];
  d.idx = i; d.phase = 'edit'; d.attempts = 0; d.submission = null; d.completed = false;
  d.hintIndex = 0; d.hintOpen = false; d.reviewOpen = false;
  d.log = []; d.lastChange = null;
  d.done[i] = false; d.reflection[i] = null; d.reflectionTries[i] = 0;
  const items = seed && seed.length ? [...seed] : [...ch.startPlate];   // Challenge 1 carries the Free Experiment plate
  d.startItems = [...items];
  d.builder = { items:[...items] };
}
/* Enter the Decision Challenge, carrying the Free Experiment plate into Challenge 1 on first entry only. */
function beginDecision(){
  const d = state.decision;
  if(!d.started){ d.started = true; decStart(0, state.freePlate.items); }
  goTo(18);
}
function decReset(){
  const d = state.decision;
  d.builder = { items:[...d.startItems] };
  d.attempts = 0; d.submission = null; d.log = []; d.lastChange = null;
  d.reviewOpen = false; d.phase = 'edit';
  d.done[d.idx] = false; d.reflection[d.idx] = null; d.reflectionTries[d.idx] = 0;
  render();
}
function decNext(){
  const d = state.decision;
  if(d.idx >= DECISION_CHALLENGES.length - 1){
    const cp = decNowTotals();
    d.finalPlate = { ids:[...d.builder.items], kcal:cp.kcal, protein:cp.protein, carbs:cp.carbs, fat:cp.fat, variety:cp.variety };
    state.finalPlate = d.finalPlate;
    d.completed = true;
    render();
    return;
  }
  decStart(d.idx + 1);
  render();
}

/* ---- hints (progressive, never auto-revealed) ---- */
function decToggleHint(){ const d = state.decision; d.hintOpen = !d.hintOpen; if(d.hintOpen && d.hintIndex === 0) d.hintIndex = 1; render(); }
function decNextHint(){ const d = state.decision, ch = DECISION_CHALLENGES[d.idx]; if(d.hintIndex < ch.hints.length) d.hintIndex++; render(); }
function decOpenHint(){ const d = state.decision; d.submission = null; d.hintOpen = true; if(d.hintIndex === 0) d.hintIndex = 1; render(); }

/* ============================================================
   Check My Plate — evaluation into one of four result states
   ============================================================ */
function decEvaluate(ch){
  const start = decStartTotals(), now = decNowTotals(), diff = decChanges();
  if(ch.type === 'protein'){
    const delta = now.protein - start.protein;
    const met = delta >= ch.minDelta, within = diff.count <= ch.maxChanges;
    if(met && within) return { state:'correct', delta, diff };
    if(met && !within) return { state:'limit', delta, changes:diff.count, diff };
    if(delta > 0)      return { state:'incorrect', delta, need:ch.minDelta - delta, diff };
    return { state:'noimprove', delta, diff };
  }
  if(ch.type === 'calories'){
    const cd = now.kcal - start.kcal, reduced = -cd, pDrift = now.protein - start.protein;
    const metCal = cd <= ch.calDelta, pOk = Math.abs(pDrift) <= ch.proteinTol;
    if(metCal && pOk)  return { state:'correct', reduced, diff };
    if(metCal && !pOk) return { state:'limit', reduced, pDrift, diff };
    if(cd < 0)         return { state:'incorrect', reduced, need:(-ch.calDelta) - reduced, pOk, diff };
    return { state:'noimprove', cd, diff };
  }
  if(ch.type === 'balance'){
    const over = now.kcal - ch.calLimit;
    const metVar = now.variety >= ch.minVariety;
    if(metVar && over <= 0) return { state:'correct', variety:now.variety, diff };
    if(metVar && over > 0)  return { state:'limit', over, diff };
    if(now.variety > start.variety) return { state:'incorrect', need:ch.minVariety - now.variety, over, diff };
    return { state:'noimprove', diff };
  }
  return { state:'noimprove', diff };
}
function decCheck(){
  const d = state.decision, ch = DECISION_CHALLENGES[d.idx];
  if(d.done[d.idx] || decChanges().count === 0) return;
  d.attempts++;
  const res = decEvaluate(ch);
  d.submission = res;
  if(res.state === 'correct'){ d.done[d.idx] = true; d.reviewOpen = false; }
  else if(d.attempts >= 2){ d.hintOpen = true; if(d.hintIndex === 0) d.hintIndex = 1; }
  render();
  const focusEl = document.querySelector('.dc-result[tabindex], .dc-overlay-card');
  if(focusEl) focusEl.focus();
}
function decToggleReview(){ state.decision.reviewOpen = !state.decision.reviewOpen; render(); }

/* ============================================================
   Reflection — question + options generated from the actual changes
   ============================================================ */
function decReflection(ch){
  const d = state.decision, diff = plateDiff(d.startItems, d.builder.items);
  if(ch.reflect.style === 'fixed'){
    return { q:ch.reflect.q, confirm:ch.reflect.confirm,
      options:ch.reflect.options.map(o => ({ text:o.text, correct:!!o.correct })) };
  }
  const metric = ch.reflect.metric;
  const contrib = (dir, id) => {
    const f = FOOD_BY_ID[id];
    if(metric === 'protein') return dir === 'add' ? f.protein : -f.protein;
    return dir === 'add' ? foodNutrientTags(f).length : 0;               // variety: new groups a food can bring
  };
  const foodOpts = [];
  diff.added.forEach(id => foodOpts.push({ text:`Adding ${shortFoodName(FOOD_BY_ID[id])}`, score:contrib('add', id) }));
  diff.removed.forEach(id => foodOpts.push({ text:`Removing ${shortFoodName(FOOD_BY_ID[id])}`, score:contrib('remove', id) }));
  let bi = 0; foodOpts.forEach((o, i) => { if(o.score > foodOpts[bi].score) bi = i; });
  const options = foodOpts.map((o, i) => ({ text:o.text, correct:i === bi }));
  if(foodOpts.length >= 2) options.push({ text:'Both changes contributed equally', correct:false });
  const distract = metric === 'protein'
    ? ['None of my changes affected protein.', 'Only the calorie total changed.']
    : ['Only the calorie total changed.', 'None of my changes added a nutrient group.'];
  for(const t of distract){ if(options.length >= 3) break; options.push({ text:t, correct:false }); }
  return { q:ch.reflect.q, confirm:ch.reflect.confirm, options };
}
function decAnswerReflection(i){
  const d = state.decision, idx = d.idx, rq = decReflection(DECISION_CHALLENGES[idx]);
  if(rq.options[i].correct){ d.reflection[idx] = i; }
  else { d.reflection[idx] = i; d.reflectionTries[idx] = (d.reflectionTries[idx] || 0) + 1; }
  render();
}
function decReflectionCorrect(){
  const d = state.decision, sel = d.reflection[d.idx];
  if(sel == null) return false;
  return !!decReflection(DECISION_CHALLENGES[d.idx]).options[sel].correct;
}

/* ============================================================
   Number formatting helpers for the dashboard
   ============================================================ */
function decSigned(v){ return (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v); }
function decArrow(delta){ return delta > 0 ? DC_ICONS.arrowUp : delta < 0 ? DC_ICONS.arrowDn : DC_ICONS.dash; }

/* ============================================================
   Screen 18 — render
   ============================================================ */
function screen18(){
  const d = state.decision;
  if(d.completed) return renderDecisionComplete();
  const ch = DECISION_CHALLENGES[d.idx];
  const solved = d.done[d.idx];
  const sub = d.submission;
  const overlay = sub && sub.state === 'correct';   // success uses an overlay that keeps the workspace visible behind
  const banner  = sub && sub.state !== 'correct';   // retry states use an inline banner
  return `
  <div class="dc">
    ${decMissionCard(d, ch)}
    ${d.hintOpen ? decHintPanel(d, ch) : ''}
    ${banner ? decResultBanner(ch, sub) : ''}
    <div class="dc-main ${solved ? 'is-locked' : ''}">
      ${decLibrary()}
      ${decPlate(d, ch)}
      <div class="dc-side">
        ${decDashboard(d, ch)}
        ${decTracker(d, ch)}
      </div>
    </div>
    ${decActions(d, ch, solved)}
    ${overlay ? decSuccessOverlay(d, ch, sub) : ''}
  </div>`;
}

function decMissionCard(d, ch){
  const diff = decChanges();
  const target = ch.target === 'kcal' ? 'CALORIES' : ch.target === 'variety' ? 'VARIETY' : 'PROTEIN';
  let ruleChip;
  if(ch.type === 'protein')       ruleChip = `Change limit <b class="${diff.count > ch.maxChanges ? 'over' : ''}">${diff.count}/${ch.maxChanges}</b>`;
  else if(ch.type === 'calories') ruleChip = `Protein rule <b>within ±${ch.proteinTol} g</b>`;
  else                            ruleChip = `Calorie limit <b class="${decNowTotals().kcal > ch.calLimit ? 'over' : ''}">${decNowTotals().kcal}/${ch.calLimit}</b>`;
  return `
  <div class="dc-mission">
    <div class="dc-mission-ic">${DC_ICONS.target}</div>
    <div class="dc-mission-body">
      <div class="dc-mission-top">
        <span class="dc-chip">Challenge ${d.idx + 1} of ${DECISION_CHALLENGES.length}</span>
        <span class="dc-target">Target: ${target}</span>
        <span class="dc-dots">${DECISION_CHALLENGES.map((c, i) => `<span class="dc-dot ${d.done[i] ? 'done' : ''} ${i === d.idx ? 'cur' : ''}"></span>`).join('')}</span>
      </div>
      <p class="dc-goal">${ch.goal}</p>
      <div class="dc-mission-meta">
        <span class="dc-meta-chip">Success target <b>${ch.successLabel}</b></span>
        <span class="dc-meta-chip">${ruleChip}</span>
        <button class="dc-hint-btn ${d.hintOpen ? 'open' : ''}" onclick="decToggleHint()">${DC_ICONS.bulb} Need a hint?</button>
      </div>
    </div>
  </div>`;
}

function decHintPanel(d, ch){
  const shown = ch.hints.slice(0, d.hintIndex);
  const more = d.hintIndex < ch.hints.length;
  return `
  <div class="dc-hints" role="region" aria-label="Hints">
    <div class="dc-hints-head"><span>${DC_ICONS.bulb} Hint ${Math.max(1, d.hintIndex)} of ${ch.hints.length}</span>
      <button class="dc-hints-x" onclick="decToggleHint()" aria-label="Close hints">✕</button></div>
    <div class="dc-hints-list">
      ${shown.map((h, i) => `<div class="dc-hint-item"><span class="dc-hint-n">${i + 1}</span><p>${h}</p></div>`).join('')}
    </div>
    ${more ? `<button class="btn btn-secondary btn-sm dc-hint-next" onclick="decNextHint()">Show next hint</button>`
           : `<p class="dc-hint-done">That is every hint for this challenge.</p>`}
  </div>`;
}

function decLibrary(){
  return `
  <div class="dc-card dc-lib-card">
    <div class="dc-card-h">Food library <span>tap to add · drag onto the plate</span></div>
    <div class="dc-lib" id="cmpLib">
      ${FOODS.map(f => decFoodChip(f)).join('')}
    </div>
  </div>`;
}
function decGroupClass(f){
  const primary = f.groups[0];
  return 'tag-' + (primary === 'watch' ? 'watch' : primary === 'muscle' ? 'protein' : primary === 'bone' ? 'calcium' : 'heart');
}
function decGroupIcon(f){
  const primary = f.groups[0];
  const key = primary === 'watch' ? 'watch' : primary === 'muscle' ? 'muscle' : primary === 'bone' ? 'drop' : 'leaf';
  return ICONS[key];
}
function decFoodChip(f){
  const preview = `${shortFoodName(f)} — ${f.kcal} kcal · P ${f.protein}g · C ${f.carbs}g · F ${f.fat}g`;
  return `<button class="dc-food ${decGroupClass(f)}" draggable="true" data-food="${f.id}" onclick="decAdd('${f.id}')" title="${escapeHtml(preview)}">
    <span class="dc-food-dot">${decGroupIcon(f)}</span>
    <span class="dc-food-tx"><b>${shortFoodName(f)}</b><i>${f.kcal} kcal · ${f.protein}g protein</i></span>
    <span class="dc-food-add" aria-hidden="true">＋</span>
  </button>`;
}
function decPlate(d, ch){
  const items = d.builder.items;
  const lastAddId = d.lastChange && d.lastChange.dir === 'add' ? d.lastChange.id : null;
  let firstNew = false;
  return `
  <div class="dc-card dc-plate-card">
    <div class="dc-card-h">Your plate <span>${d.done[d.idx] ? 'challenge solved' : 'tap a food to remove'}</span></div>
    <div class="dc-plate" id="cmpPlate">
      ${items.length ? items.map((id, i) => {
        const f = FOOD_BY_ID[id];
        let isNew = false;
        if(!firstNew && id === lastAddId){ isNew = true; firstNew = true; }   // highlight only the most-recent addition
        return `<button class="dc-pchip ${decGroupClass(f)} ${isNew ? 'just-added' : ''}" onclick="decRemove(${i})" ${d.done[d.idx] ? 'disabled' : ''} title="Remove ${escapeHtml(shortFoodName(f))}">
          <span class="dc-food-dot">${decGroupIcon(f)}</span>${shortFoodName(f)}<span class="dc-pchip-x">✕</span></button>`;
      }).join('') : '<div class="dc-empty">Tap foods from the library to build your plate</div>'}
    </div>
    ${decChangeStrip(d)}
  </div>`;
}
function decChangeStrip(d){
  if(!d.lastChange) return `<div class="dc-strip muted" id="dcStrip">Add or remove a food to see how the plate changes.</div>`;
  const c = d.lastChange;
  const deltas = c.deltas.length
    ? c.deltas.map(x => `<span class="dc-sd ${x.dv > 0 ? 'up' : 'down'}">${x.lbl} ${decSigned(x.dv)}${x.unit}</span>`).join('')
    : '<span class="dc-sd">totals unchanged</span>';
  return `<div class="dc-strip" id="dcStrip"><p class="dc-strip-tx">${escapeHtml(c.sentence)}</p><div class="dc-strip-d">${deltas}</div></div>`;
}

function decDashboard(d, ch){
  const start = decStartTotals(), now = decNowTotals();
  const last = d.lastChange ? d.lastChange.before : null;
  const met = decTargetMet(ch);
  const rows = [
    { key:'kcal', label:'Calories', unit:'' },
    { key:'carbs', label:'Carbs', unit:'g' },
    { key:'protein', label:'Protein', unit:'g' },
    { key:'fat', label:'Fats', unit:'g' },
    { key:'variety', label:'Variety', unit:'' },
  ];
  return `
  <div class="dc-card dc-dash" aria-live="polite">
    <div class="dc-card-h">Live plate impact <span>before → after</span></div>
    <div class="dc-dash-rows">
      ${rows.map(r => {
        const b = start[r.key], a = now[r.key], delta = a - b;
        const sem = decSemantic(ch, r.key, b, a);
        const isTarget = r.key === ch.target;
        const from = last ? last[r.key] : a;
        return `<div class="dc-drow ${sem} ${isTarget ? 'target' : ''} ${delta !== 0 ? 'changed' : ''}">
          <span class="dc-drow-l">${r.label}</span>
          <span class="dc-drow-v"><i>${b}${r.unit}</i><em>→</em><b class="dc-num" data-from="${from}" data-to="${a}">${a}${r.unit}</b></span>
          <span class="dc-drow-d ${sem}">${delta !== 0 ? `${decArrow(delta)}<span>${decSigned(delta)}${r.unit}</span>` : `<span class="muted">—</span>`}</span>
          ${isTarget && met ? `<span class="dc-met">${DC_ICONS.check} Target met</span>` : ''}
        </div>`;
      }).join('')}
    </div>
  </div>`;
}

function decTracker(d, ch){
  const start = decStartTotals(), now = decNowTotals(), diff = decChanges();
  const rows = [];
  const row = (ok, warn, txt) => rows.push({ ok, warn, txt });
  if(ch.type === 'protein'){
    const delta = now.protein - start.protein;
    row(delta > 0, false, delta > 0 ? `Protein increased (+${delta} g)` : 'Protein not increased yet');
    if(delta >= ch.minDelta) row(true, false, `+${ch.minDelta} g target achieved`);
    else row(false, true, `Increase protein by ${Math.max(0, ch.minDelta - delta)} g more`);
    if(diff.count > ch.maxChanges) row(false, false, `Change limit exceeded: ${diff.count}/${ch.maxChanges}`, true);
    else row(true, false, `Changes remaining: ${ch.maxChanges - diff.count}`);
  } else if(ch.type === 'calories'){
    const cd = now.kcal - start.kcal, reduced = -cd, drift = Math.abs(now.protein - start.protein);
    row(cd < 0, false, cd < 0 ? `Calories reduced (${cd} kcal)` : 'Calories not reduced yet');
    if(reduced >= -ch.calDelta) row(true, false, `−${-ch.calDelta} kcal target achieved`);
    else row(false, true, `Reduce ${Math.max(0, (-ch.calDelta) - reduced)} more kcal`);
    if(drift <= ch.proteinTol) row(true, false, `Protein preserved (±${drift} g)`);
    else row(false, false, `Protein drifted ${drift} g — keep within ${ch.proteinTol} g`);
  } else {
    const varDelta = now.variety - start.variety;
    row(varDelta > 0, false, varDelta > 0 ? `Variety increasing (+${varDelta})` : 'Variety unchanged so far');
    if(now.variety >= ch.minVariety) row(true, false, `${ch.minVariety} nutrient groups reached`);
    else row(false, true, `Add ${ch.minVariety - now.variety} more nutrient group(s)`);
    if(now.kcal <= ch.calLimit) row(true, false, `Within calorie limit (${now.kcal}/${ch.calLimit})`);
    else row(false, false, `Over calorie limit by ${now.kcal - ch.calLimit} kcal`);
  }
  return `
  <div class="dc-card dc-track">
    <div class="dc-card-h">Challenge status</div>
    <div class="dc-track-list">
      ${rows.map(r => {
        const icon = r.ok ? DC_ICONS.check : r.warn ? '△' : '✕';
        const cls = r.ok ? 'ok' : r.warn ? 'warn' : 'bad';
        return `<div class="dc-track-row ${cls}"><span class="dc-track-ic">${r.ok ? DC_ICONS.check : icon}</span>${r.txt}</div>`;
      }).join('')}
    </div>
  </div>`;
}

function decActions(d, ch, solved){
  const changed = decChanges().count > 0;
  return `
  <div class="dc-actions">
    <button class="btn btn-secondary btn-sm" onclick="goTo(17)">← Back</button>
    <div class="dc-actions-r">
      <button class="btn btn-secondary btn-sm" onclick="decReset()">Reset Challenge</button>
      <button class="btn btn-lg" ${changed && !solved ? '' : 'disabled'} onclick="decCheck()"
        ${!changed ? 'title="Make at least one food change first"' : ''}>Check My Plate</button>
    </div>
  </div>`;
}

/* State A: success overlay — plate + dashboard stay visible (blurred) behind it. */
function decSuccessOverlay(d, ch, sub){
  const diff = sub.diff || decChanges();
  const start = decStartTotals(), now = decNowTotals();
  const changesList = [
    ...diff.removed.map(id => `Removed ${shortFoodName(FOOD_BY_ID[id])}`),
    ...diff.added.map(id => `Added ${shortFoodName(FOOD_BY_ID[id])}`),
  ];
  const headline = ch.type === 'protein' ? `Protein increased from ${start.protein} g to ${now.protein} g.`
    : ch.type === 'calories' ? `Calories dropped from ${start.kcal} to ${now.kcal} kcal, protein held at ${now.protein} g.`
    : `Your plate now covers ${now.variety} nutrient groups at ${now.kcal} kcal.`;
  const tradeoff = decTradeoff(ch, start, now);
  const rq = decReflection(ch);
  const sel = d.reflection[d.idx];
  const reflectCorrect = decReflectionCorrect();
  const tries = d.reflectionTries[d.idx] || 0;
  const isLast = d.idx >= DECISION_CHALLENGES.length - 1;
  return `
  <div class="dc-overlay">
    <div class="dc-overlay-card card" tabindex="-1">
      <div class="dc-success-h">${DC_ICONS.check} Challenge complete</div>
      <p class="dc-success-lead">${headline}</p>
      <div class="dc-success-cols">
        <div class="dc-success-changes">
          <span class="dc-mini-h">Your changes</span>
          <ul>${changesList.map(c => `<li>${c}</li>`).join('') || '<li>No changes recorded</li>'}</ul>
          ${tradeoff ? `<p class="dc-tradeoff"><b>Trade-off:</b> ${tradeoff}</p>` : ''}
          ${d.reviewOpen ? decReviewDetail(d) : ''}
        </div>
        <div class="dc-reflect">
          <span class="dc-mini-h">${DC_ICONS.bulb} Reflection</span>
          <p class="dc-reflect-q">${rq.q}</p>
          <div class="dc-reflect-opts">
            ${rq.options.map((o, i) => {
              const chosen = sel === i;
              const cls = chosen ? (o.correct ? 'good' : 'bad') : '';
              return `<button class="dc-reflect-opt ${cls}" ${reflectCorrect && !o.correct ? 'disabled' : ''} onclick="decAnswerReflection(${i})">${o.text}</button>`;
            }).join('')}
          </div>
          ${reflectCorrect ? `<p class="dc-reflect-fb good">${rq.confirm}</p>`
            : (sel != null && tries > 0) ? `<p class="dc-reflect-fb warn">Look again at the Before → After values. Which change caused the largest ${ch.target === 'variety' ? 'gain in variety' : ch.target === 'kcal' ? 'change' : 'protein increase'}?</p>` : ''}
        </div>
      </div>
      <div class="dc-overlay-nav">
        <button class="btn btn-secondary btn-sm" onclick="decToggleReview()">${d.reviewOpen ? 'Hide details' : 'Review My Changes'}</button>
        <button class="btn btn-lg" ${reflectCorrect ? '' : 'disabled'} onclick="decNext()"
          ${reflectCorrect ? '' : 'title="Answer the reflection correctly to continue"'}>${isLast ? 'Finish Challenges →' : 'Continue →'}</button>
      </div>
    </div>
  </div>`;
}
function decReviewDetail(d){
  if(!d.log.length) return '';
  return `<div class="dc-review">
    <span class="dc-mini-h">Change log</span>
    ${[...d.log].reverse().map(c => `<div class="dc-review-row">${escapeHtml(c.sentence)}</div>`).join('')}
  </div>`;
}
function decTradeoff(ch, start, now){
  if(ch.type === 'protein'){
    const bits = [];
    if(now.kcal > start.kcal) bits.push(`calories rose ${now.kcal - start.kcal} kcal`);
    if(now.fat > start.fat) bits.push(`fats rose ${now.fat - start.fat} g`);
    return bits.length ? bits.join(' and ') + '.' : '';
  }
  if(ch.type === 'calories'){
    const bits = [];
    if(now.variety < start.variety) bits.push(`variety fell to ${now.variety} groups`);
    if(now.fibre < start.fibre) bits.push(`fibre dropped ${start.fibre - now.fibre} g`);
    return bits.length ? bits.join(' and ') + '.' : '';
  }
  if(now.kcal > start.kcal) return `calories rose ${now.kcal - start.kcal} kcal to add the variety.`;
  return '';
}

/* Inline retry banner — States B (not quite), C (rule missed), D (no improvement). */
function decResultBanner(ch, sub){
  let title, body, nudge;
  if(sub.state === 'incorrect'){
    if(ch.type === 'protein'){ title = 'Not quite yet'; body = `Protein increased by only ${sub.delta} g. You need another ${sub.need} g to complete the challenge.`; nudge = 'Compare foods with a higher protein contribution.'; }
    else if(ch.type === 'calories'){ title = 'Not quite yet'; body = `You cut ${sub.reduced} kcal so far${sub.pOk ? '' : ', but protein has drifted too far'}. Reduce about ${sub.need} more kcal.`; nudge = 'Look for an empty-calorie food to remove.'; }
    else { title = 'Not quite yet'; body = `You need ${sub.need} more nutrient group(s)${sub.over > 0 ? `, and you are ${sub.over} kcal over the limit` : ''}.`; nudge = 'Add a low-calorie food that brings a new nutrient group.'; }
  } else if(sub.state === 'limit'){
    if(ch.type === 'protein'){ title = 'Target met, rule missed'; body = `You increased protein by ${sub.delta} g, but used ${sub.changes} changes.`; nudge = 'Could one high-protein replacement do the work of two additions?'; }
    else if(ch.type === 'calories'){ title = 'Target met, rule missed'; body = `You reduced calories enough, but protein moved ${decSigned(sub.pDrift)} g — outside the ±${ch.proteinTol} g rule.`; nudge = 'Cut calories from a food that carries little protein.'; }
    else { title = 'Target met, rule missed'; body = `You reached the variety goal, but the plate is ${sub.over} kcal over the ${ch.calLimit} kcal limit.`; nudge = 'Swap out a calorie-heavy food for a lighter one.'; }
  } else {
    title = 'The plate changed, but the target did not';
    body = ch.type === 'protein' ? 'Your changes did not increase protein.'
      : ch.type === 'calories' ? 'Your changes did not reduce calories.'
      : 'Your changes did not add a new nutrient group.';
    nudge = ch.type === 'protein' ? 'Check the protein values of the foods you added and removed.'
      : ch.type === 'calories' ? 'Check the calorie values of the foods you added and removed.'
      : 'Check which nutrient groups each food brings.';
  }
  return `
  <div class="dc-result ${sub.state}" role="status" tabindex="-1">
    <div class="dc-result-tx">
      <b>${title}</b>
      <p>${body}</p>
      <p class="dc-result-nudge">Nudge: ${nudge}</p>
    </div>
    <div class="dc-result-btns">
      <button class="btn btn-secondary btn-sm" onclick="decOpenHint()">Open Hint</button>
      <button class="btn btn-sm" onclick="decTryAgain()">Try Again</button>
    </div>
  </div>`;
}
function decTryAgain(){ state.decision.submission = null; render(); }

function wireDecision(){
  const lib = document.getElementById('cmpLib');
  const plate = document.getElementById('cmpPlate');
  makeDraggable(lib, 'food');
  wireDropZone(plate, id => decAdd(id));
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  $all('.dc-num').forEach(el => {
    const from = parseFloat(el.dataset.from), to = parseFloat(el.dataset.to);
    if(reduce || from === to) return;
    const suffix = el.textContent.replace(/^[-0-9.]+/, '');
    animateNumber({ set textContent(v){ el.textContent = v + suffix; } }, from, to, 0);
  });
  const strip = document.getElementById('dcStrip');
  if(strip && strip.classList.contains('dc-strip') && !strip.classList.contains('muted')){
    setTimeout(() => strip.classList.add('collapsed'), 3000);
  }
}
function renderDecisionComplete(){
  const caps = [
    'Raised a nutrient with a purposeful change',
    'Cut calories while protecting protein',
    'Balanced the plate across nutrient groups',
  ];
  return `
  <div class="dc dc-complete">
    <div class="dc-complete-card card">
      <div class="dc-success-h">${DC_ICONS.check} All three challenges complete</div>
      <h3>You changed the plate with purpose.</h3>
      <div class="dc-caps">
        ${caps.map(c => `<div class="dc-cap"><span>${DC_ICONS.check}</span>${c}</div>`).join('')}
      </div>
      <p class="dc-takeaway">There is often more than one way to improve a plate. The Before → After dashboard helps you explain exactly what each change did — and why.</p>
      <p class="dc-transition">Energy needs also change from one person and situation to another.</p>
    </div>
    <div class="dc-actions">
      <button class="btn btn-secondary btn-sm" onclick="goTo(17)">← Back</button>
      <button class="btn btn-lg" onclick="goTo(16)">Become an Energy Detective →</button>
    </div>
  </div>`;
}

/* ============================================================
   SCREEN 19 — What Did You Discover? (compact final experience)
   ============================================================ */
/* Five result parameters derived from actual play. */
function discoverScores(){
  const mm = state.macroMicro;
  const mmCorrect = MM_NUTRIENTS.filter(n => mm.placed[n.id] === n.cat).length;
  const nutrient = Math.round(100 * mmCorrect / MM_NUTRIENTS.length);
  const calorie = guessScoreData().score;
  const meal = state.compare.guess === 'same' ? 100 : (state.compare.guess ? 70 : 0);
  const energy = energyAwareness();
  const doneCount = state.decision.done.filter(Boolean).length;
  const confidence = Math.round(100 * doneCount / DECISION_CHALLENGES.length);
  const raw = { nutrient, calorie, meal, energy, confidence };
  const params = DISCOVER_PARAMS.map(d => ({ key:d.key, label:d.label, score:clamp(raw[d.key], 0, 100) }));
  const overall = Math.round(params.reduce((a, p) => a + p.score, 0) / params.length);
  const title = DISCOVER_TITLES.find(t => overall >= t.min).title;
  const strong = params.slice().sort((a, b) => b.score - a.score)[0];
  const weak = params.slice().sort((a, b) => a.score - b.score)[0];
  return { params, overall, title, strong, weak };
}
function screen19(){
  return state.reflect.step === 'result' ? renderDiscoverResult() : renderDiscoverReflect();
}
function renderDiscoverReflect(){
  const r = state.reflect;
  const allAnswered = DISCOVER_QUESTIONS.every(q => r.answers[q.id] != null);
  return `
  <div class="dsc">
    <h2 class="dsc-h">What Did You Discover?</h2>
    <div class="dsc-recap">
      ${DISCOVER_RECAP.map(c => `
        <div class="dsc-card">
          <span class="dsc-card-ic">${ICONS[c.icon] || ICONS.leaf}</span>
          <b>${c.title}</b><span>${c.text}</span>
        </div>`).join('')}
    </div>
    ${instructionCard('Answer these quick reflections — select the option that fits you best.')}
    <div class="dsc-qs">
      ${DISCOVER_QUESTIONS.map(q => `
        <div class="dsc-q">
          <p class="dsc-q-text">${q.q}</p>
          <div class="dsc-chips">
            ${q.options.map((o, i) => `<button class="dsc-chip ${r.answers[q.id] === i ? 'sel' : ''}" onclick="discoverAnswer('${q.id}',${i})">${o}</button>`).join('')}
          </div>
        </div>`).join('')}
    </div>
    <div class="btn-block-nav">
      <button class="btn btn-secondary" onclick="goTo(16)">← Back</button>
      <button class="btn btn-lg" ${allAnswered ? '' : 'disabled'} onclick="discoverSeeResult()">See My Result →</button>
    </div>
  </div>`;
}
function discoverAnswer(qid, i){ state.reflect.answers[qid] = i; render(); }
function discoverSeeResult(){
  if(!DISCOVER_QUESTIONS.every(q => state.reflect.answers[q.id] != null)) return;
  state.reflect.step = 'result';
  render();
  const h = document.querySelector('.dsc-result-title'); if(h) h.focus();
}
function renderDiscoverResult(){
  const r = state.reflect;
  const d = discoverScores();
  return `
  <div class="dsc">
    <div class="dsc-result card">
      <div class="dsc-badge">Mission Result</div>
      <h2 class="dsc-result-title" tabindex="-1">${d.title}</h2>
      <div class="dsc-overall"><b>${d.overall}</b><span>/ 100 overall</span></div>
      <div class="dsc-params">
        ${d.params.map(p => `
          <div class="dsc-param">
            <span class="dsc-param-l">${p.label}</span>
            <span class="dsc-param-track"><i style="width:${p.score}%"></i></span>
            <span class="dsc-param-v">${p.score}</span>
          </div>`).join('')}
      </div>
      <div class="dsc-notes">
        <div class="dsc-note good"><em>Demonstrated strength</em>${d.strong.label}</div>
        <div class="dsc-note warn"><em>One area to improve</em>${d.weak.label}</div>
        <div class="dsc-note take"><em>Practical takeaway</em>${DISCOVER_TAKEAWAY}</div>
      </div>
    </div>
    <p class="dsc-hook">${DISCOVER_HOOK}</p>
    ${r.finished ? `<div class="dsc-done" role="status" tabindex="-1">Mission complete · ${fmtTime(getElapsed())}</div>` : ''}
    <div class="btn-block-nav">
      <button class="btn btn-secondary" onclick="discoverBack()">← Back</button>
      ${r.finished
        ? `<button class="btn btn-lg" onclick="playAgain()">Restart Mission</button>`
        : `<button class="btn btn-lg" onclick="completeMission()">Complete Mission</button>`}
    </div>
  </div>`;
}
function discoverBack(){ state.reflect.step = 'reflect'; render(); }
function completeMission(){
  stopTimer();
  state.reflect.finished = true;
  render();
  const el = document.querySelector('.dsc-done'); if(el) el.focus();
}
