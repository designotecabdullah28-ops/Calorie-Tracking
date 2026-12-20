import { requireOptionalNativeModule } from 'expo';

export type AppIconName = 'default' | 'classic';

type Native = { getIcon(): AppIconName; setIcon(name: AppIconName): boolean };
// Only present in the installed Android app (not in Expo Go or the web preview).
const native = requireOptionalNativeModule<Native>('AppIcon');

export const canChangeIcon = !!native;
export const getIcon = (): AppIconName => (native ? native.getIcon() : 'default');
export const setIcon = (name: AppIconName): boolean => (native ? native.setIcon(name) : false);

// Some Android launchers close the app if its icon changes while it is open,
// so a new choice is applied when the app goes to the background.
import { AppState } from 'react-native';
let pending: AppIconName | null = null;
let listening = false;
export function chooseIcon(name: AppIconName) {
  if (!native) return;
  pending = name;
  if (listening) return;
  listening = true;
  AppState.addEventListener('change', (st) => {
    if (st !== 'active' && pending) { const n = pending; pending = null; setIcon(n); }
  });
}
