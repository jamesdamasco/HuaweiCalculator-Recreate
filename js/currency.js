import * as storage from './storage.js';

const API = 'https://open.er-api.com/v6/latest/USD';
const CACHE_KEY = 'currency_rates';
const CACHE_TTL = 60 * 60 * 1000; // 1 hour

let rates = null;
let lastUpdated = null;

export async function fetchRates(force = false) {
  const cached = storage.get(CACHE_KEY);
  if (!force && cached && Date.now() - cached.timestamp < CACHE_TTL) {
    rates = cached.rates;
    lastUpdated = cached.timestamp;
    return { rates, lastUpdated, fromCache: true };
  }

  try {
    const res = await fetch(API);
    if (!res.ok) throw new Error('Network error');
    const data = await res.json();
    if (data.result !== 'success') throw new Error('API error');
    rates = data.rates;
    lastUpdated = Date.now();
    storage.set(CACHE_KEY, { rates, timestamp: lastUpdated });
    return { rates, lastUpdated, fromCache: false };
  } catch (e) {
    if (cached) {
      rates = cached.rates;
      lastUpdated = cached.timestamp;
      return { rates, lastUpdated, fromCache: true, error: e.message };
    }
    throw e;
  }
}

export function convert(amount, from, to) {
  if (!rates || !(from in rates) || !(to in rates)) return null;
  // convert via USD
  const inUSD = amount / rates[from];
  return inUSD * rates[to];
}

export function getLastUpdated() {
  return lastUpdated;
}
