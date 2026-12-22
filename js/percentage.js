export function percentOf(percent, of) {
  return (percent / 100) * of;
}

export function increaseBy(base, percent) {
  return base * (1 + percent / 100);
}

export function decreaseBy(base, percent) {
  return base * (1 - percent / 100);
}

export function difference(a, b) {
  if (a === 0) return NaN;
  return ((b - a) / Math.abs(a)) * 100;
}
