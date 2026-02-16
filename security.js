/**
 * security.js - مغامرة الصائم الصغير
 * Comprehensive security module
 * Covers: XSS, prototype pollution, input validation, schema validation,
 *         rate limiting, data integrity, CRLF injection prevention
 */

const Security = (() => {
  'use strict';

  // ===== XSS Prevention =====
  // Escape ALL user-controlled strings before placing in innerHTML
  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    // Convert to string first
    const s = String(str);
    // Use a DOM text node for reliable escaping (no regex edge cases)
    const div = document.createElement('div');
    div.appendChild(document.createTextNode(s));
    return div.innerHTML;
  }

  // Escape for use inside HTML attribute values (also escape quotes)
  function escapeAttr(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#x27;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\//g, '&#x2F;');
  }

  // Sanitize emoji-only values (avatars) - allow only approved list
  function sanitizeEmoji(val, allowedList) {
    if (allowedList && Array.isArray(allowedList)) {
      return allowedList.includes(val) ? val : allowedList[0];
    }
    // Strip everything except emoji unicode ranges + allow single chars
    const clean = String(val).replace(/[<>"'&;\/\\]/g, '');
    return clean.slice(0, 10); // max 10 chars for emoji field
  }

  // ===== Input Sanitization =====
  // Allowed characters for Arabic names + spaces + Latin
  const ARABIC_NAME_RE = /^[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF\w\s.\-']{1,30}$/;

  function sanitizeName(name) {
    if (!name || typeof name !== 'string') return '';
    // Trim whitespace
    const trimmed = name.trim();
    // Remove HTML-risky chars first
    const stripped = trimmed.replace(/[<>&"'\/\\;]/g, '');
    // Enforce length
    return stripped.slice(0, 30);
  }

  function sanitizeAge(age) {
    const n = parseInt(age, 10);
    if (isNaN(n) || n < 3 || n > 16) return null;
    return n;
  }

  function sanitizeNumber(val, min, max, fallback) {
    const n = Number(val);
    if (isNaN(n)) return fallback !== undefined ? fallback : 0;
    return Math.min(max, Math.max(min, Math.round(n)));
  }

  // ===== Prototype Pollution Protection =====
  // Safe JSON.parse that prevents __proto__, constructor, prototype injection
  function safeJSONParse(str) {
    if (typeof str !== 'string') return null;
    try {
      const obj = JSON.parse(str);
      return sanitizeObject(obj);
    } catch {
      return null;
    }
  }

  // Deep sanitize object to remove dangerous keys
  function sanitizeObject(obj) {
    if (obj === null || typeof obj !== 'object') return obj;
    if (Array.isArray(obj)) return obj.map(sanitizeObject);
    const clean = Object.create(null); // No prototype chain
    for (const key of Object.keys(obj)) {
      if (key === '__proto__' || key === 'constructor' || key === 'prototype') continue;
      clean[key] = sanitizeObject(obj[key]);
    }
    // Convert back to normal object (needed for spread operator compatibility)
    return Object.assign({}, clean);
  }

  // ===== Timetable Schema Validation =====
  const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;
  const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
  const ARABIC_DAY_NAMES = ['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];

  function validateTimetableEntry(entry) {
    if (!entry || typeof entry !== 'object') return false;
    if (!DATE_RE.test(entry.dateISO)) return false;
    if (isNaN(new Date(entry.dateISO).getTime())) return false;
    const day = Number(entry.ramadanDay);
    if (!Number.isInteger(day) || day < 1 || day > 30) return false;
    if (!ARABIC_DAY_NAMES.includes(entry.weekdayAr)) return false;
    for (const field of ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha']) {
      if (!TIME_RE.test(entry[field])) return false;
    }
    return true;
  }

  function validateTimetable(data) {
    if (!Array.isArray(data)) return { valid: false, error: 'يجب أن يكون البيانات قائمة' };
    if (data.length < 1 || data.length > 30) return { valid: false, error: 'عدد الأيام يجب أن يكون بين 1 و 30' };
    for (let i = 0; i < data.length; i++) {
      if (!validateTimetableEntry(data[i])) {
        return { valid: false, error: `خطأ في اليوم ${i + 1}` };
      }
    }
    return { valid: true };
  }

  // ===== Profile Schema Validation =====
  const VALID_HERO_IDS = ['explorer', 'astronaut', 'knight', 'princess', 'scientist'];
  const VALID_DIFFICULTIES = ['easy', 'normal', 'hero'];
  const VALID_AVATAR_CHARS = 40; // max unicode code points for emoji field

  function validateProfile(p) {
    if (!p || typeof p !== 'object') return false;
    if (!p.id || typeof p.id !== 'string' || !/^\d{13}$/.test(p.id)) return false;
    if (!p.name || typeof p.name !== 'string' || p.name.length > 30) return false;
    const age = Number(p.age);
    if (!Number.isInteger(age) || age < 3 || age > 16) return false;
    if (typeof p.avatar !== 'string' || p.avatar.length > VALID_AVATAR_CHARS) return false;
    if (!VALID_HERO_IDS.includes(p.hero)) return false;
    if (!VALID_DIFFICULTIES.includes(p.difficulty)) return false;
    // Points must be non-negative number
    if (typeof p.points !== 'number' || p.points < 0 || p.points > 99999) return false;
    // Streak bounds
    if (typeof p.streak !== 'number' || p.streak < 0 || p.streak > 30) return false;
    if (typeof p.graceTokens !== 'number' || p.graceTokens < 0 || p.graceTokens > 3) return false;
    return true;
  }

  function sanitizeProfile(p) {
    if (!p || typeof p !== 'object') return null;
    return {
      id: String(p.id || Date.now()).replace(/\D/g, '').slice(0, 13),
      name: sanitizeName(p.name || 'لاعب'),
      age: sanitizeNumber(p.age, 3, 16, 8),
      avatar: sanitizeEmoji(p.avatar, null),
      hero: VALID_HERO_IDS.includes(p.hero) ? p.hero : 'explorer',
      color: /^#[0-9a-fA-F]{6}$/.test(p.color) ? p.color : '#f0b429',
      difficulty: VALID_DIFFICULTIES.includes(p.difficulty) ? p.difficulty : 'normal',
      plan: sanitizePlan(p.plan),
      points: sanitizeNumber(p.points, 0, 99999, 0),
      streak: sanitizeNumber(p.streak, 0, 30, 0),
      maxStreak: sanitizeNumber(p.maxStreak, 0, 30, 0),
      graceTokens: sanitizeNumber(p.graceTokens, 0, 3, 3),
      extraGrace: sanitizeNumber(p.extraGrace, 0, 5, 0),
      dayLogs: sanitizeDayLogs(p.dayLogs),
      ownedItems: sanitizeStringArray(p.ownedItems, 50),
      achievements: sanitizeStringArray(p.achievements, 20),
      activePowerups: sanitizeActivePowerups(p.activePowerups),
      consecutiveSuccesses: sanitizeNumber(p.consecutiveSuccesses, 0, 30, 0),
      chestsClaimed: sanitizeNumber(p.chestsClaimed, 0, 100, 0),
      totalDeedCount: sanitizeNumber(p.totalDeedCount, 0, 9999, 0),
      studyCount: sanitizeNumber(p.studyCount, 0, 100, 0),
      helpCount: sanitizeNumber(p.helpCount, 0, 100, 0),
      suhoorCount: sanitizeNumber(p.suhoorCount, 0, 30, 0),
      notifMinsBefore: sanitizeNumber(p.notifMinsBefore, 1, 60, 10)
    };
  }

  function sanitizePlan(plan) {
    if (!plan || typeof plan !== 'object') return { dhuhrDays: 10, asrDays: 10, maghribDays: 10 };
    return {
      dhuhrDays: sanitizeNumber(plan.dhuhrDays, 0, 30, 10),
      asrDays: sanitizeNumber(plan.asrDays, 0, 30, 10),
      maghribDays: sanitizeNumber(plan.maghribDays, 0, 30, 10)
    };
  }

  const VALID_DEED_IDS = ['suhoor','helped','study','no_cry','listen','cook','bed'];
  const VALID_QUEST_IDS = ['dua','help','pray','quran','kindness','water','sleep_early'];
  const VALID_REASONS = ['sick','forgot','needed'];
  const ISO_TS_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/;

  function sanitizeDayLog(log) {
    if (!log || typeof log !== 'object') return {};
    return {
      targetReached: Boolean(log.targetReached),
      maghribReached: Boolean(log.maghribReached),
      ateDrankReason: VALID_REASONS.includes(log.ateDrankReason) ? log.ateDrankReason : null,
      ateDrankTime: (typeof log.ateDrankTime === 'string' && ISO_TS_RE.test(log.ateDrankTime)) ? log.ateDrankTime : null,
      deeds: sanitizeStringArray(log.deeds, 10, VALID_DEED_IDS),
      quests: sanitizeStringArray(log.quests, 10, VALID_QUEST_IDS),
      graceUsed: Boolean(log.graceUsed),
      protected: Boolean(log.protected),
      pointsToday: sanitizeNumber(log.pointsToday, 0, 9999, 0),
      suhoor: Boolean(log.suhoor)
    };
  }

  function sanitizeDayLogs(logs) {
    if (!logs || typeof logs !== 'object') return {};
    const clean = {};
    for (const key of Object.keys(logs).slice(0, 30)) {
      if (!DATE_RE.test(key)) continue; // Only valid date keys
      clean[key] = sanitizeDayLog(logs[key]);
    }
    return clean;
  }

  function sanitizeStringArray(arr, maxLen, whitelist) {
    if (!Array.isArray(arr)) return [];
    return arr
      .filter(v => typeof v === 'string')
      .filter(v => !whitelist || whitelist.includes(v))
      .map(v => v.replace(/[<>&"'\\;]/g, '').slice(0, 50))
      .slice(0, maxLen);
  }

  function sanitizeActivePowerups(p) {
    if (!p || typeof p !== 'object') return {};
    return {
      double: Boolean(p.double)
    };
  }

  // ===== Data Integrity =====
  // Simple checksum to detect localStorage tampering
  async function computeChecksum(data) {
    try {
      const str = JSON.stringify(data);
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
      return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
    } catch { return null; }
  }

  // ===== Rate Limiter =====
  // Prevents brute-force attacks on parent PIN
  const rateLimitMap = new Map();
  function checkRateLimit(key, maxAttempts, windowMs) {
    const now = Date.now();
    const entry = rateLimitMap.get(key) || { count: 0, resetAt: now + windowMs };
    if (now > entry.resetAt) {
      entry.count = 0;
      entry.resetAt = now + windowMs;
    }
    entry.count++;
    rateLimitMap.set(key, entry);
    if (entry.count > maxAttempts) {
      const waitSec = Math.ceil((entry.resetAt - now) / 1000);
      return { allowed: false, waitSec };
    }
    return { allowed: true, remaining: maxAttempts - entry.count };
  }

  // ===== CRLF Injection Prevention =====
  // For ICS/calendar file generation — strip CR/LF/null from any injected value
  function sanitizeICSValue(val) {
    return String(val)
      .replace(/[\r\n\0]/g, '') // Remove CR, LF, null
      .replace(/[;,\\]/g, '\\$&') // Escape ICS special chars per RFC 5545
      .slice(0, 200);
  }

  // ===== Peer Data Validation =====
  // Validate data received from other devices over WebRTC
  function validatePeerPayload(data) {
    if (!data || typeof data !== 'object') return false;
    if (data.version !== 1) return false;
    if (!Array.isArray(data.profiles)) return false;
    if (data.profiles.length > 10) return false; // max 10 family members
    if (typeof data.timestamp !== 'number') return false;
    if (Date.now() - data.timestamp > 5 * 60 * 1000) return false; // max 5 min old
    return true;
  }

  function sanitizePeerProfile(p) {
    if (!p || typeof p !== 'object') return null;
    return {
      id: String(p.id || '').replace(/\D/g, '').slice(0, 13),
      name: sanitizeName(p.name || 'لاعب'),
      avatar: sanitizeEmoji(p.avatar || '🐉', null),
      points: sanitizeNumber(p.points, 0, 99999, 0),
      streak: sanitizeNumber(p.streak, 0, 30, 0),
      level: sanitizeName(p.level || ''),
      achievements: sanitizeStringArray(p.achievements, 20)
    };
  }

  // ===== Full State Validation on Load =====
  function validateAndSanitizeState(rawState) {
    if (!rawState || typeof rawState !== 'object') return null;
    return {
      profiles: Array.isArray(rawState.profiles)
        ? rawState.profiles.map(sanitizeProfile).filter(Boolean)
        : [],
      currentProfileId: typeof rawState.currentProfileId === 'string'
        ? rawState.currentProfileId.replace(/\D/g, '').slice(0, 13)
        : null,
      timetable: [], // Always reload from data.json
      nightMode: Boolean(rawState.nightMode)
    };
  }

  // ===== Public API =====
  return {
    escapeHtml,
    escapeAttr,
    sanitizeEmoji,
    sanitizeName,
    sanitizeAge,
    sanitizeNumber,
    safeJSONParse,
    sanitizeObject,
    validateTimetable,
    validateTimetableEntry,
    sanitizeProfile,
    validateProfile,
    validatePeerPayload,
    sanitizePeerProfile,
    validateAndSanitizeState,
    computeChecksum,
    checkRateLimit,
    sanitizeICSValue
  };
})();
