import type { ChannelProfile } from '../calculation/domain/channel-profile.js';
import type { ChartFacts, SelectedChannelResult } from '../calculation/domain/channel-selected-result.js';

export type SavedChannelProfile = Readonly<Omit<ChannelProfile, 'boundaries' | 'receptions'>> & {
  readonly boundaries: Readonly<ChannelProfile['boundaries']>;
  readonly receptions: Readonly<ChannelProfile['receptions']>;
};

export interface ChannelCalculationState {
  readonly savedChannelProfile: SavedChannelProfile;
  readonly chartRevision: ChartFacts['chartRevision'] | null;
  readonly selectedChannelResult: SelectedChannelResult | null;
}

export interface ChannelScoringDependencies {
  scoreChannels?: typeof import('../calculation/domain/score-channels.js').scoreChannels;
  diagnostics?: { recordFailure: (diagnostic: object) => void };
}

/** Transport contract for every local/server calculation gateway. */
export interface BirthCity {
  label: string;
  latitude: number;
  longitude: number;
  timeZone: string;
}

export interface CalculationRequest {
  date: string;
  time?: string | null;
  city?: BirthCity | null;
  utcOffset?: string | null;
  chartMode: 'timed' | 'cosmogram';
  houseSystem: 'placidus' | 'whole-sign-sun';
}

export interface ChartPosition {
  longitude: number;
  formattedLongitude: string;
  sign: string;
  house: number;
  source: string;
}

export interface ChartAngles {
  asc: number;
  dsc: number;
  mc: number;
  ic: number;
}

export interface NatalChart {
  positions: Record<string, ChartPosition>;
  cusps: number[];
  angles: ChartAngles | null;
  houseSystem: CalculationRequest['houseSystem'];
  source: string;
}

export interface CalculationResponse {
  chart: NatalChart;
  birthDetails: {
    utc: string;
    appliedOffset: string;
    timeZone: string;
    chartMode: CalculationRequest['chartMode'];
    houseSystem: CalculationRequest['houseSystem'];
    cityLabel?: string;
    latitude?: number;
    longitude?: number;
    date: string;
    time: string | null;
  };
  /** Fixed observations and Personality Core; channel scores are session-owned. */
  calculation: {
    positions: NatalChart['positions'];
    cusps: number[];
    houseSystem: CalculationRequest['houseSystem'];
    core: { variants: Record<string, unknown> };
    pairs: unknown[];
    memberships: unknown[];
    boundaryReceptions: unknown[];
  };
}

export interface CalculationExecutionOptions {
  signal?: AbortSignal;
}

export interface CalculationGateway {
  calculate(input: CalculationRequest, options?: CalculationExecutionOptions): Promise<CalculationResponse>;
}
