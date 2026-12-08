import type { MeetGrade } from './types';

// 賞金と倍率はゲーム用の近似値。単位：円。
const GENERAL_PRIZE_BY_ORDER = [850000, 350000, 230000, 160000, 120000, 100000];
const COMPLETION_ALLOWANCE = 15000; // 完走手当
const PRIZE_MULTIPLIER: Record<MeetGrade, number> = { general: 1, select: 2.5, sg: 6 };

export function calcRacePrize(finishOrder: number, disqualified: boolean, grade: MeetGrade = 'general'): { prize: number; allowance: number; total: number } {
  if (disqualified) {
    return { prize: 0, allowance: 0, total: 0 };
  }
  const multiplier = PRIZE_MULTIPLIER[grade];
  const prize = Math.round((GENERAL_PRIZE_BY_ORDER[finishOrder - 1] ?? 0) * multiplier);
  const allowance = Math.round(COMPLETION_ALLOWANCE * multiplier);
  return { prize, allowance, total: prize + allowance };
}

export function calcSponsorIncome(popularity: number): number {
  // ゲームバランス用の近似値。人気度100で20,000円。
  return Math.round(popularity * 200);
}

export function calcProgressiveTax(annualIncome: number): number {
  // 概算の累進課税（事業所得として簡略化。最大税率約55%の帯で近似）
  const brackets: [number, number][] = [
    [1950000, 0.05],
    [3300000, 0.1],
    [6950000, 0.2],
    [9000000, 0.23],
    [18000000, 0.33],
    [40000000, 0.4],
    [Infinity, 0.45]
  ];
  let tax = 0;
  let prev = 0;
  for (const [limit, rate] of brackets) {
    if (annualIncome > prev) {
      tax += (Math.min(annualIncome, limit) - prev) * rate;
      prev = limit;
    } else break;
  }
  // 住民税等を加味した概算上乗せ（最大帯で合計55%程度に寄せる）
  return Math.round(tax * 1.1);
}
