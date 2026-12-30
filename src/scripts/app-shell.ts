import { getState, getTotals, readState, resetDemo, signIn, signOut, STORAGE_KEY } from './store';
import { formatUsd } from './format';

export function storageAvailable(): boolean {
  try {
    const probe = `${STORAGE_KEY}-probe`;
    localStorage.setItem(probe, '1');
    localStorage.removeItem(probe);
    return true;
  } catch {
    return false;
  }
}

export function refreshBar(): void {
  const state = readState();
  const balance = document.querySelector<HTMLElement>('[data-bar-balance]');
  const user = document.querySelector<HTMLElement>('[data-bar-user]');
  if (!state) {
    if (balance) balance.textContent = 'n/a';
    return;
  }
  if (balance) balance.textContent = formatUsd(getTotals(state).balance);
  if (user) user.textContent = state.user?.name ?? '';
}

declare global {
  interface Window { __uzrAutoDemo?: boolean }
}

if (storageAvailable()) {
  if (window.__uzrAutoDemo && !readState()?.user) signIn({ name: 'Demo foydalanuvchi', email: 'demo@example.com', telegram: '' });
  getState();
  refreshBar();
}

document.querySelector('[data-signout]')?.addEventListener('click', () => {
  signOut();
  location.href = '/login/';
});

document.querySelector('[data-reset-demo]')?.addEventListener('click', () => {
  resetDemo();
  location.reload();
});
