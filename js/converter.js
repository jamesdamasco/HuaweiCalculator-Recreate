const UNITS = {
  length: {
    mm: 0.001, cm: 0.01, m: 1, km: 1000,
    in: 0.0254, ft: 0.3048, yd: 0.9144, mi: 1609.344,
  },
  weight: {
    mg: 0.000001, g: 0.001, kg: 1, oz: 0.0283495,
    lb: 0.453592, t: 1000,
  },
  temperature: null, // special
  area: {
    m2: 1, km2: 1e6, ha: 10000, acre: 4046.86, ft2: 0.092903,
  },
  volume: {
    ml: 0.001, l: 1, m3: 1000, gal: 3.78541, cup: 0.236588,
  },
  speed: {
    mps: 1, kph: 1 / 3.6, mph: 0.44704,
  },
  time: {
    s: 1, min: 60, h: 3600, d: 86400, wk: 604800,
  },
  data: {
    bit: 1, B: 8, KB: 8 * 1024, MB: 8 * 1024 ** 2,
    GB: 8 * 1024 ** 3, TB: 8 * 1024 ** 4,
  },
};

const LABELS = {
  length: { mm: 'Millimeter', cm: 'Centimeter', m: 'Meter', km: 'Kilometer', in: 'Inch', ft: 'Foot', yd: 'Yard', mi: 'Mile' },
  weight: { mg: 'Milligram', g: 'Gram', kg: 'Kilogram', oz: 'Ounce', lb: 'Pound', t: 'Metric ton' },
  temperature: { C: 'Celsius', F: 'Fahrenheit', K: 'Kelvin' },
  area: { m2: 'Square meter', km2: 'Square kilometer', ha: 'Hectare', acre: 'Acre', ft2: 'Square foot' },
  volume: { ml: 'Milliliter', l: 'Liter', m3: 'Cubic meter', gal: 'Gallon', cup: 'Cup' },
  speed: { mps: 'm/s', kph: 'km/h', mph: 'mph' },
  time: { s: 'Second', min: 'Minute', h: 'Hour', d: 'Day', wk: 'Week' },
  data: { bit: 'Bit', B: 'Byte', KB: 'Kilobyte', MB: 'Megabyte', GB: 'Gigabyte', TB: 'Terabyte' },
};

export function getCategories() {
  return Object.keys(UNITS);
}

export function getUnits(category) {
  if (category === 'temperature') return LABELS.temperature;
  return LABELS[category] || {};
}

export function convert(category, value, from, to) {
  if (isNaN(value)) return NaN;
  if (category === 'temperature') {
    return convertTemp(value, from, to);
  }
  const factors = UNITS[category];
  if (!factors || !(from in factors) || !(to in factors)) return NaN;
  const base = value * factors[from];
  return base / factors[to];
}

function convertTemp(value, from, to) {
  let c;
  if (from === 'C') c = value;
  else if (from === 'F') c = (value - 32) * 5 / 9;
  else if (from === 'K') c = value - 273.15;
  else return NaN;

  if (to === 'C') return c;
  if (to === 'F') return c * 9 / 5 + 32;
  if (to === 'K') return c + 273.15;
  return NaN;
}
