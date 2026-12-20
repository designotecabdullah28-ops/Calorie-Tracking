import React from 'react';
import { View } from 'react-native';
import {
  Avocado, Banana, Bean, Beef, Cake, Candy, Cheese, Cherry, Citrus, Coffee, CookingPot, Cookie, Croissant, CupSoda, Cupcake,
  Donut, Drumstick, EggFried, Fish, GlassWater, Grape, Ham, Hamburger, IceCreamCone, LeafyGreen, Milk, Nut, Pizza, Popcorn,
  Salad, Shrimp, Wheat, Wine, Carrot, Popsicle,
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

// Icons you can give a food (Foods > New food). Keys are what gets saved.
export const FOOD_ICONS: [string, string, React.ComponentType<any>][] = [
  ['egg', 'Egg', Egg], ['egg-fried', 'Fried egg', EggFried], ['chicken', 'Chicken', Drumstick], ['beef', 'Beef / steak', Beef],
  ['ham', 'Ham', Ham], ['fish', 'Fish', Fish], ['shrimp', 'Shrimp', Shrimp], ['bread', 'Bread / sandwich', Sandwich],
  ['croissant', 'Bakery', Croissant], ['grain', 'Rice / roti / grains', Wheat], ['pizza', 'Pizza', Pizza], ['burger', 'Burger', Hamburger],
  ['curry', 'Curry / cooked dish', CookingPot], ['soup', 'Soup / daal', Soup], ['salad', 'Salad', Salad], ['greens', 'Greens', LeafyGreen],
  ['carrot', 'Vegetables', Carrot], ['beans', 'Beans / lentils', Bean], ['avocado', 'Avocado', Avocado], ['apple', 'Apple', Apple],
  ['banana', 'Banana', Banana], ['orange', 'Orange / citrus', Citrus], ['grapes', 'Grapes', Grape], ['cherry', 'Berries / cherries', Cherry],
  ['nuts', 'Nuts', Nut], ['milk', 'Milk', Milk], ['cheese', 'Cheese', Cheese], ['icecream', 'Ice cream', IceCreamCone],
  ['popsicle', 'Ice lolly', Popsicle], ['cake', 'Cake', Cake], ['cupcake', 'Cupcake', Cupcake], ['cookie', 'Biscuit / cookie', Cookie],
  ['donut', 'Donut', Donut], ['sweets', 'Sweets', Candy], ['popcorn', 'Snacks', Popcorn], ['coffee', 'Tea / coffee', Coffee],
  ['soda', 'Soft drink', CupSoda], ['water', 'Water / juice', GlassWater], ['wine', 'Wine', Wine], ['meal', 'Meal', Utensils],
];
const FOOD_ICON = Object.fromEntries(FOOD_ICONS.map(([k, , Cmp]) => [k, Cmp]));

// A food's icon in a small rounded tile; an empty tile with a plate icon when none is chosen.
export function FoodBadge({ icon, size = 36 }: { icon?: string; size?: number }) {
  const Cmp = (icon && FOOD_ICON[icon]) || Utensils;
  const set = !!(icon && FOOD_ICON[icon]);
  return (
    <View style={{ width: size, height: size, borderRadius: size / 3.2, backgroundColor: C.inset, alignItems: 'center', justifyContent: 'center' }}>
      <Cmp size={Math.round(size * 0.55)} color={set ? C.accent : C.muted} strokeWidth={1.75} absoluteStrokeWidth />
    </View>
  );
}
