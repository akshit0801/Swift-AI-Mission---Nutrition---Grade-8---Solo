/* ============================================================
   Game content & data — The Parent Health Challenge
   ============================================================ */

/* ---------- premium line-icon set (all built from primitives, no emoji) ---------- */
const ICONS = {
  muscle: `<svg viewBox="0 0 24 24"><g fill="currentColor"><rect x="1" y="9.5" width="3" height="5" rx="1"/><rect x="20" y="9.5" width="3" height="5" rx="1"/><rect x="4.5" y="7.5" width="3" height="9" rx="1.2"/><rect x="16.5" y="7.5" width="3" height="9" rx="1.2"/><rect x="7" y="11" width="10" height="2" rx="1"/></g></svg>`,
  bone: `<svg viewBox="0 0 24 24"><g fill="currentColor" transform="rotate(45 12 12)"><rect x="5" y="10.4" width="14" height="3.2" rx="1.6"/><circle cx="5.5" cy="8.5" r="2.3"/><circle cx="5.5" cy="15.5" r="2.3"/><circle cx="18.5" cy="8.5" r="2.3"/><circle cx="18.5" cy="15.5" r="2.3"/></g></svg>`,
  heart: `<svg viewBox="0 0 24 24"><g fill="currentColor"><circle cx="8.3" cy="9" r="4.3"/><circle cx="15.7" cy="9" r="4.3"/><path d="M4 10.5 L12 21 L20 10.5 Z"/></g></svg>`,
  leaf: `<svg viewBox="0 0 24 24"><path fill="currentColor" d="M4 20 Q4 4 20 4 Q20 20 4 20 Z"/><line x1="5.5" y1="18.5" x2="17.5" y2="6.5" stroke="rgba(0,0,0,.28)" stroke-width="1.3" stroke-linecap="round"/></svg>`,
  drop: `<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 2 Q19 12 19 16 A7 7 0 0 1 5 16 Q5 12 12 2 Z"/></svg>`,
  watch: `<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 3 L22 20 L2 20 Z"/><rect x="11" y="9.5" width="2" height="5.5" rx="1" fill="#fff"/><rect x="11" y="16" width="2" height="2" rx="1" fill="#fff"/></svg>`,
  check: `<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13l4 4L19 7"/></svg>`,
  chevron: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>`,
  stairs: `<svg viewBox="0 0 24 24"><g fill="currentColor"><rect x="2" y="17" width="6" height="4"/><rect x="8" y="12" width="6" height="9"/><rect x="14" y="7" width="6" height="14"/></g></svg>`,
  moon: `<svg viewBox="0 0 24 24"><path fill="currentColor" d="M20 14.5A8.5 8.5 0 1 1 9.5 4 6.5 6.5 0 0 0 20 14.5Z"/></svg>`,
  pulse: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12h4l2-7 4 14 3-9 2 2h5"/></svg>`,
  clock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>`,
  play: `<svg viewBox="0 0 24 24"><path fill="currentColor" d="M6 4 L20 12 L6 20 Z"/></svg>`,
  bulb: `<svg viewBox="0 0 24 24"><g fill="currentColor"><circle cx="12" cy="9" r="6"/><rect x="9" y="15" width="6" height="3" rx="1"/><rect x="10" y="19" width="4" height="2" rx="1"/></g></svg>`,
};

/* ---------- Lucide icon set — used ONLY by the Plate Power Scan (Screen 12) ----------
   Clean monochromatic outline icons from one library (lucide.dev), consistent 2px stroke,
   colour inherited via currentColor. No emoji, clip-art or mixed styles. */
const LUCIDE_PATHS = {
  bolt:     `<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>`,
  dumbbell: `<path d="M14.4 14.4 9.6 9.6"/><path d="M18.657 21.485a2 2 0 1 1-2.829-2.828l-1.767 1.768a2 2 0 1 1-2.829-2.829l6.364-6.364a2 2 0 1 1 2.829 2.829l-1.768 1.767a2 2 0 1 1 2.828 2.829z"/><path d="m21.5 21.5-1.4-1.4"/><path d="M3.9 3.9 2.5 2.5"/><path d="M6.404 12.768a2 2 0 1 1-2.829-2.829l1.768-1.767a2 2 0 1 1-2.828-2.829l2.828-2.828a2 2 0 1 1 2.829 2.828l1.767-1.768a2 2 0 1 1 2.829 2.829z"/>`,
  shield:   `<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>`,
  activity: `<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>`,
  scan:     `<path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M7 12h10"/>`,
  check:    `<path d="M20 6 9 17l-5-5"/>`,
  atom:     `<circle cx="12" cy="12" r="1"/><path d="M20.2 20.2c2.04-2.03.02-7.36-4.5-11.9-4.54-4.52-9.87-6.54-11.9-4.5-2.04 2.03-.02 7.36 4.5 11.9 4.54 4.52 9.87 6.54 11.9 4.5Z"/><path d="M15.7 15.7c4.52-4.54 6.54-9.87 4.5-11.9-2.03-2.04-7.36-.02-11.9 4.5-4.52 4.54-6.54 9.87-4.5 11.9 2.03 2.04 7.36.02 11.9-4.5Z"/>`,
  arrow:    `<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>`,
  wheat:    `<path d="M2 22 16 8"/><path d="M3.47 12.53 5 11l1.53 1.53a3.5 3.5 0 0 1 0 4.94L5 19l-1.53-1.53a3.5 3.5 0 0 1 0-4.94Z"/><path d="M7.47 8.53 9 7l1.53 1.53a3.5 3.5 0 0 1 0 4.94L9 15l-1.53-1.53a3.5 3.5 0 0 1 0-4.94Z"/><path d="M11.47 4.53 13 3l1.53 1.53a3.5 3.5 0 0 1 0 4.94L13 11l-1.53-1.53a3.5 3.5 0 0 1 0-4.94Z"/><path d="M20 2h2v2a4 4 0 0 1-4 4h-2V6a4 4 0 0 1 4-4Z"/><path d="M11.47 17.47 13 19l-1.53 1.53a3.5 3.5 0 0 1-4.94 0L5 19l1.53-1.53a3.5 3.5 0 0 1 4.94 0Z"/><path d="M15.47 13.47 17 15l-1.53 1.53a3.5 3.5 0 0 1-4.94 0L9 15l1.53-1.53a3.5 3.5 0 0 1 4.94 0Z"/><path d="M19.47 9.47 21 11l-1.53 1.53a3.5 3.5 0 0 1-4.94 0L13 11l1.53-1.53a3.5 3.5 0 0 1 4.94 0Z"/>`,
  bone:     `<path d="M17 10c.7-.7 1.69 0 2.5 0a2.5 2.5 0 1 0 0-5 .5.5 0 0 1-.5-.5 2.5 2.5 0 1 0-5 0c0 .81.7 1.8 0 2.5l-7 7c-.7.7-1.69 0-2.5 0a2.5 2.5 0 0 0 0 5c.28 0 .5.22.5.5a2.5 2.5 0 1 0 5 0c0-.81-.7-1.8 0-2.5Z"/>`,
  sprout:   `<path d="M7 20h10"/><path d="M10 20c5.5-2.5.8-6.4 3-10"/><path d="M9.5 9.4c1.1.8 1.8 2.2 2.3 3.7-2 .4-3.5.4-4.8-.3-1.2-.6-2.3-1.9-3-4.2 2.8-.5 4.4 0 5.5.8z"/><path d="M14.1 6a7 7 0 0 0-1.1 4c1.9-.1 3.3-.6 4.3-1.4 1-1 1.6-2.3 1.7-4.6-2.7.1-4 1-4.9 2z"/>`,
  droplet:  `<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/>`,
  pill:     `<path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z"/><path d="m8.5 8.5 7 7"/>`,
  gem:      `<path d="M6 3h12l4 6-10 13L2 9Z"/><path d="M11 3 8 9l4 13 4-13-3-6"/><path d="M2 9h20"/>`,
  plate:    `<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/>`,
};
function lucide(name){
  return `<svg class="lc" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" `
       + `stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${LUCIDE_PATHS[name] || ''}</svg>`;
}

