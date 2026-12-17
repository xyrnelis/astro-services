import { before, after, it } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { calculateNatal } from '../src/lib/calculation/use-cases/calculate-natal.js';
import { scoreChannels } from '../src/lib/calculation/domain/score-channels.js';
import { createSchoolChannelProfile } from '../src/lib/calculation/domain/channel-profile.js';
import { solarChart } from './fixtures/personality-core.js';

let output;
let ChartSession;
let response;
let providerCalls = 0;
before(async () => {
  output = await mkdtemp(join(tmpdir(), 'astro-session-'));
  const entry = join(output, 'entry.js');
  await writeFile(entry, `export { ChartSession } from ${JSON.stringify(resolve('src/lib/application/chart-session.svelte.ts'))};`);
  await build({
    configFile: false, logLevel: 'silent', plugins: [svelte()],
    build: { outDir: output, emptyOutDir: false, lib: { entry, formats: ['es'], fileName: () => 'session.mjs' } },
  });
  ({ ChartSession } = await import(pathToFileURL(join(output, 'session.mjs'))));
  response = await calculateNatal({ date: '2000-01-01', chartMode: 'cosmogram', houseSystem: 'whole-sign-sun' }, {
    calculate: async () => {
      providerCalls += 1;
      return { positions: solarChart().positions, angles: null, source: 'Synthetic session fixture' };
    },
  });
});
after(async () => { if (output) await rm(output, { recursive: true, force: true }); });

function harness() {
  const calls = [];
  const records = [];
  const control = { compute: null };
  const session = new ChartSession({
    scoreChannels: (facts, profile) => {
      calls.push({ facts, profile });
      return control.compute ? control.compute(facts, profile) : scoreChannels(facts, profile);
    },
    diagnostics: { recordFailure: (record) => records.push(record) },
  });
  return { session, calls, records, control };
}
const draft = (session) => structuredClone(session.savedChannelProfile);

it('defers until Channels opens, reuses unchanged identity and ignores presentation-only actions', () => {
  const { session, calls } = harness();
  assert.equal(session.chartRevision, null);
  assert.equal(session.selectedChannelResult, null);
  session.setChannelsActive(true);
  session.complete(response);
  assert.equal(calls.length, 0);
  assert.ok(session.chartRevision > 0);
  session.setChannelsActive(true);
  const selected = session.selectedChannelResult;
  assert.equal(calls.length, 1);
  assert.equal(selected.chartRevision, session.chartRevision);
  assert.strictEqual(calls[0].facts.positions, response.chart.positions);
  assert.strictEqual(calls[0].facts.cusps, response.chart.cusps);
  session.setChannelsActive(true);
  session.setChannelsActive(false);
  session.setChannelsActive(true);
  session.selectObject('Sun');
  session.coreOptions.dual = true;
  assert.equal(calls.length, 1);
  assert.strictEqual(session.selectedChannelResult, selected);
  assert.equal(providerCalls, 1);
});

it('keeps drafts separate, validates before committing, and scores only changed active saves', () => {
  const { session, calls } = harness();
  session.complete(response);
  session.setChannelsActive(true);
  const initialProfile = session.savedChannelProfile;
  const initialResult = session.selectedChannelResult;
  const settings = draft(session);
  settings.step9 = false;
  settings.boundaries.houseOrb = 7.5;
  assert.strictEqual(session.savedChannelProfile, initialProfile);
  assert.strictEqual(session.selectedChannelResult, initialResult);
  assert.equal(calls.length, 1);
  assert.equal(session.saveChannelProfile(draft(session)), false);
  assert.equal(calls.length, 1);
  assert.equal(session.saveChannelProfile(settings), true);
  assert.equal(calls.length, 2);
  assert.notStrictEqual(session.selectedChannelResult, initialResult);
  assert.equal(session.selectedChannelResult.savedSettings.step9, false);
  assert.equal(session.savedChannelProfile.boundaries.houseOrb, 7.5);
  settings.boundaries.houseOrb = 9;
  assert.equal(session.savedChannelProfile.boundaries.houseOrb, 7.5);
  assert.throws(() => { session.savedChannelProfile.boundaries.houseOrb = 9; }, TypeError);
  const reordered = Object.fromEntries(Object.entries(draft(session)).reverse());
  reordered.receptions = Object.fromEntries(Object.entries(reordered.receptions).reverse());
  assert.equal(session.saveChannelProfile(reordered), false);
  assert.equal(calls.length, 2);
  const invalid = draft(session);
  invalid.conjunctionOrb = 1.55;
  const current = session.selectedChannelResult;
  assert.throws(() => session.saveChannelProfile(invalid));
  assert.strictEqual(session.selectedChannelResult, current);
  assert.equal(calls.length, 2);
  assert.equal(providerCalls, 1);
  assert.strictEqual(session.response.calculation.core, response.calculation.core);
});

