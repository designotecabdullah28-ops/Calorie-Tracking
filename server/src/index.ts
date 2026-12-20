import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient, Prisma } from './generated/prisma/client';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }),
});

const NUT_KEYS = ['cal', 'p', 'c', 'f', 'fiber', 'sugar', 'sat', 'sodium', 'chol', 'ca', 'fe', 'k', 'vc', 'vd'];
const MEALS = ['Breakfast', 'Lunch', 'Dinner', 'Snacks'];
const VIEWS = ['day', 'week', 'month'];
const RINGS = ['off', 'cal', 'both'];
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

// ---------- input cleaning ----------
const num = (v: unknown) => {
  const n = typeof v === 'number' ? v : parseFloat(String(v));
  return Number.isFinite(n) && n >= 0 ? n : 0;
};
const str = (v: unknown, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const id = (v: unknown) => {
  const s = str(v, 40);
  if (!/^[A-Za-z0-9_-]{1,40}$/.test(s)) throw new HttpError(400, 'Bad id');
  return s;
};
function nutrients(v: unknown) {
  const out: Record<string, number> = {};
  if (v && typeof v === 'object') for (const k of NUT_KEYS) if (k in (v as any)) out[k] = num((v as any)[k]);
  return out;
}
function targets(v: unknown) {
  const out: Record<string, number> = {};
  if (v && typeof v === 'object') for (const k of NUT_KEYS) { const n = num((v as any)[k]); if (n > 0) out[k] = n; }
  if (!out.cal) out.cal = 2000;
  if (!out.p) out.p = 120;
  return out;
}
function show(v: unknown) {
  const arr = Array.isArray(v) ? v : [];
  const s = NUT_KEYS.filter((k) => k === 'cal' || arr.includes(k));
  return s;
}
class HttpError extends Error { constructor(public status: number, msg: string) { super(msg); } }

// ---------- state shape matches the HTML app ----------
async function getSettings() {
  return prisma.settings.upsert({ where: { id: 1 }, update: {}, create: { id: 1 } });
}
async function fullState() {
  const [foods, entries, s] = await Promise.all([
    prisma.food.findMany({ orderBy: { createdAt: 'asc' } }),
    prisma.logEntry.findMany({ orderBy: { createdAt: 'asc' } }),
    getSettings(),
  ]);
  const log: Record<string, { id: string; foodId: string; qty: number; meal: string }[]> = {};
  for (const e of entries) (log[e.date] ||= []).push({ id: e.id, foodId: e.foodId, qty: e.qty, meal: e.meal });
  return {
    foods: foods.map((f) => ({ id: f.id, name: f.name, unit: f.unit, icon: f.icon, n: f.nutrients })),
    log,
    targets: s.targets,
    show: s.show,
    view: s.view,
    ring: s.ring,
  };
}

const app = express();
app.use(cors());
app.use(express.json({ limit: '5mb' }));

app.get('/health', (_req, res) => { res.json({ ok: true }); });

// Every /api call needs the private token from .env
app.use('/api', (req, _res, next) => {
  if (req.get('x-api-token') !== process.env.API_TOKEN) return next(new HttpError(401, 'Unauthorized'));
  next();
});

const h = (fn: (req: Request, res: Response) => Promise<unknown>) =>
  (req: Request, res: Response, next: NextFunction) => { fn(req, res).catch(next); };

app.get('/api/state', h(async (_req, res) => { res.json(await fullState()); }));

// Foods
app.post('/api/foods', h(async (req, res) => {
  const name = str(req.body.name);
  if (!name) throw new HttpError(400, 'Name required');
  const data = { name, unit: str(req.body.unit), icon: str(req.body.icon).slice(0, 40), nutrients: nutrients(req.body.n) };
  const fid = id(req.body.id);
  // upsert so a retried request from the phone is harmless
  const f = await prisma.food.upsert({ where: { id: fid }, update: data, create: { id: fid, ...data } });
  res.json(f);
}));
app.put('/api/foods/:id', h(async (req, res) => {
  const name = str(req.body.name);
  if (!name) throw new HttpError(400, 'Name required');
  const f = await prisma.food.update({
    where: { id: id(req.params.id) },
    data: { name, unit: str(req.body.unit), icon: str(req.body.icon).slice(0, 40), nutrients: nutrients(req.body.n) },
  });
  res.json(f);
}));
app.delete('/api/foods/:id', h(async (req, res) => {
  await prisma.food.deleteMany({ where: { id: id(req.params.id) } }); // log entries cascade
  res.json({ ok: true });
}));

// Log entries
app.post('/api/log', h(async (req, res) => {
  const date = str(req.body.date, 10), meal = str(req.body.meal, 20);
  if (!DATE_RE.test(date) || !MEALS.includes(meal)) throw new HttpError(400, 'Bad date or meal');
  const eid = id(req.body.id);
  const e = await prisma.logEntry.upsert({
    where: { id: eid },
    update: {},
    create: { id: eid, date, meal, qty: Math.max(0.0001, num(req.body.qty) || 1), foodId: id(req.body.foodId) },
  });
  res.json(e);
}));
app.patch('/api/log/:id', h(async (req, res) => {
  const e = await prisma.logEntry.update({
    where: { id: id(req.params.id) },
    data: { qty: Math.max(0.0001, num(req.body.qty)) },
  });
  res.json(e);
}));
app.delete('/api/log/:id', h(async (req, res) => {
  await prisma.logEntry.deleteMany({ where: { id: id(req.params.id) } });
  res.json({ ok: true });
}));
// "Copy yesterday": client sends the new entries it created
app.post('/api/log/bulk', h(async (req, res) => {
  const items = Array.isArray(req.body.entries) ? req.body.entries : [];
  const data = items.map((x: any) => {
    const date = str(x.date, 10), meal = str(x.meal, 20);
    if (!DATE_RE.test(date) || !MEALS.includes(meal)) throw new HttpError(400, 'Bad date or meal');
    return { id: id(x.id), date, meal, qty: Math.max(0.0001, num(x.qty) || 1), foodId: id(x.foodId) };
  });
  await prisma.logEntry.createMany({ data, skipDuplicates: true });
  res.json({ ok: true });
}));

// Settings (targets, nutrients shown, calendar view)
app.put('/api/settings', h(async (req, res) => {
  const view = VIEWS.includes(req.body.view) ? req.body.view : 'day';
  const ring = RINGS.includes(req.body.ring) ? req.body.ring : 'both';
  const s = await prisma.settings.upsert({
    where: { id: 1 },
    update: { targets: targets(req.body.targets), show: show(req.body.show), view, ring },
    create: { id: 1, targets: targets(req.body.targets), show: show(req.body.show), view, ring },
  });
  res.json(s);
}));

// Import a full backup (same JSON as the HTML app's "Show backup"); replaces everything
app.post('/api/import', h(async (req, res) => {
  const d = req.body;
  if (!d || !Array.isArray(d.foods)) throw new HttpError(400, 'Backup must contain a foods list');
  const foods = d.foods.map((f: any) => ({
    id: id(f.id), name: str(f.name) || 'Food', unit: str(f.unit), icon: str(f.icon).slice(0, 40),
    nutrients: nutrients(f.n || { cal: f.cal, p: f.p, c: f.c, f: f.f }),
  }));
  const foodIds = new Set(foods.map((f: any) => f.id));
  const entries: Prisma.LogEntryCreateManyInput[] = [];
  for (const [date, list] of Object.entries(d.log || {})) {
    if (!DATE_RE.test(date) || !Array.isArray(list)) continue;
    for (const x of list as any[]) {
      if (!foodIds.has(x.foodId) || !MEALS.includes(x.meal)) continue;
      entries.push({ id: id(x.id), date, meal: x.meal, qty: Math.max(0.0001, num(x.qty) || 1), foodId: x.foodId });
    }
  }
  const view = VIEWS.includes(d.view) ? d.view : 'day';
  const ring = RINGS.includes(d.ring) ? d.ring : 'both';
  await prisma.$transaction([
    prisma.logEntry.deleteMany(),
    prisma.food.deleteMany(),
    prisma.food.createMany({ data: foods }),
    prisma.logEntry.createMany({ data: entries, skipDuplicates: true }),
    prisma.settings.upsert({
      where: { id: 1 },
      update: { targets: targets(d.targets), show: show(d.show || ['cal', 'p', 'c', 'f']), view, ring },
      create: { id: 1, targets: targets(d.targets), show: show(d.show || ['cal', 'p', 'c', 'f']), view, ring },
    }),
  ]);
  res.json(await fullState());
}));

app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  const status = err instanceof HttpError ? err.status
    : err?.code === 'P2025' ? 404                         // record not found
    : err?.code === 'P2003' || err?.code === 'P2002' ? 409 // missing food / duplicate
    : err?.type === 'entity.parse.failed' ? 400 : 500;
  if (status === 500) console.error(err);
  res.status(status).json({ error: status === 500 ? 'Server error' : err.message });
});

const port = Number(process.env.PORT) || 4000;
app.listen(port, '0.0.0.0', () => console.log(`Food Tracker API on http://0.0.0.0:${port}`));
