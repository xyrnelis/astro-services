import { PLANETS } from '../../calculation/domain/channels.js';
import { asyncOperations, throwIfAborted } from '../async-operation.js';

class EphemerisProviderError extends Error {
  constructor(code, message, cause) {
    super(message, { cause });
    this.code = code;
  }
}

// Swiss-specific names, body IDs, URL and WASM initialization live only here.
// A replacement provider implements calculate(input) with the same normalized result.
export function createEphemerisAdapter(swe, bodies) {
  return {
    source: 'Swiss Ephemeris',
    async calculate({ utc, latitude, longitude, chartMode = 'timed', houseSystem = 'placidus' }) {
      try {
        const julianDay = swe.julianDay(
          utc.getUTCFullYear(), utc.getUTCMonth() + 1, utc.getUTCDate(),
          utc.getUTCHours() + utc.getUTCMinutes() / 60 + utc.getUTCSeconds() / 3600,
        );
        const houses = chartMode === 'timed'
          ? swe.houses(julianDay, latitude, longitude, houseSystem === 'placidus' ? 'P' : 'A') : null;
        const positions = Object.fromEntries(PLANETS.map((planet) => [planet, swe.calc(julianDay, bodies[planet])]));
        return {
          positions,
          cusps: houseSystem === 'placidus' ? houses?.cusps : undefined,
          substituted: houseSystem === 'placidus' ? houses?.substituted : undefined,
          angles: houses ? {
            asc: houses.ascendant, dsc: houses.descendant, mc: houses.midheaven, ic: houses.imumCoeli,
          } : null,
          source: this.source,
        };
      } catch (cause) {
        throw new EphemerisProviderError(
          'ephemeris-calculation-failed',
          'Не удалось рассчитать карту с помощью эфемерид.',
          cause,
        );
      }
    },
  };
}

/** Injectable module loading lets tests exercise bootstrap ownership without a CDN. */
export function createBrowserEphemerisLoader({
  loadModule = () => import(/* @vite-ignore */ 'https://esm.sh/@kuntay/swisseph@0.2.2?bundle'),
  operations = asyncOperations,
} = {}) {
  let provider;
  const initializationKey = Symbol('swiss-ephemeris');

  /**
   * @param {{signal?: AbortSignal}} [options]
   * @returns {Promise<import('../../calculation/astronomy/chart-calculator.js').EphemerisProvider>}
   */
  return async function load({ signal } = {}) {
    throwIfAborted(signal);
    if (provider) return provider;
    return operations.share(initializationKey, async (activeSignal) => {
      if (provider) return provider;
      const downloads = new AbortController();
      const cancel = () => downloads.abort();
      activeSignal.addEventListener('abort', cancel, { once: true });
      try {
        const module = await loadModule();
        throwIfAborted(activeSignal);
        const dataBase = 'https://cdn.jsdelivr.net/npm/@kuntay/swisseph-data@0.2.2/ephe/';
        const files = Object.fromEntries(await Promise.all(
          ['seas_18.se1', 'seorbel.txt'].map(async (name) => {
            try {
              return [name, new Uint8Array(await operations.readBytes(`${dataBase}${name}`, { signal: downloads.signal }))];
            } catch (error) {
              if (error?.operation === 'ephemeris-data') error.detail = `Ephemeris file: ${name}`;
              throw error;
            }
          }),
        ));
        throwIfAborted(activeSignal);
        const swe = await module.createSwissEph({ files });
        const bodies = {
          Sun: module.Body.Sun, Moon: module.Body.Moon,
          Mercury: module.Body.Mercury, Venus: module.Body.Venus,
          Mars: module.Body.Mars, Jupiter: module.Body.Jupiter,
          Saturn: module.Body.Saturn, Uranus: module.Body.Uranus,
          Neptune: module.Body.Neptune, Pluto: module.Body.Pluto,
          Chiron: module.Body.Chiron, Proserpina: module.FictitiousOffset + 17,
        };
        // A factory already running cannot be interrupted. Retain its valid engine.
        provider = createEphemerisAdapter(swe, bodies);
        return provider;
      } catch (cause) {
        throwIfAborted(activeSignal);
        throw new EphemerisProviderError(
          'ephemeris-load-failed',
          'Не удалось загрузить или запустить эфемериды. Повторите попытку.',
          cause,
        );
      } finally {
        downloads.abort();
        activeSignal.removeEventListener('abort', cancel);
      }
    }, { signal });
  };
}

export const getBrowserEphemeris = createBrowserEphemerisLoader();
