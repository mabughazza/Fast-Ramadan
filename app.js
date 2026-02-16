/**
 * مغامرة الصائم الصغير - Little Fasters Adventure
 * Full game logic - Arabic RTL Ramadan Kids PWA
 */

// ===== Constants =====
const LEVELS = [
  { name: 'مبتدئ 🌱', threshold: 0 },
  { name: 'شجاع ⭐', threshold: 200 },
  { name: 'بطل 🏆', threshold: 500 },
  { name: 'أسطورة 👑', threshold: 1000 },
  { name: 'رمضاني 🌙', threshold: 2000 }
];
// Avatar groups: boys, girls, animals, fantasy — clearly labeled
const AVATAR_GROUPS = [
  { label:'أولاد', avatars:['🧒','👦','🧑','👲','🧔','🙎‍♂️','🙋‍♂️','😎'] },
  { label:'بنات', avatars:['👧','🧒‍♀️','👩','🧕','💁‍♀️','🙋‍♀️','🧏‍♀️','👸'] },
  { label:'حيوانات', avatars:['🦁','🐯','🐼','🦊','🐸','🐨','🐰','🦋'] },
  { label:'مغامرة', avatars:['🐉','🦄','⭐','🌙','🚀','💎','🏆','🌟'] }
];
// Flat list for backward compat
const AVATARS = AVATAR_GROUPS.flatMap(g => g.avatars);

const HEROES = [
  // Girls first — equal representation
  { id:'princess',  name:'أميرة',       icon:'👸',  desc:'شجاعة وحكيمة', gender:'f' },
  { id:'fairy',     name:'جنية النور',  icon:'🧚‍♀️', desc:'تنثر السعادة', gender:'f' },
  { id:'sorceress', name:'ساحرة الخير', icon:'🧙‍♀️', desc:'حكيمة ومبدعة', gender:'f' },
  { id:'archer',    name:'رامية النور', icon:'🏹',  desc:'دقيقة وصادقة', gender:'f' },
  { id:'scientist_f',name:'عالِمة',     icon:'👩‍🔬', desc:'ذكية ومبتكرة', gender:'f' },
  // Boys
  { id:'knight',    name:'فارس',        icon:'⚔️',  desc:'قوي وصادق', gender:'m' },
  { id:'explorer',  name:'مستكشف',      icon:'🗺️',  desc:'يحب المغامرة', gender:'m' },
  { id:'astronaut', name:'رائد فضاء',   icon:'🚀',  desc:'يصل للنجوم', gender:'m' },
  { id:'scientist', name:'عالِم',       icon:'🔬',  desc:'ذكي ومبدع', gender:'m' },
  { id:'captain',   name:'قائد',        icon:'🦸',  desc:'شجاع وقائد', gender:'m' }
];

