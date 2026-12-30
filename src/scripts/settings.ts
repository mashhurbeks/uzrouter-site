import { clearAll, getState, resetDemo, updateProfile, updateSettings } from './store';
import { rules, validateForm } from './validate';
import { refreshBar, storageAvailable } from './app-shell';

const profile = document.querySelector<HTMLFormElement>('[data-profile]');
const alerts = document.querySelector<HTMLFormElement>('[data-alerts]');

function field(form: HTMLFormElement, name: string): HTMLInputElement {
  return form.elements.namedItem(name) as HTMLInputElement;
}

function fill() {
  const s = getState();
  if (profile && s.user) {
    field(profile, 'name').value = s.user.name;
    field(profile, 'email').value = s.user.email;
    field(profile, 'telegram').value = s.user.telegram ? `@${s.user.telegram.replace(/^@/, '')}` : '';
  }
  if (alerts) {
    field(alerts, 'lowBalanceAlert').checked = s.settings.lowBalanceAlert;
    field(alerts, 'lowBalanceThreshold').value = String(s.settings.lowBalanceThreshold);
  }
}

function status(sel: string, text: string, ok: boolean) {
  const el = document.querySelector<HTMLElement>(sel);
  if (!el) return;
  el.textContent = text;
  el.classList.toggle('is-ok', ok);
  el.classList.toggle('is-error', !ok);
}

profile?.addEventListener('submit', (e) => {
  e.preventDefault();
  const bad = validateForm(profile, {
    name: [rules.required('Ismingizni kiriting.')],
    email: [rules.required('Emailni kiriting.'), rules.email()],
    telegram: [rules.telegram()],
  });
  if (bad) {
    status('[data-profile-status]', 'Saqlanmadi: belgilangan maydonni tuzating.', false);
    return;
  }
  updateProfile({
    name: field(profile, 'name').value.trim(),
    email: field(profile, 'email').value.trim(),
    telegram: field(profile, 'telegram').value.trim().replace(/^@/, ''),
  });
  refreshBar();
  status('[data-profile-status]', 'Shu brauzerda saqlandi (demo, serverga yuborilmadi).', true);
});

alerts?.addEventListener('submit', (e) => {
  e.preventDefault();
  const bad = validateForm(alerts, { lowBalanceThreshold: [rules.number(0.5, 100)] });
  if (bad) {
    status('[data-alerts-status]', 'Saqlanmadi: chegarani tuzating.', false);
    return;
  }
  updateSettings({
    lowBalanceAlert: field(alerts, 'lowBalanceAlert').checked,
    lowBalanceThreshold: Number(field(alerts, 'lowBalanceThreshold').value),
  });
  status('[data-alerts-status]', 'Shu brauzerda saqlandi. Demo rejimda Telegram xabari yuborilmaydi.', true);
});

document.querySelector('[data-reset-demo-inline]')?.addEventListener('click', () => {
  resetDemo();
  location.reload();
});

const dialog = document.getElementById('clear-dialog') as HTMLDialogElement | null;
document.querySelector('[data-clear-open]')?.addEventListener('click', () => {
  if (!dialog) return;
  dialog.returnValue = '';
  dialog.showModal();
});
dialog?.addEventListener('close', () => {
  if (dialog.returnValue !== 'clear') return;
  clearAll();
  location.href = '/';
});

if (storageAvailable()) {
  fill();
} else {
  const err = document.querySelector<HTMLElement>('[data-storage-error]');
  if (err) err.hidden = false;
  document.querySelectorAll('[data-needs-storage]').forEach((el) => el.setAttribute('hidden', ''));
}
