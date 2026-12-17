import { readFile } from 'node:fs/promises';
import { it } from 'node:test';
import assert from 'node:assert/strict';
import { scoreChannels } from '../src/lib/calculation/domain/score-channels.js';
import { compatibilityProfile, placementChart } from './fixtures/channel-profile.js';
import {
  CONJUNCTION_SYMBOL,
  HOUSE_LABELS,
  PLANET_LABELS,
  SIGN_LABELS,
} from '../src/lib/presentation/icons.js';
import { CHANNELS } from '../src/lib/calculation/domain/channels.js';
import { renderPositionParts, renderSelectedChannelBody } from '../src/lib/presentation/render.js';

const fixtures = JSON.parse(
  await readFile(new URL('./fixtures/astro_channels_fixtures_v1.json', import.meta.url), 'utf8'),
);
const iconSprite = await readFile(new URL('../static/astro-icons/astro-icons.svg', import.meta.url), 'utf8');
const iconManifest = JSON.parse(
  await readFile(new URL('../static/astro-icons/manifest.json', import.meta.url), 'utf8'),
);
const styles = await readFile(new URL('../src/styles.css', import.meta.url), 'utf8');

function renderDetails(positions, includeReceptions = false) {
  const result = scoreChannels(placementChart(positions), compatibilityProfile(includeReceptions ? '0111' : null, null));
  return CHANNELS.map((channel) => renderSelectedChannelBody(channel, result)).join('');
}