const COLORS = [
  '#f0b429','#38c9b0','#e85d75','#9b59b6',
  '#3498db','#e67e22','#2ecc71','#e74c3c',
  '#1abc9c','#f39c12','#8e44ad','#16a085'
];
const POINT_RATES = {
  reachTarget: 100,
  reachMaghrib: 150,
  bonusPerMin: 1,
  mult30: 1.5,
  mult60: 2,
  mult90: 2.5,
  streakBonus: 20,
  streak4Chest: 200,
  suhoor: 20,
  deed: 15,
  quest: 25,
  penaltyNeeded: -20,
  penaltyForgot: -30
};
const THEMES_DATA = {
  dayOfMonth: (d) => {
    const seed = new Date(d.dateISO).getDate();
    const days = ['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
    const day = new Date(d.dateISO).getDay();
    return days[day];
  }
};
const SHOP_ITEMS = [
  { id:'double_bonus', name:'مضاعفة النقاط ليوم', icon:'⚡', price:150, type:'powerup', desc:'ضاعف نقاطك ليوم كامل' },
  { id:'grace_token', name:'رمز العفو الإضافي', icon:'💎', price:200, type:'powerup', desc:'احصل على رمز عفو إضافي (مرة واحدة)' },
  { id:'mystery_box', name:'صندوق المفاجآت', icon:'🎁', price:100, type:'mystery', desc:'مفاجأة لا تعرف محتواها!' },
  { id:'skin_fire', name:'مظهر اللهب', icon:'🔥', price:120, type:'skin', desc:'مظهر ناري رائع' },
  { id:'skin_ice', name:'مظهر الثلج', icon:'❄️', price:120, type:'skin', desc:'مظهر ثلجي هادئ' },
  { id:'crown', name:'التاج الذهبي', icon:'👑', price:300, type:'cosmetic', desc:'تاج الأبطال' },
  { id:'medal_ramadan', name:'ميدالية رمضان', icon:'🏅', price:250, type:'badge', desc:'ميدالية الصيام المميزة' },
  { id:'sound_pack', name:'حزمة الأصوات', icon:'🔔', price:80, type:'audio', desc:'أصوات تشجيع جديدة' }
];
const ACHIEVEMENTS = [
  { id:'first_fast', name:'أول صيام', icon:'🌅', condition:'complete 1 day', secret:false },
  { id:'streak_3', name:'ثلاثة متتالية', icon:'🔥', condition:'3-day streak', secret:false },
  { id:'streak_7', name:'أسبوع كامل', icon:'⭐', condition:'7-day streak', secret:false },
  { id:'suhoor_3', name:'ثلاث سحورات', icon:'🌙', condition:'3 suhoors in a row', secret:true },
  { id:'full_month', name:'بطل رمضان', icon:'🏆', condition:'complete all 30 days', secret:false },
  { id:'zero_penalty', name:'بلا خطأ', icon:'💎', condition:'10 days no penalty', secret:true },
  { id:'all_quests', name:'منجز المهام', icon:'📜', condition:'complete all quests in a day', secret:false },
  { id:'early_bird', name:'الديك الفصيح', icon:'🐓', condition:'5 suhoors total', secret:true },
  { id:'helper', name:'المساعد الكبير', icon:'🤝', condition:'help 10 times', secret:false },
  { id:'study_star', name:'نجم المذاكرة', icon:'📚', condition:'study 5 times', secret:false }
];
const DAILY_QUESTS = [
  { id:'dua', name:'دعاء قبل الإفطار', icon:'🤲', points:25 },
  { id:'help', name:'ساعدت بالبيت', icon:'🏠', points:15 },
  { id:'pray', name:'صليت', icon:'🕌', points:25 },
  { id:'quran', name:'قرأت آية', icon:'📖', points:20 },
  { id:'kindness', name:'عمل خيري', icon:'❤️', points:15 },
  { id:'water', name:'شربت ماء في السحور', icon:'💧', points:10 },
  { id:'sleep_early', name:'نمت مبكراً', icon:'😴', points:10 }
];
const GOOD_DEEDS = [
  { id:'suhoor', name:'صحيت السحور', icon:'🌙', points:20 },
  { id:'helped', name:'ساعدت', icon:'🤝', points:15 },
  { id:'study', name:'ذاكرت بدري', icon:'📚', points:20 },
  { id:'no_cry', name:'ما عيّط', icon:'😊', points:15 },
  { id:'listen', name:'سمعت بابا وماما', icon:'👨‍👩‍👧', points:20 },
  { id:'cook', name:'ساعدت ماما بالطبخ', icon:'👩‍🍳', points:20 },
  { id:'bed', name:'رتبت سريري', icon:'🛏️', points:10 }
];
const JOURNEY_STAGES = [
  { id:'start', name:'البداية', icon:'🏡', req:0, reward:'بدأت المغامرة!', pts:0 },
  { id:'village', name:'القرية', icon:'🌳', req:100, reward:'شارة المبتدئ', pts:100 },
  { id:'desert', name:'الصحراء', icon:'🏜️', req:300, reward:'شارة الصابر', pts:300 },
  { id:'mountain', name:'الجبل', icon:'⛰️', req:600, reward:'شارة القوة', pts:600 },
  { id:'sea', name:'البحر', icon:'🌊', req:1000, reward:'شارة المغامر', pts:1000 },
  { id:'stars', name:'النجوم', icon:'⭐', req:1500, reward:'شارة الشجاع', pts:1500 },
  { id:'moon', name:'القمر', icon:'🌙', req:2000, reward:'تاج رمضان', pts:2000 }
];
const MASCOT_TIPS = [
  'استمر يا بطل! كل دقيقة تصبر فيها تكسب نقاطاً 🌟',
  'الصيام يقوّي الإرادة والجسم معاً 💪',
  'تذكر: الصبر مفتاح الفرج 🗝️',
  'أنت أقوى مما تتخيل! 🦁',
  'اشرب الماء جيداً في السحور 💧',
  'ساعد والديك اليوم وستكسب نقاطاً مضاعفة 🤝',
  'كل يوم صيام هو بطولة جديدة 🏆',
  'الدعاء قبل الإفطار يجلب البركة 🤲',
  'إذا شعرت بالجوع فكّر في أجر الصيام 🌙',
  'قرّب من ربك بقراءة آية اليوم 📖'
];

// ===== State Management =====
let STATE = {
  profiles: [],
  currentProfileId: null,
  timetable: [],
  nightMode: false,
  ramadanDays: 30,       // Will be set to 29 or 30 when Eid is confirmed
  eidConfirmed: false,   // true after parent confirms Eid date
  eidTomorrow: null,     // true/false after day-29 confirmation
  quizQuestions: [],     // Loaded from questions.json
  eidNotifSent: false    // Day-29 8pm notification sent flag
};

let installPrompt = null;
let timerInterval = null;
let notifGranted = false;

// ===== Storage =====
function saveState() {
  try {
    localStorage.setItem('lfa_state', JSON.stringify(STATE));
  } catch (e) {
    console.error('saveState failed:', e);
  }
}
function loadState() {
  try {
    const s = localStorage.getItem('lfa_state');
    if (!s) return;
    // SECURITY: Use safe JSON parse to prevent prototype pollution
    const raw = Security.safeJSONParse(s);
    if (!raw) { console.warn('State parse failed, using defaults'); return; }
    // SECURITY: Validate and sanitize all loaded data
    const sanitized = Security.validateAndSanitizeState(raw);
    if (!sanitized) { console.warn('State validation failed, using defaults'); return; }
    STATE = { ...STATE, ...sanitized };
  } catch (e) {
    console.error('loadState error:', e);
  }
}
function currentProfile() {
  return STATE.profiles.find(p => p.id === STATE.currentProfileId) || null;
}
function updateProfile(updates) {
  const idx = STATE.profiles.findIndex(p => p.id === STATE.currentProfileId);
  if (idx !== -1) STATE.profiles[idx] = { ...STATE.profiles[idx], ...updates };
  saveState();
}
function todayISO() {
  return new Date().toISOString().split('T')[0];
}
function getTodayData() {
  return STATE.timetable.find(d => d.dateISO === todayISO()) || STATE.timetable[0] || null;
}
function todayLog(profile) {
  if (!profile.dayLogs) profile.dayLogs = {};
  const d = todayISO();
  if (!profile.dayLogs[d]) profile.dayLogs[d] = {
    targetReached: false,
    maghribReached: false,
    ateDrankReason: null,
    ateDrankTime: null,
    deeds: [],
    quests: [],
    graceUsed: false,
    protected: false,
    pointsToday: 0,
    suhoor: false
  };
  return profile.dayLogs[d];
}

// ===== Load Timetable =====
async function loadTimetable() {
  try {
    const res = await fetch('./data.json');
    STATE.timetable = await res.json();
  } catch {
    STATE.timetable = [
      {"dateISO":"2026-02-18","ramadanDay":1,"weekdayAr":"الأربعاء","fajr":"04:49","sunrise":"06:07","dhuhr":"11:49","asr":"15:05","maghrib":"17:32","isha":"19:02"},
      {"dateISO":"2026-02-19","ramadanDay":2,"weekdayAr":"الخميس","fajr":"04:48","sunrise":"06:06","dhuhr":"11:49","asr":"15:05","maghrib":"17:33","isha":"19:03"},
      {"dateISO":"2026-02-20","ramadanDay":3,"weekdayAr":"الجمعة","fajr":"04:47","sunrise":"06:05","dhuhr":"11:49","asr":"15:05","maghrib":"17:34","isha":"19:04"},
      {"dateISO":"2026-02-21","ramadanDay":4,"weekdayAr":"السبت","fajr":"04:47","sunrise":"06:06","dhuhr":"11:49","asr":"15:06","maghrib":"17:34","isha":"19:04"},
      {"dateISO":"2026-02-22","ramadanDay":5,"weekdayAr":"الأحد","fajr":"04:46","sunrise":"06:03","dhuhr":"11:48","asr":"15:06","maghrib":"17:35","isha":"19:05"},
      {"dateISO":"2026-02-23","ramadanDay":6,"weekdayAr":"الاثنين","fajr":"04:45","sunrise":"06:02","dhuhr":"11:48","asr":"15:06","maghrib":"17:35","isha":"19:05"},
      {"dateISO":"2026-02-24","ramadanDay":7,"weekdayAr":"الثلاثاء","fajr":"04:44","sunrise":"06:02","dhuhr":"11:48","asr":"15:06","maghrib":"17:36","isha":"19:06"}
    ];
  }
  saveState();
}

// ===== Load Quiz Questions =====
async function loadQuizQuestions() {
  if (STATE.quizQuestions && STATE.quizQuestions.length > 0) return; // Already loaded
  try {
    const res = await fetch('./questions.json');
    const data = await res.json();
    if (Array.isArray(data) && data.length > 0) {
      STATE.quizQuestions = data;
    }
  } catch (e) {
    console.warn('Could not load questions.json:', e);
    STATE.quizQuestions = [];
  }
}

// ===== Time Utils =====
function parseTime(timeStr, dateStr) {
  const [h, m] = timeStr.split(':').map(Number);
  const base = new Date(dateStr + 'T00:00:00');
  base.setHours(h, m, 0, 0);
  return base;
}
function minsUntil(timeStr, dateStr) {
  const target = parseTime(timeStr, dateStr || todayISO());
  return (target - new Date()) / 60000;
}
function formatCountdown(ms) {
  if (ms <= 0) return '00:00:00';
  const totalSecs = Math.floor(ms / 1000);
  const h = Math.floor(totalSecs / 3600).toString().padStart(2, '0');
  const m = Math.floor((totalSecs % 3600) / 60).toString().padStart(2, '0');
  const s = (totalSecs % 60).toString().padStart(2, '0');
  return `${h}:${m}:${s}`;
}
function hoursMinSince(timeStr, dateStr) {
  const start = parseTime(timeStr, dateStr || todayISO());
  const diff = new Date() - start;
  if (diff < 0) return null;
  const totalMins = Math.floor(diff / 60000);
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  return { h, m, totalMins };
}
function progressFrac(fajrStr, maghribStr) {
  const fajr = parseTime(fajrStr, todayISO());
  const maghrib = parseTime(maghribStr, todayISO());
  const now = new Date();
  const total = maghrib - fajr;
  const elapsed = now - fajr;
  return Math.min(1, Math.max(0, elapsed / total));
}

// ===== Profile Level =====
function getLevel(pts) {
  let lv = LEVELS[0];
  for (const l of LEVELS) { if (pts >= l.threshold) lv = l; }
  return lv;
}
function getNextLevel(pts) {
  for (const l of LEVELS) { if (pts < l.threshold) return l; }
  return null;
}
function getLevelProgress(pts) {
  const cur = LEVELS.slice().reverse().find(l => pts >= l.threshold) || LEVELS[0];
  const next = getNextLevel(pts);
  if (!next) return 1;
  const range = next.threshold - cur.threshold;
  const progress = pts - cur.threshold;
  return Math.min(1, progress / range);
}

// ===== Today's Target =====
function getTodayTarget(profile, todayData) {
  if (!profile || !todayData) return { name: 'المغرب', time: null, type: 'maghrib' };
  const rd = todayData.ramadanDay;
  const plan = profile.plan || { dhuhrDays:15, asrDays:10, maghribDays:5 };
  let type;
  if (rd <= plan.dhuhrDays) type = 'dhuhr';
  else if (rd <= plan.dhuhrDays + plan.asrDays) type = 'asr';
  else type = 'maghrib';
  const names = { dhuhr:'الظهر', asr:'العصر', maghrib:'المغرب' };
  const times = { dhuhr:todayData.dhuhr, asr:todayData.asr, maghrib:todayData.maghrib };
  return { type, name:names[type], time:times[type] };
}

// ===== Generate Plan by Difficulty (fixed totals, max = ramadanDays) =====
// Beginner:  15 dhuhr + 10 asr + 5 maghrib  = 30
// Moderate:   0 dhuhr + 15 asr + 15 maghrib = 30
// Advanced:   0 dhuhr +  0 asr + 30 maghrib = 30
function genPlan(age, difficulty) {
  const total = STATE.ramadanDays || 30;
  // Base presets per difficulty
  let base;
  if (difficulty === 'easy') {
    base = { dhuhrDays: 15, asrDays: 10, maghribDays: 5 };
  } else if (difficulty === 'normal') {
    base = { dhuhrDays: 0, asrDays: 15, maghribDays: 15 };
  } else { // hero / advanced
    base = { dhuhrDays: 0, asrDays: 0, maghribDays: 30 };
  }
  // Age adjustment: shift days toward easier for very young
  if (age <= 7 && difficulty !== 'easy') {
    base = { dhuhrDays: 15, asrDays: 10, maghribDays: 5 };
  } else if (age <= 9 && difficulty === 'hero') {
    base = { dhuhrDays: 0, asrDays: 15, maghribDays: 15 };
  }
  // Clamp total to actual ramadanDays
  return capPlanTotal(base, total);
}

// Ensure dhuhr + asr + maghrib never exceeds total
function capPlanTotal(plan, total) {
  let { dhuhrDays, asrDays, maghribDays } = plan;
  let sum = dhuhrDays + asrDays + maghribDays;
  if (sum <= total) {
    // Distribute remaining days as maghrib bonus
    maghribDays += (total - sum);
    return { dhuhrDays, asrDays, maghribDays };
  }
  // Scale down proportionally
  const scale = total / sum;
  dhuhrDays = Math.round(dhuhrDays * scale);
  asrDays = Math.round(asrDays * scale);
  maghribDays = total - dhuhrDays - asrDays;
  return {
    dhuhrDays: Math.max(0, dhuhrDays),
    asrDays: Math.max(0, asrDays),
    maghribDays: Math.max(0, maghribDays)
  };
}

// ===== Surprise Day =====
function isSurpriseDay(profile) {
  if (!profile) return false;
  // Deterministic surprise: day 7, 14, 21 of Ramadan
  const td = getTodayData();
  if (!td) return false;
  return td.ramadanDay % 7 === 0;
}

// ===== Navigation =====
const SCREENS = ['welcome','setup','home','progress','shop','profiles','parent','certificate'];
function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById('screen-' + id)?.classList.add('active');
  const navScreens = ['home','progress','shop','profiles'];
  const nav = document.getElementById('bottom-nav');
  if (navScreens.includes(id)) {
    nav.classList.add('visible');
    document.querySelectorAll('.nav-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.screen === id);
    });
  } else {
    nav.classList.remove('visible');
  }
  // Update screen content
  if (id === 'home') renderHome();
  if (id === 'progress') renderProgress();
  if (id === 'shop') renderShop();
  if (id === 'profiles') renderProfiles();
  if (id === 'certificate') renderCertificate();
  if (id === 'parent') renderParent();
}

