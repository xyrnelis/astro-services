import { it } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { calculatePersonalityCore } from '../src/lib/calculation/domain/calculate-personality-core.js';
import { renderPersonalityCoreSummary } from '../src/lib/presentation/render.js';
import { solarChart } from './fixtures/personality-core.js';
import { DISPLAY_PLANETS } from '../src/lib/calculation/domain/channels.js';

it('explains Moon first, effective conjunction, qualifying reception signs and both boundary stages', () => {
  // Representative positions isolate the two configurations of each physical pair.
  const chart = solarChart({ Sun: 291, Moon: 322, Jupiter: 297.5, Saturn: 1.5, Neptune: 298, Uranus: 303 });
  const variant = calculatePersonalityCore(chart).variants['011'];
  const moonJupiter = variant.supplemental.filter((event) => event.planetId === 'Moon'
    && event.receptionId?.startsWith('Jupiter:Saturn:'));
  assert.equal(moonJupiter.length, 2);
  assert.equal(variant.supplementalSummary.find((entry) => entry.planetId === 'Moon').count, 4);
  assert.deepEqual(moonJupiter.map((event) => event.explanation.reception.signs).sort(), [
    ['Aquarius', 'Pisces'], ['Capricorn', 'Pisces'],
  ]);
  const dom = new JSDOM(renderPersonalityCoreSummary({ ...variant, supplemental: moonJupiter }));
  const rows = [...dom.window.document.querySelectorAll('li')];
  for (const row of rows) {
    for (const symbol of row.querySelectorAll('svg')) symbol.replaceWith(symbol.getAttribute('aria-label'));
    assert.match(row.textContent, /^Луна — Пограничность и рецепция: Луна Водолей Соединение Сатурн Водолей \(дисп\. Солнце Козерог\)/);
    assert.match(row.textContent, /погр\.: .*Сатурн Овен → Рыбы/);
    assert.match(row.textContent, /после обмена: Сатурн Козерог → Водолей/);
    assert.ok(!row.textContent.includes('Jupiter:Saturn'));
  }
  assert.ok(rows.some((row) => row.textContent.includes('рецепция: Юпитер Козерог ↔ Сатурн Рыбы')));
  assert.ok(rows.some((row) => row.textContent.includes('рецепция: Юпитер Водолей ↔ Сатурн Рыбы')));
  assert.equal(dom.window.document.querySelector('.core-supplement').previousElementSibling.tagName, 'BR');
});

it('shows sign and house transitions in boundary-only explanations without a fictional reception', () => {
  const chart = solarChart({ Sun: 29, Mercury: 35 });
  chart.houseSystem = 'placidus';
  chart.positions.Sun.house = 2;
  chart.cusps[1] = 28;
  chart.cusps[2] = 30;
  const variant = calculatePersonalityCore(chart).variants['010'];
  const html = renderPersonalityCoreSummary(variant);
  assert.match(html, /погр\.:/);
  assert.ok(!html.includes('рецепция:'));
  assert.ok(variant.supplemental.some((event) => event.explanation.boundaryChanges.some((change) => change.kind === 'house')));
});

it('groups interleaved explanations by planet in display order and isolates count text from symbols', () => {
  const variant = calculatePersonalityCore(solarChart({ Sun: 291, Moon: 322, Jupiter: 297.5, Saturn: 1.5, Neptune: 298 })).variants['111'];
  const dom = new JSDOM(renderPersonalityCoreSummary({ ...variant, supplemental: [...variant.supplemental].reverse() }));
  const document = dom.window.document;
  const groups = [...document.querySelectorAll('[data-core-planet]')];
  assert.deepEqual(groups.map((group) => group.dataset.corePlanet), DISPLAY_PLANETS.filter((planet) => variant.supplemental.some((event) => event.planetId === planet)));
  for (const group of groups) {
    assert.equal(group.querySelectorAll('li').length, variant.supplemental.filter((event) => event.planetId === group.dataset.corePlanet).length);
  }
  const region = document.querySelector('.core-occurrences-scroll');
  assert.equal(region.getAttribute('tabindex'), '0');
  assert.equal(region.getAttribute('role'), 'region');
  const counts = [...document.querySelectorAll('.core-count')];
  assert.equal(counts.length, variant.summary.length + variant.supplementalSummary.length);
  assert.ok(counts.every((span) => /^×\d+$/.test(span.textContent) && !span.querySelector('svg')));
  assert.match(document.querySelector('.core-supplement').textContent, /Дополнительно:/);
  assert.doesNotMatch(document.querySelector('.core-supplement').textContent, /[{}]/);
});
