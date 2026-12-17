import type { ChannelProfile } from '../calculation/domain/channel-profile.js';

export const CHANNEL_HOUSE_WARNING = 'Школьная методика расчёта каналов предусматривает использование системы домов Плацидуса. Текущий расчёт выполнен в равнодомной системе от Солнца.';

export interface ChannelSetting { path: string; label: string; kind: 'boolean' | 'orb'; help?: string; startsBlock?: boolean; indent?: number; }
export const channelSettingGroups: { id: string; title: string; fields: ChannelSetting[] }[] = [
  { id: "base", title: "Основные правила", fields: [
    { path: "crossSignConjunctions", label: "Учитывать пограничные соединения", kind: "boolean" },
    { path: "conjunctionOrb", indent: 1, label: "Орбис пограничных соединений", kind: "orb" },
    { path: "step9", startsBlock: true, label: "Учитывать дома планет в знаках канала (шаг 9)", kind: "boolean", help: "Начислять баллы за дома планет в знаках канала." },
    { path: "step10", label: "Учитывать знаки планет в домах канала (шаг 10)", kind: "boolean", help: "Начислять баллы за знаки планет в домах канала." },
  ] },
  { id: "boundary", title: "Пограничные планеты", fields: [
    { path: "boundaries.houses", label: "Учитывать пограничности домов", kind: "boolean" },
    { path: "boundaries.houseOrb", indent: 1, label: "Орбис от куспида", kind: "orb" },
    { path: "boundaries.step7", indent: 1, label: "Учитывать планеты в домах каналов (шаг 7)", kind: "boolean" },
    { path: "boundaries.sameHouseChannel", indent: 1, label: "Учитывать переход между домами одного канала", kind: "boolean", help: "Начислять баллы за переход между домами одного канала: 4 → 5 (шаги 2, 4, 7, 9, 10)." },
    { path: "boundaries.signs", startsBlock: true, label: "Учитывать пограничности знаков", kind: "boolean" },
    { path: "boundaries.signOrb", indent: 1, label: "Орбис пограничности знаков", kind: "orb" },
    { path: "boundaries.step8", indent: 1, label: "Учитывать планеты в знаках каналов (шаг 8)", kind: "boolean" },
    { path: "boundaries.sameSignChannel", indent: 1, label: "Учитывать переход между знаками одного канала", kind: "boolean", help: "Начислять баллы при переходе между знаками одного канала: Луна в Раке → Луна во Льве (шаги 1, 3, 8, 9, 10). Настройка также влияет на формирование пограничных рецепций." },
    { path: "boundaries.sameSignConjunctions", indent: 2, label: "Учитывать соединения при переходе между знаками одного канала", kind: "boolean", help: "Начислять баллы за новые соединения при переходе между знаками одного канала (шаги 5–6). Например: Луна в Раке → Луна во Льве ☌ Солнце." },
  ] },
  { id: "reception", title: "Взаимные рецепции", fields: [
    { path: "receptions.enabled", label: "Учитывать рецепции", kind: "boolean" },
    { path: "receptions.signAwards", indent: 1, label: "Учитывать новые положения в знаках (шаги 1, 3)", kind: "boolean" },
    { path: "receptions.step8", indent: 1, label: "Учитывать планеты в знаках каналов (шаг 8)", kind: "boolean" },
    { path: "receptions.sameSignChannel", indent: 1, label: "Учитывать обмен знаками одного канала", kind: "boolean", help: "Начислять баллы при обмене знаками одного канала: Марс в Овне ↔ Плутон в Скорпионе → Марс в Скорпионе, Плутон в Овне (шаги 1, 3, 8)." },
    { path: "receptions.houseAwards", indent: 1, startsBlock: true, label: "Учитывать новые положения в домах (шаги 2, 4)", kind: "boolean" },
    { path: "receptions.step7", indent: 1, label: "Учитывать планеты в домах каналов (шаг 7)", kind: "boolean" },
    { path: "receptions.sameHouseChannel", indent: 1, label: "Учитывать обмен домами одного канала", kind: "boolean", help: "Начислять баллы за обмен домами одного канала: один дом (7 → 7) или два дома (4 ↔ 5), шаги 2, 4, 7." },
    { path: "receptions.conjunctions", indent: 1, startsBlock: true, label: "Учитывать новые соединения (шаги 5, 6)", kind: "boolean" },
    { path: "receptions.sameSignConjunctions", indent: 2, label: "Учитывать соединения при обмене знаками одного канала", kind: "boolean", help: "Начислять баллы за новые соединения при обмене знаками одного канала (шаги 5–6). До: Плутон в Овне ☌ Юпитер ↔ Марс в Скорпионе ☌ Венера. После: Плутон в Скорпионе ☌ Венера ↔ Марс в Овне ☌ Юпитер." },
    { path: "receptions.boundaryPairs", indent: 1, startsBlock: true, label: "Учитывать рецепции, образованные пограничностью знаков", kind: "boolean", help: "Учитывать каждую разрешённую конфигурацию рецепции отдельно." },
    { path: "receptions.postSignBoundaries", indent: 1, label: "Учитывать дополнительные знаки после рецепции", kind: "boolean", help: "Применять правила пограничности знаков к положениям планет после обмена. Шаг 8 должен быть включён в обеих группах настроек." },
    { path: "receptions.postHouseBoundaries", indent: 1, label: "Учитывать дополнительные дома после рецепции", kind: "boolean", help: "Применять правила пограничности домов к положениям планет после обмена. Шаг 7 должен быть включён в обеих группах настроек." },
  ] },
];

