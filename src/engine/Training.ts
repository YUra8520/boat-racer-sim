import type { Racer } from './types';
import { pickEventForTurn, applyChoice } from './EventEngine';
import type { EventDef } from './types';

export type TrainingCommand = 'piloting' | 'maintenance' | 'fitness' | 'rest';

export interface MonthResult {
  month: number;
  command: TrainingCommand;
  commandLog: string[];
  event?: EventDef;
  eventLog?: string[];
  gameOver: boolean;
  gameOverReason?: string;
  graduated?: boolean;
}

export function applyCommand(racer: Racer, command: TrainingCommand): string[] {
  const log: string[] = [];
  switch (command) {
    case 'piloting':
      racer.technique = clamp(racer.technique + rand(3, 7));
      racer.turnPower = clamp(racer.turnPower + rand(1, 4));
      racer.stamina = clamp(racer.stamina - rand(5, 10));
      racer.stress = clamp(racer.stress + rand(2, 6));
      log.push('操縦訓練：操縦技術とターン力が上がった。体力を消耗した。');
      break;
    case 'maintenance':
      racer.technique = clamp(racer.technique + rand(1, 3));
      racer.stPower = clamp(racer.stPower + rand(2, 5));
      racer.stamina = clamp(racer.stamina - rand(2, 5));
      log.push('整備訓練：機械への理解が深まり、ST力が上がった。');
      break;
    case 'fitness':
      racer.stamina = clamp(racer.stamina + rand(4, 9));
      racer.weight = Math.max(racer.minWeight, racer.weight - rand(0, 1) * 0.5);
      racer.stress = clamp(racer.stress + rand(3, 8));
      log.push('体力/減量訓練：体力がついたが、ストレスも溜まった。');
      break;
    case 'rest':
      racer.stamina = clamp(racer.stamina + rand(8, 15));
      racer.stress = clamp(racer.stress - rand(10, 18));
      racer.mental = clamp(racer.mental + rand(1, 3));
      log.push('休息：心身をリフレッシュした。');
      break;
  }
  return log;
}

export function runMonth(racer: Racer, month: number, command: TrainingCommand): MonthResult {
  const commandLog = applyCommand(racer, command);

  const event = pickEventForTurn('training', month, racer);
  let eventLog: string[] | undefined;
  let gameOver = false;
  let gameOverReason: string | undefined;

  if (event) {
    // MVPでは最初の選択肢を自動選択できるようUIから選ばせる想定だが、
    // ここでは呼び出し側(UI)がchoiceを選んでapplyChoiceを呼ぶ流れに差し替え可能。
    eventLog = [`【${event.title}】${event.description}`];
  }

  if (racer.weight > racer.minWeight + 5) {
    gameOver = true;
    gameOverReason = '体重超過により訓練継続不可';
  }

  return {
    month,
    command,
    commandLog,
    event: event ?? undefined,
    eventLog,
    gameOver,
    gameOverReason,
    graduated: month === 12 && !gameOver
  };
}

function rand(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function clamp(v: number): number {
  return Math.max(0, Math.min(100, v));
}
