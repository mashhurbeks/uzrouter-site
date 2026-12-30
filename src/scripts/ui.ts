import { announce } from './dom';

/* Copy-to-clipboard for any element with data-copy="text". */
async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to legacy path */
  }
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.append(ta);
  ta.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  ta.remove();
  return ok;
}

document.addEventListener('click', async (event) => {
  const target = event.target as Element | null;
  const btn = target?.closest<HTMLButtonElement>('[data-copy]');
  if (!btn) return;
  const text = btn.dataset.copy ?? '';
  if (!text) return;
  const ok = await copyText(text);
  const label = btn.querySelector<HTMLElement>('[data-copy-label]');
  const original = label?.dataset.original ?? label?.textContent ?? '';
  if (label) {
    label.dataset.original = original;
    label.textContent = ok ? 'Nusxalandi' : 'Xatolik';
    window.setTimeout(() => (label.textContent = original), 1800);
  }
  btn.dataset.copied = ok ? 'true' : 'false';
  window.setTimeout(() => delete btn.dataset.copied, 1800);
  announce(ok ? 'Buferga nusxalandi' : 'Nusxalab bo‘lmadi, qo‘lda belgilab oling');
});

/* Mobile navigation toggle. */
document.querySelectorAll<HTMLButtonElement>('[data-nav-toggle]').forEach((btn) => {
  const panel = document.getElementById(btn.getAttribute('aria-controls') ?? '');
  if (!panel) return;
  const setOpen = (open: boolean) => {
    btn.setAttribute('aria-expanded', String(open));
    panel.dataset.open = String(open);
  };
  btn.addEventListener('click', () => setOpen(btn.getAttribute('aria-expanded') !== 'true'));
  panel.addEventListener('click', (e) => {
    if ((e.target as Element).closest('a')) setOpen(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') {
      setOpen(false);
      btn.focus();
    }
  });
});

/* Tabs (docs examples). Tabs sharing a data-tab-key stay in sync across groups. */
function selectTab(group: HTMLElement, key: string): boolean {
  const tabs = group.querySelectorAll<HTMLButtonElement>('[role="tab"]');
  let found = false;
  tabs.forEach((tab) => {
    const selected = tab.dataset.tabKey === key;
    if (selected) found = true;
    tab.setAttribute('aria-selected', String(selected));
    tab.tabIndex = selected ? 0 : -1;
    const panel = document.getElementById(tab.getAttribute('aria-controls') ?? '');
    if (panel) panel.hidden = !selected;
  });
  return found;
}

const groups = Array.from(document.querySelectorAll<HTMLElement>('[data-tabs]'));
groups.forEach((group) => {
  const tabs = Array.from(group.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => {
      const key = tab.dataset.tabKey ?? '';
      groups.forEach((g) => selectTab(g, key));
    });
    tab.addEventListener('keydown', (e) => {
      let next = -1;
      if (e.key === 'ArrowRight') next = (i + 1) % tabs.length;
      if (e.key === 'ArrowLeft') next = (i - 1 + tabs.length) % tabs.length;
      if (e.key === 'Home') next = 0;
      if (e.key === 'End') next = tabs.length - 1;
      if (next < 0) return;
      e.preventDefault();
      tabs[next].focus();
      tabs[next].click();
    });
  });
});
