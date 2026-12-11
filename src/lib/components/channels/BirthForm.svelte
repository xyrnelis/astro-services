<script lang="ts">
  import { onMount, tick } from 'svelte';
  import FieldFeedback from './FieldFeedback.svelte';
  import SelectField from '../SelectField.svelte';
  import type { BirthCity, CalculationRequest } from '#lib/application/contracts.ts';
  import { calculateLocally } from '#lib/application/calculation-client.ts';
  import { getChartSession } from '#lib/application/chart-session.svelte.ts';
  import { searchCity } from '#lib/adapters/city/geo.js';
  import { clearSharedBirth, readSharedBirth, writeSharedBirth } from '#lib/presentation/share-url.js';
  import { calculationErrorMessage } from '#lib/presentation/calculation-error.js';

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
  let settingsHeading: HTMLHeadingElement;
  function showSettings(open: boolean) {
    settingsOpen = open;
    queueMicrotask(() => (open ? settingsHeading : settingsButton)?.focus());
  }
  let searchRequest = 0;
  let calculationEpoch = 0;

  const locationText = $derived(selectedCity
    ? `${selectedCity.timeZone} · ${selectedCity.latitude.toFixed(4)}, ${selectedCity.longitude.toFixed(4)}`
    : '');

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
    searchRequest += 1;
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
    searchRequest += 1;
    selectedCity = null;
    cityMatches = [];
    setCityStatus('');
  }

  async function search() {
    const request = ++searchRequest;
    errors.city = '';
    cityMatches = [];
    setCityStatus('Ищем город...');
    try {
      const matches = await searchCity(cityLabel);
      if (request !== searchRequest) return;
      cityMatches = matches;
      setCityStatus('');
      if (!matches.length) errors.city = 'Города не найдены.';
    } catch {
      if (request !== searchRequest) return;
      setCityStatus('');
      errors.city = 'Не удалось найти город.';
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
      const response = await calculateLocally(request);
      if (epoch !== calculationEpoch) return;
      session.complete(response);
      if (updateUrl) {
        try {
          const sharedUrl = writeSharedBirth(window.location.href, request);
          history.replaceState(null, '', `${sharedUrl.pathname}${sharedUrl.search}${sharedUrl.hash}`);
        } catch {
          session.setStatus('Расчёт готов. Не удалось обновить ссылку для сохранения данных.', 'error');
        }
      }
    } catch (error) {
      if (epoch !== calculationEpoch) return;
      const code = typeof error === 'object' && error !== null && 'code' in error ? error.code : '';
      const field: Field | undefined = code === 'invalid-offset' ? 'utcOffset'
        : code === 'invalid-local-time' || code === 'ambiguous-local-time' ? 'time'
        : code === 'invalid-time-zone' || code === 'missing-time-zone' ? 'city' : undefined;
      if (field) {
        errors[field] = code === 'invalid-local-time' ? 'Это местное время не существует.'
          : code === 'ambiguous-local-time' ? 'Это местное время повторяется.'
          : code === 'invalid-offset' ? 'Укажите UTC-offset в формате +03:00.'
          : 'Выберите город с часовым поясом.';
        session.loading = false;
        session.setStatus('');
        await focusField(field);
        return;
      }
      session.fail(calculationErrorMessage(error));
    }
  }

  function reset() {
    calculationEpoch += 1;
    searchRequest += 1;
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
  if (settingsOpen && event.key === 'Escape' && event.target instanceof Element && event.target.closest('.input-panel')) {
    event.preventDefault();
    showSettings(false);
  }
}} />

