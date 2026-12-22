import * as storage from './storage.js';

let value = storage.get('memory', null);

export function get() {
  return value;
}

export function hasValue() {
  return value !== null && value !== undefined;
}

export function clear() {
  value = null;
  storage.set('memory', null);
}

export function store(n) {
  value = n;
  storage.set('memory', value);
}

export function recall() {
  return value;
}

export function add(n) {
  if (value === null) value = 0;
  value += n;
  storage.set('memory', value);
}

export function subtract(n) {
  if (value === null) value = 0;
  value -= n;
  storage.set('memory', value);
}
