import { calcProgressiveTax, type calcRacePrize } from './Finance';
import type { RaceEntry, Racer } from './types';

const FINISH_POINTS = [10, 8, 6, 4, 2, 0];
const FINISH_POPULARITY_CHANGES = [3, 2, 1, 0, -1, -2];
const CLASSES = ['B2', 'B1', 'A2', 'A1'] as const;

export function raceFinishPoints(entry: RaceEntry): number {
  if (entry.disqualified || entry.finishOrder === undefined) return 0;
  return FINISH_POINTS[entry.finishOrder - 1] ?? 0;
}

export function applyRaceResultToCareer(racer: Racer, entry: RaceEntry, prize: ReturnType<typeof calcRacePrize>): number {
  let suspensionDays = 0;
  if (entry.flying) {
    racer.flyingCount += 1;
    // ゲームバランス用の近似値。キャリア通算のフライング回数で決める。
    suspensionDays = Math.min(racer.flyingCount, 3) * 30;
    racer.suspensionDaysLeft += suspensionDays;
  }

  racer.careerStarts += 1;
  racer.careerPoints += raceFinishPoints(entry);
  if (entry.capsized || entry.flying) {
    racer.careerAccidents += 1;
  }
  racer.careerAccidentRate = racer.careerAccidents / racer.careerStarts;
  racer.totalPrizeMoney += prize.total;
  racer.annualPrizeMoney += prize.total;

  let popularityChange = 0;
  if (entry.flying) {
    popularityChange = -3;
  } else if (entry.capsized) {
    popularityChange = -2;
  } else if (entry.finishOrder !== undefined) {
    popularityChange = FINISH_POPULARITY_CHANGES[entry.finishOrder - 1] ?? 0;
  }
  racer.popularity = Math.max(0, Math.min(100, racer.popularity + popularityChange));

  return suspensionDays;
}

export function reviewClass(racer: Racer) {
  const oldClass = racer.class;
  const index = CLASSES.indexOf(oldClass);
  const avgPoints = racer.careerPoints / racer.careerStarts;
  const accidentRate = racer.careerAccidentRate;
  let newClass = oldClass;
  let reason = '維持';

  // ゲームバランス用の近似値。今回の審査はキャリア全体の成績で判定する。
  const promotionPoints = [5.5, 6.5, 7.5, Infinity][index];
  const promotionAccidentLimit = [0.15, 0.12, 0.08, 0][index];
  const demotionPoints = [0, 3, 4.5, 6][index];
  if (avgPoints >= promotionPoints && accidentRate < promotionAccidentLimit) {
    newClass = CLASSES[index + 1];
    reason = '昇級';
  } else if (avgPoints < demotionPoints) {
    newClass = CLASSES[index - 1];
    reason = '降級';
  }

  racer.class = newClass;
  return { oldClass, newClass, avgPoints, accidentRate, reason };
}

export function settleTax(racer: Racer) {
  const annualIncome = racer.annualPrizeMoney;
  const tax = calcProgressiveTax(annualIncome);
  racer.totalPrizeMoney -= tax;
  racer.annualPrizeMoney = 0;
  racer.age += 1;
  return { annualIncome, tax, afterTax: annualIncome - tax };
}
