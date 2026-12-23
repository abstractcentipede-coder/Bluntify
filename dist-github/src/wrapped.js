/* ==========================================================
   BLUNTIFY — Yearly "Spotify Wrapped" Story & Collapsible Sheet
   Interactive story slides + 12-month peak chart + sheet table
   ========================================================== */

import {
  MONTHS_ES, MONTHS_SHORT_ES, formatMoney, store,
} from './store.js';
import {
  trophyIcon, tobaccoPack, goldenBlunt, porroFumado,
  marijuanaHeart, lighterIcon, drawHoardCanvas, customIcon,
} from './sprites.js';
import { audio } from './audio.js';

const SLIDE_GRADIENTS = [
  'linear-gradient(155deg, #FFBE4F 0%, #F07B4E 55%, #C8466E 100%)',
  'linear-gradient(155deg, #FFD88A 0%, #F0805A 60%, #A93832 100%)',
  'linear-gradient(155deg, #FFE27A 0%, #D99524 60%, #5B341F 100%)',
  'linear-gradient(155deg, #B5F0B8 0%, #44B274 58%, #215F44 100%)',
  'linear-gradient(155deg, #FFC9DC 0%, #D95782 60%, #642646 100%)',
  'linear-gradient(155deg, #FFE4B5 0%, #C884C4 56%, #5B3B82 100%)',
  'linear-gradient(155deg, #FFDF73 0%, #F58F49 52%, #E0506B 100%)',
];

const METRIC_OPTIONS = [
  { key: 'tabaco',    label: 'Paquetes de Tabaco', unit: 'paq', isMoney: false },
  { key: 'gastosEur', label: 'Gastos en Tabaco',   unit: '€',   isMoney: true },
  { key: 'regalados', label: 'Cigarros Regalados', unit: 'cig', isMoney: false },
  { key: 'papelas',   label: 'Papelas Compradas',  unit: 'lib', isMoney: false },
  { key: 'porros',    label: 'Porros Fumados',     unit: 'por', isMoney: false },
  { key: 'porrosEur', label: 'Dinero en Porros',   unit: '€',   isMoney: true },
  { key: 'robados',   label: 'Mecheros Robados',   unit: 'u',   isMoney: false },
  { key: 'perdidos',  label: 'Mecheros Perdidos',  unit: 'u',   isMoney: false },
];

export class WrappedController {
  constructor(rootEl, { onToast, onLoadDemo }) {
    this.root = rootEl;
    this.onToast = onToast;
    this.onLoadDemo = onLoadDemo;
    this.selectedYear = new Date().getFullYear();
    this.slideIdx = 0;
    this.selectedMetric = 'porros';
    this.openAccordions = new Set(['chart12']);
    this.autoTimer = null;
    this.playing = false;
  }

  destroy() {
    this.stopAuto();
  }

  stopAuto() {
    if (this.autoTimer) {
      clearInterval(this.autoTimer);
      this.autoTimer = null;
    }
    this.playing = false;
  }

