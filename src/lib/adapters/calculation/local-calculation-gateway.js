// @ts-check

import { calculateNatal } from '../../calculation/use-cases/calculate-natal.js';
import { getBrowserEphemeris } from '../ephemeris/swiss-browser.js';

/** @typedef {import('../../application/contracts.ts').CalculationGateway} CalculationGateway */

/** @implements {CalculationGateway} */
export class LocalCalculationGateway {
  /** @param {typeof getBrowserEphemeris} [loadEphemeris] */
  constructor(loadEphemeris = getBrowserEphemeris) {
    this.loadEphemeris = loadEphemeris;
  }

  /** @param {import('../../application/contracts.ts').CalculationRequest} request */
  async calculate(request) {
    /** @type {import('../../calculation/astronomy/chart-calculator.js').EphemerisProvider} */
    const deferredProvider = {
      calculate: async (input) => {
        const provider = await this.loadEphemeris();
        const result = await provider.calculate(input);
        return { ...result, source: result.source ?? provider.source };
      },
    };
    return calculateNatal(request, deferredProvider);
  }
}
