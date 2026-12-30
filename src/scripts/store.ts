/**
 * Demo-only state, persisted in localStorage. Nothing here talks to a server.
 * Passwords are never stored; full API keys are shown once and only a masked
 * form is persisted (same pattern a real backend should follow).
 */
import { modelById, requestCost } from '../data/models';
import { packageById } from '../data/packages';
import { site } from '../data/site';

export const STORAGE_KEY = 'uzrouter-demo-v1';
const DAY = 86_400_000;
const HOUR = 3_600_000;

export interface User {
  name: string;
  email: string;
  telegram: string;
  createdAt: number;
}

export interface ApiKey {
  id: string;
  name: string;
  masked: string;
  createdAt: number;
  revokedAt: number | null;
}

export type TopupStatus = 'pending' | 'paid' | 'cancelled';

export interface Topup {
  id: string;
  code: string;
  packageId: string;
  usd: number;
  uzs: number;
  status: TopupStatus;
  createdAt: number;
  updatedAt: number;
}

export interface Settings {
  lowBalanceAlert: boolean;
  lowBalanceThreshold: number;
}

export interface State {
  version: 1;
  seed: number;
  seededAt: number;
  user: User | null;
  keys: ApiKey[];
  topups: Topup[];
  settings: Settings;
}

export interface RequestLog {
  id: string;
  at: number;
  model: string;
  keyId: string;
  inputTokens: number;
  outputTokens: number;
  cost: number;
  status: number;
}

/* ---------- randomness ---------- */

const BASE62 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
const ORDER_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const ID_ALPHABET = '0123456789abcdefghijklmnopqrstuvwxyz';

function randomString(length: number, alphabet: string): string {
  const buf = new Uint32Array(length);
  crypto.getRandomValues(buf);
  let out = '';
  for (let i = 0; i < length; i++) out += alphabet[buf[i] % alphabet.length];
  return out;
}

const newId = (prefix: string) => `${prefix}_${randomString(12, ID_ALPHABET)}`;
const orderCode = () => `UZR-${randomString(6, ORDER_ALPHABET)}`;

export function generateKey(): { full: string; masked: string } {
  const full = site.keyPrefix + randomString(40, BASE62);
  return { full, masked: `${full.slice(0, 8)}…${full.slice(-4)}` };
}

/** Small deterministic PRNG so demo usage is stable across reloads. */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- persistence ---------- */

function isState(value: unknown): value is State {
  const s = value as State;
  return (
    !!s &&
    s.version === 1 &&
    typeof s.seed === 'number' &&
    typeof s.seededAt === 'number' &&
    Array.isArray(s.keys) &&
    Array.isArray(s.topups) &&
    typeof s.settings === 'object'
  );
}

export function readState(): State | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isState(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function writeState(state: State): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* storage full or disabled: demo keeps working for this page view */
  }
}

function freshState(user: User | null): State {
  const now = Date.now();
  const seed = crypto.getRandomValues(new Uint32Array(1))[0] || 1;
  return {
    version: 1,
    seed,
    seededAt: now,
    user,
    keys: [
      { id: 'key_main', name: 'Asosiy server', masked: generateKey().masked, createdAt: now - 29 * DAY - 5 * HOUR, revokedAt: null },
      { id: 'key_local', name: 'Lokal test', masked: generateKey().masked, createdAt: now - 9 * DAY - 2 * HOUR, revokedAt: null },
    ],
    topups: [
      { id: newId('top'), code: orderCode(), packageId: 'usd10', usd: 10, uzs: 169_000, status: 'paid', createdAt: now - 29 * DAY - 6 * HOUR, updatedAt: now - 29 * DAY - 5 * HOUR },
      { id: newId('top'), code: orderCode(), packageId: 'usd5', usd: 5, uzs: 89_000, status: 'paid', createdAt: now - 11 * DAY - 3 * HOUR, updatedAt: now - 11 * DAY - 2 * HOUR },
    ],
    settings: { lowBalanceAlert: true, lowBalanceThreshold: 2 },
  };
}

/** Returns existing state or creates (and saves) a fresh demo state. */
export function getState(): State {
  const existing = readState();
  if (existing) return existing;
  const created = freshState(null);
  writeState(created);
  return created;
}

function update(mutate: (s: State) => void): State {
  const s = getState();
  mutate(s);
  writeState(s);
  return s;
}

/* ---------- session ---------- */

export function signIn(profile: { name: string; email: string; telegram?: string }): void {
  update((s) => {
    s.user = {
      name: profile.name,
      email: profile.email,
      telegram: profile.telegram ?? s.user?.telegram ?? '',
      createdAt: s.user?.createdAt ?? Date.now(),
    };
  });
}

export function signOut(): void {
  const s = readState();
  if (!s) return;
  s.user = null;
  writeState(s);
}

/** Regenerates demo usage, keys and top-ups but keeps the signed-in profile. */
export function resetDemo(): void {
  writeState(freshState(readState()?.user ?? null));
}

export function clearAll(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
}

/* ---------- keys ---------- */

export const KEY_NAME_MAX = 48;

export function createKey(name: string): { key: ApiKey; full: string } {
  const { full, masked } = generateKey();
  const key: ApiKey = { id: newId('key'), name: name.slice(0, KEY_NAME_MAX), masked, createdAt: Date.now(), revokedAt: null };
  update((s) => {
    s.keys.unshift(key);
  });
  return { key, full };
}

