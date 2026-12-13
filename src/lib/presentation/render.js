import {
  CHANNELS,
  DISPLAY_PLANETS,
  PLANET_NAMES,
  SIGN_NAMES_IN,
} from '../calculation/domain/channels.js';
import { channelIndexById } from '../calculation/domain/channel-relations.js';
import { PLANET_LABELS, SIGN_LABELS, HOUSE_LABELS, CONJUNCTION_SYMBOL } from './icons.js';

export const COSMOGRAM_WARNING = 'Время рождения неизвестно. Расчёт на 12:00 по времени Минска. Положения объектов приблизительные, знаки могут меняться в течение дня.';

function escapeHtml(value) {
  return String(value).replace(/[&<>'"]/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;',
  }[character]));
}

function formatScore(score, composite) {
  const boundary = score.boundary ?? 0;
  const reception = score.reception ?? 0;
  if (!boundary && !reception) return String(score.base);
  if (composite) {
    const boundaryText = boundary ? `<span class="boundary-count">+${boundary}${reception ? 'п' : ' погр.'}</span>` : '';
    const receptionText = reception ? `<span class="reception-count">+${reception}${boundary ? 'р' : ' рец.'}</span>` : '';
    return `${score.base} / ${score.total} (${[boundaryText, receptionText].filter(Boolean).join(', ')})`;
  }
  return `${score.base} / ${score.total} <span class="reception-count">(рец +${score.reception})</span>`;
}

// Use structured award fields to create the visual explanation. The core itself
// retains only plain text, so its outputs can be JSON serialized or served via API.
export function renderAwardReason(event) {
  const planet = PLANET_LABELS[event.sourcePlanet];
  if (!planet) return escapeHtml(event.reason ?? '');
  if ([5, 6].includes(event.step)) {
    const partner = PLANET_LABELS[event.matchedPlanet];
    const sign = SIGN_LABELS[event.matchedSign];
    if (partner && sign) return `${planet} ${CONJUNCTION_SYMBOL} ${partner} в знаке ${sign}`;
  }
  if (event.matchedSign && SIGN_LABELS[event.matchedSign]) return `${planet} в знаке ${SIGN_LABELS[event.matchedSign]}`;
  if (event.matchedHouse && HOUSE_LABELS[event.matchedHouse]) return `${planet} в ${HOUSE_LABELS[event.matchedHouse]} доме`;
  return escapeHtml(event.reason ?? '');
}

export function renderMatrixParts(result, includeReceptions) {
  const selectedRankings = result.ranking;
  const headings = CHANNELS.map((channel) => `<th scope="col">${channel.label}</th>`).join('');
  const highlightedByChannel = [];
  const rows = CHANNELS.map((channel, rowIndex) => {
    const values = result.matrix[rowIndex];
    const highlights = selectedRankings.rowHighlights[rowIndex].entries;
    const highlightByChannel = Object.fromEntries(highlights.map((entry) => [entry.targetChannel, entry.level]));
    const highlighted = highlights
      .map(({ targetChannel }) => {
        const targetIndex = channelIndexById[targetChannel];
        return `${CHANNELS[targetIndex].label} ${formatScore(values[targetIndex], includeReceptions)}`;
      })
      .join(', ');
    highlightedByChannel.push(`<li><strong>${channel.label}</strong><span>${highlighted}</span></li>`);
    const cells = values.map((value, targetIndex) => {
      const level = highlightByChannel[CHANNELS[targetIndex].id];
      const className = level === 'highest' ? 'matrix-highest' : level === 'runnerUp' ? 'matrix-runner-up' : '';
      return `<td${className ? ` class="${className}"` : ''}>${formatScore(value, includeReceptions)}</td>`;
    }).join('');
    return `<tr><th scope="row">${channel.label}</th>${cells}<td class="total-cell">${formatScore(result.rowTotals[rowIndex], includeReceptions)}</td></tr>`;
  }).join('');
  const leaders = selectedRankings.globalLeaders.map((id) => CHANNELS[channelIndexById[id]].label).join(', ');
  const ranking = selectedRankings.overallOrder
    .map(({ channelId }) => {
      const index = channelIndexById[channelId];
      return `<li>${CHANNELS[index].label}: ${formatScore(result.rowTotals[index], includeReceptions)}</li>`;
    })
    .join('');
  return { table: `<table class="matrix"><thead><tr><th scope="col">Исходный канал</th>${headings}<th scope="col">Сумма</th></tr></thead><tbody>${rows}</tbody></table>`, summary: `<div class="matrix-summary"><section class="summary-block"><h3>Верхние значения по каналам</h3><ul class="matrix-highlights">${highlightedByChannel.join('')}</ul></section><section class="summary-block"><h3>Глобальный максимум</h3><p>${leaders}</p></section><section class="summary-block"><h3>Ранжирование по сумме</h3><ol class="ranking">${ranking}</ol></section></div>` };
}

