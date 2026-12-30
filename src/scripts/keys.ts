import { createKey, getRequests, getState, revokeKey, type State } from './store';
import { formatDate, formatDateTime, formatInt } from './format';
import { announce, h } from './dom';
import { refreshBar, storageAvailable } from './app-shell';

const tbody = document.querySelector('[data-keys]');
const empty = document.querySelector<HTMLElement>('[data-keys-empty]');
const summary = document.querySelector<HTMLElement>('[data-keys-summary]');
const created = document.getElementById('key-created') as HTMLDialogElement | null;
const revoke = document.getElementById('key-revoke') as HTMLDialogElement | null;
let pendingRevoke: string | null = null;

function lastUse(state: State): Map<string, number> {
  const map = new Map<string, number>();
  for (const r of getRequests(state)) if (!map.has(r.keyId)) map.set(r.keyId, r.at);
  return map;
}

function render(): void {
  const state = getState();
  const used = lastUse(state);
  const active = state.keys.filter((k) => !k.revokedAt).length;
  if (summary) summary.textContent = `${formatInt(active)} ta faol, ${formatInt(state.keys.length - active)} ta bekor qilingan`;

  const wrap = tbody?.closest<HTMLElement>('.table-wrap');
  if (!state.keys.length) {
    if (wrap) wrap.hidden = true;
    if (empty) empty.hidden = false;
    return;
  }
  if (wrap) wrap.hidden = false;
  if (empty) empty.hidden = true;

  tbody?.replaceChildren(
    ...state.keys.map((k) => {
      const last = used.get(k.id);
      const action = k.revokedAt
        ? h('td', { class: 'cell-action' }, '')
        : h('td', { class: 'r cell-action' }, h('button', { class: 'key key--sm', type: 'button', 'data-revoke': k.id, 'aria-label': `${k.name} kalitini bekor qilish` }, 'Bekor qilish'));
      return h(
        'tr',
        { class: k.revokedAt ? 'is-revoked' : undefined },
        h('th', { scope: 'row' }, k.name),
        h('td', { class: 'mono', 'data-label': 'Kalit' }, k.masked),
        h('td', { class: 'num', 'data-label': 'Yaratilgan' }, formatDate(k.createdAt)),
        h('td', { class: 'num', 'data-label': 'Oxirgi so‘rov' }, last ? formatDateTime(last) : 'Hali yo‘q'),
        h('td', { class: k.revokedAt ? 'state-muted' : 'state-ok', 'data-label': 'Holat' }, k.revokedAt ? `Bekor qilingan ${formatDate(k.revokedAt)}` : 'Faol'),
        action,
      );
    }),
  );
}

const form = document.querySelector<HTMLFormElement>('[data-create-key]');
form?.addEventListener('submit', (e) => {
  e.preventDefault();
  const input = form.querySelector<HTMLInputElement>('input[name="name"]')!;
  const help = document.getElementById('key-name-help')!;
  const name = input.value.trim();
  if (!name) {
    input.setAttribute('aria-invalid', 'true');
    help.textContent = 'Kalitga nom bering, masalan telegram-bot.';
    help.classList.add('is-error');
    input.focus();
    return;
  }
  input.removeAttribute('aria-invalid');
  help.classList.remove('is-error');
  help.textContent = 'Kalit qayerda ishlatilishini eslatadi, masalan server yoki bot nomi.';

  const { full } = createKey(name);
  form.reset();
  render();
  const out = created?.querySelector('[data-new-key]');
  const copyBtn = created?.querySelector<HTMLButtonElement>('[data-copy-new]');
  if (out) out.textContent = full;
  if (copyBtn) copyBtn.dataset.copy = full;
  created?.showModal();
});

created?.addEventListener('close', () => {
  const out = created.querySelector('[data-new-key]');
  const copyBtn = created.querySelector<HTMLButtonElement>('[data-copy-new]');
  if (out) out.textContent = '';
  if (copyBtn) copyBtn.dataset.copy = '';
  announce('Kalit yaratildi va ro‘yxatga qo‘shildi');
});

tbody?.addEventListener('click', (e) => {
  const btn = (e.target as Element).closest<HTMLButtonElement>('[data-revoke]');
  if (!btn || !revoke) return;
  pendingRevoke = btn.dataset.revoke ?? null;
  const key = getState().keys.find((k) => k.id === pendingRevoke);
  const nameEl = revoke.querySelector('[data-revoke-name]');
  if (nameEl) nameEl.textContent = key?.name ?? '';
  revoke.returnValue = '';
  revoke.showModal();
});

revoke?.querySelector('[data-revoke-confirm]')?.addEventListener('click', () => {
  if (!pendingRevoke) return;
  revokeKey(pendingRevoke);
  render();
  refreshBar();
  announce('Kalit bekor qilindi');
});

revoke?.addEventListener('close', () => {
  pendingRevoke = null;
});

if (storageAvailable()) {
  render();
} else {
  const err = document.querySelector<HTMLElement>('[data-storage-error]');
  if (err) err.hidden = false;
  document.querySelectorAll('[data-needs-storage]').forEach((el) => el.setAttribute('hidden', ''));
}
