import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, TextInput, View, KeyboardAvoidingView, Platform } from 'react-native';
import type { ScrollViewInstance } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Clipboard from 'expo-clipboard';
import { useFonts, Figtree_400Regular, Figtree_600SemiBold, Figtree_700Bold, Figtree_800ExtraBold } from '@expo-google-fonts/figtree';
import { Newsreader_500Medium } from '@expo-google-fonts/newsreader';
import {
  Entry, MEALS, NUT, Ring, State, View as CalView, dt, fmt, normalize, num, nut, r1, totals, uid, useStore,
} from './src/data';
import { canChangeIcon, chooseIcon, getIcon, type AppIconName } from './modules/app-icon';
import { FOOD_ICONS, FoodBadge, IconChecked, IconClose, IconFoods, IconUnchecked, IconMenu, IconNext, IconPrev, IconProgress, IconSettings, IconToday, MEAL_ICONS } from './src/icons';
import { CalorieRing } from './src/ring';
import { UNITS, amountOf, parseUnit, perText, unitOf, unitText } from './src/data';
import { DailyBars, Legend, Point } from './src/charts';
import { BalanceTag, Bar, Btn, C, Card, Chip, Overlay, T, s } from './src/ui';

type Tab = 'today' | 'cal' | 'foods' | 'backup';
const WD = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const chunk = <X,>(a: X[], n: number) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n));
const fmtInt = (n: number) => Math.round(n).toLocaleString();

export default function Root() {
  const [loaded] = useFonts({ Figtree_400Regular, Figtree_600SemiBold, Figtree_700Bold, Figtree_800ExtraBold, Newsreader_500Medium });
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      {loaded ? <App /> : <View style={{ flex: 1, backgroundColor: C.bg }} />}
    </SafeAreaProvider>
  );
}