// ===== Setup Flow =====
let setupStep = 0;
let setupData = { name:'', age:8, avatar:'🐉', hero:'explorer', color:'#f0b429', difficulty:'normal', plan:null };

function initSetup() {
  setupStep = 0;
  showSetupStep(0);
}
function showSetupStep(n) {
  document.querySelectorAll('.setup-step').forEach(s => s.classList.remove('active'));
  document.querySelector(`.setup-step[data-step="${n}"]`)?.classList.add('active');
  setupStep = n;
}
function setupNext() {
  if (setupStep === 0) {
    const nm = document.getElementById('setup-name').value.trim();
    const ag = document.getElementById('setup-age').value;
    // SECURITY: Sanitize inputs
    const safeName = Security.sanitizeName(nm);
    const safeAge = Security.sanitizeAge(ag);
    if (!safeName) return showToast('✏️ اكتب اسمك أولاً (حروف فقط)');
    if (safeAge === null) return showToast('🔢 اكتب عمرك بين 3 و 16');
    setupData.name = safeName;
    setupData.age = safeAge;
    showSetupStep(1);
  } else if (setupStep === 1) {
    showSetupStep(2);
  } else if (setupStep === 2) {
    const d = setupData.difficulty;
    setupData.plan = genPlan(setupData.age, d);
    document.getElementById('slider-dhuhr').value = setupData.plan.dhuhrDays;
    document.getElementById('slider-asr').value = setupData.plan.asrDays;
    document.getElementById('slider-maghrib').value = setupData.plan.maghribDays;
    updateSliderLabels();
    showSetupStep(3);
  } else if (setupStep === 3) {
    // SECURITY: Validate slider values
    setupData.plan.dhuhrDays = Security.sanitizeNumber(document.getElementById('slider-dhuhr').value, 0, 30, 10);
    setupData.plan.asrDays = Security.sanitizeNumber(document.getElementById('slider-asr').value, 0, 30, 10);
    setupData.plan.maghribDays = Security.sanitizeNumber(document.getElementById('slider-maghrib').value, 0, 30, 10);
    createProfile();
  }
}
function updateSliderLabels() {
  const total = STATE.ramadanDays || 30;
  const ids = ['dhuhr','asr','maghrib'];
  let sum = 0;
  ids.forEach(id => {
    const val = parseInt(document.getElementById('slider-' + id)?.value || 0);
    const lbl = document.getElementById('slider-' + id + '-val');
    if (lbl) lbl.textContent = val + ' يوم';
    sum += val;
  });
  const remEl = document.getElementById('slider-total-info');
  const remaining = total - sum;
  if (remEl) {
    remEl.textContent = remaining < 0
      ? 'المجموع تجاوز ' + total + ' قلل من احد الاقسام'
      : 'المجموع: ' + sum + ' من اصل ' + total + ' يوما';
    remEl.style.color = remaining < 0 ? '#e85d75' : '#38c9b0';
  }
}

function onSliderChange(changedId) {
  const total = STATE.ramadanDays || 30;
  const ids = ['dhuhr','asr','maghrib'];
  const vals = {};
  ids.forEach(id => { vals[id] = parseInt(document.getElementById('slider-'+id)?.value || 0); });
  const sum = vals.dhuhr + vals.asr + vals.maghrib;
  if (sum > total) {
    const others = ids.filter(id => id !== changedId);
    let excess = sum - total;
    for (const id of others) {
      const reduce = Math.min(vals[id], excess);
      vals[id] -= reduce;
      excess -= reduce;
      const el = document.getElementById('slider-'+id);
      if (el) el.value = vals[id];
      if (excess <= 0) break;
    }
    if (excess > 0) {
      vals[changedId] = Math.max(0, vals[changedId] - excess);
      const el = document.getElementById('slider-'+changedId);
      if (el) el.value = vals[changedId];
    }
  }
  updateSliderLabels();
}
function createProfile() {
  const profile = {
    id: Date.now().toString(),
    name: setupData.name,
    age: setupData.age,
    avatar: setupData.avatar,
    hero: setupData.hero,
    color: setupData.color,
    difficulty: setupData.difficulty,
    plan: setupData.plan,
    points: 0,
    streak: 0,
    maxStreak: 0,
    graceTokens: 3,
    extraGrace: 0,
    dayLogs: {},
    ownedItems: [],
    achievements: [],
    activePowerups: {},
    consecutiveSuccesses: 0,
    chestsClaimed: 0,
    totalDeedCount: 0,
    studyCount: 0,
    helpCount: 0,
    suhoorCount: 0
  };
  STATE.profiles.push(profile);
  STATE.currentProfileId = profile.id;
  saveState();
  showToast('🎉 مرحباً ' + profile.name + '! المغامرة تبدأ!');
  showScreen('home');
  startTimers();
  confetti();
}

// ===== Home Screen Render =====
function renderHome() {
  const profile = currentProfile();
  if (!profile) return;
  const td = getTodayData();
  if (!td) {
    document.getElementById('screen-home').innerHTML = '<div class="card text-center mt-16"><p class="text-gold">رمضان لم يبدأ بعد أو انتهى 🌙</p></div>';
    return;
  }
  const target = getTodayTarget(profile, td);
  const log = todayLog(profile);
  const level = getLevel(profile.points);
  const surprise = isSurpriseDay(profile);

  // Header
  const rd = td.ramadanDay;
  document.getElementById('h-avatar').textContent = profile.avatar;
  document.getElementById('h-name').textContent = profile.name;
  document.getElementById('h-day').textContent = 'اليوم ' + rd;
  document.getElementById('h-greeting').textContent = td.weekdayAr + ' - يوم ' + rd + ' رمضان';

  // Mascot tip
  const tip = MASCOT_TIPS[Math.floor(Math.random() * MASCOT_TIPS.length)];
  document.getElementById('mascot-tip').textContent = tip;

  // Surprise day
  const sBanner = document.getElementById('surprise-banner');
  if (surprise) {
    sBanner.classList.remove('hidden');
  } else {
    sBanner.classList.add('hidden');
  }

  // Timer target label
  document.getElementById('timer-target-name').textContent = `الهدف: حتى ${target.name}`;

  // Bonus timer
  const bonusSection = document.getElementById('bonus-timer-section');
  if (target.type !== 'maghrib') {
    bonusSection.classList.remove('hidden');
  } else {
    bonusSection.classList.add('hidden');
  }

  // Deeds grid
  renderDeedsGrid(log);

  // Quests
  renderQuestList(log);

  // Monster health (decreases as fasting progresses)
  updateMonster(td, log);

  // Today status area
  renderTodayStatus(log, target, td, profile);
}

function updateTimerDisplay() {
  const profile = currentProfile();
  if (!profile) return;
  const td = getTodayData();
  if (!td) return;
  const target = getTodayTarget(profile, td);
  const log = todayLog(profile);

  // Main target countdown
  const targetEl = document.getElementById('timer-main');
  if (targetEl) {
    const targetTime = parseTime(target.time, td.dateISO);
    const diff = targetTime - new Date();
    if (diff > 0) {
      targetEl.textContent = formatCountdown(diff);
      targetEl.className = 'timer-display' + (diff < 900000 ? ' urgent' : '');
    } else {
      targetEl.textContent = 'حان الوقت! 🎉';
      targetEl.className = 'timer-display achieved';
      // Check if adhan should fire
      checkAdhanMoment(target, log, profile);
    }
  }

  // Bonus Maghrib countdown
  if (target.type !== 'maghrib') {
    const bonusEl = document.getElementById('timer-bonus');
    if (bonusEl) {
      const mTime = parseTime(td.maghrib, td.dateISO);
      const diff2 = mTime - new Date();
      bonusEl.textContent = diff2 > 0 ? formatCountdown(diff2) : 'حان المغرب! 🌅';
    }
  }

  // Strong for text
  const strongEl = document.getElementById('strong-text');
  if (strongEl) {
    const since = hoursMinSince(td.fajr, td.dateISO);
    if (since && since.totalMins > 0) {
      strongEl.textContent = `💪 صامرت ${since.h} ساعة و${since.m} دقيقة!`;
    }
  }

  // Progress bar
  const progressEl = document.getElementById('progress-fill');
  if (progressEl) {
    const frac = progressFrac(td.fajr, td.maghrib);
    progressEl.style.width = Math.round(frac * 100) + '%';
  }

  // Target marker
  const markerEl = document.getElementById('progress-target-marker');
  if (markerEl && target.time) {
    const fajr = parseTime(td.fajr, td.dateISO);
    const maghrib = parseTime(td.maghrib, td.dateISO);
    const tgt = parseTime(target.time, td.dateISO);
    const frac2 = (tgt - fajr) / (maghrib - fajr);
    markerEl.style.right = Math.round(frac2 * 100) + '%';
  }

  // Monster
  updateMonster(td, log);

  // In-app notifications check
  checkProximityNotif(target, td);
}

let adhanFired = {};
function checkAdhanMoment(target, log, profile) {
  const key = todayISO() + target.type;
  if (adhanFired[key]) return;
  adhanFired[key] = true;
  showAdhan(target.name);
}

function checkProximityNotif(target, td) {
  if (!td) return;
  const minsLeft = minsUntil(target.time, td.dateISO);
  const key = 'notif_' + todayISO() + target.type;
  const profile = currentProfile();
  if (!profile) return;
  const warnMins = profile.notifMinsBefore || 10;
  if (minsLeft > 0 && minsLeft <= warnMins && !sessionStorage.getItem(key)) {
    sessionStorage.setItem(key, '1');
    showToast(`⏰ بقي ${Math.round(minsLeft)} دقيقة على ${target.name}!`);
    if (notifGranted) {
      new Notification(`🌙 اقترب ${target.name}!`, {
        body: `بقي ${Math.round(minsLeft)} دقيقة - اصبر قليلاً!`,
        icon: './manifest.webmanifest'
      });
    }
  }
}

