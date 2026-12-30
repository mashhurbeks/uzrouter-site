import { getDaily, getRequests, getState, getTotals, keyName, type DailyUsage, type State } from './store';
import { formatCost, formatDate, formatDateTime, formatDayMonth, formatInt, formatUsd } from './format';
import { h } from './dom';
import { storageAvailable } from './app-shell';

const SVG = 'http://www.w3.org/2000/svg';

function svg<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number>): SVGElementTagNameMap[K] {
  const el = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  return el;
}

/** Round the axis top up to 1, 2, 2.5 or 5 times a power of ten. */
function niceStep(max: number, ticks = 4): number {
  const raw = max / ticks || 0.01;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const n = raw / pow;
  const mult = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10;
  return mult * pow;
}

const statusText = (s: number): [string, string] => {
  if (s === 200) return ['200 OK', 'state-ok'];
  if (s === 429) return ['429 limit', 'state-err'];
  if (s === 400) return ['400 so‘rov xato', 'state-err'];
  return [`${s} server xatosi`, 'state-err'];
};

function renderChart(root: HTMLElement, readout: HTMLElement, days: DailyUsage[]): void {
  const width = Math.max(root.clientWidth, 280);
  const height = 240;
  const pad = { top: 12, right: 8, bottom: 28, left: 52 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;
  const max = Math.max(...days.map((d) => d.cost), 0.01);
  const step = niceStep(max);
  const top = Math.ceil(max / step) * step;
  const slot = plotW / days.length;
  const barW = Math.min(24, Math.max(4, slot - 4));

  const total = days.reduce((a, d) => a + d.cost, 0);
  const root_svg = svg('svg', { viewBox: `0 0 ${width} ${height}`, role: 'img', 'aria-label': `Kunlik xarajat ustunli diagrammasi, so‘nggi 30 kun, jami ${formatUsd(total)}. Aniq qiymatlar pastdagi jadvalda.` });

  for (let v = 0; v <= top + step / 2; v += step) {
    const y = pad.top + plotH - (v / top) * plotH;
    root_svg.append(svg('line', { class: 'grid', x1: pad.left, x2: width - pad.right, y1: y, y2: y }));
    const label = svg('text', { class: 'axis', x: pad.left - 8, y: y + 4, 'text-anchor': 'end' });
    label.textContent = formatUsd(v, step < 0.1 ? 2 : 2);
    root_svg.append(label);
  }

  const show = (d: DailyUsage) => {
    readout.textContent = `${formatDate(d.dayStart)}: ${formatUsd(d.cost)}, ${formatInt(d.count)} ta so‘rov`;
  };

  days.forEach((d, i) => {
    const x = pad.left + i * slot + (slot - barW) / 2;
    const bh = (d.cost / top) * plotH;
    const y = pad.top + plotH - bh;
    const weekday = new Date(d.dayStart).getDay();
    const bar = svg('path', {
      class: `bar${weekday === 0 || weekday === 6 ? ' is-weekend' : ''}`,
      d: bh > 2
        ? `M${x},${pad.top + plotH} V${y + 2} Q${x},${y} ${x + 2},${y} H${x + barW - 2} Q${x + barW},${y} ${x + barW},${y + 2} V${pad.top + plotH} Z`
        : `M${x},${pad.top + plotH} V${y} H${x + barW} V${pad.top + plotH} Z`,
    });
    const hit = svg('rect', { class: 'hit', x: pad.left + i * slot, y: pad.top, width: slot, height: plotH });
    hit.addEventListener('pointerenter', () => {
      root_svg.querySelectorAll('.bar.is-active').forEach((b) => b.classList.remove('is-active'));
      bar.classList.add('is-active');
      show(d);
    });
    root_svg.append(bar, hit);

    if (i % 5 === 4 || i === days.length - 1) {
      const t = svg('text', { class: 'axis', x: x + barW / 2, y: height - 8, 'text-anchor': 'middle' });
      t.textContent = formatDayMonth(d.dayStart);
      root_svg.append(t);
    }
  });

  root.replaceChildren(root_svg);
  show(days[days.length - 1]);
}

function render(state: State): void {
  const totals = getTotals(state);
  const set = (sel: string, text: string) => {
    const el = document.querySelector<HTMLElement>(sel);
    if (el) el.textContent = text;
  };
  set('[data-balance]', formatUsd(totals.balance));
  set('[data-balance-note]', `${formatUsd(totals.credited)} to‘langan, ${formatUsd(totals.spent)} ishlatilgan.`);
  set('[data-spent]', formatUsd(totals.spent));
  set('[data-count]', formatInt(totals.requests));
  set('[data-keys]', formatInt(totals.activeKeys));

  const days = getDaily(state);
  const chart = document.querySelector<HTMLElement>('[data-chart]');
  const readout = document.querySelector<HTMLElement>('[data-readout]');
  if (chart && readout) {
    renderChart(chart, readout, days);
    let frame = 0;
    new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => renderChart(chart, readout, days));
    }).observe(chart);
  }

  document.querySelector('[data-daily]')?.replaceChildren(
    ...days.slice().reverse().map((d) =>
      h('tr', {}, h('td', {}, formatDate(d.dayStart)), h('td', { class: 'r' }, formatInt(d.count)), h('td', { class: 'r' }, formatUsd(d.cost))),
    ),
  );

  const logs = getRequests(state).slice(0, 20);
  const body = document.querySelector('[data-requests]');
  const empty = document.querySelector<HTMLElement>('[data-requests-empty]');
  if (!logs.length) {
    body?.closest('.table-wrap')?.setAttribute('hidden', '');
    if (empty) empty.hidden = false;
    return;
  }
  body?.replaceChildren(
    ...logs.map((r) => {
      const [label, cls] = statusText(r.status);
      return h(
        'tr',
        {},
        h('td', { class: 'num', 'data-label': 'Vaqt' }, formatDateTime(r.at)),
        h('td', { class: 'mono', 'data-label': 'Model' }, r.model),
        h('td', { 'data-label': 'Kalit' }, keyName(state, r.keyId)),
        h('td', { class: 'r', 'data-label': 'Kiruvchi' }, formatInt(r.inputTokens)),
        h('td', { class: 'r', 'data-label': 'Chiquvchi' }, formatInt(r.outputTokens)),
        h('td', { class: 'r price', 'data-label': 'Narx' }, formatCost(r.cost)),
        h('td', { class: cls, 'data-label': 'Holat' }, label),
      );
    }),
  );
}

if (storageAvailable()) {
  render(getState());
} else {
  const err = document.querySelector<HTMLElement>('[data-storage-error]');
  if (err) err.hidden = false;
  document.querySelectorAll('.overview, [aria-labelledby="requests-title"]').forEach((el) => el.setAttribute('hidden', ''));
}
