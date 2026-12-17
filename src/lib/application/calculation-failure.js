const terminalMessage = 'Не удалось выполнить расчёт. Повторите попытку позже.';

/** @typedef {{kind: 'field', field: 'time' | 'city' | 'utcOffset', message: string} | {kind: 'terminal', message: string}} FailureOutcome */
/** @type {Record<string, {field: 'time' | 'city' | 'utcOffset', message: string}>} */
const fieldFailures = {
  'invalid-offset': { field: 'utcOffset', message: 'Укажите UTC-offset в формате +03:00.' },
  'invalid-local-time': { field: 'time', message: 'Это местное время не существует.' },
  'ambiguous-local-time': { field: 'time', message: 'Это местное время повторяется.' },
  'invalid-time-zone': { field: 'city', message: 'Выберите город с часовым поясом.' },
  'missing-time-zone': { field: 'city', message: 'Выберите город с часовым поясом.' },
};

// Copy diagnostic fields only; never attach a request, shared URL or arbitrary metadata.
function diagnosticDetails(value, seen = new Set()) {
  if (typeof value !== 'object' || value === null) return { type: typeof value };
  if (seen.has(value)) return { circular: true };
  seen.add(value);
  const details = {};
  for (const key of ['name', 'code', 'message', 'operation', 'fn', 'detail']) {
    if (typeof value[key] === 'string') details[key] = value[key];
  }
  for (const key of ['status', 'attemptCount', 'retryAfterMs']) {
    if (Number.isFinite(value[key])) details[key] = value[key];
  }
  if ('cause' in value) details.cause = diagnosticDetails(value.cause, seen);
  return details;
}

const consoleDiagnostics = {
  recordFailure(diagnostic) {
    console.error('Natal calculation failed', diagnostic);
  },
};

/**
 * Called only for the active attempt, after the caller's request-epoch check.
 * @param {unknown} error
 * @param {{loading: boolean, fail: (message: string) => void, setStatus: (message: string) => void}} session
 * @param {{recordFailure: (diagnostic: object) => void}} [diagnostics]
 * @returns {FailureOutcome}
 */
export function handleCalculationFailure(error, session, diagnostics = consoleDiagnostics) {
  const code = typeof error === 'object' && error !== null && 'code' in error ? error.code : undefined;
  if (typeof code === 'string' && Object.hasOwn(fieldFailures, code)) {
    session.loading = false;
    session.setStatus('');
    return { kind: 'field', ...fieldFailures[code] };
  }

  return handleTerminalCalculationFailure(error, session, diagnostics);
}

/**
 * Shared terminal reporting, including scoring errors after natal calculation.
 * @param {unknown} error
 * @param {{fail: (message: string) => void}} session
 * @param {{recordFailure: (diagnostic: object) => void}} [diagnostics]
 * @returns {{kind: 'terminal', message: string}}
 */
export function handleTerminalCalculationFailure(error, session, diagnostics = consoleDiagnostics) {
  const code = typeof error === 'object' && error !== null && 'code' in error ? error.code : undefined;
  session.fail(terminalMessage);
  diagnostics.recordFailure({
    code: typeof code === 'string' ? code : null,
    operation: 'calculate-natal',
    error: diagnosticDetails(error),
  });
  return { kind: 'terminal', message: terminalMessage };
}