  render() {
    const years = store.getAvailableYears();
    if (!years.includes(this.selectedYear)) this.selectedYear = years[0];
    const report = store.getYearlyReport(this.selectedYear);
    const cur = store.settings.currency || '€';

    if (report.totals.totalEntries === 0) {
      this.root.innerHTML = `
        <div class="wrapped-toolbar">
          <h2 class="section-title">${trophyIcon(20)} WRAPPED ${this.selectedYear}</h2>
          <select class="px-select" id="w-year-sel" style="width:auto;padding:6px 10px;font-size:12px;">
            ${years.map((y) => `<option value="${y}" ${y === this.selectedYear ? 'selected' : ''}>${y}</option>`).join('')}
          </select>
        </div>
        <div class="empty-card" style="padding:26px 18px;">
          <div class="anim-float" style="display:inline-block;margin-bottom:10px;">${trophyIcon(60)}</div>
          <h3 style="font-family:var(--font-pixel);font-size:12px;margin:0 0 8px;">Tu cápsula ${this.selectedYear} espera</h3>
          <p style="margin:0 0 14px;">Registra paquetes, gastos, porros, mecheros o vicios especiales para desbloquear tu resumen estilo Spotify Wrapped y los gráficos mensuales plegables.</p>
          <button class="px-btn gold full" id="w-demo-btn">✨ Cargar año demo para previsualizar</button>
        </div>
      `;
      this.root.querySelector('#w-year-sel')?.addEventListener('change', (e) => {
        this.selectedYear = Number(e.target.value);
        this.render();
      });
      this.root.querySelector('#w-demo-btn')?.addEventListener('click', () => {
        audio.playSfx('wrapped');
        this.onLoadDemo(this.selectedYear);
      });
      return;
    }

    const slides = this.buildSlides(report, cur);
    this.slideIdx = Math.max(0, Math.min(slides.length - 1, this.slideIdx));
    const currentSlide = slides[this.slideIdx];

    this.root.innerHTML = `
      <div class="wrapped-toolbar">
        <h2 class="section-title">${trophyIcon(20)} WRAPPED ${this.selectedYear}</h2>
        <div style="display:flex;gap:6px;align-items:center;">
          <button class="px-btn" id="w-auto-btn" style="padding:6px 9px;font-size:9.5px;">${this.playing ? '⏸ Pausa' : '▶ Auto'}</button>
          <select class="px-select" id="w-year-sel" style="width:auto;padding:6px 10px;font-size:12px;">
            ${years.map((y) => `<option value="${y}" ${y === this.selectedYear ? 'selected' : ''}>${y}</option>`).join('')}
          </select>
        </div>
      </div>

      <div class="wrapped-card-wrap" style="background:${SLIDE_GRADIENTS[this.slideIdx % SLIDE_GRADIENTS.length]};">
        <div class="w-progress">
          ${slides.map((_, i) => `<span class="w-seg ${i < this.slideIdx ? 'done' : i === this.slideIdx ? 'active' : ''}"><i></i></span>`).join('')}
        </div>
        <div class="w-slide ${currentSlide.dark ? 'dark-text' : 'light-text'}">
          ${currentSlide.html}
        </div>
        <div class="w-nav">
          <button class="px-btn cream" id="w-prev" ${this.slideIdx === 0 ? 'disabled style="opacity:0.45;"' : ''}>◀ Ant.</button>
          <span style="font-family:var(--font-pixel);font-size:9px;background:rgba(255,249,238,0.88);border:2px solid var(--ink);padding:5px 8px;border-radius:8px;color:var(--ink);">
            ${this.slideIdx + 1} / ${slides.length}
          </span>
          <button class="px-btn gold" id="w-next">${this.slideIdx === slides.length - 1 ? '↻ Inicio' : 'Sig. ▶'}</button>
        </div>
      </div>

      ${this.renderChartAccordion(report, cur)}
      ${this.renderSheetTableAccordion(report, cur)}
      ${this.renderVicesAccordion(report, cur)}

      <div class="row-2 mt-8">
        <button class="px-btn cream" id="w-copy-summary">📋 Copiar resumen</button>
        <button class="px-btn gold" id="w-export-json">💾 Exportar JSON</button>
      </div>
    `;

    // Render mini hoard canvas inside slide 2 if active
    const wHoard = this.root.querySelector('#w-hoard-canvas');
    if (wHoard) {
      drawHoardCanvas(wHoard, report.totals.gastosEur, { time: 0.7 });
    }

    this.bindEvents(report, slides.length, cur);
  }

