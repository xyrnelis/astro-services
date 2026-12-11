<script lang="ts">
  import { onMount } from 'svelte';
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
  let citySearched = $state(false);
  let cityStatus = $state('');
  let cityStatusKind = $state('');
  let useOffset = $state(false);
  let utcOffset = $state('');
  let searchRequest = 0;
  let calculationEpoch = 0;

  const locationText = $derived(selectedCity
    ? `${selectedCity.timeZone} · ${selectedCity.latitude.toFixed(4)}, ${selectedCity.longitude.toFixed(4)}`
    : 'Город не выбран');

  function updateChartMode() {
    houseSystem = isCosmogram ? 'whole-sign-sun' : 'placidus';
  }

  function formatTime(event: Event) {
    const digits = (event.currentTarget as HTMLInputElement).value.replace(/\D/g, '').slice(0, 4);
    time = digits.length > 2 ? `${digits.slice(0, 2)}:${digits.slice(2)}` : digits;
  }

  function selectCity(city: BirthCity) {
    searchRequest += 1;
    selectedCity = city;
    cityLabel = city.label;
    cityMatches = [];
    citySearched = false;
    setCityStatus('');
  }

  function setCityStatus(message: string, kind = '') {
    cityStatus = message;
    cityStatusKind = kind;
  }

  function resetCitySelection() {
    searchRequest += 1;
    selectedCity = null;
    cityMatches = [];
    citySearched = false;
    setCityStatus('');
  }

  async function search() {
    const request = ++searchRequest;
    setCityStatus('Ищем город...');
    try {
      const matches = await searchCity(cityLabel);
      if (request !== searchRequest) return;
      cityMatches = matches;
      citySearched = true;
      setCityStatus('');
    } catch (error) {
      if (request !== searchRequest) return;
      setCityStatus(error instanceof Error ? error.message : 'Не удалось найти город.', 'error');
    }
  }

  async function calculate(updateUrl = true) {
    if (session.loading) return;
    const epoch = ++calculationEpoch;
    session.begin();
    try {
      if (!selectedCity && !isCosmogram) {
        session.fail('Сначала выберите город из результатов поиска.');
        return;
      }
      const request: CalculationRequest = {
        date,
        time: isCosmogram ? null : time,
        city: selectedCity,
        utcOffset: !isCosmogram && useOffset ? utcOffset : undefined,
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
      session.fail(calculationErrorMessage(error));
    }
  }

  function reset() {
    calculationEpoch += 1;
    searchRequest += 1;
    date = '';
    time = '';
    isCosmogram = false;
    houseSystem = 'placidus';
    cityLabel = '';
    selectedCity = null;
    cityMatches = [];
    citySearched = false;
    setCityStatus('');
    useOffset = false;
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
      useOffset = !isCosmogram && shared.utcOffset !== null;
      utcOffset = shared.utcOffset ?? '';
      void calculate(false);
    } catch (error) {
      session.setStatus(error instanceof Error ? error.message : 'Не удалось прочитать данные из ссылки.', 'error');
    }
  });
</script>

<section class="input-panel" aria-labelledby="birth-data-title">
  <h2 id="birth-data-title">Данные рождения</h2>
  <form id="birth-form" novalidate onsubmit={(event) => { event.preventDefault(); void calculate(); }}>
    <div class="form-grid">
      <label>Дата<input name="date" type="date" required bind:value={date} /></label>
      <label>Время<input name="time" type="text" autocomplete="off" inputmode="text" placeholder="HH:MM"
        pattern="(?:[01][0-9]|2[0-3]):[0-5][0-9]" maxlength="5" required={!isCosmogram}
        disabled={isCosmogram} value={time} oninput={formatTime} /></label>
      <label class="checkbox-label cosmogram-control"><input name="cosmogram" type="checkbox" bind:checked={isCosmogram} onchange={updateChartMode} /><span>Космограмма (время неизвестно)</span></label>
    </div>
    <div class="form-grid form-row">
      <label class="checkbox-label"><input id="use-offset" type="checkbox" bind:checked={useOffset} disabled={isCosmogram} /><span>Использовать<br />UTC-offset</span></label>
      {#if !isCosmogram && useOffset}
        <label id="offset-field">UTC-offset<input name="utcOffset" type="text" inputmode="text" placeholder="+03:00" bind:value={utcOffset} /></label>
      {/if}
      <label class="city-field">Город<input name="city" type="search" autocomplete="off" placeholder="Например, Минск"
        required={!isCosmogram} bind:value={cityLabel} oninput={resetCitySelection}
        onkeydown={(event) => { if (event.key === 'Enter') { event.preventDefault(); void search(); } }} /></label>
      <button class="secondary-button" id="city-search" type="button" onclick={() => void search()}>Найти город</button>
    </div>
    <div id="city-results" class="city-results" aria-live="polite">
      {#if cityStatus}
        <p class={`status ${cityStatusKind}`}>{cityStatus}</p>
      {/if}
      {#if cityMatches.length}
        {#each cityMatches as match, index (index)}
          <button type="button" class="city-option" onclick={() => selectCity(match)}>{match.label}</button>
        {/each}
      {:else if citySearched}
        <p>Города не найдены.</p>
      {/if}
    </div>
    <output id="location-output">{locationText}</output>
    <div class="form-grid form-row">
      <label>Система домов
        <select name="houseSystem" aria-describedby="house-system-note" bind:value={houseSystem} disabled={isCosmogram}>
          <option value="placidus">Плацидус</option>
          <option value="whole-sign-sun">Полнознаковая от Солнца</option>
        </select>
      </label>
      {#if houseSystem === 'whole-sign-sun'}
        <p id="house-system-note">В системе целых знаков знак Солнца считается первым домом.</p>
      {/if}
    </div>
    <div class="form-actions">
      <button class="primary-button" type="submit" disabled={session.loading}>Рассчитать</button>
      <button class="secondary-button" id="clear-form" type="button" onclick={reset}>Очистить</button>
    </div>
  </form>
</section>