function stepLabels(channel) {
  const [primary, secondary] = channel.planets.map((planet) => PLANET_LABELS[planet]);
  return {
    1: `${primary} в знаке`,
    2: `${primary} в доме`,
    3: `${secondary} в знаке`,
    4: `${secondary} в доме`,
    5: `Планеты в соединении с ${primary} (полнознак)`,
    6: `Планеты в соединении с ${secondary} (полнознак)`,
    7: 'Планеты в домах канала',
    8: 'Планеты в знаках канала',
  };
}

function renderSteps(labels, events, boundaryEvents, omitEmpty = false) {
  return Array.from({ length: 8 }, (_, index) => {
    const step = index + 1;
    const stepEvents = [...events.filter((event) => event.step === step), ...boundaryEvents.filter((event) => event.step === step).map((event) => ({ ...event, boundary: true }))];
    if (omitEmpty && !stepEvents.length) return '';
    const items = stepEvents.length
      ? `<ul>${stepEvents.map((event) => `<li><strong>${CHANNELS[event.targetIndex].label} +1</strong><span>${renderAwardReason(event)}${event.boundary ? ' (погр)' : ''}</span></li>`).join('')}</ul>`
      : '<p class="empty-step">0 значений</p>';
    return `<section class="step"><h4>Шаг ${step}: ${labels[step]}</h4>${items}</section>`;
  }).join('');
}

function receptionAfterTitle(pair, positions) {
  const [first, second] = pair.planets;
  const firstVirtualPosition = positions[second];
  const secondVirtualPosition = positions[first];
  return `${PLANET_NAMES[first]} в ${SIGN_NAMES_IN[firstVirtualPosition.sign]}, ${firstVirtualPosition.house} дом ↔ ${PLANET_NAMES[second]} в ${SIGN_NAMES_IN[secondVirtualPosition.sign]}, ${secondVirtualPosition.house} дом`;
}

function receptionListTitle(pair, positions) {
  const [first, second] = pair.planets;
  return `${PLANET_NAMES[first]} в ${SIGN_NAMES_IN[positions[first].sign]}, ${positions[first].house} дом ↔ ${PLANET_NAMES[second]} в ${SIGN_NAMES_IN[positions[second].sign]}, ${positions[second].house} дом`;
}

function renderReceptionStep(channel, labels, result, positions, pairs, includeBoundaries, accepts, omitEmpty) {
  const pairById = Object.fromEntries(pairs.map((pair) => [pair.id, pair]));
  const groups = result.receptions
    .map((contribution) => ({
      contribution,
      events: contribution.events.filter(accepts),
      boundaryEvents: includeBoundaries ? (contribution.boundaryEvents ?? []).filter(accepts) : [],
    }))
    .filter(({ events, boundaryEvents }) => events.length || boundaryEvents.length)
    .map(({ contribution, events, boundaryEvents }) => {
      const pair = pairById[contribution.pairId];
      const configuration = pair.signs ? ` (${pair.planets.map((planet, index) => `${PLANET_NAMES[planet]} в ${SIGN_NAMES_IN[pair.signs[index]]}`).join(' ↔ ')})` : '';
      const title = receptionAfterTitle(pair, positions) + configuration;
      const items = (entries, boundary) => entries.map((event) => {
        const step = `Шаг ${event.step} (${labels[event.step]})`;
        const award = `${CHANNELS[event.targetIndex].label} +1`;
        const reason = `${renderAwardReason(event)}${boundary ? ' (погр)' : ''}`;
        return `<li><span>${step}: <strong>${award}</strong></span> <span>${reason}</span></li>`;
      }).join('');
      return `<section class="reception-group"><h5>${escapeHtml(title)}</h5><ul>${items(events, false)}${items(boundaryEvents, true)}</ul></section>`;
    });
  if (omitEmpty && !groups.length) return '';
  const content = groups.length ? groups.join('') : '<p class="empty-step">0 значений</p>';
  return `<section class="step reception-step"><h4>Шаг 9: Взаимные рецепции</h4>${content}</section>`;
}

