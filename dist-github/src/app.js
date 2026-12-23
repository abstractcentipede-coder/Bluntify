/* ==========================================================
   BLUNTIFY — Main Interactive App Controller
   8 Channels · Animated Pixel Hoard · Collapsible Chronology
   Custom Vices · Retro RPG Music · Spotify Wrapped
   ========================================================== */

import {
  store, SPAIN_BRANDS, CATEGORY_META, VICE_COLORS,
  MONTHS_ES, formatMoney, toDayKey, formatTime, formatDayLabel, round2,
} from './store.js';
import {
  brandLogo, tobaccoPack, getBrandById, moneyStackIcon, cigarroRegalado,
  papelasBooklet, porroFumado, goldenBlunt, marijuanaHeart, lighterIcon,
  customIcon, CUSTOM_ICON_KEYS, navIcon, trophyIcon, drawHoardCanvas, getHoardTier,
} from './sprites.js';
import { audio, TRACKS } from './audio.js';
import { WrappedController, escapeHtml, downloadTextFile } from './wrapped.js';
import { account } from './account.js';

let currentTab = 'home';
let logFilter = 'all';
let logSearch = '';
const openMonths = new Set();
const openDays = new Set();
const openEntries = new Set();
let hoardAnimRaf = null;
let hoardDropProgress = 0;
let activeModalType = null;

const views = {
  home: document.getElementById('view-home'),
  especiales: document.getElementById('view-especiales'),
  log: document.getElementById('view-log'),
  wrapped: document.getElementById('view-wrapped'),
};

const wrappedCtrl = new WrappedController(views.wrapped, {
  onToast: showToast,
  onLoadDemo: (year) => {
    store.loadDemoData(year);
    showToast(`Año demo ${year} cargado ✨`);
    wrappedCtrl.render();
  },
});

/* ==========================================================
   INITIALIZATION
   ========================================================== */