  buildSlides(report, cur) {
    const t = report.totals;
    const topBrand = report.topBrands[0];
    const maxBrandCount = topBrand ? topBrand.count : 1;

    const slide1 = {
      dark: false,
      html: `
        <span class="w-kicker">CÁPSULA ANUAL · BLUNTIFY</span>
        <div class="w-sprite-hero anim-float">${trophyIcon(68)}</div>
        <div class="w-big-num">${report.year}</div>
        <h3 class="w-title">${escapeHtml(report.persona.title)}</h3>
        <p class="w-desc">${escapeHtml(report.persona.desc)}</p>
        <div class="w-peak-grid">
          <div class="w-peak-pill">
            <div class="pk-cat">Registros</div>
            <div class="pk-mo">${t.totalEntries}</div>
            <div class="pk-val">en ${report.activeDays} ${report.activeDays === 1 ? 'día' : 'días'}</div>
          </div>
          <div class="w-peak-pill">
            <div class="pk-cat">Racha Máx.</div>
            <div class="pk-mo">${report.longestStreak} ${report.longestStreak === 1 ? 'día' : 'días'}</div>
            <div class="pk-val">${report.longestStreak === 1 ? 'seguido' : 'seguidos'}</div>
          </div>
        </div>
      `,
    };

    const slide2 = {
      dark: true,
      html: `
        <span class="w-kicker">PAQUETES & MARCA REINA</span>
        <div class="w-sprite-hero anim-bob">${tobaccoPack(topBrand?.brandId || 'custom', 62)}</div>
        <div class="w-big-num">${t.packs} paq</div>
        <p class="w-desc">~<strong>${t.estimatedCigs}</strong> cigarrillos estimados · Marca #1: <strong>${topBrand ? escapeHtml(topBrand.brandName) : 'Ninguna aún'}</strong></p>
        ${report.topBrands.length ? `
          <div class="w-mini-bars">
            ${report.topBrands.slice(0, 4).map((b) => `
              <div class="w-bar-row">
                <span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(b.brandName)}</span>
                <div class="w-bar-track"><div class="w-bar-fill" style="width:${Math.max(8, Math.round((b.count / maxBrandCount) * 100))}%;"></div></div>
                <span style="text-align:right;">${b.count} paq</span>
              </div>
            `).join('')}
          </div>
        ` : `<p class="w-desc">Aún no registraste paquetes este año.</p>`}
      `,
    };

    const slide3 = {
      dark: false,
      html: `
        <span class="w-kicker">TU HORDA DE BILLETES</span>
        <canvas id="w-hoard-canvas" width="320" height="118" style="width:100%;max-width:300px;border:3px solid var(--ink);border-radius:14px;box-shadow:0 4px 0 var(--ink);margin:6px 0 8px;"></canvas>
        <div class="w-big-num">${formatMoney(t.gastosEur, cur)}</div>
        <p class="w-desc">Gastados en tabaco en ${report.year}. Mes más caro: <strong>${report.peaks.gastosEur.monthName}</strong> (${formatMoney(report.peaks.gastosEur.value, cur)}).</p>
        <div class="w-peak-grid">
          <div class="w-peak-pill">
            <div class="pk-cat">Media Mensual</div>
            <div class="pk-mo">${formatMoney(t.gastosEur / 12, cur)}</div>
            <div class="pk-val">por mes</div>
          </div>
          <div class="w-peak-pill">
            <div class="pk-cat">Total + Porros</div>
            <div class="pk-mo">${formatMoney(t.gastosEur + t.porrosEur, cur)}</div>
            <div class="pk-val">combinado</div>
          </div>
        </div>
      `,
    };

    const slide4 = {
      dark: true,
      html: `
        <span class="w-kicker">PORROS, ORO & PAPELAS</span>
        <div style="display:flex;gap:10px;justify-content:center;margin:6px 0 8px;">
          <div class="w-sprite-hero anim-float" style="margin:0;padding:10px;">${porroFumado(52)}</div>
          <div class="w-sprite-hero anim-glint" style="margin:0;padding:10px;">${goldenBlunt(52)}</div>
        </div>
        <div class="w-big-num">${t.porros}</div>
        <p class="w-desc">porros fumados · <strong>${formatMoney(t.porrosEur, cur)}</strong> invertidos en el blunt de oro.</p>
        <div class="w-peak-grid">
          <div class="w-peak-pill">
            <div class="pk-cat">Papelas Compradas</div>
            <div class="pk-mo">${t.papelas} libros</div>
            <div class="pk-val">pico: ${report.peaks.papelas.monthName}</div>
          </div>
          <div class="w-peak-pill">
            <div class="pk-cat">Cigarros Regalados</div>
            <div class="pk-mo">${t.regalados} cig.</div>
            <div class="pk-val">pico: ${report.peaks.regalados.monthName}</div>
          </div>
        </div>
      `,
    };

    const totalL = Math.max(1, t.robados + t.perdidos);
    const robPct = Math.round((t.robados / totalL) * 100);
    const slide5 = {
      dark: false,
      html: `
        <span class="w-kicker">LA GUERRA DE MECHEROS</span>
        <div style="display:flex;gap:12px;justify-content:center;margin:6px 0 8px;">
          <div class="w-sprite-hero anim-flicker" style="margin:0;padding:10px;background:#FFDCE8;">${lighterIcon('robados', 50)}</div>
          <div class="w-sprite-hero anim-bob" style="margin:0;padding:10px;background:#FFEBD2;">${lighterIcon('perdidos', 50)}</div>
        </div>
        <div class="w-big-num">${t.robados + t.perdidos}</div>
        <p class="w-desc">mecheros desaparecidos en combate durante ${report.year}.</p>
        <div class="w-mini-bars">
          <div class="w-bar-row">
            <span>Robados</span>
            <div class="w-bar-track"><div class="w-bar-fill" style="width:${t.robados ? Math.max(8, robPct) : 0}%;background:linear-gradient(90deg,#F78FB3,#C83E6B);"></div></div>
            <span style="text-align:right;">${t.robados}</span>
          </div>
          <div class="w-bar-row">
            <span>Perdidos</span>
            <div class="w-bar-track"><div class="w-bar-fill" style="width:${t.perdidos ? Math.max(8, 100 - robPct) : 0}%;background:linear-gradient(90deg,#E7BA8C,#8A6B52);"></div></div>
            <span style="text-align:right;">${t.perdidos}</span>
          </div>
        </div>
      `,
    };

    const topVice = report.vicesList[0];
    const slide6 = {
      dark: false,
      html: `
        <span class="w-kicker">TUS ESPECIALES</span>
        <div class="w-sprite-hero anim-pulse">${topVice ? customIcon(topVice.icon, 58) : marijuanaHeart(58)}</div>
        <h3 class="w-title">${topVice ? escapeHtml(topVice.name) : 'Sin vicios extra'}</h3>
        <p class="w-desc">${topVice
          ? `Tu lista especial favorita acumuló <strong>${topVice.totalCount}</strong> registros y <strong>${formatMoney(topVice.totalEur, cur)}</strong>.`
          : 'Crea listas personalizadas en la pestaña Especiales para seguir cualquier otro vicio o hábito.'}</p>
        ${report.vicesList.length > 1 ? `
          <div class="w-mini-bars">
            ${report.vicesList.slice(0, 3).map((v) => `
              <div class="w-bar-row">
                <span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(v.name)}</span>
                <div class="w-bar-track"><div class="w-bar-fill" style="width:${Math.max(12, Math.round((v.totalCount / Math.max(1, topVice.totalCount)) * 100))}%;background:linear-gradient(90deg,#F59EC0,#D64E83);"></div></div>
                <span style="text-align:right;">${v.totalCount}</span>
              </div>
            `).join('')}
          </div>
        ` : ''}
      `,
    };

    const slide7 = {
      dark: true,
      html: `
        <span class="w-kicker">★ TUS MESES PICO ★</span>
        <h3 class="w-title" style="margin-bottom:10px;">Cuándo brilló más cada canal</h3>
        <div class="w-peak-grid">
          <div class="w-peak-pill">
            <div class="pk-cat">Tabaco</div>
            <div class="pk-mo">${report.peaks.tabaco.monthName}</div>
            <div class="pk-val">${report.peaks.tabaco.value} paq</div>
          </div>
          <div class="w-peak-pill">
            <div class="pk-cat">Gastos €</div>
            <div class="pk-mo">${report.peaks.gastosEur.monthName}</div>
            <div class="pk-val">${formatMoney(report.peaks.gastosEur.value, cur)}</div>
          </div>
          <div class="w-peak-pill">
            <div class="pk-cat">Porros</div>
            <div class="pk-mo">${report.peaks.porros.monthName}</div>
            <div class="pk-val">${report.peaks.porros.value} porros</div>
          </div>
          <div class="w-peak-pill">
            <div class="pk-cat">€ en Porros</div>
            <div class="pk-mo">${report.peaks.porrosEur.monthName}</div>
            <div class="pk-val">${formatMoney(report.peaks.porrosEur.value, cur)}</div>
          </div>
          <div class="w-peak-pill">
            <div class="pk-cat">Regalados</div>
            <div class="pk-mo">${report.peaks.regalados.monthName}</div>
            <div class="pk-val">${report.peaks.regalados.value} cig.</div>
          </div>
          <div class="w-peak-pill">
            <div class="pk-cat">Mecheros (R+P)</div>
            <div class="pk-mo">${peakCombinedMonth(report.monthly.robados, report.monthly.perdidos)}</div>
            <div class="pk-val">pico anual</div>
          </div>
        </div>
      `,
    };

    return [slide1, slide2, slide3, slide4, slide5, slide6, slide7];
  }

