import { it } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { JSDOM } from 'jsdom';
import { CHANNELS } from '../src/lib/calculation/domain/channels.js';
import { scoreChannels } from '../src/lib/calculation/domain/score-channels.js';
import { renderSelectedChannelBody } from '../src/lib/presentation/render.js';
import { channelProfile, compatibilityProfile, chartFacts } from './fixtures/channel-profile.js';

const { cases } = JSON.parse(await readFile(new URL('./fixtures/channel-migration-baseline-v1.json', import.meta.url), 'utf8'));
const document = new JSDOM('<main></main>').window.document;
const documentFor = (html) => { document.querySelector('main').innerHTML = html; return document; };

it('renders each selected award exactly once for every source/target without changing data', () => {
  for (const fixture of cases) for (const profile of [channelProfile(), compatibilityProfile('1111', '1111'), compatibilityProfile(null, null)]) {
    const result = scoreChannels(chartFacts(fixture.chart), profile);
    const before = structuredClone(result);
    for (const [sourceIndex, channel] of CHANNELS.entries()) for (const targetIndex of [null, 0, 1, 2, 3, 4, 5]) {
      const document = documentFor(renderSelectedChannelBody(channel, result, { targetIndex }));
      const expected = targetIndex === null ? result.detailIndex.bySource[sourceIndex] : result.detailIndex.byCell[sourceIndex][targetIndex];
      const actual = [...document.querySelectorAll('[data-award-index]')].map((node) => Number(node.dataset.awardIndex));
      assert.deepEqual([...actual].sort((a, b) => a - b), expected);
      assert.equal(new Set(actual).size, actual.length);
      assert.equal(actual.length, targetIndex === null ? result.rowTotals[sourceIndex].total : result.matrix[sourceIndex][targetIndex].total);
      assert.equal(document.querySelectorAll('.step:not(.reception-step)').length, 10);
      assert.doesNotMatch(document.querySelector('main').textContent, /полнознак|Шаг 9: Взаимные рецепции/);
      if (profile.receptions.enabled) assert.equal(document.querySelector('.reception-step > h4').textContent, 'Взаимные рецепции');
      else assert.equal(document.querySelector('.reception-step'), null);
    }
    assert.deepEqual(result, before);
  }
});

it('distinguishes boundary configurations with identical received headers using the approved qualifier', () => {
  const fixture = cases.find(({ id }) => id === 'dense-boundaries');
  const result = scoreChannels(chartFacts(fixture.chart), compatibilityProfile('1111', '1111'));
  const document = documentFor(renderSelectedChannelBody(CHANNELS[0], result));
  const groups = [...document.querySelectorAll('.reception-group')];
  const sunSaturn = groups.filter((node) => node.querySelector('h5').textContent === 'После обмена: Солнце во Льве, 8 дом ↔ Сатурн в Козероге, 1 дом');
  assert.equal(sunSaturn.length, 2);
  assert.equal(sunSaturn[0].querySelector('p'), null);
  assert.equal(sunSaturn[1].querySelector('p').textContent, 'Основание рецепции: Солнце в Водолее (погр) ↔ Сатурн во Льве');
});

it('formats steps 9/10 with the scored placement first, bracketed planet context and causal transitions', () => {
  const fixture = cases.find(({ id }) => id === 'dense-boundaries');
  const profile = channelProfile({ boundaries: { signs: true }, receptions: { enabled: false } });
  const result = scoreChannels(chartFacts(fixture.chart), profile);
  for (const channel of CHANNELS) {
    const document = documentFor(renderSelectedChannelBody(channel, result));
    const headings = [...document.querySelectorAll('.step h4')].map((node) => node.textContent);
    assert.equal(headings[8], 'Шаг 9: Дома планет в знаках канала');
    assert.equal(headings[9], 'Шаг 10: Знаки планет в домах канала');
    for (const node of document.querySelectorAll('[data-award-index]')) {
      const event = result.events[Number(node.dataset.awardIndex)];
      if ([9, 10].includes(event.step)) {
        const reason = node.lastElementChild.cloneNode(true);
        for (const icon of reason.querySelectorAll('svg')) {
          const id = icon.querySelector('use').getAttribute('href').split('#')[1];
          icon.replaceWith(id.startsWith('house-') ? '{house}' : id.startsWith('planet-') ? '{planet}' : '{sign}');
        }
        assert.match(reason.textContent, event.step === 9
          ? /^в \{house\} доме \[\{planet\} в \{sign\}\](?:;|$)/
          : /^в \{sign\} \[\{planet\} в \{house\} доме\](?:;|$)/);
        assert.ok(node.querySelector('use[href*="sign-"]'));
        assert.ok(node.querySelector('use[href*="house-roman-"]'));
      }
      if (event.triggerIds.length) {
        assert.match(node.textContent, /→.*\(погр\)/);
        assert.equal((node.textContent.match(/\(погр\)/g) ?? []).length, 1);
      }
    }
  }
});