function init() {
  applySettings();
  spawnAmbientParticles();

  document.getElementById('header-logo').innerHTML = brandLogo(26);
  document.getElementById('btn-settings').innerHTML = navIcon('gear', 20);
  document.getElementById('nav-ico-home').innerHTML = navIcon('home', 22);
  document.getElementById('nav-ico-especiales').innerHTML = navIcon('especiales', 22);
  document.getElementById('nav-ico-log').innerHTML = navIcon('log', 22);
  document.getElementById('nav-ico-wrapped').innerHTML = navIcon('wrapped', 22);

  // Sync audio prefs from store
  audio.setTrack(store.settings.trackId || 'sunset');
  audio.setVolume(store.settings.volume ?? 0.28);
  audio.setSfxEnabled(store.settings.sfxEnabled !== false);

  // Wire top buttons
  document.getElementById('btn-music').addEventListener('click', () => {
    const playing = audio.toggleMusic();
    updateMusicButton(playing);
    showToast(playing ? `♪ Sonando: ${audio.getTrack().name}` : 'Música RPG en pausa');
  });
  document.getElementById('btn-settings').addEventListener('click', () => {
    audio.playSfx('tap');
    openSettingsModal();
  });

  // Wire bottom nav
  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      switchTab(btn.dataset.tab);
    });
  });

  // Wire modal close
  document.getElementById('modal-close').addEventListener('click', closeModal);
  document.getElementById('modal-backdrop').addEventListener('click', (e) => {
    if (e.target.id === 'modal-backdrop') closeModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && activeModalType) closeModal();
  });

  // Default current month & today open in chronology
  const now = new Date();
  openMonths.add(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`);
  openDays.add(toDayKey(now.toISOString()));

  // Re-render whenever store updates
  store.subscribe(() => {
    applySettings();
    renderCurrentTab();
  });

  // Start subtle mini hoard animation on home
  renderCurrentTab();
  startHoardLoop();

  // Register offline Service Worker for iOS/Android PWA install
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

function applySettings() {
  const s = store.settings;
  document.body.dataset.theme = s.theme || 'sunset';
  document.body.classList.toggle('reduced-motion', !!s.reducedMotion);
}

function updateMusicButton(playing) {
  const btn = document.getElementById('btn-music');
  const lbl = document.getElementById('music-lbl');
  btn.classList.toggle('playing', playing);
  lbl.textContent = playing ? 'ON' : 'OFF';
}

function spawnAmbientParticles() {
  const bg = document.getElementById('bg-particles');
  const icons = ['✦', '✿', '♪', '●', '◆', '⋆'];
  const colors = ['#FFE066', '#FFC48C', '#FF9CB8', '#9AE8A2', '#FFF4DF'];
  for (let i = 0; i < 20; i++) {
    const el = document.createElement('span');
    el.className = 'bg-particle';
    el.textContent = icons[i % icons.length];
    el.style.left = `${(i * 5.2 + Math.random() * 4) % 98}%`;
    el.style.fontSize = `${10 + (i % 4) * 5}px`;
    el.style.color = colors[i % colors.length];
    el.style.animationDuration = `${14 + (i % 7) * 3.5}s`;
    el.style.animationDelay = `-${(i * 2.1) % 18}s`;
    bg.appendChild(el);
  }

  const inner = document.getElementById('shell-sparkles');
  for (let i = 0; i < 10; i++) {
    const sp = document.createElement('span');
    sp.className = 'shell-sparkle';
    sp.style.left = `${8 + (i * 9.5) % 86}%`;
    sp.style.top = `${10 + (i * 11.3) % 78}%`;
    sp.style.background = i % 2 === 0 ? '#FFE066' : '#FFFFFF';
    sp.style.animationDelay = `${(i * 0.45).toFixed(2)}s`;
    inner.appendChild(sp);
  }
}

function switchTab(tab) {
  if (tab === currentTab) return;
  audio.playSfx(tab === 'wrapped' ? 'wrapped' : 'tap');
  if (currentTab === 'wrapped') wrappedCtrl.stopAuto();
  currentTab = tab;

  document.querySelectorAll('.nav-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
  Object.entries(views).forEach(([k, el]) => el.classList.toggle('active', k === tab));
  document.getElementById('view-scroll').scrollTop = 0;
  renderCurrentTab();
}

function renderCurrentTab() {
  if (currentTab === 'home') renderHome();
  else if (currentTab === 'especiales') renderEspeciales();
  else if (currentTab === 'log') renderLog();
  else if (currentTab === 'wrapped') wrappedCtrl.render();
}

/* ==========================================================
   ANIMATED HOARD LOOP (Home Mini Hoard + Gastos Modal Hoard)
   ========================================================== */
function startHoardLoop() {
  let last = performance.now();
  const tick = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const t = now / 1000;
    const reduce = store.settings.reducedMotion;
    const total = store.getTotals().gastosEur;

    if (hoardDropProgress > 0) {
      hoardDropProgress = Math.max(0, hoardDropProgress - dt * 2.2);
    }

    const mini = document.getElementById('mini-hoard-canvas');
    if (mini && currentTab === 'home') {
      drawHoardCanvas(mini, total, { compact: true, time: reduce ? 0 : t, dropAnim: hoardDropProgress });
    }
    const big = document.getElementById('modal-hoard-canvas');
    if (big && activeModalType === 'gastos') {
      drawHoardCanvas(big, total, { time: reduce ? 0 : t, dropAnim: hoardDropProgress });
    }

    hoardAnimRaf = requestAnimationFrame(tick);
  };
  hoardAnimRaf = requestAnimationFrame(tick);
}

/* ==========================================================
   VIEW 1: HOME (8 Interactive Channels Deck)
   ========================================================== */
function renderHome() {
  const cur = store.settings.currency || '€';
  const tot = store.getTotals();
  const today = store.getTodaySummary();
  const rank = store.getRpgRank();
  const dateStr = new Date().toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
  const recent = [...store.state.entries].reverse().slice(0, 4);
  const topBrand = Object.entries(tot.byBrand).sort((a, b) => b[1] - a[1])[0]?.[0];

  views.home.innerHTML = `
    <div class="hero-banner">
      <div class="hero-top">
        <div>
          <div class="hero-greeting">★ ${escapeHtml(rank.title.toUpperCase())}</div>
          <div class="hero-date">${dateStr}</div>
        </div>
        <div class="hero-level">
          <span class="lvl-num">NV.${rank.level}</span>
          <span class="lvl-name">${rank.total} REG.</span>
        </div>
      </div>
      <div class="hero-stats">
        <div class="hero-stat">
          <strong>${today.logs}</strong>
          <span>Hoy</span>
        </div>
        <div class="hero-stat">
          <strong>${formatMoney(today.spent, cur)}</strong>
          <span>Gasto hoy</span>
        </div>
        <div class="hero-stat">
          <strong>${today.porros}</strong>
          <span>Porros hoy</span>
        </div>
      </div>
      <div class="xp-bar" title="Experiencia para subir de nivel RPG: ${rank.xp}%">
        <div class="xp-fill" style="width:${Math.max(8, rank.xp)}%;"></div>
      </div>
    </div>

    <div class="account-strip">
      <button class="acc-btn register" id="btn-open-account" type="button">
        ${account.isLoggedIn() ? `🟢 @${escapeHtml(account.user.username)}` : '👤 Registrarse'}
      </button>
      <button class="acc-btn checkpoint" id="btn-open-checkpoint" type="button">
        💾 Checkpoint
      </button>
    </div>

    <div class="section-head">
      <h2 class="section-title">✦ CANALES DE REGISTRO</h2>
      <span class="section-chip">${store.state.customVices.length} ESP.</span>
    </div>

    <div class="channel-grid">
      <!-- 1. Paquete de Tabaco -->
      <article class="channel-card ch-tabaco" data-open="tabaco" role="button" tabindex="0">
        <div class="cc-head">
          <div class="cc-sprite-box anim-bob">${tobaccoPack(getMostRecentBrandId(), 42)}</div>
          ${topBrand ? `<span class="cc-badge">${escapeHtml(topBrand.split(' ')[0])}</span>` : `<span class="cc-badge">ES</span>`}
        </div>
        <div class="cc-body">
          <h3 class="cc-title">Tabaco Comprado</h3>
          <p class="cc-sub">16 marcas populares en España</p>
        </div>
        <div class="cc-foot">
          <span class="cc-val">${tot.packs} paq</span>
          <span class="quick-btn coral">+Paq</span>
        </div>
      </article>

      <!-- 2. Gastos (Horda de Billetes) -->
      <article class="channel-card ch-gastos" data-open="gastos" role="button" tabindex="0">
        <div class="cc-head">
          <div class="cc-sprite-box anim-float">${moneyStackIcon(40)}</div>
          <span class="cc-badge">${getHoardTier(tot.gastosEur).tier}/6</span>
        </div>
        <div class="cc-body">
          <h3 class="cc-title">Gastos (Tabaco)</h3>
          <p class="cc-sub">Tu horda en píxeles</p>
        </div>
        <div class="mini-hoard">
          <canvas id="mini-hoard-canvas" width="160" height="44" style="width:100%;height:100%;"></canvas>
        </div>
        <div class="cc-foot">
          <span class="cc-val">${formatMoney(tot.gastosEur, cur)}</span>
          <span class="quick-btn gold">+${cur}</span>
        </div>
      </article>

      <!-- 3. Cigarros Regalados -->
      <article class="channel-card ch-regalados" data-open="regalados" role="button" tabindex="0">
        <div class="cc-head">
          <div class="cc-sprite-box anim-float">${cigarroRegalado(42)}</div>
          <span class="cc-badge">REGALO</span>
        </div>
        <div class="cc-body">
          <h3 class="cc-title">Cigarros Regalados</h3>
          <p class="cc-sub">Click rápido o añade nota</p>
        </div>
        <div class="cc-foot">
          <span class="cc-val">${tot.regalados}</span>
          <button class="quick-btn coral" type="button" data-quick="regalados">+1</button>
        </div>
      </article>

      <!-- 4. Papelas de Fumar -->
      <article class="channel-card ch-papelas" data-open="papelas" role="button" tabindex="0">
        <div class="cc-head">
          <div class="cc-sprite-box anim-flap">${papelasBooklet(42)}</div>
          <span class="cc-badge">LIBROS</span>
        </div>
        <div class="cc-body">
          <h3 class="cc-title">Papelas de Fumar</h3>
          <p class="cc-sub">Librillos comprados</p>
        </div>
        <div class="cc-foot">
          <span class="cc-val">${tot.papelas}</span>
          <button class="quick-btn primary" type="button" data-quick="papelas">+1</button>
        </div>
      </article>

      <!-- 5. Porros Fumados -->
      <article class="channel-card ch-porros" data-open="porros" role="button" tabindex="0">
        <div class="cc-head">
          <div class="cc-sprite-box anim-float">${porroFumado(42)}</div>
          <span class="cc-badge">CHILL</span>
        </div>
        <div class="cc-body">
          <h3 class="cc-title">Porros Fumados</h3>
          <p class="cc-sub">Suma cada sesión</p>
        </div>
        <div class="cc-foot">
          <span class="cc-val">${tot.porros}</span>
          <button class="quick-btn primary" type="button" data-quick="porros">+1</button>
        </div>
      </article>

      <!-- 6. Dinero Gastado en Porros (Blunt con Oro) -->
      <article class="channel-card ch-porros-eur" data-open="porros_eur" role="button" tabindex="0">
        <div class="cc-head">
          <div class="cc-sprite-box anim-glint">${goldenBlunt(44)}</div>
          <span class="cc-badge">ORO</span>
        </div>
        <div class="cc-body">
          <h3 class="cc-title">Dinero en Porros</h3>
          <p class="cc-sub">Registro manual de ${cur}</p>
        </div>
        <div class="cc-foot">
          <span class="cc-val">${formatMoney(tot.porrosEur, cur)}</span>
          <span class="quick-btn gold">+${cur}</span>
        </div>
      </article>

      <!-- 7. ESPECIALES (Corazón 16-bit de marihuana) -->
      <article class="channel-card ch-especiales" data-open="especiales" role="button" tabindex="0">
        <div class="cc-head">
          <div class="cc-sprite-box anim-pulse">${marijuanaHeart(44)}</div>
          <span class="cc-badge">CUSTOM</span>
        </div>
        <div class="cc-body">
          <h3 class="cc-title">ESPECIALES</h3>
          <p class="cc-sub">Crea tus propios vicios y notas</p>
        </div>
        <div class="cc-foot">
          <span class="cc-val">${store.state.customVices.length} ${store.state.customVices.length === 1 ? 'lista' : 'listas'}</span>
          <span class="quick-btn rose">Abrir</span>
        </div>
      </article>

      <!-- 8. MECHEROS (Robados & Perdidos) -->
      <article class="channel-card ch-mecheros" data-open="mecheros" role="button" tabindex="0">
        <div class="cc-head">
          <div class="cc-sprite-box anim-flicker">${lighterIcon('default', 42)}</div>
          <span class="cc-badge">R:${tot.robados}·P:${tot.perdidos}</span>
        </div>
        <div class="cc-body">
          <h3 class="cc-title">Mecheros</h3>
          <p class="cc-sub">Robados y perdidos</p>
        </div>
        <div class="cc-foot">
          <span class="cc-val">${tot.robados + tot.perdidos}</span>
          <span class="quick-btn coral">+/−</span>
        </div>
      </article>
    </div>

    <div class="section-head mt-12">
      <h2 class="section-title">🕒 ÚLTIMOS REGISTROS</h2>
      <button class="section-chip" id="home-see-log" type="button" style="cursor:pointer;">Ver todo ▶</button>
    </div>

    ${recent.length ? `
      <div class="mini-feed">
        ${recent.map((e) => `
          <div class="feed-row" data-jump-log="${e.id}">
            <div class="feed-ico">${getEntrySprite(e, 24)}</div>
            <div class="feed-info">
              <div class="feed-title">${escapeHtml(getEntryTitle(e))}</div>
              <div class="feed-meta">${formatTime(e.timestamp)}${e.note ? ` · ${escapeHtml(e.note)}` : ''}</div>
            </div>
            <span class="feed-val">${escapeHtml(getEntryBadge(e, cur))}</span>
          </div>
        `).join('')}
      </div>
    ` : `
      <div class="empty-card">
        🌱 Tu bitácora está lista. Pulsa cualquier canal de arriba para guardar tu primer registro con fecha y hora exacta.<br />
        <button class="px-btn gold mt-8" id="home-demo-btn" type="button">✨ Probar con datos demo</button>
      </div>
    `}
  `;

  // Card clicks
  views.home.querySelectorAll('.channel-card').forEach((card) => {
    card.addEventListener('click', () => {
      const target = card.dataset.open;
      audio.playSfx('tap');
      if (target === 'especiales') {
        switchTab('especiales');
        return;
      }
      openChannelModal(target);
    });
  });

  // Quick +1 buttons directly on cards (don't open modal)
  views.home.querySelectorAll('[data-quick]').forEach((btn) => {
    btn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const q = btn.dataset.quick;
      if (q === 'regalados') {
        store.addEntry({ type: 'regalados', qty: 1 });
        audio.playSfx('coin');
        spawnBurst(btn, '+1');
        showToast('Cigarro regalado registrado (+1)');
      } else if (q === 'papelas') {
        store.addEntry({ type: 'papelas', qty: 1, subtype: 'Estándar' });
        audio.playSfx('pack');
        spawnBurst(btn, '+1');
        showToast('Libro de papelas añadido (+1)');
      } else if (q === 'porros') {
        store.addEntry({ type: 'porros', qty: 1, subtype: 'Verde' });
        audio.playSfx('puff');
        spawnBurst(btn, '+1 ✦');
        showToast('Porro registrado (+1)');
      }
      vibrate(18);
    });
  });

  views.home.querySelector('#home-see-log')?.addEventListener('click', () => switchTab('log'));
  views.home.querySelector('#btn-open-account')?.addEventListener('click', () => {
    audio.playSfx('tap');
    openAccountModal(account.isLoggedIn() ? 'profile' : 'register');
  });
  views.home.querySelector('#btn-open-checkpoint')?.addEventListener('click', () => {
    audio.playSfx('tap');
    openCheckpointModal();
  });
  views.home.querySelector('#home-demo-btn')?.addEventListener('click', () => {
    store.loadDemoData(new Date().getFullYear());
    audio.playSfx('wrapped');
    showToast('Datos demo cargados ✨ ¡Explora Bitácora y Wrapped!');
  });
  views.home.querySelectorAll('[data-jump-log]').forEach((row) => {
    row.addEventListener('click', () => {
      openEntries.add(row.dataset.jumpLog);
      switchTab('log');
    });
  });

  // Draw mini hoard right away on render
  const mini = document.getElementById('mini-hoard-canvas');
  if (mini) drawHoardCanvas(mini, tot.gastosEur, { compact: true });
}

/* ==========================================================
   VIEW 2: ESPECIALES (Custom Vices & Notes)
   ========================================================== */
function renderEspeciales() {
  const cur = store.settings.currency || '€';
  const vices = store.state.customVices;

  views.especiales.innerHTML = `
    <div class="hero-banner" style="background:linear-gradient(135deg,#FFD1E3 0%,#F28BB4 55%,#E6A85C 100%);">
      <div style="display:flex;align-items:center;gap:12px;">
        <div class="cc-sprite-box anim-pulse" style="width:60px;height:60px;">${marijuanaHeart(48)}</div>
        <div>
          <h2 style="margin:0 0 3px;font-family:var(--font-pixel);font-size:12px;">ESPECIALES</h2>
          <p style="margin:0;font-size:12.5px;font-weight:700;">Crea listas o "vicios" personalizados con nombre, icono de 16 bits, contador, gastos y notas.</p>
        </div>
      </div>
      <button class="px-btn gold full" id="btn-new-vice" type="button">✦ Crear nuevo vicio / lista</button>
    </div>

    ${vices.length ? `
      <div class="vices-grid">
        ${vices.map((v) => {
          const stats = store.getViceStats(v.id);
          const color = VICE_COLORS.find((c) => c.id === v.color) || VICE_COLORS[0];
          return `
            <article class="vice-card" style="--vice-bg:${color.bg};">
              <div class="vice-top">
                <div class="vice-ico anim-bob">${customIcon(v.icon, 34)}</div>
                <div class="vice-meta">
                  <h3 class="vice-name">${escapeHtml(v.name)}</h3>
                  <div class="vice-stat">
                    ${v.mode !== 'money' ? `${stats.count} u.` : ''}
                    ${v.mode === 'mixed' ? ' · ' : ''}
                    ${v.mode !== 'counter' ? formatMoney(stats.totalEur, cur) : ''}
                    · ${stats.logs} mov.
                  </div>
                </div>
                <button class="quick-btn danger" type="button" data-del-vice="${v.id}" title="Eliminar lista">✕</button>
              </div>
              <div class="vice-actions">
                ${v.mode !== 'money' ? `
                  <button class="px-btn cream" type="button" data-v-minus="${v.id}">−1</button>
                  <button class="px-btn green" type="button" data-v-plus="${v.id}">+1</button>
                ` : ''}
                ${v.mode !== 'counter' ? `
                  <button class="px-btn gold" type="button" data-v-money="${v.id}">+ ${cur}</button>
                ` : ''}
                <button class="px-btn cream" type="button" data-v-note="${v.id}">📝 Nota</button>
              </div>
            </article>
          `;
        }).join('')}
      </div>
    ` : `
      <div class="empty-card">
        <div class="anim-pulse" style="display:inline-block;margin-bottom:8px;">${marijuanaHeart(54)}</div><br />
        Todavía no tienes listas especiales.<br />
        Ejemplos: <b>Cafés</b>, <b>Cervezas</b>, <b>Filtros</b>, <b>Edibles</b>, <b>Té Matcha</b>, <b>Vinilos</b>… ¡Pon el nombre que quieras!
      </div>
    `}
  `;

  views.especiales.querySelector('#btn-new-vice').addEventListener('click', () => {
    audio.playSfx('heart');
    openCreateViceModal();
  });

  views.especiales.querySelectorAll('[data-v-plus]').forEach((b) => {
    b.addEventListener('click', () => {
      const v = store.state.customVices.find((x) => x.id === b.dataset.vPlus);
      if (!v) return;
      store.addEntry({ type: 'especial', qty: 1, viceId: v.id, viceName: v.name });
      audio.playSfx('heart');
      spawnBurst(b, '+1 ♥');
      showToast(`${v.name}: +1 registrado`);
      vibrate(15);
    });
  });

  views.especiales.querySelectorAll('[data-v-minus]').forEach((b) => {
    b.addEventListener('click', () => {
      const v = store.state.customVices.find((x) => x.id === b.dataset.vMinus);
      if (!v) return;
      store.addEntry({ type: 'especial', qty: -1, viceId: v.id, viceName: v.name });
      audio.playSfx('minus');
      showToast(`${v.name}: −1 registrado`);
    });
  });

  views.especiales.querySelectorAll('[data-v-money]').forEach((b) => {
    b.addEventListener('click', () => {
      const v = store.state.customVices.find((x) => x.id === b.dataset.vMoney);
      if (v) openViceEntryModal(v, 'money');
    });
  });

  views.especiales.querySelectorAll('[data-v-note]').forEach((b) => {
    b.addEventListener('click', () => {
      const v = store.state.customVices.find((x) => x.id === b.dataset.vNote);
      if (v) openViceEntryModal(v, 'note');
    });
  });

  views.especiales.querySelectorAll('[data-del-vice]').forEach((b) => {
    b.addEventListener('click', () => {
      const v = store.state.customVices.find((x) => x.id === b.dataset.delVice);
      if (!v) return;
      if (confirm(`¿Quitar la lista "${v.name}"? (El historial ya guardado en la bitácora se conserva.)`)) {
        store.deleteVice(v.id);
        audio.playSfx('minus');
        showToast(`Lista "${v.name}" eliminada`);
      }
    });
  });
}

/* ==========================================================
   VIEW 3: BITÁCORA (Extensive Collapsible Chronology)
   ========================================================== */
function renderLog() {
  const cur = store.settings.currency || '€';
  const filters = [
    { id: 'all', label: 'Todos' },
    { id: 'tabaco', label: 'Tabaco' },
    { id: 'gastos', label: 'Gastos' },
    { id: 'regalados', label: 'Regalados' },
    { id: 'papelas', label: 'Papelas' },
    { id: 'porros', label: 'Porros' },
    { id: 'porros_eur', label: '€ Porros' },
    { id: 'mecheros', label: 'Mecheros' },
    { id: 'especial', label: 'Especiales' },
    { id: 'nota', label: 'Notas' },
  ];

  const q = logSearch.trim().toLowerCase();
  const filtered = store.state.entries
    .filter((e) => {
      if (logFilter !== 'all') {
        if (logFilter === 'mecheros') {
          if (e.type !== 'mechero_robado' && e.type !== 'mechero_perdido') return false;
        } else if (e.type !== logFilter) return false;
      }
      if (!q) return true;
      const hay = [
        getEntryTitle(e), e.note, e.brandName, e.subtype, e.viceName,
        toDayKey(e.timestamp),
      ].filter(Boolean).join(' ').toLowerCase();
      return hay.includes(q);
    })
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

  // Group into Month -> Day -> Entries
  const monthMap = new Map();
  for (const e of filtered) {
    const d = new Date(e.timestamp);
    const mKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const dKey = toDayKey(e.timestamp);
    if (!monthMap.has(mKey)) {
      monthMap.set(mKey, {
        label: `${MONTHS_ES[d.getMonth()]} ${d.getFullYear()}`,
        days: new Map(),
        count: 0,
        spent: 0,
      });
    }
    const mg = monthMap.get(mKey);
    mg.count += 1;
    if (e.type === 'gastos' || e.type === 'porros_eur' || (e.type === 'especial' && e.amountEur > 0)) {
      mg.spent = round2(mg.spent + (e.amountEur || 0));
    }
    if (!mg.days.has(dKey)) mg.days.set(dKey, []);
    mg.days.get(dKey).push(e);
  }

  views.log.innerHTML = `
    <div class="section-head" style="margin-top:2px;">
      <h2 class="section-title">📜 CRONOLOGÍA DETALLADA</h2>
      <span class="section-chip">${filtered.length} reg.</span>
    </div>

    <div class="log-toolbar">
      <input class="px-input" id="log-search" type="search" placeholder="Buscar marca, nota, vicio o fecha..." value="${escapeHtml(logSearch)}" />
      <button class="px-btn gold" id="log-add-note" type="button">+ Nota</button>
    </div>

    <div class="filter-bar">
      ${filters.map((f) => `<button class="filter-chip ${f.id === logFilter ? 'active' : ''}" type="button" data-filter="${f.id}">${f.label}</button>`).join('')}
    </div>

    ${filtered.length ? `
      <div class="log-controls-row">
        <span class="text-muted">Toca cada mes, día o entrada para plegar/desplegar</span>
        <div style="display:flex;gap:5px;">
          <button class="quick-btn" id="log-expand-all" type="button">Abrir</button>
          <button class="quick-btn" id="log-collapse-all" type="button">Plegar</button>
        </div>
      </div>

      ${Array.from(monthMap.entries()).map(([mKey, mg]) => `
        <div class="month-group ${openMonths.has(mKey) ? 'open' : ''}" data-month="${mKey}">
          <button class="month-toggle" type="button">
            <div>
              <div class="month-name">${mg.label}</div>
              <div class="month-summary">${mg.count} cambios · ${formatMoney(mg.spent, cur)}</div>
            </div>
            <span class="chev">▶</span>
          </button>
          <div class="month-body">
            ${Array.from(mg.days.entries()).map(([dKey, items]) => `
              <div class="day-group ${openDays.has(dKey) ? 'open' : ''}" data-day="${dKey}">
                <button class="day-toggle" type="button">
                  <span>${formatDayLabel(dKey)} (${items.length})</span>
                  <span class="chev">▶</span>
                </button>
                <div class="day-body">
                  ${items.map((e) => `
                    <div class="entry-card ${openEntries.has(e.id) ? 'open' : ''}" data-entry="${e.id}">
                      <button class="entry-summary" type="button">
                        <div class="feed-ico" style="width:30px;height:30px;">${getEntrySprite(e, 20)}</div>
                        <div class="feed-info">
                          <div class="feed-title">${escapeHtml(getEntryTitle(e))}</div>
                          <div class="entry-time">${formatTime(e.timestamp)}${e.note ? ` · ${escapeHtml(e.note.slice(0, 32))}` : ''}</div>
                        </div>
                        <span class="feed-val">${escapeHtml(getEntryBadge(e, cur))}</span>
                        <span class="chev">▶</span>
                      </button>
                      <div class="entry-detail">
                        <div class="entry-kv">
                          <span class="kv-tag">Canal: ${escapeHtml(CATEGORY_META[e.type]?.label || e.type)}</span>
                          <span class="kv-tag">Hora: ${formatTime(e.timestamp)}</span>
                          <span class="kv-tag">Fecha: ${toDayKey(e.timestamp)}</span>
                          ${e.brandName ? `<span class="kv-tag">Marca: ${escapeHtml(e.brandName)}</span>` : ''}
                          ${e.subtype ? `<span class="kv-tag">Tipo: ${escapeHtml(e.subtype)}</span>` : ''}
                          ${e.amountEur ? `<span class="kv-tag">Importe: ${formatMoney(e.amountEur, cur)}</span>` : ''}
                        </div>
                        <div style="font-weight:700;">
                          ${e.note ? `📝 ${escapeHtml(e.note)}` : '<span class="text-muted">Sin nota adjunta.</span>'}
                        </div>
                        <div class="entry-actions">
                          <button class="px-btn cream" type="button" data-edit-note="${e.id}" style="padding:6px 10px;font-size:9.5px;">✏️ Editar nota</button>
                          <button class="px-btn red" type="button" data-del-entry="${e.id}" style="padding:6px 10px;font-size:9.5px;">🗑 Borrar</button>
                        </div>
                      </div>
                    </div>
                  `).join('')}
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      `).join('')}
    ` : `
      <div class="empty-card">
        No hay registros que coincidan con este filtro.<br />
        Usa los canales de <b>Inicio</b> o pulsa <b>+ Nota</b> para empezar tu cronología.
      </div>
    `}
  `;

  // Search (keep focus nicely!)
  const searchEl = views.log.querySelector('#log-search');
  searchEl.addEventListener('input', (ev) => {
    logSearch = ev.target.value;
    const pos = ev.target.selectionStart;
    renderLog();
    const again = views.log.querySelector('#log-search');
    again.focus();
    again.setSelectionRange(pos, pos);
  });

  views.log.querySelector('#log-add-note').addEventListener('click', () => openQuickNoteModal());

  views.log.querySelectorAll('.filter-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      logFilter = chip.dataset.filter;
      audio.playSfx('tap');
      renderLog();
    });
  });

  views.log.querySelector('#log-expand-all')?.addEventListener('click', () => {
    monthMap.forEach((mg, mk) => {
      openMonths.add(mk);
      mg.days.forEach((_, dk) => openDays.add(dk));
    });
    audio.playSfx('tap');
    renderLog();
  });

  views.log.querySelector('#log-collapse-all')?.addEventListener('click', () => {
    openMonths.clear();
    openDays.clear();
    openEntries.clear();
    audio.playSfx('tap');
    renderLog();
  });

  views.log.querySelectorAll('.month-toggle').forEach((btn) => {
    btn.addEventListener('click', () => {
      const box = btn.closest('.month-group');
      const k = box.dataset.month;
      if (openMonths.has(k)) openMonths.delete(k);
      else openMonths.add(k);
      box.classList.toggle('open');
      audio.playSfx('tap');
    });
  });

  views.log.querySelectorAll('.day-toggle').forEach((btn) => {
    btn.addEventListener('click', () => {
      const box = btn.closest('.day-group');
      const k = box.dataset.day;
      if (openDays.has(k)) openDays.delete(k);
      else openDays.add(k);
      box.classList.toggle('open');
      audio.playSfx('tap');
    });
  });

  views.log.querySelectorAll('.entry-summary').forEach((btn) => {
    btn.addEventListener('click', () => {
      const box = btn.closest('.entry-card');
      const k = box.dataset.entry;
      if (openEntries.has(k)) openEntries.delete(k);
      else openEntries.add(k);
      box.classList.toggle('open');
      audio.playSfx('tap');
    });
  });

  views.log.querySelectorAll('[data-edit-note]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = store.state.entries.find((e) => e.id === btn.dataset.editNote);
      if (!item) return;
      const next = prompt('Editar nota del registro:', item.note || '');
      if (next !== null) {
        store.updateEntryNote(item.id, next);
        audio.playSfx('coin');
        showToast('Nota actualizada ✏️');
      }
    });
  });

  views.log.querySelectorAll('[data-del-entry]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (confirm('¿Eliminar este registro de la cronología? Los totales se recalcularán.')) {
        store.deleteEntry(btn.dataset.delEntry);
        audio.playSfx('minus');
        showToast('Registro eliminado');
      }
    });
  });
}

