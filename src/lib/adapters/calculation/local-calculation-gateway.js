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
    const provider = await this.loadEphemeris();
    return calculateNatal(request, provider);
  }
}
