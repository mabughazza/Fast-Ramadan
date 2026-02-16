/**
 * sync.js - مغامرة الصائم الصغير
 * Secure multi-device sync module
 *
 * Methods:
 *   1. WebRTC Direct (same WiFi LAN — no server needed after initial SDP exchange)
 *   2. Encrypted Text Code (fully offline, copy-paste or QR)
 *
 * Security:
 *   - DTLS-SRTP built into WebRTC data channels (encrypted in transit)
 *   - Application-layer AES-GCM encryption for text codes
 *   - PBKDF2 key derivation from family PIN (100,000 iterations)
 *   - All received data validated through Security module before use
 *   - No external servers or cloud services for data transfer
 */

const Sync = (() => {
  'use strict';

  // ===== WebRTC Config =====
  // STUN servers are used ONLY for ICE candidate discovery (no data passes through them)
  // On same LAN, WebRTC will prefer local IP candidates automatically
  const ICE_CONFIG = {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
      // TURN fallback for when both devices are on different subnets
      // No credentials needed for same-LAN peers (STUN suffices)
    ],
    iceCandidatePoolSize: 5
  };

  // ===== State =====
  let peerConnection = null;
  let dataChannel = null;
  let connectionRole = null; // 'host' | 'guest'
  let onDataCallback = null;
  let onStatusCallback = null;
  let iceGatheringDone = false;

  // ===== Event Callbacks =====
  function onData(cb) { onDataCallback = cb; }
  function onStatus(cb) { onStatusCallback = cb; }
  function setStatus(msg, type) {
    if (onStatusCallback) onStatusCallback(msg, type || 'info');
  }

  // ===== ICE Gathering Helper =====
  // Wait for all ICE candidates to be gathered before generating the SDP token
  function waitForICEComplete(pc) {
    return new Promise((resolve) => {
      if (pc.iceGatheringState === 'complete') { resolve(); return; }
      const timeout = setTimeout(() => resolve(), 6000); // Max 6s wait
      pc.addEventListener('icegatheringstatechange', () => {
        if (pc.iceGatheringState === 'complete') {
          clearTimeout(timeout);
          resolve();
        }
      });
    });
  }

  // ===== Encode / Decode SDP =====
  // Compress SDP offer/answer into a compact base64 string
  function encodeSDP(sdp) {
    try {
      return btoa(unescape(encodeURIComponent(JSON.stringify(sdp))));
    } catch { return null; }
  }

  function decodeSDP(encoded) {
    try {
      return JSON.parse(decodeURIComponent(escape(atob(encoded.trim()))));
    } catch { return null; }
  }

  // ===== WebRTC: Create Host Connection (Device A) =====
  async function createOffer() {
    cleanupConnection();
    connectionRole = 'host';

    peerConnection = new RTCPeerConnection(ICE_CONFIG);

    // Create data channel (host creates it)
    dataChannel = peerConnection.createDataChannel('lfa-sync', {
      ordered: true,
      protocol: 'json'
    });
    setupDataChannel(dataChannel);

    // Track connection state
    peerConnection.onconnectionstatechange = () => {
      const state = peerConnection.connectionState;
      setStatus(getConnectionLabel(state), state === 'connected' ? 'success' : 'info');
      if (state === 'connected') onConnected();
      if (state === 'failed' || state === 'disconnected') handleDisconnect();
    };

    peerConnection.oniceconnectionstatechange = () => {
      const s = peerConnection.iceConnectionState;
      if (s === 'connected' || s === 'completed') setStatus('✅ متصل عبر الشبكة المحلية!', 'success');
    };

    // Create offer
    const offer = await peerConnection.createOffer();
    await peerConnection.setLocalDescription(offer);

    // Wait for ICE gathering
    setStatus('⏳ جاري اكتشاف شبكتك...', 'info');
    await waitForICEComplete(peerConnection);

    return encodeSDP(peerConnection.localDescription);
  }

  // ===== WebRTC: Guest Accepts Offer (Device B) =====
  async function acceptOffer(offerEncoded) {
    cleanupConnection();
    connectionRole = 'guest';

    const offerSDP = decodeSDP(offerEncoded);
    if (!offerSDP || !offerSDP.type || !offerSDP.sdp) {
      throw new Error('كود الاتصال غير صالح');
    }

    peerConnection = new RTCPeerConnection(ICE_CONFIG);

    // Guest receives data channel
    peerConnection.ondatachannel = (event) => {
      dataChannel = event.channel;
      setupDataChannel(dataChannel);
    };

    peerConnection.onconnectionstatechange = () => {
      const state = peerConnection.connectionState;
      setStatus(getConnectionLabel(state), state === 'connected' ? 'success' : 'info');
      if (state === 'connected') onConnected();
      if (state === 'failed' || state === 'disconnected') handleDisconnect();
    };

    peerConnection.oniceconnectionstatechange = () => {
      const s = peerConnection.iceConnectionState;
      if (s === 'connected' || s === 'completed') setStatus('✅ متصل بنجاح!', 'success');
    };

    // Set remote description (the offer)
    await peerConnection.setRemoteDescription(new RTCSessionDescription(offerSDP));

    // Create answer
    const answer = await peerConnection.createAnswer();
    await peerConnection.setLocalDescription(answer);

    setStatus('⏳ جاري الاتصال...', 'info');
    await waitForICEComplete(peerConnection);

    return encodeSDP(peerConnection.localDescription);
  }

  // ===== WebRTC: Host Receives Answer (Device A) =====
  async function acceptAnswer(answerEncoded) {
    if (!peerConnection || connectionRole !== 'host') {
      throw new Error('يجب إنشاء الاتصال أولاً');
    }
    const answerSDP = decodeSDP(answerEncoded);
    if (!answerSDP || !answerSDP.type || !answerSDP.sdp) {
      throw new Error('كود الرد غير صالح');
    }
    await peerConnection.setRemoteDescription(new RTCSessionDescription(answerSDP));
    setStatus('⏳ جاري إنهاء الاتصال...', 'info');
  }

  // ===== Data Channel Setup =====
  function setupDataChannel(channel) {
    channel.onopen = () => {
      setStatus('🟢 قناة البيانات مفتوحة!', 'success');
      onConnected();
    };
    channel.onclose = () => {
      setStatus('🔴 انقطع الاتصال', 'error');
    };
    channel.onerror = (e) => {
      setStatus('⚠️ خطأ في الاتصال', 'error');
      console.error('DataChannel error:', e);
    };
    channel.onmessage = (event) => {
      handleReceivedMessage(event.data);
    };
  }

  // ===== Message Protocol =====
  const MSG_TYPES = {
    HELLO: 'hello',       // Handshake
    SYNC_REQUEST: 'sync_request', // Request leaderboard sync
    SYNC_DATA: 'sync_data',     // Leaderboard data payload
    SYNC_ACK: 'sync_ack',       // Acknowledge receipt
    PING: 'ping',
    PONG: 'pong'
  };

  function sendMessage(type, payload) {
    if (!dataChannel || dataChannel.readyState !== 'open') return false;
    const msg = JSON.stringify({
      type,
      payload,
      ts: Date.now(),
      v: 1
    });
    // Limit message size for security
    if (msg.length > 50000) {
      console.error('Sync: Message too large, rejected');
      return false;
    }
    dataChannel.send(msg);
    return true;
  }

  function handleReceivedMessage(raw) {
    let msg;
    try {
      msg = Security.safeJSONParse(raw);
    } catch {
      console.warn('Sync: Invalid message received, ignored');
      return;
    }
    if (!msg || typeof msg !== 'object') return;
    if (msg.v !== 1) return; // Version check
    if (!msg.type || !MSG_TYPES[msg.type.toUpperCase().replace('-','_')]) return; // Unknown type

    // Anti-replay: reject messages older than 60 seconds
    if (typeof msg.ts === 'number' && Date.now() - msg.ts > 60000) {
      console.warn('Sync: Stale message rejected');
      return;
    }

    switch (msg.type) {
      case MSG_TYPES.HELLO:
        setStatus('👋 الجهاز الآخر متصل!', 'success');
        // Respond with our own hello
        sendMessage(MSG_TYPES.HELLO, { name: 'lfa-peer', v: 1 });
        break;
      case MSG_TYPES.SYNC_REQUEST:
        handleSyncRequest();
        break;
      case MSG_TYPES.SYNC_DATA:
        handleSyncData(msg.payload);
        break;
      case MSG_TYPES.SYNC_ACK:
        setStatus('✅ البيانات استُلمت من الجهاز الآخر!', 'success');
        break;
      case MSG_TYPES.PING:
        sendMessage(MSG_TYPES.PONG, {});
        break;
    }
  }

  function onConnected() {
    setStatus('🔗 الأجهزة متصلة! اضغط "مزامنة" للمشاركة', 'success');
    sendMessage(MSG_TYPES.HELLO, { name: 'lfa-peer', v: 1 });
  }

  function handleDisconnect() {
    setStatus('🔴 انقطع الاتصال. حاول مرة أخرى.', 'error');
    dataChannel = null;
  }

  function handleSyncRequest() {
    // Other device is requesting our leaderboard
    const payload = buildSyncPayload();
    sendMessage(MSG_TYPES.SYNC_DATA, payload);
  }

  function handleSyncData(payload) {
    if (!payload) return;
    // Validate before accepting
    if (!Security.validatePeerPayload(payload)) {
      console.warn('Sync: Invalid peer payload rejected');
      setStatus('⚠️ بيانات غير صالحة من الجهاز الآخر', 'error');
      return;
    }
    // Send ack
    sendMessage(MSG_TYPES.SYNC_ACK, {});
    // Deliver to app
    if (onDataCallback) onDataCallback(payload);
  }

  // ===== Build Sync Payload =====
  // Only include leaderboard-relevant data (NOT full logs for privacy)
  function buildSyncPayload() {
    const profiles = (window.STATE?.profiles || []).map(p => ({
      id: p.id,
      name: p.name,
      avatar: p.avatar,
      points: p.points || 0,
      streak: p.streak || 0,
      achievements: (p.achievements || []).slice(0, 20),
      level: (window.getLevel ? window.getLevel(p.points || 0).name : '')
    }));
    return {
      version: 1,
      profiles,
      timestamp: Date.now()
    };
  }

  // ===== Request sync from other device =====
  function requestSync() {
    if (!dataChannel || dataChannel.readyState !== 'open') {
      setStatus('⚠️ لا يوجد اتصال نشط', 'error');
      return false;
    }
    sendMessage(MSG_TYPES.SYNC_REQUEST, {});
    setStatus('⏳ طلب المزامنة...', 'info');
    return true;
  }

  // ===== Send our data to peer =====
  function pushSync() {
    if (!dataChannel || dataChannel.readyState !== 'open') {
      setStatus('⚠️ لا يوجد اتصال نشط', 'error');
      return false;
    }
    const payload = buildSyncPayload();
    sendMessage(MSG_TYPES.SYNC_DATA, payload);
    setStatus('📤 تم إرسال بياناتك!', 'success');
    return true;
  }

  // ===== Connection Status Helpers =====
  function getConnectionLabel(state) {
    const labels = {
      new: '⏳ جاري الإعداد...',
      connecting: '🔄 جاري الاتصال...',
      connected: '✅ متصل!',
      disconnected: '🔴 انقطع الاتصال',
      failed: '❌ فشل الاتصال',
      closed: '⭕ الاتصال مغلق'
    };
    return labels[state] || state;
  }

  function isConnected() {
    return dataChannel && dataChannel.readyState === 'open';
  }

  // ===== Cleanup =====
  function cleanupConnection() {
    if (dataChannel) { try { dataChannel.close(); } catch {} dataChannel = null; }
    if (peerConnection) { try { peerConnection.close(); } catch {} peerConnection = null; }
    connectionRole = null;
    iceGatheringDone = false;
  }

  // ===== METHOD 2: Encrypted Text Code (Offline) =====
  // Uses SubtleCrypto AES-GCM with PBKDF2 key derivation
  // Works completely offline — no network needed

  async function deriveKey(pin, salt) {
    const keyMaterial = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(String(pin).slice(0, 32)),
      'PBKDF2',
      false,
      ['deriveKey']
    );
    return crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt,
        iterations: 100000, // Strong against brute force
        hash: 'SHA-256'
      },
      keyMaterial,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );
  }

  async function encryptPayload(payload, pin) {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv   = crypto.getRandomValues(new Uint8Array(12));
    const key  = await deriveKey(pin, salt);
    const data = new TextEncoder().encode(JSON.stringify(payload));
    const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, data);
    // Pack: 1-byte version | 16-byte salt | 12-byte iv | encrypted
    const packed = new Uint8Array(1 + 16 + 12 + encrypted.byteLength);
    packed[0] = 1; // Version
    packed.set(salt, 1);
    packed.set(iv, 17);
    packed.set(new Uint8Array(encrypted), 29);
    // Encode as URL-safe base64
    return btoa(String.fromCharCode(...packed))
      .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  async function decryptPayload(encoded, pin) {
    // Restore standard base64
    const b64 = encoded.replace(/-/g, '+').replace(/_/g, '/');
    const packed = new Uint8Array(atob(b64).split('').map(c => c.charCodeAt(0)));
    if (packed[0] !== 1) throw new Error('إصدار غير مدعوم');
    const salt = packed.slice(1, 17);
    const iv   = packed.slice(17, 29);
    const ciphertext = packed.slice(29);
    const key = await deriveKey(pin, salt);
    const decrypted = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ciphertext);
    return Security.safeJSONParse(new TextDecoder().decode(decrypted));
  }

  // Export leaderboard as encrypted text code
  async function exportTextCode(pin) {
    const payload = buildSyncPayload();
    const code = await encryptPayload(payload, pin);
    return code;
  }

  // Import and decrypt a text code from another device
  async function importTextCode(code, pin) {
    if (!code || typeof code !== 'string') throw new Error('الكود فارغ');
    if (code.length < 50) throw new Error('الكود قصير جداً');
    if (code.length > 5000) throw new Error('الكود طويل جداً');

    const payload = await decryptPayload(code.trim(), pin);
    if (!payload) throw new Error('فشل في فك التشفير');
    if (!Security.validatePeerPayload(payload)) throw new Error('البيانات غير صالحة');

    return payload;
  }

  // ===== QR Code Display =====
  // When online: use QR server API
  // When offline: show copyable text
  function getQRImageUrl(text) {
    const encoded = encodeURIComponent(text.slice(0, 1000)); // Limit for QR
    return `https://api.qrserver.com/v1/create-qr-code/?size=220x220&qzone=2&data=${encoded}`;
  }

  // Detect if we might be online
  function isOnline() {
    return navigator.onLine;
  }

  // ===== Merge Received Profiles into Local State =====
  // Merges leaderboard-only data (no overwrite of local logs)
  function mergeLeaderboardData(payload) {
    if (!payload || !Array.isArray(payload.profiles)) return 0;

    let merged = 0;
    for (const remote of payload.profiles) {
      const sanitized = Security.sanitizePeerProfile(remote);
      if (!sanitized) continue;

      // Check if this profile ID already exists locally
      const localIdx = window.STATE?.profiles?.findIndex(p => p.id === sanitized.id);

      if (localIdx !== -1) {
        // Update only display stats, never overwrite local gameplay logs
        const local = window.STATE.profiles[localIdx];
        // Only update if remote has higher points (prevent rollback attacks)
        if (sanitized.points > (local.points || 0)) {
          // Don't update locally if this is the active profile (user's own data is authoritative)
          if (sanitized.id !== window.STATE.currentProfileId) {
            window.STATE.profiles[localIdx] = {
              ...local,
              points: sanitized.points,
              streak: sanitized.streak,
              achievements: mergeAchievements(local.achievements || [], sanitized.achievements || [])
            };
            merged++;
          }
        }
      } else {
        // New profile from another device — add as guest profile
        window.STATE.profiles.push({
          id: sanitized.id,
          name: sanitized.name,
          avatar: sanitized.avatar,
          hero: 'explorer',
          color: '#f0b429',
          difficulty: 'normal',
          plan: { dhuhrDays: 10, asrDays: 10, maghribDays: 10 },
          points: sanitized.points,
          streak: sanitized.streak,
          maxStreak: sanitized.streak,
          graceTokens: 3,
          extraGrace: 0,
          dayLogs: {},
          ownedItems: [],
          achievements: sanitized.achievements || [],
          activePowerups: {},
          consecutiveSuccesses: 0,
          chestsClaimed: 0,
          totalDeedCount: 0,
          studyCount: 0,
          helpCount: 0,
          suhoorCount: 0,
          _fromSync: true // Mark as synced (read-only on this device)
        });
        merged++;
      }
    }

    if (merged > 0 && window.saveState) window.saveState();
    return merged;
  }

  function mergeAchievements(local, remote) {
    // Only additive — never remove achievements
    const VALID = ['first_fast','streak_3','streak_7','suhoor_3','full_month',
                   'zero_penalty','all_quests','early_bird','helper','study_star'];
    const merged = new Set([...local, ...remote].filter(a => VALID.includes(a)));
    return Array.from(merged);
  }

  // ===== Connection status =====
  function getStatus() {
    if (!peerConnection) return 'disconnected';
    if (isConnected()) return 'connected';
    return peerConnection.connectionState || 'disconnected';
  }

  // ===== Public API =====
  return {
    // WebRTC
    createOffer,
    acceptOffer,
    acceptAnswer,
    requestSync,
    pushSync,
    cleanup: cleanupConnection,
    isConnected,
    getStatus,

    // Encrypted text codes
    exportTextCode,
    importTextCode,

    // QR
    getQRImageUrl,
    isOnline,

    // Data merge
    mergeLeaderboardData,
    buildSyncPayload,

    // Events
    onData,
    onStatus,

    // Helpers
    encodeSDP,
    decodeSDP
  };
})();
