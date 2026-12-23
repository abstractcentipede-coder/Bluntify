/* ==========================================================
   BLUNTIFY — Local Data Store, Chronology & Wrapped Engine
   100% persistent offline storage + full-year analytics
   ========================================================== */

import { SPAIN_BRANDS, getBrandById } from './sprites.js';

const STORAGE_KEY = 'bluntify_data_v1';

export const MONTHS_ES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];
export const MONTHS_SHORT_ES = [
  'Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun',
  'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic',
];

export const VICE_COLORS = [
  { id: 'rose',   label: 'Rosa Hippie',    bg: 'linear-gradient(155deg, #FFDCE8 0%, #F49EC0 100%)', hex: '#E86A98' },
  { id: 'sage',   label: 'Salvia Solar',   bg: 'linear-gradient(155deg, #DCF6DC 0%, #8FD69E 100%)', hex: '#48A868' },
  { id: 'amber',  label: 'Ámbar Dorado',   bg: 'linear-gradient(155deg, #FFF3BE 0%, #F6C85A 100%)', hex: '#E3A21E' },
  { id: 'coral',  label: 'Coral Atardecer',bg: 'linear-gradient(155deg, #FFE0D2 0%, #FA9E78 100%)', hex: '#E86B46' },
  { id: 'plum',   label: 'Ciruela Mística',bg: 'linear-gradient(155deg, #EDDDF7 0%, #C49EE3 100%)', hex: '#9462C2' },
  { id: 'teal',   label: 'Turquesa Oasis', bg: 'linear-gradient(155deg, #D2F4F2 0%, #7BCAC4 100%)', hex: '#349C94' },
];

export const CATEGORY_META = {
  tabaco:           { label: 'Paquete de Tabaco', short: 'Tabaco',    color: '#E05843', chip: 'tabaco' },
  gastos:           { label: 'Gastos (Tabaco)',   short: 'Gastos €',  color: '#DF941A', chip: 'gastos' },
  regalados:        { label: 'Cigarros Regalados',short: 'Regalados', color: '#EA7A47', chip: 'regalados' },
  papelas:          { label: 'Papelas de Fumar',  short: 'Papelas',   color: '#73A05A', chip: 'papelas' },
  porros:           { label: 'Porros Fumados',    short: 'Porros',    color: '#2F9C62', chip: 'porros' },
  porros_eur:       { label: 'Dinero en Porros',  short: '€ Porros',  color: '#C88C10', chip: 'porros_eur' },
  mechero_robado:   { label: 'Mecheros Robados',  short: 'Robados',   color: '#C83E6B', chip: 'mecheros' },
  mechero_perdido:  { label: 'Mecheros Perdidos', short: 'Perdidos',  color: '#8A6B52', chip: 'mecheros' },
  especial:         { label: 'Especial',          short: 'Especial',  color: '#D64E83', chip: 'especial' },
  nota:             { label: 'Nota Libre',        short: 'Notas',     color: '#7E57C2', chip: 'nota' },
};

const DEFAULT_STATE = {
  version: 1,
  entries: [],
  customVices: [],
  settings: {
    theme: 'sunset',
    currency: '€',
    cigsPerPack: 20,
    trackId: 'sunset',
    volume: 0.28,
    sfxEnabled: true,
    reducedMotion: false,
  },
};

function makeId(prefix = 'e') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