/* ---------- Screen 2 : Calorie Guess Challenge (Appendix A1) ---------- */
const GUESS_FOODS = [
  { id:'dosa',   name:'Masala Dosa', portion:'1 plate', kcal:390, img:'assets/Dosa.jpg' },
  { id:'banana', name:'Banana',      portion:'1 medium', kcal:105, img:'assets/banana.png' },
  { id:'samosa', name:'Samosa',      portion:'1 piece',  kcal:260, img:'assets/samosa.png' },
  { id:'egg',    name:'Boiled Egg',  portion:'1 egg',    kcal:78,  img:'assets/eggs.jpg' },
  { id:'roti',   name:'Plain Roti / Chapati', portion:'1 piece', kcal:120, img:'assets/chapati.jpeg' },
  { id:'tea',    name:'Tea with Sugar & Milk', portion:'1 cup', kcal:90, img:'assets/tea.jpeg' },
  { id:'pbm',    name:'Paneer Butter Masala', portion:'1 bowl', kcal:350, img:'assets/paneer.jpeg' },
  { id:'apple',  name:'Apple',       portion:'1 medium', kcal:95, img:'assets/apple.jpeg' },
  { id:'pizza',  name:'Cheese Pizza', portion:'1 slice', kcal:285, img:'assets/pizza.jpeg' },
  { id:'dal',    name:'Dal',         portion:'1 katori', kcal:150, img:'assets/dal.jpg' },
];

/* ---------- Screen 4 : per-system visuals (gif/img + colour wash) ---------- */
const SYSTEM_VISUALS = {
  muscle: { img:'assets/muscular system.gif', wash:'linear-gradient(160deg, rgba(196,64,40,.62), rgba(94,20,16,.74))' },
  bone:   { img:'assets/skeleton system.gif', wash:'linear-gradient(160deg, rgba(52,98,158,.58), rgba(16,34,64,.76))' },
  heart:  { img:'assets/heart.png',           wash:'linear-gradient(160deg, rgba(214,52,66,.58), rgba(102,10,26,.76))' },
};

/* ---------- Screens 4 & 5 : The report, grouped by system (Appendix A2) ---------- */
const REPORT = {
  muscle: {
    key:'muscle', label:'Muscle', role:'Muscle Lead', icon:'muscle',
    findings: [
      { id:'low-muscle-mass', status:'red', title:'Low muscle mass',
        region:'thighs',
        meaning:'Less strength in the body and a slower metabolism (the rate the body burns energy).',
        longterm:'Frailty, easy weight gain, and a much higher fall / injury risk by their 60s.' },
      { id:'poor-grip', status:'red', title:'Poor grip strength',
        region:'forearms',
        meaning:'Grip strength is a simple, whole-body strength marker doctors check.',
        longterm:'Linked to lower independence and higher overall health risk later in life.' },
      { id:'low-protein', status:'amber', title:'Low protein intake',
        region:'core',
        meaning:'Not enough raw material (protein) coming in to keep and repair muscle.',
        longterm:'Accelerates age-related muscle loss — a condition called sarcopenia.' },
    ],
    check:{ question:'Which of these is the biggest long-term risk for the muscle system?',
      options:['Slightly sore muscles after a workout','Frailty and high fall/injury risk by their 60s','Needing new running shoes'], correct:1 },
  },
  bone: {
    key:'bone', label:'Bone', role:'Bone Lead', icon:'bone',
    findings: [
      { id:'vit-d', status:'red', title:'Vitamin D deficient — 14 ng/ml',
        region:'pelvis',
        meaning:'Vitamin D is what lets the body actually absorb the calcium it eats.',
        longterm:'Weak bones — osteoporosis and a much higher fracture risk after 50.' },
      { id:'low-calcium', status:'amber', title:'Low calcium intake',
        region:'spine',
        meaning:'Without enough calcium coming in, bones slowly lose density.',
        longterm:'Height loss, a stooped posture, and easy fractures later in life.' },
      { id:'sedentary', status:'amber', title:'Sedentary — no weight-bearing activity',
        region:'shins',
        meaning:'Bones need impact and load (walking, climbing, jumping) to stay stimulated.',
        longterm:'Faster bone-density loss as they age, compounding the deficiency above.' },
    ],
    check:{ question:'Which of these is the biggest long-term risk for the bone system?',
      options:['Osteoporosis and fracture risk after 50','A slightly duller smile','Feeling tired after lunch'], correct:0 },
  },
  heart: {
    key:'heart', label:'Cardiovascular', role:'Heart Lead', icon:'heart',
    findings: [
      { id:'visceral-fat', status:'red', title:'High visceral fat — BMI 29',
        region:'core',
        meaning:'Fat stored around the internal organs, not just under the skin.',
        longterm:'Strains the heart and raises heart-disease & diabetes risk significantly.' },
      { id:'blood-sugar', status:'amber', title:'Borderline blood sugar — 108 mg/dl fasting',
        region:'vessels',
        meaning:'An early warning sign that the body is struggling to manage blood sugar.',
        longterm:'Can progress into full type-2 diabetes if nothing changes.' },
      { id:'resting-hr', status:'amber', title:'Resting heart rate 82 & low fitness',
        region:'chestHeart',
        meaning:'An unfit heart has to work harder for every single beat, even at rest.',
        longterm:'Lower cardio fitness and a higher long-term risk of heart disease.' },
    ],
    check:{ question:'Which of these is the biggest long-term risk for the heart system?',
      options:['Occasionally forgetting a water bottle','Progressing into type-2 diabetes and heart disease','Losing a step-count streak'], correct:1 },
  },
};

/* ---------- Screens 6 & 7 : the 30 tagged foods (Appendix A3) ---------- */
/* tags: kcal, protein(g), calcium(mg), vitD(IU), fibre(g), sodium(mg), sugar(g, ADDED sugar only — not natural sugars in fruit/dairy); groups: muscle/bone/heart/watch */
/* portions sized as full meal-servings so the sourcing-game targets (131g protein / 1000mg Ca+800IU D / 30g fibre) are reachable within the daily calorie budget */
/* carbs & fat (g) added for the Create My Plate live dashboard — approximate educational values;
   existing fields are unchanged so the legacy sourcing game keeps working. */
