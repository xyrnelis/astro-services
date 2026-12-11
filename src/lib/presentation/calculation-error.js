const messages = {
  'invalid-format': 'Укажите существующие дату и время в корректном формате.',
  'invalid-offset': 'Укажите UTC-offset в формате +03:00.',
  'invalid-time-zone': 'Часовой пояс города не определён. Выберите город ещё раз или укажите UTC-offset.',
  'missing-time-zone': 'Выберите город или укажите UTC-offset.',
  'invalid-local-time': 'В это время в городе произошёл переход на летнее время; выберите другое время или задайте UTC-offset.',
  'ambiguous-local-time': 'Это местное время повторяется при переходе на зимнее время; задайте UTC-offset.',
  'placidus-unavailable': 'Плацидус не определён для этих координат и времени. Выберите полнознаковую систему от Солнца.',
  'ephemeris-load-failed': 'Не удалось загрузить или запустить эфемериды. Повторите попытку.',
};

/** @param {unknown} error */
export function calculationErrorMessage(error) {
  if (typeof error === 'object' && error !== null && 'code' in error && typeof error.code === 'string'
    && Object.hasOwn(messages, error.code)) {
    return messages[error.code];
  }
  return 'Не удалось выполнить расчёт. Повторите попытку позже.';
}