it('invalidates while closed and computes once on reopening, including new chart revisions', () => {
  const { session, calls } = harness();
  session.complete(response);
  const settings = draft(session);
  settings.step10 = false;
  session.saveChannelProfile(settings);
  assert.equal(calls.length, 0);
  session.setChannelsActive(true);
  const revision = session.chartRevision;
  session.setChannelsActive(false);
  settings.boundaries.houseOrb = 8;
  session.saveChannelProfile(settings);
  assert.equal(session.selectedChannelResult, null);
  assert.equal(calls.length, 1);
  session.setChannelsActive(true);
  assert.equal(calls.length, 2);
  session.complete(response);
  assert.ok(session.chartRevision > revision);
  assert.equal(calls.length, 3);
  assert.equal(session.selectedChannelResult.chartRevision, session.chartRevision);
  session.setChannelsActive(false);
  session.complete(structuredClone(response));
  assert.equal(session.selectedChannelResult, null);
  assert.equal(calls.length, 3);
  session.setChannelsActive(true);
  assert.equal(calls.length, 4);
});

it('retains the saved profile across begin, terminal failure, clear and retry without reusing old results', () => {
  const { session, calls } = harness();
  const settings = draft(session);
  settings.step9 = false;
  session.saveChannelProfile(settings);
  session.complete(response);
  session.setChannelsActive(true);
  const first = session.selectedChannelResult;
  const saved = session.savedChannelProfile;
  for (const reset of [() => session.begin(), () => session.fail('Synthetic terminal failure'), () => session.clear()]) {
    reset();
    assert.equal(session.response, null);
    assert.equal(session.chartRevision, null);
    assert.equal(session.selectedChannelResult, null);
    assert.strictEqual(session.savedChannelProfile, saved);
    const count = calls.length;
    session.setChannelsActive(true);
    assert.equal(calls.length, count);
    session.complete(response);
    assert.equal(calls.length, count);
    session.setChannelsActive(true);
    assert.equal(calls.length, count + 1);
    assert.notStrictEqual(session.selectedChannelResult, first);
    assert.ok(session.chartRevision > first.chartRevision);
  }
});

it('isolates layout sessions and restores school defaults for shared URLs without scoring the previous chart', () => {
  const { session, calls } = harness();
  const other = harness();
  const settings = draft(session);
  settings.step9 = true;
  session.saveChannelProfile(settings);
  session.complete(response);
  session.setChannelsActive(true);
  assert.equal(other.session.savedChannelProfile.step9, false);
  assert.equal(other.session.response, null);
  assert.equal(other.session.selectedChannelResult, null);
  session.restoreSharedUrlProfile();
  assert.deepEqual(session.savedChannelProfile, createSchoolChannelProfile());
  assert.equal(session.selectedChannelResult, null);
  assert.equal(calls.length, 1);
  session.begin();
  session.complete(response);
  assert.equal(calls.length, 1);
  session.setChannelsActive(true);
  assert.equal(calls.length, 2);
  assert.deepEqual(session.selectedChannelResult.savedSettings, createSchoolChannelProfile());
});

it('reports scoring failure once through the existing terminal path and retains saved settings for retry', () => {
  const { session, calls, records, control } = harness();
  session.complete(response);
  session.setChannelsActive(true);
  control.compute = () => { throw Object.assign(new Error('Synthetic scoring failure'), {
    code: 'invalid-offset', request: { date: 'private birth data' }, url: '?private=birth-data',
  }); };
  const settings = draft(session);
  settings.step10 = true;
  session.saveChannelProfile(settings);
  assert.equal(calls.length, 2);
  assert.equal(session.status, 'Не удалось выполнить расчёт. Повторите попытку позже.');
  assert.equal(session.statusKind, 'error');
  assert.equal(session.loading, false);
  assert.equal(session.response, null);
  assert.equal(session.selectedChannelResult, null);
  assert.equal(session.chartRevision, null);
  assert.equal(session.savedChannelProfile.step10, true);
  assert.equal(records.length, 1);
  assert.equal(records[0].operation, 'calculate-natal');
  assert.equal(records[0].code, 'invalid-offset');
  assert.ok(!JSON.stringify(records).includes('private'));
  session.setChannelsActive(true);
  assert.equal(records.length, 1);
  control.compute = null;
  session.begin();
  session.complete(response);
  session.setChannelsActive(true);
  assert.equal(calls.length, 3);
  assert.equal(records.length, 1);
  assert.ok(session.response);
  assert.equal(session.status, '');
  assert.equal(session.selectedChannelResult.savedSettings.step10, true);
});

it('discards obsolete results and errors when chart or profile identity changes during scoring', () => {
  for (const throws of [false, true]) {
    const { session, records, control } = harness();
    session.complete(response);
    control.compute = (facts, profile) => {
      session.begin();
      if (throws) throw new Error('Obsolete scoring error');
      return scoreChannels(facts, profile);
    };
    session.setChannelsActive(true);
    assert.equal(session.selectedChannelResult, null);
    assert.equal(session.response, null);
    assert.equal(session.loading, true);
    assert.deepEqual(records, []);
  }
  const { session, calls, records, control } = harness();
  session.complete(response);
  control.compute = () => {
    control.compute = null;
    const settings = draft(session);
    settings.step10 = true;
    session.saveChannelProfile(settings);
    throw new Error('Obsolete profile scoring error');
  };
  session.setChannelsActive(true);
  assert.equal(calls.length, 2);
  assert.ok(session.response);
  assert.equal(session.selectedChannelResult.savedSettings.step10, true);
  assert.deepEqual(records, []);
});
