import { PLANETS } from '../domain/channels.js';
import { SIGN_NAMES } from '../domain/zodiac-signs.js';
import { resolveChartOptions } from '../domain/chart-options.js';

/** @typedef {import('../domain/chart-options.js').ChartMode} ChartMode */
/** @typedef {import('../domain/chart-options.js').HouseSystem} HouseSystem */
/** @typedef {{asc: number, dsc: number, mc: number, ic: number}} ChartAngles */
/** @typedef {{utc: Date, latitude?: number, longitude?: number, chartMode: ChartMode, houseSystem: HouseSystem}} EphemerisInput */
/** @typedef {{positions: Record<string, {longitude: number}>, angles: ChartAngles | null, cusps?: number[] | null, substituted?: boolean, source?: string}} EphemerisResult */
/** @typedef {{calculate(input: EphemerisInput): Promise<EphemerisResult>, source?: string}} EphemerisProvider */
/** @typedef {{longitude: number, formattedLongitude: string, sign: string, house: number, source: string}} ChartPosition */

export class ChartCalculationError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

function normalizeDegrees(value) {
  return ((value % 360) + 360) % 360;
}

function signFromLongitude(longitude) {
  return SIGN_NAMES[Math.floor(normalizeDegrees(longitude) / 30)];
}

function formatLongitude(longitude) {
  const inSign = normalizeDegrees(longitude) % 30;
  const degrees = Math.floor(inSign);
  const minutesFloat = (inSign - degrees) * 60;
  const minutes = Math.floor(minutesFloat);
  const seconds = Math.min(59, Math.round((minutesFloat - minutes) * 60));
  return `${String(degrees).padStart(2, '0')}°${String(minutes).padStart(2, '0')}′${String(seconds).padStart(2, '0')}″`;
}

function getCusps(cusps) {
  const values = Array.isArray(cusps) ? cusps : [];
  const result = values.length === 13 ? values.slice(1) : values;
  if (result.length !== 12 || Array.from(result).some((cusp) => !Number.isFinite(cusp))) {
    throw new ChartCalculationError('placidus-unavailable', 'Система домов Плацидуса не определена для этих координат и времени.');
  }
  const normalized = result.map(normalizeDegrees);
  let wraps = 0;
  for (let index = 0; index < 12; index += 1) {
    const next = normalized[(index + 1) % 12];
    if (next === normalized[index]) {
      throw new ChartCalculationError('placidus-unavailable', 'Куспиды Плацидуса должны быть различны и следовать зодиакальному порядку.');
    }
    if (next < normalized[index]) wraps += 1;
  }
  if (wraps !== 1) {
    throw new ChartCalculationError('placidus-unavailable', 'Куспиды Плацидуса должны следовать зодиакальному порядку.');
  }
  return normalized;
}

// Numerical consistency tolerance in degrees; never used for house membership or scoring.
const ANGLE_TOLERANCE = 1e-9;

function sameLongitude(first, second) {
  const distance = normalizeDegrees(first - second);
  return Math.min(distance, 360 - distance) <= ANGLE_TOLERANCE;
}

/** @returns {ChartAngles | null} */
function getAngles(angles, chartMode, houseSystem, cusps) {
  if (chartMode === 'cosmogram') {
    if (angles !== null) {
      throw new ChartCalculationError('angles-unavailable', 'Космограмма не должна содержать предполагаемые углы рождения.');
    }
    return null;
  }
  if (!angles || typeof angles !== 'object' || Array.isArray(angles)
    || ['asc', 'dsc', 'mc', 'ic'].some((key) => !Number.isFinite(angles[key]))) {
    throw new ChartCalculationError('angles-unavailable', 'Эфемериды не вернули все требуемые астрономические углы.');
  }
  const normalized = {
    asc: normalizeDegrees(angles.asc), dsc: normalizeDegrees(angles.dsc),
    mc: normalizeDegrees(angles.mc), ic: normalizeDegrees(angles.ic),
  };
  if (!sameLongitude(normalized.dsc, normalized.asc + 180)
    || !sameLongitude(normalized.ic, normalized.mc + 180)) {
    throw new ChartCalculationError('angles-unavailable', 'Противоположные астрономические углы не согласованы.');
  }
  if (houseSystem === 'placidus' && [
    [0, normalized.asc], [6, normalized.dsc], [9, normalized.mc], [3, normalized.ic],
  ].some(([index, angle]) => !sameLongitude(cusps[index], angle))) {
    throw new ChartCalculationError('angles-unavailable', 'Астрономические углы не согласованы с куспидами Плацидуса.');
  }
  return normalized;
}

function houseForLongitude(longitude, cusps) {
  const normalized = normalizeDegrees(longitude);
  for (let index = 0; index < 12; index += 1) {
    const start = cusps[index];
    const end = cusps[(index + 1) % 12];
    const span = normalizeDegrees(end - start);
    const offset = normalizeDegrees(normalized - start);
    if (offset < span || (span === 0 && offset === 0)) {
      return index + 1;
    }
  }
  throw new ChartCalculationError('placidus-unavailable', 'Не удалось определить дом объекта по куспидам Плацидуса.');
}

/**
 * @param {Omit<EphemerisInput, 'chartMode' | 'houseSystem'> & {chartMode?: ChartMode, houseSystem?: HouseSystem}} input
 * @param {EphemerisProvider} ephemeris
 */
export async function calculateChart(input, ephemeris) {
  const { chartMode, houseSystem } = resolveChartOptions(input);
  if (chartMode === 'timed' && (!Number.isFinite(input.latitude) || Math.abs(input.latitude) > 90
    || !Number.isFinite(input.longitude) || Math.abs(input.longitude) > 180)) {
    throw new ChartCalculationError('invalid-location', 'Для карты с известным временем нужны допустимые географические координаты.');
  }
  const raw = await ephemeris.calculate({ ...input, chartMode, houseSystem });
  if (houseSystem === 'placidus' && raw.substituted) {
    throw new ChartCalculationError('placidus-unavailable', 'Плацидус не определён для этих координат: эфемериды предлагают другую систему домов.');
  }
  let cusps;
  if (houseSystem === 'placidus') {
    cusps = getCusps(raw.cusps);
  } else {
    const sun = raw.positions?.Sun?.longitude;
    if (!Number.isFinite(sun)) {
      throw new ChartCalculationError('body-unavailable', 'Эфемериды не вернули положение: Sun.');
    }
    const start = Math.floor(normalizeDegrees(sun) / 30) * 30;
    cusps = Array.from({ length: 12 }, (_, index) => (start + index * 30) % 360);
  }
  /** @type {Record<string, ChartPosition>} */
  const positions = {};

  for (const planet of PLANETS) {
    const longitude = raw.positions?.[planet]?.longitude;
    if (!Number.isFinite(longitude)) {
      throw new ChartCalculationError('body-unavailable', `Эфемериды не вернули положение: ${planet}.`);
    }
    positions[planet] = {
      longitude: normalizeDegrees(longitude),
      formattedLongitude: formatLongitude(longitude),
      sign: signFromLongitude(longitude),
      house: houseForLongitude(longitude, cusps),
      source: raw.source ?? ephemeris.source ?? 'Unknown ephemeris',
    };
  }
  const angles = getAngles(raw.angles, chartMode, houseSystem, cusps);
  return { positions, cusps, angles, houseSystem, source: raw.source ?? ephemeris.source ?? 'Unknown ephemeris' };
}

