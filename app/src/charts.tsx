import React from 'react';
import { Pressable, View } from 'react-native';
import { C, T } from './ui';

export type Point = { ds: string; label: string; value: number; logged: boolean };

const H = 150; // plot height

// Single-series daily bar chart with a dashed target line.
// Tap a bar to select it; the caption above shows that day's value.
export function DailyBars({
  points, target, unit, selected, onSelect, colorFor, caption,
}: {
  points: Point[]; target: number; unit: string; selected: string | null;
  onSelect: (ds: string) => void; colorFor: (v: number) => string; caption: (p: Point) => string;
}) {
  const max = Math.max(target * 1.15, ...points.map((p) => p.value * 1.08), 1);
  const sel = points.find((p) => p.ds === selected) || points[points.length - 1];
  const many = points.length > 10;
  const tgY = target > 0 ? (target / max) * H : 0;

  return (
    <View>
      <T muted style={{ marginBottom: 8, minHeight: 20 }}>{sel ? caption(sel) : ' '}</T>
      <View style={{ height: H, flexDirection: 'row', alignItems: 'flex-end', gap: many ? 2 : 6 }}>
        {/* target line */}
        {target > 0 && (
          <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: tgY, flexDirection: 'row', justifyContent: 'space-between', overflow: 'hidden', zIndex: 2 }}>
            {Array.from({ length: 40 }, (_, i) => <View key={i} style={{ width: 4, height: 1.5, backgroundColor: C.muted }} />)}
          </View>
        )}
        {points.map((p) => {
          const h = p.logged ? Math.max(4, (p.value / max) * H) : 0;
          const on = sel?.ds === p.ds;
          return (
            <Pressable
              key={p.ds}
              onPress={() => onSelect(p.ds)}
              accessibilityLabel={caption(p)}
              hitSlop={{ top: 10, bottom: 10 }}
              style={{ flex: 1, height: H, justifyContent: 'flex-end', borderRadius: 4, backgroundColor: on ? 'rgba(255,255,255,0.05)' : 'transparent' }}
            >
              {p.logged ? (
                <View style={{ height: h, backgroundColor: colorFor(p.value), borderTopLeftRadius: 4, borderTopRightRadius: 4, opacity: on ? 1 : 0.85 }} />
              ) : (
                <View style={{ height: 2, backgroundColor: C.line, borderRadius: 1 }} />
              )}
            </Pressable>
          );
        })}
      </View>
      {/* baseline + labels */}
      <View style={{ height: 1, backgroundColor: C.line }} />
      <View style={{ flexDirection: 'row', gap: many ? 2 : 6, marginTop: 6 }}>
        {points.map((p, i) => (
          <T key={p.ds} numberOfLines={1} style={{ flex: 1, textAlign: 'center', fontSize: 10.9, lineHeight: 14,
            color: sel?.ds === p.ds ? C.ink : C.muted, overflow: 'visible' }}>
            {!many || i % 5 === 0 || i === points.length - 1 ? p.label : ''}
          </T>
        ))}
      </View>
      {target > 0 && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 }}>
          <View style={{ flexDirection: 'row', gap: 2 }}>{[0, 1, 2].map((i) => <View key={i} style={{ width: 4, height: 1.5, backgroundColor: C.muted }} />)}</View>
          <T muted style={{ fontSize: 12.8 }}>Target {target.toLocaleString()} {unit}</T>
        </View>
      )}
    </View>
  );
}

export function Legend({ items }: { items: [string, string][] }) {
  return (
    <View style={{ flexDirection: 'row', gap: 14, marginTop: 6, flexWrap: 'wrap' }}>
      {items.map(([col, label]) => (
        <View key={label} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: col }} />
          <T muted style={{ fontSize: 12.8 }}>{label}</T>
        </View>
      ))}
    </View>
  );
}