/** @param {{ targetIndex?: number | null, omitEmpty?: boolean }} [options] */
export function renderChannelBody(channel, result, positions, pairs, includeReceptions, includeBoundaries, options = {}) {
  const { targetIndex = null, omitEmpty = false } = options;
  const labels = stepLabels(channel);
  const accepts = (event) => event.sourceChannel === channel.id
    && (targetIndex === null || event.targetIndex === targetIndex);
  const events = result.baseEvents.filter(accepts);
  const boundaryEvents = includeBoundaries ? (result.boundaries ?? []).flatMap((group) => group.events.filter(accepts)) : [];
  const receptionStep = includeReceptions
    ? renderReceptionStep(channel, labels, result, positions, pairs, includeBoundaries, accepts, omitEmpty)
    : '';
  return `${renderSteps(labels, events, boundaryEvents, omitEmpty)}${receptionStep}`;
}

function renderChannelDetails(result, positions, pairs, includeReceptions, includeBoundaries) {
  return `<section id="calculation" class="result-section"><h2>Подробный расчёт</h2><div class="channel-list">${CHANNELS.map((channel) =>
    `<details class="channel-row" data-channel="${channel.id}"><summary>${channel.label}</summary><div class="channel-body">${renderChannelBody(channel, result, positions, pairs, includeReceptions, includeBoundaries)}</div></details>`
  ).join('')}</div></section>`;
}

function formatBirthDetails(birth) {
  if (!birth) return '';
  const [year, month, day] = birth.date.split('-');
  const system = birth.houseSystem === 'whole-sign-sun' ? 'Полнознаковая от Солнца' : 'Плацидус';
  const city = birth.cityLabel ? `, ${escapeHtml(birth.cityLabel)}, ${birth.latitude.toFixed(4)}, ${birth.longitude.toFixed(4)}` : '';
  if (birth.chartMode === 'cosmogram') {
    return `<p class="birth-summary">${day}.${month}.${year}, космограмма, ${system}${city}. ${COSMOGRAM_WARNING}</p>`;
  }
  const time = birth.time.length === 5 ? `${birth.time}:00` : birth.time;
  return `<p class="birth-summary">${day}.${month}.${year} ${escapeHtml(time)} (${escapeHtml(birth.timeZone)})${city}, ${system}</p>`;
}

function renderReceptions(receptions, positions, structured = false) {
  const items = receptions.map(({ planets: [first, second] }) => {
    if (structured) {
      const placed = (planet) => `${PLANET_NAMES[planet]} в ${SIGN_NAMES_IN[positions[planet].sign]}, ${positions[planet].house} дом`;
      return `<li class="reception-pair"><span>${escapeHtml(placed(first))}</span><span class="pair-arrow">↔</span><span>${escapeHtml(placed(second))}</span></li>`;
    }
    return `<li>${escapeHtml(receptionListTitle({ planets: [first, second] }, positions))}</li>`;
  }).join('');
  const content = items || '<p class="empty-receptions">Взаимные рецепции не обнаружены</p>';
  return `<section class="receptions"><h3 class="heading-3">Взаимные рецепции</h3>${items ? `<ul>${items}</ul>` : content}</section>`;
}

function renderBoundaryMemberships(memberships, grouped = false, positions = {}) {
  if (!memberships.length) return '<section class="receptions"><h3 class="heading-3">Пограничности</h3><p class="empty-receptions">Пограничные положения не обнаружены</p></section>';
  const renderItem = (membership) => {
    const planet = PLANET_LABELS[membership.planetId] ?? escapeHtml(membership.planetId);
    if (membership.kind === 'sign') {
      const sign = SIGN_LABELS[membership.addedSign] ?? escapeHtml(membership.addedSign);
      return `<li>${planet} — знак ${sign}</li>`;
    }
    const house = HOUSE_LABELS[membership.addedHouse] ?? escapeHtml(membership.addedHouse);
    const cusp = HOUSE_LABELS[membership.cuspHouse] ?? escapeHtml(membership.cuspHouse);
    return `<li>${planet} — дом ${house} (Граница дома ${cusp})</li>`;
  };
  const groups = new Map();
  for (const membership of memberships) {
    if (!groups.has(membership.planetId)) groups.set(membership.planetId, []);
    groups.get(membership.planetId).push(membership);
  }
  const items = grouped ? [...groups.entries()].map(([planetId, group]) => {
    const details = group.map(membership => {
      if (membership.kind === 'sign') {
        const original = membership.natalSign ?? positions[planetId]?.sign;
        return `<span class="symbol-text">Знак ${SIGN_LABELS[original] ?? escapeHtml(original)} / ${SIGN_LABELS[membership.addedSign] ?? escapeHtml(membership.addedSign)}</span>`;
      }
      const original = membership.natalHouse ?? positions[planetId]?.house;
      return `<span class="symbol-text">Дом ${HOUSE_LABELS[original] ?? escapeHtml(original)} / ${HOUSE_LABELS[membership.addedHouse] ?? escapeHtml(membership.addedHouse)}</span>`;
    }).join('<span class="boundary-separator" aria-hidden="true">·</span>');
    return `<li class="boundary-object"><span class="boundary-symbol">${PLANET_LABELS[planetId] ?? escapeHtml(planetId)}</span><div class="boundary-content"><div class="boundary-name">${escapeHtml(PLANET_NAMES[planetId] ?? planetId)}</div><div class="boundary-metadata">${details}</div></div></li>`;
  }).join('') : memberships.map(renderItem).join('');
  return `<section class="receptions${grouped ? ' boundary-memberships' : ''}"><h3 class="heading-3">Пограничности</h3><ul>${items}</ul></section>`;
}

