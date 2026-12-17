import { getContext } from 'svelte';
import type { CalculationResponse, ChannelCalculationState, ChannelScoringDependencies, SavedChannelProfile } from './contracts';
import { DISPLAY_PLANETS } from '../calculation/domain/channels.js';
import { createSchoolChannelProfile, validateChannelProfile, type ChannelProfile } from '../calculation/domain/channel-profile.js';
import type { SelectedChannelResult } from '../calculation/domain/channel-selected-result.js';
import { scoreChannels } from '../calculation/domain/score-channels.js';
import { handleTerminalCalculationFailure } from './calculation-failure.js';

export const CHART_SESSION_KEY = Symbol('chart-session');

function profileSnapshot(profile: ChannelProfile): SavedChannelProfile {
  const copy = structuredClone(profile);
  Object.freeze(copy.boundaries);
  Object.freeze(copy.receptions);
  return Object.freeze(copy);
}

function sameSettings(left: unknown, right: unknown): boolean {
  if (left === right) return true;
  if (!left || !right || typeof left !== 'object' || typeof right !== 'object') return false;
  const entries = Object.entries(left);
  return entries.length === Object.keys(right).length && entries.every(([key, value]) =>
    Object.hasOwn(right, key) && sameSettings(value, (right as Record<string, unknown>)[key]));
}

/** Per-layout instance prevents shared mutable state leaking between SSR requests. */
export class ChartSession implements ChannelCalculationState {
  #response = $state.raw<CalculationResponse | null>(null);
  #selectedObjectId = $state<string | null>(null);
  #savedChannelProfile = $state.raw<SavedChannelProfile>(profileSnapshot(createSchoolChannelProfile()));
  #chartRevision = $state<number | null>(null);
  #selectedChannelResult = $state.raw<SelectedChannelResult | null>(null);
  #nextRevision = 0;
  #scoringEpoch = 0;
  #channelsActive = false;
  #scoreChannels: typeof scoreChannels;
  #diagnostics: ChannelScoringDependencies['diagnostics'];
  status = $state('');
  statusKind = $state('');
  loading = $state(false);
  coreOptions = $state({ dual: false, boundaries: false, receptions: false });

  constructor(dependencies: ChannelScoringDependencies = {}) {
    this.#scoreChannels = dependencies.scoreChannels ?? scoreChannels;
    this.#diagnostics = dependencies.diagnostics;
  }

  get response() { return this.#response; }
  set response(response: CalculationResponse | null) {
    this.#publishResponse(response);
  }

  #publishResponse(response: CalculationResponse | null, forceRevision = false) {
    if (response !== this.#response) this.#selectedObjectId = null;
    if (response !== this.#response || forceRevision) {
      this.#selectedChannelResult = null;
      this.#scoringEpoch += 1;
      this.#chartRevision = response ? ++this.#nextRevision : null;
    }
    this.#response = response;
    if (!response) this.#channelsActive = false;
  }

  get savedChannelProfile() { return this.#savedChannelProfile; }
  get chartRevision() { return this.#chartRevision; }
  get selectedChannelResult() { return this.#selectedChannelResult; }

  setChannelsActive(active: boolean) {
    this.#channelsActive = active && Boolean(this.#response);
    if (this.#channelsActive) this.#ensureChannelResult();
  }

  /** Drafts are caller-owned copies; only a valid save changes application state. */
  saveChannelProfile(profile: ChannelProfile): boolean {
    validateChannelProfile(profile);
    if (sameSettings(profile, this.#savedChannelProfile)) return false;
    this.#savedChannelProfile = profileSnapshot(profile);
    this.#selectedChannelResult = null;
    this.#scoringEpoch += 1;
    if (this.#channelsActive) this.#ensureChannelResult();
    return true;
  }

  /** URL restore resets the saved profile before replacement natal calculation. */
  restoreSharedUrlProfile() {
    this.#savedChannelProfile = profileSnapshot(createSchoolChannelProfile());
    this.#selectedChannelResult = null;
    this.#scoringEpoch += 1;
  }

  #ensureChannelResult() {
    const response = this.#response;
    const chartRevision = this.#chartRevision;
    const profile = this.#savedChannelProfile;
    const epoch = this.#scoringEpoch;
    if (!response || chartRevision === null || this.#selectedChannelResult) return;
    const isCurrent = () => epoch === this.#scoringEpoch && response === this.#response
      && chartRevision === this.#chartRevision && profile === this.#savedChannelProfile;
    try {
      const selected = this.#scoreChannels({
        chartRevision, positions: response.chart.positions, cusps: response.chart.cusps,
        houseSystem: response.chart.houseSystem,
      }, profile);
      if (isCurrent()) this.#selectedChannelResult = selected;
    } catch (error) {
      if (isCurrent()) handleTerminalCalculationFailure(error, this, this.#diagnostics);
    }
  }

  get selectedObjectId() { return this.#selectedObjectId; }

  selectObject(id: string) {
    if (this.#response && DISPLAY_PLANETS.includes(id)) this.#selectedObjectId = id;
  }

  get coreKey() {
    return [this.coreOptions.dual, this.coreOptions.boundaries, this.coreOptions.receptions]
      .map((value) => value ? '1' : '0').join('');
  }

  begin() {
    this.response = null;
    this.loading = true;
    this.setStatus('Загружаем эфемериды и рассчитываем карту...');
  }

  complete(response: CalculationResponse) {
    this.#publishResponse(response, true);
    this.coreOptions = { dual: false, boundaries: false, receptions: false };
    this.loading = false;
    this.setStatus('');
    if (this.#channelsActive) this.#ensureChannelResult();
  }

  fail(message: string) {
    this.loading = false;
    this.response = null;
    this.setStatus(message || 'Не удалось выполнить расчёт.', 'error');
  }

  setStatus(message: string, kind = '') {
    this.status = message;
    this.statusKind = kind;
  }

  clear() {
    this.response = null;
    this.loading = false;
    this.coreOptions = { dual: false, boundaries: false, receptions: false };
    this.setStatus('');
  }
}

export function getChartSession(): ChartSession {
  const session = getContext<ChartSession>(CHART_SESSION_KEY);
  if (!session) throw new Error('Chart session context is missing.');
  return session;
}
