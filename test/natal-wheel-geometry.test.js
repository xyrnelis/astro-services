import { it } from 'node:test';
import assert from 'node:assert/strict';
import { createNatalWheelGeometry, longitudeToPoint } from '../src/lib/presentation/natal-wheel-geometry.ts';
import { DISPLAY_PLANETS, PLANETS } from '../src/lib/calculation/domain/channels.js';
import { SIGN_NAMES } from '../src/lib/calculation/domain/zodiac-signs.js';
import { calculateNatal } from '../src/lib/calculation/use-cases/calculate-natal.js';

function near(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} should be near ${expected}`);
}

function pointNear(actual, expected) {
  near(actual.x, expected.x);
  near(actual.y, expected.y);
}

const cusps = [350, 15, 50, 80, 110, 150, 170, 195, 230, 260, 290, 330];
const angles = { asc: 350, dsc: 170, mc: 260, ic: 80 };
const positions = Object.fromEntries(PLANETS.map((id, index) => [id, { longitude: 10 + index * 25 }]));

async function response(chartMode = 'timed', houseSystem = 'placidus') {
  return calculateNatal({ date: '2000-01-01', time: '12:00', chartMode, houseSystem,
    city: { label: 'Fixture', latitude: 0, longitude: 0, timeZone: 'UTC' } }, {
    calculate: async () => ({ cusps: houseSystem === 'placidus' ? cusps : null,
      angles: chartMode === 'cosmogram' ? null : angles, positions, source: 'Fixture' }),
  });
}

function deepFreeze(value) {
  if (value && typeof value === 'object') {
    Object.values(value).forEach(deepFreeze);
    Object.freeze(value);
  }
  return value;
}

it('maps the reference and quarter-turns to left, bottom, right and top in SVG coordinates', () => {
  for (const reference of [0, 25.123456789, 350]) {
    for (const [offset, expected] of [
      [0, { x: -1, y: 0 }], [90, { x: 0, y: 1 }],
      [180, { x: 1, y: 0 }], [270, { x: 0, y: -1 }],
    ]) pointNear(longitudeToPoint(reference + offset, reference), expected);
  }
  pointNear(longitudeToPoint(-10, 350), { x: -1, y: 0 });
  pointNear(longitudeToPoint(720, -360), { x: -1, y: 0 });
});

it('uses actual ASC for Placidus, retaining all original cusp sectors and angle rays', async () => {
  const result = await response();
  const geometry = createNatalWheelGeometry(result);
  assert.equal(geometry.referenceLongitude, 350);
  assert.deepEqual(geometry.houseSectors.map(sector => sector.id), Array.from({ length: 12 }, (_, index) => index + 1));
  assert.deepEqual(geometry.houseSectors.map(sector => sector.startLongitude), cusps);
  assert.equal(geometry.houseSectors[0].endLongitude, 15);
  assert.equal(geometry.houseSectors[0].spanDegrees, 25);
  assert.equal(geometry.houseSectors[11].endLongitude, 350);
  near(geometry.houseSectors.reduce((sum, sector) => sum + sector.spanDegrees, 0), 360);
  assert.deepEqual(geometry.angles.map(ray => [ray.id, ray.longitude]), Object.entries(angles));
  pointNear(geometry.angles[0].anchor, { x: -1, y: 0 });
  for (const sector of geometry.houseSectors) {
    pointNear(sector.start, longitudeToPoint(sector.startLongitude, 350));
    pointNear(sector.end, longitudeToPoint(sector.endLongitude, 350));
  }
});

it('uses solar cusp 1 as reference while preserving independent astronomical angles', async () => {
  const result = await response('timed', 'whole-sign-sun');
  const geometry = createNatalWheelGeometry(result);
  assert.equal(geometry.referenceLongitude, result.chart.cusps[0]);
  assert.notEqual(geometry.referenceLongitude, result.chart.angles.asc);
  assert.equal(geometry.houseSectors.length, 12);
  assert.ok(geometry.houseSectors.every(sector => sector.spanDegrees === 30));
  pointNear(geometry.houseSectors[0].start, { x: -1, y: 0 });
  const asc = geometry.angles.find(ray => ray.id === 'asc');
  assert.equal(asc.longitude, 350);
  pointNear(asc.anchor, longitudeToPoint(350, geometry.referenceLongitude));
  assert.notDeepEqual(asc.anchor, geometry.houseSectors[0].start);
});

it('omits all assumed house and angle geometry from a cosmogram', async () => {
  const result = await response('cosmogram', 'whole-sign-sun');
  assert.equal(result.chart.cusps.length, 12);
  const geometry = createNatalWheelGeometry(result);
  assert.equal(geometry.referenceLongitude, 0);
  assert.deepEqual(geometry.houseSectors, []);
  assert.deepEqual(geometry.angles, []);
  assert.equal(geometry.objects.length, 12);
  assert.ok(geometry.objects.every(object => !('house' in object)));
  pointNear(geometry.zodiacSectors[0].start, { x: -1, y: 0 });
});

it('keeps canonical zodiac sectors and closes Pisces at Aries across the longitude seam', async () => {
  const geometry = createNatalWheelGeometry(await response());
  assert.deepEqual(geometry.zodiacSectors.map(sector => sector.id), SIGN_NAMES);
  assert.deepEqual(geometry.zodiacSectors.map(sector => sector.startLongitude), Array.from({ length: 12 }, (_, index) => index * 30));
  assert.ok(geometry.zodiacSectors.every(sector => sector.spanDegrees === 30));
  assert.equal(geometry.zodiacSectors[11].endLongitude, 0);
  pointNear(geometry.zodiacSectors[11].end, geometry.zodiacSectors[0].start);
  for (const sector of geometry.zodiacSectors) {
    pointNear(sector.start, longitudeToPoint(sector.startLongitude, geometry.referenceLongitude));
    pointNear(sector.end, longitudeToPoint(sector.endLongitude, geometry.referenceLongitude));
  }
});

it('preserves raw precision and separate coincident identities in canonical display order', async () => {
  const result = await response();
  result.chart.positions.Sun.longitude = 359.999999999;
  result.chart.positions.Moon.longitude = 0.000000001;
  result.chart.positions.Mercury.longitude = 0.000000001;
  result.chart.positions.Moon.formattedLongitude = 'Presentation text does not define geometry';
  const geometry = createNatalWheelGeometry(result);
  assert.deepEqual(geometry.objects.map(object => object.id), DISPLAY_PLANETS);
  for (const object of geometry.objects) {
    assert.equal(object.longitude, result.chart.positions[object.id].longitude);
    pointNear(object.anchor, longitudeToPoint(object.longitude, geometry.referenceLongitude));
    near(Math.hypot(object.anchor.x, object.anchor.y), 1);
  }
  const [sun, moon, mercury] = geometry.objects;
  assert.deepEqual(moon.anchor, mercury.anchor);
  assert.notEqual(moon.id, mercury.id);
  assert.notDeepEqual(sun.anchor, moon.anchor);
});

it('is deterministic without mutating the response or consuming score variants', async () => {
  const result = deepFreeze(await response());
  const before = structuredClone(result);
  const first = createNatalWheelGeometry(result);
  assert.deepEqual(createNatalWheelGeometry(result), first);
  assert.deepEqual(result, before);
  const changedScores = { ...result, calculation: null };
  assert.deepEqual(createNatalWheelGeometry(changedScores), first);
  first.objects[0].anchor.x = 100;
  first.houseSectors[0].startLongitude = 100;
  assert.deepEqual(result, before);
  assert.deepEqual(createNatalWheelGeometry(result), createNatalWheelGeometry(before));
});