  renderChartAccordion(report, cur) {
    const isOpen = this.openAccordions.has('chart12');
    const metric = METRIC_OPTIONS.find((m) => m.key === this.selectedMetric) || METRIC_OPTIONS[0];
    const data = report.monthly[metric.key] || new Array(12).fill(0);
    const maxVal = Math.max(...data, 1);
    const peak = report.peaks[metric.key];

    return `
      <div class="sheet-accordion ${isOpen ? 'open' : ''}" data-acc="chart12">
        <button class="sheet-toggle" type="button">
          <span>📊 Gráfico Anual por Mes (Plegable)</span>
          <span class="chev">▶</span>
        </button>
        <div class="sheet-body">
          <div class="field" style="margin-bottom:6px;">
            <label>Métrica a inspeccionar</label>
            <select class="px-select" id="w-metric-sel" style="padding:7px 10px;font-size:12.5px;">
              ${METRIC_OPTIONS.map((m) => `<option value="${m.key}" ${m.key === metric.key ? 'selected' : ''}>${m.label}</option>`).join('')}
            </select>
          </div>
          <div style="font-size:12px;font-weight:800;color:var(--ink-soft);">
            ★ Mes pico: <strong style="color:#B83B1F;">${peak.monthName}</strong> (${metric.isMoney ? formatMoney(peak.value, cur) : `${peak.value} ${metric.unit}`})
          </div>
          <div class="chart-12">
            ${data.map((val, i) => {
              const pct = val > 0 ? Math.max(8, Math.round((val / maxVal) * 86)) : 3;
              const isPeak = val > 0 && i === peak.monthIdx;
              const labelVal = val > 0 ? (metric.isMoney ? `${Math.round(val)}` : `${val}`) : '';
              return `
                <div class="c12-col ${isPeak ? 'peak' : ''}" title="${MONTHS_ES[i]}: ${metric.isMoney ? formatMoney(val, cur) : val}">
                  <span class="c12-val">${isPeak ? '★' : ''}${labelVal}</span>
                  <div class="c12-bar" style="height:${pct}%;"></div>
                  <span class="c12-lbl">${MONTHS_SHORT_ES[i]}</span>
                </div>
              `;
            }).join('')}
          </div>
          <div class="text-muted">Las barras doradas con ★ señalan el mes récord del año.</div>
        </div>
      </div>
    `;
  }

