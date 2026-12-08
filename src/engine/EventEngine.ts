import type { EventDef, EventChoice, Racer } from './types';
import eventsData from '../data/events.json';

const ALL_EVENTS = (eventsData as { events: EventDef[] }).events;

export interface ResolvedOutcome {
  gameOver: boolean;
  reason?: string;
  log: string[];
}

function evalTrigger(condition: string, racer: Racer): boolean {
  return condition.split(';').every((part) => evalComparison(part.trim(), racer));
}

function evalComparison(condition: string, racer: Racer): boolean {
  // 対応する単純な式のみ: "stress >= 90", "age >= 45"
  const m = condition.match(/^(\w+)\s*(>=|<=|>|<|==)\s*(-?\d+(\.\d+)?)$/);
  if (!m) return false;
  const [, key, op, numStr] = m;
  const value = (racer as unknown as Record<string, number>)[key];
  const num = parseFloat(numStr);
  if (typeof value !== 'number') return false;
  switch (op) {
    case '>=': return value >= num;
    case '<=': return value <= num;
    case '>': return value > num;
    case '<': return value < num;
    case '==': return value === num;
    default: return false;
  }
}

export function pickEventForTurn(
  phase: 'training' | 'pro' | 'veteran',
  month: number,
  racer: Racer
): EventDef | null {
  const candidates = ALL_EVENTS.filter((e) => {
    if (e.phase !== phase) return false;
    // プロ編とベテラン編の空配列は全節を対象にする。
    if (!e.monthRange.includes(month) && !(phase !== 'training' && e.monthRange.length === 0)) return false;
    if (e.requiresGender && e.requiresGender !== racer.gender) return false;
    if (e.requiresFlag && !(racer as unknown as Record<string, number>)[e.requiresFlag]) return false;
    if (e.triggerCondition) return evalTrigger(e.triggerCondition, racer);
    return true;
  });
  if (candidates.length === 0) return null;

  // 強制発生（probability 1.0、試験・測定など）を優先
  const forced = candidates.filter((e) => e.probability >= 1.0);
  if (forced.length > 0) return forced[Math.floor(Math.random() * forced.length)];

  for (const ev of candidates) {
    if (Math.random() < ev.probability) return ev;
  }
  return null;
}

export function applyChoice(racer: Racer, choice: EventChoice): ResolvedOutcome {
  const log: string[] = [];

  if (choice.weightCheckGameOver) {
    if (racer.weight > racer.minWeight + 3.0) {
      return { gameOver: true, reason: choice.gameOverReason, log: [`体重測定：${racer.weight.toFixed(1)}kg … 基準を大幅に超過。`] };
    }
    log.push(`体重測定：${racer.weight.toFixed(1)}kg（基準内）`);
    return { gameOver: false, log };
  }

  if (choice.examCheck) {
    const score = racer.technique * 0.4 + racer.turnPower * 0.3 + racer.stPower * 0.2 + racer.stamina * 0.1
      - racer.stress * 0.2 + (Math.random() * 20 - 10);
    const passLine = choice.examCheck === 'midterm' ? 35 : 45;
    if (score < passLine) {
      return { gameOver: true, reason: choice.gameOverReason, log: [`${choice.examCheck === 'midterm' ? '進級試験' : '卒業試験'}：基準に届かなかった（評価点 ${score.toFixed(1)}）。`] };
    }
    log.push(`${choice.examCheck === 'midterm' ? '進級試験' : '卒業試験'}：合格（評価点 ${score.toFixed(1)}）。`);
    return { gameOver: false, log };
  }

  if (choice.gameOverFlag) {
    return { gameOver: true, reason: choice.gameOverReason, log: ['選択の結果、退学となった。'] };
  }

  if (typeof choice.gameOverChance === 'number') {
    if (Math.random() < choice.gameOverChance) {
      return { gameOver: true, reason: choice.gameOverReason, log: ['不運にも悪い結果となった。'] };
    }
    log.push('今回は大事に至らず切り抜けた。');
  }

  for (const [key, value] of Object.entries(choice.effects)) {
    if (typeof value === 'number') {
      const cur = (racer as unknown as Record<string, number>)[key];
      if (typeof cur === 'number') {
        (racer as unknown as Record<string, number>)[key] = clampStat(key, cur + value);
      }
    } else {
      (racer as unknown as Record<string, unknown>)[key] = value;
    }
  }

  if (racer.stress >= 100) {
    return { gameOver: true, reason: 'ストレス限界による緊急離脱', log: [...log, 'ストレスが限界を超えた。'] };
  }

  if (log.length === 0) {
    log.push(`「${choice.text}」を選んだ。`);
  }

  return { gameOver: false, log };
}

function clampStat(key: string, value: number): number {
  if (['technique', 'turnPower', 'stPower', 'stamina', 'mental', 'stress', 'rivalBond', 'menteeBond', 'popularity'].includes(key)) {
    return Math.max(0, Math.min(100, value));
  }
  if (key === 'weight') {
    return Math.max(30, value);
  }
  return value;
}