function App() {
  const insets = useSafeAreaInsets();
  const { S, ready, pending, offline, commit, retry } = useStore();
  const [tab, setTab] = useState<Tab>('today');
  const [date, setDate] = useState(fmt(new Date()));
  const [picker, setPicker] = useState<string | null>(null);
  // foods ticked in the Add food list: foodId -> amount typed, in that food's unit
  const [sel, setSel] = useState<Record<string, string>>({});
  const [editing, setEditing] = useState<string | null>(null);
  const [delId, setDelId] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const now = new Date();
  const [cm, setCm] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const [range, setRange] = useState<7 | 30>(7);
  const [rowW, setRowW] = useState(0);
  const [listW, setListW] = useState(0);
  const [selCal, setSelCal] = useState<string | null>(null);
  const [selP, setSelP] = useState<string | null>(null);
  const scroll = useRef<ScrollViewInstance>(null);
  const todayStr = fmt(new Date());

  const dayLabel = () =>
    date === todayStr ? 'Today' : dt(date).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' });

  const go = (t: Tab) => { setTab(t); setPicker(null); setEditing(null); setDelId(null); setNote(''); setMenuOpen(false); scroll.current?.scrollTo({ y: 0, animated: false }); };
  const addDays = (n: number) => { const d = dt(date); d.setDate(d.getDate() + n); setDate(fmt(d)); setPicker(null); };
  const addMonths = (n: number) => {
    const d = dt(date), day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n);
    const dim = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); d.setDate(Math.min(day, dim));
    setDate(fmt(d)); setPicker(null);
  };
  const settingsOp = (n: State) => ({ method: 'PUT', path: '/api/settings', body: { targets: n.targets, show: n.show, view: n.view, ring: n.ring } });

  if (!ready) {
    return <View style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={C.accent} /></View>;
  }

  // ---------- actions (mirror the HTML click handler) ----------
  const setLog = (d: string, list: Entry[]) => ({ ...S, log: { ...S.log, [d]: list } });
  const act = {
    // Add every ticked food to the meal, each with its own amount
    addPicked(meal: string) {
      const list = Object.entries(sel).map(([foodId, txt]) => {
        const f = S.foods.find((x) => x.id === foodId), amt = parseFloat(txt);
        if (!f || !(amt > 0)) return null;
        return { id: uid(), foodId, qty: Math.round((amt / parseUnit(f.unit).base) * 10000) / 10000, meal };
      }).filter(Boolean) as Entry[];
      if (!list.length) return;
      commit(setLog(date, [...(S.log[date] || []), ...list]), [{ method: 'POST', path: '/api/log/bulk', body: { entries: list.map((e) => ({ ...e, date })) } }]);
      setSel({}); setPicker(null);
    },
    rm(id: string) {
      commit(setLog(date, (S.log[date] || []).filter((x) => x.id !== id)), [{ method: 'DELETE', path: '/api/log/' + id }]);
    },
    copy() {
      const p = dt(date); p.setDate(p.getDate() - 1);
      const list = (S.log[fmt(p)] || []).map((x) => ({ id: uid(), foodId: x.foodId, qty: x.qty, meal: x.meal }));
      commit(setLog(date, list), [{ method: 'POST', path: '/api/log/bulk', body: { entries: list.map((e) => ({ ...e, date })) } }]);
    },
    view(v: CalView) { const n = { ...S, view: v }; commit(n, [settingsOp(n)]); },
  };

  // ---------- date bar / calendars (Today screen) ----------
  const DateBar = ({ label, prev, next, onPrev, onNext }: { label: string; prev: string; next: string; onPrev: () => void; onNext: () => void }) => (
    <View style={[s.row, { marginBottom: 12 }]}>
      <Pressable style={s.ib} onPress={onPrev} accessibilityLabel={prev}><IconPrev /></Pressable>
      <T w={700} style={{ fontSize: 16.8, textAlign: 'center', flex: 1 }}>{label}</T>
      <Pressable style={s.ib} onPress={onNext} accessibilityLabel={next}><IconNext /></Pressable>
    </View>
  );
  const DayBtn = ({ ds, children }: { ds: string; children: React.ReactNode }) => {
    const on = ds === date, has = (S.log[ds] || []).length > 0;
    return (
      <Pressable
        onPress={() => { setDate(ds); setPicker(null); }}
        style={{ flex: 1, minHeight: 40, paddingVertical: 8, borderRadius: 10, alignItems: 'center', justifyContent: 'center',
          backgroundColor: on ? C.accent : C.surface, borderWidth: 1, borderColor: ds === todayStr ? C.accent : 'transparent' }}
      >
        {children}
        {has && <View style={{ position: 'absolute', bottom: 4, width: 4, height: 4, borderRadius: 2, backgroundColor: on ? C.accentInk : C.accent }} />}
      </Pressable>
    );
  };
  function Calendar() {
    const d = dt(date);
    if (S.view === 'day') return <DateBar label={dayLabel()} prev="Previous day" next="Next day" onPrev={() => addDays(-1)} onNext={() => addDays(1)} />;
    if (S.view === 'week') {
      const mon = new Date(d); mon.setDate(d.getDate() - ((d.getDay() + 6) % 7));
      const sun = new Date(mon); sun.setDate(mon.getDate() + 6);
      const o: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' };
      const days = Array.from({ length: 7 }, (_, i) => { const x = new Date(mon); x.setDate(mon.getDate() + i); return x; });
      return (
        <>
          <DateBar label={mon.toLocaleDateString(undefined, o) + ' – ' + sun.toLocaleDateString(undefined, o)} prev="Previous week" next="Next week" onPrev={() => addDays(-7)} onNext={() => addDays(7)} />
          <View style={{ flexDirection: 'row', gap: 4, marginBottom: 12 }}>
            {days.map((x) => {
              const ds = fmt(x), on = ds === date;
              return (
                <DayBtn key={ds} ds={ds}>
                  <T style={{ fontSize: 11.2, lineHeight: 15, color: on ? C.accentInk : C.muted }}>{x.toLocaleDateString(undefined, { weekday: 'short' })}</T>
                  <T style={{ color: on ? C.accentInk : C.ink }}>{x.getDate()}</T>
                </DayBtn>
              );
            })}
          </View>
        </>
      );
    }
    const y = d.getFullYear(), m = d.getMonth(), off = (new Date(y, m, 1).getDay() + 6) % 7, dim = new Date(y, m + 1, 0).getDate();
    const cells: (number | null)[] = [...Array(off).fill(null), ...Array.from({ length: dim }, (_, i) => i + 1)];
    while (cells.length % 7) cells.push(null);
    return (
      <>
        <DateBar label={d.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })} prev="Previous month" next="Next month" onPrev={() => addMonths(-1)} onNext={() => addMonths(1)} />
        <View style={{ gap: 4, marginBottom: 12 }}>
          <View style={{ flexDirection: 'row', gap: 4 }}>{WD.map((w, i) => <T key={i} muted style={{ flex: 1, textAlign: 'center', fontSize: 12.8 }}>{w}</T>)}</View>
          {chunk(cells, 7).map((wk, wi) => (
            <View key={wi} style={{ flexDirection: 'row', gap: 4 }}>
              {wk.map((i, k) => {
                if (!i) return <View key={k} style={{ flex: 1 }} />;
                const ds = fmt(new Date(y, m, i));
                return <DayBtn key={k} ds={ds}><T style={{ color: ds === date ? C.accentInk : C.ink }}>{i}</T></DayBtn>;
              })}
            </View>
          ))}
        </View>
      </>
    );
  }

  // ---------- Today ----------
  function StatBox({ k, t, half }: { k: string; t: Record<string, number>; half: boolean }) {
    const n = nut(k), tg = S.targets[k], v = t[k];
    return (
      <Pressable onPress={() => setSheetOpen(true)} style={{ flex: 1, minWidth: 0, backgroundColor: C.surface, borderRadius: 14, padding: half ? 12 : 10 }}>
        <T muted>{n[1]}</T>
        {half ? (
          <T w={800} style={{ fontSize: 21.6, lineHeight: 28 }}>{r1(v)} <T muted>{(tg > 0 ? '/ ' + tg + ' ' : '') + n[2]}</T></T>
        ) : (
          <>
            <T w={800} style={{ fontSize: 16.8, lineHeight: 22 }}>{r1(v)}</T>
            <T muted>{(tg > 0 ? '/ ' + tg + ' ' : '') + n[2]}</T>
          </>
        )}
        {tg > 0 && <Bar v={v} tg={tg} color={k === 'p' ? C.protein : C.accent} />}
      </Pressable>
    );
  }
  function Today() {
    const list = S.log[date] || [], t = totals(S, list), left = S.targets.cal - t.cal;
    const halves = S.show.filter((k) => k === 'cal' || k === 'p');
    const ex = S.show.filter((k) => k !== 'cal' && k !== 'p').slice(0, 3);
    const p = dt(date); p.setDate(p.getDate() - 1);
    return (
      <>
        {Calendar()}
        {S.ring === 'off' ? (
          <>
            {/* Classic layout: big number, then the nutrient boxes */}
            <Card style={{ alignItems: 'center', paddingVertical: 18 }}>
              {t.cal > 0 && <BalanceTag left={left} />}
              <T muted>{dayLabel()}</T>
              <T serif style={{ fontSize: 54.4, lineHeight: 60, color: left < 0 ? C.danger : C.accent }}>{fmtInt(Math.abs(left))}</T>
              <T>kcal {left < 0 ? 'over your target' : 'left'}</T>
              <T muted>{fmtInt(t.cal)} eaten of {S.targets.cal.toLocaleString()}</T>
            </Card>
            <View style={{ gap: 8, marginBottom: 12 }}>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {halves.map((k) => <StatBox key={k} k={k} t={t} half />)}
                {halves.length === 1 && <View style={{ flex: 1 }} />}
              </View>
              {ex.length > 0 && (
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  {ex.map((k) => <StatBox key={k} k={k} t={t} half={false} />)}
                  {Array.from({ length: 3 - ex.length }, (_, i) => <View key={i} style={{ flex: 1 }} />)}
                </View>
              )}
            </View>
          </>
        ) : (
          /* Circle layout: ring on the left, every tracked nutrient on the right, all in one box */
          <Card style={{ paddingHorizontal: 12 }}>
            {t.cal > 0 && <BalanceTag left={left} />}
            <T muted style={{ marginBottom: 12 }}>{dayLabel()}</T>
            {/* Left-aligned table (name | number) with thin lines between rows; the ring grows into the remaining width */}
            <View onLayout={(e) => setRowW(e.nativeEvent.layout.width)} style={{ flexDirection: 'row', alignItems: 'center', gap: 22 }}>
              <CalorieRing
                size={Math.round(Math.max(112, Math.min(140, rowW && listW ? rowW - listW - 22 : 128)))}
                eaten={t.cal} target={S.targets.cal} left={left} protein={t.p} proteinTarget={S.targets.p || 0} withProtein={false}
              />
              <Pressable onLayout={(e) => setListW(e.nativeEvent.layout.width)} onPress={() => setSheetOpen(true)} accessibilityLabel="Nutrition breakdown"
                style={{ flexDirection: 'row' }}>
                {(() => {
                  const last = S.show.length - 1;
                  const cell = (i: number) => ({ height: 31, justifyContent: 'center' as const, borderBottomWidth: i === last ? 0 : 1, borderBottomColor: C.line });
                  return (
                    <>
                      <View>
                        {S.show.map((k, i) => (
                          <View key={k} style={[cell(i), { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', gap: 6, paddingRight: 24 }]}>
                            <T muted numberOfLines={1} style={{ fontSize: 15, lineHeight: 20 }}>{nut(k)[1]}</T>
                          </View>
                        ))}
                      </View>
                      <View>
                        {S.show.map((k, i) => {
                          const n = nut(k), tg = S.targets[k], v = t[k];
                          return (
                            <View key={k} style={cell(i)}>
                              <T numberOfLines={1} style={{ fontSize: 15, lineHeight: 20 }}>
                                <T w={700} style={{ fontSize: 15, lineHeight: 20 }}>{k === 'cal' ? fmtInt(v) : r1(v)}</T>
                                <T muted style={{ fontSize: 13, lineHeight: 20 }}>{(tg > 0 ? ' / ' + (k === 'cal' ? tg.toLocaleString() : tg) : '') + (k === 'cal' ? '' : ' ' + n[2])}</T>
                              </T>
                            </View>
                          );
                        })}
                      </View>
                    </>
                  );
                })()}
              </Pressable>
            </View>
          </Card>
        )}
        <Pressable onPress={() => setSheetOpen(true)} style={{ padding: 8, marginTop: -4, marginBottom: 8 }}>
          <T w={600} style={{ color: C.accent, textAlign: 'center' }}>Full breakdown{S.show.length > 5 ? ' · ' + S.show.length + ' nutrients' : ''} ›</T>
        </Pressable>
        {!list.length && (S.log[fmt(p)] || []).length > 0 && (
          <Card style={s.row}>
            <T style={{ flex: 1 }}>Eat the same as yesterday?</T>
            <Btn sm label="Copy yesterday" onPress={act.copy} />
          </Card>
        )}
        {MEALS.map((m) => {
          const es = list.filter((e) => e.meal === m), mt = totals(S, es);
          return (
            <Card key={m}>
              <View style={[s.row, { paddingBottom: es.length ? 12 : 0 }]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  {React.createElement(MEAL_ICONS[m], { size: 20, color: C.accent })}
                  <T w={700} style={s.h2}>{m}</T>
                </View>
                <T muted>{Math.round(mt.cal)} kcal · {r1(mt.p)} g protein</T>
              </View>
              {es.map((e) => {
                const f = S.foods.find((x) => x.id === e.foodId);
                if (!f) return (
                  <View key={e.id} style={[s.line, { flexDirection: 'row', alignItems: 'center', paddingVertical: 12 }]}>
                    <T muted style={{ flex: 1 }}>Deleted food</T>
                  </View>
                );
                return (
                  <View key={e.id} style={[s.line, { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12 }]}>
                    <FoodBadge icon={f.icon} size={34} />
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <T w={600}>{f.name}</T>
                      <T muted>{Math.round((f.n.cal || 0) * e.qty)} kcal · {r1((f.n.p || 0) * e.qty)} g protein</T>
                    </View>
                    <T w={600}>{(() => { const a = amountOf(f, e.qty); return unitText(a.amount, a.u); })()}</T>
                  </View>
                );
              })}
              <Btn sm kind="sec" label="+ Add food" style={{ marginTop: es.length ? 6 : 12 }} onPress={() => { setSel({}); setPicker(m); }} />
            </Card>
          );
        })}
      </>
    );
  }

  // ---------- Progress tab: graphs ----------
  function Graphs() {
    const days = Array.from({ length: range }, (_, i) => { const d = dt(todayStr); d.setDate(d.getDate() - (range - 1 - i)); return d; });
    const rows = days.map((d) => {
      const ds = fmt(d), l = S.log[ds] || [], t = totals(S, l);
      return { ds, d, logged: l.length > 0, cal: t.cal, p: t.p };
    });
    const lab = (d: Date) => range === 7 ? d.toLocaleDateString(undefined, { weekday: 'narrow' }) : String(d.getDate());
    const calPts: Point[] = rows.map((r) => ({ ds: r.ds, label: lab(r.d), value: r.cal, logged: r.logged }));
    const pPts: Point[] = rows.map((r) => ({ ds: r.ds, label: lab(r.d), value: r.p, logged: r.logged }));
    const logged = rows.filter((r) => r.logged), n = logged.length;
    const tc = S.targets.cal, tp = S.targets.p || 0;
    const deficitDays = logged.filter((r) => Math.round(r.cal) < tc).length;
    const avg = (k: 'cal' | 'p') => (n ? logged.reduce((a, r) => a + r[k], 0) / n : 0);
    const nice = (ds: string) => dt(ds).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
    const Tile = ({ label, value, sub }: { label: string; value: string; sub: string }) => (
      <View style={{ flex: 1, minWidth: 0, backgroundColor: C.surface, borderRadius: 14, padding: 10 }}>
        <T muted>{label}</T>
        <T w={800} style={{ fontSize: 18, lineHeight: 24 }}>{value}</T>
        <T muted style={{ fontSize: 12.8 }}>{sub}</T>
      </View>
    );
    return (
      <>
        <View style={[s.chips, { marginTop: 0, marginBottom: 12 }]}>
          {([7, 30] as const).map((r) => <Chip key={r} label={'Last ' + r + ' days'} on={range === r} onPress={() => { setRange(r); setSelCal(null); setSelP(null); }} />)}
        </View>
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
          <Tile label="Avg calories" value={n ? fmtInt(avg('cal')) : '–'} sub="kcal a day" />
          <Tile label="Deficit days" value={n ? deficitDays + ' / ' + n : '–'} sub="days logged" />
          <Tile label="Avg protein" value={n ? String(r1(avg('p'))) : '–'} sub="g a day" />
        </View>
        <Card>
          <T w={700} style={[s.h2, { marginBottom: 4 }]}>Calories</T>
          <DailyBars
            points={calPts} target={tc} unit="kcal" selected={selCal} onSelect={setSelCal}
            colorFor={(v) => (Math.round(v) > tc ? C.surplus : C.deficit)}
            caption={(p) => !p.logged ? nice(p.ds) + ' · nothing logged'
              : nice(p.ds) + ' · ' + fmtInt(p.value) + ' kcal · ' + (Math.round(p.value) > tc ? fmtInt(p.value - tc) + ' over' : fmtInt(tc - p.value) + ' under')}
          />
          <Legend items={[[C.deficit, 'Deficit (at or under target)'], [C.surplus, 'Surplus (over target)']]} />
        </Card>
        <Card>
          <T w={700} style={[s.h2, { marginBottom: 4 }]}>Protein</T>
          <DailyBars
            points={pPts} target={tp} unit="g" selected={selP} onSelect={setSelP}
            colorFor={() => C.protein}
            caption={(p) => !p.logged ? nice(p.ds) + ' · nothing logged'
              : nice(p.ds) + ' · ' + r1(p.value) + ' g' + (tp ? ' · ' + (p.value >= tp ? 'target reached' : r1(tp - p.value) + ' g to go') : '')}
          />
        </Card>
        <T w={700} style={[s.h2, { marginTop: 8, marginBottom: 10 }]}>Month</T>
      </>
    );
  }

  // ---------- Month calendar (inside Progress tab) ----------
  function Month() {
    const { y, m } = cm, off = (new Date(y, m, 1).getDay() + 6) % 7, dim = new Date(y, m + 1, 0).getDate();
    let n = 0; const mt: Record<string, number> = {};
    const cells: (number | null)[] = [...Array(off).fill(null), ...Array.from({ length: dim }, (_, i) => i + 1)];
    while (cells.length % 7) cells.push(null);
    const info: Record<number, { cal: number; p: number } | null> = {};
    for (let i = 1; i <= dim; i++) {
      const l = S.log[fmt(new Date(y, m, i))] || [];
      if (l.length) { const t = totals(S, l); n++; NUT.forEach((x) => (mt[x[0]] = (mt[x[0]] || 0) + t[x[0]])); info[i] = { cal: t.cal, p: t.p }; } else info[i] = null;
    }
    const shift = (dv: number) => { const d = new Date(y, m + dv, 1); setCm({ y: d.getFullYear(), m: d.getMonth() }); };
    return (
      <>
        {Graphs()}
        <DateBar label={new Date(y, m, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })} prev="Previous month" next="Next month" onPrev={() => shift(-1)} onNext={() => shift(1)} />
        <View style={{ gap: 4, marginBottom: 12 }}>
          <View style={{ flexDirection: 'row', gap: 4 }}>{WD.map((w, i) => <T key={i} muted style={{ flex: 1, textAlign: 'center', fontSize: 12.8 }}>{w}</T>)}</View>
          {chunk(cells, 7).map((wk, wi) => (
            <View key={wi} style={{ flexDirection: 'row', gap: 4 }}>
              {wk.map((i, k) => {
                if (!i) return <View key={k} style={{ flex: 1 }} />;
                const ds = fmt(new Date(y, m, i)), d = info[i], ink = d ? C.accentInk : C.ink;
                return (
                  <Pressable key={k} onPress={() => { setDate(ds); go('today'); }}
                    style={{ flex: 1, minWidth: 0, minHeight: 58, borderRadius: 8, paddingVertical: 5, paddingHorizontal: 1, alignItems: 'center', gap: 1,
                      backgroundColor: d ? C.yellow : C.surface, borderWidth: 2, borderColor: ds === todayStr ? C.ink : 'transparent' }}>
                    <T w={700} style={{ fontSize: 13.6, lineHeight: 17, color: ink }}>{i}</T>
                    {d && <T style={{ fontSize: 10.9, lineHeight: 14, color: ink }}>{Math.round(d.cal)}</T>}
                    {d && <T style={{ fontSize: 10.9, lineHeight: 14, color: ink }}>{r1(d.p)}g</T>}
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>
        <Card>
          <T w={700} style={s.h2}>Month summary</T>
          <T muted style={{ marginTop: 4 }}>Yellow days have food logged. Each box shows kcal and protein. Tap a day to open it.</T>
          {!n ? <T style={{ marginTop: 10 }}>No food logged this month yet.</T> : (
            <>
              <View style={{ alignItems: 'center', marginVertical: 12 }}>
                <T serif style={{ fontSize: 41.6, lineHeight: 46, color: C.accent }}>{fmtInt(mt.cal)}</T>
                <T>kcal this month</T>
                <T muted>{n} days logged · {fmtInt(mt.cal / n)} kcal a day on average</T>
              </View>
              {S.show.filter((k) => k !== 'cal').map((k) => {
                const x = nut(k);
                return (
                  <View key={k} style={[s.row, s.line, { paddingVertical: 7 }]}>
                    <T>{x[1]}</T>
                    <T><T w={700}>{r1(mt[k])}</T> {x[2]} <T muted>· {r1(mt[k] / n)} a day</T></T>
                  </View>
                );
              })}
            </>
          )}
        </Card>
      </>
    );
  }

  // ---------- render ----------
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          ref={scroll}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: insets.bottom + 40, paddingHorizontal: 14, width: '100%', maxWidth: 560, alignSelf: 'center' }}
        >
          <View style={{ flexDirection: 'row', gap: 6, backgroundColor: C.surface, borderRadius: 14, padding: 4, marginBottom: 14 }}>
            <Pressable onPress={() => setMenuOpen(!menuOpen)} accessibilityLabel="Menu" accessibilityState={{ expanded: menuOpen }}
              style={{ width: 44, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: menuOpen ? C.inset : 'transparent' }}>
              <IconMenu size={22} />
            </Pressable>
            {([['today', IconToday, 'Today'], ['cal', IconProgress, 'Progress']] as [Tab, typeof IconToday, string][]).map(([k, Ic, l]) => (
              <Pressable key={k} onPress={() => go(k)} accessibilityRole="tab" accessibilityState={{ selected: tab === k }}
                style={{ flex: 1, flexDirection: 'row', gap: 6, paddingVertical: 10, paddingHorizontal: 4, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: tab === k ? C.accent : 'transparent' }}>
                <Ic size={18} color={tab === k ? C.accentInk : C.muted} />
                <T w={600} style={{ color: tab === k ? C.accentInk : C.muted }}>{l}</T>
              </Pressable>
            ))}
          </View>
          {(pending > 0 || offline) && (
            <Pressable onPress={retry} style={{ marginTop: -6, marginBottom: 10 }}>
              <T muted style={{ textAlign: 'center', fontSize: 12.8 }}>
                {offline ? "Can't reach the server" : 'Saving'}{pending ? ` · ${pending} change${pending > 1 ? 's' : ''} waiting` : ''}{offline ? ' · tap to retry' : '…'}
              </T>
            </Pressable>
          )}
          {tab === 'today' ? Today() : tab === 'cal' ? Month() : tab === 'foods'
            ? <Foods S={S} commit={commit} editing={editing} setEditing={setEditing} delId={delId} setDelId={setDelId} note={note} setNote={setNote} scrollTop={() => scroll.current?.scrollTo({ y: 0, animated: true })} />
            : <Settings S={S} commit={commit} note={note} setNote={setNote} settingsOp={settingsOp} onImported={() => go('today')} setView={act.view} />}
        </ScrollView>
      </KeyboardAvoidingView>

      <Overlay open={menuOpen} from="left" onClose={() => setMenuOpen(false)} label="Menu">
        <View style={{ paddingTop: insets.top + 16 }}>
          <View style={s.hd}>
            <T serif style={{ fontSize: 20.8, lineHeight: 26 }}>Menu</T>
            <Pressable style={s.ib} onPress={() => setMenuOpen(false)} accessibilityLabel="Close menu"><IconClose /></Pressable>
          </View>
          {([['foods', IconFoods, 'Foods', 'Your saved foods and their nutrition'], ['backup', IconSettings, 'Settings', 'Nutrients, targets, calendar view and backup']] as [Tab, typeof IconFoods, string, string][]).map(([k, Ic, title, sub]) => (
            <Pressable key={k} onPress={() => go(k)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.surface, padding: 14, borderRadius: 14, marginBottom: 10, borderWidth: 2, borderColor: tab === k ? C.accent : 'transparent' }}>
              <Ic size={24} color={C.accent} />
              <View style={{ flex: 1 }}><T w={700}>{title}</T><T muted>{sub}</T></View>
            </Pressable>
          ))}
        </View>
      </Overlay>

      <Overlay open={!!picker} from="bottom" onClose={() => { setSel({}); setPicker(null); }} label="Add food">
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flexShrink: 1 }}>
          <View style={s.hd}>
            <View style={{ flex: 1 }}>
              <T serif style={{ fontSize: 20.8, lineHeight: 26 }}>{picker}</T>
              <T muted>Remove what you didn't eat, or tick foods to add.</T>
            </View>
            <Pressable style={s.ib} onPress={() => { setSel({}); setPicker(null); }} accessibilityLabel="Close"><IconClose /></Pressable>
          </View>
          <ScrollView style={{ flexShrink: 1 }} keyboardShouldPersistTaps="handled">
            {(() => {
              const inMeal = (S.log[date] || []).filter((e) => e.meal === picker);
              if (!inMeal.length) return null;
              return (
                <View style={{ marginBottom: 6 }}>
                  <T w={700} style={{ marginBottom: 6 }}>In this meal</T>
                  {inMeal.map((e) => {
                    const f = S.foods.find((x) => x.id === e.foodId);
                    const a = f ? amountOf(f, e.qty) : null;
                    return (
                      <View key={e.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: C.surface, borderRadius: 12, paddingVertical: 10, paddingLeft: 12, paddingRight: 6, marginBottom: 8 }}>
                        <FoodBadge icon={f?.icon} size={34} />
                        <View style={{ flex: 1, minWidth: 0 }}>
                          <T w={600} muted={!f}>{f ? f.name : 'Deleted food'}</T>
                          {f && <T muted>{Math.round((f.n.cal || 0) * e.qty)} kcal · {r1((f.n.p || 0) * e.qty)} g protein</T>}
                        </View>
                        {a && <T w={600}>{unitText(a.amount, a.u)}</T>}
                        <Pressable onPress={() => act.rm(e.id)} accessibilityLabel={'Remove ' + (f ? f.name : 'deleted food')} hitSlop={6}
                          style={{ paddingVertical: 6, paddingHorizontal: 8 }}><IconClose size={20} color={C.muted} /></Pressable>
                      </View>
                    );
                  })}
                  <T w={700} style={{ marginTop: 8, marginBottom: 6 }}>Add foods</T>
                </View>
              );
            })()}
            {!S.foods.length && <T muted style={{ paddingVertical: 10, fontSize: 16 }}>No foods yet. Create your first one in Foods (menu).</T>}
            {S.foods.map((f) => {
              const p = parseUnit(f.unit), u = unitOf(p.u), on = f.id in sel, amt = parseFloat(sel[f.id] ?? '') || 0;
              const setAmt = (v: number) => setSel({ ...sel, [f.id]: String(Math.round(Math.max(u[3], v) * 100) / 100) });
              return (
                <View key={f.id} style={{ backgroundColor: C.surface, borderRadius: 12, paddingVertical: 10, paddingHorizontal: 12, marginBottom: 8,
                  borderWidth: 1, borderColor: on ? C.accent : C.surface }}>
                  <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={f.name}
                    onPress={() => { const n = { ...sel }; if (on) delete n[f.id]; else n[f.id] = String(p.base); setSel(n); }}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    {on ? <IconChecked size={22} color={C.accent} /> : <IconUnchecked size={22} color={C.muted} />}
                    <FoodBadge icon={f.icon} size={34} />
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <T w={600}>{f.name}</T>
                      <T muted>{(f.n.cal || 0) + ' kcal · ' + (f.n.p || 0) + ' g protein · ' + perText(f)}</T>
                    </View>
                  </Pressable>
                  {on && (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10, marginLeft: 32 }}>
                      <Pressable onPress={() => setAmt(amt - u[3])} accessibilityLabel="Less" style={qtyBtn}><T>−</T></Pressable>
                      <TextInput keyboardType="decimal-pad" value={sel[f.id]} selectTextOnFocus accessibilityLabel={'Amount of ' + f.name}
                        onChangeText={(v) => setSel({ ...sel, [f.id]: v })}
                        style={[s.input, { width: 64, paddingVertical: 4, paddingHorizontal: 6, textAlign: 'center' }]} />
                      <Pressable onPress={() => setAmt(amt + u[3])} accessibilityLabel="More" style={qtyBtn}><T>+</T></Pressable>
                      <T muted>{u[amt === 1 ? 1 : 2]}</T>
                      <T muted style={{ marginLeft: 'auto' }}>{Math.round(((f.n.cal || 0) * amt) / p.base)} kcal</T>
                    </View>
                  )}
                </View>
              );
            })}
          </ScrollView>
          <View style={{ paddingTop: 10, paddingBottom: insets.bottom + 14, borderTopWidth: 1, borderTopColor: C.line, marginTop: 4 }}>
            {(() => {
              const n = Object.keys(sel).length;
              const kcal = Object.entries(sel).reduce((t, [id, txt]) => {
                const f = S.foods.find((x) => x.id === id); return f ? t + ((f.n.cal || 0) * (parseFloat(txt) || 0)) / parseUnit(f.unit).base : t;
              }, 0);
              return n > 0 ? (
                <Btn label={'Add ' + n + (n === 1 ? ' food' : ' foods') + ' · ' + Math.round(kcal) + ' kcal'} style={{ alignSelf: 'stretch' }}
                  onPress={() => picker && act.addPicked(picker)} />
              ) : (
                <Btn kind="sec" label="Done" style={{ alignSelf: 'stretch' }} onPress={() => { setSel({}); setPicker(null); }} />
              );
            })()}
          </View>
        </KeyboardAvoidingView>
      </Overlay>

      <Overlay open={sheetOpen} from="bottom" onClose={() => setSheetOpen(false)} label="Nutrition breakdown">
        <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 18 }}>
          <View style={s.hd}>
            <T serif style={{ fontSize: 20.8, lineHeight: 26, flex: 1 }}>{dayLabel()} · nutrition</T>
            <Pressable style={s.ib} onPress={() => setSheetOpen(false)} accessibilityLabel="Close"><IconClose /></Pressable>
          </View>
          {(() => {
            const t = totals(S, S.log[date] || []);
            return S.show.map((k) => {
              const n = nut(k), tg = S.targets[k], v = t[k];
              return (
                <View key={k} style={{ backgroundColor: C.surface, borderRadius: 12, paddingVertical: 10, paddingHorizontal: 12, marginBottom: 8 }}>
                  <View style={s.row}><T>{n[1]}</T><T><T w={700}>{r1(v)}</T> {(tg > 0 ? '/ ' + tg + ' ' : '') + n[2]}</T></View>
                  {tg > 0 && <><Bar v={v} tg={tg} color={k === 'p' ? C.protein : C.accent} /><T muted>{v > tg ? r1(v - tg) + ' ' + n[2] + ' over' : r1(tg - v) + ' ' + n[2] + ' left'}</T></>}
                </View>
              );
            });
          })()}
          <T muted>Add or remove nutrients and set targets in Settings.</T>
        </ScrollView>
      </Overlay>
    </View>
  );
}

