import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';

// ---------- same model as the HTML app ----------
export const NUT: [string, string, string][] = [
  ['cal', 'Calories', 'kcal'], ['p', 'Protein', 'g'], ['c', 'Carbs', 'g'], ['f', 'Fat', 'g'],
  ['fiber', 'Fiber', 'g'], ['sugar', 'Sugar', 'g'], ['sat', 'Saturated fat', 'g'], ['sodium', 'Sodium', 'mg'],
  ['chol', 'Cholesterol', 'mg'], ['ca', 'Calcium', 'mg'], ['fe', 'Iron', 'mg'], ['k', 'Potassium', 'mg'],
  ['vc', 'Vitamin C', 'mg'], ['vd', 'Vitamin D', 'mcg'],
];
export const MEALS = ['Breakfast', 'Lunch', 'Dinner', 'Snacks'];

// ---------- food units ----------
// A food's nutrients are "per <base> <unit>" (e.g. per 100 g, per 1 piece). It is stored in Food.unit as text
// like "100 g" or "1 piece", so older foods ("1 plate") still read correctly. Log entries keep qty as a
// multiplier of that base, so totals are unchanged: amount eaten = qty x base.
// [key, one, many, step for + and -, usual base]
export const UNITS: [string, string, string, number, number][] = [
  ['g', 'g', 'g', 10, 100], ['ml', 'ml', 'ml', 10, 100], ['piece', 'piece', 'pieces', 1, 1],
  ['serving', 'serving', 'servings', 0.5, 1], ['slice', 'slice', 'slices', 1, 1], ['cup', 'cup', 'cups', 0.5, 1],
  ['bowl', 'bowl', 'bowls', 0.5, 1], ['plate', 'plate', 'plates', 0.5, 1], ['glass', 'glass', 'glasses', 0.5, 1],
  ['tbsp', 'tbsp', 'tbsp', 1, 1], ['tsp', 'tsp', 'tsp', 1, 1], ['scoop', 'scoop', 'scoops', 1, 1], ['oz', 'oz', 'oz', 1, 1],
];
export const unitOf = (k: string) => UNITS.find((u) => u[0] === k) || UNITS[3];
export function parseUnit(text: string): { base: number; u: string } {
  const m = /^\s*(\d+(?:\.\d+)?)\s*([a-z]+)\s*$/i.exec(text || '');
  if (m) {
    const w = m[2].toLowerCase();
    const hit = UNITS.find((u) => u[0] === w || u[1] === w || u[2] === w || u[0] + 's' === w);
    if (hit && +m[1] > 0) return { base: +m[1], u: hit[0] };
  }
  return { base: 1, u: 'serving' };
}
const nice = (n: number) => String(Math.round(n * 100) / 100);
export const unitText = (amount: number, u: string) => { const x = unitOf(u); return nice(amount) + ' ' + (amount === 1 ? x[1] : x[2]); };
// "per 100 g" label for a food
export const perText = (f: Food) => { const p = parseUnit(f.unit); return 'per ' + unitText(p.base, p.u); };
// Amount eaten for a log entry, e.g. "150 g" or "2 pieces"
export const amountOf = (f: Food, qty: number) => { const p = parseUnit(f.unit); return { amount: Math.round(qty * p.base * 100) / 100, ...p }; };

export type Food = { id: string; name: string; unit: string; icon?: string; n: Record<string, number> };
export type Entry = { id: string; foodId: string; qty: number; meal: string };
export type View = 'day' | 'week' | 'month';
export type Ring = 'off' | 'cal' | 'both'; // circle chart in the Today box
export type State = {
  foods: Food[];
  log: Record<string, Entry[]>;
  targets: Record<string, number>;
  show: string[];
  view: View;
  ring: Ring;
};
export const DEFAULT: State = { foods: [], log: {}, targets: { cal: 2000, p: 120 }, show: ['cal', 'p', 'c', 'f'], view: 'day', ring: 'both' };

export const fmt = (d: Date) =>
  d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
export const dt = (s: string) => new Date(s + 'T00:00:00');
export const nut = (k: string) => NUT.find((n) => n[0] === k)!;
export const r1 = (n: number) => Math.round(n * 10) / 10;
export const uid = () => Math.random().toString(36).slice(2, 9);
export const num = (v: string) => { const n = parseFloat(v); return isFinite(n) && n >= 0 ? n : 0; };