function renderDeedsGrid(log) {
  const grid = document.getElementById('deeds-grid');
  if (!grid) return;
  grid.innerHTML = GOOD_DEEDS.map(d => `
    <button class="deed-btn ${log.deeds.includes(d.id) ? 'done' : ''}" onclick="logDeed('${d.id}')">
      <span class="d-icon">${d.icon}</span>
      <span>${d.name}</span>
    </button>
  `).join('');
}

function renderQuestList(log) {
  const list = document.getElementById('quest-list');
  if (!list) return;
  list.innerHTML = DAILY_QUESTS.map(q => `
    <div class="quest-item ${log.quests.includes(q.id) ? 'completed' : ''}" onclick="toggleQuest('${q.id}')">
      <div class="quest-check">${log.quests.includes(q.id) ? '✓' : ''}</div>
      <span class="quest-icon">${q.icon}</span>
      <span class="quest-text">${q.name}</span>
      <span class="quest-pts">+${q.points} 🌟</span>
    </div>
  `).join('');
}

function renderTodayStatus(log, target, td, profile) {
  const statusEl = document.getElementById('today-status');
  if (!statusEl) return;
  let html = '';
  if (log.protected) {
    html = `<div class="why-bubble grace">💚 يوم محمي - الصحة أولاً. تعافَ بسرعة! 🌿</div>`;
  } else if (log.ateDrankReason === 'forgot') {
    const used = profile.graceTokens < 3 ? (3 - profile.graceTokens) : 0;
    html = `<div class="why-bubble grace">💎 استخدمت رمز العفو! رموزك المتبقية: ${profile.graceTokens + profile.extraGrace}</div>`;
  } else if (log.ateDrankReason === 'needed') {
    html = `<div class="why-bubble penalty">⚠️ خسرت بعض النقاط لأنك أكلت قبل الهدف. اقترب كثيراً وستكسب نقاطاً جزئية! حاول غداً 💪</div>`;
  } else if (log.targetReached) {
    html = `<div class="why-bubble">🏆 رائع! وصلت لهدف ${target.name} اليوم! نقاط مضاعفة إذا واصلت!</div>`;
  } else if (log.maghribReached) {
    html = `<div class="why-bubble" style="border-color:var(--gold)">🌟 مبروك! أتممت يوماً كاملاً حتى المغرب! أنت بطل!</div>`;
  }
  // Grace tokens display
  const graceTotal = profile.graceTokens + profile.extraGrace;
  html += `
    <div class="flex gap-8 mt-8" style="align-items:center;">
      <span class="text-sm text-muted">رموز العفو:</span>
      <div class="grace-tokens">
        ${[...Array(3)].map((_, i) => `<div class="grace-dot ${i >= graceTotal ? 'used' : ''}"></div>`).join('')}
      </div>
    </div>
  `;
  // Streak
  if (profile.streak > 0) {
    html += `<div class="flex gap-8 mt-8" style="align-items:center;">
      <span class="streak-fire">🔥</span>
      <div>
        <span class="streak-num">${profile.streak}</span>
        <span class="streak-label"> يوم متتالي!</span>
      </div>
    </div>`;
  }
  statusEl.innerHTML = html;
}

function updateMonster(td, log) {
  const el = document.getElementById('monster-char');
  const healthEl = document.getElementById('monster-health');
  if (!el || !td) return;
  const frac = progressFrac(td.fajr, td.maghrib);
  const monsters = ['👹','😤','😠','😒','😕','😐','🙂','😄','😇','🏆'];
  const idx = Math.min(9, Math.floor(frac * 10));
  el.textContent = monsters[idx];
  if (healthEl) healthEl.style.width = Math.round((1-frac)*100) + '%';
}

// ===== Actions =====
function logDeed(deedId) {
  const profile = currentProfile();
  if (!profile) return;
  const log = todayLog(profile);
  if (log.deeds.includes(deedId)) {
    showToast('✅ سجّلت هذا بالفعل اليوم!');
    return;
  }
  const deed = GOOD_DEEDS.find(d => d.id === deedId);
  if (!deed) return;
  log.deeds.push(deedId);

  // Track specific deeds
  if (deedId === 'suhoor') { profile.suhoorCount = (profile.suhoorCount||0) + 1; log.suhoor = true; }
  if (deedId === 'study') { profile.studyCount = (profile.studyCount||0) + 1; }
  if (deedId === 'helped' || deedId === 'cook') { profile.helpCount = (profile.helpCount||0) + 1; }
  profile.totalDeedCount = (profile.totalDeedCount||0) + 1;

  const pts = deed.points * (profile.activePowerups?.double ? 2 : 1);
  addPoints(pts, deed.name);
  updateProfile({ ...profile, dayLogs: profile.dayLogs });
  renderDeedsGrid(log);
  renderTodayStatus(log, getTodayTarget(profile, getTodayData()), getTodayData(), profile);
  checkAchievements(profile);
  ptsPopup(pts);
}

function toggleQuest(questId) {
  const profile = currentProfile();
  if (!profile) return;
  const log = todayLog(profile);
  if (log.quests.includes(questId)) return;
  const quest = DAILY_QUESTS.find(q => q.id === questId);
  if (!quest) return;
  log.quests.push(questId);
  const pts = quest.points * (profile.activePowerups?.double ? 2 : 1);
  addPoints(pts, quest.name);
  updateProfile({ ...profile, dayLogs: profile.dayLogs });
  renderQuestList(log);
  ptsPopup(pts);
  if (log.quests.length === DAILY_QUESTS.length) {
    showToast('🎯 أكملت كل مهام اليوم! أنت نجم! ⭐');
    confetti();
    unlockAchievement('all_quests', profile);
  }
}

function showAteModal() {
  openModal('modal-ate');
}
function confirmAte(reason) {
  closeModal('modal-ate');
  const profile = currentProfile();
  if (!profile) return;
  const td = getTodayData();
  const log = todayLog(profile);
  const target = getTodayTarget(profile, td);
  log.ateDrankReason = reason;
  log.ateDrankTime = new Date().toISOString();

  if (reason === 'sick') {
    log.protected = true;
    showToast('💚 الصحة أولاً يا حبيبنا! تعافَ بسرعة 🌿');
    updateProfile({ ...profile, dayLogs: profile.dayLogs });
  } else if (reason === 'forgot') {
    const totalGrace = profile.graceTokens + profile.extraGrace;
    if (totalGrace > 0) {
      if (profile.extraGrace > 0) {
        profile.extraGrace--;
      } else {
        profile.graceTokens--;
      }
      showToast('💎 رمز عفو! بقي لك ' + (profile.graceTokens + profile.extraGrace) + ' رموز');
      showWhyBubble('استخدمت رمز العفو! لا خسارة هذه المرة. بقي لك ' + (profile.graceTokens + profile.extraGrace) + ' رموز.');
    } else {
      const pen = POINT_RATES.penaltyForgot;
      addPoints(pen, 'أكلت قبل الهدف (النسيان)');
      showWhyBubble('خسرت ' + Math.abs(pen) + ' نقطة لأنك أكلت قبل هدفك بسبب النسيان. في المرة القادمة تذكر! 💪', true);
    }
    updateProfile({ ...profile, dayLogs: profile.dayLogs });
    profile.streak = 0;
    updateProfile({ streak: 0 });
  } else if (reason === 'needed') {
    // Partial credit based on how close to target
    const minsToTarget = minsUntil(target.time, td.dateISO);
    const fajrToTarget = (parseTime(target.time, td.dateISO) - parseTime(td.fajr, td.dateISO)) / 60000;
    const elapsed = fajrToTarget - Math.max(0, minsToTarget);
    const fraction = Math.max(0, elapsed / fajrToTarget);
    const partialPts = Math.round(fraction * POINT_RATES.reachTarget * 0.6);
    const pen = POINT_RATES.penaltyNeeded;
    if (fraction >= 0.8) {
      addPoints(partialPts + pen, 'نقاط جزئية');
      showWhyBubble(`وصلت ${Math.round(fraction*100)}% من الطريق! كسبت ${partialPts} نقطة جزئية. ${Math.abs(pen)} نقطة خصم لأنك أكلت قبل الهدف. احتياجك للأكل مفهوم 💙`, false);
    } else {
      addPoints(pen, 'أكلت قبل الهدف');
      showWhyBubble(`خسرت ${Math.abs(pen)} نقطة. المرة القادمة ستصل للهدف! 💪`, true);
    }
    updateProfile({ ...profile, dayLogs: profile.dayLogs });
    profile.streak = 0;
    updateProfile({ streak: 0 });
  }
  saveState();
  renderHome();
}

function claimTargetSuccess() {
  const profile = currentProfile();
  if (!profile) return;
  const td = getTodayData();
  const log = todayLog(profile);
  const target = getTodayTarget(profile, td);
  if (log.targetReached) { showToast('✅ سجّلت وصولك بالفعل!'); return; }
  if (log.protected || log.ateDrankReason) { showToast('⚠️ لا يمكن التسجيل بعد الأكل'); return; }
  log.targetReached = true;

  let pts = POINT_RATES.reachTarget;
  if (profile.activePowerups?.double) pts *= 2;
  const isSurprise = isSurpriseDay(profile);
  if (isSurprise) pts *= 2;

  // Streak
  profile.streak = (profile.streak || 0) + 1;
  profile.maxStreak = Math.max(profile.maxStreak || 0, profile.streak);
  profile.consecutiveSuccesses = (profile.consecutiveSuccesses || 0) + 1;

  // Streak bonus
  const streakPts = POINT_RATES.streakBonus * profile.streak;
  pts += streakPts;

  // 4-streak chest
  if (profile.consecutiveSuccesses > 0 && profile.consecutiveSuccesses % 4 === 0) {
    setTimeout(() => showChest(), 1500);
    pts += POINT_RATES.streak4Chest;
  }

  addPoints(pts, `وصلت لـ ${target.name}!`);
  updateProfile({ ...profile, dayLogs: profile.dayLogs });
  confetti();
  showToast(`🎉 أحسنت! وصلت ${target.name}! +${pts} نقطة!`);
  ptsPopup(pts);
  checkAchievements(profile);
  renderHome();
}