  renderSheetTableAccordion(report, cur) {
    const isOpen = this.openAccordions.has('sheet');
    return `
      <div class="sheet-accordion ${isOpen ? 'open' : ''}" data-acc="sheet">
        <button class="sheet-toggle" type="button">
          <span>🧾 Hoja Anual Completa ${report.year} (Sheet Chart)</span>
          <span class="chev">▶</span>
        </button>
        <div class="sheet-body">
          <div class="sheet-table-wrap">
            <table class="sheet-table">
              <thead>
                <tr>
                  <th>Mes</th>
                  <th>Tab.</th>
                  <th>Gastos</th>
                  <th>Regal.</th>
                  <th>Papel.</th>
                  <th>Porros</th>
                  <th>€ Porr.</th>
                  <th>Rob.</th>
                  <th>Perd.</th>
                </tr>
              </thead>
              <tbody>
                ${MONTHS_ES.map((mName, i) => `
                  <tr>
                    <td>${mName}</td>
                    <td class="${report.monthly.tabaco[i] > 0 && i === report.peaks.tabaco.monthIdx ? 'peak-cell' : ''}">${report.monthly.tabaco[i]}</td>
                    <td class="${report.monthly.gastosEur[i] > 0 && i === report.peaks.gastosEur.monthIdx ? 'peak-cell' : ''}">${report.monthly.gastosEur[i].toFixed(0)}${cur}</td>
                    <td class="${report.monthly.regalados[i] > 0 && i === report.peaks.regalados.monthIdx ? 'peak-cell' : ''}">${report.monthly.regalados[i]}</td>
                    <td class="${report.monthly.papelas[i] > 0 && i === report.peaks.papelas.monthIdx ? 'peak-cell' : ''}">${report.monthly.papelas[i]}</td>
                    <td class="${report.monthly.porros[i] > 0 && i === report.peaks.porros.monthIdx ? 'peak-cell' : ''}">${report.monthly.porros[i]}</td>
                    <td class="${report.monthly.porrosEur[i] > 0 && i === report.peaks.porrosEur.monthIdx ? 'peak-cell' : ''}">${report.monthly.porrosEur[i].toFixed(0)}${cur}</td>
                    <td class="${report.monthly.robados[i] > 0 && i === report.peaks.robados.monthIdx ? 'peak-cell' : ''}">${report.monthly.robados[i]}</td>
                    <td class="${report.monthly.perdidos[i] > 0 && i === report.peaks.perdidos.monthIdx ? 'peak-cell' : ''}">${report.monthly.perdidos[i]}</td>
                  </tr>
                `).join('')}
                <tr style="background:#FFE7A3;font-weight:900;">
                  <td>TOTAL</td>
                  <td>${report.totals.packs}</td>
                  <td>${report.totals.gastosEur.toFixed(0)}${cur}</td>
                  <td>${report.totals.regalados}</td>
                  <td>${report.totals.papelas}</td>
                  <td>${report.totals.porros}</td>
                  <td>${report.totals.porrosEur.toFixed(0)}${cur}</td>
                  <td>${report.totals.robados}</td>
                  <td>${report.totals.perdidos}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div class="text-muted mt-8">Desliza horizontalmente para ver todas las columnas. Celdas amarillas = mes pico.</div>
        </div>
      </div>
    `;
  }

