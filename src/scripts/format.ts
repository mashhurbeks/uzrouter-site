const NBSP = '\u00A0';

/** 1234567 -> "1 234 567" (non-breaking spaces, Uzbek convention). */
export function formatInt(n: number): string {
  const sign = n < 0 ? '-' : '';
  const digits = Math.round(Math.abs(n)).toString();
  return sign + digits.replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
}

export function formatUzs(n: number): string {
  return `${formatInt(n)}${NBSP}so‘m`;
}

/** USD with a fixed number of decimals: 1.2 -> "$1.20". */
export function formatUsd(n: number, decimals = 2): string {
  const sign = n < 0 ? '-' : '';
  const [whole, frac] = Math.abs(n).toFixed(decimals).split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${sign}$${grouped}${frac ? '.' + frac : ''}`;
}

/** Small request costs need more precision than whole cents. */
export function formatCost(n: number): string {
  if (n === 0) return '$0';
  if (n < 0.01) return formatUsd(n, 5);
  return formatUsd(n, 4);
}

const pad = (n: number) => String(n).padStart(2, '0');

export function formatDate(ts: number): string {
  const d = new Date(ts);
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`;
}

export function formatDateTime(ts: number): string {
  const d = new Date(ts);
  return `${formatDate(ts)} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function formatDayMonth(ts: number): string {
  const d = new Date(ts);
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}`;
}