function renderBoundaryReceptions(receptions, structured = false) {
  if (structured && !receptions.length) return '';
  if (!receptions.length) return '<section class="receptions"><h3>Взаимные рецепции с пограничностью</h3><p class="empty-receptions">Взаимные рецепции с пограничностью не обнаружены</p></section>';
  const items = receptions.map(({ planets, signs, triggerIds }) => {
    const title = planets.map((planet, index) => `${PLANET_NAMES[planet]} в ${SIGN_NAMES_IN[signs[index]]}`).join(' ↔ ');
    const triggers = triggerIds.map((id) => {
      const [planet, , sign] = id.split(':');
      return `${PLANET_LABELS[planet] ?? escapeHtml(planet)} ${SIGN_LABELS[sign] ?? escapeHtml(sign)}`;
    }).join(', ');
    if (structured) {
      const [first, second] = planets.map((planet, index) => `${PLANET_NAMES[planet]} в ${SIGN_NAMES_IN[signs[index]]}`);
      return `<li class="reception-pair"><span>${escapeHtml(first)}</span><span class="pair-arrow">↔</span><span>${escapeHtml(second)}</span><span class="pair-metadata">(пограничность: ${triggers})</span></li>`;
    }
    return `<li>${escapeHtml(title)} (пограничность: ${triggers})</li>`;
  }).join('');
  return `<section class="receptions"><h3 class="heading-3">${structured ? 'С учётом пограничности' : 'Взаимные рецепции с пограничностью'}</h3><ul>${items}</ul></section>`;
}

function renderCoreReason(event) {
  const context = event.explanation;
  const placed = (planet, sign) => `${PLANET_LABELS[planet]} ${SIGN_LABELS[sign]}`;
  const recipient = placed(event.planetId, context.planetSign);
  const dispositor = `(дисп. ${placed('Sun', context.sunSign)})`;
  let reason = recipient;
  if (event.anchor) {
    reason += ` ${CONJUNCTION_SYMBOL} ${placed(event.anchor, context.anchorSign)}`;
    if (event.rule === 'ruler-conjunction') reason += ` ${dispositor}`;
  } else if (event.rule === 'sun-ruler') {
    reason += ` ${dispositor}`;
  } else if (event.rule === 'house-ruler') {
    reason += ` (упр. ${HOUSE_LABELS[1]} ${SIGN_LABELS[context.firstHouseSign]})`;
  } else if (event.rule === 'house-occupant') {
    reason += ` — ${HOUSE_LABELS[context.planetHouse]}`;
  }
  const transitions = (changes) => changes.map(({ planetId, kind, from, to }) => {
    const labels = kind === 'sign' ? SIGN_LABELS : HOUSE_LABELS;
    return `${PLANET_LABELS[planetId]} ${labels[from]} → ${labels[to]}`;
  }).join(', ');
  const reception = context.reception;
  if (reception) {
    reason += `; рецепция: ${reception.planets.map((planet, index) => placed(planet, reception.signs[index])).join(' ↔ ')}`;
  }
  if (reception?.boundaries.length) reason += `; погр.: ${transitions(reception.boundaries)}`;
  if (context.boundaryChanges.length) {
    const label = reception?.boundaries.length ? 'после обмена' : 'погр.';
    reason += `; ${label}: ${transitions(context.boundaryChanges)}`;
  }
  return reason;
}