const qtyBtn = { width: 30, height: 30, borderRadius: 8, backgroundColor: C.inset, alignItems: 'center' as const, justifyContent: 'center' as const };

// ---------- Foods (from the menu) ----------
function Foods({ S, commit, editing, setEditing, delId, setDelId, note, setNote, scrollTop }: {
  S: State; commit: ReturnType<typeof useStore>['commit']; editing: string | null; setEditing: (v: string | null) => void;
  delId: string | null; setDelId: (v: string | null) => void; note: string; setNote: (v: string) => void; scrollTop: () => void;
}) {
  const e = editing ? S.foods.find((f) => f.id === editing) || null : null;
  const blank = () => { const p = parseUnit(e?.unit || ''); return { name: e?.name || '', icon: e?.icon || '', u: p.u, base: String(p.base), n: Object.fromEntries(Object.entries(e?.n || {}).map(([k, v]) => [k, String(v)])) as Record<string, string> }; };
  const [form, setForm] = useState(blank);
  const [ver, setVer] = useState(0);
  const [iconsOpen, setIconsOpen] = useState(false);
  useEffect(() => { setForm(blank()); setIconsOpen(false); }, [editing, ver]);

  const save = () => {
    const nm = form.name.trim();
    if (!nm) { setNote('Enter a name for the food.'); return; }
    const n = { ...(e ? e.n : {}) };
    S.show.forEach((k) => (n[k] = num(form.n[k] ?? '')));
    const base = num(form.base);
    if (!(base > 0)) { setNote('Enter how much the values are for, like 100 or 1.'); return; }
    const unit = base + ' ' + form.u;
    if (e) {
      const f = { ...e, name: nm, unit, icon: form.icon, n };
      commit({ ...S, foods: S.foods.map((x) => (x.id === e.id ? f : x)) }, [{ method: 'PUT', path: '/api/foods/' + e.id, body: f }]);
    } else {
      const f = { id: uid(), name: nm, unit, icon: form.icon, n };
      commit({ ...S, foods: [...S.foods, f] }, [{ method: 'POST', path: '/api/foods', body: f }]);
    }
    setEditing(null); setVer((v) => v + 1); setNote('Food saved.');
  };
  const del = (id: string) => {
    if (delId !== id) { setDelId(id); return; }
    const log: State['log'] = {};
    Object.keys(S.log).forEach((d) => (log[d] = S.log[d].filter((x) => x.foodId !== id)));
    commit({ ...S, foods: S.foods.filter((f) => f.id !== id), log }, [{ method: 'DELETE', path: '/api/foods/' + id }]);
    setDelId(null);
  };

  return (
    <>
      <Card>
        <T w={700} style={s.h2}>{e ? 'Edit food' : 'New food'}</T>
        <View style={{ marginTop: 10, gap: 8 }}>
          <View>
            <T style={s.label}>Name</T>
            <TextInput style={s.input} value={form.name} onChangeText={(v) => setForm({ ...form, name: v })} placeholder="e.g. Egg and paratha" placeholderTextColor={C.muted} accessibilityLabel="Name" />
          </View>
          <View>
            <T style={s.label}>Icon</T>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <FoodBadge icon={form.icon} size={44} />
              <Btn sm kind="sec" label={iconsOpen ? 'Hide icons' : form.icon ? 'Change icon' : 'Choose an icon'} onPress={() => setIconsOpen(!iconsOpen)} />
              {!!form.icon && <Btn sm kind="sec" label="Remove" onPress={() => setForm({ ...form, icon: '' })} />}
            </View>
            {iconsOpen && (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
                {FOOD_ICONS.map(([k, label, Cmp]) => {
                  const on = form.icon === k;
                  return (
                    <Pressable key={k} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={label}
                      onPress={() => { setForm({ ...form, icon: k }); setIconsOpen(false); }}
                      style={{ width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center',
                        backgroundColor: on ? C.accent : C.inset }}>
                      <Cmp size={24} color={on ? C.accentInk : C.ink} strokeWidth={1.75} absoluteStrokeWidth />
                    </Pressable>
                  );
                })}
              </View>
            )}
          </View>
          <View>
            <T style={s.label}>Measured in</T>
            <View style={s.chips}>
              {UNITS.map((x) => (
                <Chip key={x[0]} label={x[0] === 'g' ? 'grams' : x[2]} on={form.u === x[0]}
                  onPress={() => setForm({ ...form, u: x[0], base: String(x[4]) })} />
              ))}
            </View>
          </View>
          <View>
            <T style={s.label}>The values below are for</T>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <TextInput style={[s.input, { width: 90 }]} keyboardType="decimal-pad" value={form.base} accessibilityLabel="Amount the values are for"
                onChangeText={(v) => setForm({ ...form, base: v })} />
              <T>{unitOf(form.u)[num(form.base) === 1 ? 1 : 2]}</T>
            </View>
          </View>
          {chunk(S.show, 2).map((pair, i) => (
            <View key={i} style={{ flexDirection: 'row', gap: 8 }}>
              {pair.map((k) => {
                const x = nut(k);
                return (
                  <View key={k} style={{ flex: 1 }}>
                    <T style={s.label}>{x[1]} ({x[2]})</T>
                    <TextInput style={s.input} keyboardType="decimal-pad" value={form.n[k] ?? ''} accessibilityLabel={x[1]}
                      onChangeText={(v) => setForm({ ...form, n: { ...form.n, [k]: v } })} />
                  </View>
                );
              })}
              {pair.length === 1 && <View style={{ flex: 1 }} />}
            </View>
          ))}
        </View>
        <T muted style={{ marginTop: 8 }}>Want more nutrients here, like fiber or calcium? Choose them in Settings.</T>
        <View style={[s.row, { marginTop: 12 }]}>
          <Btn label={e ? 'Update food' : 'Save food'} onPress={save} />
          {e && <Btn kind="sec" label="Cancel" onPress={() => { setEditing(null); setNote(''); }} />}
        </View>
        {!!note && <T muted style={{ marginTop: 8 }}>{note}</T>}
      </Card>
      <Card>
        <T w={700} style={s.h2}>My foods ({S.foods.length})</T>
        {!S.foods.length && <T muted style={{ paddingVertical: 10, fontSize: 16 }}>Your list is empty. Add the foods you eat often, then pick them each day.</T>}
        {S.foods.map((f) => (
          <View key={f.id} style={[s.line, s.row, { paddingVertical: 8, gap: 10 }]}>
            <FoodBadge icon={f.icon} size={38} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <T w={600}>{f.name} <T muted>({perText(f)})</T></T>
              <T muted>{S.show.map((k) => { const x = nut(k); return x[1] + ' ' + (f.n[k] || 0) + ' ' + x[2]; }).join(' · ')}</T>
            </View>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              <Btn sm kind="sec" label="Edit" onPress={() => { setEditing(f.id); setNote(''); scrollTop(); }} />
              <Btn sm kind="del" label={delId === f.id ? 'Confirm' : 'Delete'} onPress={() => del(f.id)} />
            </View>
          </View>
        ))}
      </Card>
    </>
  );
}

