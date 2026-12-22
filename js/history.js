import * as storage from './storage.js';

const MAX = 50;
let items = storage.get('history', []);

export function getAll() {
  return [...items];
}

export function add(expression, result) {
  // prevent exact duplicate consecutive
  if (items.length && items[0].expression === expression && items[0].result === result) {
    return;
  }
  items.unshift({
    id: Date.now() + Math.random().toString(36).slice(2, 7),
    expression,
    result,
    timestamp: Date.now(),
  });
  if (items.length > MAX) items = items.slice(0, MAX);
  storage.set('history', items);
}

export function remove(id) {
  items = items.filter(i => i.id !== id);
  storage.set('history', items);
}

export function clear() {
  items = [];
  storage.set('history', []);
}