function claimMaghribBonus() {
  const profile = currentProfile();
  if (!profile) return;
  const td = getTodayData();
  const log = todayLog(profile);
  if (log.maghribReached) { showToast('✅ سجّلت المغرب بالفعل!'); return; }
  if (log.protected || (log.ateDrankReason && log.ateDrankReason !== 'sick')) {
    showToast('⚠️ لا يمكن تسجيل المغرب بعد الأكل');
    return;
  }
  log.maghribReached = true;

  const mTime = parseTime(td.maghrib, td.dateISO);
  const extraMins = Math.max(0, Math.floor((new Date() - mTime) / 60000));
  let pts = POINT_RATES.reachMaghrib;
  if (extraMins >= 30) pts *= POINT_RATES.mult30;
  if (extraMins >= 60) pts *= POINT_RATES.mult60;
  if (extraMins >= 90) pts *= POINT_RATES.mult90;
  if (profile.activePowerups?.double) pts *= 2;
  if (isSurpriseDay(profile)) pts *= 2;
  pts = Math.round(pts);

  // Extra mins bonus
  const extraPts = extraMins * POINT_RATES.bonusPerMin;

  addPoints(pts + extraPts, `أتممت حتى المغرب! +${extraMins} دقيقة إضافية`);
  updateProfile({ ...profile, dayLogs: profile.dayLogs });
  confetti(); confetti();
  showToast(`🌟 مبروك! أكملت يوماً كاملاً! +${pts + extraPts} نقطة!`);
  unlockAchievement('first_fast', profile);
  checkAchievements(profile);
  renderHome();
}

// ===== Points =====
function addPoints(amount, reason) {
  const profile = currentProfile();
  if (!profile) return;
  profile.points = Math.max(0, (profile.points || 0) + amount);
  updateProfile({ points: profile.points });
  saveState();
}

function ptsPopup(pts) {
  const el = document.createElement('div');
  el.className = 'pts-popup';
  el.textContent = (pts > 0 ? '+' : '') + pts + ' 🌟';
  if (pts < 0) el.style.color = 'var(--rose)';
  const x = Math.random() * (window.innerWidth * 0.5) + window.innerWidth * 0.25;
  const y = window.innerHeight * 0.4;
  el.style.left = x + 'px';
  el.style.top = y + 'px';
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1500);
}

// ===== Progress Screen =====
function renderProgress() {
  const profile = currentProfile();
  if (!profile) return;
  const pts = profile.points || 0;
  const level = getLevel(pts);
  const levelProg = getLevelProgress(pts);
  const nextLevel = getNextLevel(pts);

  // XP
  document.getElementById('prog-level').textContent = level.name;
  document.getElementById('prog-xp-fill').style.width = Math.round(levelProg * 100) + '%';
  document.getElementById('prog-xp-label').textContent = nextLevel ? `${pts} / ${nextLevel.threshold} XP` : 'MAX LEVEL!';

  // Stats
  document.getElementById('stat-pts').textContent = pts;
  document.getElementById('stat-streak').textContent = (profile.streak || 0) + '🔥';
  const daysSuccess = Object.values(profile.dayLogs || {}).filter(d => d.targetReached || d.maghribReached).length;
  document.getElementById('stat-days').textContent = daysSuccess;
  document.getElementById('stat-grace').textContent = (profile.graceTokens || 0) + (profile.extraGrace ? '+' + profile.extraGrace : '');

  // Journey stages
  const stagesEl = document.getElementById('journey-stages');
  if (stagesEl) {
    stagesEl.innerHTML = JOURNEY_STAGES.map(s => {
      const unlocked = pts >= s.pts;
      const current = pts >= s.pts && JOURNEY_STAGES.filter(x => x.pts <= pts).slice(-1)[0]?.id === s.id;
      return `<div class="stage-item ${unlocked ? 'unlocked' : ''} ${current ? 'current' : ''}">
        <div class="stage-node">${s.icon}</div>
        <div class="stage-info">
          <div class="stage-name">${s.name}</div>
          <div class="stage-req">${s.pts > 0 ? s.pts + ' نقطة' : 'البداية'}</div>
          ${unlocked ? `<div class="stage-reward">✓ ${s.reward}</div>` : ''}
        </div>
      </div>`;
    }).join('');
  }

  // Good Deeds Tree
  const totalDeeds = Object.values(profile.dayLogs || {}).reduce((a, d) => a + (d.deeds?.length || 0), 0);
  const treeEl = document.getElementById('tree-char');
  if (treeEl) {
    const trees = ['🌱','🌿','🌳','🌲','🎄','🌴'];
    treeEl.textContent = trees[Math.min(5, Math.floor(totalDeeds / 5))];
  }
  const treeLabel = document.getElementById('tree-label');
  if (treeLabel) treeLabel.textContent = `${totalDeeds} فعل خير حتى الآن 🌿`;

  // Achievements
  renderAchievementsGrid();
}

function renderAchievementsGrid() {
  const profile = currentProfile();
  const grid = document.getElementById('achievements-grid');
  if (!grid || !profile) return;
  grid.innerHTML = ACHIEVEMENTS.map(a => {
    const unlocked = (profile.achievements || []).includes(a.id);
    return `<div class="achievement ${unlocked ? 'unlocked' : ''} ${a.secret && !unlocked ? 'secret' : ''}">
      <div class="ach-icon">${a.secret && !unlocked ? '❓' : a.icon}</div>
      <div class="ach-name">${a.secret && !unlocked ? 'سري' : a.name}</div>
    </div>`;
  }).join('');
}

function checkAchievements(profile) {
  const streak = profile.streak || 0;
  const totalDays = Object.values(profile.dayLogs || {}).filter(d => d.targetReached || d.maghribReached).length;
  const suhoors = profile.suhoorCount || 0;
  const helps = profile.helpCount || 0;
  const studies = profile.studyCount || 0;

  if (streak >= 3) unlockAchievement('streak_3', profile);
  if (streak >= 7) unlockAchievement('streak_7', profile);
  if (suhoors >= 3) {
    // Check 3 in a row
    const logs = Object.values(profile.dayLogs || {}).slice(-3);
    if (logs.filter(l => l.suhoor).length >= 3) unlockAchievement('suhoor_3', profile);
  }
  if (suhoors >= 5) unlockAchievement('early_bird', profile);
  if (helps >= 10) unlockAchievement('helper', profile);
  if (studies >= 5) unlockAchievement('study_star', profile);
  if (totalDays >= 30) unlockAchievement('full_month', profile);
  // Zero penalty: 10 days without penalty
  const logs = Object.values(profile.dayLogs || {});
  const noPenalty = logs.slice(-10).filter(l => !l.ateDrankReason || l.protected).length;
  if (logs.length >= 10 && noPenalty >= 10) unlockAchievement('zero_penalty', profile);
  saveState();
}

function unlockAchievement(id, profile) {
  if (!profile) profile = currentProfile();
  if (!profile) return;
  if ((profile.achievements || []).includes(id)) return;
  if (!profile.achievements) profile.achievements = [];
  profile.achievements.push(id);
  const a = ACHIEVEMENTS.find(x => x.id === id);
  if (a) {
    showToast(`🏅 شارة جديدة: ${a.name} ${a.icon}`);
    confetti();
  }
  updateProfile({ achievements: profile.achievements });
}

// ===== Shop =====
function renderShop() {
  const profile = currentProfile();
  if (!profile) return;
  document.getElementById('shop-pts').textContent = profile.points || 0;
  const grid = document.getElementById('shop-grid');
  if (!grid) return;
  grid.innerHTML = SHOP_ITEMS.map(item => {
    const owned = (profile.ownedItems || []).includes(item.id);
    return `<div class="shop-item ${owned ? 'owned' : ''}" onclick="buyItem('${item.id}')">
      <div class="shop-icon">${item.icon}</div>
      <div class="shop-name">${item.name}</div>
      <div class="shop-price">${owned ? '✓ تملكه' : item.price + ' 🌟'}</div>
      <div class="text-xs text-muted" style="margin-top:4px;">${item.desc}</div>
    </div>`;
  }).join('');
}

function buyItem(id) {
  const profile = currentProfile();
  if (!profile) return;
  const item = SHOP_ITEMS.find(i => i.id === id);
  if (!item) return;
  if ((profile.ownedItems || []).includes(id)) {
    // Activate owned item
    activateItem(id, profile);
    return;
  }
  if ((profile.points || 0) < item.price) {
    showToast('❌ نقاطك لا تكفي! العب أكثر لكسب نقاط 💪');
    return;
  }
  profile.points -= item.price;
  if (!profile.ownedItems) profile.ownedItems = [];
  profile.ownedItems.push(id);
  activateItem(id, profile);
  updateProfile({ points: profile.points, ownedItems: profile.ownedItems });
  saveState();
  confetti();
  showToast(`🎉 حصلت على: ${item.name} ${item.icon}`);
  renderShop();
}

