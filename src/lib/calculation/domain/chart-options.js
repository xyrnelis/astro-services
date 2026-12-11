/** @typedef {'timed' | 'cosmogram'} ChartMode */
/** @typedef {'placidus' | 'whole-sign-sun'} HouseSystem */

/** @param {{chartMode?: ChartMode, houseSystem?: HouseSystem}} [options] */
export function resolveChartOptions({ chartMode = 'timed', houseSystem } = {}) {
  if (chartMode !== 'timed' && chartMode !== 'cosmogram') {
    throw new Error('Unsupported chart mode.');
  }
  const selected = houseSystem ?? (chartMode === 'timed' ? 'placidus' : 'whole-sign-sun');
  if (!['placidus', 'whole-sign-sun'].includes(selected)
    || (chartMode === 'cosmogram' && selected !== 'whole-sign-sun')) {
    throw new Error('Unsupported house system for chart mode.');
  }
  return { chartMode, houseSystem: selected };
}
