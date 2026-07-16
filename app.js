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
const BG_MAP = {0:'gym', 1:'home', 2:'home', 3:'healthy', 4:'healthy', 5:'home', 6:'home', 7:'healthy', 8:'healthy', 9:'home', 10:'home', 11:'healthy'};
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
    case 1:  return { step:'Step 1',  label:'Introduction',             title:'Assemble Your Team' };
    case 2:  return { step:'Step 2',  label:'Calorie Guess Challenge',  title:'How Good Is Your Gut Instinct?' };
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
  const rolesEl = document.getElementById('topbarRoles');
  rolesEl.innerHTML = ['muscle','bone','heart'].map(k => {
    const name = state.roles[k] ? escapeHtml(state.roles[k]) : '—';
    return `<div class="role-chip"><span class="role-icon">${ICONS[k]}</span><span class="role-text">${REPORT[k].role} <b>${name}</b></span></div>`;
  }).join('');
  const dotsEl = document.getElementById('progressDots');
  let dots = '';
  for(let i = 1; i <= 10; i++){
    let cls = 'dot';
    if(state.screen > i || state.screen === 11) cls += ' done';
    else if(state.screen === i) cls += ' active';
    dots += `<div class="${cls}"></div>`;
  }
  dotsEl.innerHTML = dots;
  document.getElementById('timerText').textContent = fmtTime(getElapsed());
  const h = getScreenHeader();
  const titleEl = document.getElementById('topbarTitlebar');
  if(h){
    titleEl.classList.remove('hidden');
    titleEl.innerHTML = `<span class="topbar-step">${h.step} · ${h.label}</span><h1 class="topbar-h1">${h.title}</h1>`;
  } else {
    titleEl.classList.add('hidden');
  }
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
function foodChipHtml(f){
  const primary = f.groups[0];
  const groupClass = 'tag-' + (primary === 'watch' ? 'watch' : primary === 'muscle' ? 'protein' : primary === 'bone' ? 'calcium' : 'heart');
  const iconKey = primary === 'watch' ? 'watch' : primary === 'muscle' ? 'muscle' : primary === 'bone' ? 'drop' : 'leaf';
  return `<div class="food-chip ${groupClass}" draggable="true" data-food="${f.id}"><span class="fc-dot">${ICONS[iconKey]}</span>${f.name}</div>`;
}

/* ---------------- navigation & render dispatch ---------------- */
const SCREEN_RENDERERS = [screen0, screen1, screen2, screen3, screen4, screen5, screen6, screen7, screen8, screen9, screen10, screen11];
const SCREEN_WIRERS = { 1:wireScreen1, 2:wireScreen2, 4:wireScreen4, 6:wireScreen6, 7:wireScreen7, 8:wireScreen8, 9:wireScreen9 };

function goTo(n){
  const prevKey = BG_MAP[state.screen];
  const nextKey = BG_MAP[n];
  const isSectionBoundary = prevKey !== undefined && nextKey !== undefined && prevKey !== nextKey;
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
  overlay.classList.remove('open');
  overlay.classList.add('show');
  setTimeout(() => {
    state.screen = n;
    render();
    requestAnimationFrame(() => overlay.classList.add('open'));
    setTimeout(() => overlay.classList.remove('show'), 800);
  }, 550);
}
function render(){
  updateBackground();
  updateTopbar();
  updateAvatarVisibility();
  const app = document.getElementById('app');
  app.innerHTML = `<div class="screen" id="screenRoot">${SCREEN_RENDERERS[state.screen]()}</div>`;
  if(SCREEN_WIRERS[state.screen]) SCREEN_WIRERS[state.screen]();
  window.scrollTo(0, 0);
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
    <div class="title-badge">3-Player Mission · Grade 8</div>
    <h1 class="title-main">Longivity <span>Lab</span></h1>
    <p class="title-sub">A 3-player mission to help someone you love live longer &amp; stronger.</p>
    <button class="btn btn-lg" onclick="startGame()">${ICONS.play} Start</button>
  </div>`;
}
function startGame(){ startTimer(); goTo(1); }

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
function screen2(){
  const g = state.guess;
  const food = GUESS_FOODS[g.index];
  const turnName = playerLabel(g.index % 3);
  return `
  <div>
    <div class="center-col">
      <div class="guess-turn-chip"><span class="dot"></span>${escapeHtml(turnName)}'s turn to guess</div>
    </div>
    <div class="card" style="max-width:640px;margin:0 auto;">
      <div class="food-card">
        <div class="food-emoji-badge">${food.img ? `<img src="${food.img}" alt="${escapeHtml(food.name)}">` : ICONS.leaf}</div>
        <div>
          <div class="food-name">${food.name}</div>
          <div class="food-portion">${food.portion}</div>
        </div>
        <div class="food-counter">Food<b>${g.index+1}/10</b></div>
      </div>
      ${g.phase === 'guessing' ? `
        <div class="slider-wrap">
          <div class="slider-readout"><span class="big-num" id="guessBigNum">${g.value}</span><span class="unit">kcal</span></div>
          <input type="range" class="guess-slider" id="guessSlider" min="0" max="900" step="5" value="${g.value}">
        </div>
        <div class="center-col"><button class="btn" onclick="lockGuess()">Lock guess</button></div>
      ` : renderGuessReveal(food, g.log[g.log.length-1])}
    </div>
    <div class="running-total">Running total error: ${state.guess.totalError} kcal</div>
    <div class="btn-block-nav" style="max-width:640px;margin:18px auto 0;">
      <button class="btn btn-secondary" onclick="goTo(1)">← Back</button>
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
  const food = GUESS_FOODS[g.index];
  const error = Math.abs(g.value - food.kcal);
  g.log.push({ foodId:food.id, guess:g.value, actual:food.kcal, error });
  g.totalError += error;
  g.phase = 'revealed';
  render();
}
function nextGuessFood(){
  const g = state.guess;
  if(g.index >= GUESS_FOODS.length - 1){
    finalizeEyeScore();
    goTo(3);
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
      <button class="btn btn-secondary" onclick="goTo(3)">← Back</button>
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
      <button class="btn btn-secondary" onclick="${step === 'a' ? 'goTo(5)' : 'prevIntakeStep()'}">← Back</button>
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
      <button class="btn btn-secondary" onclick="goTo(10)">← Back</button>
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