/* ==========================================================
   MODALS FOR ALL CHANNELS & SETTINGS
   ========================================================== */
function openModal({ type, title, iconHtml, accent, bodyHtml }) {
  activeModalType = type;
  document.getElementById('modal-head').style.setProperty('--modal-accent', accent || 'linear-gradient(90deg, #FFD27D, #F8A170)');
  document.getElementById('modal-icon').innerHTML = iconHtml || '';
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-body').innerHTML = bodyHtml;
  const bd = document.getElementById('modal-backdrop');
  bd.classList.add('open');
  bd.setAttribute('aria-hidden', 'false');
}

function closeModal() {
  activeModalType = null;
  const bd = document.getElementById('modal-backdrop');
  bd.classList.remove('open');
  bd.setAttribute('aria-hidden', 'true');
  document.getElementById('modal-body').innerHTML = '';
}

function openChannelModal(channel) {
  if (channel === 'tabaco') return openTabacoModal();
  if (channel === 'gastos') return openGastosModal();
  if (channel === 'regalados') return openRegaladosModal();
  if (channel === 'papelas') return openPapelasModal();
  if (channel === 'porros') return openPorrosModal();
  if (channel === 'porros_eur') return openPorrosEurModal();
  if (channel === 'mecheros') return openMecherosModal();
}