function activateItem(id, profile) {
  if (id === 'double_bonus') {
    profile.activePowerups = profile.activePowerups || {};
    profile.activePowerups.double = true;
    showToast('⚡ نقاطك مضاعفة اليوم!');
    updateProfile({ activePowerups: profile.activePowerups });
  } else if (id === 'grace_token') {
    profile.extraGrace = (profile.extraGrace || 0) + 1;
    updateProfile({ extraGrace: profile.extraGrace });
    showToast('💎 حصلت على رمز عفو إضافي!');
  } else if (id === 'mystery_box') {
    const rewards = [50, 75, 100, 150, 200];
    const r = rewards[Math.floor(Math.random() * rewards.length)];
    addPoints(r, 'صندوق المفاجآت');
    showToast(`🎁 مفاجأة! حصلت على ${r} نقطة!`);
    confetti();
  }
}

// ===== Profiles / Leaderboard =====
function renderProfiles() {
  const lb = document.getElementById('leaderboard');
  if (!lb) return;
  const sorted = [...STATE.profiles].sort((a,b) => (b.points||0) - (a.points||0));
  const rankIcons = ['gold','silver','bronze'];
  lb.innerHTML = sorted.map((p, i) => {
    const safeName = Security.escapeHtml(p.name);
    const safeAvatar = Security.escapeHtml(p.avatar);
    const isMine = p.id === STATE.currentProfileId;
    return `
    <div class="lb-item ${isMine ? 'me' : ''}" onclick="switchToProfile('${Security.escapeAttr(p.id)}')">
      <div class="lb-rank ${rankIcons[i] || ''}">${i < 3 ? ['🥇','🥈','🥉'][i] : (i+1)}</div>
      <div class="lb-avatar">${safeAvatar}</div>
      <div class="lb-info">
        <div class="lb-name">${safeName} ${isMine ? '(أنا)' : ''}</div>
        <div class="lb-pts">${Security.sanitizeNumber(p.points, 0, 99999, 0)} نقطة</div>
      </div>
      <div class="lb-streak">${Security.sanitizeNumber(p.streak, 0, 30, 0)}🔥</div>
    </div>`;
  }).join('');
}

function addNewProfile() {
  STATE.currentProfileId = null;
  setupData = { name:'', age:8, avatar:'🐉', hero:'explorer', color:'#f0b429', difficulty:'normal', plan:null };
  showScreen('setup');
  initSetup();
}

function switchProfile(id) {
  STATE.currentProfileId = id;
  saveState();
  showToast('👤 تم التبديل!');
  showScreen('home');
  startTimers();
}

// ===== Parent Area =====
let mathAnswer = 0;
function renderParent() {
  // Generate math question
  const a = Math.floor(Math.random()*10)+2;
  const b = Math.floor(Math.random()*10)+2;
  mathAnswer = a * b;
  document.getElementById('math-q').textContent = `كم يساوي ${a} × ${b} ؟`;
  document.getElementById('parent-content').classList.add('hidden');
  document.getElementById('parent-lock').classList.remove('hidden');
}
function checkParentPin() {
  // SECURITY: Rate limit - max 5 attempts per 2 minutes
  const rl = Security.checkRateLimit('parent_pin', 5, 120000);
  if (!rl.allowed) {
    showToast(`⏳ انتظر ${rl.waitSec} ثانية قبل المحاولة مرة أخرى`);
    return;
  }
  const rawVal = document.getElementById('math-answer').value;
  const val = Security.sanitizeNumber(rawVal, 0, 9999, NaN);
  if (isNaN(val) || val !== mathAnswer) {
    showToast('❌ الإجابة خطأ! حاول مرة ثانية (' + (5 - rl.remaining) + ' محاولات متبقية)');
    // Clear the input to prevent timing attacks
    document.getElementById('math-answer').value = '';
    return;
  }
  // Clear rate limit on success
  document.getElementById('parent-lock').classList.add('hidden');
  document.getElementById('parent-content').classList.remove('hidden');
  loadParentTimetable();
}
function loadParentTimetable() {
  const el = document.getElementById('timetable-json');
  if (el) el.value = JSON.stringify(STATE.timetable, null, 2);
}
function saveTimetable() {
  const el = document.getElementById('timetable-json');
  if (!el) return;
  // SECURITY: Safe JSON parse to prevent prototype pollution
  const data = Security.safeJSONParse(el.value);
  if (!data) { showToast('❌ خطأ في صيغة JSON'); return; }
  // SECURITY: Strict schema validation
  const validation = Security.validateTimetable(data);
  if (!validation.valid) { showToast('❌ ' + validation.error); return; }
  STATE.timetable = data;
  saveState();
  showToast('✅ تم حفظ الجدول!');
}
function resetMonth() {
  const profile = currentProfile();
  if (!profile) return;
  profile.dayLogs = {};
  profile.points = 0;
  profile.streak = 0;
  profile.graceTokens = 3;
  profile.consecutiveSuccesses = 0;
  updateProfile(profile);
  saveState();
  showToast('🔄 تمت إعادة الشهر!');
  showScreen('home');
}

// ===== Certificate =====
function renderCertificate() {
  const profile = currentProfile();
  if (!profile) return;
  const days = Object.values(profile.dayLogs || {}).filter(d => d.targetReached || d.maghribReached || d.protected).length;
  document.getElementById('cert-name').textContent = profile.name;
  document.getElementById('cert-avatar').textContent = profile.avatar;
  document.getElementById('cert-days').textContent = days + ' يوم';
  document.getElementById('cert-pts').textContent = (profile.points || 0) + ' نقطة';
  const stars = Math.min(5, Math.ceil(days / 6));
  document.getElementById('cert-stars').textContent = '⭐'.repeat(stars) + '☆'.repeat(5 - stars);
}

// ===== Modals =====
function openModal(id) {
  document.getElementById(id)?.classList.add('open');
}
function closeModal(id) {
  document.getElementById(id)?.classList.remove('open');
}

// ===== Adhan Overlay =====
let adhanTimeout = null;
function showAdhan(targetName) {
  const overlay = document.getElementById('adhan-overlay');
  if (!overlay) return;
  document.getElementById('adhan-title').textContent = `🌙 حان وقت ${targetName}!`;
  overlay.classList.add('show');
  if (adhanTimeout) clearTimeout(adhanTimeout);
  adhanTimeout = setTimeout(() => overlay.classList.remove('show'), 5000);
}

// ===== Chest Overlay =====
function showChest() {
  const overlay = document.getElementById('chest-overlay');
  if (!overlay) return;
  overlay.classList.add('show');
  confetti(); confetti();
  setTimeout(() => overlay.classList.remove('show'), 4000);
}

// ===== Toast =====
function showToast(msg, type='') {
  const container = document.getElementById('toast-container');
  const el = document.createElement('div');
  el.className = 'toast ' + type;
  el.textContent = msg;
  container.appendChild(el);
  setTimeout(() => {
    el.style.animation = 'toastOut 0.3s ease forwards';
    setTimeout(() => el.remove(), 300);
  }, 3000);
}

// ===== Why Bubble =====
function showWhyBubble(msg, isPenalty=false) {
  openModal('modal-why');
  document.getElementById('why-msg').textContent = msg;
  document.getElementById('why-bubble').className = 'why-bubble' + (isPenalty ? ' penalty' : '');
}

// ===== Confetti =====
function confetti() {
  const colors = ['#f0b429','#38c9b0','#e85d75','#9b59b6','#52d68a','#3498db'];
  for (let i = 0; i < 30; i++) {
    setTimeout(() => {
      const el = document.createElement('div');
      el.className = 'confetti-piece';
      el.style.cssText = `
        left: ${Math.random()*100}%;
        top: -10px;
        background: ${colors[Math.floor(Math.random()*colors.length)]};
        width: ${6+Math.random()*8}px;
        height: ${6+Math.random()*8}px;
        border-radius: ${Math.random()>0.5?'50%':'2px'};
        animation-duration: ${1.5+Math.random()*2}s;
        animation-delay: ${Math.random()*0.5}s;
      `;
      document.body.appendChild(el);
      setTimeout(() => el.remove(), 3000);
    }, i * 40);
  }
}

// ===== Timers =====
function startTimers() {
  // SECURITY: Always clear previous interval to prevent memory leaks
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
  updateTimerDisplay();
  timerInterval = setInterval(() => {
    updateTimerDisplay();
    // Check Eid notification every minute (not every second)
    if (new Date().getSeconds() === 0) checkEidNotification();
  }, 1000);
}

// Expose getLevel globally for sync.js
window.getLevel = getLevel;
window.STATE = STATE; // Reference (sync.js reads this)

// ===== Notifications =====
async function requestNotifPermission() {
  if (!('Notification' in window)) return;
  const result = await Notification.requestPermission();
  notifGranted = result === 'granted';
  if (notifGranted) {
    showToast('🔔 سيتم تذكيرك قبل الإفطار!');
    document.getElementById('notif-prompt')?.classList.add('hidden');
  }
}

