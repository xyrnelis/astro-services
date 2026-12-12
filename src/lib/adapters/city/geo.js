import { asyncOperations, throwIfAborted } from '../async-operation.js';

const GEOCODING_ENDPOINT = 'https://geocoding-api.open-meteo.com/v1/search';

export function normalizeCityMatches(payload) {
  return (payload.results ?? []).flatMap((match) => (match.timezone ? [{
    label: [match.name, match.country].filter(Boolean).join(', '),
    latitude: match.latitude,
    longitude: match.longitude,
    timeZone: match.timezone,
  }] : []));
}

export function createCitySearch({ operations = asyncOperations } = {}) {
  return async function search(query, { signal } = {}) {
    throwIfAborted(signal);
    const normalized = query.trim();
    if (normalized.length < 2) return [];
    const url = new URL(GEOCODING_ENDPOINT);
    url.search = new URLSearchParams({ name: normalized, count: '5', language: 'ru', format: 'json' }).toString();
    const payload = await operations.readCityJson(url, { signal });
    throwIfAborted(signal);
    return normalizeCityMatches(payload);
  };
}
export const searchCity = createCitySearch();
