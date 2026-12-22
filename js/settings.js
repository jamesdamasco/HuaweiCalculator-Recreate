import * as storage from './storage.js';
import { setTheme } from './theme.js';

const defaults = {
  theme: 'system',
  sound: false,
  haptic: true,
  precision: 'auto',
  angle: 'deg',
};

export function load() {
  return {
    theme: storage.get('theme', defaults.theme),
    sound: storage.get('sound', defaults.sound),
    haptic: storage.get('haptic', defaults.haptic),
    precision: storage.get('precision', defaults.precision),
    angle: storage.get('angle', defaults.angle),
  };
}

export function save(key, value) {
  storage.set(key, value);
  if (key === 'theme') setTheme(value);
}

export function clearData() {
  storage.clearAll();
}
