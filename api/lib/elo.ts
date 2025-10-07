
import { K_FACTOR } from './constants.ts';

/**
 * Calculates the change in ELO rating for team 1.
 * @param elo1 - The average ELO of team 1.
 * @param elo2 - The average ELO of team 2.
 * @param score1 - The score for team 1 (1 for a win, 0.5 for a draw, 0 for a loss).
 * @returns The change in ELO points.
 */
export function calculateEloChange(elo1: number, elo2: number, score1: number): number {
    const expectedScore1 = 1 / (1 + Math.pow(10, (elo2 - elo1) / 400));
    const eloChange = K_FACTOR * (score1 - expectedScore1);
    return eloChange;
}