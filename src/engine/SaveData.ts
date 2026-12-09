import type { Approach, FirstTurnTactic, Meet, RaceResult, Racer, StTarget } from './types';
import type { calcRacePrize } from './Finance';
import type { reviewClass } from './CareerProgress';

const SAVE_KEY = 'boat-racer-sim-save';
const SAVE_VERSION = 3;

export interface Strategy {
  approach: Approach;
  stTarget: StTarget;
  tactic: FirstTurnTactic;
}

export type Screen =
  | { kind: 'trainingMonth' }
  | { kind: 'eventChoice'; eventId: string; precedingLog: string[] }
  | { kind: 'advanceMonth'; log: string[] }
  | { kind: 'graduation' }
  | { kind: 'proEvent'; eventId: string }
  | { kind: 'meetDraw' }
  | { kind: 'strategyChoice' }
  | { kind: 'raceResult'; result: RaceResult; prize: ReturnType<typeof calcRacePrize>; suspensionDays: number }
  | { kind: 'classReview'; review: ReturnType<typeof reviewClass> }
  | { kind: 'taxReport'; annualIncome: number; tax: number; afterTax: number }
  | { kind: 'meetSummary' }
  | { kind: 'offPeriodEvent'; eventId: string }
  | { kind: 'offPeriod'; log?: string[] }
  | { kind: 'suspension' }
  | { kind: 'injury' }
  | { kind: 'maternityLeave' };

export interface SaveData {
  version: typeof SAVE_VERSION;
  racer: Racer;
  month: number;
  meetNumber: number;
  strategy: Strategy;
  meet: Meet | null;
  screen: Screen;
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

function isLane(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 6;
}

function isMeet(value: unknown): value is Meet {
  return isRecord(value)
    && isRecord(value.venue)
    && typeof value.venue.name === 'string'
    && Number.isFinite(value.venue.course1WinRate)
    && isLane(value.playerLane)
    && Array.isArray(value.laneSchedule) && value.laneSchedule.length === 5
    && value.laneSchedule.every(isLane)
    && new Set(value.laneSchedule).size === 5
    && typeof value.meetDay === 'number' && Number.isInteger(value.meetDay)
    && value.laneSchedule[value.meetDay - 1] === value.playerLane
    && Array.isArray(value.motors) && value.motors.length === 6
    && value.motors.every((motor) => isRecord(motor) && Number.isFinite(motor.niConsecutiveRate))
    && Array.isArray(value.racers) && value.racers.length === 6
    && value.racers.every(isRecord)
    && [value.meetPoints, value.meetPrizeTotal, value.sponsorIncome].every(Number.isFinite);
}

function isLog(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((line) => typeof line === 'string');
}

function isScreen(value: unknown, meet: Meet | null): value is Screen {
  if (!isRecord(value)) return false;
  switch (value.kind) {
    case 'trainingMonth':
    case 'graduation':
      return meet === null;
    case 'eventChoice':
      return meet === null && typeof value.eventId === 'string' && isLog(value.precedingLog);
    case 'advanceMonth':
      return meet === null && isLog(value.log);
    case 'proEvent':
    case 'offPeriodEvent':
      return meet !== null && typeof value.eventId === 'string';
    case 'offPeriod':
      return meet !== null && (value.log === undefined || isLog(value.log));
    case 'meetDraw':
    case 'strategyChoice':
    case 'meetSummary':
    case 'suspension':
    case 'injury':
      return meet !== null;
    case 'maternityLeave':
      return true;
    case 'raceResult':
      return meet !== null && isRecord(value.result) && isLog(value.result.commentary)
        && Array.isArray(value.result.entries) && value.result.entries.length === 6
        && value.result.entries.every((entry) => isRecord(entry) && isLane(entry.lane)
          && isRecord(entry.racer) && typeof entry.racer.name === 'string'
          && isRecord(entry.motor) && Number.isFinite(entry.st))
        && new Set(value.result.entries.map((entry) => entry.lane)).size === 6
        && isRecord(value.prize) && [value.prize.prize, value.prize.allowance, value.prize.total].every(Number.isFinite)
        && Number.isFinite(value.suspensionDays);
    case 'classReview':
      return meet !== null && isRecord(value.review) && typeof value.review.reason === 'string'
        && typeof value.review.oldClass === 'string' && typeof value.review.newClass === 'string'
        && [value.review.avgPoints, value.review.accidentRate].every(Number.isFinite);
    case 'taxReport':
      return meet !== null && [value.annualIncome, value.tax, value.afterTax].every(Number.isFinite);
    default:
      return false;
  }
}

function isSaveData(value: unknown): value is SaveData {
  return isRecord(value)
    && value.version === SAVE_VERSION
    && Number.isSafeInteger(value.month)
    && Number.isSafeInteger(value.meetNumber)
    && isRacer(value.racer)
    && isStrategy(value.strategy)
    && (value.meet === null || isMeet(value.meet))
    && isScreen(value.screen, value.meet);
}

export function saveGame(data: Omit<SaveData, 'version'>): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({ version: SAVE_VERSION, ...data }));
  } catch (error) {
    console.warn('自動セーブできませんでした', error);
  }
}

export function clearSave(): void {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch (error) {
    console.warn('セーブを削除できませんでした', error);
  }
}

export function loadGame(): SaveData | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw === null) return null;
    const data: unknown = JSON.parse(raw);
    return isSaveData(data) ? data : null;
  } catch {
    return null;
  }
}
