export const CHANNELS = [
  { id: 'luminaries', label: 'Светила', planets: ['Sun', 'Moon'], signs: ['Cancer', 'Leo'], houses: [4, 5] },
  { id: 'mercury', label: 'Меркурий', planets: ['Mercury', 'Proserpina'], signs: ['Gemini', 'Virgo'], houses: [3, 6] },
  { id: 'venus', label: 'Венера', planets: ['Venus', 'Chiron'], signs: ['Taurus', 'Libra'], houses: [2, 7] },
  { id: 'mars', label: 'Марс', planets: ['Mars', 'Pluto'], signs: ['Aries', 'Scorpio'], houses: [1, 8] },
  { id: 'jupiter', label: 'Юпитер', planets: ['Jupiter', 'Neptune'], signs: ['Sagittarius', 'Pisces'], houses: [9, 12] },
  { id: 'saturn', label: 'Сатурн', planets: ['Saturn', 'Uranus'], signs: ['Capricorn', 'Aquarius'], houses: [10, 11] },
];

export const PLANETS = CHANNELS.flatMap((channel) => channel.planets);
export const DISPLAY_PLANETS = [
  'Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto', 'Chiron', 'Proserpina',
];

export const PLANET_NAMES = {
  Sun: 'Солнце', Moon: 'Луна', Mercury: 'Меркурий', Proserpina: 'Прозерпина',
  Venus: 'Венера', Chiron: 'Хирон', Mars: 'Марс', Pluto: 'Плутон',
  Jupiter: 'Юпитер', Neptune: 'Нептун', Saturn: 'Сатурн', Uranus: 'Уран',
};

export const SIGN_NAMES_IN = {
  Aries: 'Овне', Taurus: 'Тельце', Gemini: 'Близнецах', Cancer: 'Раке', Leo: 'Льве', Virgo: 'Деве',
  Libra: 'Весах', Scorpio: 'Скорпионе', Sagittarius: 'Стрельце', Capricorn: 'Козероге',
  Aquarius: 'Водолее', Pisces: 'Рыбах',
};