/* iron (mg) added for the Plate Impact Lab dashboard — approximate educational values. */
const FOODS = [
  { id:'eggs',      name:'Eggs (3 boiled)',        groups:['muscle'],        kcal:234, protein:19, carbs:2,  fat:16, calcium:84,  vitD:123, fibre:0, sodium:186, sugar:0,  iron:2.7 },
  { id:'chicken',   name:'Grilled Chicken (200g)', groups:['muscle'],        kcal:280, protein:56, carbs:0,  fat:6,  calcium:20,  vitD:8,   fibre:0, sodium:110, sugar:0,  iron:2.0 },
  { id:'paneer',    name:'Paneer (150g)',          groups:['muscle','bone'], kcal:400, protein:28, carbs:6,  fat:30, calcium:310, vitD:0,   fibre:0, sodium:27,  sugar:0,  iron:0.3 },
  { id:'tofu',      name:'Tofu (200g)',            groups:['muscle','bone'], kcal:290, protein:36, carbs:6,  fat:16, calcium:700, vitD:0,   fibre:4, sodium:28,  sugar:0,  iron:5.4 },
  { id:'gyogurt',   name:'Greek Yogurt (300g)',    groups:['muscle','bone'], kcal:210, protein:29, carbs:12, fat:5,  calcium:345, vitD:0,   fibre:0, sodium:98,  sugar:0,  iron:0.3 },
  { id:'dal',       name:'Dal / Lentils (1.5 katori)', groups:['muscle'],    kcal:225, protein:15, carbs:33, fat:4,  calcium:30,  vitD:0,   fibre:12,sodium:9,   sugar:0,  iron:4.5 },
  { id:'chickpeas', name:'Chickpeas (1.5 katori)', groups:['muscle'],        kcal:270, protein:16, carbs:45, fat:4,  calcium:75,  vitD:0,   fibre:14,sodium:11,  sugar:0,  iron:4.7 },
  { id:'fish',      name:'Grilled Fish (150g)',    groups:['muscle','heart'],kcal:270, protein:39, carbs:0,  fat:12, calcium:30,  vitD:675, fibre:0, sodium:98,  sugar:0,  iron:1.0 },
  { id:'milk',      name:'Milk (2 glasses)',       groups:['muscle','bone'], kcal:300, protein:16, carbs:24, fat:16, calcium:600, vitD:200, fibre:0, sodium:210, sugar:0,  iron:0.1 },
  { id:'peanuts',   name:'Peanuts (60g)',          groups:['muscle'],        kcal:340, protein:15, carbs:10, fat:28, calcium:40,  vitD:0,   fibre:6, sodium:10,  sugar:0,  iron:2.7 },
  { id:'cheese',    name:'Cheese (2 slices)',      groups:['bone'],          kcal:220, protein:14, carbs:2,  fat:18, calcium:400, vitD:0,   fibre:0, sodium:348, sugar:0,  iron:0.3 },
  { id:'ragi',      name:'Ragi (1.5 bowl)',        groups:['bone'],          kcal:400, protein:9,  carbs:80, fat:4,  calcium:430, vitD:0,   fibre:14,sodium:6,   sugar:0,  iron:5.4 },
  { id:'cereal',    name:'Fortified Cereal (1.5 bowl)', groups:['bone'],     kcal:285, protein:8,  carbs:60, fat:3,  calcium:375, vitD:600, fibre:6, sodium:225, sugar:12, iron:10.0 },
  { id:'almonds',   name:'Almonds (20 pcs)',       groups:['bone','heart'],  kcal:140, protein:6,  carbs:5,  fat:12, calcium:60,  vitD:0,   fibre:4, sodium:0,   sugar:0,  iron:1.1 },
  { id:'sesame',    name:'Sesame Seeds (2 tbsp)',  groups:['bone'],          kcal:104, protein:3,  carbs:4,  fat:9,  calcium:176, vitD:0,   fibre:2, sodium:2,   sugar:0,  iron:2.6 },
  { id:'spinach',   name:'Spinach (1.5 cup)',      groups:['bone','heart'],  kcal:62,  protein:8,  carbs:6,  fat:1,  calcium:368, vitD:0,   fibre:6, sodium:36,  sugar:0,  iron:2.7 },
  { id:'oats',      name:'Oats (1 bowl)',          groups:['heart'],         kcal:150, protein:5,  carbs:27, fat:3,  calcium:20,  vitD:0,   fibre:5, sodium:2,   sugar:0,  iron:2.1 },
  { id:'apple',     name:'Apple (1 large)',        groups:['heart'],         kcal:110, protein:1,  carbs:29, fat:0,  calcium:12,  vitD:0,   fibre:6, sodium:3,   sugar:0,  iron:0.2 },
  { id:'banana',    name:'Banana (1 large)',       groups:['heart'],         kcal:120, protein:1,  carbs:31, fat:0,  calcium:8,   vitD:0,   fibre:4, sodium:2,   sugar:0,  iron:0.4 },
  { id:'brice',     name:'Brown Rice (1 bowl)',    groups:['heart'],         kcal:215, protein:5,  carbs:45, fat:2,  calcium:20,  vitD:0,   fibre:4, sodium:10,  sugar:0,  iron:0.8 },
  { id:'walnuts',   name:'Walnuts (8 halves)',     groups:['heart'],         kcal:110, protein:3,  carbs:2,  fat:11, calcium:12,  vitD:0,   fibre:2, sodium:1,   sugar:0,  iron:0.7 },
  { id:'salad',     name:'Olive-Oil Salad (big bowl)', groups:['heart'],     kcal:160, protein:3,  carbs:8,  fat:13, calcium:35,  vitD:0,   fibre:8, sodium:100, sugar:3,  iron:1.5 },
  { id:'wgroti',    name:'Whole-Grain Roti (2 pieces)', groups:['heart'],    kcal:220, protein:6,  carbs:40, fat:4,  calcium:20,  vitD:0,   fibre:6, sodium:300, sugar:0,  iron:2.4 },
  { id:'rajma',     name:'Beans / Rajma (1.2 katori)', groups:['heart'],     kcal:210, protein:9,  carbs:38, fat:1,  calcium:60,  vitD:0,   fibre:12,sodium:9,   sugar:0,  iron:3.9 },
  { id:'samosa',    name:'Samosa (2 pieces)',      groups:['watch'],         kcal:400, protein:6,  carbs:44, fat:22, calcium:20,  vitD:0,   fibre:2, sodium:420, sugar:1,  iron:1.5 },
  { id:'jalebi',    name:'Jalebi (4 pieces)',      groups:['watch'],         kcal:300, protein:2,  carbs:55, fat:9,  calcium:10,  vitD:0,   fibre:0, sodium:20,  sugar:42, iron:0.6 },
  { id:'chips',     name:'Chips (1 large pack)',   groups:['watch'],         kcal:260, protein:3,  carbs:26, fat:17, calcium:15,  vitD:0,   fibre:1, sodium:280, sugar:0,  iron:0.5 },
  { id:'wbread',    name:'White Bread (3 slices)', groups:['watch'],         kcal:240, protein:7,  carbs:44, fat:3,  calcium:60,  vitD:0,   fibre:1, sodium:460, sugar:4,  iron:2.1 },
  { id:'sugtea',    name:'Sugary Tea (2 cups)',    groups:['watch'],         kcal:180, protein:2,  carbs:32, fat:4,  calcium:40,  vitD:0,   fibre:0, sodium:20,  sugar:20, iron:0.1 },
  { id:'soda',      name:'Soft Drink (500ml)',     groups:['watch'],         kcal:210, protein:0,  carbs:53, fat:0,  calcium:13,  vitD:0,   fibre:0, sodium:50,  sugar:55, iron:0.1 },
];
const FOOD_BY_ID = Object.fromEntries(FOODS.map(f => [f.id, f]));

