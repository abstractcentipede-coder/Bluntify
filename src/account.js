/* ==========================================================
   BLUNTIFY — Account, Local Server Sync, Checkpoint & Recovery
   - Uses PBKDF2-SHA256 hashing on BOTH server & offline browser
   - Never stores or sends plaintext passwords in localStorage
   - Works connected to local-server/server.py OR offline / GitHub Pages
   ========================================================== */

const ACCOUNT_STORAGE_KEY = 'bluntify_account_v1';
const LOCAL_USERS_KEY = 'bluntify_local_users_v1';
const LOCAL_CPS_KEY = 'bluntify_local_checkpoints_v1';
const SERVER_CFG_KEY = 'bluntify_server_url_v1';

const PBKDF2_ITERS = 100000;

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.warn('localStorage write failed:', err);
  }
}

function toHex(buf) {
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function fromHex(hex) {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.substr(i * 2, 2), 16);
  }
  return bytes;
}

function randomRecoveryCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const arr = new Uint8Array(12);
  crypto.getRandomValues(arr);
  const chars = Array.from(arr).map((n) => alphabet[n % alphabet.length]);
  return `BLNT-${chars.slice(0, 4).join('')}-${chars.slice(4, 8).join('')}-${chars.slice(8, 12).join('')}`;
}

function normalizeCode(code) {
  return String(code || '').replace(/\s+/g, '').toUpperCase();
}

async function hashLocalSecret(secret, saltHex = null) {
  const enc = new TextEncoder();
  const salt = saltHex ? fromHex(saltHex) : crypto.getRandomValues(new Uint8Array(16));
  const keyMat = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'PBKDF2' }, false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: PBKDF2_ITERS, hash: 'SHA-256' },
    keyMat,
    256,
  );
  return { saltHex: toHex(salt), hashHex: toHex(bits) };
}

async function verifyLocalSecret(secret, saltHex, expectedHex) {
  const { hashHex } = await hashLocalSecret(secret, saltHex);
  if (hashHex.length !== expectedHex.length) return false;
  let diff = 0;
  for (let i = 0; i < hashHex.length; i++) diff |= hashHex.charCodeAt(i) ^ expectedHex.charCodeAt(i);
  return diff === 0;
}

class AccountService {
  constructor() {
    this.session = readJson(ACCOUNT_STORAGE_KEY, null); // { mode: 'server'|'local', token?, user }
    this.serverOnline = false;
    this.serverUrl = this.loadServerUrl();
  }

  loadServerUrl() {
    const saved = localStorage.getItem(SERVER_CFG_KEY);
    if (saved) return saved.replace(/\/+$/, '');
    // Default to current origin when served via HTTP (skip file:// or github.io)
    if (location.protocol.startsWith('http') && !location.hostname.endsWith('github.io')) {
      return location.origin;
    }
    return 'http://127.0.0.1:8765';
  }

  setServerUrl(url) {
    const clean = String(url || '').trim().replace(/\/+$/, '');
    if (clean) localStorage.setItem(SERVER_CFG_KEY, clean);
    else localStorage.removeItem(SERVER_CFG_KEY);
    this.serverUrl = clean || this.loadServerUrl();
  }

