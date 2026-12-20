import React from 'react';
import { View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { C, T } from './ui';

function Arc({ size, r, stroke, pct, color }: { size: number; r: number; stroke: number; pct: number; color: string }) {
  const c = 2 * Math.PI * r, p = Math.max(0, Math.min(1, pct));
  return (
    <>
      <Circle cx={size / 2} cy={size / 2} r={r} stroke={C.inset} strokeWidth={stroke} fill="none" />
      {p > 0 && (
        <Circle
          cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none"
          strokeDasharray={`${c * p} ${c}`} strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      )}
    </>
  );
}

// Circle chart for the Today box: outer ring = calories, optional inner ring = protein.
// The remaining calories number sits in the middle.
export function CalorieRing({
  eaten, target, protein, proteinTarget, withProtein, left, size = 200,
}: { eaten: number; target: number; protein: number; proteinTarget: number; withProtein: boolean; left: number; size?: number }) {
  const k = size / 200, sw = Math.round(12 * k), gap = Math.round(6 * k);
  const rOuter = (size - sw) / 2, rInner = rOuter - sw - gap;
  const over = left < 0;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Arc size={size} r={rOuter} stroke={sw} pct={target > 0 ? eaten / target : 0} color={over ? C.surplus : C.accent} />
        {withProtein && <Arc size={size} r={rInner} stroke={sw - 2} pct={proteinTarget > 0 ? protein / proteinTarget : 0} color={C.protein} />}
      </Svg>
      <T serif style={{ fontSize: 46 * k, lineHeight: 52 * k, color: over ? C.danger : C.accent }}>{Math.round(Math.abs(left)).toLocaleString()}</T>
      <T style={{ fontSize: 14.4 * Math.max(k, 0.85), lineHeight: 19 * Math.max(k, 0.85) }}>kcal {over ? 'over' : 'left'}</T>
    </View>
  );
}

// Labels under the ring so each ring is named, not colour-only
export function RingLegend({ rows }: { rows: { color: string; label: string; value: string }[] }) {
  return (
    <View style={{ flexDirection: 'row', gap: 16, marginTop: 4, flexWrap: 'wrap', justifyContent: 'center' }}>
      {rows.map((r) => (
        <View key={r.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: r.color }} />
          <T muted>{r.label} <T w={600} style={{ fontSize: 14.4 }}>{r.value}</T></T>
        </View>
      ))}
    </View>
  );
}
