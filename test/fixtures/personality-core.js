import { SIGN_NAMES } from '../../src/lib/calculation/domain/zodiac-signs.js';

export function solarChart(overrides = {}) {
  const longitudes = {
    Sun: 130, Mercury: 131, Moon: 100, Venus: 45, Chiron: 190, Mars: 10,
    Pluto: 220, Jupiter: 250, Neptune: 340, Saturn: 280, Uranus: 310, Proserpina: 160,
    ...overrides,
  };
  const sunIndex = Math.floor(longitudes.Sun / 30);
  return {
    houseSystem: 'whole-sign-sun',
    cusps: Array.from({ length: 12 }, (_, index) => ((sunIndex + index) % 12) * 30),
    positions: Object.fromEntries(Object.entries(longitudes).map(([planet, longitude]) => [planet, {
      longitude, sign: SIGN_NAMES[Math.floor(longitude / 30)],
      house: (Math.floor(longitude / 30) - sunIndex + 12) % 12 + 1,
    }])),
  };
}