  async checkHealth(timeoutMs = 1800) {
    if (!this.serverUrl) {
      this.serverOnline = false;
      return false;
    }
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const resp = await fetch(`${this.serverUrl}/api/health`, { signal: ctrl.signal });
      clearTimeout(timer);
      if (!resp.ok) {
        this.serverOnline = false;
        return false;
      }
      const data = await resp.json();
      this.serverOnline = Boolean(data && data.ok);
      return this.serverOnline;
    } catch {
      clearTimeout(timer);
      this.serverOnline = false;
      return false;
    }
  }

  get user() {
    return this.session?.user || null;
  }

  get mode() {
    return this.session?.mode || null;
  }

  isLoggedIn() {
    return Boolean(this.session?.user);
  }

  _saveSession(session) {
    this.session = session;
    if (session) writeJson(ACCOUNT_STORAGE_KEY, session);
    else localStorage.removeItem(ACCOUNT_STORAGE_KEY);
  }

  async _api(path, { method = 'GET', body = null, auth = false } = {}) {
    const headers = { 'Content-Type': 'application/json' };
    if (auth && this.session?.token) headers.Authorization = `Bearer ${this.session.token}`;
    const resp = await fetch(`${this.serverUrl}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      const err = new Error(data.error || `Error del servidor (${resp.status})`);
      err.status = resp.status;
      throw err;
    }
    return data;
  }

  /* ---- Register (Server if online, secure local fallback otherwise) ---- */
  async register({ username, email, password }) {
    const uClean = String(username || '').trim();
    const eClean = String(email || '').trim().toLowerCase();
    const pw = String(password || '');

    if (!/^[a-zA-Z0-9._-]{3,24}$/.test(uClean)) {
      throw new Error('Usuario: 3-24 caracteres (letras, números, . _ -).');
    }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(eClean)) {
      throw new Error('Introduce un correo electrónico válido.');
    }
    if (pw.length < 6) {
      throw new Error('La contraseña debe tener al menos 6 caracteres.');
    }

    const online = await this.checkHealth();
    if (online) {
      const res = await this._api('/api/register', {
        method: 'POST',
        body: { username: uClean, email: eClean, password: pw },
      });
      this._saveSession({ mode: 'server', token: res.token, user: res.user });
      return { mode: 'server', user: res.user, recoveryCode: res.recoveryCode };
    }

    // Secure offline fallback (GitHub Pages / no local server running)
    const users = readJson(LOCAL_USERS_KEY, []);
    if (users.some((u) => u.username.toLowerCase() === uClean.toLowerCase())) {
      throw new Error('Ese nombre de usuario ya existe en este dispositivo.');
    }
    if (users.some((u) => u.email.toLowerCase() === eClean)) {
      throw new Error('Ese correo ya está registrado en este dispositivo.');
    }
    const uid = `local_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
    const pwHashed = await hashLocalSecret(pw);
    const recoveryCode = randomRecoveryCode();
    const rcHashed = await hashLocalSecret(normalizeCode(recoveryCode));

    const record = {
      id: uid,
      username: uClean,
      email: eClean,
      pwSalt: pwHashed.saltHex,
      pwHash: pwHashed.hashHex,
      rcSalt: rcHashed.saltHex,
      rcHash: rcHashed.hashHex,
      createdAt: new Date().toISOString(),
    };
    users.push(record);
    writeJson(LOCAL_USERS_KEY, users);

    const publicUser = { id: uid, username: uClean, email: eClean, createdAt: record.createdAt };
    this._saveSession({ mode: 'local', token: null, user: publicUser });
    return { mode: 'local', user: publicUser, recoveryCode };
  }

  /* ---- Login ---- */
  async login({ identifier, password }) {
    const idClean = String(identifier || '').trim().toLowerCase();
    const pw = String(password || '');
    if (!idClean || !pw) throw new Error('Escribe tu usuario/correo y contraseña.');

    const online = await this.checkHealth();
    if (online) {
      const res = await this._api('/api/login', {
        method: 'POST',
        body: { identifier: idClean, password: pw },
      });
      this._saveSession({ mode: 'server', token: res.token, user: res.user });
      return {
        mode: 'server',
        user: res.user,
        checkpoints: res.checkpoints || [],
        latestCheckpointMeta: res.latestCheckpointMeta || null,
      };
    }

    const users = readJson(LOCAL_USERS_KEY, []);
    const u = users.find((x) => x.username.toLowerCase() === idClean || x.email.toLowerCase() === idClean);
    if (!u || !(await verifyLocalSecret(pw, u.pwSalt, u.pwHash))) {
      throw new Error('Usuario/correo o contraseña incorrectos (modo local).');
    }
    const publicUser = { id: u.id, username: u.username, email: u.email, createdAt: u.createdAt };
    this._saveSession({ mode: 'local', token: null, user: publicUser });
    return { mode: 'local', user: publicUser, checkpoints: this.listLocalCheckpoints() };
  }

  async logout() {
    if (this.session?.mode === 'server' && this.session?.token) {
      try {
        await this._api('/api/logout', { method: 'POST', auth: true });
      } catch {}
    }
    this._saveSession(null);
  }

  /* ---- Recovery (Forgot username or reinstalled app) ---- */
  async recover({ email, recoveryCode, newPassword = '' }) {
    const eClean = String(email || '').trim().toLowerCase();
    const codeClean = normalizeCode(recoveryCode);
    const pw = String(newPassword || '');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(eClean) || !codeClean) {
      throw new Error('Introduce tu correo y tu código de recuperación.');
    }
    if (pw && pw.length < 6) {
      throw new Error('La nueva contraseña debe tener al menos 6 caracteres.');
    }

    const online = await this.checkHealth();
    if (online) {
      const res = await this._api('/api/recover', {
        method: 'POST',
        body: { email: eClean, recoveryCode: codeClean, newPassword: pw },
      });
      this._saveSession({ mode: 'server', token: res.token, user: res.user });
      return {
        mode: 'server',
        user: res.user,
        newRecoveryCode: res.newRecoveryCode || null,
        latestCheckpoint: res.latestCheckpoint || null,
        checkpoints: res.checkpoints || [],
      };
    }

    const users = readJson(LOCAL_USERS_KEY, []);
    const u = users.find((x) => x.email.toLowerCase() === eClean);
    if (!u || !(await verifyLocalSecret(codeClean, u.rcSalt, u.rcHash))) {
      throw new Error('Correo o código de recuperación incorrectos.');
    }
    let newCode = null;
    if (pw) {
      const pwH = await hashLocalSecret(pw);
      u.pwSalt = pwH.saltHex;
      u.pwHash = pwH.hashHex;
      newCode = randomRecoveryCode();
      const rcH = await hashLocalSecret(normalizeCode(newCode));
      u.rcSalt = rcH.saltHex;
      u.rcHash = rcH.hashHex;
      writeJson(LOCAL_USERS_KEY, users);
    }
    const publicUser = { id: u.id, username: u.username, email: u.email, createdAt: u.createdAt };
    this._saveSession({ mode: 'local', token: null, user: publicUser });
    const locals = this.listLocalCheckpoints();
    return {
      mode: 'local',
      user: publicUser,
      newRecoveryCode: newCode,
      latestCheckpoint: locals[0] || null,
      checkpoints: locals,
    };
  }

  /* ---- Checkpoints (Local snapshot + Send JSON to local server) ---- */
  listLocalCheckpoints() {
    return readJson(LOCAL_CPS_KEY, []);
  }

  saveLocalCheckpoint(state, label = '') {
    const cps = this.listLocalCheckpoints();
    const doc = {
      id: `localcp_${Date.now().toString(36)}`,
      timestamp: new Date().toISOString(),
      label: (label || 'Checkpoint local').trim().slice(0, 80),
      username: this.user?.username || 'Invitado',
      entryCount: Array.isArray(state?.entries) ? state.entries.length : 0,
      viceCount: Array.isArray(state?.customVices) ? state.customVices.length : 0,
      state,
    };
    cps.unshift(doc);
    writeJson(LOCAL_CPS_KEY, cps.slice(0, 5)); // Keep latest 5 snapshots in browser
    return doc;
  }

  async createCheckpoint(state, label = '') {
    // Always save local snapshot first
    const localDoc = this.saveLocalCheckpoint(state, label);

    // Send to server if logged in on server and reachable
    if (this.session?.mode === 'server' && this.session?.token) {
      const online = await this.checkHealth();
      if (online) {
        try {
          const res = await this._api('/api/checkpoint', {
            method: 'POST',
            auth: true,
            body: { state, label },
          });
          return { syncedToServer: true, serverCheckpoint: res.checkpoint, localCheckpoint: localDoc };
        } catch (err) {
          return { syncedToServer: false, serverError: err.message, localCheckpoint: localDoc };
        }
      }
    }
    return { syncedToServer: false, localCheckpoint: localDoc };
  }

  async listServerCheckpoints() {
    if (this.session?.mode !== 'server' || !this.session?.token) return [];
    const online = await this.checkHealth();
    if (!online) return [];
    try {
      const res = await this._api('/api/checkpoints', { auth: true });
      return res.checkpoints || [];
    } catch {
      return [];
    }
  }

  async fetchServerCheckpoint(cpId = 'latest') {
    const res = await this._api(`/api/checkpoint/${encodeURIComponent(cpId)}`, { auth: true });
    return res.checkpoint;
  }
}

export const account = new AccountService();
