<script lang="ts">
  import { onDestroy, onMount, tick } from 'svelte';
  import Checkbox from '../Checkbox.svelte';
  import FieldFeedback from '../FieldFeedback.svelte';
  import SelectField from '../SelectField.svelte';
  import type { BirthCity, CalculationRequest } from '#lib/application/contracts.ts';
  import { calculateLocally } from '#lib/application/calculation-client.ts';
  import { getChartSession } from '#lib/application/chart-session.svelte.ts';
  import { searchCity } from '#lib/adapters/city/geo.js';
  import { clearSharedBirth, readSharedBirth, writeSharedBirth } from '#lib/presentation/share-url.js';
  import { handleCalculationFailure } from '#lib/application/calculation-failure.js';

  const session = getChartSession();
  let date = $state('');
  let time = $state('');
  let isCosmogram = $state(false);
  let houseSystem = $state<CalculationRequest['houseSystem']>('placidus');
  let cityLabel = $state('');
  let selectedCity = $state<BirthCity | null>(null);
  let cityMatches = $state<BirthCity[]>([]);
  let cityStatus = $state('');
  let utcOffset = $state('');
  let errors = $state({ date: '', time: '', city: '', utcOffset: '' });
  let dateInput: HTMLInputElement;
  let timeInput: HTMLInputElement;
  let cityInput: HTMLInputElement;
  let offsetInput = $state<HTMLInputElement>();
  let settingsOpen = $state(false);
  let settingsButton: HTMLButtonElement;
  let settingsHeading = $state<HTMLHeadingElement>();
  async function showSettings(open: boolean) {
    settingsOpen = open;
    await tick();
    (open ? settingsHeading : settingsButton)?.focus();
  }
  let searchRequest = 0;
  let searchController: AbortController | null = null;
  let calculationEpoch = 0;
  let calculationController: AbortController | null = null;

  onDestroy(() => {
    cancelSearch();
    calculationEpoch += 1;
    calculationController?.abort();
  });

  function updateChartMode() {
    houseSystem = isCosmogram ? 'whole-sign-sun' : 'placidus';
    if (errors.time) errors.time = validateField('time');
    if (errors.city) errors.city = validateField('city');
    if (errors.utcOffset) errors.utcOffset = validateField('utcOffset');
  }

  type Field = 'date' | 'time' | 'city' | 'utcOffset';
  function validateField(field: Field): string {
    if (field === 'date') {
      const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
      if (match) {
        const [year, month, day] = match.slice(1).map(Number);
        const value = new Date(Date.UTC(year, month - 1, day));
        if (value.getUTCFullYear() === year && value.getUTCMonth() === month - 1 && value.getUTCDate() === day) return '';
      }
      return 'Укажите дату рождения.';
    }
    if (field === 'time') return isCosmogram || /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time) ? '' : 'Укажите время в формате ЧЧ:ММ.';
    if (field === 'city') return isCosmogram || selectedCity ? '' : 'Выберите город из результатов поиска.';
    if (isCosmogram || !utcOffset) return '';
    const offset = /^([+-])(\d{2}):(\d{2})$/.exec(utcOffset);
    return offset && Number(offset[2]) <= 14 && Number(offset[3]) <= 59 ? '' : 'Укажите UTC-offset в формате +03:00.';
  }
  function revalidate(field: Field) {
    if (errors[field]) errors[field] = validateField(field);
  }
  async function focusField(field: Field) {
    if (field === 'utcOffset') settingsOpen = true;
    else settingsOpen = false;
    await tick();
    ({ date: dateInput, time: timeInput, city: cityInput, utcOffset: offsetInput })[field]?.focus();
  }

  function selectCity(city: BirthCity) {
    cancelSearch();
    selectedCity = city;
    cityLabel = city.label;
    cityMatches = [];
    setCityStatus('');
    revalidate('city');
  }

  function setCityStatus(message: string) {
    cityStatus = message;
  }

  function resetCitySelection() {
    cancelSearch();
    selectedCity = null;
    cityMatches = [];
    setCityStatus('');
  }

  function cancelSearch() {
    searchRequest += 1;
    searchController?.abort();
    searchController = null;
  }

  async function search() {
    cancelSearch();
    const request = searchRequest;
    const controller = new AbortController();
    searchController = controller;
    errors.city = '';
    cityMatches = [];
    setCityStatus('Ищем город...');
    try {
      const matches = await searchCity(cityLabel, { signal: controller.signal });
      if (request !== searchRequest || controller.signal.aborted) return;
      cityMatches = matches;
      setCityStatus('');
      if (!matches.length) errors.city = 'Города не найдены.';
    } catch {
      if (request !== searchRequest || controller.signal.aborted) return;
      setCityStatus('');
      errors.city = 'Не удалось найти город.';
    } finally {
      if (searchController === controller) searchController = null;
    }
  }

  async function calculate(updateUrl = true) {
    if (session.loading) return;
    const fields: Field[] = ['date', 'time', 'city', 'utcOffset'];
    for (const field of fields) errors[field] = validateField(field);
    const firstInvalid = fields.find((field) => errors[field]);
    if (firstInvalid) {
      session.setStatus('');
      await focusField(firstInvalid);
      return;
    }
    const epoch = ++calculationEpoch;
    calculationController?.abort();
    const controller = new AbortController();
    calculationController = controller;
    session.begin();
    try {
      const request: CalculationRequest = {
        date,
        time: isCosmogram ? null : time,
        city: selectedCity,
        utcOffset: !isCosmogram && utcOffset ? utcOffset : undefined,
        chartMode: isCosmogram ? 'cosmogram' : 'timed',
        houseSystem: isCosmogram ? 'whole-sign-sun' : houseSystem
      };
      const response = await calculateLocally(request, { signal: controller.signal });
      if (epoch !== calculationEpoch) return;
      session.complete(response);
      if (updateUrl) {
        try {
          const sharedUrl = writeSharedBirth(window.location.href, request);
          history.replaceState(null, '', `${sharedUrl.pathname}${sharedUrl.search}${sharedUrl.hash}`);
        } catch {
          session.setStatus('Не удалось обновить ссылку для сохранения данных.', 'error');
        }
      }
    } catch (error) {
      if (epoch !== calculationEpoch || controller.signal.aborted) return;
      const outcome = handleCalculationFailure(error, session);
      if (outcome.kind === 'field') {
        errors[outcome.field] = outcome.message;
        await focusField(outcome.field);
      }
    } finally {
      if (calculationController === controller) calculationController = null;
    }
  }

  function reset() {
    calculationEpoch += 1;
    calculationController?.abort();
    calculationController = null;
    cancelSearch();
    settingsOpen = false;
    errors = { date: '', time: '', city: '', utcOffset: '' };
    date = '';
    time = '';
    isCosmogram = false;
    houseSystem = 'placidus';
    cityLabel = '';
    selectedCity = null;
    cityMatches = [];
    setCityStatus('');
    utcOffset = '';
    session.clear();
    const url = clearSharedBirth(window.location.href);
    history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
  }

  onMount(() => {
    try {
      const shared = readSharedBirth(window.location.search);
      if (!shared) return;
      session.restoreSharedUrlProfile();
      date = shared.date;
      time = shared.time ?? '';
      isCosmogram = shared.chartMode === 'cosmogram';
      updateChartMode();
      houseSystem = shared.houseSystem ?? (isCosmogram ? 'whole-sign-sun' : 'placidus');
      selectedCity = shared.city;
      cityLabel = shared.city?.label ?? '';
      utcOffset = shared.utcOffset ?? '';
      void calculate(false);
    } catch (error) {
      session.setStatus(error instanceof Error ? error.message : 'Не удалось прочитать данные из ссылки.', 'error');
    }
  });
