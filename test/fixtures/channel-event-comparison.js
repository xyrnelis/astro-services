export function legacyEvents(snapshot, variant) {
  return [
    ...snapshot.base.calculation.events.map((event) => ({ ...event, phase: 'natal' })),
    ...(variant?.boundaries ?? []).flatMap(({ events }) => events),
    ...(variant?.receptions ?? []).flatMap(({ pairId, events, boundaryEvents = [] }) => [
      ...events.map((event) => ({ ...event, phase: 'reception', receptionId: pairId })), ...boundaryEvents,
    ]),
  ];
}

export function eventFact(event, memberships) {
  let partner = event.matchedPlanet;
  let sign = event.matchedSign;
  let house = event.matchedHouse;
  let trigger = event.triggerId;
  if (event.facts) {
    partner = event.facts.partner?.planetId;
    if ([1, 3, 5, 6, 8, 9, 10].includes(event.step)) sign = event.facts.subject.sign;
    if ([2, 4, 7, 9, 10].includes(event.step)) house = event.facts.subject.house;
    trigger = event.triggerIds.map((id) => {
      const membership = memberships.find((entry) => entry.id === id);
      return `${membership.planetId}:${membership.kind}:${membership.addedSign ?? membership.addedHouse}`;
    }).join('|') || undefined;
  }
  return { phase: event.phase, source: event.sourceChannel, target: event.targetChannel, step: event.step,
    subject: event.sourcePlanet, ...(partner ? { partner } : {}), ...(sign ? { sign } : {}),
    ...(house ? { house } : {}), ...(event.receptionId ? { receptionId: event.receptionId } : {}),
    ...(trigger ? { trigger } : {}) };
}

export const eventMultiset = (events) => events.map((event) => JSON.stringify(event)).sort();