/* 1. TABACO MODAL (16 Popular Spanish Brands) */
function openTabacoModal() {
  const tot = store.getTotals();
  const cur = store.settings.currency || '€';
  let selectedId = getMostRecentBrandId();

  const bodyHtml = `
    <p class="text-muted" style="margin-top:0;">Elige una marca popular en España con su icono de 16 bits:</p>
    <div class="brand-grid" id="brand-grid">
      ${SPAIN_BRANDS.map((b) => {
        const cnt = tot.byBrand[b.name] || 0;
        return `
          <button class="brand-item ${b.id === selectedId ? 'selected' : ''}" type="button" data-brand="${b.id}">
            ${tobaccoPack(b.id, 38)}
            <span class="b-name">${escapeHtml(b.name)}</span>
            <span class="b-count">${cnt ? `${cnt} paq` : '—'}</span>
          </button>
        `;
      }).join('')}
    </div>

    <div class="field" id="custom-brand-wrap" style="display:${selectedId === 'custom' ? 'flex' : 'none'};">
      <label>Nombre de la otra marca</label>
      <input class="px-input" id="t-custom-name" type="text" placeholder="Ej: West, B&H, Pueblo Azul..." maxlength="40" />
    </div>

    <div class="row-2">
      <div class="field">
        <label>Cantidad (paquetes)</label>
        <input class="px-input" id="t-qty" type="number" min="1" step="1" value="1" />
      </div>
      <div class="field">
        <label>Precio total (${cur}) opc.</label>
        <input class="px-input" id="t-price" type="number" min="0" step="0.05" placeholder="Ej: 5.50" />
      </div>
    </div>

    <label class="toggle-check">
      <input type="checkbox" id="t-sync-gastos" checked />
      <span>Si indico precio, sumarlo también a <b>Gastos (Horda de Billetes)</b></span>
    </label>

    <div class="field">
      <label>Nota opcional</label>
      <input class="px-input" id="t-note" type="text" placeholder="Ej: Estanco de la esquina" maxlength="140" />
    </div>

    <button class="px-btn coral full lg" id="t-save" type="button">📦 Registrar Paquete</button>
  `;

  openModal({
    type: 'tabaco',
    title: 'PAQUETE DE TABACO',
    iconHtml: tobaccoPack(selectedId, 34, 'anim-bob'),
    accent: 'linear-gradient(90deg, #FFC8B8, #FF9E88)',
    bodyHtml,
  });

  const grid = document.getElementById('brand-grid');
  grid.querySelectorAll('.brand-item').forEach((item) => {
    item.addEventListener('click', () => {
      selectedId = item.dataset.brand;
      grid.querySelectorAll('.brand-item').forEach((x) => x.classList.toggle('selected', x === item));
      document.getElementById('custom-brand-wrap').style.display = selectedId === 'custom' ? 'flex' : 'none';
      document.getElementById('modal-icon').innerHTML = tobaccoPack(selectedId, 34, 'anim-bob');
      audio.playSfx('tap');
    });
  });

  document.getElementById('t-save').addEventListener('click', () => {
    const brand = getBrandById(selectedId);
    const customName = document.getElementById('t-custom-name').value.trim();
    const bName = selectedId === 'custom' ? (customName || 'Otra Marca') : brand.name;
    const qty = Math.max(1, Math.round(Number(document.getElementById('t-qty').value) || 1));
    const price = Math.max(0, round2(parseEuro(document.getElementById('t-price').value)));
    const sync = document.getElementById('t-sync-gastos').checked;
    const note = document.getElementById('t-note').value.trim();

    store.addEntry({ type: 'tabaco', qty, brandId: selectedId, brandName: bName, amountEur: sync ? 0 : price, note });
    if (price > 0 && sync) {
      store.addEntry({ type: 'gastos', qty: 0, amountEur: price, brandId: selectedId, brandName: bName, note: note ? `Paquete: ${bName} x${qty} (${note})` : `Paquete: ${bName} x${qty}` });
      hoardDropProgress = 1;
    }

    audio.playSfx('pack');
    vibrate(22);
    showToast(`+${qty} ${bName}${price > 0 ? ` · ${formatMoney(price, cur)}` : ''} 📦`);
    closeModal();
  });
}

/* 2. GASTOS MODAL (Live Growing Pixel Bill Hoard!) */
function openGastosModal() {
  const tot = store.getTotals();
  const cur = store.settings.currency || '€';
  const tier = getHoardTier(tot.gastosEur);

  const bodyHtml = `
    <div class="hoard-stage">
      <canvas id="modal-hoard-canvas" width="390" height="170"></canvas>
      <div class="hoard-hud">
        <span class="hoard-total" id="m-hoard-total">${formatMoney(tot.gastosEur, cur)}</span>
        <span class="hoard-tier" id="m-hoard-tier">NV.${tier.tier} · ${tier.label}</span>
      </div>
    </div>

    <div class="preset-row">
      ${[5, 5.5, 6, 10, 15, 20].map((v) => `
        <button class="quick-btn gold" type="button" data-preset="${v}">${String(v).replace('.', ',')}${cur}</button>
      `).join('')}
    </div>

    <div class="field">
      <label>Cantidad gastada ahora en tabaco (${cur})</label>
      <input class="px-input" id="g-amount" type="number" min="0.01" step="0.05" placeholder="Ej: 5.85" />
    </div>
    <div class="field">
      <label>Nota / concepto</label>
      <input class="px-input" id="g-note" type="text" placeholder="Ej: 2 paquetes en la gasolinera" maxlength="140" />
    </div>

    <button class="px-btn gold full lg" id="g-save" type="button">💰 Apilar en la Horda</button>
    <p class="text-muted mt-8" style="text-align:center;">Cada gasto hace crecer la montaña de billetes en píxeles (hasta Corona Legendaria a partir de 400${cur}).</p>
  `;

  openModal({
    type: 'gastos',
    title: 'GASTOS · HORDA DE BILLETES',
    iconHtml: moneyStackIcon(34, 'anim-bob'),
    accent: 'linear-gradient(90deg, #FFF0A8, #F7C245)',
    bodyHtml,
  });

  const canvas = document.getElementById('modal-hoard-canvas');
  if (canvas) drawHoardCanvas(canvas, tot.gastosEur, { time: 0.4 });

  document.querySelectorAll('[data-preset]').forEach((b) => {
    b.addEventListener('click', () => {
      document.getElementById('g-amount').value = b.dataset.preset;
      audio.playSfx('tap');
    });
  });

  document.getElementById('g-save').addEventListener('click', (ev) => {
    const val = round2(parseEuro(document.getElementById('g-amount').value));
    if (val <= 0) {
      showToast('Escribe una cantidad mayor que 0');
      return;
    }
    const note = document.getElementById('g-note').value.trim();
    store.addEntry({ type: 'gastos', amountEur: val, note });
    hoardDropProgress = 1;
    audio.playSfx('coin');
    spawnBurst(ev.target, `+${val}${cur}`);
    vibrate(25);

    const newTot = store.getTotals().gastosEur;
    const nt = getHoardTier(newTot);
    document.getElementById('m-hoard-total').textContent = formatMoney(newTot, cur);
    document.getElementById('m-hoard-tier').textContent = `NV.${nt.tier} · ${nt.label}`;
    document.getElementById('g-amount').value = '';
    document.getElementById('g-note').value = '';
    showToast(`+${formatMoney(val, cur)} apilados en tu horda 💰`);
  });
}

/* 3. CIGARROS REGALADOS MODAL */
function openRegaladosModal() {
  const tot = store.getTotals();
  const bodyHtml = `
    <div style="text-align:center;margin-bottom:12px;">
      <div class="anim-float" style="display:inline-block;">${cigarroRegalado(62)}</div>
      <div style="font-family:var(--font-pixel);font-size:22px;margin-top:6px;" id="r-count">${tot.regalados}</div>
      <div class="text-muted">cigarros regalados en total</div>
    </div>

    <div class="field">
      <label>¿A quién / nota? (opcional)</label>
      <input class="px-input" id="r-note" type="text" placeholder="Ej: A Marcos en la terraza" maxlength="140" />
    </div>

    <div class="counter-controls">
      <button class="px-btn red" id="r-minus" type="button">−1</button>
      <button class="px-btn coral" id="r-plus1" type="button">+1</button>
      <button class="px-btn gold" id="r-plus2" type="button">+2</button>
    </div>
    <button class="px-btn cream full mt-8" id="r-plus5" type="button">+5 cigarros regalados</button>
  `;

  openModal({
    type: 'regalados',
    title: 'CIGARROS REGALADOS',
    iconHtml: cigarroRegalado(32, 'anim-bob'),
    accent: 'linear-gradient(90deg, #FFE2CE, #F7A072)',
    bodyHtml,
  });

  const add = (delta, btn) => {
    const note = document.getElementById('r-note').value.trim();
    store.addEntry({ type: 'regalados', qty: delta, note });
    document.getElementById('r-count').textContent = store.getTotals().regalados;
    document.getElementById('r-note').value = '';
    audio.playSfx(delta > 0 ? 'coin' : 'minus');
    spawnBurst(btn, delta > 0 ? `+${delta}` : `${delta}`);
    showToast(`Cigarros regalados: ${delta > 0 ? '+' : ''}${delta}`);
  };
  document.getElementById('r-minus').addEventListener('click', (e) => add(-1, e.target));
  document.getElementById('r-plus1').addEventListener('click', (e) => add(1, e.target));
  document.getElementById('r-plus2').addEventListener('click', (e) => add(2, e.target));
  document.getElementById('r-plus5').addEventListener('click', (e) => add(5, e.target));
}

