import React from 'react';
import {
  Apple, ChartColumn, Circle, CircleCheck, ChevronLeft, ChevronRight, Egg, Menu, Sandwich, Settings, Soup, Sun, Utensils, X,
} from 'lucide-react-native';
import { C } from './ui';

// Simple outline icons (Lucide), thin stroke to match the app's light look
type P = { size?: number; color?: string };
const mk = (Cmp: React.ComponentType<any>) => ({ size = 20, color = C.ink }: P) => (
  <Cmp size={size} color={color} strokeWidth={1.75} absoluteStrokeWidth />
);

export const IconMenu = mk(Menu);
export const IconClose = mk(X);
export const IconPrev = mk(ChevronLeft);
export const IconNext = mk(ChevronRight);
export const IconToday = mk(Sun);
export const IconProgress = mk(ChartColumn);
export const IconFoods = mk(Utensils);
export const IconSettings = mk(Settings);
export const IconUnchecked = mk(Circle);
export const IconChecked = mk(CircleCheck);

export const MEAL_ICONS: Record<string, (p: P) => React.ReactElement> = {
  Breakfast: mk(Egg),
  Lunch: mk(Sandwich),
  Dinner: mk(Soup),
  Snacks: mk(Apple),
};