/* ---------- Screen 8 : weekly activity blocks ---------- */
const ACTIVITY_BLOCKS = [
  { id:'strength',  name:'Strength Session',    system:'muscle',   icon:'muscle', minutes:45, kcal:300 },
  { id:'band',      name:'Resistance Band',     system:'muscle',   icon:'muscle', minutes:30, kcal:150 },
  { id:'circuit',   name:'Bodyweight Circuit',  system:'muscle',   icon:'muscle', minutes:30, kcal:250 },
  { id:'wbwalk',    name:'Weight-Bearing Walk', system:'bone',     icon:'stairs', minutes:30, kcal:150 },
  { id:'stairs',    name:'Stair Climbing',      system:'bone',     icon:'stairs', minutes:20, kcal:180 },
  { id:'jump',      name:'Light Jump / Step',   system:'bone',     icon:'stairs', minutes:20, kcal:140 },
  { id:'brisk',     name:'Brisk Walk',          system:'heart',    icon:'pulse',  minutes:30, kcal:150 },
  { id:'cycle',     name:'Cycling',             system:'heart',    icon:'pulse',  minutes:40, kcal:300 },
  { id:'swim',      name:'Swimming',            system:'heart',    icon:'pulse',  minutes:30, kcal:250 },
  { id:'mobility',  name:'Mobility / Stretch',  system:'recovery', icon:'moon',   minutes:20, kcal:60  },
  { id:'rest',      name:'Rest Day',            system:'recovery', icon:'moon',   minutes:0,  kcal:0   },
];
const ACTIVITY_BY_ID = Object.fromEntries(ACTIVITY_BLOCKS.map(a => [a.id, a]));
const WEEK_DAYS = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];

/* ---------- Screen 9 : trackable metrics ---------- */
const DASHBOARD_METRICS = [
  { id:'sleep',    label:'Sleep Score',        unit:'/100', recommend:'line', sample:[62,65,68,70,74,76,79] },
  { id:'rhr',      label:'Resting Heart Rate', unit:'bpm',  recommend:'line', sample:[82,81,80,79,77,76,75] },
  { id:'intensity',label:'Intensity Minutes',  unit:'min',  recommend:'bar',  sample:[10,25,15,30,20,35,40] },
  { id:'bp',       label:'Blood Pressure (sys)',unit:'mmHg',recommend:'line', sample:[138,136,135,133,130,129,127] },
  { id:'sugar',    label:'Blood Sugar (fasting)',unit:'mg/dl',recommend:'line',sample:[108,106,105,104,102,101,99] },
  { id:'weight',   label:'Weight',             unit:'kg',   recommend:'line', sample:[82,81.6,81.3,80.9,80.5,80.2,79.8] },
  { id:'steps',    label:'Daily Steps',        unit:'steps',recommend:'bar',  sample:[3200,4500,5100,6000,7200,8100,9000] },
  { id:'muscle',   label:'Muscle Mass',        unit:'kg',   recommend:'line', sample:[31,31.1,31.3,31.4,31.6,31.8,32.0] },
];

/* ---------- Screen 10 : the conversation ---------- */
const CONVERSATION = [
  { parent:"I feel fine, I don't need a diet.",
    choices:[
      { text:"You feel fine now, but the report showed real risks building quietly — I'd rather catch it early with you.", type:'connect', delta:15 },
      { text:"You won't feel fine when you're 60 and can't walk up the stairs.", type:'fear', delta:-5 },
      { text:"You never take care of yourself, that's the whole problem.", type:'nag', delta:-12 },
    ]},
  { parent:"I don't have time for gym and fancy food.",
    choices:[
      { text:"We're not asking for a gym membership — just 20-30 minutes and a few food swaps you already have at home.", type:'connect', delta:15 },
      { text:"If you don't make time now, you'll be forced to make time in a hospital later.", type:'fear', delta:-5 },
      { text:"You always say you're too busy for everything.", type:'nag', delta:-12 },
    ]},
  { parent:"I've eaten this way my whole life.",
    choices:[
      { text:"I get it — we're not throwing out your food, just adding a few things and dialing back a couple of others.", type:'connect', delta:15 },
      { text:"That's exactly why your numbers look like this now.", type:'fear', delta:-5 },
      { text:"Well maybe your whole life you've been doing it wrong.", type:'nag', delta:-12 },
    ]},
];
const CONVERSATION_TURN = {
  success: "Okay… I'll try. For you.",
  successAfterRetry: "Alright, alright — let's start small together.",
  retryPrompt: "One more try — a heartfelt, honest line to land it:",
  retry: { text:"We love you and we want you around for a long, long time — that's really the only reason we're asking.", type:'connect', delta:20 },
};
const ASSIST_LINES = {
  muscle: "Strong muscles now mean you can still play with your grandkids at 70.",
  bone:   "Strong bones today mean no fear of fractures from a simple trip or fall later.",
  heart:  "A healthy heart now means more birthdays, trips, and quiet mornings together later.",
};

