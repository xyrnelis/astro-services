// @ts-check

import { calculateNatal } from '../../calculation/use-cases/calculate-natal.js';
import { getBrowserEphemeris } from '../ephemeris/swiss-browser.js';
import { throwIfAborted } from '../async-operation.js';

/** @typedef {import('../../application/contracts.ts').CalculationGateway} CalculationGateway */

/** @implements {CalculationGateway} */
export class LocalCalculationGateway {
  /** @param {typeof getBrowserEphemeris} [loadEphemeris] */
  constructor(loadEphemeris = getBrowserEphemeris) {
    this.loadEphemeris = loadEphemeris;
  }

  /**
   * @param {import('../../application/contracts.ts').CalculationRequest} request
   * @param {import('../../application/contracts.ts').CalculationExecutionOptions} [options]
   * @returns {Promise<import('../../application/contracts.ts').CalculationResponse>}
   */
  async calculate(request, options = {}) {
    throwIfAborted(options.signal);
    /** @type {import('../../calculation/astronomy/chart-calculator.js').EphemerisProvider} */
    const deferredProvider = {
      calculate: async (input) => {
        const provider = await this.loadEphemeris(options);
        throwIfAborted(options.signal);
        const result = await provider.calculate(input);
        throwIfAborted(options.signal);
        return { ...result, source: result.source ?? provider.source };
      },
    };
    const response = await calculateNatal(request, deferredProvider);
    throwIfAborted(options.signal);
    return response;
  }
}
