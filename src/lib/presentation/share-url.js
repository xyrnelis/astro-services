import { resolveChartOptions } from '../calculation/domain/chart-options.js';

/** @typedef {import('../application/contracts.ts').CalculationRequest} CalculationRequest */
/** @typedef {import('../application/contracts.ts').BirthCity} BirthCity */
/** @typedef {Omit<CalculationRequest, 'chartMode' | 'houseSystem'> & Partial<Pick<CalculationRequest, 'chartMode' | 'houseSystem'>>} SharedBirthInput */

const requiredParameters = ['d', 't', 'c', 'la', 'lo', 'z'];
const stateParameters = [...requiredParameters, 'o', 'm', 'hs'];

export class ShareUrlError extends Error {}

function numberParameter(value, name, min, max) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < min || parsed > max) {
    throw new ShareUrlError(`В ссылке указано некорректное значение ${name}.`);
  }
  return parsed;
}

/**
 * Returns validated shared data; legacy URLs may omit chart options.
 * @param {string} search
 * @returns {(SharedBirthInput & {time: string | null, city: BirthCity | null, utcOffset: string | null}) | null}
 */
export function readSharedBirth(search) {
  const parameters = new URLSearchParams(search);
  const hasState = stateParameters.some((name) => parameters.has(name));
  if (!hasState) return null;

  let options;
  try {
    options = resolveChartOptions({ chartMode: parameters.get('m') ?? undefined, houseSystem: parameters.get('hs') ?? undefined });
  } catch {
    throw new ShareUrlError('Invalid chart mode or house system.');
  }
  const required = options.chartMode === 'timed' ? requiredParameters : ['d'];
  const hasCity = ['c', 'la', 'lo', 'z'].some((name) => parameters.has(name));
  if (required.some((name) => !parameters.get(name)) || (hasCity && ['c', 'la', 'lo', 'z'].some((name) => !parameters.get(name)))) {
    throw new ShareUrlError('Ссылка содержит неполные данные рождения.');
  }

  const date = parameters.get('d');
  const time = options.chartMode === 'timed' ? parameters.get('t') : null;
  const cityLabel = parameters.get('c')?.trim();
  const timeZone = parameters.get('z')?.trim();
  const utcOffset = parameters.get('o');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || (options.chartMode === 'timed' && !/^\d{2}:\d{2}$/.test(time))) {
    throw new ShareUrlError('В ссылке указаны некорректные дата или время.');
  }
  if (hasCity && (!cityLabel || cityLabel.length > 200 || !timeZone || timeZone.length > 100)) {
    throw new ShareUrlError('В ссылке указаны некорректные данные города.');
  }
  if (utcOffset !== null && !/^[+-]\d{2}:\d{2}$/.test(utcOffset)) {
    throw new ShareUrlError('В ссылке указан некорректный UTC-offset.');
  }

  return {
    date,
    time,
    city: hasCity ? {
      label: cityLabel,
      latitude: numberParameter(parameters.get('la'), 'широты', -90, 90),
      longitude: numberParameter(parameters.get('lo'), 'долготы', -180, 180),
      timeZone,
    } : null,
    utcOffset,
    ...(parameters.has('m') || parameters.has('hs') ? options : {}),
  };
}

/**
 * @param {string | URL} url
 * @param {SharedBirthInput} birth
 */
export function writeSharedBirth(url, { date, time, city, utcOffset, chartMode, houseSystem }) {
  const options = resolveChartOptions({ chartMode, houseSystem });
  const nextUrl = new URL(url);
  stateParameters.forEach((name) => nextUrl.searchParams.delete(name));
  nextUrl.searchParams.set('d', date);
  if (options.chartMode === 'timed') nextUrl.searchParams.set('t', time);
  if (city) {
    nextUrl.searchParams.set('c', city.label);
    nextUrl.searchParams.set('la', city.latitude.toFixed(4));
    nextUrl.searchParams.set('lo', city.longitude.toFixed(4));
    nextUrl.searchParams.set('z', city.timeZone);
  }
  if (options.chartMode === 'timed' && utcOffset) nextUrl.searchParams.set('o', utcOffset);
  if (chartMode || houseSystem) {
    nextUrl.searchParams.set('m', options.chartMode);
    nextUrl.searchParams.set('hs', options.houseSystem);
  }
  return nextUrl;
}

export function clearSharedBirth(url) {
  const nextUrl = new URL(url);
  stateParameters.forEach((name) => nextUrl.searchParams.delete(name));
  return nextUrl;
}