/* ---------- Screen 4 : glow hotspots overlaid on the system gif/image (Appendix A6) ---------- */
/* percentage {x,y} positions tuned to each system's actual image framing */
const REGION_HOTSPOTS = {
  muscle: {
    core:     [{x:50, y:32}],
    forearms: [{x:13, y:45}, {x:87, y:45}],
    thighs:   [{x:44, y:58}, {x:56, y:58}],
  },
  bone: {
    spine:  [{x:50, y:30}],
    pelvis: [{x:50, y:45}],
    shins:  [{x:43, y:82}, {x:57, y:82}],
  },
  heart: {
    chestHeart: [{x:50, y:58}],
    vessels:    [{x:50, y:18}],
    core:       [{x:50, y:88}],
  },
};
const REGION_TO_FINDING = {
  muscle: { thighs:'low-muscle-mass', forearms:'poor-grip', core:'low-protein' },
  bone:   { pelvis:'vit-d', spine:'low-calcium', shins:'sedentary' },
  heart:  { core:'visceral-fat', vessels:'blood-sugar', chestHeart:'resting-hr' },
};
/* ---------- Avatar coach : random health facts ---------- */
const HEALTH_FACTS = [
  "Bone is living tissue — your skeleton rebuilds itself completely roughly every 10 years.",
  "Muscle is one of the few tissues that gets stronger the more you deliberately stress it.",
  "Your resting heart rate is one of the simplest signs of how fit your heart actually is.",
  "Vitamin D isn't just from food — sunlight on skin helps your body make it too.",
  "Protein needs are spread through the day — one huge meal can't 'bank' it for later.",
  "Added sugar hides in savory foods too, not just sweets — check sauces and breads.",
  "Weight-bearing exercise (walking, stairs, jumping) is what actually signals bones to stay dense.",
  "Grip strength is used by doctors worldwide as a quick marker of whole-body strength.",
  "A single sugary drink can carry more sugar than the daily recommended limit in one glass.",
  "Sleep is when a lot of muscle repair and growth hormone release actually happens.",
  "Fibre slows down sugar absorption, which is why whole fruit beats fruit juice.",
  "Sodium hides in bread, pickles and packaged snacks — not just in visible salt.",
  "Visceral fat (around organs) is riskier for the heart than fat just under the skin.",
  "Calcium needs Vitamin D to be absorbed — eating cheese alone isn't the full story.",
  "Even 10-minute walks after meals can measurably improve blood sugar control.",
  "Type-2 diabetes risk factors are largely reversible if caught in the 'borderline' stage.",
  "Blood pressure is best tracked over time — one single reading tells you very little.",
  "Muscle mass naturally declines with age unless it's actively trained against — it's called sarcopenia.",
  "Nuts and seeds pack calcium and healthy fats into a very small, portable serving.",
  "Consistency beats intensity — three moderate workouts a week beat one exhausting one.",
  "Whole grains keep more fibre and nutrients than their refined, white counterparts.",
  "Stress hormones can raise both blood sugar and blood pressure — recovery matters too.",
  "Your heart beats about 100,000 times a day — fitness training makes every one of them easier.",
  "Osteoporosis has almost no symptoms until a fracture happens — that's why it's called a 'silent' disease.",
];

/* ---------- Screen 12 : Plate Power Scan (decode each food's body function) ---------- */
/* Uses the real assets/Plate.png. Wedge geometry is measured in degrees clockwise from the
   top of the plate image, so overlays (scan highlight, checks, connection lines, checkmarks)
   align to the five physical sections. Foods are listed in scan order. */
const PLATE_SCAN_FUNCTIONS = {
  energy:  { label:'Give Energy',        short:'Energy',              icon:'bolt' },
  build:   { label:'Build & Repair',     short:'Build & Repair',      icon:'dumbbell' },
  protect: { label:'Protect & Regulate', short:'Protect & Regulate',  icon:'shield' },
  digest:  { label:'Support Digestion',  short:'Digestion',           icon:'activity' },
};
/* Order of the compact meters in the side panel; digest is revealed only from Curd onward. */
const PLATE_SCAN_METERS = ['energy', 'build', 'protect', 'digest'];
/* `nutrients` lists the meter rows each food reveals (see PLATE_METER_NUTRIENTS).
   `popup` is the compact nutrient reveal shown briefly after a food is decoded. */
const PLATE_SCAN_FOODS = [
  { id:'roti',   name:'Roti',       functions:['energy'],         nutrients:['carbs'],
    feedback:'Roti provides carbohydrates that give your body energy.',
    popup:'Roti mainly contains <b>carbohydrates</b>, which provide energy.' },
  { id:'dal',    name:'Dal',        functions:['energy','build'], nutrients:['carbs','protein'],
    feedback:'Dal provides carbohydrates for energy and protein for growth and repair.',
    popup:'Dal mainly contains <b>carbohydrates and protein</b>, for energy, growth and repair.' },
  { id:'paneer', name:'Paneer',     functions:['build'],          nutrients:['protein','calcium'],
    feedback:'Paneer provides protein and calcium that support muscles and bones.',
    popup:'Paneer mainly contains <b>protein and calcium</b>, which build muscles and bones.' },
  { id:'veg',    name:'Vegetables', functions:['protect'],        nutrients:['vitmin','fibre'],
    feedback:'Vegetables provide vitamins, minerals and fibre that protect and regulate the body.',
    popup:'Vegetables mainly contain <b>vitamins, minerals and fibre</b>, which protect and regulate the body.' },
  { id:'curd',   name:'Curd',       functions:['build','digest'], nutrients:['protein','calcium','probiotics'],
    feedback:'Curd provides protein, calcium and helpful bacteria that support bones and digestion.',
    popup:'Curd mainly contains <b>protein, calcium and probiotics</b>, which support bones and digestion.' },
];

/* ---------- Nutrient meter (right side of the Decode screens) ----------
   A Nutrient -> Function list that accumulates as foods are decoded. Rows appear only
   once discovered; the row order below is also the discovery order across the five foods. */
const PLATE_METER_ORDER = ['carbs', 'protein', 'calcium', 'vitmin', 'fibre', 'probiotics'];
const PLATE_METER_NUTRIENTS = {
  carbs:      { name:'Carbohydrates',       fn:'Provide energy',                       icon:'wheat' },
  protein:    { name:'Protein',             fn:'Supports growth and repair',           icon:'dumbbell' },
  calcium:    { name:'Calcium',             fn:'Supports bones and teeth',             icon:'bone' },
  vitmin:     { name:'Vitamins & Minerals', fn:'Protect and regulate body functions',  icon:'shield' },
  fibre:      { name:'Fibre',               fn:'Supports digestion',                   icon:'sprout' },
  probiotics: { name:'Probiotics',          fn:'Support gut health',                   icon:'activity' },
};

/* ---------- Dynamic nutrient visual (Nutrient Introduction state) ----------
   Concept only, built programmatically (see ppsNutrientVisual): a semicircular arc of
   nutrient nodes around a central plate symbol. Primary nutrients are larger and
   interactive (tap reveals the function); supporting examples are smaller labels.
   The Reference.png asset is design inspiration only and is never rendered. */
const NUTRIENT_VISUAL = {
  primary: [
    { key:'carbs',    name:'Carbohydrates', icon:'wheat',    fn:'The body’s main source of energy.' },
    { key:'protein',  name:'Protein',       icon:'dumbbell', fn:'Builds and repairs muscles and tissues.' },
    { key:'fats',     name:'Fats',          icon:'droplet',  fn:'Store energy and protect organs.' },
    { key:'vitamins', name:'Vitamins',      icon:'pill',     fn:'Protect and regulate body processes.' },
    { key:'minerals', name:'Minerals',      icon:'gem',      fn:'Support bones, blood and nerves.' },
    { key:'fibre',    name:'Fibre',         icon:'sprout',   fn:'Keeps digestion healthy.' },
  ],
  supporting: ['Calcium', 'Iron', 'Vitamin A', 'Vitamin B', 'Vitamin C', 'Zinc'],
};

