export type Gender = 'male' | 'female';

export interface Racer {
  name: string;
  age: number;
  gender: Gender;
  branch: string; // 出身支部
  weight: number; // kg
  minWeight: number; // 52.0 or 47.0
  technique: number; // 操縦技術 0-100
  turnPower: number; // ターン力 0-100
  stPower: number; // ST力 0-100
  stamina: number; // 体力 0-100
  mental: number; // メンタル 0-100
  stress: number; // 0-100, 100でストレス限界イベント
  rivalBond: number; // 0-100
  popularity: number; // 人気度 0-100
  rivalName: string;
  disciplineRisk: number; // 規律違反フラグの蓄積
  playstyle: 'normal' | 'inya';
  class: 'B2' | 'B1' | 'A2' | 'A1';
  careerStarts: number;
  careerPoints: number; // 着順点の合計（勝率計算用）
  careerAccidents: number;
  careerAccidentRate: number;
  totalPrizeMoney: number; // 円
  annualPrizeMoney: number; // 申告前の年間賞金（円）
  flyingCount: number;
  suspensionDaysLeft: number;
  injuryDaysLeft: number;
  menteeBond: number;
  menteeStarted: number;
  menteeGraduated: number;
  maternityLeaveTaken: number;
  leaveDaysLeft: number;
  retired: boolean;
  retiredReason?: string;
}

export type MeetGrade = 'general' | 'select' | 'sg';

export interface Meet {
  grade: MeetGrade;
  venue: Venue;
  // Parallel rosters in participant order, with the player at index 0.
  motors: Motor[];
  racers: Racer[];
  laneSchedule: number[];
  playerLane: number;
  meetDay: number;
  meetPoints: number;
  meetPrizeTotal: number;
  sponsorIncome: number;
  isWomenOnly: boolean;
  isFinalMeet: boolean;
  bestFinish?: number;
}

export interface Venue {
  id: string;
  name: string;
  pref: string;
  waterType: '淡水' | '海水' | '汽水';
  tidal: boolean;
  course1WinRate: number;
  roughness: number;
  windTendency: string;
  kimarite: { nige: number; makuri: number; sashi: number; makurizashi: number };
}

export interface EventChoice {
  id: string;
  text: string;
  effects: Record<string, number | string>;
  gameOverFlag?: boolean;
  gameOverChance?: number;
  gameOverReason?: string;
  weightCheckGameOver?: boolean;
  examCheck?: 'midterm' | 'final';
}

export interface EventDef {
  id: string;
  phase: 'training' | 'pro' | 'veteran' | 'offPeriod';
  monthRange: number[];
  probability: number;
  title: string;
  description: string;
  choices: EventChoice[];
  requiresFlag?: string;
  requiresGender?: Gender;
  triggerCondition?: string;
}

export type MotorGrade = 'super' | 'good' | 'normal' | 'bad' | 'worst';

export interface Motor {
  number: number;
  grade: MotorGrade;
  niConsecutiveRate: number; // 2連対率
  deashi: number; // 出足
  nobi: number; // 伸び足
  mawari: number; // 回り足
}

export type Approach = 'wakunari' | 'maezuke'; // 枠なり・前づけ
export type StTarget = 'zensoku' | 'hyojun' | 'anzen'; // 全速・標準・安全
export type FirstTurnTactic = 'nige' | 'makuri' | 'sashi' | 'makurizashi';

export interface RaceEntry {
  lane: number; // 1-6 ピット番号
  racer: Racer;
  motor: Motor;
  approach: Approach;
  stTarget: StTarget;
  tactic: FirstTurnTactic;
  course: number; // 進入コース（決定後）
  st: number; // スタートタイミング
  flying: boolean;
  lateStart: boolean;
  capsized: boolean;
  disqualified: boolean;
  finishOrder?: number;
}

export interface RaceResult {
  venue: Venue;
  weather: { wind: number; windDir: string; wave: number; tide: 'high' | 'low' | 'none' };
  entries: RaceEntry[];
  commentary: string[];
  kimarite: FirstTurnTactic | 'accident';
}
