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

export interface NatalChart {
  positions: Record<string, ChartPosition>;
  cusps: number[];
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
  /** Full existing domain data contract; tightened incrementally from models. */
  calculation: {
    positions: NatalChart['positions'];
    cusps: number[];
    houseSystem: CalculationRequest['houseSystem'];
    core: { variants: Record<string, unknown> };
    pairs: unknown[];
    memberships: unknown[];
    boundaryReceptions: unknown[];
    result: unknown;
  };
}

export interface CalculationGateway {
  calculate(input: CalculationRequest): Promise<CalculationResponse>;
}
