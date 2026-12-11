// @ts-check

import { calculateChart } from '../astronomy/chart-calculator.js';
import { resolveBirthInstant, resolveCosmogramInstant } from '../astronomy/time.js';
import { resolveChartOptions } from '../domain/chart-options.js';
import { findBoundaryMemberships } from '../domain/find-boundary-memberships.js';
import { findReceptionLists } from '../domain/find-receptions.js';
import { calculateCombined } from '../domain/calculate-combined.js';
import { calculatePersonalityCore } from '../domain/calculate-personality-core.js';

/**
 * @typedef {object} NatalRequest
 * @property {string} date
 * @property {string | null} [time]
 * @property {{label: string, latitude: number, longitude: number, timeZone: string} | null} [city]
 * @property {string | null} [utcOffset]
 * @property {import('../domain/chart-options.js').ChartMode} [chartMode]
 * @property {import('../domain/chart-options.js').HouseSystem} [houseSystem]
 */

/**
 * Application-independent calculation workflow. The ephemeris provider supplies
 * raw longitudes/cusps and can be implemented by a browser WASM adapter or a
 * server-side package. Input/output avoid browser- or framework-specific values.
 *
 * @param {NatalRequest} request Serialisable birth input and chart options.
 * @param {import('../astronomy/chart-calculator.js').EphemerisProvider} ephemeris
 */
export async function calculateNatal(request, ephemeris) {
  const options = resolveChartOptions({
    chartMode: request.chartMode,
    houseSystem: request.houseSystem,
  });
  const city = request.city ?? null;
  let birth;
  if (options.chartMode === 'cosmogram') {
    birth = resolveCosmogramInstant(request.date);
  } else {
    if (!city) throw new Error('Сначала выберите город из результатов поиска.');
    birth = resolveBirthInstant({
      date: request.date,
      time: request.time,
      timeZone: city.timeZone,
      utcOffset: request.utcOffset ?? undefined,
    });
  }
  const chart = await calculateChart({
    ...birth,
    ...options,
    latitude: city?.latitude,
    longitude: city?.longitude,
  }, ephemeris);
  const memberships = findBoundaryMemberships(chart.positions, chart.cusps);
  const { receptions, boundaryReceptions } = findReceptionLists(chart.positions, memberships);
  const result = calculateCombined(chart.positions, chart.cusps, memberships, receptions, boundaryReceptions);
  const core = calculatePersonalityCore({ ...chart, houseSystem: options.houseSystem }, {
    memberships, receptions, boundaryReceptions,
  });
  return {
    chart,
    birthDetails: {
      utc: birth.utc.toISOString(),
      appliedOffset: birth.appliedOffset,
      timeZone: birth.timeZone,
      ...options,
      cityLabel: city?.label,
      date: request.date,
      // On the timed path, resolveBirthInstant has validated that the time is present.
      time: options.chartMode === 'cosmogram' ? null : /** @type {string} */ (request.time),
      latitude: city?.latitude,
      longitude: city?.longitude,
    },
    calculation: {
      positions: chart.positions,
      cusps: chart.cusps,
      houseSystem: options.houseSystem,
      core,
      pairs: receptions,
      memberships,
      boundaryReceptions,
      result,
    },
  };
}
