import type { Racer } from './types';

export const MANDATORY_RETIREMENT_AGE = 62;

export function decideEnding(racer: Racer) {
  let key: string;
  let title: string;
  if (racer.class === 'A1' && racer.totalPrizeMoney >= 50_000_000) {
    key = 'legend';
    title = '伝説のレーサー';
  } else if (racer.class === 'A1') {
    key = 'a1';
    title = 'A1級レーサーとして引退';
  } else if (racer.careerAccidentRate >= 0.2) {
    key = 'accidents';
    title = '怪我と事故に泣かされた現役生活';
  } else if (racer.flyingCount >= 5) {
    key = 'flying';
    title = 'フライングに泣いたレーサー人生';
  } else if (racer.age >= MANDATORY_RETIREMENT_AGE) {
    key = 'veteran';
    title = '現役生活をまっとうした大ベテラン';
  } else {
    key = 'steady';
    title = '堅実に走り抜いたキャリア';
  }

  let comment = '';
  if (racer.rivalBond >= 70) {
    comment = `ライバルの${racer.rivalName}は、お前の引退を誰より惜しんでいた`;
  } else if (racer.rivalBond <= 30) {
    comment = `ライバルの${racer.rivalName}とは、最後まで分かり合えなかった`;
  }
  return { key, title, comment };
}
