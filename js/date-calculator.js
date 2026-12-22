export function daysBetween(from, to) {
  const d1 = new Date(from);
  const d2 = new Date(to);
  if (isNaN(d1) || isNaN(d2)) return null;
  const ms = Math.abs(d2 - d1);
  return Math.round(ms / 86400000);
}

export function addDays(dateStr, days) {
  const d = new Date(dateStr);
  if (isNaN(d)) return null;
  d.setDate(d.getDate() + Number(days));
  return formatDate(d);
}

export function subtractDays(dateStr, days) {
  return addDays(dateStr, -Number(days));
}

export function detailedDiff(from, to) {
  const d1 = new Date(from);
  const d2 = new Date(to);
  if (isNaN(d1) || isNaN(d2)) return null;
  let start = d1 < d2 ? d1 : d2;
  let end = d1 < d2 ? d2 : d1;

  let years = end.getFullYear() - start.getFullYear();
  let months = end.getMonth() - start.getMonth();
  let days = end.getDate() - start.getDate();

  if (days < 0) {
    months--;
    const prev = new Date(end.getFullYear(), end.getMonth(), 0);
    days += prev.getDate();
  }
  if (months < 0) {
    years--;
    months += 12;
  }
  const totalDays = daysBetween(from, to);
  const weeks = Math.floor(totalDays / 7);
  return { years, months, days, totalDays, weeks };
}

function formatDate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