export function renderPersonalityCoreSummary(variant) {
  const list = (summary) => summary.map(({ planetId, count }) => `<span class="core-entry">${PLANET_LABELS[planetId]}<span class="core-count">×${count}</span></span>`).join('');
  const additional = variant.supplementalSummary.length
    ? `<br /><span class="core-supplement"><span class="core-supplement-label">Дополнительно: </span>${list(variant.supplementalSummary)}</span>` : '';
  const phaseLabels = { boundary: 'Пограничность', reception: 'Рецепция', combined: 'Пограничность и рецепция' };
  const reasons = DISPLAY_PLANETS.map((planet) => {
    const events = variant.supplemental.filter((event) => event.planetId === planet);
    if (!events.length) return '';
    const rows = events.map((event) => `<li>${PLANET_LABELS[event.planetId]} — ${phaseLabels[event.phase]}: ${renderCoreReason(event)}</li>`).join('');
    return `<div class="core-occurrence-group" data-core-planet="${planet}"><h4>${PLANET_LABELS[planet]} ${PLANET_NAMES[planet]}</h4><ul>${rows}</ul></div>`;
  }).join('');
  return `<p>${list(variant.summary)}${additional}</p>${reasons ? `<details><summary>Дополнительные вхождения</summary><div class="core-occurrences-scroll" tabindex="0" role="region" aria-label="Дополнительные вхождения по планетам">${reasons}</div></details>` : ''}`;
}

// Partition view-only markup at the approved Personality Core insertion point.
// This enables reactive Svelte controls without changing placement/list order.
export function renderPositionParts(chart, birth, receptions = [], boundaryData) {
  const { memberships = [], boundaryReceptions = [] } = boundaryData ?? {};
  const rows = DISPLAY_PLANETS.map((planet) => {
    const position = chart.positions[planet];
    return `<tr><th scope="row">${PLANET_LABELS[planet]} ${SIGN_LABELS[position.sign]} ${escapeHtml(position.formattedLongitude ?? '—')}</th><td>${HOUSE_LABELS[position.house]}</td></tr>`;
  }).join('');
  const header = `<h2>Положения объектов</h2>${formatBirthDetails(birth)}<div class="table-scroll" tabindex="0" role="region" aria-label="Положения объектов"><table class="positions"><thead><tr><th>Планета</th><th>Дом</th></tr></thead><tbody>${rows}</tbody></table></div>`;
  const rest = `${boundaryData ? renderBoundaryMemberships(memberships) : ''}${renderReceptions(receptions, chart.positions)}${boundaryData ? renderBoundaryReceptions(boundaryReceptions) : ''}`;
  return { header, rest, boundaries: boundaryData ? renderBoundaryMemberships(memberships, true, chart.positions) : '', receptions: renderReceptions(receptions, chart.positions, true), boundaryReceptions: boundaryData ? renderBoundaryReceptions(boundaryReceptions, true) : '' };
}

export function selectResultView({ positions, pairs, boundaryReceptions = [], result }, includeReceptions = false, optionKey = '0111', { includeBoundaries = false, boundaryOptionKey = '0111' } = {}) {
  const calculation = result.base.calculation;
  const selected = includeReceptions && includeBoundaries
    ? result.combinedVariants[`${optionKey}:${boundaryOptionKey}`]
    : includeBoundaries ? result.boundaryVariants[boundaryOptionKey]
      : includeReceptions ? result.variants[optionKey]
    : {
      matrix: calculation.matrix.map((row) => row.map((points) => ({ base: points, reception: 0, total: points }))),
      rowTotals: calculation.rowTotals.map((points) => ({ base: points, reception: 0, total: points })),
      ranking: result.base.ranking,
      receptions: [],
    };
  return { selected: { ...selected, baseEvents: calculation.events }, positions, pairs: [...pairs, ...boundaryReceptions], composite: Boolean(result.boundaryVariants) };
}

export function renderResults(calculation, includeReceptions = false, optionKey = '0111', { includeBoundaries = false, boundaryOptionKey = '0111' } = {}) {
  const view = selectResultView(calculation, includeReceptions, optionKey, { includeBoundaries, boundaryOptionKey });
  const matrix = renderMatrixParts(view.selected, view.composite);
  return `<section id="matrix" class="result-section"><h2>Матрица каналов</h2><div class="table-scroll" tabindex="0" role="region" aria-label="Матрица каналов">${matrix.table}</div>${matrix.summary}</section>${renderChannelDetails(view.selected, view.positions, view.pairs, includeReceptions, includeBoundaries)}`;
}