export function revokeKey(id: string): void {
  update((s) => {
    const k = s.keys.find((x) => x.id === id);
    if (k && !k.revokedAt) k.revokedAt = Date.now();
  });
}

/* ---------- top-ups ---------- */

export function createTopup(packageId: string): Topup | null {
  const pkg = packageById(packageId);
  if (!pkg) return null;
  const now = Date.now();
  const topup: Topup = { id: newId('top'), code: orderCode(), packageId: pkg.id, usd: pkg.usd, uzs: pkg.uzs, status: 'pending', createdAt: now, updatedAt: now };
  update((s) => {
    s.topups.unshift(topup);
  });
  return topup;
}

export function setTopupStatus(id: string, status: TopupStatus): void {
  update((s) => {
    const t = s.topups.find((x) => x.id === id);
    if (t && t.status === 'pending') {
      t.status = status;
      t.updatedAt = Date.now();
    }
  });
}

/* ---------- profile & settings ---------- */

export function updateProfile(patch: Partial<Pick<User, 'name' | 'email' | 'telegram'>>): void {
  update((s) => {
    if (s.user) Object.assign(s.user, patch);
  });
}

export function updateSettings(patch: Partial<Settings>): void {
  update((s) => {
    Object.assign(s.settings, patch);
  });
}

/* ---------- derived usage ---------- */

const MODEL_WEIGHTS: [string, number][] = [
  ['claude-sonnet-5.6', 34],
  ['deepseek-v4.1-flash', 20],
  ['glm-5.4', 12],
  ['claude-opus-5.6', 10],
  ['kimi-k3.1-pro', 9],
  ['gpt-6.3-astra', 8],
  ['gemini-4-carbon', 7],
];
const WEIGHT_TOTAL = MODEL_WEIGHTS.reduce((a, [, w]) => a + w, 0);

function pickModel(r: number): string {
  let x = r * WEIGHT_TOTAL;
  for (const [id, w] of MODEL_WEIGHTS) {
    if ((x -= w) < 0) return id;
  }
  return MODEL_WEIGHTS[0][0];
}

function startOfDay(ts: number): number {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

let cache: { sig: string; logs: RequestLog[] } | null = null;

/** Demo request log for the 30 days before the state was seeded, newest first. */
export function getRequests(state: State): RequestLog[] {
  const sig = `${state.seed}:${state.seededAt}`;
  if (cache?.sig === sig) return cache.logs;

  const rand = mulberry32(state.seed);
  const localKey = state.keys.find((k) => k.id === 'key_local');
  const localFrom = localKey?.createdAt ?? Infinity;
  const today = startOfDay(state.seededAt);
  const logs: RequestLog[] = [];
  let n = 0;

  for (let daysAgo = 29; daysAgo >= 0; daysAgo--) {
    const dayStart = today - daysAgo * DAY;
    const weekday = new Date(dayStart).getDay();
    const weekend = weekday === 0 || weekday === 6;
    const trend = 12 + (29 - daysAgo) * 0.8;
    const count = Math.round(trend * (weekend ? 0.45 : 1) * (0.7 + rand() * 0.6));

    for (let i = 0; i < count; i++) {
      const hour = 8 + Math.floor(rand() * 15);
      const at = dayStart + hour * HOUR + Math.floor(rand() * HOUR);
      if (at > state.seededAt) continue;

      const modelId = pickModel(rand());
      const model = modelById(modelId)!;
      const keyId = at >= localFrom && rand() < 0.3 ? 'key_local' : 'key_main';
      const roll = rand();
      const status = roll < 0.012 ? 429 : roll < 0.017 ? 500 : roll < 0.022 ? 400 : 200;
      const ok = status === 200;
      const inputTokens = ok ? Math.round(250 + rand() ** 2 * 7500) : 0;
      const outputTokens = ok ? Math.round(60 + rand() ** 1.7 * 1500) : 0;

      logs.push({
        id: `req_${(++n).toString(36)}`,
        at,
        model: modelId,
        keyId,
        inputTokens,
        outputTokens,
        cost: ok ? requestCost(model, inputTokens, outputTokens) : 0,
        status,
      });
    }
  }

  logs.sort((a, b) => b.at - a.at);
  cache = { sig, logs };
  return logs;
}

export interface DailyUsage {
  dayStart: number;
  cost: number;
  count: number;
}

export function getDaily(state: State, days = 30): DailyUsage[] {
  const today = startOfDay(state.seededAt);
  const out: DailyUsage[] = [];
  for (let i = days - 1; i >= 0; i--) out.push({ dayStart: today - i * DAY, cost: 0, count: 0 });
  const first = out[0].dayStart;
  for (const r of getRequests(state)) {
    if (r.at < first) continue;
    const idx = Math.floor((startOfDay(r.at) - first) / DAY + 0.5);
    const bucket = out[idx];
    if (bucket) {
      bucket.cost += r.cost;
      bucket.count += 1;
    }
  }
  return out;
}

export function getTotals(state: State) {
  const logs = getRequests(state);
  const spent = logs.reduce((a, r) => a + r.cost, 0);
  const credited = state.topups.filter((t) => t.status === 'paid').reduce((a, t) => a + t.usd, 0);
  return {
    spent,
    credited,
    balance: credited - spent,
    requests: logs.length,
    activeKeys: state.keys.filter((k) => !k.revokedAt).length,
  };
}

export function keyName(state: State, id: string): string {
  return state.keys.find((k) => k.id === id)?.name ?? id;
}