/* ---------- Plate geometry (single source of truth for Screen 12 overlays) ----------
   All values are in the shared overlay coordinate system: a 0..100 viewBox that maps 1:1
   onto the square Plate.png (object-fit:contain). Because the plate photo is not perfectly
   centred (more transparent margin at the bottom), the true centre is (50.1, 48.3), NOT
   (50,50). These numbers were MEASURED from the asset's real food compartments by radial
   colour sampling — they are not equal pie sectors.

   angles are degrees CLOCKWISE FROM TOP (0 = up, 90 = right, 180 = down, 270 = left).
   Measured dividers:  roti|dal 1°  ·  dal|paneer 73°  ·  paneer|curd 147°
                       curd|veg 216° ·  veg|roti 287°

   Edit `plateSectors` to re-tune alignment. `clipPath` is the SVG wedge used for the dim
   scrim / highlight / completed outline; scanX/Y/W/H is the section's bounding box; and
   labelX/labelY is the section centroid used for the name label, check mark and particle
   origin. The plate, dividers, scan masks and labels all consume these same numbers, so
   they stay locked together as the wrapper scales or rotates. */
const PLATE_GEO = { cx:50.1, cy:48.3, rFood:45, rLabel:27, ringR:48.5 };
const plateSectors = {
  roti: {
    centerX:50.1, centerY:48.3, radius:45, startAngle:287, endAngle:361, midAngle:324,
    scanX:7.07, scanY:3.30, scanWidth:43.82, scanHeight:45.00,
    labelX:34.23, labelY:26.46,
    clipPath:'M 50.1 48.3 L 7.07 35.14 A 45 45 0 0 1 50.89 3.31 Z'
  },
  dal: {
    centerX:50.1, centerY:48.3, radius:45, startAngle:1, endAngle:73, midAngle:37,
    scanX:50.10, scanY:3.31, scanWidth:43.03, scanHeight:44.99,
    labelX:66.35, labelY:26.74,
    clipPath:'M 50.1 48.3 L 50.89 3.31 A 45 45 0 0 1 93.13 35.14 Z'
  },
  paneer: {
    centerX:50.1, centerY:48.3, radius:45, startAngle:73, endAngle:147, midAngle:110,
    scanX:50.10, scanY:35.14, scanWidth:45.00, scanHeight:50.90,
    labelX:75.47, labelY:57.53,
    clipPath:'M 50.1 48.3 L 93.13 35.14 A 45 45 0 0 1 74.61 86.04 Z'
  },
  veg: {
    centerX:50.1, centerY:48.3, radius:45, startAngle:216, endAngle:287, midAngle:251.5,
    scanX:5.10, scanY:35.14, scanWidth:45.00, scanHeight:49.56,
    labelX:24.50, labelY:56.87,
    clipPath:'M 50.1 48.3 L 23.65 84.71 A 45 45 0 0 1 7.07 35.14 Z'
  },
  curd: {
    centerX:50.1, centerY:48.3, radius:45, startAngle:147, endAngle:216, midAngle:181.5,
    scanX:23.65, scanY:48.30, scanWidth:50.96, scanHeight:45.00,
    labelX:49.39, labelY:75.29,
    clipPath:'M 50.1 48.3 L 74.61 86.04 A 45 45 0 0 1 23.65 84.71 Z'
  },
};

/* ---------- Screen 13 : Beyond Macro vs Micro (redesigned) ----------
   Amounts are illustrative single-serving label values, not a complete
   profile. The unit is the teaching signal: macros are commonly measured
   in g, micros in mg or µg. Wording stays "generally / commonly". */
const MM_NUTRIENTS = [
  { id:'carb',    name:'Carbohydrates', amount:'24',  unit:'g',  cat:'macro' },
  { id:'protein', name:'Protein',       amount:'8',   unit:'g',  cat:'macro' },
  { id:'fat',     name:'Fat',           amount:'4',   unit:'g',  cat:'macro' },
  { id:'calcium', name:'Calcium',       amount:'120', unit:'mg', cat:'micro' },
  { id:'iron',    name:'Iron',          amount:'3',   unit:'mg', cat:'micro' },
  { id:'b12',     name:'Vitamin B12',   amount:'1.1', unit:'µg', cat:'micro' },
];
const MM_CATS = {
  macro: { title:'Macronutrients', line:'Generally needed in larger amounts' },
  micro: { title:'Micronutrients', line:'Generally needed in smaller amounts' },
};
const MM_INTERPRET = {
  prompt: 'What does “macro” mean?',
  options: [
    'Macronutrients are physically larger nutrients.',
    'Macronutrients are generally required in larger amounts.',
    'Micronutrients are less important because smaller amounts are needed.',
  ],
  correct: 1,
  feedback: '“Macro” and “micro” refer to required quantity, not physical size or importance.',
};
/* Response options for the fact-check state. */
const MM_CLAIM_OPTIONS = [
  { key:'accurate',   label:'Accurate' },
  { key:'incomplete', label:'Incomplete' },
  { key:'incorrect',  label:'Incorrect' },
];
/* Reveal notes distinguish dominant vs supporting nutrients — never "only". */
const MM_CLAIMS = [
  {
    text: 'Nuts are a protein food.',
    correct: 'incomplete',
    reveal: [
      { label:'Fat',      note:'dominant macronutrient' },
      { label:'Protein',  note:'also present' },
      { label:'Minerals', note:'also present' },
    ],
    feedback: 'Nuts provide protein, but fat is usually their dominant macronutrient.',
  },
  {
    text: 'Curd is only a source of calcium.',
    correct: 'incomplete',
    reveal: [
      { label:'Protein',            note:'macronutrient' },
      { label:'Carbohydrates / fat', note:'macronutrients' },
      { label:'Calcium',            note:'micronutrient' },
    ],
    feedback: 'Calcium is notable, but curd also provides macronutrients such as protein.',
  },
  {
    text: 'Micronutrients matter less because the body needs smaller amounts.',
    correct: 'incorrect',
    reveal: [],
    feedback: 'Smaller required amounts do not make micronutrients less important. Both macro and micronutrients are essential.',
  },
];
const MM_TAKEAWAYS = [
  { lead:'Macro and micro refer to quantity.',        sub:'Not physical size, and not importance.' },
  { lead:'Smaller does not mean less important.',       sub:'Both groups are essential to the body.' },
  { lead:'Foods rarely fit into one nutrient category.', sub:'Most carry a dominant nutrient plus supporting ones.' },
];

/* ---------- Screen : Same Calories, Different Nutrition ---------- */
/* Both meals carry EXACTLY the same calories (kcal) on purpose — the point is that
   nutrient profiles still differ. Nutrient values are illustrative single-serving
   teaching numbers, NOT medical values. status: good | borderline | low | high
   maps to colours green | yellow | red (both low and high read as red). */