// ===== ICS Export =====
function exportICS(type) {
  const profile = currentProfile();
  if (!profile) return;
  let events = '';
  STATE.timetable.forEach(d => {
    if (!Security.validateTimetableEntry(d)) return; // Skip invalid entries
    const dt = d.dateISO.replace(/-/g,'');
    // SECURITY: Sanitize all values to prevent CRLF injection (RFC 5545 injection)
    const safeDay = Security.sanitizeICSValue(d.ramadanDay);
    if (type === 'maghrib' || type === 'all') {
      const [mh, mm] = d.maghrib.split(':');
      events += `BEGIN:VEVENT\r\nUID:maghrib-${dt}@lfa\r\nDTSTART:${dt}T${mh}${mm}00\r\nDTEND:${dt}T${mh}${mm}00\r\nSUMMARY:🌙 إفطار رمضان - اليوم ${safeDay}\r\nDESCRIPTION:وقت الإفطار\r\nEND:VEVENT\r\n`;
    }
    if (type === 'suhoor' || type === 'all') {
      const nextD = new Date(d.dateISO);
      nextD.setDate(nextD.getDate() + 1);
      const [fh, fm] = d.fajr.split(':');
      const suhoorDate = nextD.toISOString().split('T')[0].replace(/-/g,'');
      const suhoorHour = String(Math.max(0, parseInt(fh,10) - 1)).padStart(2,'0');
      events += `BEGIN:VEVENT\r\nUID:suhoor-${dt}@lfa\r\nDTSTART:${suhoorDate}T${suhoorHour}${fm}00\r\nDTEND:${suhoorDate}T${fh}${fm}00\r\nSUMMARY:🌙 وقت السحور - اليوم ${safeDay}\r\nDESCRIPTION:استيقظ للسحور قبل أذان الفجر\r\nEND:VEVENT\r\n`;
    }
  });
  if (!events) { showToast('⚠️ لا توجد بيانات لتصديرها'); return; }
  const ics = `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Little Fasters//AR\r\nCALSCALE:GREGORIAN\r\n${events}END:VCALENDAR`;
  const blob = new Blob([ics], { type:'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `ramadan-${Security.sanitizeICSValue(type)}-2026.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  // SECURITY: Revoke object URL to free memory
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast('📅 تم تصدير الجدول!');
}

// ===== Night Mode =====
function toggleNightMode() {
  STATE.nightMode = !STATE.nightMode;
  document.body.classList.toggle('night-mode', STATE.nightMode);
  saveState();
  showToast(STATE.nightMode ? '🌙 وضع الليل' : '☀️ وضع النهار');
}

// ===== PWA Install =====
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  installPrompt = e;
  document.getElementById('install-btn')?.classList.remove('hidden');
});
function installPWA() {
  if (installPrompt) {
    installPrompt.prompt();
    installPrompt.userChoice.then(r => {
      if (r.outcome === 'accepted') showToast('✅ تم تثبيت التطبيق!');
    });
  } else {
    showToast('ℹ️ اضغط "إضافة إلى الشاشة الرئيسية" من قائمة المتصفح');
  }
}

// ===== Service Worker =====
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./service-worker.js').catch(() => {});
  });
}

// ===== Initialize =====
async function init() {
  loadState();
  await loadTimetable();
  await loadQuizQuestions();

  // Night mode restore
  if (STATE.nightMode) document.body.classList.add('night-mode');

  // Check notifications
  if (typeof Notification !== 'undefined' && Notification.permission === 'granted') notifGranted = true;

  // SECURITY: Re-expose STATE reference after load for sync.js
  window.STATE = STATE;
  window.saveState = saveState;
  window.getLevel = getLevel;

  // Initialize sync module listeners
  if (typeof Sync !== 'undefined') {
    Sync.onStatus((msg, type) => {
      const el = document.getElementById('sync-status');
      if (el) {
        el.textContent = msg;
        el.className = 'sync-status-msg ' + (type || 'info');
      }
    });
    Sync.onData((payload) => {
      const merged = Sync.mergeLeaderboardData(payload);
      showToast(`✅ تم مزامنة ${merged} ملف!`);
      if (document.getElementById('screen-profiles')?.classList.contains('active')) renderProfiles();
    });
  }

  // Route
  if (!STATE.profiles.length) {
    showScreen('welcome');
  } else {
    if (!STATE.currentProfileId) STATE.currentProfileId = STATE.profiles[0].id;
    showScreen('home');
    startTimers();
  }

  // Notification prompt after 3s on home
  setTimeout(() => {
    if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
      document.getElementById('notif-prompt')?.classList.remove('hidden');
    }
  }, 3000);
}

document.addEventListener('DOMContentLoaded', init);

// Expose globals for inline handlers
window.logDeed = logDeed;
window.toggleQuest = toggleQuest;
window.showAteModal = showAteModal;
window.confirmAte = confirmAte;
window.closeModal = closeModal;
window.openModal = openModal;
window.claimTargetSuccess = claimTargetSuccess;
window.claimMaghribBonus = claimMaghribBonus;
window.buyItem = buyItem;
window.switchProfile = switchProfile;
window.addNewProfile = addNewProfile;
window.checkParentPin = checkParentPin;
window.saveTimetable = saveTimetable;
window.resetMonth = resetMonth;
window.installPWA = installPWA;
window.toggleNightMode = toggleNightMode;
window.requestNotifPermission = requestNotifPermission;
window.exportICS = exportICS;
window.setupNext = setupNext;
window.updateSliderLabels = updateSliderLabels;
window.showScreen = showScreen;

// ===== QUIZ GAME ENGINE =====
// 300 questions in questions.json, 10/day, never repeated per player, random order

let quizState = {
  active: false,
  questions: [],      // today's 10 questions
  current: 0,
  score: 0,
  answers: [],        // {qid, correct, selected}
  startTime: null
};

async function startQuiz() {
  const profile = currentProfile();
  if (!profile) return;
  await loadQuizQuestions();
  if (!STATE.quizQuestions || STATE.quizQuestions.length === 0) {
    showToast('⚠️ لم يتم تحميل الأسئلة بعد');
    return;
  }

  // Get questions this player has already seen
  const seen = new Set(profile.seenQuestions || []);
  // Custom questions added by parent override pool
  const customQ = STATE.customQuestions || [];
  const pool = [...STATE.quizQuestions, ...customQ].filter(q => !seen.has(q.id));

  if (pool.length < 5) {
    // Reset seen if exhausted
    updateProfile({ seenQuestions: [] });
    pool.length = 0;
    pool.push(...STATE.quizQuestions);
    showToast('🎉 أتممت كل الأسئلة! نبدأ من جديد');
  }

  // Check if already did quiz today
  const today = todayISO();
  const log = todayLog(profile);
  if (log.quizDone) {
    showToast('✅ أديت مسابقة اليوم! عد غداً');
    showScreen('home');
    return;
  }

  // Pick 10 random questions from unseen pool
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  const todayQ = shuffled.slice(0, Math.min(10, shuffled.length));

  quizState = {
    active: true,
    questions: todayQ,
    current: 0,
    score: 0,
    answers: [],
    startTime: Date.now()
  };

  renderQuizQuestion();
  showScreen('quiz');
}

function renderQuizQuestion() {
  const q = quizState.questions[quizState.current];
  if (!q) { finishQuiz(); return; }

  const total = quizState.questions.length;
  const num = quizState.current + 1;
  const progress = Math.round((quizState.current / total) * 100);

  const safeQ = Security.escapeHtml(q.q);
  const safeCat = Security.escapeHtml(q.c || '');
  const optionsHtml = q.o.map((opt, i) => {
    return `<button class="quiz-option" data-idx="${i}" onclick="answerQuiz(${i})">${Security.escapeHtml(opt)}</button>`;
  }).join('');

  const container = document.getElementById('quiz-container');
  if (!container) return;
  container.innerHTML = `
    <div class="quiz-progress-bar"><div style="width:${progress}%"></div></div>
    <div class="quiz-meta">
      <span class="quiz-num">سؤال ${num} / ${total}</span>
      <span class="quiz-cat">${safeCat}</span>
      <span class="quiz-score-live">⭐ ${quizState.score}</span>
    </div>
    <div class="quiz-question">${safeQ}</div>
    <div class="quiz-options">${optionsHtml}</div>
    <div id="quiz-feedback" class="quiz-feedback hidden"></div>
  `;
}

function answerQuiz(selectedIdx) {
  if (!quizState.active) return;
  const q = quizState.questions[quizState.current];
  if (!q) return;

  // Disable all buttons
  document.querySelectorAll('.quiz-option').forEach(b => b.disabled = true);

  const correct = selectedIdx === q.a;
  const pts = correct ? (q.p || 10) : 0;
  quizState.score += pts;
  quizState.answers.push({ qid: q.id, correct, selected: selectedIdx });

  // Visual feedback
  document.querySelectorAll('.quiz-option').forEach((b, i) => {
    if (i === q.a) b.classList.add('correct');
    else if (i === selectedIdx && !correct) b.classList.add('wrong');
  });

  const feedback = document.getElementById('quiz-feedback');
  if (feedback) {
    feedback.className = 'quiz-feedback ' + (correct ? 'correct' : 'wrong');
    feedback.textContent = correct
      ? `✅ ممتاز! +${pts} نقطة`
      : `❌ الجواب: ${Security.escapeHtml(q.o[q.a])}`;
    feedback.classList.remove('hidden');
  }

  // Auto-advance after 1.8s
  setTimeout(() => {
    quizState.current++;
    if (quizState.current >= quizState.questions.length) {
      finishQuiz();
    } else {
      renderQuizQuestion();
    }
  }, 1800);
}

function finishQuiz() {
  quizState.active = false;
  const profile = currentProfile();
  if (!profile) return;

  const total = quizState.questions.length;
  const correct = quizState.answers.filter(a => a.correct).length;
  const pts = quizState.score;

  // Award points & mark done
  const seenQ = [...(profile.seenQuestions || []), ...quizState.questions.map(q => q.id)];
  const log = todayLog(profile);
  log.quizDone = true;
  log.quizScore = pts;
  log.quizCorrect = correct;

  updateProfile({
    points: (profile.points || 0) + pts,
    seenQuestions: seenQ,
    dayLogs: profile.dayLogs
  });

  // Show result screen
  const container = document.getElementById('quiz-container');
  if (container) {
    const stars = correct >= 9 ? '⭐⭐⭐' : correct >= 6 ? '⭐⭐' : '⭐';
    container.innerHTML = `
      <div class="quiz-result">
        <div class="quiz-result-stars">${stars}</div>
        <div class="quiz-result-title">انتهت المسابقة!</div>
        <div class="quiz-result-score">
          <span>✅ إجابات صحيحة: ${correct} / ${total}</span>
          <span>🎯 نقاطك: +${pts}</span>
        </div>
        <div class="quiz-result-msg">${getQuizMessage(correct, total)}</div>
        <button class="btn btn-gold btn-block mt-16" onclick="showScreen('home')">🏠 عودة للمنزل</button>
      </div>`;
  }

  if (pts > 0) confetti();
  showToast(`🎉 أضفنا ${pts} نقطة لرصيدك!`);
}

