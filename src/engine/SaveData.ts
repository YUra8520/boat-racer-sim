import type { Approach, FirstTurnTactic, Racer, StTarget, Venue } from './types';

const SAVE_KEY = 'boat-racer-sim-save';
const SAVE_VERSION = 1;

export interface Strategy {
  approach: Approach;
  stTarget: StTarget;
  tactic: FirstTurnTactic;
}

interface SaveData {
  version: typeof SAVE_VERSION;
  racer: Racer;
  month: number;
  meetNumber: number;
  previousVenueId: string;
  strategy: Strategy;
}

const RACER_NUMBERS = [
  'age', 'weight', 'minWeight', 'technique', 'turnPower', 'stPower', 'stamina',
  'mental', 'stress', 'rivalBond', 'disciplineRisk', 'careerStarts', 'careerPoints',
  'careerAccidents', 'careerAccidentRate', 'totalPrizeMoney', 'annualPrizeMoney',
  'flyingCount', 'suspensionDaysLeft', 'injuryDaysLeft', 'maternityLeaveTaken', 'leaveDaysLeft',
  'menteeBond', 'menteeStarted', 'menteeGraduated', 'popularity'
] as const satisfies readonly (keyof Racer)[];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isRacer(value: unknown): value is Racer {
  return isRecord(value)
    && RACER_NUMBERS.every((key) => Number.isFinite(value[key]))
    && typeof value.name === 'string'
    && typeof value.branch === 'string'
    && typeof value.rivalName === 'string'
    && (value.gender === 'male' || value.gender === 'female')
    && (value.playstyle === 'normal' || value.playstyle === 'inya')
    && (value.class === 'B2' || value.class === 'B1' || value.class === 'A2' || value.class === 'A1')
    && typeof value.retired === 'boolean'
    && (value.retiredReason === undefined || typeof value.retiredReason === 'string');
}

function isStrategy(value: unknown): value is Strategy {
  return isRecord(value)
    && (value.approach === 'wakunari' || value.approach === 'maezuke')
    && (value.stTarget === 'zensoku' || value.stTarget === 'hyojun' || value.stTarget === 'anzen')
    && (value.tactic === 'nige' || value.tactic === 'makuri' || value.tactic === 'sashi' || value.tactic === 'makurizashi');
}

function isSaveData(value: unknown): value is SaveData {
  return isRecord(value)
    && value.version === SAVE_VERSION
    && Number.isSafeInteger(value.month)
    && Number.isSafeInteger(value.meetNumber)
    && typeof value.previousVenueId === 'string'
    && isRacer(value.racer)
    && isStrategy(value.strategy);
}

export function saveGame(racer: Racer, month: number, meetNumber: number, venue: Venue, strategy: Strategy): void {
  const data: SaveData = { version: SAVE_VERSION, racer, month, meetNumber, previousVenueId: venue.id, strategy };
  localStorage.setItem(SAVE_KEY, JSON.stringify(data));
}

export function loadGame(): SaveData | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw === null) return null;
    const data: unknown = JSON.parse(raw);
    if (isRecord(data) && isRecord(data.racer)) {
      for (const key of ['injuryDaysLeft', 'menteeBond', 'menteeStarted', 'menteeGraduated']) {
        if (data.racer[key] === undefined) data.racer[key] = 0;
      }
      if (data.racer.popularity === undefined) data.racer.popularity = 20;
    }
    return isSaveData(data) ? data : null;
  } catch {
    return null;
  }
}
