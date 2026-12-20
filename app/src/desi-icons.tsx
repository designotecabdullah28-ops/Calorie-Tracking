// Hand-drawn outline icons for Pakistani foods, in the same 24x24 style as Lucide
// (round caps and joins, no fill except small spots).
import React from 'react';
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';

type P = { size?: number; color?: string; strokeWidth?: number; absoluteStrokeWidth?: boolean };
const mk = (draw: React.ReactNode) => ({ size = 24, color = '#000', strokeWidth = 2, absoluteStrokeWidth }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} color={color}
    strokeWidth={absoluteStrokeWidth ? (strokeWidth * 24) / size : strokeWidth} strokeLinecap="round" strokeLinejoin="round">
    {draw}
  </Svg>
);
const dot = (cx: number, cy: number, r = 0.9) => <Circle key={cx + ',' + cy} cx={cx} cy={cy} r={r} fill="currentColor" stroke="none" />;
const BOWL = 'M3 11h18a9 8 0 0 1-18 0Z';

// round flat bread with charred spots
export const Roti = mk(<>
  <Circle cx={12} cy={12} r={9} />
  {dot(8.5, 9)}{dot(13.5, 8)}{dot(15.5, 13)}{dot(10, 14.5)}{dot(12.5, 16.5, 0.7)}{dot(7.5, 12.5, 0.7)}
</>);
// paratha: square folded flatbread with flaky layers
export const Paratha = mk(<>
  <Path d="M5 4.5h14a1.5 1.5 0 0 1 1.5 1.5v12a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 18V6A1.5 1.5 0 0 1 5 4.5Z" />
  <Path d="M7 9c3-1.5 7-1.5 10 0M7 12.5c3 1.5 7 1.5 10 0M7 16c3-1.2 7-1.2 10 0" />
</>);
// naan: tear-drop bread with bubbles
export const Naan = mk(<>
  <Path d="M5 20C2.5 15.5 4 8 10 4.5c4.5-2.5 10-1 10 4C20 14.5 12 21.5 5 20Z" />
  {dot(10, 9)}{dot(14, 7.5)}{dot(12, 13)}{dot(8, 15)}
</>);
// puri: puffed round bread
export const Puri = mk(<>
  <Ellipse cx={12} cy={13} rx={9} ry={6} />
  <Path d="M7 11.5c1.5-2 4-2.8 6.5-2.4" />
</>);
// chawal: bowl with a mound of rice grains
export const Chawal = mk(<>
  <Path d={BOWL} />
  <Path d="M5 11a7 6 0 0 1 14 0" />
  <Path d="M9 8.5l1-.6M13 7.3l1 .3M11 10l1-.3M15.5 9.6l.8.6M7.5 10.2l.6-.6" />
</>);
// biryani / pulao: handi (pot) with rice heaped on top
export const Biryani = mk(<>
  <Path d="M4 11h16v4a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5Z" />
  <Path d="M3 11h18M2 14h2M20 14h2" />
  <Path d="M6 11a6 4.5 0 0 1 12 0" />
  <Path d="M10 8.2l.9-.5M13.5 8l.8.5" />
</>);
// salan / curry: bowl with gravy and steam
export const Salan = mk(<>
  <Path d={BOWL} />
  <Path d="M6.5 14c1.8-1 3.7 1 5.5 0s3.7-1 5.5 0" />
  <Path d="M9 7.5c0-1.6 1.5-1.6 1.5-3.5M13.5 7.5c0-1.6 1.5-1.6 1.5-3.5" />
</>);
// oats / daliya: bowl with flakes and a spoon
export const Oats = mk(<>
  <Path d={BOWL} />
  <Path d="M16 11l3.5-7.5" />
  <Ellipse cx={20} cy={3} rx={1.2} ry={1.8} transform="rotate(25 20 3)" />
  <Ellipse cx={8} cy={9} rx={1.4} ry={0.8} transform="rotate(-20 8 9)" />
  <Ellipse cx={11.8} cy={8.3} rx={1.4} ry={0.8} transform="rotate(15 11.8 8.3)" />
</>);
// chana: bowl of chickpeas
export const Chana = mk(<>
  <Path d={BOWL} />
  <Circle cx={8} cy={9} r={1.6} /><Circle cx={12} cy={8.3} r={1.6} /><Circle cx={16} cy={9} r={1.6} />
</>);
// dahi / raita: small katori with a swirl
export const Dahi = mk(<>
  <Path d="M4 9h16l-1.6 9a2 2 0 0 1-2 1.6H7.6a2 2 0 0 1-2-1.6Z" />
  <Path d="M8.5 12.5c1.5 1 5.5 1 7 0" />
</>);
// seekh kebab on a skewer
export const SeekhKebab = mk(<>
  <Path d="M3 21l3.5-3.5M17.5 6.5L21 3" />
  <Rect x={5} y={10} width={14} height={4} rx={2} transform="rotate(-45 12 12)" />
  <Path d="M9.5 12.6l1.9-1.9M12.6 15.7l1.9-1.9" transform="translate(-1.5 -1.5)" />
</>);
// tikka / boti: cubes on a skewer
export const Tikka = mk(<>
  <Path d="M3 21L21 3" />
  <Rect x={5} y={14} width={5} height={5} rx={1} transform="rotate(-45 7.5 16.5)" />
  <Rect x={9.5} y={9.5} width={5} height={5} rx={1} transform="rotate(-45 12 12)" />
  <Rect x={14} y={5} width={5} height={5} rx={1} transform="rotate(-45 16.5 7.5)" />
</>);
// samosa: triangle pastry with a fold
export const Samosa = mk(<>
  <Path d="M12 3.5L21 19.5H3Z" />
  <Path d="M12 3.5L10 19.5M6.5 15.5l1.4.6M5.4 17.6l1.4.6" />
</>);
// pakora: crispy fritter
export const Pakora = mk(<>
  <Path d="M5 15c-2.2-3.5 1.2-7.8 4.5-6.3 1.6-3 6.8-2.6 7.3 1.3 3 .8 3.2 6-.6 7.1-2 2.1-6.3 2.2-8.2.2-1.5.2-2.6-.8-3-2.3Z" />
  {dot(9, 12)}{dot(13, 10.5)}{dot(14.5, 14)}{dot(10.5, 15.5)}
</>);
// chai: small cup on a saucer with steam
export const Chai = mk(<>
  <Path d="M5 10h11v3a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5Z" />
  <Path d="M16 11h1.5a2.5 2.5 0 0 1 0 5H16" />
  <Path d="M3 21h16" />
  <Path d="M9 7c0-1.4 1.4-1.4 1.4-3M12.5 7c0-1.4 1.4-1.4 1.4-3" />
</>);
// lassi: tall glass with froth and a straw
export const Lassi = mk(<>
  <Path d="M6 6h12l-1.5 14a1.2 1.2 0 0 1-1.2 1H8.7a1.2 1.2 0 0 1-1.2-1Z" />
  <Path d="M6.4 10c2 1 3.6-1 5.6 0s3.6 1 5.6 0" />
  <Path d="M14 6l2.5-4" />
</>);
// jalebi: spiral sweet
export const Jalebi = mk(<>
  <Path d="M12 12a1 1 0 0 1 2 0a2 2 0 0 1-4 0a3 3 0 0 1 6 0a4 4 0 0 1-8 0a5 5 0 0 1 10 0a6 6 0 0 1-12 0" />
</>);
// gulab jamun / mithai: round sweets in a bowl
export const GulabJamun = mk(<>
  <Path d={BOWL} />
  <Circle cx={9} cy={8.6} r={2.4} /><Circle cx={15} cy={8.6} r={2.4} />
</>);
// halwa: sweet in a plate with a spoon
export const Halwa = mk(<>
  <Ellipse cx={12} cy={16} rx={9} ry={3.5} />
  <Path d="M6.5 15.5c0-3 2.5-5 5.5-5s5.5 2 5.5 5" />
  <Path d="M15 10.5l4-6" />
</>);