export function totals(S: State, list: Entry[]) {
  const t: Record<string, number> = {};
  NUT.forEach((n) => (t[n[0]] = 0));
  list.forEach((e) => {
    const f = S.foods.find((x) => x.id === e.foodId);
    if (!f) return;
    NUT.forEach((n) => (t[n[0]] += (f.n[n[0]] || 0) * e.qty));
  });
  return t;
}

// Accepts the HTML app's backup JSON (and old shapes) and returns a clean State
export function normalize(d: any): State {
  if (!d || !Array.isArray(d.foods)) throw new Error('bad backup');
  return {
    foods: d.foods.map((f: any) => ({
      id: String(f.id), name: String(f.name ?? ''), unit: String(f.unit ?? ''), icon: String(f.icon ?? ''),
      n: f.n || { cal: f.cal || 0, p: f.p || 0, c: f.c || 0, f: f.f || 0 },
    })),
    log: d.log || {},
    targets: d.targets || DEFAULT.targets,
    show: d.show || DEFAULT.show,
    view: d.view || DEFAULT.view,
    ring: ['off', 'cal', 'both'].includes(d.ring) ? d.ring : DEFAULT.ring,
  };
}

// ---------- server connection ----------
// In Expo Go the API runs on the same Mac as the Expo dev server, so reuse its address.
export function apiBase() {
  const env = process.env.EXPO_PUBLIC_API_URL;
  if (env) return env.replace(/\/$/, '');
  const host = Constants.expoConfig?.hostUri?.split(':')[0] || 'localhost';
  return `http://${host}:4000`;
}
const TOKEN = process.env.EXPO_PUBLIC_API_TOKEN || '';

async function call(method: string, path: string, body?: unknown) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 12000);
  try {
    return await fetch(apiBase() + path, {
      method,
      headers: { 'content-type': 'application/json', 'x-api-token': TOKEN },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: ctl.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

export type Op = { method: string; path: string; body?: unknown };
const CACHE = 'food-tracker-cache-v1';
const QUEUE = 'food-tracker-queue-v1';

// Local-first store: changes show instantly, are kept on the phone,
// and are sent to the server in order. If the server is unreachable they wait and retry.
export function useStore() {
  const [S, setS] = useState<State>(DEFAULT);
  const [ready, setReady] = useState(false);
  const [pending, setPending] = useState(0);
  const [offline, setOffline] = useState(false);
  const queue = useRef<Op[]>([]);
  const flushing = useRef(false);

  const persistQueue = () => {
    setPending(queue.current.length);
    AsyncStorage.setItem(QUEUE, JSON.stringify(queue.current)).catch(() => {});
  };

  const apply = (next: State) => {
    setS(next);
    AsyncStorage.setItem(CACHE, JSON.stringify(next)).catch(() => {});
  };

  const refresh = useCallback(async () => {
    if (queue.current.length) return; // never overwrite changes that haven't synced yet
    try {
      const r = await call('GET', '/api/state');
      if (!r.ok) throw new Error(String(r.status));
      const d = await r.json();
      if (queue.current.length) return;
      apply(normalize(d));
      setOffline(false);
    } catch {
      setOffline(true);
    }
  }, []);

  const flush = useCallback(async () => {
    if (flushing.current) return;
    flushing.current = true;
    try {
      while (queue.current.length) {
        const op = queue.current[0];
        let r: Response;
        try {
          r = await call(op.method, op.path, op.body);
        } catch {
          setOffline(true);
          return;
        }
        if (r.status >= 500 || r.status === 401) { setOffline(true); return; } // try again later
        queue.current.shift(); // done (or rejected as invalid: drop it)
        persistQueue();
      }
      setOffline(false);
    } finally {
      flushing.current = false;
    }
  }, []);

  const commit = useCallback((next: State, ops: Op[]) => {
    apply(next);
    if (ops.length) {
      queue.current.push(...ops);
      persistQueue();
      flush();
    }
  }, [flush]);

  useEffect(() => {
    (async () => {
      try {
        const [c, q] = await Promise.all([AsyncStorage.getItem(CACHE), AsyncStorage.getItem(QUEUE)]);
        if (c) setS(normalize(JSON.parse(c)));
        if (q) { queue.current = JSON.parse(q); setPending(queue.current.length); }
      } catch {}
      setReady(true);
      await flush();
      await refresh();
    })();
    const sub = AppState.addEventListener('change', (st) => {
      if (st === 'active') flush().then(refresh);
    });
    const timer = setInterval(() => { if (queue.current.length) flush(); }, 15000);
    return () => { sub.remove(); clearInterval(timer); };
  }, [flush, refresh]);

  return { S, ready, pending, offline, commit, retry: () => flush().then(refresh) };
}
