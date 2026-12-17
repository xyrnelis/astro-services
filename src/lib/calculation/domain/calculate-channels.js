import {
  CHANNELS,
  PLANETS,
} from './channels.js';
import {
  channelByHouse,
  channelByPlanet,
  channelBySign,
} from './channel-relations.js';

function validatePositions(positions) {
  for (const planet of PLANETS) {
    const position = positions[planet];
    if (!position || !channelBySign[position.sign] || !channelByHouse[position.house]) {
      throw new Error(`Некорректное положение объекта: ${planet}`);
    }
  }
}

export function visitChannelAwards(positions, award, {
  sourceChannels = CHANNELS,
  isConjunction = (left, right) => left.sign === right.sign,
  step9 = false,
  step10 = false,
} = {}) {
  validatePositions(positions);

  for (const source of sourceChannels) {
    const [primary, secondary] = source.planets;
    const primaryPosition = positions[primary];
    const secondaryPosition = positions[secondary];

    award(source, channelBySign[primaryPosition.sign], 1, {
      sourcePlanet: primary,
      matchedSign: primaryPosition.sign,
    });
    award(source, channelByHouse[primaryPosition.house], 2, {
      sourcePlanet: primary,
      matchedHouse: primaryPosition.house,
    });
    award(source, channelBySign[secondaryPosition.sign], 3, {
      sourcePlanet: secondary,
      matchedSign: secondaryPosition.sign,
    });
    award(source, channelByHouse[secondaryPosition.house], 4, {
      sourcePlanet: secondary,
      matchedHouse: secondaryPosition.house,
    });

    for (const planet of PLANETS) {
      if (planet !== primary && isConjunction(primaryPosition, positions[planet])) {
        award(source, channelByPlanet[planet], 5, {
          sourcePlanet: primary,
          matchedPlanet: planet,
          matchedSign: primaryPosition.sign,
        });
      }
    }

    for (const planet of PLANETS) {
      if (planet !== secondary && isConjunction(secondaryPosition, positions[planet])) {
        award(source, channelByPlanet[planet], 6, {
          sourcePlanet: secondary,
          matchedPlanet: planet,
          matchedSign: secondaryPosition.sign,
        });
      }
    }

    for (const planet of PLANETS) {
      if (source.houses.includes(positions[planet].house)) {
        award(source, channelByPlanet[planet], 7, {
          sourcePlanet: planet,
          matchedHouse: positions[planet].house,
        });
      }
    }

    for (const planet of PLANETS) {
      if (source.signs.includes(positions[planet].sign)) {
        award(source, channelByPlanet[planet], 8, {
          sourcePlanet: planet,
          matchedSign: positions[planet].sign,
        });
      }
    }

    for (const step of [9, 10]) {
      if (!(step === 9 ? step9 : step10)) continue;
      for (const planet of PLANETS) {
        const { sign, house } = positions[planet];
        if (step === 9 ? source.signs.includes(sign) : source.houses.includes(house)) {
          award(source, step === 9 ? channelByHouse[house] : channelBySign[sign], step, {
            sourcePlanet: planet, matchedSign: sign, matchedHouse: house,
          });
        }
      }
    }
  }
}

export function buildRankingSnapshot(matrix, rowTotals) {
  const rowHighlights = matrix.map((row, sourceIndex) => {
    const highest = Math.max(...row);
    const runnerUp = Math.max(...row.filter((value) => value < highest));
    const runnerUpCount = row.filter((value) => value === runnerUp).length;
    const entries = row
      .map((points, targetIndex) => ({ points, targetIndex }))
      .filter(({ points }) => points === highest || (runnerUpCount <= 2 && points === runnerUp))
      .sort((left, right) => right.points - left.points || left.targetIndex - right.targetIndex)
      .map(({ points, targetIndex }) => ({
        targetChannel: CHANNELS[targetIndex].id,
        points,
        level: points === highest ? 'highest' : 'runnerUp',
      }));
    return { sourceChannel: CHANNELS[sourceIndex].id, entries };
  });
  const highestTotal = Math.max(...rowTotals);
  const globalLeaders = CHANNELS
    .filter((channel, index) => rowTotals[index] === highestTotal)
    .map((channel) => channel.id);
  const overallOrder = CHANNELS
    .map((channel, index) => ({ channelId: channel.id, points: rowTotals[index], index }))
    .sort((left, right) => right.points - left.points || left.index - right.index)
    .map(({ channelId, points }) => ({ channelId, points }));

  return { rowHighlights, globalLeaders, overallOrder };
}
