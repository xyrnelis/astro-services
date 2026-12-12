import type { CalculationResponse, ChartAngles } from '../application/contracts.ts';
import { DISPLAY_PLANETS } from '../calculation/domain/channels.js';
import { SIGN_NAMES } from '../calculation/domain/zodiac-signs.js';

interface UnitPoint {
  x: number;
  y: number;
}

interface WheelRay<Id> {
  id: Id;
  longitude: number;
  anchor: UnitPoint;
}

interface WheelSector<Id> {
  id: Id;
  startLongitude: number;
  endLongitude: number;
  spanDegrees: number;
  start: UnitPoint;
  end: UnitPoint;
}

interface NatalWheelGeometry {
  referenceLongitude: number;
  zodiacSectors: WheelSector<string>[];
  houseSectors: WheelSector<number>[];
  angles: WheelRay<keyof ChartAngles>[];
  objects: WheelRay<string>[];
}

function normalizeLongitude(longitude: number): number {
  const remainder = longitude % 360;
  return remainder === 0 ? 0 : remainder < 0 ? remainder + 360 : remainder;
}

/** Unit-circle SVG coordinates: reference at left, increasing counterclockwise. */
export function longitudeToPoint(longitude: number, referenceLongitude: number): UnitPoint {
  const radians = (normalizeLongitude(longitude) - normalizeLongitude(referenceLongitude)) * Math.PI / 180;
  return { x: -Math.cos(radians), y: Math.sin(radians) };
}

/** Derive geometry from a completed response; validation stays upstream. */
export function createNatalWheelGeometry(
  { chart, birthDetails }: Pick<CalculationResponse, 'chart' | 'birthDetails'>,
): NatalWheelGeometry {
  const cosmogram = birthDetails.chartMode === 'cosmogram';
  const referenceLongitude = normalizeLongitude(cosmogram ? 0
    : chart.houseSystem === 'placidus' ? chart.angles!.asc : chart.cusps[0]);

  function ray<Id>(id: Id, longitude: number): WheelRay<Id> {
    return { id, longitude: normalizeLongitude(longitude), anchor: longitudeToPoint(longitude, referenceLongitude) };
  }

  function sector<Id>(id: Id, start: number, end: number): WheelSector<Id> {
    return {
      id, startLongitude: normalizeLongitude(start), endLongitude: normalizeLongitude(end),
      spanDegrees: normalizeLongitude(end - start),
      start: longitudeToPoint(start, referenceLongitude), end: longitudeToPoint(end, referenceLongitude),
    };
  }

  const angleIds: (keyof ChartAngles)[] = ['asc', 'dsc', 'mc', 'ic'];
  return {
    referenceLongitude,
    zodiacSectors: SIGN_NAMES.map((sign, index) => sector(sign, index * 30, (index + 1) * 30)),
    houseSectors: cosmogram ? [] : chart.cusps.map((cusp, index) => sector(index + 1, cusp, chart.cusps[(index + 1) % 12])),
    angles: cosmogram ? [] : angleIds.map(id => ray(id, chart.angles![id])),
    objects: DISPLAY_PLANETS.map(id => ray(id, chart.positions[id].longitude)),
  };
}