export function channelSettingValue(profile: ChannelProfile, path: string): boolean | number {
  const [group, field] = path.split('.');
  return field ? (profile[group as 'boundaries' | 'receptions'] as unknown as Record<string, boolean | number>)[field]
    : (profile as unknown as Record<string, boolean | number>)[group];
}

export function setChannelDraftValue(profile: ChannelProfile, path: string, value: boolean | number) {
  const [group, field] = path.split('.');
  const target = field ? profile[group as 'boundaries' | 'receptions'] : profile;
  (target as unknown as Record<string, boolean | number>)[field ?? group] = value;
  if (!value && field === 'sameSignChannel') profile[group as 'boundaries' | 'receptions'].sameSignConjunctions = false;
}

export function channelSettingDisabled(profile: ChannelProfile, path: string): boolean {
  const b = profile.boundaries;
  const r = profile.receptions;
  if (path === 'conjunctionOrb') return !profile.crossSignConjunctions;
  if (!path.includes('.') || path.endsWith('.enabled')) return false;
  if (path.startsWith('boundaries.')) {
    if (['boundaries.houseOrb', 'boundaries.step7', 'boundaries.sameHouseChannel'].includes(path)) return !b.houses;
    if (['boundaries.signOrb', 'boundaries.step8', 'boundaries.sameSignChannel'].includes(path)) return !b.signs;
    if (path === 'boundaries.sameSignConjunctions') return !b.signs || !b.sameSignChannel;
  } else {
    if (!r.enabled) return true;
    if (path === 'receptions.sameSignConjunctions') return !r.sameSignChannel || !r.conjunctions;
    if (['receptions.boundaryPairs', 'receptions.postSignBoundaries'].includes(path)) return !b.signs;
    if (path === 'receptions.postHouseBoundaries') return !b.houses;
  }
  return false;
}

export function copyChannelSettingsText(profile: ChannelProfile, houseSystem: 'placidus' | 'whole-sign-sun'): string {
  const lines = channelSettingGroups.flatMap(({ title, fields }) => [title, ...fields.map(({ path, label, kind }) => {
    const value = channelSettingValue(profile, path);
    const formatted = kind === 'orb' ? `±${Number(value).toLocaleString('ru-RU')}°` : value ? 'Включено' : 'Выключено';
    return `${label}: ${formatted}`;
  }), '']);
  lines.push('Соединения в пределах одного знака учитываются всегда.',
    `Система домов: ${houseSystem === 'placidus' ? 'Плацидус' : 'Равнодомная от Солнца'}`);
  if (houseSystem !== 'placidus') lines.push(CHANNEL_HOUSE_WARNING);
  return lines.join('\n');
}
