/* Expensive paint effects (blur, layered shadows, hover zoom) are switched off
   where nothing accelerates them: TVs, the Windows app, which renders in
   software, and devices reporting 2 GB of memory or less. */
export function needsLowFx({ tv, software, memory } = {}) {
  return !!tv || !!software || (typeof memory === 'number' && memory <= 2);
}

export function ratingClass(pct) {
  return pct >= 70 ? 'pct-g' : pct >= 50 ? 'pct-a' : 'pct-b';
}

/* Bar lengths as a percentage of the largest value; non-zero rows stay visible. */
export function barRows(entries) {
  const max = entries.reduce((top, [, value]) => Math.max(top, value), 0);
  return entries.map(([label, value]) => ({
    label, value, pct: value > 0 ? Math.max(1, Math.round(value / max * 100)) : 0
  }));
}

/* Text colour with the higher WCAG contrast on an accent-coloured surface. */
export function onAccent(r, g, b) {
  const [lr, lg, lb] = [r, g, b].map(v => (v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const lum = 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
  return 1.05 / (lum + 0.05) >= (lum + 0.05) / 0.0571 ? '#ffffff' : '#141114';
}
