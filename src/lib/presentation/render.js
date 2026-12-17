import {
  CHANNELS,
  DISPLAY_PLANETS,
  PLANET_NAMES,
  SIGN_NAMES_IN,
} from '../calculation/domain/channels.js';
import { PLANET_LABELS, SIGN_LABELS, HOUSE_LABELS, CONJUNCTION_SYMBOL } from './icons.js';

export const COSMOGRAM_WARNING = 'Время рождения неизвестно. Расчёт на 12:00 по времени Минска. Положения объектов приблизительные, знаки могут меняться в течение дня.';

function escapeHtml(value) {
  return String(value).replace(/[&<>'"]/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;',
  }[character]));
}

function stepLabels(channel) {
  const [primary, secondary] = channel.planets.map((planet) => PLANET_LABELS[planet]);
  return {
    1: `${primary} в знаке`,
    2: `${primary} в доме`,
    3: `${secondary} в знаке`,
    4: `${secondary} в доме`,
    5: `Планеты в соединении с ${primary}`,
    6: `Планеты в соединении с ${secondary}`,
    7: 'Планеты в домах канала',
    8: 'Планеты в знаках канала',
  };
}

function receptionListTitle(pair, positions) {
  const [first, second] = pair.planets;
  return `${PLANET_NAMES[first]} в ${SIGN_NAMES_IN[positions[first].sign]}, ${positions[first].house} дом ↔ ${PLANET_NAMES[second]} в ${SIGN_NAMES_IN[positions[second].sign]}, ${positions[second].house} дом`;
}

// Selected-result formatting reads ledger facts only; scores are never recomputed here.
function selectedAwardReason(event, membershipById) {
  const subject = PLANET_LABELS[event.sourcePlanet];
  const { facts, step } = event;
  let reason;
  if (facts.partner) {
    const partner = PLANET_LABELS[facts.partner.planetId];
    reason = facts.conjunctionKind === 'full-sign'
      ? `${subject} ${CONJUNCTION_SYMBOL} ${partner} в знаке ${SIGN_LABELS[facts.subject.sign]}`
      : `${subject} в знаке ${SIGN_LABELS[facts.subject.sign]} ${CONJUNCTION_SYMBOL} ${partner} в знаке ${SIGN_LABELS[facts.partner.sign]}`;
  } else if (step === 9) {
    reason = `в ${HOUSE_LABELS[facts.subject.house]} доме [${subject} в ${SIGN_LABELS[facts.subject.sign]}]`;
  } else if (step === 10) {
    reason = `в ${SIGN_LABELS[facts.subject.sign]} [${subject} в ${HOUSE_LABELS[facts.subject.house]} доме]`;
  } else if ([1, 3, 8].includes(step)) reason = `${subject} в знаке ${SIGN_LABELS[facts.subject.sign]}`;
  else reason = `${subject} в ${HOUSE_LABELS[facts.subject.house]} доме`;
  const changes = new Map();
  for (const id of event.triggerIds) {
    const membership = membershipById.get(id);
    if (!changes.has(membership.planetId)) changes.set(membership.planetId, []);
    changes.get(membership.planetId).push(membership.kind === 'sign'
      ? `${SIGN_LABELS[membership.before.sign]} → ${SIGN_LABELS[membership.addedSign]}`
      : `${HOUSE_LABELS[membership.before.house]} → ${HOUSE_LABELS[membership.addedHouse]}`);
  }
  for (const [planet, transitions] of changes) reason += `; ${PLANET_LABELS[planet]}: ${transitions.join(', ')} (погр)`;
  return reason;
}

const signPlacement = (planet, sign) => `${PLANET_NAMES[planet]} ${sign === 'Leo' ? 'во' : 'в'} ${SIGN_NAMES_IN[sign]}`;

/**
 * @param {import('../calculation/domain/channel-selected-result.js').SelectedChannelResult} result
 * @param {{ targetIndex?: number | null }} [options]
 */
export function renderSelectedChannelBody(channel, result, options = {}) {
  const { targetIndex = null } = options;
  const sourceIndex = CHANNELS.findIndex(({ id }) => id === channel.id);
  const indexes = targetIndex === null ? result.detailIndex.bySource[sourceIndex] : result.detailIndex.byCell[sourceIndex][targetIndex];
  const selected = new Set(indexes);
  const membershipById = new Map(result.memberships.map((membership) => [membership.id, membership]));
  const labels = stepLabels(channel);
  labels[9] = 'Дома планет в знаках канала';
  labels[10] = 'Знаки планет в домах канала';
  const item = (index, reception = false) => {
    const event = result.events[index];
    const award = `<strong>${CHANNELS[event.targetIndex].label} +1</strong>`;
    const prefix = reception ? `Шаг ${event.step} (${labels[event.step]}): ` : '';
    return `<li data-award-index="${index}"><span>${prefix}${award}</span><span>${selectedAwardReason(event, membershipById)}</span></li>`;
  };
  const natal = indexes.filter((index) => ['natal', 'natal-boundary'].includes(result.events[index].phase));
  const steps = Array.from({ length: 10 }, (_, index) => {
    const step = index + 1;
    const entries = natal.filter((index) => result.events[index].step === step);
    const body = entries.length ? `<ul>${entries.map((index) => item(index)).join('')}</ul>` : '<p class="empty-step">0 значений</p>';
    return `<section class="step"><h4>Шаг ${step}: ${labels[step]}</h4>${body}</section>`;
  }).join('');
  if (!result.savedSettings.receptions.enabled) return steps;
  const groups = result.receptionGroups.flatMap((group) => {
    const entries = [...group.eventIndexes, ...group.boundaryEventIndexes].filter((index) => selected.has(index));
    if (!entries.length) return [];
    const received = group.planets.map((planet) => `${signPlacement(planet, group.receivedPositions[planet].sign)}, ${group.receivedPositions[planet].house} дом`).join(' ↔ ');
    let qualification = '';
    if (group.qualifyingTriggerIds.length) {
      const signs = group.planets.map((planet, index) => {
        const sign = group.qualifyingSigns[index];
        const additional = group.qualifyingTriggerIds.some((id) => {
          const membership = membershipById.get(id);
          return membership.planetId === planet && membership.addedSign === sign;
        });
        return `${signPlacement(planet, sign)}${additional ? ' (погр)' : ''}`;
      }).join(' ↔ ');
      qualification = `<p class="caption-medium">${escapeHtml(`Основание рецепции: ${signs}`)}</p>`;
    }
    return [`<section class="reception-group"><h5>${escapeHtml(`После обмена: ${received}`)}</h5>${qualification}<ul>${entries.map((index) => item(index, true)).join('')}</ul></section>`];
  });
  return `${steps}<section class="step reception-step"><h4>Взаимные рецепции</h4>${groups.length ? groups.join('') : '<p class="empty-step">0 значений</p>'}</section>`;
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
