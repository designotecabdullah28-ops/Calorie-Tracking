import React, { useEffect, useRef } from 'react';
import { Animated, Modal, Pressable, StyleProp, StyleSheet, Text, TextProps, TextStyle, View, ViewStyle } from 'react-native';

// Same palette as the HTML :root variables
export const C = {
  bg: '#1a1a1a', surface: '#303030', inset: '#262626', ink: '#f2efe9', muted: '#9c9a96',
  line: '#454545', accent: '#d97b57', accentInk: '#1a1a1a', danger: '#ff8a7a', yellow: '#f2c230',
  // validated pair (colour-blind safe on the dark surface)
  deficit: '#6c9cf0', surplus: '#ef6b5b',
  good: '#7fcf7a', // solid green for the deficit tag
  protein: '#9d8cf2', // validated against accent for the calorie/protein rings
};
export const FONT = {
  400: 'Figtree_400Regular', 600: 'Figtree_600SemiBold', 700: 'Figtree_700Bold', 800: 'Figtree_800ExtraBold',
  serif: 'Newsreader_500Medium',
} as const;

// Text with the app's default font, size and colour (body: 16px / 1.4)
export function T({ w = 400, serif, muted, style, ...p }: TextProps & { w?: 400 | 600 | 700 | 800; serif?: boolean; muted?: boolean }) {
  return (
    <Text
      {...p}
      style={[
        { fontFamily: serif ? FONT.serif : FONT[w], color: C.ink, fontSize: 16, lineHeight: 22.4 },
        muted && s.muted,
        style,
      ]}
    />
  );
}

type BtnProps = { label: string; onPress: () => void; kind?: 'pri' | 'sec' | 'del'; sm?: boolean; style?: StyleProp<ViewStyle> };
export function Btn({ label, onPress, kind = 'pri', sm, style }: BtnProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        s.btn, sm && s.btnSm,
        kind === 'sec' && s.btnSec, kind === 'del' && s.btnSec,
        pressed && { opacity: 0.75 }, style,
      ]}
    >
      <T w={600} style={[
        { color: kind === 'pri' ? C.accentInk : kind === 'del' ? C.danger : C.accent },
        sm && { fontSize: 14.4, lineHeight: 20 },
      ]}>{label}</T>
    </Pressable>
  );
}

export function Bar({ v, tg, color = C.accent }: { v: number; tg: number; color?: string }) {
  const pct = tg > 0 ? Math.min(100, (v / tg) * 100) : 0;
  return (
    <View style={s.bar}>
      <View style={[s.barFill, { width: `${pct}%`, backgroundColor: color }, v > tg && { backgroundColor: C.danger }]} />
    </View>
  );
}

export function Card({ style, children }: { style?: StyleProp<ViewStyle>; children: React.ReactNode }) {
  return <View style={[s.card, style]}>{children}</View>;
}

export function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: on }} style={[s.chip, on && s.chipOn]}>
      <T w={on ? 600 : 400} style={{ color: on ? C.accentInk : C.muted }}>{label}</T>
    </Pressable>
  );
}

// Slide-in panel over a dark scrim: from the left (menu drawer) or the bottom (nutrition sheet)
export function Overlay({ open, from, onClose, children, label }: {
  open: boolean; from: 'left' | 'bottom'; onClose: () => void; children: React.ReactNode; label: string;
}) {
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (open) { a.setValue(0); Animated.timing(a, { toValue: 1, duration: from === 'left' ? 200 : 220, useNativeDriver: true }).start(); }
  }, [open]);
  if (!open) return null;
  const move = a.interpolate({ inputRange: [0, 1], outputRange: [from === 'left' ? -320 : 600, 0] });
  return (
    <Modal transparent visible animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={s.scrim} onPress={onClose} accessibilityLabel="Close" />
      <Animated.View
        accessibilityLabel={label}
        style={[from === 'left' ? s.drawer : s.sheet, { transform: [from === 'left' ? { translateX: move } : { translateY: move }] }]}
      >
        {children}
      </Animated.View>
    </Modal>
  );
}

export const s = StyleSheet.create({
  muted: { color: C.muted, fontSize: 14.4, lineHeight: 20.2 },
  h2: { fontSize: 16.8, lineHeight: 22 },
  card: { backgroundColor: C.surface, borderRadius: 14, padding: 14, marginBottom: 12 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  btn: { backgroundColor: C.accent, paddingVertical: 10, paddingHorizontal: 14, borderRadius: 10, alignItems: 'center', justifyContent: 'center', alignSelf: 'flex-start' },
  btnSm: { paddingVertical: 6, paddingHorizontal: 10 },
  btnSec: { backgroundColor: 'transparent', borderWidth: 1, borderColor: C.line },
  bar: { height: 8, backgroundColor: C.inset, borderRadius: 5, overflow: 'hidden', marginTop: 8 },
  barFill: { height: '100%', backgroundColor: C.accent, borderRadius: 5 },
  chip: { borderWidth: 1, borderColor: C.line, paddingVertical: 6, paddingHorizontal: 12, borderRadius: 20 },
  chipOn: { backgroundColor: C.accent, borderColor: C.accent },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.6)' },
  drawer: {
    position: 'absolute', top: 0, bottom: 0, left: 0, width: '84%', maxWidth: 300, backgroundColor: C.bg,
    borderRightWidth: 1, borderRightColor: C.line, paddingHorizontal: 14, paddingBottom: 16,
  },
  sheet: {
    position: 'absolute', left: 0, right: 0, bottom: 0, maxHeight: '82%', backgroundColor: C.bg,
    borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingTop: 16, paddingHorizontal: 14,
  },
  hd: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  ib: { backgroundColor: C.surface, borderRadius: 10, width: 42, height: 42, alignItems: 'center', justifyContent: 'center' },
  input: {
    width: '100%', fontFamily: FONT[400], fontSize: 16, color: C.ink, backgroundColor: C.inset,
    borderWidth: 1, borderColor: C.line, borderRadius: 9, padding: 10,
  },
  label: { fontSize: 13.6, lineHeight: 19, color: C.muted, marginBottom: 3 },
  line: { borderTopWidth: 1, borderTopColor: C.line },
});

// Small solid pill in the top-right corner of the Today box: deficit (under calories) or surplus (over)
export function BalanceTag({ left }: { left: number }) {
  const r = Math.round(left);
  const kind = r > 0 ? 'deficit' : r < 0 ? 'surplus' : 'even';
  const col = kind === 'deficit' ? C.good : kind === 'surplus' ? C.surplus : C.accent;
  const label = kind === 'deficit' ? 'Deficit' : kind === 'surplus' ? 'Surplus' : 'On target';
  const icon = kind === 'deficit' ? '▼' : kind === 'surplus' ? '▲' : '●';
  return (
    <View
      accessibilityLabel={label}
      style={{ position: 'absolute', top: 12, right: 12, zIndex: 3, flexDirection: 'row', alignItems: 'center', gap: 5,
        paddingVertical: 4, paddingHorizontal: 10, borderRadius: 999, backgroundColor: col }}
    >
      <Text style={{ color: C.accentInk, fontSize: 9, lineHeight: 11 }}>{icon}</Text>
      <T w={700} style={{ color: C.accentInk, fontSize: 12.8, lineHeight: 17 }}>{label}</T>
    </View>
  );
}

export const ibText: TextStyle = { fontSize: 19.2, lineHeight: 24 };