// ---------- Settings (from the menu) ----------
const ICONS: [AppIconName, string, number][] = [
  ['default', 'New', require('./assets/icon.png')],
  ['classic', 'Classic', require('./assets/icon-classic.png')],
];
function AppIconCard() {
  const [icon, setIconState] = useState<AppIconName>(() => getIcon());
  return (
    <Card>
      <T w={700} style={s.h2}>App icon</T>
      <T muted style={{ marginTop: 4 }}>
        {canChangeIcon ? 'Your home screen icon changes when you leave the app.' : 'You can change the icon in the installed app.'}
      </T>
      <View style={{ flexDirection: 'row', gap: 12, marginTop: 12 }}>
        {ICONS.map(([k, label, img]) => {
          const on = icon === k;
          return (
            <Pressable key={k} accessibilityRole="radio" accessibilityState={{ checked: on, disabled: !canChangeIcon }} accessibilityLabel={label + ' icon'}
              disabled={!canChangeIcon} onPress={() => { setIconState(k); chooseIcon(k); }}
              style={{ alignItems: 'center', gap: 6, padding: 8, borderRadius: 16, borderWidth: 2, borderColor: on ? C.accent : 'transparent', opacity: canChangeIcon || on ? 1 : 0.6 }}>
              <Image source={img} style={{ width: 64, height: 64, borderRadius: 16 }} />
              <T w={on ? 700 : 400} muted={!on}>{label}</T>
            </Pressable>
          );
        })}
      </View>
    </Card>
  );
}

