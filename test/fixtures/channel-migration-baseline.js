// Decode the frozen pre-migration snapshot without a legacy calculator.
export function readChannelBaselineVariant(snapshot, kind, key) {
  return Object.fromEntries(Object.entries(snapshot[kind][key]).map(([field, id]) => {
    const value = snapshot.values[id];
    if (field !== 'boundaries' && field !== 'receptions') return [field, value];
    return [field, value.map((group) => Object.fromEntries(
      Object.entries(group).map(([name, entry]) => [name,
        name === 'events' || name === 'boundaryEvents'
          ? entry.map((eventId) => snapshot.events[eventId]) : entry,
      ]),
    ))];
  }));
}