  renderVicesAccordion(report, cur) {
    if (!report.vicesList.length) return '';
    const isOpen = this.openAccordions.has('vices');
    return `
      <div class="sheet-accordion ${isOpen ? 'open' : ''}" data-acc="vices">
        <button class="sheet-toggle" type="button">
          <span>💚 Resumen de Especiales (${report.vicesList.length})</span>
          <span class="chev">▶</span>
        </button>
        <div class="sheet-body">
          ${report.vicesList.map((v) => `
            <div class="feed-row" style="margin-bottom:6px;cursor:default;">
              <div class="feed-ico">${customIcon(v.icon, 24)}</div>
              <div class="feed-info">
                <div class="feed-title">${escapeHtml(v.name)}</div>
                <div class="feed-meta">Mes pico: ${v.peakCount.monthName} (${v.peakCount.value}) · ${formatMoney(v.totalEur, cur)}</div>
              </div>
              <span class="feed-val">${v.totalCount}</span>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  bindEvents(report, slidesLen, cur) {
    this.root.querySelector('#w-year-sel')?.addEventListener('change', (e) => {
      this.selectedYear = Number(e.target.value);
      this.slideIdx = 0;
      audio.playSfx('tap');
      this.render();
    });

    this.root.querySelector('#w-prev')?.addEventListener('click', () => {
      if (this.slideIdx > 0) {
        this.slideIdx--;
        audio.playSfx('tap');
        this.render();
      }
    });

    this.root.querySelector('#w-next')?.addEventListener('click', () => {
      this.slideIdx = (this.slideIdx + 1) % slidesLen;
      audio.playSfx(this.slideIdx === 0 ? 'wrapped' : 'tap');
      this.render();
    });

    this.root.querySelector('#w-auto-btn')?.addEventListener('click', () => {
      if (this.playing) {
        this.stopAuto();
      } else {
        this.playing = true;
        this.autoTimer = setInterval(() => {
          this.slideIdx = (this.slideIdx + 1) % slidesLen;
          this.render();
        }, 4200);
      }
      this.render();
    });

    this.root.querySelector('#w-metric-sel')?.addEventListener('change', (e) => {
      this.selectedMetric = e.target.value;
      audio.playSfx('tap');
      this.render();
    });

    this.root.querySelectorAll('.sheet-accordion .sheet-toggle').forEach((btn) => {
      btn.addEventListener('click', () => {
        const acc = btn.closest('.sheet-accordion');
        const key = acc.dataset.acc;
        if (this.openAccordions.has(key)) this.openAccordions.delete(key);
        else this.openAccordions.add(key);
        acc.classList.toggle('open');
        audio.playSfx('tap');
      });
    });

    this.root.querySelector('#w-copy-summary')?.addEventListener('click', () => {
      const t = report.totals;
      const text = [
        `🌿✨ BLUNTIFY WRAPPED ${report.year} ✨🌿`,
        `Rango: ${report.persona.title}`,
        `• Paquetes de tabaco: ${t.packs} (~${t.estimatedCigs} cigarrillos)`,
        `• Gastos en tabaco: ${formatMoney(t.gastosEur, cur)} (pico: ${report.peaks.gastosEur.monthName})`,
        `• Cigarros regalados: ${t.regalados} (pico: ${report.peaks.regalados.monthName})`,
        `• Papelas compradas: ${t.papelas}`,
        `• Porros fumados: ${t.porros} (pico: ${report.peaks.porros.monthName})`,
        `• Dinero en porros: ${formatMoney(t.porrosEur, cur)}`,
        `• Mecheros robados: ${t.robados} | perdidos: ${t.perdidos}`,
        `• Marca #1: ${report.topBrands[0]?.brandName || '—'}`,
      ].join('\n');
      navigator.clipboard?.writeText(text).then(
        () => this.onToast('Resumen copiado al portapapeles ✨'),
        () => this.onToast('No se pudo copiar automáticamente'),
      );
      audio.playSfx('coin');
    });

    this.root.querySelector('#w-export-json')?.addEventListener('click', () => {
      downloadTextFile(`bluntify-backup-${report.year}.json`, store.exportJson(), 'application/json');
      this.onToast('Copia JSON descargada 💾');
      audio.playSfx('pack');
    });
  }
}

function peakCombinedMonth(a, b) {
  let maxV = 0;
  let idx = -1;
  for (let i = 0; i < 12; i++) {
    const s = (a[i] || 0) + (b[i] || 0);
    if (s > maxV) { maxV = s; idx = i; }
  }
  return idx >= 0 ? `${MONTHS_ES[idx]} (${maxV})` : '—';
}

export function downloadTextFile(filename, content, mime = 'text/plain') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