class BluntifyStore {
  constructor() {
    this.state = this.load();
    this.listeners = new Set();
  }

  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return deepClone(DEFAULT_STATE);
      const parsed = JSON.parse(raw);
      return {
        version: 1,
        entries: Array.isArray(parsed.entries) ? parsed.entries : [],
        customVices: Array.isArray(parsed.customVices) ? parsed.customVices : [],
        settings: { ...DEFAULT_STATE.settings, ...(parsed.settings || {}) },
      };
    } catch {
      return deepClone(DEFAULT_STATE);
    }
  }

  save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch (err) {
      console.warn('No se pudo guardar en localStorage:', err);
    }
    this.listeners.forEach((fn) => fn(this.state));
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  get settings() {
    return this.state.settings;
  }

  updateSettings(patch) {
    this.state.settings = { ...this.state.settings, ...patch };
    this.save();
  }

  addEntry(entry) {
    const clean = {
      id: makeId('log'),
      timestamp: entry.timestamp || new Date().toISOString(),
      type: entry.type,
      qty: Number(entry.qty ?? 0),
      amountEur: Number(entry.amountEur ?? 0),
      brandId: entry.brandId || null,
      brandName: entry.brandName || null,
      subtype: entry.subtype || null,
      viceId: entry.viceId || null,
      viceName: entry.viceName || null,
      note: (entry.note || '').trim(),
      linkedId: entry.linkedId || null,
    };
    this.state.entries.push(clean);
    this.save();
    return clean;
  }

  updateEntryNote(id, newNote) {
    const item = this.state.entries.find((e) => e.id === id);
    if (!item) return false;
    item.note = (newNote || '').trim();
    this.save();
    return true;
  }

  deleteEntry(id) {
    const idx = this.state.entries.findIndex((e) => e.id === id);
    if (idx === -1) return false;
    this.state.entries.splice(idx, 1);
    this.save();
    return true;
  }

  /* ---- Custom Vices (ESPECIALES) ---- */
  addVice({ name, icon = 'heart-leaf', color = 'rose', mode = 'mixed' }) {
    const vice = {
      id: makeId('v'),
      name: (name || 'Nuevo vicio').trim().slice(0, 40),
      icon,
      color,
      mode, // 'counter' | 'money' | 'mixed'
      createdAt: new Date().toISOString(),
    };
    this.state.customVices.push(vice);
    this.addEntry({
      type: 'especial',
      qty: 0,
      amountEur: 0,
      viceId: vice.id,
      viceName: vice.name,
      note: `Nuevo canal especial creado: "${vice.name}"`,
    });
    return vice;
  }

  deleteVice(viceId) {
    this.state.customVices = this.state.customVices.filter((v) => v.id !== viceId);
    this.save();
  }

  getViceStats(viceId, year = null) {
    let count = 0;
    let totalEur = 0;
    let logs = 0;
    for (const e of this.state.entries) {
      if (e.type !== 'especial' || e.viceId !== viceId) continue;
      if (year !== null && new Date(e.timestamp).getFullYear() !== year) continue;
      count += e.qty || 0;
      totalEur += e.amountEur || 0;
      logs += 1;
    }
    return {
      count: Math.max(0, count),
      totalEur: Math.max(0, round2(totalEur)),
      logs,
    };
  }

  /* ---- Core Totals (All-time or Filtered by Year) ---- */
  getTotals(year = null) {
    const entries = year === null
      ? this.state.entries
      : this.state.entries.filter((e) => new Date(e.timestamp).getFullYear() === year);

    const t = {
      packs: 0,
      gastosEur: 0,
      regalados: 0,
      papelas: 0,
      porros: 0,
      porrosEur: 0,
      robados: 0,
      perdidos: 0,
      especialLogs: 0,
      especialEur: 0,
      notas: 0,
      totalEntries: entries.length,
      byBrand: {},
    };

    for (const e of entries) {
      switch (e.type) {
        case 'tabaco': {
          t.packs += e.qty || 0;
          const bName = e.brandName || getBrandById(e.brandId).name;
          t.byBrand[bName] = (t.byBrand[bName] || 0) + (e.qty || 0);
          break;
        }
        case 'gastos':
          t.gastosEur += e.amountEur || 0;
          break;
        case 'regalados':
          t.regalados += e.qty || 0;
          break;
        case 'papelas':
          t.papelas += e.qty || 0;
          break;
        case 'porros':
          t.porros += e.qty || 0;
          break;
        case 'porros_eur':
          t.porrosEur += e.amountEur || 0;
          break;
        case 'mechero_robado':
          t.robados += e.qty || 0;
          break;
        case 'mechero_perdido':
          t.perdidos += e.qty || 0;
          break;
        case 'especial':
          t.especialLogs += e.qty ? 1 : 0;
          t.especialEur += e.amountEur || 0;
          break;
        case 'nota':
          t.notas += 1;
          break;
      }
    }

    t.packs = Math.max(0, t.packs);
    t.gastosEur = Math.max(0, round2(t.gastosEur));
    t.regalados = Math.max(0, t.regalados);
    t.papelas = Math.max(0, t.papelas);
    t.porros = Math.max(0, t.porros);
    t.porrosEur = Math.max(0, round2(t.porrosEur));
    t.robados = Math.max(0, t.robados);
    t.perdidos = Math.max(0, t.perdidos);
    t.especialEur = Math.max(0, round2(t.especialEur));
    t.estimatedCigs = t.packs * (Number(this.state.settings.cigsPerPack) || 20);
    return t;
  }

  getTodaySummary() {
    const todayKey = toDayKey(new Date().toISOString());
    let logs = 0;
    let spent = 0;
    let porros = 0;
    for (const e of this.state.entries) {
      if (toDayKey(e.timestamp) !== todayKey) continue;
      logs += 1;
      if (e.type === 'gastos' || e.type === 'porros_eur' || (e.type === 'especial' && e.amountEur > 0)) {
        spent += e.amountEur || 0;
      }
      if (e.type === 'porros') porros += e.qty || 0;
    }
    return { logs, spent: round2(spent), porros: Math.max(0, porros) };
  }

  getRpgRank() {
    const total = this.state.entries.length;
    const ranks = [
      'Nómada Novato',
      'Aprendiz del Alba',
      'Bardo de la Esquina',
      'Alquimista Solar',
      'Guardián del Mechero',
      'Chamán del Atardecer',
      'Sabio Psicodélico',
      'Leyenda Bluntify',
    ];
    const level = Math.floor(total / 10) + 1;
    const xp = (total % 10) * 10;
    const title = ranks[Math.min(ranks.length - 1, level - 1)];
    return { level, xp, title, total };
  }

  getAvailableYears() {
    const set = new Set([new Date().getFullYear()]);
    for (const e of this.state.entries) {
      const y = new Date(e.timestamp).getFullYear();
      if (!Number.isNaN(y)) set.add(y);
    }
    return Array.from(set).sort((a, b) => b - a);
  }

  /* ---- Full Spotify-Wrapped Yearly Report ---- */
  getYearlyReport(year) {
    const entries = this.state.entries.filter((e) => new Date(e.timestamp).getFullYear() === year);
    const totals = this.getTotals(year);

    const monthly = {
      tabaco:          new Array(12).fill(0),
      gastosEur:       new Array(12).fill(0),
      regalados:       new Array(12).fill(0),
      papelas:         new Array(12).fill(0),
      porros:          new Array(12).fill(0),
      porrosEur:       new Array(12).fill(0),
      robados:         new Array(12).fill(0),
      perdidos:        new Array(12).fill(0),
      totalEntries:    new Array(12).fill(0),
    };

    const brandStats = {}; // brandName -> { brandId, count }
    const viceMonthly = {}; // viceId -> { name, icon, color, count[12], eur[12], totalCount, totalEur }
    const daySet = new Set();

    for (const v of this.state.customVices) {
      viceMonthly[v.id] = {
        id: v.id,
        name: v.name,
        icon: v.icon,
        color: v.color,
        count: new Array(12).fill(0),
        eur: new Array(12).fill(0),
        totalCount: 0,
        totalEur: 0,
      };
    }

    for (const e of entries) {
      const d = new Date(e.timestamp);
      const m = d.getMonth();
      daySet.add(toDayKey(e.timestamp));
      monthly.totalEntries[m] += 1;

      switch (e.type) {
        case 'tabaco': {
          monthly.tabaco[m] += e.qty || 0;
          const bName = e.brandName || getBrandById(e.brandId).name;
          if (!brandStats[bName]) brandStats[bName] = { brandId: e.brandId || 'custom', brandName: bName, count: 0 };
          brandStats[bName].count += e.qty || 0;
          break;
        }
        case 'gastos':
          monthly.gastosEur[m] = round2(monthly.gastosEur[m] + (e.amountEur || 0));
          break;
        case 'regalados':
          monthly.regalados[m] += e.qty || 0;
          break;
        case 'papelas':
          monthly.papelas[m] += e.qty || 0;
          break;
        case 'porros':
          monthly.porros[m] += e.qty || 0;
          break;
        case 'porros_eur':
          monthly.porrosEur[m] = round2(monthly.porrosEur[m] + (e.amountEur || 0));
          break;
        case 'mechero_robado':
          monthly.robados[m] += e.qty || 0;
          break;
        case 'mechero_perdido':
          monthly.perdidos[m] += e.qty || 0;
          break;
        case 'especial': {
          const vid = e.viceId || 'deleted';
          if (!viceMonthly[vid]) {
            viceMonthly[vid] = {
              id: vid,
              name: e.viceName || 'Especial',
              icon: 'heart-leaf',
              color: 'rose',
              count: new Array(12).fill(0),
              eur: new Array(12).fill(0),
              totalCount: 0,
              totalEur: 0,
            };
          }
          viceMonthly[vid].count[m] += e.qty || 0;
          viceMonthly[vid].eur[m] = round2(viceMonthly[vid].eur[m] + (e.amountEur || 0));
          viceMonthly[vid].totalCount += e.qty || 0;
          viceMonthly[vid].totalEur = round2(viceMonthly[vid].totalEur + (e.amountEur || 0));
          break;
        }
      }
    }

    // Clamp monthly non-negative
    Object.keys(monthly).forEach((k) => {
      monthly[k] = monthly[k].map((v) => Math.max(0, round2(v)));
    });

    // Compute longest streak of logged days
    const sortedDays = Array.from(daySet).sort();
    let longestStreak = 0;
    let curStreak = 0;
    let prevDate = null;
    for (const dk of sortedDays) {
      const cur = new Date(`${dk}T12:00:00`);
      if (prevDate && Math.round((cur - prevDate) / 86400000) === 1) {
        curStreak += 1;
      } else {
        curStreak = 1;
      }
      if (curStreak > longestStreak) longestStreak = curStreak;
      prevDate = cur;
    }

    const peakOf = (arr) => {
      let maxVal = 0;
      let maxIdx = -1;
      for (let i = 0; i < arr.length; i++) {
        if (arr[i] > maxVal) { maxVal = arr[i]; maxIdx = i; }
      }
      return { monthIdx: maxIdx, monthName: maxIdx >= 0 ? MONTHS_ES[maxIdx] : '—', value: maxVal };
    };

    const topBrands = Object.values(brandStats)
      .filter((b) => b.count > 0)
      .sort((a, b) => b.count - a.count);

    const vicesList = Object.values(viceMonthly)
      .map((v) => ({
        ...v,
        totalCount: Math.max(0, v.totalCount),
        totalEur: Math.max(0, v.totalEur),
        peakCount: peakOf(v.count.map((x) => Math.max(0, x))),
        peakEur: peakOf(v.eur.map((x) => Math.max(0, x))),
      }))
      .sort((a, b) => (b.totalCount + b.totalEur) - (a.totalCount + a.totalEur));

    // Fun Hippie RPG Persona Badge based on year stats
    let persona = { title: 'Alma Serena', desc: 'Tu año apenas empieza. Cada calada y cada moneda escribirá tu leyenda.' };
    if (totals.porros >= 120) persona = { title: 'Chamán de las Nubes', desc: 'Dominas el arte del atardecer con tranquilidad psicodélica.' };
    else if (totals.regalados >= 30) persona = { title: 'Santo Patrón del Cigarro', desc: 'Siempre tienes uno para compartir. Generosidad nivel 99.' };
    else if (totals.robados + totals.perdidos >= 15) persona = { title: 'Agujero Negro de Mecheros', desc: 'Los mecheros entran en tu órbita y desaparecen en otra dimensión.' };
    else if (totals.gastosEur + totals.porrosEur >= 300) persona = { title: 'Magnate del Estanco', desc: 'Tu horda de billetes en píxeles merece su propio museo.' };
    else if (totals.totalEntries >= 20) persona = { title: 'Cronista Hippie', desc: 'Tu bitácora detallada es digna de un pergamino RPG legendario.' };

    return {
      year,
      totals,
      activeDays: daySet.size,
      longestStreak,
      monthly,
      topBrands,
      vicesList,
      persona,
      peaks: {
        tabaco:    peakOf(monthly.tabaco),
        gastosEur: peakOf(monthly.gastosEur),
        regalados: peakOf(monthly.regalados),
        papelas:   peakOf(monthly.papelas),
        porros:    peakOf(monthly.porros),
        porrosEur: peakOf(monthly.porrosEur),
        robados:   peakOf(monthly.robados),
        perdidos:  peakOf(monthly.perdidos),
      },
    };
  }

  /* ---- Export / Import JSON ---- */
  exportJson() {
    return JSON.stringify(this.state, null, 2);
  }

  importJson(jsonStr) {
    const parsed = JSON.parse(jsonStr);
    if (!parsed || !Array.isArray(parsed.entries)) {
      throw new Error('Formato de copia no válido.');
    }
    this.state = {
      version: 1,
      entries: parsed.entries,
      customVices: Array.isArray(parsed.customVices) ? parsed.customVices : [],
      settings: { ...DEFAULT_STATE.settings, ...(parsed.settings || {}) },
    };
    this.save();
  }

  resetAll() {
    const keptSettings = { ...this.state.settings };
    this.state = {
      version: 1,
      entries: [],
      customVices: [],
      settings: keptSettings,
    };
    this.save();
  }

  /* ---- Optional Demo Data for Instant Preview of Wrapped & Hoard ---- */
  loadDemoData(year = new Date().getFullYear()) {
    const demoEntries = [];
    const brands = [
      { id: 'marlboro-red', name: 'Marlboro Red', p: 5.85 },
      { id: 'camel-yellow', name: 'Camel Yellow', p: 5.55 },
      { id: 'lucky-strike', name: 'Lucky Strike', p: 5.40 },
      { id: 'fortuna',      name: 'Fortuna',      p: 5.20 },
      { id: 'ducados',      name: 'Ducados',      p: 5.10 },
      { id: 'pueblo',       name: 'Pueblo',       p: 6.10 },
    ];
    const rand = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

    const cafeVice = {
      id: 'v_demo_cafe',
      name: 'Cafés de Terraza',
      icon: 'coffee',
      color: 'amber',
      mode: 'mixed',
      createdAt: `${year}-01-05T10:15:00.000Z`,
    };
    const setaVice = {
      id: 'v_demo_vinilo',
      name: 'Discos / Vinilos',
      icon: 'vinyl',
      color: 'plum',
      mode: 'mixed',
      createdAt: `${year}-02-11T18:30:00.000Z`,
    };
    this.state.customVices = [cafeVice, setaVice];

    const now = new Date();
    const maxMonth = year === now.getFullYear() ? now.getMonth() : 11;

    for (let m = 0; m <= maxMonth; m++) {
      // Peak summer vibes in July/August (or latest months if early year)
      const summerBoost = (m === 6 || m === 7 || m === maxMonth) ? 2 : 1;
      const packsCount = rand(2, 4) * summerBoost;
      for (let i = 0; i < packsCount; i++) {
        const b = i === 0 ? brands[0] : brands[rand(0, brands.length - 1)];
        const day = rand(1, 27);
        const ts = new Date(year, m, day, rand(10, 21), rand(0, 59), rand(0, 59)).toISOString();
        demoEntries.push({
          id: makeId('d'), timestamp: ts, type: 'tabaco',
          qty: 1, amountEur: 0, brandId: b.id, brandName: b.name,
          subtype: null, viceId: null, viceName: null,
          note: i === 0 ? 'Estanco del barrio' : '',
        });
        demoEntries.push({
          id: makeId('d'), timestamp: ts, type: 'gastos',
          qty: 0, amountEur: b.p, brandId: b.id, brandName: b.name,
          subtype: null, viceId: null, viceName: null,
          note: `Paquete: ${b.name} x1`,
        });
      }

      const giveCount = rand(1, 4) + (m === 9 ? 5 : 0);
      for (let i = 0; i < giveCount; i++) {
        demoEntries.push({
          id: makeId('d'),
          timestamp: new Date(year, m, rand(1, 27), rand(12, 23), rand(0, 59)).toISOString(),
          type: 'regalados', qty: 1, amountEur: 0, brandId: null, brandName: null,
          subtype: null, viceId: null, viceName: null,
          note: ['A Marcos en la plaza', 'Después del concierto', 'A Laura'][rand(0, 2)],
        });
      }

      const papCount = rand(1, 2) + (m === 4 ? 3 : 0);
      for (let i = 0; i < papCount; i++) {
        demoEntries.push({
          id: makeId('d'),
          timestamp: new Date(year, m, rand(1, 27), rand(11, 20), rand(0, 59)).toISOString(),
          type: 'papelas', qty: 1, amountEur: 1.5, brandId: null, brandName: null,
          subtype: ['King Size Slim', '1¼ Clásico', 'Sin blanquear'][rand(0, 2)],
          viceId: null, viceName: null,
          note: 'OCB / RAW de repuesto',
        });
      }

      const jCount = rand(3, 7) + (m === 6 ? 8 : 0);
      for (let i = 0; i < jCount; i++) {
        demoEntries.push({
          id: makeId('d'),
          timestamp: new Date(year, m, rand(1, 27), rand(17, 23), rand(0, 59)).toISOString(),
          type: 'porros', qty: 1, amountEur: 0, brandId: null, brandName: null,
          subtype: ['Verde', 'Hachís', 'Blunt', 'Mix'][rand(0, 3)],
          viceId: null, viceName: null,
          note: ['Atardecer en la azotea', 'Paseo chill', 'Sesión vinilos', ''][rand(0, 3)],
        });
      }

      const peCount = rand(1, 2);
      for (let i = 0; i < peCount; i++) {
        const eur = [10, 15, 20, 30][rand(0, 3)];
        demoEntries.push({
          id: makeId('d'),
          timestamp: new Date(year, m, rand(1, 27), rand(15, 22), rand(0, 59)).toISOString(),
          type: 'porros_eur', qty: 0, amountEur: eur, brandId: null, brandName: null,
          subtype: null, viceId: null, viceName: null,
          note: `${eur >= 20 ? 'Aporte grupal' : 'Detalle del mes'}`,
        });
      }

      if (rand(0, 1) === 1 || m === 7) {
        demoEntries.push({
          id: makeId('d'),
          timestamp: new Date(year, m, rand(1, 27), rand(20, 23), rand(0, 59)).toISOString(),
          type: 'mechero_robado', qty: 1, amountEur: 0, brandId: null, brandName: null,
          subtype: null, viceId: null, viceName: null,
          note: 'Desapareció en la sobremesa',
        });
      }
      if (rand(0, 1) === 1 || m === 3) {
        demoEntries.push({
          id: makeId('d'),
          timestamp: new Date(year, m, rand(1, 27), rand(14, 22), rand(0, 59)).toISOString(),
          type: 'mechero_perdido', qty: 1, amountEur: 0, brandId: null, brandName: null,
          subtype: null, viceId: null, viceName: null,
          note: 'Se quedó olvidado en el sofá',
        });
      }

      // Custom vices
      for (let i = 0; i < rand(2, 4); i++) {
        demoEntries.push({
          id: makeId('d'),
          timestamp: new Date(year, m, rand(1, 27), rand(9, 13), rand(0, 59)).toISOString(),
          type: 'especial', qty: 1, amountEur: 1.8, brandId: null, brandName: null,
          subtype: null, viceId: cafeVice.id, viceName: cafeVice.name,
          note: 'Cortado al sol',
        });
      }
      if (m % 2 === 0) {
        demoEntries.push({
          id: makeId('d'),
          timestamp: new Date(year, m, rand(1, 25), rand(17, 20), rand(0, 59)).toISOString(),
          type: 'especial', qty: 1, amountEur: 24, brandId: null, brandName: null,
          subtype: null, viceId: setaVice.id, viceName: setaVice.name,
          note: 'Edición vintage de mercadillo',
        });
      }
    }

    this.state.entries = demoEntries.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
    this.save();
  }
}

export function round2(n) {
  return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
}

export function formatMoney(amount, currency = '€') {
  const num = Number(amount || 0);
  return `${num.toFixed(2).replace('.', ',')} ${currency}`;
}

export function toDayKey(iso) {
  const d = new Date(iso);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function formatTime(iso) {
  const d = new Date(iso);
  return d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

export function formatDayLabel(dayKey) {
  const d = new Date(`${dayKey}T12:00:00`);
  return d.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

export const store = new BluntifyStore();
export { SPAIN_BRANDS };