/* 4. PAPELAS DE FUMAR MODAL */
function openPapelasModal() {
  const tot = store.getTotals();
  const cur = store.settings.currency || '€';
  let subtype = 'King Size Slim';
  const types = ['King Size Slim', '1¼ Clásico', 'Sin blanquear', 'Rollo', 'Con filtros'];

  const bodyHtml = `
    <div style="text-align:center;margin-bottom:10px;">
      <div class="anim-flap" style="display:inline-block;">${papelasBooklet(66)}</div>
      <div style="font-family:var(--font-pixel);font-size:22px;margin-top:4px;" id="p-count">${tot.papelas}</div>
      <div class="text-muted">libros de papelas comprados</div>
    </div>

    <div class="field">
      <label>Tipo de papel</label>
      <div class="preset-row" id="p-types">
        ${types.map((t) => `<button class="filter-chip ${t === subtype ? 'active' : ''}" type="button" data-pt="${t}">${t}</button>`).join('')}
      </div>
    </div>

    <div class="row-2">
      <div class="field">
        <label>Libros añadidos</label>
        <input class="px-input" id="p-qty" type="number" min="1" step="1" value="1" />
      </div>
      <div class="field">
        <label>Precio (${cur}) opc.</label>
        <input class="px-input" id="p-price" type="number" min="0" step="0.10" placeholder="1.50" />
      </div>
    </div>

    <div class="field">
      <label>Marca / nota</label>
      <input class="px-input" id="p-note" type="text" placeholder="Ej: RAW Classic, OCB Negro..." maxlength="140" />
    </div>

    <button class="px-btn green full lg" id="p-save" type="button">📜 Añadir Libros de Papelas</button>
  `;

  openModal({
    type: 'papelas',
    title: 'PAPELAS DE FUMAR',
    iconHtml: papelasBooklet(32, 'anim-flap'),
    accent: 'linear-gradient(90deg, #E4F4D1, #A5CF88)',
    bodyHtml,
  });

  document.querySelectorAll('#p-types [data-pt]').forEach((b) => {
    b.addEventListener('click', () => {
      subtype = b.dataset.pt;
      document.querySelectorAll('#p-types [data-pt]').forEach((x) => x.classList.toggle('active', x === b));
      audio.playSfx('tap');
    });
  });

  document.getElementById('p-save').addEventListener('click', (ev) => {
    const qty = Math.max(1, Math.round(Number(document.getElementById('p-qty').value) || 1));
    const price = Math.max(0, round2(parseEuro(document.getElementById('p-price').value)));
    const note = document.getElementById('p-note').value.trim();
    store.addEntry({ type: 'papelas', qty, subtype, amountEur: price, note });
    document.getElementById('p-count').textContent = store.getTotals().papelas;
    audio.playSfx('pack');
    spawnBurst(ev.target, `+${qty}`);
    showToast(`+${qty} libro(s) de papelas (${subtype})`);
    closeModal();
  });
}

/* 5. PORROS FUMADOS MODAL */
function openPorrosModal() {
  const tot = store.getTotals();
  let subtype = 'Verde';
  const types = ['Verde', 'Hachís', 'Blunt', 'Mix'];

  const bodyHtml = `
    <div style="text-align:center;margin-bottom:10px;">
      <div class="anim-float" style="display:inline-block;">${porroFumado(66)}</div>
      <div style="font-family:var(--font-pixel);font-size:24px;margin-top:4px;" id="j-count">${tot.porros}</div>
      <div class="text-muted">porros registrados</div>
    </div>

    <div class="field">
      <label>Variedad / estilo</label>
      <div class="preset-row" id="j-types">
        ${types.map((t) => `<button class="filter-chip ${t === subtype ? 'active' : ''}" type="button" data-jt="${t}">${t}</button>`).join('')}
      </div>
    </div>

    <div class="field">
      <label>Nota / momento (opcional)</label>
      <input class="px-input" id="j-note" type="text" placeholder="Ej: Atardecer en la azotea con música" maxlength="140" />
    </div>

    <div class="counter-controls">
      <button class="px-btn red" id="j-minus" type="button">−1</button>
      <button class="px-btn green" id="j-plus1" type="button">+1</button>
      <button class="px-btn gold" id="j-plus2" type="button">+2</button>
    </div>
  `;

  openModal({
    type: 'porros',
    title: 'PORROS FUMADOS',
    iconHtml: porroFumado(34, 'anim-float'),
    accent: 'linear-gradient(90deg, #CDF2D8, #6ECF8F)',
    bodyHtml,
  });

  document.querySelectorAll('#j-types [data-jt]').forEach((b) => {
    b.addEventListener('click', () => {
      subtype = b.dataset.jt;
      document.querySelectorAll('#j-types [data-jt]').forEach((x) => x.classList.toggle('active', x === b));
      audio.playSfx('tap');
    });
  });

  const add = (delta, btn) => {
    const note = document.getElementById('j-note').value.trim();
    store.addEntry({ type: 'porros', qty: delta, subtype, note });
    document.getElementById('j-count').textContent = store.getTotals().porros;
    document.getElementById('j-note').value = '';
    audio.playSfx(delta > 0 ? 'puff' : 'minus');
    spawnBurst(btn, delta > 0 ? `+${delta} ✦` : `${delta}`);
    vibrate(18);
    showToast(`Porros: ${delta > 0 ? '+' : ''}${delta} (${subtype})`);
  };
  document.getElementById('j-minus').addEventListener('click', (e) => add(-1, e.target));
  document.getElementById('j-plus1').addEventListener('click', (e) => add(1, e.target));
  document.getElementById('j-plus2').addEventListener('click', (e) => add(2, e.target));
}

/* 6. DINERO GASTADO EN PORROS (Golden Blunt!) */
function openPorrosEurModal() {
  const tot = store.getTotals();
  const cur = store.settings.currency || '€';

  const bodyHtml = `
    <div style="text-align:center;margin-bottom:12px;padding:12px;border-radius:16px;border:2.5px solid var(--ink);background:linear-gradient(155deg,#FFF8C4,#F5C438);">
      <div class="anim-glint" style="display:inline-block;">${goldenBlunt(72)}</div>
      <div style="font-family:var(--font-pixel);font-size:20px;margin-top:6px;" id="pe-total">${formatMoney(tot.porrosEur, cur)}</div>
      <div style="font-size:12px;font-weight:800;color:var(--ink-soft);">acumulados en el Blunt de Oro</div>
    </div>

    <div class="preset-row">
      ${[5, 10, 15, 20, 30, 50].map((v) => `
        <button class="quick-btn gold" type="button" data-pe-preset="${v}">${v}${cur}</button>
      `).join('')}
    </div>

    <div class="field">
      <label>Gasto manual (${cur})</label>
      <input class="px-input" id="pe-amount" type="number" min="0.01" step="0.50" placeholder="Ej: 15" />
    </div>
    <div class="field">
      <label>Nota / gramos / detalle</label>
      <input class="px-input" id="pe-note" type="text" placeholder="Ej: Aporte del finde / 2g" maxlength="140" />
    </div>

    <button class="px-btn gold full lg" id="pe-save" type="button">✨ Sumar al Blunt de Oro</button>
  `;

  openModal({
    type: 'porros_eur',
    title: 'DINERO GASTADO EN PORROS',
    iconHtml: goldenBlunt(36, 'anim-glint'),
    accent: 'linear-gradient(90deg, #FFF5AD, #F0B62A)',
    bodyHtml,
  });

  document.querySelectorAll('[data-pe-preset]').forEach((b) => {
    b.addEventListener('click', () => {
      document.getElementById('pe-amount').value = b.dataset.pePreset;
      audio.playSfx('tap');
    });
  });

  document.getElementById('pe-save').addEventListener('click', (ev) => {
    const val = round2(parseEuro(document.getElementById('pe-amount').value));
    if (val <= 0) {
      showToast('Introduce una cantidad válida');
      return;
    }
    const note = document.getElementById('pe-note').value.trim();
    store.addEntry({ type: 'porros_eur', amountEur: val, note });
    document.getElementById('pe-total').textContent = formatMoney(store.getTotals().porrosEur, cur);
    document.getElementById('pe-amount').value = '';
    document.getElementById('pe-note').value = '';
    audio.playSfx('coin');
    spawnBurst(ev.target, `+${val}${cur} ✨`);
    vibrate(22);
    showToast(`+${formatMoney(val, cur)} sumados a Dinero en Porros`);
  });
}

/* 7. MECHEROS MODAL (Dual split: MECHEROS ROBADOS & MECHEROS PERDIDOS) */
function openMecherosModal() {
  const tot = store.getTotals();

  const bodyHtml = `
    <div class="lighter-split">
      <section class="lighter-box robados">
        <div class="lighter-head">
          <div style="display:flex;align-items:center;gap:8px;">
            <span class="anim-flicker">${lighterIcon('robados', 42)}</span>
            <div>
              <h4 class="lighter-title">MECHEROS ROBADOS</h4>
              <div class="text-muted">Me lo mangaron...</div>
            </div>
          </div>
          <span class="lighter-count" id="m-rob-count">${tot.robados}</span>
        </div>
        <div class="counter-controls">
          <button class="px-btn cream" id="m-rob-minus" type="button">−</button>
          <button class="px-btn rose" id="m-rob-plus" type="button">+</button>
        </div>
        <input class="px-input" id="m-rob-note" type="text" placeholder="Nota opcional (ej: Fue en el bar...)" maxlength="120" style="padding:8px 10px;font-size:12.5px;" />
      </section>

      <section class="lighter-box perdidos">
        <div class="lighter-head">
          <div style="display:flex;align-items:center;gap:8px;">
            <span class="anim-bob">${lighterIcon('perdidos', 42)}</span>
            <div>
              <h4 class="lighter-title">MECHEROS PERDIDOS</h4>
              <div class="text-muted">Se esfumó solo</div>
            </div>
          </div>
          <span class="lighter-count" id="m-per-count">${tot.perdidos}</span>
        </div>
        <div class="counter-controls">
          <button class="px-btn cream" id="m-per-minus" type="button">−</button>
          <button class="px-btn coral" id="m-per-plus" type="button">+</button>
        </div>
        <input class="px-input" id="m-per-note" type="text" placeholder="Nota opcional (ej: Entre los cojines)" maxlength="120" style="padding:8px 10px;font-size:12.5px;" />
      </section>
    </div>
  `;

  openModal({
    type: 'mecheros',
    title: 'ENCENDEDORES / MECHEROS',
    iconHtml: lighterIcon('default', 34, 'anim-flicker'),
    accent: 'linear-gradient(90deg, #FFE0C2, #FF9C5E)',
    bodyHtml,
  });

  const upd = (kind, delta, btn) => {
    const noteId = kind === 'mechero_robado' ? 'm-rob-note' : 'm-per-note';
    const countId = kind === 'mechero_robado' ? 'm-rob-count' : 'm-per-count';
    const note = document.getElementById(noteId).value.trim();
    const curTotals = store.getTotals();
    const curVal = kind === 'mechero_robado' ? curTotals.robados : curTotals.perdidos;
    if (delta < 0 && curVal <= 0) {
      showToast('Ya está en 0');
      return;
    }
    store.addEntry({ type: kind, qty: delta, note });
    const nextTotals = store.getTotals();
    document.getElementById(countId).textContent = kind === 'mechero_robado' ? nextTotals.robados : nextTotals.perdidos;
    document.getElementById(noteId).value = '';
    audio.playSfx(delta > 0 ? 'lighter' : 'minus');
    spawnBurst(btn, delta > 0 ? '+1 🔥' : '−1');
    showToast(`${kind === 'mechero_robado' ? 'Mecheros robados' : 'Mecheros perdidos'}: ${delta > 0 ? '+' : ''}${delta}`);
  };

  document.getElementById('m-rob-plus').addEventListener('click', (e) => upd('mechero_robado', 1, e.target));
  document.getElementById('m-rob-minus').addEventListener('click', (e) => upd('mechero_robado', -1, e.target));
  document.getElementById('m-per-plus').addEventListener('click', (e) => upd('mechero_perdido', 1, e.target));
  document.getElementById('m-per-minus').addEventListener('click', (e) => upd('mechero_perdido', -1, e.target));
}

