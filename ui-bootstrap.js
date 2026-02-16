/**
 * ui-bootstrap.js - مغامرة الصائم الصغير
 * UI initialization, event wiring, and setup helpers.
 * Moved from inline <script> to comply with Content Security Policy.
 * SECURITY: All user-provided data escaped via Security.escapeHtml()
 */
'use strict';

// ===== Setup UI: Avatar / Hero / Color Grids =====
function initSetupUI() {
  // Avatars — these are predefined constants, safe for innerHTML
  const aGrid = document.getElementById('avatar-grid');
  if (aGrid) {
    aGrid.innerHTML = AVATARS.map(a => {
      const safe = Security.escapeHtml(a);
      return `<button class="avatar-btn ${setupData.avatar===a?'selected':''}" data-avatar="${Security.escapeAttr(a)}">${safe}</button>`;
    }).join('');
    // Event delegation instead of inline onclick
    aGrid.querySelectorAll('.avatar-btn').forEach(btn => {
      btn.addEventListener('click', () => selectAvatar(btn.dataset.avatar));
    });
  }

  // Heroes
  const hGrid = document.getElementById('hero-grid');
  if (hGrid) {
    hGrid.innerHTML = HEROES.map(h => `
      <div class="hero-btn ${setupData.hero===h.id?'selected':''}" data-hero="${Security.escapeAttr(h.id)}">
        <div class="hero-icon">${Security.escapeHtml(h.icon)}</div>
        <div>${Security.escapeHtml(h.name)}</div>
      </div>
    `).join('');
    hGrid.querySelectorAll('.hero-btn').forEach(btn => {
      btn.addEventListener('click', () => selectHero(btn.dataset.hero));
    });
  }

  // Color swatches — these are predefined hex values (#xxxxxx), safe
  const cGrid = document.getElementById('color-grid');
  if (cGrid) {
    cGrid.innerHTML = COLORS.map(c => `
      <div class="color-swatch ${setupData.color===c?'selected':''}"
        style="background:${c};"
        data-color="${Security.escapeAttr(c)}"></div>
    `).join('');
    cGrid.querySelectorAll('.color-swatch').forEach(el => {
      el.addEventListener('click', () => selectColor(el.dataset.color));
    });
  }
}

function selectAvatar(a) {
  if (!AVATARS.includes(a)) return; // Whitelist check
  setupData.avatar = a;
  document.querySelectorAll('.avatar-btn').forEach(b => b.classList.toggle('selected', b.dataset.avatar===a));
}

function selectHero(h) {
  if (!HEROES.find(x => x.id === h)) return; // Whitelist check
  setupData.hero = h;
  document.querySelectorAll('.hero-btn').forEach(b => b.classList.toggle('selected', b.dataset.hero===h));
}

function selectColor(c) {
  if (!COLORS.includes(c)) return; // Whitelist check
  setupData.color = c;
  document.querySelectorAll('.color-swatch').forEach(el => el.classList.toggle('selected', el.dataset.color===c));
}

function selectDifficulty(d) {
  if (!['easy','normal','hero'].includes(d)) return;
  setupData.difficulty = d;
  document.querySelectorAll('.difficulty-btn').forEach(b => b.classList.toggle('selected', b.dataset.diff===d));
}

function startNewProfile() {
  showScreen('setup');
  initSetup();
  initSetupUI();
}

function confirmReset() {
  // SECURITY: Use custom confirm modal instead of native confirm()
  openModal('modal-confirm-reset');
}

function doReset() {
  closeModal('modal-confirm-reset');
  resetMonth();
}

function saveNotifPref() {
  const profile = currentProfile();
  if (!profile) return;
  const raw = document.getElementById('notif-mins')?.value;
  const val = Security.sanitizeNumber(raw, 1, 60, 10);
  updateProfile({ notifMinsBefore: val });
}

// ===== Existing Profiles on Welcome Screen =====
// SECURITY: All user data escaped before innerHTML insertion
function renderExistingProfiles() {
  const el = document.getElementById('existing-profiles');
  if (!el) return;
  const profiles = window.STATE?.profiles || [];
  if (!profiles.length) { el.innerHTML = ''; return; }
  el.innerHTML = profiles.map(p => {
    const safeName = Security.escapeHtml(p.name);
    const safeAvatar = Security.escapeHtml(p.avatar);
    const safeId = Security.escapeAttr(p.id);
    const safePts = Security.sanitizeNumber(p.points, 0, 99999, 0);
    return `<button class="btn btn-ghost btn-block mb-8" data-profile-id="${safeId}">
      ${safeAvatar} ${safeName} (${safePts} نقطة)
    </button>`;
  }).join('');
  // Event delegation
  el.querySelectorAll('[data-profile-id]').forEach(btn => {
    btn.addEventListener('click', () => switchToProfile(btn.dataset.profileId));
  });
}