it('groups natal boundary details and preserves both sides of reception pairs', () => {
  const positions = Object.fromEntries(Object.entries(fixtures.cases[0].positions).map(([id, value]) => [id, {
    ...value, formattedLongitude: '01°00′00″',
  }]));
  const parts = renderPositionParts({ positions }, null, [{ planets: ['Mercury', 'Sun'] }], {
    memberships: [
      { planetId: 'Mercury', kind: 'sign', addedSign: 'Aries' },
      { planetId: 'Mercury', kind: 'house', addedHouse: 2, cuspHouse: 2 },
      { planetId: 'Sun', kind: 'sign', addedSign: 'Taurus' },
    ],
    boundaryReceptions: [{ planets: ['Mercury', 'Sun'], signs: ['Aries', 'Taurus'], triggerIds: ['Mercury:sign:Aries'] }],
  });
  assert.equal((parts.boundaries.match(/class="boundary-object"/g) ?? []).length, 2);
  assert.equal((parts.boundaries.match(/#planet-mercury/g) ?? []).length, 1);
  assert.match(parts.boundaries, /class="boundary-name">Меркурий/);
  assert.doesNotMatch(parts.boundaries, /граница дома/i);
  assert.match(parts.boundaries, /Знак .* \/ .*#sign-aries/);
  assert.match(parts.boundaries, /Дом .* \/ .*#house-roman-02/);
  assert.match(parts.boundaries, /#house-roman-02/);
  assert.match(parts.receptions, /class="reception-pair"/);
  assert.match(parts.receptions, /Меркурий в/);
  assert.match(parts.receptions, /Солнце в/);
  assert.match(parts.boundaryReceptions, /class="pair-metadata"/);
  assert.match(parts.boundaryReceptions, /С учётом пограничности/);
  assert.match(parts.boundaryReceptions, /#sign-aries/);
  const empty = renderPositionParts({ positions }, null, [], { memberships: [], boundaryReceptions: [] });
  assert.equal(empty.boundaryReceptions, '');
});

function spriteViewBox(id) {
  const match = iconSprite.match(new RegExp(`<symbol id="${id}" viewBox="([^"]+)"`));
  assert.ok(match, `missing sprite symbol: ${id}`);
  return match[1];
}

function renderPositionMarkup(...args) {
  const { header, rest } = renderPositionParts(...args);
  return header + rest;
}

it('maps every astrology label to an accessible symbol in the supplied sprite', () => {
  const labels = {
    ...PLANET_LABELS,
    ...SIGN_LABELS,
    ...HOUSE_LABELS,
    conjunction: CONJUNCTION_SYMBOL,
  };
  const ids = [
    'planet-sun', 'planet-moon', 'planet-mercury', 'planet-proserpina', 'planet-venus', 'planet-chiron',
    'planet-mars', 'planet-pluto', 'planet-jupiter', 'planet-neptune', 'planet-saturn', 'planet-uranus',
    'sign-aries', 'sign-taurus', 'sign-gemini', 'sign-cancer', 'sign-leo', 'sign-virgo', 'sign-libra',
    'sign-scorpio', 'sign-sagittarius', 'sign-capricorn', 'sign-aquarius', 'sign-pisces',
    ...Array.from({ length: 12 }, (_, index) => `house-roman-${String(index + 1).padStart(2, '0')}`),
    'aspect-conjunction',
  ];

  for (const id of ids) {
    assert.match(Object.values(labels).join(''), new RegExp(`href="/astro-icons/astro-icons\\.svg#${id}"`));
  }
  for (const label of Object.values(labels)) {
    const id = label.match(/#([^"]+)/)?.[1];
    assert.ok(id, 'icon label must reference a sprite symbol');
    assert.match(label, new RegExp(`viewBox="${spriteViewBox(id)}" preserveAspectRatio="xMidYMid meet"`));
    assert.match(label, /<svg class="astro-symbol(?: astro-symbol-(?:house|planet|sign))?" role="img" aria-label="[^"]+" title="[^"]+" viewBox="[^"]+" preserveAspectRatio="xMidYMid meet"><use href="\/astro-icons\/astro-icons\.svg#[^"]+"><\/use><\/svg>/);
  }
});

it('keeps Roman house symbols proportionate at 16, 20, and 24 pixels', () => {
  assert.match(styles, /\.astro-symbol-planet, \.astro-symbol-sign \{ --astro-symbol-height: 22px; \}/);
  assert.match(styles, /\.positions \.astro-symbol-planet, \.positions \.astro-symbol-sign \{ --astro-symbol-height: 22px; \}/);
  assert.match(styles, /\.astro-symbol-house \{ --astro-symbol-height: 16px; width: auto; \}/);
  assert.match(styles, /\.positions \.astro-symbol-house \{ --astro-symbol-height: 16px; width: auto; \}/);

  for (const height of [16, 20, 24]) {
    for (let house = 1; house <= 12; house += 1) {
      const id = `house-roman-${String(house).padStart(2, '0')}`;
      const [, , width, viewBoxHeight] = spriteViewBox(id).split(' ').map(Number);
      const renderedWidth = (width / viewBoxHeight) * height;
      assert.ok(renderedWidth > 0, `${id} has a positive width at ${height}px`);
      assert.match(HOUSE_LABELS[house], /class="astro-symbol astro-symbol-house"/);
      assert.match(HOUSE_LABELS[house], new RegExp(`viewBox="${spriteViewBox(id)}"`));
    }
  }
});

it('keeps updated planet and sign sources aligned with their sprite symbols', async () => {
  for (const icon of iconManifest.icons.filter(entry => entry.source === 'user-supplied')) {
    const source = await readFile(new URL(`../static/astro-icons/${icon.file}`, import.meta.url), 'utf8');
    assert.match(source, /(?:fill|stroke)="currentColor"/);
    assert.ok(iconSprite.includes(`viewBox="${icon.sourceViewBox}"`));
    assert.equal(spriteViewBox(icon.id), '0 0 512 512');
  }
});

it('renders channel award reasons and preserves natal presentation', () => {
  const positions = fixtures.cases[0].positions;
  const markup = renderDetails(positions);

  for (const channel of ['Светила', 'Меркурий', 'Венера', 'Марс', 'Юпитер', 'Сатурн']) {
    assert.match(markup, new RegExp(channel));
  }
  assert.match(markup, /Шаг 1/);
  assert.match(markup, /astro-icons\.svg#planet-sun/);
  assert.match(markup, /astro-icons\.svg#sign-capricorn/);
  assert.match(markup, /Планеты в соединении с <svg class="astro-symbol astro-symbol-planet" role="img" aria-label="Солнце" title="Солнце"[^>]+><use href="\/astro-icons\/astro-icons\.svg#planet-sun"><\/use><\/svg>/);
  assert.match(markup, /astro-icons\.svg#planet-sun"><\/use><\/svg> <svg class="astro-symbol" role="img" aria-label="Соединение" title="Соединение"[^>]+><use href="\/astro-icons\/astro-icons\.svg#aspect-conjunction/);
  assert.doesNotMatch(markup, /zodiacfonts|<img class="astro-symbol"/);
  assert.doesNotMatch(markup, /72 начислений|53\.2000, 29\.2000/);
  assert.doesNotMatch(markup, /Лидеры строки|баллов/);
  const positionsMarkup = renderPositionMarkup({ positions: Object.fromEntries(Object.entries(positions).map(([planet, value]) => [planet, {
    ...value,
    formattedLongitude: '00°00′00″',
    source: 'Swiss Ephemeris',
  }])) }, {
    cityLabel: 'Буда-Кошелёво, Беларусь',
    date: '1997-01-11',
    time: '10:02',
    timeZone: 'Europe/Minsk',
    latitude: 53.2,
    longitude: 29.2,
  }, [
    { id: 'Venus:Mars', planets: ['Venus', 'Mars'] },
  ]);
  assert.match(positionsMarkup, /aria-label="Прозерпина"/);
  assert.match(positionsMarkup, /11\.01\.1997 10:02:00 \(Europe\/Minsk\), Буда-Кошелёво, Беларусь, 53\.2000, 29\.2000/);
  assert.doesNotMatch(positionsMarkup, /Источник|Swiss Ephemeris/);
  assert.match(positionsMarkup, /<th>Планета<\/th><th>Дом<\/th>/);
  assert.match(positionsMarkup, /astro-icons\.svg#house-roman-11/);
  assert.match(positionsMarkup, /Взаимные рецепции/);
  assert.match(positionsMarkup, /Венера в Козероге, 10 дом ↔ Марс в Весах, 7 дом/);
  assert.doesNotMatch(positionsMarkup, /<th>Знак<\/th>|<th>Координата<\/th>/);
  assert.ok(positionsMarkup.indexOf('planet-sun') < positionsMarkup.indexOf('planet-moon'));
  assert.ok(positionsMarkup.indexOf('planet-chiron') < positionsMarkup.indexOf('planet-proserpina'));
  assert.doesNotMatch(positionsMarkup, /Не совпадает с Sotis/);
});

it('identifies the Minsk-noon convention without presenting it as a known birth time', () => {
  const markup = renderPositionParts({ positions: fixtures.cases[0].positions }, {
    date: '2000-01-01', time: null, chartMode: 'cosmogram', houseSystem: 'whole-sign-sun',
    timeZone: 'Europe/Minsk', appliedOffset: '+02:00', utc: '2000-01-01T10:00:00.000Z',
  }).header;
  assert.match(markup, /01\.01\.2000, космограмма, Полнознаковая от Солнца/);
  assert.ok(markup.includes('Время рождения неизвестно. Расчёт на 12:00 по времени Минска. Положения объектов приблизительные, знаки могут меняться в течение дня.'));
  assert.doesNotMatch(markup, /00:00 UTC|01\.01\.2000 12:00/);
});

it('renders the reception empty state', () => {
  const markup = renderPositionMarkup({ positions: {
    Sun: { sign: 'Aries', house: 1 }, Moon: { sign: 'Aries', house: 1 },
    Mercury: { sign: 'Aries', house: 1 }, Venus: { sign: 'Aries', house: 1 },
    Mars: { sign: 'Aries', house: 1 }, Jupiter: { sign: 'Aries', house: 1 },
    Saturn: { sign: 'Aries', house: 1 }, Uranus: { sign: 'Aries', house: 1 },
    Neptune: { sign: 'Aries', house: 1 }, Pluto: { sign: 'Aries', house: 1 },
    Chiron: { sign: 'Aries', house: 1 }, Proserpina: { sign: 'Aries', house: 1 },
  } }, undefined, []);

  assert.match(markup, /Взаимные рецепции не обнаружены/);
});

it('renders prepared boundary memberships and reception configurations without changing existing output or inputs', () => {
  const chart = { positions: structuredClone(fixtures.cases[0].positions) };
  const receptions = [{ id: 'Sun:Saturn', planets: ['Sun', 'Saturn'] }];
  const memberships = [
    { planetId: 'Sun', natalSign: 'Aries', natalHouse: 1, kind: 'sign', addedSign: 'Pisces', boundaryLongitude: 0, distanceDegrees: 0 },
    { planetId: 'Sun', natalSign: 'Aries', natalHouse: 1, kind: 'house', addedHouse: 12, cuspHouse: 1, cuspLongitude: 0, distanceDegrees: 0 },
    { planetId: 'Sun', natalSign: 'Aries', natalHouse: 1, kind: 'house', addedHouse: 2, cuspHouse: 2, cuspLongitude: 2, distanceDegrees: 1 },
    { planetId: 'Mercury', natalSign: 'Aries', natalHouse: 5, kind: 'sign', addedSign: 'Taurus', boundaryLongitude: 30, distanceDegrees: 1 },
  ];
  const boundaryReceptions = [
    { id: 'Mercury:Venus:Taurus:Gemini', pairId: 'Mercury:Venus', planets: ['Mercury', 'Venus'], signs: ['Taurus', 'Gemini'], triggerIds: ['Mercury:sign:Taurus'] },
    { id: 'Sun:Saturn:Aquarius:Leo', pairId: 'Sun:Saturn', planets: ['Sun', 'Saturn'], signs: ['Aquarius', 'Leo'], triggerIds: ['Sun:sign:Aquarius'] },
    { id: 'Sun:Saturn:Capricorn:Cancer', pairId: 'Sun:Saturn', planets: ['Sun', 'Saturn'], signs: ['Capricorn', 'Cancer'], triggerIds: ['Saturn:sign:Cancer'] },
  ];
  const before = structuredClone({ chart, receptions, memberships, boundaryReceptions });
  const baseline = renderPositionMarkup(chart, undefined, receptions);
  const empty = renderPositionMarkup(chart, undefined, receptions, { memberships: [], boundaryReceptions: [] });
  assert.match(empty, /Пограничные положения не обнаружены/);
  assert.match(empty, /Взаимные рецепции с пограничностью не обнаружены/);
  assert.doesNotMatch(baseline, /Пограничности|Взаимные рецепции с пограничностью/);

  const markup = renderPositionMarkup(chart, undefined, receptions, { memberships, boundaryReceptions });
  const table = baseline.match(/<div class="table-scroll"[^>]*>.*?<\/div>/)[0];
  const originalList = baseline.match(/<section class="receptions">.*?<\/section>/)[0];
  assert.ok(markup.includes(table));
  assert.ok(markup.includes(originalList));
  assert.ok(markup.indexOf(table) < markup.indexOf('Пограничности'));
  assert.ok(markup.indexOf(originalList) < markup.indexOf('Взаимные рецепции с пограничностью'));
  const boundaryList = markup.split('Пограничности')[1].split(originalList)[0];
  assert.ok(boundaryList.indexOf(PLANET_LABELS.Sun) < boundaryList.indexOf(SIGN_LABELS.Pisces));
  assert.ok(boundaryList.indexOf(HOUSE_LABELS[12]) < boundaryList.indexOf(HOUSE_LABELS[2]));
  assert.match(boundaryList, /Граница дома/g);
  assert.ok(boundaryList.includes(PLANET_LABELS.Mercury));
  assert.ok(boundaryList.includes(SIGN_LABELS.Taurus));
  const boundaryReceptionList = markup.split('Взаимные рецепции с пограничностью')[1];
  assert.match(boundaryReceptionList, /Меркурий в Тельце.*Венера в Близнецах/);
  assert.match(boundaryReceptionList, /Солнце в Водолее.*Сатурн в Льве/);
  assert.match(boundaryReceptionList, /Солнце в Козероге.*Сатурн в Раке/);
  assert.ok(boundaryReceptionList.includes(SIGN_LABELS.Aquarius));
  assert.ok(boundaryReceptionList.includes(SIGN_LABELS.Cancer));
  assert.deepEqual({ chart, receptions, memberships, boundaryReceptions }, before);
});

it('renders reception details only when enabled', () => {
  const positions = {
    Sun: { sign: 'Gemini', house: 3 }, Moon: { sign: 'Leo', house: 5 },
    Mercury: { sign: 'Virgo', house: 6 }, Proserpina: { sign: 'Sagittarius', house: 9 },
    Venus: { sign: 'Aries', house: 7 }, Chiron: { sign: 'Pisces', house: 12 },
    Mars: { sign: 'Taurus', house: 8 }, Pluto: { sign: 'Scorpio', house: 1 },
    Jupiter: { sign: 'Capricorn', house: 10 }, Neptune: { sign: 'Aquarius', house: 11 },
    Saturn: { sign: 'Cancer', house: 4 }, Uranus: { sign: 'Libra', house: 2 },
  };
  const baseline = renderDetails(positions);
  const receptionInclusive = renderDetails(positions, true);

  assert.doesNotMatch(baseline, /Взаимные рецепции/);
  assert.match(receptionInclusive, /<h4>Взаимные рецепции<\/h4>/);
  assert.match(receptionInclusive, /Венера в Тельце, 8 дом ↔ Марс в Овне, 7 дом/);
});
