/** Shared field validation with Uzbek messages. Returns the first invalid input, if any. */
export type Rule = (value: string) => string | null;

export const rules = {
  required: (msg: string): Rule => (v) => (v.trim() ? null : msg),
  email: (): Rule => (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? null : 'Email to‘liq emas. Shunday yozing: ism@example.com.'),
  minLength: (n: number, msg: string): Rule => (v) => (v.length >= n ? null : msg),
  telegram: (): Rule => (v) => {
    const t = v.trim().replace(/^@/, '');
    if (!t) return null;
    return /^[A-Za-z0-9_]{5,32}$/.test(t) ? null : 'Telegram username 5 dan 32 tagacha lotin harfi, raqam yoki _ belgisidan iborat.';
  },
  number: (min: number, max: number): Rule => (v) => {
    const n = Number(v);
    return Number.isFinite(n) && n >= min && n <= max ? null : `${min} dan ${max} gacha son kiriting.`;
  },
};

function helpFor(input: HTMLInputElement): HTMLElement | null {
  const id = input.getAttribute('aria-describedby')?.split(' ')[0];
  return id ? document.getElementById(id) : null;
}

export function setError(input: HTMLInputElement, message: string | null): void {
  const help = helpFor(input);
  if (!help) return;
  if (!help.dataset.default) help.dataset.default = help.textContent ?? '';
  if (message) {
    input.setAttribute('aria-invalid', 'true');
    help.textContent = message;
    help.classList.add('is-error');
  } else {
    input.removeAttribute('aria-invalid');
    help.textContent = help.dataset.default;
    help.classList.remove('is-error');
  }
}

/** Validates on submit, then live on input once a field has been touched. */
export function validateForm(form: HTMLFormElement, schema: Record<string, Rule[]>): HTMLInputElement | null {
  let first: HTMLInputElement | null = null;
  for (const [name, list] of Object.entries(schema)) {
    const input = form.elements.namedItem(name) as HTMLInputElement | null;
    if (!input) continue;
    const msg = list.map((r) => r(input.value)).find(Boolean) ?? null;
    setError(input, msg);
    if (msg && !first) first = input;
    if (!input.dataset.live) {
      input.dataset.live = '1';
      input.addEventListener('input', () => setError(input, list.map((r) => r(input.value)).find(Boolean) ?? null));
    }
  }
  first?.focus();
  return first;
}
