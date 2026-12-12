import { getContext } from 'svelte';
import type { CalculationResponse } from './contracts';
import { DISPLAY_PLANETS } from '../calculation/domain/channels.js';

export const CHART_SESSION_KEY = Symbol('chart-session');

const initialOptions = () => ({ steps: false, houses: true, signs: true, conjunctions: true });
const optionKey = (values: ReturnType<typeof initialOptions>) =>
  [values.steps, values.houses, values.signs, values.conjunctions].map((value) => value ? '1' : '0').join('');

/** Per-layout instance prevents shared mutable state leaking between SSR requests. */
export class ChartSession {
  #response = $state.raw<CalculationResponse | null>(null);
  #selectedObjectId = $state<string | null>(null);
  status = $state('');
  statusKind = $state('');
  loading = $state(false);
  receptionEnabled = $state(false);
  boundaryEnabled = $state(false);
  receptionOptions = $state(initialOptions());
  boundaryOptions = $state(initialOptions());
  coreOptions = $state({ dual: false, boundaries: false, receptions: false });

  get response() { return this.#response; }
  set response(response: CalculationResponse | null) {
    if (response !== this.#response) this.#selectedObjectId = null;
    this.#response = response;
  }

  get selectedObjectId() { return this.#selectedObjectId; }

  selectObject(id: string) {
    if (this.#response && DISPLAY_PLANETS.includes(id)) this.#selectedObjectId = id;
  }

  get receptionKey() { return optionKey(this.receptionOptions); }
  get boundaryKey() { return optionKey(this.boundaryOptions); }
  get coreKey() {
    return [this.coreOptions.dual, this.coreOptions.boundaries, this.coreOptions.receptions]
      .map((value) => value ? '1' : '0').join('');
  }

  begin() {
    this.response = null;
    this.loading = true;
    this.receptionEnabled = false;
    this.boundaryEnabled = false;
    this.setStatus('Загружаем эфемериды и рассчитываем карту...');
  }

  complete(response: CalculationResponse) {
    this.response = response;
    this.coreOptions = { dual: false, boundaries: false, receptions: false };
    this.loading = false;
    this.setStatus('');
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

  updateOption(kind: 'reception' | 'boundary', field: keyof ReturnType<typeof initialOptions>, value: boolean) {
    const options = kind === 'reception' ? this.receptionOptions : this.boundaryOptions;
    options[field] = value;
    if (field === 'signs' && !value) options.conjunctions = false;
  }

  clear() {
    this.response = null;
    this.loading = false;
    this.receptionEnabled = false;
    this.boundaryEnabled = false;
    this.receptionOptions = initialOptions();
    this.boundaryOptions = initialOptions();
    this.coreOptions = { dual: false, boundaries: false, receptions: false };
    this.setStatus('');
  }
}

export function getChartSession(): ChartSession {
  const session = getContext<ChartSession>(CHART_SESSION_KEY);
  if (!session) throw new Error('Chart session context is missing.');
  return session;
}
