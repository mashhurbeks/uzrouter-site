import { createTopup, getState, getTotals, setTopupStatus, type Topup, type TopupStatus } from './store';
import { packageById } from '../data/packages';
import { formatDateTime, formatUsd, formatUzs } from './format';
import { announce, h } from './dom';
import { refreshBar, storageAvailable } from './app-shell';

const STATUS: Record<TopupStatus, [string, string]> = {
  pending: ['To‘lov kutilmoqda', 'state-wait'],
  paid: ['Tasdiqlangan', 'state-ok'],
  cancelled: ['Bekor qilingan', 'state-muted'],
};

const form = document.querySelector<HTMLFormElement>('[data-topup-form]');
const pendingBox = document.querySelector<HTMLElement>('[data-pending]');

function setText(sel: string, text: string, root: ParentNode = document) {
  const el = root.querySelector<HTMLElement>(sel);
  if (el) el.textContent = text;
}

function message(t: Topup): string {
  const s = getState();
  const lines = [
    'Salom! UzRouter balansini to‘ldirmoqchiman.',
    `Buyurtma: ${t.code}`,
    `Paket: $${t.usd} kredit, ${formatUzs(t.uzs)}`,
  ];
  if (s.user?.email) lines.push(`Hisob: ${s.user.email}`);
  return lines.join('\n');
}

function renderPending(t: Topup | undefined) {
  if (!pendingBox) return;
  if (!t) {
    pendingBox.hidden = true;
    return;
  }
  pendingBox.hidden = false;
  setText('[data-order-code]', t.code, pendingBox);
  setText('[data-order-uzs]', formatUzs(t.uzs), pendingBox);
  setText('[data-order-uzs-inline]', formatUzs(t.uzs), pendingBox);
  setText('[data-order-usd]', formatUsd(t.usd), pendingBox);
  const msg = message(t);
  setText('[data-order-message]', msg, pendingBox);
  const copy = pendingBox.querySelector<HTMLButtonElement>('[data-copy-message]');
  if (copy) copy.dataset.copy = msg;
  pendingBox.dataset.id = t.id;
}

function render() {
  const state = getState();
  setText('[data-current-balance]', formatUsd(getTotals(state).balance));
  renderPending(state.topups.find((t) => t.status === 'pending'));

  const body = document.querySelector('[data-history]');
  const empty = document.querySelector<HTMLElement>('[data-history-empty]');
  const wrap = body?.closest<HTMLElement>('.table-wrap');
  if (!state.topups.length) {
    if (wrap) wrap.hidden = true;
    if (empty) empty.hidden = false;
    return;
  }
  if (wrap) wrap.hidden = false;
  if (empty) empty.hidden = true;
  body?.replaceChildren(
    ...state.topups.map((t) => {
      const [label, cls] = STATUS[t.status];
      return h(
        'tr',
        {},
        h('th', { scope: 'row', class: 'mono' }, t.code),
        h('td', { class: 'num', 'data-label': 'Sana' }, formatDateTime(t.createdAt)),
        h('td', { class: 'r', 'data-label': 'Kredit' }, formatUsd(t.usd)),
        h('td', { class: 'r', 'data-label': 'Summa' }, formatUzs(t.uzs)),
        h('td', { class: cls, 'data-label': 'Holat' }, label),
      );
    }),
  );
}

/* Package choice lives in the URL (?paket=usd10) so the pricing page can link straight here. */
const params = new URLSearchParams(location.search);
const wanted = params.get('paket');
if (wanted && packageById(wanted)) {
  const radio = form?.querySelector<HTMLInputElement>(`input[value="${CSS.escape(wanted)}"]`);
  if (radio) radio.checked = true;
}
form?.addEventListener('change', (e) => {
  const input = e.target as HTMLInputElement;
  if (input.name !== 'paket') return;
  const url = new URL(location.href);
  url.searchParams.set('paket', input.value);
  history.replaceState(null, '', url);
});

form?.addEventListener('submit', (e) => {
  e.preventDefault();
  const choice = new FormData(form).get('paket');
  if (typeof choice !== 'string') return;
  const t = createTopup(choice);
  if (!t) return;
  render();
  pendingBox?.querySelector<HTMLElement>('h2')?.setAttribute('tabindex', '-1');
  pendingBox?.querySelector<HTMLElement>('h2')?.focus();
});

pendingBox?.querySelector('[data-order-cancel]')?.addEventListener('click', () => {
  const id = pendingBox.dataset.id;
  if (!id) return;
  setTopupStatus(id, 'cancelled');
  render();
  announce('Buyurtma bekor qilindi');
});

pendingBox?.querySelector('[data-order-confirm]')?.addEventListener('click', () => {
  const id = pendingBox.dataset.id;
  if (!id) return;
  setTopupStatus(id, 'paid');
  render();
  refreshBar();
  announce('Demo: to‘lov tasdiqlandi, balans yangilandi');
});

if (storageAvailable()) {
  render();
} else {
  const err = document.querySelector<HTMLElement>('[data-storage-error]');
  if (err) err.hidden = false;
  document.querySelectorAll('[data-needs-storage]').forEach((el) => el.setAttribute('hidden', ''));
}