const MEAL_COMPARISON = {
  kcal: 650,
  guessQuestion: 'Guess which meal has more calories?',
  guessOptions: [
    { key:'A',    label:'Meal A' },
    { key:'B',    label:'Meal B' },
    { key:'same', label:'Both have the same calories' },
  ],
  revealTitle: 'Both meals contain 650 kcal.',
  revealLine:  'They provide the same amount of energy — but do they nourish the body in the same way?',
  nutrientSummary: 'Same calories. Very different nutrient profiles.',
  legend: [
    { status:'good',       label:'Good' },
    { status:'borderline', label:'Borderline' },
    { status:'bad',        label:'Low or excessive' },
  ],
  flip: {
    front:    '650 kcal = 650 kcal',
    frontSub: 'The energy is equal. Is the nutrition equal too?',
    cta:      'Flip to reveal',
    back:     'Calories tell us how much energy a food provides. They do not tell us how much protein, fibre, vitamins, minerals, sugar or fat the food contains.',
    backSub:  'To understand a meal properly, look beyond calories and compare its nutrients too.',
  },
  transitionLine: 'Calories show the energy entering the body — but not the nutrients behind it. Next, build a plate and see how each food changes what it provides.',
  transitionCta:  'Build Your Plate',
  mealA: {
    name: 'Meal A',
    items: [
      { name:'Paneer Wrap',     img:'assets/paneer.jpeg', icon:'muscle' },
      { name:'Curd',            img:null,                 icon:'drop'   },
      { name:'Vegetable Salad', img:null,                 icon:'leaf'   },
    ],
  },
  mealB: {
    name: 'Meal B',
    items: [
      { name:'Burger',          img:null, icon:'watch' },
      { name:'Fries',           img:null, icon:'watch' },
      { name:'Sweetened Drink', img:null, icon:'drop'  },
    ],
  },
  /* revealed one at a time, top to bottom, in this order */
  nutrients: [
    { name:'Protein',       a:{ value:28,  unit:'g',  status:'good' },       b:{ value:14,  unit:'g',  status:'low'  } },
    { name:'Fibre',         a:{ value:9,   unit:'g',  status:'good' },       b:{ value:3,   unit:'g',  status:'low'  } },
    { name:'Added Sugar',   a:{ value:5,   unit:'g',  status:'good' },       b:{ value:24,  unit:'g',  status:'high' } },
    { name:'Saturated Fat', a:{ value:7,   unit:'g',  status:'borderline' }, b:{ value:13,  unit:'g',  status:'high' } },
    { name:'Calcium',       a:{ value:320, unit:'mg', status:'good' },       b:{ value:110, unit:'mg', status:'low'  } },
  ],
};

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

/* ---------- Screen : Plate Impact Lab — Free Experiment ---------- */
const FREE_PLATE_START = ['brice', 'dal', 'spinach']; // a simple starting plate to explore from

/* ---------- Plate Impact Lab : Live Nutrition Impact Dashboard config ----------
   Seven tracked nutrients. Ranges are approximate SINGLE-MEAL educational reference
   bands for a Grade-8 context (roughly one-third of a day) — teaching signals, NOT
   medical values. Status text: No value yet / Low / Balanced / High.
     value 0           -> grey  "No value yet"
     value < redLow    -> red   "Low"   (too little)
     redLow..balLo     -> amber "Low"   (close to the low limit)
     balLo..balHi      -> green "Balanced"
     balHi..redHigh    -> amber "High"  (close to the high limit)
     value > redHigh   -> red   "High"  (too much)
   `max` sizes the progress bar. `dp` = decimal places shown (iron uses 1). */
const LAB_NUTRIENTS = [
  { key:'kcal',    label:'Calories',      unit:'kcal', dp:0, redLow:200, balLo:350, balHi:700, redHigh:850, max:900  },
  { key:'protein', label:'Protein',       unit:'g',    dp:0, redLow:8,   balLo:15,  balHi:32,  redHigh:48,  max:55   },
  { key:'carbs',   label:'Carbohydrates', unit:'g',    dp:0, redLow:20,  balLo:40,  balHi:80,  redHigh:110, max:120  },
  { key:'fat',     label:'Fat',           unit:'g',    dp:0, redLow:5,   balLo:10,  balHi:28,  redHigh:40,  max:45   },
  { key:'fibre',   label:'Fibre',         unit:'g',    dp:0, redLow:3,   balLo:6,   balHi:14,  redHigh:22,  max:24   },
  { key:'calcium', label:'Calcium',       unit:'mg',   dp:0, redLow:120, balLo:250, balHi:550, redHigh:950, max:1000 },
  { key:'iron',    label:'Iron',          unit:'mg',   dp:1, redLow:1.5, balLo:3,   balHi:7,   redHigh:13,  max:14   },
];

/* One short, dynamic insight per food (max two sentences, benefits + trade-offs,
   never framed as simply "good" or "bad"). Shown after each addition. */
const FOOD_INSIGHTS = {
  eggs:     'Adds high-quality protein and some vitamin D for growth and repair. Also brings a little fat.',
  chicken:  'A lean source of protein that supports muscle repair, with very few carbohydrates.',
  paneer:   'Boosts protein and calcium, but also increases fat and calories.',
  tofu:     'Adds protein, calcium and iron with moderate fat, supporting muscles and bones.',
  gyogurt:  'Adds protein and calcium and may support digestion. Contains little fibre.',
  dal:      'Adds protein and carbohydrates, supporting energy and repair, plus useful fibre and iron.',
  chickpeas:'Add protein, carbohydrates and fibre for energy and repair, and raise calories a little.',
  fish:     'Adds protein and vitamin D for muscles and bones, along with some healthy fat.',
  milk:     'Adds protein and calcium for bones, with some fat and calories.',
  peanuts:  'Add healthy fats, protein and minerals, but are calorie-dense.',
  cheese:   'Boosts calcium and protein, but also adds fat and sodium.',
  ragi:     'Adds carbohydrates, calcium and iron, supporting energy and bones.',
  cereal:   'Fortified cereal adds carbohydrates, iron and calcium, but can also carry added sugar.',
  almonds:  'Add healthy fats, calcium and fibre, but are calorie-dense.',
  sesame:   'Adds calcium and healthy fats in a small, concentrated serving.',
  spinach:  'Adds iron, fibre and micronutrients with few calories.',
  oats:     'Add carbohydrates and fibre for steady energy and digestion.',
  apple:    'Adds carbohydrates, natural sugar and fibre with few calories.',
  banana:   'Adds carbohydrates, natural sugar, fibre and potassium.',
  brice:    'Quickly increases carbohydrates and calories, with some fibre.',
  walnuts:  'Add healthy fats and a little protein, but are calorie-dense.',
  salad:    'Adds fibre and healthy fats from oil with relatively few calories.',
  wgroti:   'Whole-grain roti mainly adds carbohydrates and fibre for energy.',
  rajma:    'Adds protein, carbohydrates and fibre, supporting energy and repair.',
  samosa:   'Raises fat and calories faster than most nutrients.',
  jalebi:   'Adds a large amount of added sugar and calories with few other nutrients.',
  chips:    'Raise fat, sodium and calories faster than most nutrients.',
  wbread:   'Mainly adds refined carbohydrates and sodium with little fibre.',
  sugtea:   'Adds added sugar and calories with few other nutrients.',
  soda:     'Adds a large amount of added sugar and calories with no other nutrients.',
};