function switchToProfile(id) {
  // SECURITY: Validate ID format before use
  if (!id || !/^\d{10,14}$/.test(id)) return;
  switchProfile(id);
}

// ===== Override showScreen to add hooks =====
const _origShowScreen = window.showScreen;
window.showScreen = function(id) {
  _origShowScreen(id);
  if (id === 'welcome') renderExistingProfiles();
  if (id === 'setup') initSetupUI();
  if (id === 'sync') renderSyncScreen();
};

// ===== Sync Screen UI =====
let syncMode = null; // 'host' | 'guest'
let syncPin = '';

async function renderSyncScreen() {
  // Rendered dynamically - screen content built here
}

async function startHostSync() {
  const syncStatus = document.getElementById('sync-status');
  const offerBox = document.getElementById('sync-offer-box');
  const offerText = document.getElementById('sync-offer-text');
  const step2 = document.getElementById('sync-step-2');
  const step3 = document.getElementById('sync-step-3');

  try {
    if (syncStatus) syncStatus.textContent = '⏳ جاري إنشاء الاتصال...';
    const offer = await Sync.createOffer();
    if (!offer) throw new Error('فشل إنشاء الاتصال');

    if (offerText) offerText.value = offer;
    if (offerBox) offerBox.classList.remove('hidden');
    if (step2) step2.classList.remove('hidden');

    // QR code
    const qrImg = document.getElementById('sync-qr');
    if (qrImg) {
      if (Sync.isOnline()) {
        qrImg.src = Sync.getQRImageUrl(offer);
        qrImg.classList.remove('hidden');
      }
    }
  } catch (e) {
    if (syncStatus) syncStatus.textContent = '❌ خطأ: ' + Security.escapeHtml(e.message);
  }
}

async function submitAnswerCode() {
  const input = document.getElementById('sync-answer-input');
  if (!input) return;
  const code = input.value.trim();
  try {
    await Sync.acceptAnswer(code);
    document.getElementById('sync-step-4')?.classList.remove('hidden');
  } catch (e) {
    showToast('❌ كود الرد غير صالح: ' + Security.escapeHtml(e.message));
  }
}

async function startGuestSync() {
  const input = document.getElementById('sync-guest-input');
  const answerBox = document.getElementById('sync-answer-box');
  const answerText = document.getElementById('sync-answer-text');

  if (!input) return;
  const offerCode = input.value.trim();
  if (!offerCode) { showToast('⚠️ أدخل كود الاتصال أولاً'); return; }

  try {
    const answer = await Sync.acceptOffer(offerCode);
    if (!answer) throw new Error('فشل قبول الاتصال');
    if (answerText) answerText.value = answer;
    if (answerBox) answerBox.classList.remove('hidden');
    // QR for answer
    const qrImg = document.getElementById('sync-answer-qr');
    if (qrImg && Sync.isOnline()) {
      qrImg.src = Sync.getQRImageUrl(answer);
      qrImg.classList.remove('hidden');
    }
  } catch (e) {
    showToast('❌ ' + Security.escapeHtml(e.message));
  }
}

// ===== Encrypted Text Code Sync =====
async function exportSyncCode() {
  const pinEl = document.getElementById('sync-pin-export');
  const pin = pinEl?.value?.trim();
  if (!pin || pin.length < 4) { showToast('🔑 أدخل رمز العائلة (4 أحرف على الأقل)'); return; }
  const outputEl = document.getElementById('sync-code-output');
  const codeArea = document.getElementById('sync-code-text');
  const qrImg = document.getElementById('sync-code-qr');

  try {
    showToast('⏳ جاري تشفير البيانات...');
    const code = await Sync.exportTextCode(pin);
    if (codeArea) codeArea.value = code;
    if (outputEl) outputEl.classList.remove('hidden');
    // QR
    if (qrImg && Sync.isOnline()) {
      qrImg.src = Sync.getQRImageUrl(code);
      qrImg.classList.remove('hidden');
    }
    showToast('✅ الكود جاهز! شاركه مع أفراد عائلتك');
  } catch (e) {
    showToast('❌ خطأ في التشفير');
    console.error(e);
  }
}