/* 8. CREATE CUSTOM VICE MODAL */
function openCreateViceModal() {
  let iconKey = 'heart-leaf';
  let colorId = 'rose';

  const bodyHtml = `
    <div class="field">
      <label>Nombre de tu nuevo vicio / lista</label>
      <input class="px-input" id="cv-name" type="text" placeholder="Ej: Cafés, Cervezas, Edibles, Filtros..." maxlength="40" />
    </div>

    <div class="field">
      <label>Modo de registro</label>
      <select class="px-select" id="cv-mode">
        <option value="mixed">Mixto (Contador + Euros + Notas)</option>
        <option value="counter">Solo Contador (+/−) y Notas</option>
        <option value="money">Solo Gastos (€) y Notas</option>
      </select>
    </div>

    <div class="field">
      <label>Icono de 16 bits</label>
      <div class="icon-picker" id="cv-icons">
        ${CUSTOM_ICON_KEYS.map((ic) => `
          <button class="icon-choice ${ic.key === iconKey ? 'selected' : ''}" type="button" data-ic="${ic.key}" title="${ic.label}">
            ${customIcon(ic.key, 28)}
            <span class="ic-lbl">${escapeHtml(ic.label)}</span>
          </button>
        `).join('')}
      </div>
    </div>

    <div class="field">
      <label>Color hippie</label>
      <div class="color-picker" id="cv-colors">
        ${VICE_COLORS.map((c) => `
          <button class="color-swatch ${c.id === colorId ? 'selected' : ''}" type="button" data-col="${c.id}" style="background:${c.bg};" title="${c.label}"></button>
        `).join('')}
      </div>
    </div>

    <button class="px-btn rose full lg" id="cv-save" type="button">💚 Crear Especial</button>
  `;

  openModal({
    type: 'create_vice',
    title: 'NUEVO ESPECIAL',
    iconHtml: marijuanaHeart(34, 'anim-pulse'),
    accent: 'linear-gradient(90deg, #FFDCE8, #F49EC0)',
    bodyHtml,
  });

  document.querySelectorAll('#cv-icons [data-ic]').forEach((b) => {
    b.addEventListener('click', () => {
      iconKey = b.dataset.ic;
      document.querySelectorAll('#cv-icons [data-ic]').forEach((x) => x.classList.toggle('selected', x === b));
      audio.playSfx('tap');
    });
  });
  document.querySelectorAll('#cv-colors [data-col]').forEach((b) => {
    b.addEventListener('click', () => {
      colorId = b.dataset.col;
      document.querySelectorAll('#cv-colors [data-col]').forEach((x) => x.classList.toggle('selected', x === b));
      audio.playSfx('tap');
    });
  });

  document.getElementById('cv-save').addEventListener('click', () => {
    const name = document.getElementById('cv-name').value.trim();
    if (!name) {
      showToast('Ponle un nombre a tu lista especial');
      return;
    }
    const mode = document.getElementById('cv-mode').value;
    store.addVice({ name, icon: iconKey, color: colorId, mode });
    audio.playSfx('heart');
    showToast(`Especial "${name}" creado 💚`);
    closeModal();
  });
}

function openViceEntryModal(vice, mode) {
  const cur = store.settings.currency || '€';
  const bodyHtml = `
    ${mode === 'money' ? `
      <div class="field">
        <label>Importe (${cur})</label>
        <input class="px-input" id="ve-eur" type="number" min="0.01" step="0.10" placeholder="Ej: 4.50" />
      </div>
    ` : ''}
    <div class="field">
      <label>${mode === 'money' ? 'Nota opcional' : 'Escribe tu nota en este blog / vicio'}</label>
      <textarea class="px-textarea" id="ve-note" placeholder="Detalles, lugar, sensaciones..."></textarea>
    </div>
    <button class="px-btn gold full lg" id="ve-save" type="button">Guardar en ${escapeHtml(vice.name)}</button>
  `;

  openModal({
    type: 'vice_entry',
    title: vice.name.toUpperCase(),
    iconHtml: customIcon(vice.icon, 32, 'anim-bob'),
    accent: 'linear-gradient(90deg, #FFDCE8, #FFE4B5)',
    bodyHtml,
  });

  document.getElementById('ve-save').addEventListener('click', () => {
    const eur = mode === 'money' ? round2(parseEuro(document.getElementById('ve-eur').value)) : 0;
    const note = document.getElementById('ve-note').value.trim();
    if (mode === 'money' && eur <= 0) {
      showToast('Introduce un gasto válido');
      return;
    }
    if (mode === 'note' && !note) {
      showToast('Escribe una nota antes de guardar');
      return;
    }
    store.addEntry({ type: 'especial', qty: 0, amountEur: eur, viceId: vice.id, viceName: vice.name, note });
    audio.playSfx('coin');
    showToast(`Guardado en "${vice.name}" ✨`);
    closeModal();
  });
}

function openQuickNoteModal() {
  openModal({
    type: 'nota',
    title: 'NOTA EN LA BITÁCORA',
    iconHtml: papelasBooklet(32),
    accent: 'linear-gradient(90deg, #FFE8A8, #F4B982)',
    bodyHtml: `
      <div class="field">
        <label>¿Qué quieres recordar hoy?</label>
        <textarea class="px-textarea" id="qn-text" placeholder="Ej: Probé tabaco nuevo, buena tarde en el parque..." style="min-height:110px;"></textarea>
      </div>
      <button class="px-btn green full lg" id="qn-save" type="button">📝 Guardar Nota</button>
    `,
  });
  document.getElementById('qn-save').addEventListener('click', () => {
    const text = document.getElementById('qn-text').value.trim();
    if (!text) {
      showToast('Escribe algo primero');
      return;
    }
    store.addEntry({ type: 'nota', note: text });
    audio.playSfx('pack');
    showToast('Nota añadida a tu cronología 📝');
    closeModal();
  });
}

/* 9. SETTINGS MODAL (Audio RPG, Themes, Backup, Demo, Mobile Install Guide) */
function openSettingsModal() {
  const s = store.settings;
  const bodyHtml = `
    <div class="setting-card">
      <h4>♪ Música Retro / RPG</h4>
      <div class="row-2 mb-8">
        <button class="px-btn ${audio.playing ? 'gold' : 'green'}" id="s-music-toggle" type="button">
          ${audio.playing ? '⏸ Pausar música' : '▶ Activar música'}
        </button>
        <button class="px-btn cream" id="s-sfx-toggle" type="button">
          SFX: ${s.sfxEnabled !== false ? 'ON' : 'OFF'}
        </button>
      </div>
      <div class="field" style="margin-bottom:8px;">
        <label>Pista RPG</label>
        <select class="px-select" id="s-track" style="padding:7px 10px;">
          ${TRACKS.map((t) => `<option value="${t.id}" ${t.id === s.trackId ? 'selected' : ''}>${t.name} (${t.tempo} BPM)</option>`).join('')}
        </select>
      </div>
      <div class="field" style="margin-bottom:0;">
        <label>Volumen música: <span id="s-vol-lbl">${Math.round((s.volume ?? 0.28) * 100)}%</span></label>
        <input id="s-vol" type="range" min="0" max="1" step="0.02" value="${s.volume ?? 0.28}" style="width:100%;accent-color:#E05843;" />
      </div>
    </div>

    <div class="setting-card">
      <h4>🎨 Paleta Hippie</h4>
      <div class="theme-grid">
        <button class="theme-chip ${s.theme === 'sunset' ? 'active' : ''}" type="button" data-theme="sunset" style="background:linear-gradient(135deg,#FFCC6E,#E87D8B);">Atardecer</button>
        <button class="theme-chip ${s.theme === 'forest' ? 'active' : ''}" type="button" data-theme="forest" style="background:linear-gradient(135deg,#C8E69A,#54A36C);">Bosque</button>
        <button class="theme-chip ${s.theme === 'cosmic' ? 'active' : ''}" type="button" data-theme="cosmic" style="background:linear-gradient(135deg,#F7C6B0,#B97AC2);">Cósmico</button>
      </div>
      <label class="toggle-check mt-8" style="margin-bottom:0;">
        <input type="checkbox" id="s-reduce-motion" ${s.reducedMotion ? 'checked' : ''} />
        <span>Reducir animaciones</span>
      </label>
    </div>

    <div class="setting-card">
      <h4>⚙️ Preferencias</h4>
      <div class="row-2">
        <div class="field" style="margin-bottom:0;">
          <label>Moneda</label>
          <select class="px-select" id="s-currency" style="padding:7px 9px;">
            <option value="€" ${s.currency === '€' ? 'selected' : ''}>€ Euro</option>
            <option value="$" ${s.currency === '$' ? 'selected' : ''}>$ Dólar</option>
            <option value="£" ${s.currency === '£' ? 'selected' : ''}>£ Libra</option>
          </select>
        </div>
        <div class="field" style="margin-bottom:0;">
          <label>Cigarrillos / paq.</label>
          <input class="px-input" id="s-cigs" type="number" min="1" max="50" value="${s.cigsPerPack || 20}" style="padding:7px 9px;" />
        </div>
      </div>
    </div>

    <div class="setting-card">
      <h4>👤 Cuenta, Checkpoint & Recuperación</h4>
      <div class="row-2">
        <button class="px-btn rose" id="s-open-account" type="button">${account.isLoggedIn() ? `@${escapeHtml(account.user.username)}` : 'Registrarse / Entrar'}</button>
        <button class="px-btn green" id="s-open-cp" type="button">💾 Checkpoint</button>
      </div>
    </div>

    <div class="setting-card">
      <h4>💾 Datos & Copia de Seguridad</h4>
      <div class="row-2 mb-8">
        <button class="px-btn cream" id="s-export" type="button">Exportar JSON</button>
        <label class="px-btn cream" style="cursor:pointer;">
          Importar JSON
          <input type="file" id="s-import" accept=".json,application/json" style="display:none;" />
        </label>
      </div>
      <div class="row-2">
        <button class="px-btn gold" id="s-demo" type="button">Cargar demo</button>
        <button class="px-btn red" id="s-reset" type="button">Borrar todo</button>
      </div>
    </div>

    <div class="setting-card" style="background:var(--surface-alt);">
      <h4>📲 Usar como App en iOS & Android</h4>
      <p style="margin:0;font-size:12px;line-height:1.45;">
        <b>iPhone (Safari):</b> Pulsa el icono <i>Compartir</i> → <b>Añadir a pantalla de inicio</b>.<br />
        <b>Android (Chrome):</b> Menú ⋮ → <b>Instalar aplicación</b>.<br />
        Funciona offline y guarda todos tus registros en tu móvil.
      </p>
    </div>
  `;

  openModal({
    type: 'settings',
    title: 'AJUSTES BLUNTIFY',
    iconHtml: navIcon('gear', 28),
    accent: 'linear-gradient(90deg, #FFE4B8, #F4A97E)',
    bodyHtml,
  });

  document.getElementById('s-music-toggle').addEventListener('click', (e) => {
    const p = audio.toggleMusic();
    updateMusicButton(p);
    e.target.textContent = p ? '⏸ Pausar música' : '▶ Activar música';
    e.target.className = `px-btn ${p ? 'gold' : 'green'}`;
  });
  document.getElementById('s-sfx-toggle').addEventListener('click', (e) => {
    const next = !(store.settings.sfxEnabled !== false);
    store.updateSettings({ sfxEnabled: next });
    audio.setSfxEnabled(next);
    e.target.textContent = `SFX: ${next ? 'ON' : 'OFF'}`;
  });
  document.getElementById('s-track').addEventListener('change', (e) => {
    store.updateSettings({ trackId: e.target.value });
    audio.setTrack(e.target.value);
    showToast(`Pista: ${audio.getTrack().name}`);
  });
  document.getElementById('s-vol').addEventListener('input', (e) => {
    const v = Number(e.target.value);
    document.getElementById('s-vol-lbl').textContent = `${Math.round(v * 100)}%`;
    audio.setVolume(v);
    store.updateSettings({ volume: v });
  });
  document.querySelectorAll('[data-theme]').forEach((b) => {
    b.addEventListener('click', () => {
      store.updateSettings({ theme: b.dataset.theme });
      document.querySelectorAll('[data-theme]').forEach((x) => x.classList.toggle('active', x === b));
      audio.playSfx('tap');
    });
  });
  document.getElementById('s-reduce-motion').addEventListener('change', (e) => {
    store.updateSettings({ reducedMotion: e.target.checked });
  });
  document.getElementById('s-currency').addEventListener('change', (e) => {
    store.updateSettings({ currency: e.target.value });
  });
  document.getElementById('s-cigs').addEventListener('change', (e) => {
    store.updateSettings({ cigsPerPack: Math.max(1, Number(e.target.value) || 20) });
  });
  document.getElementById('s-open-account').addEventListener('click', () => openAccountModal(account.isLoggedIn() ? 'profile' : 'register'));
  document.getElementById('s-open-cp').addEventListener('click', () => openCheckpointModal());
  document.getElementById('s-export').addEventListener('click', () => {
    downloadTextFile(`bluntify-backup-${new Date().toISOString().slice(0, 10)}.json`, store.exportJson(), 'application/json');
    audio.playSfx('pack');
    showToast('Copia exportada 💾');
  });
  document.getElementById('s-import').addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    file.text().then((txt) => {
      try {
        store.importJson(txt);
        audio.playSfx('wrapped');
        showToast('Copia restaurada ✨');
        closeModal();
      } catch (err) {
        showToast(`Error al importar: ${err.message}`);
      }
    });
  });
  document.getElementById('s-demo').addEventListener('click', () => {
    store.loadDemoData(new Date().getFullYear());
    audio.playSfx('wrapped');
    showToast('Datos demo cargados ✨');
    closeModal();
  });
  document.getElementById('s-reset').addEventListener('click', () => {
    if (confirm('¿Seguro que deseas borrar TODOS tus registros y listas? Esta acción no se puede deshacer.')) {
      store.resetAll();
      audio.playSfx('minus');
      showToast('Todos los datos han sido reiniciados');
      closeModal();
    }
  });
}