function getQuizMessage(correct, total) {
  const ratio = correct / total;
  if (ratio === 1) return '🏆 مثالي! أجبت على كل الأسئلة بشكل صحيح!';
  if (ratio >= 0.8) return '⭐ رائع! أنت عارف كبير بأمور رمضان!';
  if (ratio >= 0.6) return '😊 جيد! واصل التعلم وستتحسن أكثر!';
  return '💪 استمر في التعلم! كل يوم تصبح أذكى!';
}

// ===== EID CHECK — Day 29 at 8pm =====
function checkEidNotification() {
  const td = getTodayData();
  if (!td) return;
  if (STATE.eidConfirmed) return; // Already handled

  const now = new Date();
  const day29 = STATE.timetable.find(d => d.ramadanDay === 29);
  const day30 = STATE.timetable.find(d => d.ramadanDay === 30);

  if (!day29) return;

  // Show Eid question at 8pm on day 29 (or when day30 doesn't exist and day29 maghrib has passed)
  const isDay29 = td.ramadanDay === 29;
  const isDay30 = td.ramadanDay === 30;

  if ((isDay29 || isDay30) && !STATE.eidModalShown) {
    const maghrib29 = parseTime(day29.maghrib, day29.dateISO);
    const eightPm29 = new Date(day29.dateISO + 'T20:00:00');
    if (now >= eightPm29 && !STATE.eidModalShown) {
      STATE.eidModalShown = true;
      saveState();
      showEidQuestion();
    }
  }

  // Day 30 8pm — final check if ramp already confirmed 30 days
  if (isDay30 && !STATE.eidAnswered) {
    const eightPm30 = new Date(td.dateISO + 'T20:00:00');
    if (now >= eightPm30) {
      STATE.eidAnswered = true;
      STATE.eidTomorrow = true;
      STATE.ramadanDays = 30;
      saveState();
      showEidCelebration();
    }
  }
}

function showEidQuestion() {
  const overlay = document.getElementById('eid-question-overlay');
  if (overlay) overlay.classList.remove('hidden');
}

function answerEidQuestion(isTomorrow) {
  const overlay = document.getElementById('eid-question-overlay');
  if (overlay) overlay.classList.add('hidden');

  STATE.eidTomorrow = isTomorrow;
  STATE.eidConfirmed = true;
  STATE.eidAnswered = true;

  if (isTomorrow) {
    // Ramadan was 29 days
    STATE.ramadanDays = 29;
    saveState();
    showEidCelebration();
  } else {
    // Keep going - day 30 tonight
    STATE.ramadanDays = 30;
    saveState();
    showToast('🌙 إذن نكمل صيام غداً — اليوم الثلاثين!');
  }
}

function showEidCelebration() {
  const overlay = document.getElementById('eid-celebration-overlay');
  if (overlay) overlay.classList.remove('hidden');
  confetti();
  setTimeout(() => confetti(), 800);
  setTimeout(() => confetti(), 1600);
  // Announce winner
  announceWinner();
}

function hideEidCelebration() {
  const overlay = document.getElementById('eid-celebration-overlay');
  if (overlay) overlay.classList.add('hidden');
}

// ===== WINNER ANNOUNCEMENT =====
function announceWinner() {
  const profiles = STATE.profiles.filter(p => !p._fromSync);
  if (!profiles.length) return;
  const sorted = [...profiles].sort((a,b) => (b.points||0) - (a.points||0));
  const winner = sorted[0];
  const winnerEl = document.getElementById('winner-name');
  const winnerAvEl = document.getElementById('winner-avatar');
  const winnerPtsEl = document.getElementById('winner-points');
  if (winnerEl) winnerEl.textContent = Security.escapeHtml(winner.name);
  if (winnerAvEl) winnerAvEl.textContent = Security.escapeHtml(winner.avatar);
  if (winnerPtsEl) winnerPtsEl.textContent = Security.sanitizeNumber(winner.points, 0, 99999, 0) + ' نقطة';
}

// ===== CERTIFICATE GENERATION =====
function generateCertificate(profileId) {
  let profile;
  if (profileId) {
    profile = STATE.profiles.find(p => p.id === profileId);
  } else {
    profile = currentProfile();
  }
  if (!profile) return;

  STATE.currentProfileId = profile.id;
  showScreen('certificate');
}

function renderCertificate() {
  const profile = currentProfile();
  if (!profile) return;

  const nameEl = document.getElementById('cert-name');
  const avatarEl = document.getElementById('cert-avatar');
  const ptsEl = document.getElementById('cert-points');
  const streakEl = document.getElementById('cert-streak');
  const daysEl = document.getElementById('cert-days');
  const dateEl = document.getElementById('cert-date');
  const levelEl = document.getElementById('cert-level');

  const daysSuccess = Object.values(profile.dayLogs || {})
    .filter(d => d.targetReached || d.maghribReached).length;
  const totalDeeds = Object.values(profile.dayLogs || {})
    .reduce((a,d) => a + (d.deeds?.length || 0), 0);

  if (nameEl) nameEl.textContent = Security.escapeHtml(profile.name);
  if (avatarEl) avatarEl.textContent = Security.escapeHtml(profile.avatar);
  if (ptsEl) ptsEl.textContent = Security.sanitizeNumber(profile.points, 0, 99999, 0);
  if (streakEl) streakEl.textContent = Security.sanitizeNumber(profile.maxStreak || profile.streak, 0, 30, 0);
  if (daysEl) daysEl.textContent = daysSuccess;
  if (levelEl) levelEl.textContent = getLevel(profile.points || 0).name;
  if (dateEl) {
    const now = new Date();
    dateEl.textContent = now.toLocaleDateString('ar-SA', { year:'numeric', month:'long', day:'numeric' });
  }

  // Render all profiles for winner section
  const profiles = STATE.profiles.filter(p => !p._fromSync);
  const sorted = [...profiles].sort((a,b) => (b.points||0) - (a.points||0));
  const listEl = document.getElementById('cert-all-profiles');
  if (listEl) {
    listEl.innerHTML = sorted.map((p, i) => {
      const medal = ['🥇','🥈','🥉'][i] || `${i+1}.`;
      return `<div class="cert-profile-row">
        <span>${medal} ${Security.escapeHtml(p.avatar)} ${Security.escapeHtml(p.name)}</span>
        <span>${Security.sanitizeNumber(p.points,0,99999,0)} نقطة</span>
      </div>`;
    }).join('');
  }
}

function printCertificate() {
  window.print();
}

// ===== PARENT: Add Custom Questions =====
function addCustomQuestion() {
  const qEl = document.getElementById('custom-q-text');
  const aEl = document.getElementById('custom-q-answer');
  const optEls = ['a','b','c','d'].map(x => document.getElementById('custom-q-opt-'+x));

  if (!qEl || !aEl) return;
  const q = Security.sanitizeName(qEl.value.trim());
  if (!q) { showToast('✏️ اكتب السؤال أولاً'); return; }

  const opts = optEls.map(el => Security.sanitizeName(el?.value?.trim() || ''));
  const correctIdx = parseInt(aEl.value);
  if (isNaN(correctIdx) || correctIdx < 0 || correctIdx > 3) {
    showToast('⚠️ اختر الإجابة الصحيحة');
    return;
  }
  if (opts.some(o => !o)) { showToast('⚠️ أكمل كل الخيارات'); return; }

  if (!STATE.customQuestions) STATE.customQuestions = [];
  const newQ = {
    id: 'custom_' + Date.now(),
    q,
    o: opts,
    a: correctIdx,
    c: 'مخصص',
    p: 15
  };
  STATE.customQuestions.push(newQ);
  saveState();
  showToast('✅ تم إضافة السؤال!');
  // Clear form
  qEl.value = '';
  optEls.forEach(el => { if (el) el.value = ''; });
  renderCustomQuestions();
}

function deleteCustomQuestion(id) {
  if (!STATE.customQuestions) return;
  STATE.customQuestions = STATE.customQuestions.filter(q => q.id !== Security.escapeHtml(id));
  saveState();
  renderCustomQuestions();
}

function renderCustomQuestions() {
  const list = document.getElementById('custom-questions-list');
  if (!list) return;
  const cq = STATE.customQuestions || [];
  if (!cq.length) {
    list.innerHTML = '<p class="text-muted text-sm text-center">لا توجد أسئلة مخصصة بعد</p>';
    return;
  }
  list.innerHTML = cq.map(q => `
    <div class="custom-q-item">
      <span>${Security.escapeHtml(q.q)}</span>
      <button class="btn btn-sm btn-rose" data-qid="${Security.escapeAttr(q.id)}">🗑️</button>
    </div>`).join('');
  list.querySelectorAll('[data-qid]').forEach(btn => {
    btn.addEventListener('click', () => deleteCustomQuestion(btn.dataset.qid));
  });
}

// Expose quiz & eid functions
window.startQuiz = startQuiz;
window.answerQuiz = answerQuiz;
window.answerEidQuestion = answerEidQuestion;
window.hideEidCelebration = hideEidCelebration;
window.generateCertificate = generateCertificate;
window.printCertificate = printCertificate;
window.addCustomQuestion = addCustomQuestion;
window.onSliderChange = onSliderChange;
window.updateSliderLabels = updateSliderLabels;
