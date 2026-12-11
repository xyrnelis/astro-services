import { calculateCombined } from '../lib/calculation/domain/calculate-combined.js';
import { calculatePersonalityCore } from '../lib/calculation/domain/calculate-personality-core.js';
import { findBoundaryMemberships } from '../lib/calculation/domain/find-boundary-memberships.js';
import { findReceptionLists } from '../lib/calculation/domain/find-receptions.js';
import { calculateChart } from '../lib/calculation/astronomy/chart-calculator.js';
import { getBrowserEphemeris } from '../lib/adapters/ephemeris/swiss-browser.js';
import { searchCity } from '../lib/adapters/city/geo.js';
import { resolveBirthInstant, resolveCosmogramInstant } from '../lib/calculation/astronomy/time.js';
import { resolveChartOptions } from '../lib/calculation/domain/chart-options.js';
import { renderCityMatches, renderPositions, renderResults, renderPersonalityCoreSummary } from '../lib/presentation/render.js';
import { clearSharedBirth, readSharedBirth, writeSharedBirth } from '../lib/presentation/share-url.js';

export function initializeApp(root = document, services = {}) {
  const {
    calculateCombined: calculateScores = calculateCombined,
    calculatePersonalityCore: calculateCore = calculatePersonalityCore,
    findBoundaryMemberships: detectMemberships = findBoundaryMemberships,
    findReceptionLists: detectReceptionLists = findReceptionLists,
    renderPositions: renderChartPositions = renderPositions,
    renderResults: renderCalculationResults = renderResults,
    calculateChart: buildChart = calculateChart,
    getBrowserEphemeris: loadEphemeris = getBrowserEphemeris,
    searchCity: findCities = searchCity,
    resolveBirthInstant: resolveBirth = resolveBirthInstant,
  } = services;
  const form = root.querySelector('#birth-form');
  const timeInput = form.elements.time;
  const cosmogramInput = form.elements.cosmogram;
  const houseSystemInput = form.elements.houseSystem;
  const houseSystemNote = root.querySelector('#house-system-note');
  const cityInput = form.elements.city;
  const citySearch = root.querySelector('#city-search');
  const cityResults = root.querySelector('#city-results');
  const useOffset = root.querySelector('#use-offset');
  const offsetField = root.querySelector('#offset-field');
  const locationOutput = root.querySelector('#location-output');
  const status = root.querySelector('#status');
  const results = root.querySelector('#results');
  const positions = root.querySelector('#positions-results');
  const clearButton = root.querySelector('#clear-form');
  const resultSettings = root.querySelector('#result-settings');
  const receptionToggle = root.querySelector('#reception-toggle');
  const receptionStepsToggle = root.querySelector('#reception-steps-toggle');
  const receptionHousesToggle = root.querySelector('#reception-houses-toggle');
  const receptionSignsToggle = root.querySelector('#reception-signs-toggle');
  const receptionConjunctionsToggle = root.querySelector('#reception-conjunctions-toggle');
  const boundaryToggle = root.querySelector('#boundary-toggle');
  const boundaryStepsToggle = root.querySelector('#boundary-steps-toggle');
  const boundaryHousesToggle = root.querySelector('#boundary-houses-toggle');
  const boundarySignsToggle = root.querySelector('#boundary-signs-toggle');
  const boundaryConjunctionsToggle = root.querySelector('#boundary-conjunctions-toggle');
  const receptionHelpButtons = [...root.querySelectorAll('[data-reception-help], [data-boundary-help]')];
  const pageWindow = root.defaultView ?? window;
  let matches = [];
  let selectedCity = null;
  let searchRequest = 0;
  let completedCalculation = null;
  let activeReceptionHelp = null;

  positions.addEventListener('change', (event) => {
    if (!event.target.matches('[data-core-option]') || !completedCalculation?.core) return;
    const key = ['dual', 'boundaries', 'receptions'].map((option) => (
      positions.querySelector(`[data-core-option="${option}"]`).checked ? '1' : '0'
    )).join('');
    positions.querySelector('[data-core-summary]').innerHTML = renderPersonalityCoreSummary(completedCalculation.core.variants[key]);
  });

  const closeReceptionHelp = () => {
    if (!activeReceptionHelp) return;
    const popover = root.querySelector(`#${activeReceptionHelp.getAttribute('aria-controls')}`);
    popover.hidden = true;
    activeReceptionHelp.setAttribute('aria-expanded', 'false');
    activeReceptionHelp = null;
  };
  const openReceptionHelp = (button) => {
    if (activeReceptionHelp === button) return;
    closeReceptionHelp();
    const popover = root.querySelector(`#${button.getAttribute('aria-controls')}`);
    popover.hidden = false;
    button.setAttribute('aria-expanded', 'true');
    activeReceptionHelp = button;
  };

  const receptionOptionKey = () => [
    receptionStepsToggle.checked,
    receptionHousesToggle.checked,
    receptionSignsToggle.checked,
    receptionConjunctionsToggle.checked,
  ].map((enabled) => (enabled ? '1' : '0')).join('');
  const updateReceptionControls = () => {
    const enabled = !receptionToggle.disabled && receptionToggle.checked;
    receptionStepsToggle.disabled = !enabled;
    receptionHousesToggle.disabled = !enabled;
    receptionSignsToggle.disabled = !enabled;
    if (!receptionSignsToggle.checked) receptionConjunctionsToggle.checked = false;
    receptionConjunctionsToggle.disabled = !enabled || !receptionSignsToggle.checked;
  };
  const boundaryOptionKey = () => [boundaryStepsToggle, boundaryHousesToggle, boundarySignsToggle, boundaryConjunctionsToggle]
    .map((toggle) => (toggle.checked ? '1' : '0')).join('');
  const updateBoundaryControls = () => {
    const enabled = !boundaryToggle.disabled && boundaryToggle.checked;
    boundaryStepsToggle.disabled = !enabled;
    boundaryHousesToggle.disabled = !enabled;
    boundarySignsToggle.disabled = !enabled;
    if (!boundarySignsToggle.checked) boundaryConjunctionsToggle.checked = false;
    boundaryConjunctionsToggle.disabled = !enabled || !boundarySignsToggle.checked;
  };
  const renderCompletedResults = () => {
    if (completedCalculation) {
      results.innerHTML = renderCalculationResults(
        completedCalculation,
        receptionToggle.checked,
        receptionOptionKey(),
        { includeBoundaries: boundaryToggle.checked, boundaryOptionKey: boundaryOptionKey() },
      );
    }
  };

  const setStatus = (message, kind = '') => {
    status.textContent = message;
    status.className = `status ${kind}`;
  };
  const selectCity = (city) => {
    selectedCity = city;
    cityInput.value = city.label;
    locationOutput.textContent = `${city.timeZone} · ${city.latitude.toFixed(4)}, ${city.longitude.toFixed(4)}`;
    cityResults.replaceChildren();
    setStatus('');
  };

  citySearch.addEventListener('click', async () => {
    const request = ++searchRequest;
    setStatus('Ищем город...');
    try {
      matches = await findCities(cityInput.value);
      if (request !== searchRequest) return;
      cityResults.innerHTML = renderCityMatches(matches);
      setStatus('');
    } catch (error) {
      setStatus(error.message || 'Не удалось найти город.', 'error');
    }
  });
  cityInput.addEventListener('input', () => {
    searchRequest += 1;
    selectedCity = null;
    matches = [];
    cityResults.replaceChildren();
    locationOutput.textContent = 'Город не выбран';
  });
  timeInput.addEventListener('input', () => {
    const digits = timeInput.value.replace(/\D/g, '').slice(0, 4);
    timeInput.value = digits.length > 2 ? `${digits.slice(0, 2)}:${digits.slice(2)}` : digits;
  });
  cityResults.addEventListener('click', (event) => {
    const button = event.target.closest('[data-city-index]');
    if (button) selectCity(matches[Number(button.dataset.cityIndex)]);
  });
  cityInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      citySearch.click();
    }
  });
  form.addEventListener('keydown', (event) => {
    if (
      event.key === 'Enter'
      && event.target !== cityInput
      && event.target.tagName !== 'BUTTON'
      && (selectedCity || cosmogramInput.checked)
      && form.elements.date.value
      && (cosmogramInput.checked || form.elements.time.value)
    ) {
      event.preventDefault();
      form.requestSubmit();
    }
  });
  const updateHouseSystemNote = () => { houseSystemNote.hidden = houseSystemInput.value !== 'whole-sign-sun'; };
  const updateChartMode = () => {
    const cosmogram = cosmogramInput.checked;
    timeInput.required = !cosmogram;
    timeInput.disabled = cosmogram;
    cityInput.required = !cosmogram;
    useOffset.disabled = cosmogram;
    offsetField.hidden = cosmogram || !useOffset.checked;
    houseSystemInput.value = cosmogram ? 'whole-sign-sun' : 'placidus';
    houseSystemInput.disabled = cosmogram;
    updateHouseSystemNote();
  };
  cosmogramInput.addEventListener('change', updateChartMode);
  houseSystemInput.addEventListener('change', updateHouseSystemNote);
  useOffset.addEventListener('change', () => { offsetField.hidden = !useOffset.checked; });
  clearButton.addEventListener('click', () => {
    form.reset();
    updateChartMode();
    selectedCity = null;
    matches = [];
    searchRequest += 1;
    cityResults.replaceChildren();
    results.replaceChildren();
    positions.replaceChildren();
    completedCalculation = null;
    receptionToggle.checked = false;
    receptionToggle.disabled = true;
    receptionStepsToggle.checked = false;
    receptionHousesToggle.checked = true;
    receptionSignsToggle.checked = true;
    receptionConjunctionsToggle.checked = true;
    updateReceptionControls();
    boundaryToggle.checked = false;
    boundaryToggle.disabled = true;
    boundaryStepsToggle.checked = false;
    boundaryHousesToggle.checked = true;
    boundarySignsToggle.checked = true;
    boundaryConjunctionsToggle.checked = true;
    updateBoundaryControls();
    resultSettings.hidden = true;
    offsetField.hidden = true;
    locationOutput.textContent = 'Город не выбран';
    setStatus('');
    const clearedUrl = clearSharedBirth(pageWindow.location.href);
    pageWindow.history.replaceState(null, '', `${clearedUrl.pathname}${clearedUrl.search}${clearedUrl.hash}`);
  });

  receptionToggle.addEventListener('change', () => {
    updateReceptionControls();
    renderCompletedResults();
  });
  [receptionStepsToggle, receptionHousesToggle, receptionSignsToggle, receptionConjunctionsToggle]
    .forEach((toggle) => toggle.addEventListener('change', () => {
      updateReceptionControls();
      renderCompletedResults();
    }));
  [boundaryToggle, boundaryStepsToggle, boundaryHousesToggle, boundarySignsToggle, boundaryConjunctionsToggle]
    .forEach((toggle) => toggle.addEventListener('change', () => {
      updateBoundaryControls();
      renderCompletedResults();
    }));
  receptionHelpButtons.forEach((button) => {
    const option = button.closest('.reception-option');
    button.addEventListener('click', (event) => {
      event.preventDefault();
      if (activeReceptionHelp === button) closeReceptionHelp();
      else openReceptionHelp(button);
    });
    button.addEventListener('focus', () => openReceptionHelp(button));
    button.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        openReceptionHelp(button);
      }
    });
    button.addEventListener('mouseenter', () => openReceptionHelp(button));
    option.addEventListener('mouseleave', () => {
      if (!option.contains(root.activeElement)) closeReceptionHelp();
    });
  });
  root.addEventListener('click', (event) => {
    if (!event.target.closest('.reception-option')) closeReceptionHelp();
  });
  root.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeReceptionHelp();
  });

  const calculate = async ({ updateUrl = true } = {}) => {
    setStatus('Загружаем эфемериды и рассчитываем карту...');
    results.replaceChildren();
    positions.replaceChildren();
    completedCalculation = null;
    receptionToggle.checked = false;
    receptionToggle.disabled = true;
    updateReceptionControls();
    boundaryToggle.checked = false;
    boundaryToggle.disabled = true;
    updateBoundaryControls();
    resultSettings.hidden = true;
    try {
      if (!selectedCity && !cosmogramInput.checked) {
        throw new Error('Сначала выберите город из результатов поиска.');
      }
      const options = resolveChartOptions({ chartMode: cosmogramInput.checked ? 'cosmogram' : 'timed', houseSystem: houseSystemInput.value });
      const birthTime = options.chartMode === 'cosmogram' ? null : form.elements.time.value.replace(/^(\d{2}:\d{2}):00$/, '$1');
      const birth = options.chartMode === 'cosmogram' ? resolveCosmogramInstant(form.elements.date.value) : resolveBirth({
        date: form.elements.date.value,
        time: birthTime,
        timeZone: selectedCity.timeZone,
        utcOffset: useOffset.checked ? form.elements.utcOffset.value : undefined,
      });
      const ephemeris = await loadEphemeris();
      const chart = await buildChart({ ...birth, ...options, latitude: selectedCity?.latitude, longitude: selectedCity?.longitude }, ephemeris);
      const memberships = detectMemberships(chart.positions, chart.cusps);
      const { receptions, boundaryReceptions } = detectReceptionLists(chart.positions, memberships);
      const result = calculateScores(chart.positions, chart.cusps, memberships, receptions, boundaryReceptions);
      const core = calculateCore({ ...chart, houseSystem: options.houseSystem }, { memberships, receptions, boundaryReceptions });
      const birthDetails = {
        ...birth,
        ...options,
        cityLabel: selectedCity?.label,
        date: form.elements.date.value,
        time: birthTime,
        latitude: selectedCity?.latitude,
        longitude: selectedCity?.longitude,
      };
      positions.innerHTML = renderChartPositions(chart, birthDetails, receptions, { memberships, boundaryReceptions }, core);
      completedCalculation = { positions: chart.positions, cusps: chart.cusps, houseSystem: options.houseSystem, core, pairs: receptions, memberships, boundaryReceptions, result };
      receptionToggle.disabled = false;
      updateReceptionControls();
      boundaryToggle.disabled = false;
      updateBoundaryControls();
      resultSettings.hidden = false;
      renderCompletedResults();
      if (updateUrl) {
        const sharedUrl = writeSharedBirth(pageWindow.location.href, {
          date: birthDetails.date,
          time: birthDetails.time,
          city: selectedCity,
          utcOffset: useOffset.checked ? form.elements.utcOffset.value : undefined,
          ...options,
        });
        pageWindow.history.replaceState(null, '', `${sharedUrl.pathname}${sharedUrl.search}${sharedUrl.hash}`);
      }
      setStatus('Расчёт готов.', 'success');
      return true;
    } catch (error) {
      setStatus(error.message || 'Не удалось выполнить расчёт.', 'error');
      return false;
    }
  };

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    await calculate();
  });

  const restoreSharedCalculation = async () => {
    try {
      const sharedBirth = readSharedBirth(pageWindow.location.search);
      if (!sharedBirth) return;
      form.elements.date.value = sharedBirth.date;
      form.elements.time.value = sharedBirth.time ?? '';
      cosmogramInput.checked = sharedBirth.chartMode === 'cosmogram';
      updateChartMode();
      houseSystemInput.value = sharedBirth.houseSystem ?? 'placidus';
      updateHouseSystemNote();
      cityInput.value = sharedBirth.city?.label ?? '';
      selectedCity = sharedBirth.city;
      useOffset.checked = !cosmogramInput.checked && sharedBirth.utcOffset !== null;
      offsetField.hidden = cosmogramInput.checked || !useOffset.checked;
      form.elements.utcOffset.value = sharedBirth.utcOffset ?? '';
      locationOutput.textContent = selectedCity ? `${selectedCity.timeZone} · ${selectedCity.latitude.toFixed(4)}, ${selectedCity.longitude.toFixed(4)}` : 'Город не выбран';
      await calculate({ updateUrl: false });
    } catch (error) {
      setStatus(error.message || 'Не удалось прочитать данные из ссылки.', 'error');
    }
  };

  void restoreSharedCalculation();
}
