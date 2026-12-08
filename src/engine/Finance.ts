// 一般戦（グレードなし）の簡易賞金テーブル。単位：円。
const GENERAL_PRIZE_BY_ORDER = [850000, 350000, 230000, 160000, 120000, 100000];
const COMPLETION_ALLOWANCE = 15000; // 完走手当

export function calcRacePrize(finishOrder: number, disqualified: boolean): { prize: number; allowance: number; total: number } {
  if (disqualified) {
    return { prize: 0, allowance: 0, total: 0 };
  }
  const prize = GENERAL_PRIZE_BY_ORDER[finishOrder - 1] ?? 0;
  return { prize, allowance: COMPLETION_ALLOWANCE, total: prize + COMPLETION_ALLOWANCE };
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
