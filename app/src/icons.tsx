import React from 'react';
import { View } from 'react-native';
import {
  Avocado, Banana, Bean, Beef, Cake, Candy, Cheese, Cherry, Citrus, Coffee, CookingPot, Cookie, Croissant, CupSoda, Cupcake,
  Donut, Drumstick, EggFried, Fish, GlassWater, Grape, Ham, Hamburger, IceCreamCone, LeafyGreen, Milk, Nut, Pizza, Popcorn,
  Salad, Shrimp, Wheat, Wine, Carrot, Popsicle,
  Apple, ChartColumn, Circle, CircleCheck, ChevronLeft, ChevronRight, Egg, Menu, Sandwich, Settings, Soup, Sun, Utensils, X,
} from 'lucide-react-native';
import { C } from './ui';
import * as D from './desi-icons';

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
  // Pakistani / desi
  ['roti', 'Roti / chapati', D.Roti], ['paratha', 'Paratha', D.Paratha], ['naan', 'Naan', D.Naan], ['puri', 'Puri', D.Puri],
  ['chawal', 'Chawal (rice)', D.Chawal], ['biryani', 'Biryani / pulao', D.Biryani], ['salan', 'Salan / curry / nihari', D.Salan],
  ['soup', 'Daal / soup / haleem', Soup], ['chana', 'Chana / lobia', D.Chana], ['oats', 'Oats / daliya', D.Oats],
  ['dahi', 'Dahi / raita', D.Dahi], ['kebab', 'Seekh kebab', D.SeekhKebab], ['tikka', 'Tikka / boti', D.Tikka],
  ['samosa', 'Samosa', D.Samosa], ['pakora', 'Pakora', D.Pakora], ['chai', 'Chai', D.Chai], ['lassi', 'Lassi', D.Lassi],
  ['jalebi', 'Jalebi', D.Jalebi], ['gulabjamun', 'Gulab jamun / mithai', D.GulabJamun], ['halwa', 'Halwa / kheer', D.Halwa],
  // protein
  ['egg', 'Egg', Egg], ['egg-fried', 'Fried egg / omelette', EggFried], ['chicken', 'Chicken', Drumstick], ['beef', 'Beef / mutton', Beef],
  ['ham', 'Meat', Ham], ['fish', 'Fish', Fish], ['shrimp', 'Prawns', Shrimp],
  // bakery and fast food
  ['bread', 'Bread / sandwich', Sandwich], ['croissant', 'Bakery', Croissant], ['grain', 'Atta / grains', Wheat],
  ['pizza', 'Pizza', Pizza], ['burger', 'Burger', Hamburger], ['curry', 'Handi / cooked dish', CookingPot],
  // fruit and veg
  ['salad', 'Salad', Salad], ['greens', 'Saag / greens', LeafyGreen], ['carrot', 'Vegetables', Carrot], ['beans', 'Beans / lentils', Bean],
  ['avocado', 'Avocado', Avocado], ['apple', 'Apple', Apple], ['banana', 'Banana', Banana], ['orange', 'Orange / kinnow', Citrus],
  ['grapes', 'Grapes', Grape], ['cherry', 'Berries / cherries', Cherry], ['nuts', 'Nuts / dry fruit', Nut],
  // dairy, sweets, drinks
  ['milk', 'Milk', Milk], ['cheese', 'Cheese', Cheese], ['icecream', 'Ice cream / kulfi', IceCreamCone], ['popsicle', 'Ice lolly', Popsicle],
  ['cake', 'Cake', Cake], ['cupcake', 'Cupcake', Cupcake], ['cookie', 'Biscuit / cookie', Cookie], ['donut', 'Donut', Donut],
  ['sweets', 'Sweets', Candy], ['popcorn', 'Snacks', Popcorn], ['coffee', 'Coffee', Coffee], ['soda', 'Soft drink', CupSoda],
  ['water', 'Water / juice', GlassWater], ['wine', 'Wine', Wine], ['meal', 'Meal', Utensils],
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