function Settings({ S, commit, note, setNote, settingsOp, onImported, setView }: {
  S: State; commit: ReturnType<typeof useStore>['commit']; note: string; setNote: (v: string) => void;
  settingsOp: (n: State) => { method: string; path: string; body: unknown }; onImported: () => void; setView: (v: CalView) => void;
}) {
  const fromTargets = (st: State) => Object.fromEntries(st.show.map((k) => [k, st.targets[k] ? String(st.targets[k]) : ''])) as Record<string, string>;
  const [tf, setTf] = useState(() => fromTargets(S));
  const [bk, setBk] = useState('');

  // Same rules as readTargets() in the HTML
  const readTargets = () => {
    const targets = { ...S.targets };
    S.show.forEach((k) => {
      const v = parseFloat(tf[k] ?? '');
      if (v > 0) targets[k] = v; else if (k === 'cal') targets.cal = 2000; else if (k === 'p') targets.p = 120; else delete targets[k];
    });
    return targets;
  };
  const tog = (k: string) => {
    let show = [...S.show];
    if (k !== 'cal') {
      const i = show.indexOf(k);
      if (i >= 0) show.splice(i, 1); else show.push(k);
      show = NUT.map((n) => n[0]).filter((x) => show.includes(x));
    }
    const n = { ...S, targets: readTargets(), show };
    commit(n, [settingsOp(n)]); setTf(fromTargets(n)); setNote('');
  };
  const saveTargets = () => {
    const n = { ...S, targets: readTargets() };
    commit(n, [settingsOp(n)]); setTf(fromTargets(n)); setNote('Targets saved.');
  };
  const exportBk = () => {
    const txt = JSON.stringify(S);
    setBk(txt);
    Clipboard.setStringAsync(txt).catch(() => {});
  };
  const importBk = () => {
    try {
      const n = normalize(JSON.parse(bk));
      commit(n, [{ method: 'POST', path: '/api/import', body: n }]);
      setNote('Backup imported.'); onImported();
    } catch {
      setNote('That backup text could not be read. Paste the full text and try again.');
    }
  };

  return (
    <>
      <Card>
        <T w={700} style={s.h2}>Today screen</T>
        <View style={s.chips}>
          {([['day', 'Day only'], ['week', 'Week calendar'], ['month', 'Month calendar']] as [CalView, string][]).map(([v, l]) => (
            <Chip key={v} label={l} on={S.view === v} onPress={() => setView(v)} />
          ))}
        </View>
      </Card>
      <Card>
        <T w={700} style={s.h2}>Today layout</T>
        <T muted style={{ marginTop: 4 }}>Circle: a calorie circle with your nutrients listed beside it. Classic: the big number with nutrient boxes below.</T>
        <View style={s.chips}>
          {([['both', 'Circle'], ['off', 'Classic']] as [Ring, string][]).map(([v, l]) => (
            <Chip key={v} label={l} on={v === 'off' ? S.ring === 'off' : S.ring !== 'off'} onPress={() => { const n = { ...S, ring: v }; commit(n, [settingsOp(n)]); }} />
          ))}
        </View>
      </Card>
      <AppIconCard />
      <Card>
        <T w={700} style={s.h2}>Nutrients to track</T>
        <T muted style={{ marginTop: 4 }}>Selected nutrients appear when you create foods and on the Today screen. Calories always stay on.</T>
        <View style={s.chips}>{NUT.map((x) => <Chip key={x[0]} label={x[1]} on={S.show.includes(x[0])} onPress={() => tog(x[0])} />)}</View>
      </Card>
      <Card>
        <T w={700} style={s.h2}>Daily targets</T>
        <T muted style={{ marginTop: 4 }}>Leave a target empty to track a nutrient without a goal.</T>
        <View style={{ marginTop: 10, gap: 8 }}>
          {chunk(S.show, 2).map((pair, i) => (
            <View key={i} style={{ flexDirection: 'row', gap: 8 }}>
              {pair.map((k) => {
                const x = nut(k);
                return (
                  <View key={k} style={{ flex: 1 }}>
                    <T style={s.label}>{x[1]} ({x[2]})</T>
                    <TextInput style={s.input} keyboardType="decimal-pad" value={tf[k] ?? ''} accessibilityLabel={x[1] + ' target'}
                      onChangeText={(v) => setTf({ ...tf, [k]: v })} />
                  </View>
                );
              })}
              {pair.length === 1 && <View style={{ flex: 1 }} />}
            </View>
          ))}
        </View>
        <Btn label="Save targets" style={{ marginTop: 12 }} onPress={saveTargets} />
        {!!note && <T muted style={{ marginTop: 8 }}>{note}</T>}
      </Card>
      <Card>
        <T w={700} style={s.h2}>Backup</T>
        <T muted style={{ marginVertical: 16 }}>Your data is saved to your online database and on this phone. Tap Show backup to copy a backup of everything. To restore it, paste it below and tap Import.</T>
        <TextInput style={[s.input, { minHeight: 120, fontSize: 12.8, textAlignVertical: 'top' }]} multiline value={bk} onChangeText={setBk} accessibilityLabel="Backup text" />
        <View style={[s.row, { marginTop: 10 }]}>
          <Btn kind="sec" label="Show backup" onPress={exportBk} />
          <Btn label="Import" onPress={importBk} />
        </View>
      </Card>
    </>
  );
}

