import type { CalculationRequest, CalculationResponse, CalculationExecutionOptions } from './contracts';
import { throwIfAborted } from '../adapters/async-operation.js';

/** Lazy-load the local engine on first use; no WASM or domain calculation in initial route chunk. */
export async function calculateLocally(input: CalculationRequest, options: CalculationExecutionOptions = {}): Promise<CalculationResponse> {
  throwIfAborted(options.signal);
  const { LocalCalculationGateway } = await import('../adapters/calculation/local-calculation-gateway.js');
  throwIfAborted(options.signal);
  return new LocalCalculationGateway().calculate(input, options);
}
