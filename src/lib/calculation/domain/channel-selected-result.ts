import type { ChannelProfile } from './channel-profile.js';
import type { buildRankingSnapshot } from './calculate-channels.js';

export interface PositionFacts {
  longitude: number;
  sign: string;
  house: number;
}

export interface ChartFacts {
  chartRevision: string | number;
  positions: Readonly<Record<string, PositionFacts>>;
  cusps: readonly number[];
  houseSystem: 'placidus' | 'whole-sign-sun';
}

type PlacementFacts = { subject: PositionFacts };
type ConjunctionFacts = PlacementFacts & {
  partner: PositionFacts & { planetId: string };
  conjunctionKind: 'full-sign' | 'cross-sign';
  distanceDegrees: number;
};

type EventCause = {
  sourceChannel: string;
  targetChannel: string;
  sourceIndex: number;
  targetIndex: number;
  points: 1;
  sourcePlanet: string;
  triggerIds: string[];
};

export type AwardEvent = EventCause & (
  { step: 5 | 6; facts: ConjunctionFacts }
  | { step: 1 | 2 | 3 | 4 | 7 | 8 | 9 | 10; facts: PlacementFacts }
) & (
  { phase: 'natal' | 'natal-boundary'; receptionId?: never }
  | { phase: 'reception' | 'post-exchange-boundary'; receptionId: string }
);

type MembershipContext = {
  id: string;
  planetId: string;
  receptionId?: string;
  before: PositionFacts;
  distanceDegrees: number;
};

export type ChannelMembership = MembershipContext & (
  { kind: 'sign'; addedSign: string; addedHouse?: never; edges: { longitude: number }[] }
  | { kind: 'house'; addedHouse: number; addedSign?: never; edges: { longitude: number; cuspHouse: number }[] }
);

export interface ReceptionGroup {
  id: string;
  pairId: string;
  planets: [string, string];
  qualifyingSigns: [string, string];
  qualifyingTriggerIds: string[];
  receivedPositions: Record<string, PositionFacts>;
  affectedSourceChannels: string[];
  eventIndexes: number[];
  boundaryEventIndexes: number[];
}

export interface ChannelScore {
  base: number;
  boundary: number;
  reception: number;
  total: number;
}

export interface SelectedChannelResult {
  chartRevision: ChartFacts['chartRevision'];
  rulesVersion: number;
  savedSettings: ChannelProfile;
  events: AwardEvent[];
  memberships: ChannelMembership[];
  receptionGroups: ReceptionGroup[];
  matrix: ChannelScore[][];
  rowTotals: ChannelScore[];
  overallScore: ChannelScore;
  rowLeaders: string[][];
  globalTopByTotal: string[];
  isSymmetric: boolean;
  ranking: ReturnType<typeof buildRankingSnapshot>;
  detailIndex: { bySource: number[][]; byCell: number[][][] };
}
