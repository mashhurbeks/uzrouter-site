import { signIn } from './store';
import { rules, validateForm, type Rule } from './validate';

/** Only same-site paths are accepted as a redirect target. */
function nextPath(): string {
  const next = new URLSearchParams(location.search).get('next') ?? '';
  return next.startsWith('/') && !next.startsWith('//') && !next.startsWith('/\\') ? next : '/dashboard/';
}

function value(form: HTMLFormElement, name: string): string {
  return ((form.elements.namedItem(name) as HTMLInputElement | null)?.value ?? '').trim();
}

const form = document.querySelector<HTMLFormElement>('form[data-auth]');
form?.addEventListener('submit', (e) => {
  e.preventDefault();
  const mode = form.dataset.auth;
  const schema: Record<string, Rule[]> =
    mode === 'register'
      ? {
          name: [rules.required('Ismingizni kiriting.')],
          email: [rules.required('Emailni kiriting.'), rules.email()],
          telegram: [rules.telegram()],
          password: [rules.required('Parolni kiriting.'), rules.minLength(8, 'Parol kamida 8 belgidan iborat bo‘lsin.')],
        }
      : {
          email: [rules.required('Emailni kiriting.'), rules.email()],
          password: [rules.required('Parolni kiriting.')],
        };
  if (validateForm(form, schema)) return;

  const email = value(form, 'email');
  // Demo: no request is made and the password is never stored.
  signIn({
    name: mode === 'register' ? value(form, 'name') : email.split('@')[0],
    email,
    telegram: mode === 'register' ? value(form, 'telegram').replace(/^@/, '') : undefined,
  });
  location.href = nextPath();
});

document.querySelector('[data-demo-login]')?.addEventListener('click', () => {
  signIn({ name: 'Demo foydalanuvchi', email: 'demo@example.com', telegram: '' });
  location.href = nextPath();
});