/* ==========================================================
   10. ACCOUNT (Registrarse / Entrar / Recuperar) & CHECKPOINT
   ========================================================== */
async function openAccountModal(initialTab = 'register') {
  const online = await account.checkHealth();
  let tab = account.isLoggedIn() && initialTab === 'profile' ? 'profile' : initialTab;

  const renderContent = (extraHtml = '') => {
    const statusBadge = `
      <div class="status-pill">
        <span class="status-dot ${online ? 'online' : 'offline'}"></span>
        <span>${online
          ? `Servidor local conectado (${escapeHtml(account.serverUrl)})`
          : 'Modo local / GitHub Pages (sin servidor conectado)'}</span>
      </div>
    `;

    if (tab === 'profile' && account.isLoggedIn()) {
      return `
        ${statusBadge}
        <div class="setting-card" style="background:linear-gradient(155deg,#FFF3B8,#FFE0C2);">
          <h4 style="margin-bottom:4px;">👤 @${escapeHtml(account.user.username)}</h4>
          <div style="font-size:12.5px;font-weight:700;">${escapeHtml(account.user.email)}</div>
          <div class="text-muted mt-8">Modo: <b>${account.mode === 'server' ? 'Conectado al servidor local' : 'Solo este dispositivo'}</b></div>
        </div>
        ${extraHtml}
        <div class="row-2 mt-8">
          <button class="px-btn green" id="acc-go-cp" type="button">💾 Ir a Checkpoint</button>
          <button class="px-btn red" id="acc-logout" type="button">Cerrar sesión</button>
        </div>
        <p class="text-muted mt-8">Si perdiste tu teléfono o reinstalaste la app, entra en "Recuperar" con tu correo y tu código de recuperación para rescatar tu cuenta y tu último Checkpoint.</p>
      `;
    }

    const tabsHtml = `
      <div class="modal-tabs">
        <button class="modal-tab ${tab === 'register' ? 'active' : ''}" type="button" data-acc-tab="register">Registrarse</button>
        <button class="modal-tab ${tab === 'login' ? 'active' : ''}" type="button" data-acc-tab="login">Entrar</button>
        <button class="modal-tab ${tab === 'recover' ? 'active' : ''}" type="button" data-acc-tab="recover">Recuperar</button>
      </div>
    `;

    if (tab === 'register') {
      return `
        ${statusBadge}
        ${tabsHtml}
        ${extraHtml}
        <div class="field">
          <label>Nombre de usuario</label>
          <input class="px-input" id="reg-user" type="text" autocomplete="username" placeholder="Ej: hippie_carlos" maxlength="24" />
        </div>
        <div class="field">
          <label>Correo electrónico</label>
          <input class="px-input" id="reg-email" type="email" autocomplete="email" placeholder="tu@correo.com" />
        </div>
        <div class="field">
          <label>Contraseña (mínimo 6 caracteres)</label>
          <input class="px-input" id="reg-pass" type="password" autocomplete="new-password" placeholder="••••••" />
        </div>
        <button class="px-btn rose full lg" id="reg-submit" type="button">✦ Crear cuenta y código</button>
        <p class="text-muted mt-8">Tu contraseña se protege con hash PBKDF2-SHA256 (nunca se guarda en texto plano). Al registrarte recibirás un código único para recuperar tu cuenta.</p>
      `;
    }

    if (tab === 'login') {
      return `
        ${statusBadge}
        ${tabsHtml}
        ${extraHtml}
        <div class="field">
          <label>Usuario o correo electrónico</label>
          <input class="px-input" id="log-id" type="text" autocomplete="username" placeholder="usuario o tu@correo.com" />
        </div>
        <div class="field">
          <label>Contraseña</label>
          <input class="px-input" id="log-pass" type="password" autocomplete="current-password" placeholder="••••••" />
        </div>
        <button class="px-btn green full lg" id="log-submit" type="button">▶ Iniciar sesión</button>
      `;
    }

    return `
      ${statusBadge}
      ${tabsHtml}
      ${extraHtml}
      <p class="text-muted" style="margin-top:0;">¿Perdiste el móvil, reinstalaste la app u olvidaste tu usuario? Introduce tu correo y tu <b>Código de recuperación</b> (<code>BLNT-XXXX-XXXX-XXXX</code>).</p>
      <div class="field">
        <label>Correo electrónico</label>
        <input class="px-input" id="rec-email" type="email" placeholder="tu@correo.com" />
      </div>
      <div class="field">
        <label>Código de recuperación</label>
        <input class="px-input" id="rec-code" type="text" placeholder="BLNT-XXXX-XXXX-XXXX" />
      </div>
      <div class="field">
        <label>Nueva contraseña (opcional, para cambiarla)</label>
        <input class="px-input" id="rec-newpass" type="password" placeholder="Déjalo vacío si la recuerdas" />
      </div>
      <button class="px-btn gold full lg" id="rec-submit" type="button">🔓 Recuperar cuenta y datos</button>
    `;
  };

  const paint = (extraHtml = '') => {
    openModal({
      type: 'account',
      title: tab === 'profile' ? 'MI CUENTA BLUNTIFY' : 'CUENTA · BLUNTIFY',
      iconHtml: marijuanaHeart(32, 'anim-pulse'),
      accent: 'linear-gradient(90deg, #FFDCE8, #F79AC0)',
      bodyHtml: renderContent(extraHtml),
    });

    document.querySelectorAll('[data-acc-tab]').forEach((b) => {
      b.addEventListener('click', () => {
        tab = b.dataset.accTab;
        audio.playSfx('tap');
        paint();
      });
    });

    document.getElementById('acc-go-cp')?.addEventListener('click', () => openCheckpointModal());
    document.getElementById('acc-logout')?.addEventListener('click', async () => {
      await account.logout();
      audio.playSfx('minus');
      showToast('Sesión cerrada');
      renderHome();
      tab = 'login';
      paint();
    });

    document.getElementById('reg-submit')?.addEventListener('click', async () => {
      const username = document.getElementById('reg-user').value.trim();
      const email = document.getElementById('reg-email').value.trim();
      const password = document.getElementById('reg-pass').value;
      try {
        const res = await account.register({ username, email, password });
        audio.playSfx('wrapped');
        renderHome();
        const codeHtml = `
          <div class="recovery-box">
            <div style="font-family:var(--font-label);font-size:10px;">
              ${res.mode === 'server' ? '✅ REGISTRADO EN TU SERVIDOR LOCAL' : '✅ CUENTA CREADA EN ESTE DISPOSITIVO'}
            </div>
            <div style="font-size:12px;margin-top:4px;font-weight:700;">Guarda este Código de Recuperación en un lugar seguro:</div>
            <div class="recovery-code" id="rec-code-display">${escapeHtml(res.recoveryCode)}</div>
            <div class="row-2">
              <button class="px-btn cream" id="copy-rc-btn" type="button">📋 Copiar código</button>
              <button class="px-btn gold" id="dl-rc-btn" type="button">💾 Descargar ficha</button>
            </div>
          </div>
        `;
        tab = 'profile';
        paint(codeHtml);
        document.getElementById('copy-rc-btn')?.addEventListener('click', () => {
          navigator.clipboard?.writeText(res.recoveryCode).then(() => showToast('Código copiado 📋'));
        });
        document.getElementById('dl-rc-btn')?.addEventListener('click', () => {
          downloadTextFile(
            `bluntify-cuenta-${res.user.username}.json`,
            JSON.stringify({ app: 'Bluntify', user: res.user, recoveryCode: res.recoveryCode, note: 'Guarda este archivo de forma privada.' }, null, 2),
            'application/json',
          );
          showToast('Ficha descargada 💾');
        });
        showToast(`¡Bienvenido, @${res.user.username}!`);
      } catch (err) {
        showToast(err.message);
      }
    });

    document.getElementById('log-submit')?.addEventListener('click', async () => {
      const identifier = document.getElementById('log-id').value.trim();
      const password = document.getElementById('log-pass').value;
      try {
        const res = await account.login({ identifier, password });
        audio.playSfx('coin');
        renderHome();
        showToast(`Sesión iniciada: @${res.user.username}`);
        const extra = res.latestCheckpointMeta
          ? `<div class="recovery-box">
              <div style="font-size:12px;font-weight:800;">Tienes un Checkpoint guardado (${res.latestCheckpointMeta.entryCount} registros).</div>
              <button class="px-btn green full mt-8" id="login-restore-btn" type="button">↺ Restaurar último Checkpoint</button>
            </div>`
          : '';
        tab = 'profile';
        paint(extra);
        document.getElementById('login-restore-btn')?.addEventListener('click', async () => {
          try {
            const cp = await account.fetchServerCheckpoint('latest');
            if (cp?.state) {
              store.importJson(JSON.stringify(cp.state));
              audio.playSfx('wrapped');
              showToast('¡Datos restaurados desde el Checkpoint! ✨');
              closeModal();
            }
          } catch (e) {
            showToast(e.message);
          }
        });
      } catch (err) {
        showToast(err.message);
      }
    });

    document.getElementById('rec-submit')?.addEventListener('click', async () => {
      const email = document.getElementById('rec-email').value.trim();
      const recoveryCode = document.getElementById('rec-code').value.trim();
      const newPassword = document.getElementById('rec-newpass').value;
      try {
        const res = await account.recover({ email, recoveryCode, newPassword });
        audio.playSfx('wrapped');
        renderHome();
        const extra = `
          <div class="recovery-box">
            <div style="font-size:12px;font-weight:800;">🎉 ¡Cuenta recuperada!</div>
            <div style="font-size:13px;margin:4px 0;">Tu usuario es: <b>@${escapeHtml(res.user.username)}</b></div>
            ${res.newRecoveryCode ? `<div style="font-size:11px;margin-top:4px;">Nuevo código de recuperación:</div><div class="recovery-code">${escapeHtml(res.newRecoveryCode)}</div>` : ''}
            ${res.latestCheckpoint?.state ? `<button class="px-btn green full mt-8" id="rec-restore-btn" type="button">↺ Restaurar Checkpoint (${res.latestCheckpoint.entryCount} reg.)</button>` : ''}
          </div>
        `;
        tab = 'profile';
        paint(extra);
        document.getElementById('rec-restore-btn')?.addEventListener('click', () => {
          store.importJson(JSON.stringify(res.latestCheckpoint.state));
          audio.playSfx('wrapped');
          showToast('¡Checkpoint restaurado correctamente! ✨');
          closeModal();
        });
      } catch (err) {
        showToast(err.message);
      }
    });
  };

  paint();
}

