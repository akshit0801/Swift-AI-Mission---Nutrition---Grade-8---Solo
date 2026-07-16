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
const FOODS = [
  { id:'eggs',      name:'Eggs (3 boiled)',        groups:['muscle'],        kcal:234, protein:19, calcium:84,  vitD:123, fibre:0, sodium:186, sugar:0 },
  { id:'chicken',   name:'Grilled Chicken (200g)', groups:['muscle'],        kcal:280, protein:56, calcium:20,  vitD:8,   fibre:0, sodium:110, sugar:0 },
  { id:'paneer',    name:'Paneer (150g)',          groups:['muscle','bone'], kcal:400, protein:28, calcium:310, vitD:0,   fibre:0, sodium:27,  sugar:0 },
  { id:'tofu',      name:'Tofu (200g)',            groups:['muscle','bone'], kcal:290, protein:36, calcium:700, vitD:0,   fibre:4, sodium:28,  sugar:0 },
  { id:'gyogurt',   name:'Greek Yogurt (300g)',    groups:['muscle','bone'], kcal:210, protein:29, calcium:345, vitD:0,   fibre:0, sodium:98,  sugar:0 },
  { id:'dal',       name:'Dal / Lentils (1.5 katori)', groups:['muscle'],    kcal:225, protein:15, calcium:30,  vitD:0,   fibre:12,sodium:9,   sugar:0 },
  { id:'chickpeas', name:'Chickpeas (1.5 katori)', groups:['muscle'],        kcal:270, protein:16, calcium:75,  vitD:0,   fibre:14,sodium:11,  sugar:0 },
  { id:'fish',      name:'Grilled Fish (150g)',    groups:['muscle','heart'],kcal:270, protein:39, calcium:30,  vitD:675, fibre:0, sodium:98,  sugar:0 },
  { id:'milk',      name:'Milk (2 glasses)',       groups:['muscle','bone'], kcal:300, protein:16, calcium:600, vitD:200, fibre:0, sodium:210, sugar:0 },
  { id:'peanuts',   name:'Peanuts (60g)',          groups:['muscle'],        kcal:340, protein:15, calcium:40,  vitD:0,   fibre:6, sodium:10,  sugar:0 },
  { id:'cheese',    name:'Cheese (2 slices)',      groups:['bone'],          kcal:220, protein:14, calcium:400, vitD:0,   fibre:0, sodium:348, sugar:0 },
  { id:'ragi',      name:'Ragi (1.5 bowl)',        groups:['bone'],          kcal:400, protein:9,  calcium:430, vitD:0,   fibre:14,sodium:6,   sugar:0 },
  { id:'cereal',    name:'Fortified Cereal (1.5 bowl)', groups:['bone'],     kcal:285, protein:8,  calcium:375, vitD:600, fibre:6, sodium:225, sugar:12 },
  { id:'almonds',   name:'Almonds (20 pcs)',       groups:['bone','heart'],  kcal:140, protein:6,  calcium:60,  vitD:0,   fibre:4, sodium:0,   sugar:0 },
  { id:'sesame',    name:'Sesame Seeds (2 tbsp)',  groups:['bone'],          kcal:104, protein:3,  calcium:176, vitD:0,   fibre:2, sodium:2,   sugar:0 },
  { id:'spinach',   name:'Spinach (1.5 cup)',      groups:['bone','heart'],  kcal:62,  protein:8,  calcium:368, vitD:0,   fibre:6, sodium:36,  sugar:0 },
  { id:'oats',      name:'Oats (1 bowl)',          groups:['heart'],         kcal:150, protein:5,  calcium:20,  vitD:0,   fibre:5, sodium:2,   sugar:0 },
  { id:'apple',     name:'Apple (1 large)',        groups:['heart'],         kcal:110, protein:1,  calcium:12,  vitD:0,   fibre:6, sodium:3,   sugar:0 },
  { id:'banana',    name:'Banana (1 large)',       groups:['heart'],         kcal:120, protein:1,  calcium:8,   vitD:0,   fibre:4, sodium:2,   sugar:0 },
  { id:'brice',     name:'Brown Rice (1 bowl)',    groups:['heart'],         kcal:215, protein:5,  calcium:20,  vitD:0,   fibre:4, sodium:10,  sugar:0 },
  { id:'walnuts',   name:'Walnuts (8 halves)',     groups:['heart'],         kcal:110, protein:3,  calcium:12,  vitD:0,   fibre:2, sodium:1,   sugar:0 },
  { id:'salad',     name:'Olive-Oil Salad (big bowl)', groups:['heart'],     kcal:160, protein:3,  calcium:35,  vitD:0,   fibre:8, sodium:100, sugar:3 },
  { id:'wgroti',    name:'Whole-Grain Roti (2 pieces)', groups:['heart'],    kcal:220, protein:6,  calcium:20,  vitD:0,   fibre:6, sodium:300, sugar:0 },
  { id:'rajma',     name:'Beans / Rajma (1.2 katori)', groups:['heart'],     kcal:210, protein:9,  calcium:60,  vitD:0,   fibre:12,sodium:9,   sugar:0 },
  { id:'samosa',    name:'Samosa (2 pieces)',      groups:['watch'],         kcal:400, protein:6,  calcium:20,  vitD:0,   fibre:2, sodium:420, sugar:1 },
  { id:'jalebi',    name:'Jalebi (4 pieces)',      groups:['watch'],         kcal:300, protein:2,  calcium:10,  vitD:0,   fibre:0, sodium:20,  sugar:42 },
  { id:'chips',     name:'Chips (1 large pack)',   groups:['watch'],         kcal:260, protein:3,  calcium:15,  vitD:0,   fibre:1, sodium:280, sugar:0 },
  { id:'wbread',    name:'White Bread (3 slices)', groups:['watch'],         kcal:240, protein:7,  calcium:60,  vitD:0,   fibre:1, sodium:460, sugar:4 },
  { id:'sugtea',    name:'Sugary Tea (2 cups)',    groups:['watch'],         kcal:180, protein:2,  calcium:40,  vitD:0,   fibre:0, sodium:20,  sugar:20 },
  { id:'soda',      name:'Soft Drink (500ml)',     groups:['watch'],         kcal:210, protein:0,  calcium:13,  vitD:0,   fibre:0, sodium:50,  sugar:55 },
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