<section class="input-panel" aria-labelledby="birth-data-title">
  <div class="birth-heading">
    <h2 id="birth-data-title" tabindex="-1" bind:this={settingsHeading}>{settingsOpen ? 'Настройки карты' : 'Данные рождения'}</h2>
    <button class="gear bp-compact-cut" data-bp-variant="BTN_SFT_C02_ICO" type="button" bind:this={settingsButton}
      aria-label="Настройки карты" title="Настройки карты" aria-controls="birth-settings" aria-expanded={settingsOpen}
      onclick={() => showSettings(!settingsOpen)}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="M10 3h4l.7 2.4a7 7 0 0 1 1.6.9l2.4-.6 2 3.5-1.7 1.8a7 7 0 0 1 0 2l1.7 1.8-2 3.5-2.4-.6a7 7 0 0 1-1.6.9L14 21h-4l-.7-2.4a7 7 0 0 1-1.6-.9l-2.4.6-2-3.5 1.7-1.8a7 7 0 0 1 0-2L3.3 9.2l2-3.5 2.4.6a7 7 0 0 1 1.6-.9L10 3Z"/><circle cx="12" cy="12" r="2.8"/></svg>
    </button>
  </div>
  <form id="birth-form" novalidate onsubmit={(event) => { event.preventDefault(); if (!settingsOpen) void calculate(); }}>
    <div class="birth-pane" class:inactive={settingsOpen} inert={settingsOpen}>
    <div class="form-grid birth-date-time">
      <div class="date-group"><label>Дата<input name="date" type="date" required bind:this={dateInput} bind:value={date} oninput={(event) => { date = event.currentTarget.value; revalidate('date'); }}
        aria-invalid={Boolean(errors.date)} aria-describedby={errors.date ? 'date-feedback' : undefined} /></label>
        <FieldFeedback id="date-feedback" error={errors.date} reserve="Укажите дату рождения." /></div>
      <div class="time-group"><label>Время<input name="time" type="time" required={!isCosmogram}
        disabled={isCosmogram} bind:this={timeInput} bind:value={time} oninput={(event) => { time = event.currentTarget.value; revalidate('time'); }}
        aria-invalid={Boolean(errors.time)} aria-describedby={errors.time ? 'time-feedback' : undefined} /></label>
      <label class="checkbox-label cosmogram-control"><input name="cosmogram" type="checkbox" bind:checked={isCosmogram} onchange={(event) => { isCosmogram = event.currentTarget.checked; updateChartMode(); }} /><span>Время неизвестно</span></label>
      <FieldFeedback id="time-feedback" error={errors.time} reserve="Укажите время в формате ЧЧ:ММ." /></div>
    </div>
    <div class="form-grid form-row">
      <label class="city-field">Город<input name="city" type="search" autocomplete="off" placeholder="Например, Минск"
        required={!isCosmogram} bind:this={cityInput} bind:value={cityLabel} oninput={() => { resetCitySelection(); revalidate('city'); }}
        aria-invalid={Boolean(errors.city)} aria-describedby={errors.city || cityStatus ? 'city-feedback' : undefined}
        onkeydown={(event) => { if (event.key === 'Enter') { event.preventDefault(); void search(); } }} /></label>
      <button class="secondary-button" id="city-search" type="button" onclick={() => void search()}>Найти город</button>
    </div>
    <div aria-live="polite"><FieldFeedback id="city-feedback" error={errors.city} hint={cityStatus} reserve="Выберите город из результатов поиска." /></div>
    <div id="city-results" class="city-results" aria-live="polite">
      {#if cityMatches.length}
        {#each cityMatches as match, index (index)}
          <button type="button" class="city-option" onclick={() => selectCity(match)}>{match.label}</button>
        {/each}
      {/if}
    </div>
    <output id="location-output">{locationText}</output>
    <div class="form-actions">
      <button class="primary-button" data-bp-variant="BTN_SOL_C00_TXT" type="submit" disabled={session.loading}>{isCosmogram ? 'Построить космограмму' : 'Построить карту'}</button>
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
        <FieldFeedback id="offset-feedback" error={errors.utcOffset} hint="Оставьте пустым для автоматического определения" reserve="Оставьте пустым для автоматического определения" />
      </div>
    </div>
      <button class="secondary-button settings-done" type="button" onclick={() => showSettings(false)}>Ок</button>
    </div>
  </form>
</section>

<style>
  .input-panel { width: min(100%, 570px); border-radius: var(--radius-base); padding: 18px 30px 21px; font-family: var(--font-technical); }
  .birth-heading { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 10px; }
  .input-panel label:not(.checkbox-label) { gap: 9px; }
  .birth-heading h2 { font-size: 18px; margin: 0; }
  .gear { width: 34px; height: 34px; padding: 7px; color: var(--text-muted); flex: none; }
  .gear:hover, .gear[aria-expanded='true'] { color: var(--text); --bp-chrome-border: var(--accent-primary); }
  .gear[aria-expanded='true'] { --bp-chrome-fill: var(--accent-primary); color: var(--on-primary); }
  .gear svg { width: 100%; height: 100%; display: block; }
  #birth-form { display: grid; grid-template-columns: minmax(0, 1fr); }
  .birth-pane { grid-area: 1 / 1; min-width: 0; }
  .inactive { visibility: hidden; pointer-events: none; }
  .birth-pane input:not([type='checkbox']), .birth-pane button { border-radius: var(--radius-base); }
  .birth-date-time { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); align-items: start; gap: 5px 12px; }
  .birth-date-time .cosmogram-control { min-height: 28px; font-size: 14px; }
  .birth-pane .form-row { margin-top: 9px; }
  .birth-pane .form-actions { margin-top: 13px; gap: 8px; }
  .birth-pane .form-actions .primary-button { flex: 1; min-width: 0; }
  .birth-pane .form-actions .secondary-button { flex: 0 0 auto; }
  .birth-pane output { padding-top: 4px; }
  .birth-pane output:empty { display: none; }
  .birth-pane .city-results:empty { margin-top: 0; }
  #birth-settings { display: flex; flex-direction: column; align-items: flex-start; }
  .settings-fields { width: 100%; display: flex; align-items: flex-start; gap: 12px; }
  .settings-field { flex: 1 1 0; min-width: 0; }
  .settings-field > label { margin-bottom: 9px; }
  .settings-field p { font-size: 13px; }
  .settings-done { margin-top: auto; align-self: flex-start; }
  @media(max-width: 600px) {
    .input-panel { padding: 14px; }
    .settings-fields { flex-wrap: wrap; }
    .settings-field { flex-basis: 100%; }
    .birth-date-time { grid-template-columns: minmax(0, 1fr); }
    .birth-pane .form-grid { gap: 6px; }
  }
</style>
