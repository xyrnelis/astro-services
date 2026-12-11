import { PLANETS } from '../../calculation/domain/channels.js';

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
    async calculate({ utc, latitude, longitude, houseSystem = 'placidus' }) {
      try {
        const julianDay = swe.julianDay(
          utc.getUTCFullYear(), utc.getUTCMonth() + 1, utc.getUTCDate(),
          utc.getUTCHours() + utc.getUTCMinutes() / 60 + utc.getUTCSeconds() / 3600,
        );
        const houses = houseSystem === 'placidus' ? swe.houses(julianDay, latitude, longitude, 'P') : null;
        const positions = Object.fromEntries(PLANETS.map((planet) => [planet, swe.calc(julianDay, bodies[planet])]));
        return { positions, cusps: houses?.cusps, substituted: houses?.substituted, source: this.source };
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

let browserEnginePromise;

/** @returns {Promise<import('../../calculation/astronomy/chart-calculator.js').EphemerisProvider>} */
export async function getBrowserEphemeris() {
  if (!browserEnginePromise) {
    browserEnginePromise = (async () => {
      // A URL-only import is intentional: current Swiss WASM package is loaded on demand.
      // Keep CDN/WASM concerns outside the calculation core and route-level modules.
      const module = await import(/* @vite-ignore */ 'https://esm.sh/@kuntay/swisseph@0.2.2?bundle');
      const dataBase = 'https://cdn.jsdelivr.net/npm/@kuntay/swisseph-data@0.2.2/ephe/';
      const files = Object.fromEntries(await Promise.all(
        ['seas_18.se1', 'seorbel.txt'].map(async (name) => {
          const response = await fetch(`${dataBase}${name}`);
          if (!response.ok) throw new Error(`Не удалось загрузить файл эфемерид: ${name}`);
          return [name, new Uint8Array(await response.arrayBuffer())];
        }),
      ));
      const swe = await module.createSwissEph({ files });
      const bodies = {
        Sun: module.Body.Sun,
        Moon: module.Body.Moon,
        Mercury: module.Body.Mercury,
        Venus: module.Body.Venus,
        Mars: module.Body.Mars,
        Jupiter: module.Body.Jupiter,
        Saturn: module.Body.Saturn,
        Uranus: module.Body.Uranus,
        Neptune: module.Body.Neptune,
        Pluto: module.Body.Pluto,
        Chiron: module.Body.Chiron,
        Proserpina: module.FictitiousOffset + 17,
      };
      return createEphemerisAdapter(swe, bodies);
    })().catch((cause) => {
      browserEnginePromise = undefined;
      throw new EphemerisProviderError(
        'ephemeris-load-failed',
        'Не удалось загрузить или запустить эфемериды. Повторите попытку.',
        cause,
      );
    });
  }
  return browserEnginePromise;
}