</script>

<svelte:window onkeydown={(event) => {
  if (settingsOpen && event.key === 'Escape' && event.target instanceof Element && event.target.closest('.birth-form-content')) {
    event.preventDefault();
    showSettings(false);
  }
}} />

<section class="birth-form-content" aria-label="Данные рождения">
  {#if settingsOpen}
    <div class="birth-heading">
      <h2 id="birth-data-title" tabindex="-1" bind:this={settingsHeading}>Настройки карты</h2>
    </div>
  {/if}
  <button class="birth-settings-button bp-compact-cut bp-compact-control bp-pad-icon-sm bp-surface-quiet" type="button" bind:this={settingsButton}
    aria-label="Настройки карты" title="Настройки карты" aria-controls="birth-settings" aria-expanded={settingsOpen}
    onclick={() => showSettings(!settingsOpen)}>
    <span class="cut-selection-outline" aria-hidden="true"></span>
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="M10 3h4l.7 2.4a7 7 0 0 1 1.6.9l2.4-.6 2 3.5-1.7 1.8a7 7 0 0 1 0 2l1.7 1.8-2 3.5-2.4-.6a7 7 0 0 1-1.6.9L14 21h-4l-.7-2.4a7 7 0 0 1-1.6-.9l-2.4.6-2-3.5 1.7-1.8a7 7 0 0 1 0-2L3.3 9.2l2-3.5 2.4.6a7 7 0 0 1 1.6-.9L10 3Z"/><circle cx="12" cy="12" r="2.8"/></svg>
  </button>
  <form id="birth-form" novalidate onsubmit={(event) => { event.preventDefault(); if (!settingsOpen) void calculate(); }}>
    <div class="birth-pane birth-data-pane" class:inactive={settingsOpen} inert={settingsOpen}>
    <div class="form-grid birth-date-time">
      <div class="date-group"><label>Дата<input name="date" type="date" required bind:this={dateInput} bind:value={date} oninput={(event) => { date = event.currentTarget.value; revalidate('date'); }}
        aria-invalid={Boolean(errors.date)} aria-describedby={errors.date ? 'date-feedback' : undefined} /></label>
        <FieldFeedback id="date-feedback" error={errors.date} /></div>
      <div class="time-group">
        <div class="time-input-field">
          <label>Время<input name="time" type="time" required={!isCosmogram}
            disabled={isCosmogram} bind:this={timeInput} bind:value={time} oninput={(event) => { time = event.currentTarget.value; revalidate('time'); }}
            aria-invalid={Boolean(errors.time)} aria-describedby={errors.time ? 'time-feedback' : undefined} /></label>
        <label class="cosmogram-control"><Checkbox name="cosmogram" bind:checked={isCosmogram} onchange={(event) => { isCosmogram = event.currentTarget.checked; updateChartMode(); }} /><span>Космограмма</span></label>
        </div>
        <FieldFeedback id="time-feedback" error={errors.time} />
      </div>
    </div>
    <div class="birth-city-section">
      <div class="form-grid">
        <label class="city-field">Город<input id="birth-city-input" name="city" type="search" autocomplete="off" placeholder="Например, Минск"
          required={!isCosmogram} bind:this={cityInput} bind:value={cityLabel} oninput={() => { resetCitySelection(); revalidate('city'); }}
          aria-invalid={Boolean(errors.city)} aria-describedby={errors.city || cityStatus ? 'city-feedback' : undefined}
          onkeydown={(event) => { if (event.key === 'Enter') { event.preventDefault(); void search(); } }} /></label>
        <button class="secondary-button" id="city-search" type="button" onclick={() => void search()}>Найти город</button>
      </div>
      <div aria-live="polite"><FieldFeedback id="city-feedback" error={errors.city} hint={cityStatus} /></div>
      <div id="city-results" class="city-results" aria-live="polite">
        {#if cityMatches.length}
          {#each cityMatches as match, index (index)}
            <button type="button" class="city-option" onclick={() => selectCity(match)}>{match.label}</button>
          {/each}
        {/if}
      </div>
    </div>
    <div class="form-actions">
      <button class="primary-button" type="submit" disabled={session.loading} aria-busy={session.loading} aria-live="polite">
        {#if session.loading}<span class="loader calculation-loader" aria-hidden="true"></span>{/if}
        <span>{session.loading ? 'Рассчитываем…' : isCosmogram ? 'Построить космограмму' : 'Построить карту'}</span>
      </button>
      <button class="secondary-button" id="clear-form" type="button" onclick={reset}>Очистить</button>
    </div>
    </div>
    <div class="birth-pane" id="birth-settings" class:inactive={!settingsOpen} inert={!settingsOpen} aria-labelledby="birth-data-title">
    <div class="settings-fields">
      <div class="settings-field">
        <label for="house-system">Система домов</label>
        <SelectField id="house-system" name="houseSystem" bind:value={houseSystem} disabled={isCosmogram}
          describedby={houseSystem === 'whole-sign-sun' ? 'house-system-note' : undefined}
          options={[{ value: 'placidus', label: 'Плацидус' }, { value: 'whole-sign-sun', label: 'Полнознаковая от Солнца' }]} />
        {#if houseSystem === 'whole-sign-sun'}<p id="house-system-note">В системе целых знаков знак Солнца считается первым домом.</p>{/if}
      </div>
      <div class="settings-field" id="offset-field">
        <label for="utc-offset">Установить UTC</label>
        <input id="utc-offset" name="utcOffset" type="text" inputmode="text" placeholder="+03:00" disabled={isCosmogram} bind:this={offsetInput} bind:value={utcOffset} oninput={(event) => { utcOffset = event.currentTarget.value; revalidate('utcOffset'); }}
          aria-invalid={Boolean(errors.utcOffset)} aria-describedby="offset-feedback" />
        <FieldFeedback id="offset-feedback" error={errors.utcOffset} hint="Оставьте пустым для автоматического определения" />
      </div>
    </div>
      <button class="secondary-button settings-done" type="button" onclick={() => showSettings(false)}>Ок</button>
    </div>
  </form>
</section>

<style>
  .birth-form-content { position: static; }
  .birth-settings-button { position: absolute; top: var(--panel-padding-block); right: var(--entry-padding-inline); z-index: 2; }
  .birth-heading { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  .birth-heading h2 { margin: 0; }
  #birth-form { display: grid; grid-template-columns: minmax(0, 1fr); }
  .birth-pane { grid-area: 1 / 1; min-width: 0; }
  .birth-data-pane { display: grid; row-gap: var(--inner-section-gap); }
  .birth-pane.inactive, #birth-settings.inactive { display: none; }
  .birth-date-time { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); column-gap: 12px; align-items: start; row-gap: var(--inner-section-gap); }
  .time-input-field { position: relative; }
  .time-input-field > .cosmogram-control { position: absolute; inset-block-start: calc(100% + var(--small-row-gap)); inset-inline-start: 0; }
  .time-group :global(.field-feedback) { margin-top: calc(max(var(--small-checkbox-size), var(--small-label-font-size) * var(--small-label-line-height)) + var(--small-row-gap) * 2); }
  .birth-pane .form-actions .primary-button { flex: 1; min-width: 0; display: inline-flex; align-items: center; justify-content: center; gap: .5em; }
  .calculation-loader { width: 1em; height: 1em; flex: none; border-color: color-mix(in srgb, currentColor 25%, transparent); border-top-color: currentColor; }
  .birth-pane .form-actions .secondary-button { flex: 0 0 auto; }
  .birth-pane .city-results:empty { margin-top: 0; }
  #birth-settings { display: flex; flex-direction: column; align-items: flex-start; gap: var(--inner-section-gap); }
  .settings-fields { width: 100%; display: flex; align-items: flex-start; column-gap: 12px; row-gap: var(--inner-section-gap); }
  .settings-field { flex: 1 1 0; min-width: 0; }
  .settings-field > label { margin-bottom: var(--entry-settings-label-gap); }
  .settings-field p { font-size: var(--caption-font-size); }
  .settings-done { margin-top: auto; align-self: flex-start; }
  @media(max-width: 600px) {
    .settings-fields { flex-wrap: wrap; }
    .settings-field { flex-basis: 100%; }
    .birth-pane .form-grid { column-gap: 6px; }
  }
  @media(max-width: 360px) {
    .birth-date-time { grid-template-columns: minmax(0, 1fr); }
    .time-input-field > .cosmogram-control { inset-inline-start: auto; inset-inline-end: 0; }
  }
</style>