/* ---------- Screen : Create My Plate — Decision Challenge ---------- */
/* Config-driven challenges over the SHARED plate builder. Evaluation logic lives in app.js
   keyed by `type`; multiple valid food combinations satisfy each one. No fixed correct plate.
   Every challenge is scored against its CAPTURED starting plate (Before → After), never the
   previous edit. Each carries three progressive hints and a reflection spec. */
const DECISION_CHALLENGES = [
  {
    id:'protein', type:'protein', target:'protein', unit:'g',
    label:'Protein',
    title:'Boost the Protein',
    goal:'Increase the plate’s protein by at least <b>10 g</b> using no more than <b>2 food changes</b>.',
    successLabel:'+10 g protein',
    minDelta:10, maxChanges:2,
    startPlate:['brice', 'salad', 'apple'],
    hints:[
      'Compare the protein contribution of the foods in the library with the foods currently on your plate.',
      'A replacement may be more effective than simply adding another food.',
      'Look closely at eggs, paneer, tofu, grilled chicken and dal.',
    ],
    reflect:{
      style:'topChange', metric:'protein',
      q:'Which of your changes contributed the most to the protein increase?',
      confirm:'Correct. That change added the most protein while staying within the change limit.',
    },
  },
  {
    id:'calories', type:'calories', target:'kcal', unit:' kcal',
    label:'Energy',
    title:'Trim the Calories',
    goal:'Reduce calories by at least <b>100 kcal</b> while keeping protein within <b>5 g</b> of the starting value.',
    successLabel:'−100 kcal',
    calDelta:-100, proteinTol:5,
    startPlate:['paneer', 'brice', 'soda'],
    hints:[
      'Look for a food that adds a lot of calories but little protein.',
      'Removing one item can be more effective than swapping two.',
      'Look closely at the soft drink, samosa, jalebi and chips.',
    ],
    reflect:{
      style:'fixed',
      q:'Which nutrient was hardest to preserve while reducing calories?',
      options:[
        { text:'Protein — it is easy to lose when you remove calorie-dense foods.', correct:true },
        { text:'Carbohydrates — they never change on a plate.', correct:false },
        { text:'Water content — it decides the calorie total.', correct:false },
      ],
      confirm:'Correct. Big, calorie-dense foods often carry the protein too, so it takes care to cut calories without losing it.',
    },
  },
  {
    id:'balance', type:'balance', target:'variety', unit:'',
    label:'Balance',
    title:'Balance the Plate',
    goal:'Build a plate with at least <b>4 nutrient groups</b> without going over <b>750 kcal</b>.',
    successLabel:'4 nutrient groups',
    minVariety:4, calLimit:750,
    startPlate:['brice', 'soda'],
    hints:[
      'Each food carries one or more nutrient groups — protein, carbs, fats, calcium, vitamin D or fibre.',
      'Swapping out an empty-calorie food frees room under the calorie limit.',
      'Low-calorie foods like spinach, almonds and tofu each add new groups.',
    ],
    reflect:{
      style:'topChange', metric:'variety',
      q:'Which change improved overall balance rather than only one nutrient?',
      confirm:'Correct. That food introduced the most new nutrient groups to the plate.',
    },
  },
];

/* ---------- Screen : Reflection and Mission Complete ---------- */
const MISSION_RECAP = [
  { label:'Food',         icon:'leaf',  line:'Most foods provide a combination of nutrients.' },
  { label:'Nutrients',    icon:'bulb',  line:'Nutrients support energy, growth, repair and everyday functions.' },
  { label:'Calories',     icon:'clock', line:'Calories tell us how much energy food provides.' },
  { label:'Body',         icon:'heart', line:'One meal can support many parts of the body at once.' },
  { label:'Plate Changes',icon:'check', line:'Adding or removing one food can change several values.' },
  { label:'Energy Needs', icon:'pulse', line:'The same meal compares differently for different people.' },
];
/* Reflection questions (options in a fixed, non-obvious order — correct is not always first). */
const REFLECT_Q1 = {
  q:'What can a calorie number tell you about a meal — and what can it not tell you?',
  options:[
    { id:'every',      text:'It tells us every nutrient in the meal.',
      fb:'Calories measure energy. They do not show protein, fats, vitamins, minerals or food variety by themselves.' },
    { id:'correct',    text:'It tells us how much energy the meal provides, but not its complete nutrient profile or whether it suits every person’s needs.' },
    { id:'perfect',    text:'It tells us whether the meal is perfect for everyone.',
      fb:'People can have different energy needs, so one calorie number cannot tell us whether a meal suits everyone.' },
    { id:'healthiest', text:'It tells us which food is always the healthiest.',
      fb:'A calorie number does not decide whether one food is always better than another. We need to look at the complete meal.' },
  ],
  correct:'correct',
  confirm:'Exactly. Calories measure energy, but they do not tell the whole nutritional story.',
  explain:'To understand a meal, we also need to consider its nutrients, food variety, body functions and the person’s approximate energy needs.',
};
const REFLECT_Q2 = {
  q:'Which statement best describes what happened when you changed this plate?',
  options:[
    { id:'onlycal',     text:'Only the calorie number could change.',
      fb:'Changing a food can move protein, carbs, fats and variety too — not just calories.' },
    { id:'onenutrient', text:'Every food changed only one nutrient.',
      fb:'Most foods carry several nutrients, so one change can shift multiple indicators at once.' },
    { id:'correct',     text:'Changing one food could affect calories and several nutrient indicators at the same time.' },
    { id:'everyone',    text:'The plate became suitable for every person.',
      fb:'No single plate automatically suits everyone — energy needs differ from person to person.' },
  ],
  correct:'correct',
  confirm:'Right — one change can move several parts of the plate at once.',
};
const MISSION_CAPABILITIES = [
  'Looked beyond calories',
  'Connected food to body needs',
  'Changed a plate with purpose',
  'Compared different energy needs',
];

/* ---------- Screen : The Bigger Health Picture (ending) ---------- */
const BHP_STAGES = [
  { msg:'You can now decode what this meal provides.' },
  { msg:'But the same meal can interact differently with different bodies and needs.' },
  { msg:'Health develops through many connected choices and conditions over time.' },
  { msg:'Food, body needs, activity, sleep and daily habits all interact — over time.' },
];
const BHP_FACTORS = [
  { label:'Activity Level',   icon:'pulse'  },
  { label:'Sleep',            icon:'moon'   },
  { label:'Age & Growth',     icon:'clock'  },
  { label:'Body Composition', icon:'stairs' },
  { label:'Muscle Mass',      icon:'muscle' },
  { label:'Daily Habits',     icon:'check'  },
  { label:'Lifestyle',        icon:'leaf'   },
  { label:'Health Context',   icon:'heart'  },
];
const BHP_QUESTION = 'What happens when food, body needs, activity, sleep and daily habits all interact over time?';