async function importSyncCode() {
  const pinEl = document.getElementById('sync-pin-import');
  const codeEl = document.getElementById('sync-code-input');
  const pin = pinEl?.value?.trim();
  const code = codeEl?.value?.trim();

  if (!pin || pin.length < 4) { showToast('🔑 أدخل رمز العائلة'); return; }
  if (!code) { showToast('📋 الصق الكود أولاً'); return; }

  try {
    showToast('⏳ جاري فك التشفير...');
    const payload = await Sync.importTextCode(code, pin);
    const merged = Sync.mergeLeaderboardData(payload);
    confetti();
    showToast(`🎉 تم استيراد ${merged} ملف جديد!`);
    if (document.getElementById('screen-profiles')?.classList.contains('active')) renderProfiles();
    // Clear inputs for security
    if (codeEl) codeEl.value = '';
    if (pinEl) pinEl.value = '';
  } catch (e) {
    showToast('❌ فشل الاستيراد: رمز خاطئ أو كود غير صالح');
    console.error(e);
  }
}

function copySyncCode(elId) {
  const el = document.getElementById(elId);
  if (!el) return;
  navigator.clipboard.writeText(el.value).then(() => {
    showToast('📋 تم النسخ!');
  }).catch(() => {
    el.select();
    document.execCommand('copy');
    showToast('📋 تم النسخ!');
  });
}

function doWebRTCSync() {
  if (Sync.isConnected()) {
    Sync.pushSync();
  } else {
    showToast('⚠️ غير متصل. استخدم طريقة الكود النصي');
  }
}

// ===== Expose globals =====
window.initSetupUI = initSetupUI;
window.selectAvatar = selectAvatar;
window.selectHero = selectHero;
window.selectColor = selectColor;
window.selectDifficulty = selectDifficulty;
window.startNewProfile = startNewProfile;
window.confirmReset = confirmReset;
window.doReset = doReset;
window.saveNotifPref = saveNotifPref;
window.renderExistingProfiles = renderExistingProfiles;
window.switchToProfile = switchToProfile;

// Sync functions
window.startHostSync = startHostSync;
window.startGuestSync = startGuestSync;
window.submitAnswerCode = submitAnswerCode;
window.exportSyncCode = exportSyncCode;
window.importSyncCode = importSyncCode;
window.copySyncCode = copySyncCode;
window.doWebRTCSync = doWebRTCSync;

// ===== Sync Tab Switcher =====
function showSyncTab(tab) {
  document.querySelectorAll('.sync-tab').forEach(t => t.classList.add('hidden'));
  const active = document.getElementById('sync-tab-' + tab);
  if (active) active.classList.remove('hidden');
}
window.showSyncTab = showSyncTab;

// ===== Enhanced Avatar Selector with Groups =====
let currentAvatarGroup = 0;

function initAvatarGroupTabs() {
  const aGrid = document.getElementById('avatar-grid');
  if (!aGrid) return;

  // Create tabs HTML
  const tabsHtml = AVATAR_GROUPS.map((g, i) =>
    `<button class="avatar-group-tab ${i===currentAvatarGroup?'active':''}" data-gidx="${i}">${g.label}</button>`
  ).join('');

  // Insert tabs before grid if not already there
  let tabsContainer = document.getElementById('avatar-group-tabs');
  if (!tabsContainer) {
    tabsContainer = document.createElement('div');
    tabsContainer.id = 'avatar-group-tabs';
    tabsContainer.className = 'avatar-group-tabs';
    aGrid.parentNode.insertBefore(tabsContainer, aGrid);
  }
  tabsContainer.innerHTML = tabsHtml;
  tabsContainer.querySelectorAll('.avatar-group-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      currentAvatarGroup = parseInt(tab.dataset.gidx);
      refreshAvatarGrid();
      tabsContainer.querySelectorAll('.avatar-group-tab').forEach(t =>
        t.classList.toggle('active', t.dataset.gidx == currentAvatarGroup));
    });
  });

  refreshAvatarGrid();
}

function refreshAvatarGrid() {
  const aGrid = document.getElementById('avatar-grid');
  if (!aGrid) return;
  const group = AVATAR_GROUPS[currentAvatarGroup];
  if (!group) return;
  aGrid.innerHTML = group.avatars.map(a => {
    const safe = Security.escapeHtml(a);
    return `<button class="avatar-btn ${setupData.avatar===a?'selected':''}" data-avatar="${Security.escapeAttr(a)}">${safe}</button>`;
  }).join('');
  aGrid.querySelectorAll('.avatar-btn').forEach(btn => {
    btn.addEventListener('click', () => selectAvatar(btn.dataset.avatar));
  });
}

// Override initSetupUI to use grouped avatars
const _origInitSetupUI = window.initSetupUI;
window.initSetupUI = function() {
  _origInitSetupUI();
  initAvatarGroupTabs();
};

// Expose
window.showSyncTab = showSyncTab;
window.initAvatarGroupTabs = initAvatarGroupTabs;
window.refreshAvatarGrid = refreshAvatarGrid;