async function openCheckpointModal() {
  const online = await account.checkHealth();
  const serverCps = online && account.mode === 'server' ? await account.listServerCheckpoints() : [];
  const localCps = account.listLocalCheckpoints();
  const tot = store.getTotals();
  const cur = store.settings.currency || '€';

  const bodyHtml = `
    <div class="status-pill">
      <span class="status-dot ${online ? 'online' : 'offline'}"></span>
      <span>${online && account.mode === 'server'
        ? `Listo para enviar a ${escapeHtml(account.serverUrl)}`
        : online
          ? 'Servidor detectado (inicia sesión para sincronizar)'
          : 'Sin servidor local (se guardará en dispositivo + JSON)'}</span>
    </div>

    <div class="setting-card" style="background:linear-gradient(155deg,#D5F5DE,#FFF3BE);">
      <h4>📊 Resumen actual a respaldar</h4>
      <div style="font-size:12.5px;font-weight:800;">
        ${tot.totalEntries} registros · ${tot.packs} paq · ${tot.porros} porros · ${formatMoney(tot.gastosEur + tot.porrosEur, cur)} total
      </div>
    </div>

    <div class="field">
      <label>Etiqueta opcional del Checkpoint</label>
      <input class="px-input" id="cp-label" type="text" placeholder="Ej: Antes de formatear / Fin de mes" maxlength="80" />
    </div>

    <button class="px-btn green full lg" id="cp-send-btn" type="button">
      ${online && account.mode === 'server' ? '📤 Enviar Checkpoint a mi servidor' : '💾 Guardar Checkpoint & JSON'}
    </button>
    <button class="px-btn cream full mt-8" id="cp-download-btn" type="button">⬇ Descargar copia .JSON ahora</button>

    ${serverCps.length ? `
      <div class="mt-12">
        <div class="section-title">☁ Checkpoints en tu servidor (${serverCps.length})</div>
        <div class="cp-list">
          ${serverCps.slice(0, 5).map((cp) => `
            <div class="cp-item">
              <div class="cp-meta">
                <div class="cp-title">${escapeHtml(cp.label || cp.id)}</div>
                <div class="cp-sub">${toDayKey(cp.timestamp)} ${formatTime(cp.timestamp)} · ${cp.entryCount} reg.</div>
              </div>
              <button class="quick-btn gold" type="button" data-restore-server="${escapeHtml(cp.id)}">Restaurar</button>
            </div>
          `).join('')}
        </div>
      </div>
    ` : ''}

    ${localCps.length ? `
      <div class="mt-12">
        <div class="section-title">📱 Checkpoints locales (${localCps.length})</div>
        <div class="cp-list">
          ${localCps.slice(0, 3).map((cp, i) => `
            <div class="cp-item">
              <div class="cp-meta">
                <div class="cp-title">${escapeHtml(cp.label || cp.id)}</div>
                <div class="cp-sub">${toDayKey(cp.timestamp)} ${formatTime(cp.timestamp)} · ${cp.entryCount} reg.</div>
              </div>
              <button class="quick-btn" type="button" data-restore-local="${i}">Restaurar</button>
            </div>
          `).join('')}
        </div>
      </div>
    ` : ''}

    <details class="setting-card mt-12">
      <summary style="font-family:var(--font-label);font-size:10px;cursor:pointer;">⚙ Configurar URL del servidor local</summary>
      <div class="field mt-8" style="margin-bottom:6px;">
        <label>Dirección (ej: http://192.168.1.42:8765)</label>
        <input class="px-input" id="cp-server-url" type="url" value="${escapeHtml(account.serverUrl)}" />
      </div>
      <button class="px-btn gold full" id="cp-test-url" type="button">Probar conexión</button>
    </details>
  `;

  openModal({
    type: 'checkpoint',
    title: 'CHECKPOINT & BACKUP',
    iconHtml: moneyStackIcon(32, 'anim-bob'),
    accent: 'linear-gradient(90deg, #D5F5DE, #7BD69B)',
    bodyHtml,
  });

  const exportFile = () => {
    const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
    downloadTextFile(`bluntify-checkpoint-${stamp}.json`, store.exportJson(), 'application/json');
  };

  document.getElementById('cp-send-btn').addEventListener('click', async () => {
    const label = document.getElementById('cp-label').value.trim();
    const res = await account.createCheckpoint(store.state, label);
    if (res.syncedToServer) {
      audio.playSfx('wrapped');
      showToast(`Checkpoint enviado a tu servidor (${res.serverCheckpoint.entryCount} reg.) ✅`);
      openCheckpointModal();
    } else {
      exportFile();
      audio.playSfx('pack');
      showToast(res.serverError
        ? `Local guardado + JSON descargado (${res.serverError})`
        : 'Checkpoint local guardado y JSON descargado 💾');
      openCheckpointModal();
    }
  });

  document.getElementById('cp-download-btn').addEventListener('click', () => {
    exportFile();
    audio.playSfx('pack');
    showToast('Copia .JSON descargada 💾');
  });

  document.querySelectorAll('[data-restore-server]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        const cp = await account.fetchServerCheckpoint(btn.dataset.restoreServer);
        if (cp?.state && confirm(`¿Restaurar "${cp.label}" (${cp.entryCount} registros)? Se reemplazarán los datos actuales en pantalla.`)) {
          store.importJson(JSON.stringify(cp.state));
          audio.playSfx('wrapped');
          showToast('Checkpoint restaurado desde tu servidor ✨');
          closeModal();
        }
      } catch (err) {
        showToast(err.message);
      }
    });
  });

  document.querySelectorAll('[data-restore-local]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const cp = localCps[Number(btn.dataset.restoreLocal)];
      if (cp?.state && confirm(`¿Restaurar "${cp.label}" (${cp.entryCount} registros)?`)) {
        store.importJson(JSON.stringify(cp.state));
        audio.playSfx('wrapped');
        showToast('Checkpoint local restaurado ✨');
        closeModal();
      }
    });
  });

  document.getElementById('cp-test-url').addEventListener('click', async () => {
    const val = document.getElementById('cp-server-url').value.trim();
    account.setServerUrl(val);
    const ok = await account.checkHealth();
    showToast(ok ? '🟢 ¡Servidor conectado!' : '🟠 No se pudo conectar a esa URL');
    openCheckpointModal();
  });
}

/* ==========================================================
   HELPERS (Sprites, Titles, Badges, Bursts, Toasts)
   ========================================================== */
function getMostRecentBrandId() {
  for (let i = store.state.entries.length - 1; i >= 0; i--) {
    const e = store.state.entries[i];
    if (e.type === 'tabaco' && e.brandId) return e.brandId;
  }
  return 'marlboro-red';
}

function getEntrySprite(e, size = 24) {
  switch (e.type) {
    case 'tabaco': return tobaccoPack(e.brandId || 'custom', size);
    case 'gastos': return moneyStackIcon(size);
    case 'regalados': return cigarroRegalado(size);
    case 'papelas': return papelasBooklet(size);
    case 'porros': return porroFumado(size);
    case 'porros_eur': return goldenBlunt(size);
    case 'mechero_robado': return lighterIcon('robados', size);
    case 'mechero_perdido': return lighterIcon('perdidos', size);
    case 'especial': {
      const v = store.state.customVices.find((x) => x.id === e.viceId);
      return customIcon(v?.icon || 'heart-leaf', size);
    }
    case 'nota':
    default: return papelasBooklet(size);
  }
}

function getEntryTitle(e) {
  switch (e.type) {
    case 'tabaco': return `Paquete: ${e.brandName || 'Tabaco'}`;
    case 'gastos': return 'Gasto en tabaco';
    case 'regalados': return e.qty < 0 ? 'Cigarro regalado (ajuste)' : 'Cigarro regalado';
    case 'papelas': return `Papelas (${e.subtype || 'Libro'})`;
    case 'porros': return `Porro (${e.subtype || 'Chill'})`;
    case 'porros_eur': return 'Dinero en porros';
    case 'mechero_robado': return 'Mechero robado';
    case 'mechero_perdido': return 'Mechero perdido';
    case 'especial': return e.viceName || 'Especial';
    case 'nota': return 'Nota libre';
    default: return e.type;
  }
}

function getEntryBadge(e, cur) {
  if (e.type === 'gastos' || e.type === 'porros_eur') return formatMoney(e.amountEur, cur);
  if (e.type === 'especial') {
    if (e.amountEur > 0 && e.qty === 0) return formatMoney(e.amountEur, cur);
    if (e.qty !== 0) return `${e.qty > 0 ? '+' : ''}${e.qty}`;
    return 'NOTA';
  }
  if (e.type === 'nota') return 'BLOG';
  if (e.type === 'tabaco') return `+${e.qty} paq`;
  return `${e.qty > 0 ? '+' : ''}${e.qty}`;
}

function parseEuro(raw) {
  return Number(String(raw || '').replace(',', '.')) || 0;
}

function showToast(msg) {
  const c = document.getElementById('toast-container');
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  c.appendChild(el);
  setTimeout(() => el.remove(), 2500);
}

function spawnBurst(anchorEl, text) {
  if (!anchorEl || store.settings.reducedMotion) return;
  const r = anchorEl.getBoundingClientRect();
  for (let i = 0; i < 3; i++) {
    const el = document.createElement('span');
    el.className = 'burst-particle';
    el.textContent = i === 0 ? text : ['✦', '★', '♪'][i];
    el.style.left = `${r.left + r.width / 2}px`;
    el.style.top = `${r.top + r.height / 2}px`;
    el.style.setProperty('--bx', `${(i - 1) * 34 + (Math.random() * 14 - 7)}px`);
    el.style.setProperty('--by', `${-42 - Math.random() * 28}px`);
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 900);
  }
}

function vibrate(ms = 16) {
  try {
    navigator.vibrate?.(ms);
  } catch {}
}

init();
