import type { CalculationRequest, CalculationResponse } from './contracts';

/** Lazy-load the local engine on first use; no WASM or domain calculation in initial route chunk. */
export async function calculateLocally(input: CalculationRequest): Promise<CalculationResponse> {
  const { LocalCalculationGateway } = await import('../adapters/calculation/local-calculation-gateway.js');
  return new LocalCalculationGateway().calculate(input);
}
