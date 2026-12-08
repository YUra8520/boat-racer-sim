import type { RaceEntry, RaceResult, Venue, FirstTurnTactic } from './types';

export interface Weather {
  wind: number; // m/s
  windDir: string;
  wave: number; // cm
  tide: 'high' | 'low' | 'none';
}

export function generateWeather(venue: Venue): Weather {
  const windBase = venue.roughness * 1.5 + Math.random() * 4;
  return {
    wind: Math.round(windBase * 10) / 10,
    windDir: ['追い風', '向かい風', '横風(右)', '横風(左)'][Math.floor(Math.random() * 4)],
    wave: Math.round(venue.roughness * 2 + Math.random() * 6),
    tide: venue.tidal ? (Math.random() < 0.5 ? 'high' : 'low') : 'none'
  };
}

function targetStBase(stTarget: RaceEntry['stTarget']): number {
  switch (stTarget) {
    case 'zensoku': return 0.1;
    case 'hyojun': return 0.15;
    case 'anzen': return 0.22;
  }
}

function kimariteFactor(venue: Venue, tactic: FirstTurnTactic): number {
  switch (tactic) {
    case 'nige': return venue.kimarite.nige;
    case 'makuri': return venue.kimarite.makuri;
    case 'sashi': return venue.kimarite.sashi;
    case 'makurizashi': return venue.kimarite.makurizashi;
  }
}

export function resolveRace(venue: Venue, weather: Weather, entries: RaceEntry[]): RaceResult {
  const commentary: string[] = [];
  commentary.push(`会場は${venue.name}（${venue.waterType}）。風速${weather.wind}m/s ${weather.windDir}、波高${weather.wave}cm。`);

  for (const e of entries) {
    e.course = e.approach === 'maezuke' ? Math.max(1, e.lane - (Math.random() < 0.5 ? 1 : 2)) : e.lane;
    const maezukeOverreach = e.approach === 'maezuke' && e.lane - e.course >= 2;

    const stNoise = (Math.random() - 0.5) * (0.12 - e.racer.stPower / 1000);
    const windAdj = weather.windDir === '追い風' ? -weather.wind * 0.004 : weather.windDir === '向かい風' ? weather.wind * 0.006 : weather.wind * 0.002;
    let st = targetStBase(e.stTarget) - (e.racer.stPower / 100) * 0.08 + stNoise + windAdj;
    if (maezukeOverreach) st += 0.08 + Math.random() * 0.07; // 助走不足ペナルティ

    e.st = Math.round(st * 1000) / 1000;
    e.flying = e.st < 0;
    e.lateStart = e.st > 1.0;
    e.capsized = false;
    e.disqualified = e.flying;
  }

  if (entries.some((e) => e.flying)) {
    const f = entries.find((e) => e.flying)!;
    commentary.push(`${f.lane}号艇、まさかのフライング！ STは${f.st.toFixed(2)}。`);
  }

  const accidentChance = (venue.roughness / 5) * (weather.wave / 30) * 0.12;
  let accidentOccurred = false;

  for (const e of entries) {
    if (e.disqualified) continue;
    const turnScore =
      e.racer.turnPower * kimariteFactor(venue, e.tactic) +
      e.motor.mawari * 0.25 +
      e.motor.deashi * 0.2 +
      e.motor.nobi * 0.15 +
      (e.course === 1 ? venue.course1WinRate * 40 : (6 - e.course) * 2) -
      e.st * 25 +
      (Math.random() - 0.5) * (10 + venue.roughness * 3);

    if (!accidentOccurred && (e.tactic === 'makuri' || e.tactic === 'sashi') && Math.random() < accidentChance) {
      e.capsized = true;
      e.disqualified = true;
      accidentOccurred = true;
      commentary.push(`${e.lane}号艇、1マークで握り込み転覆！ 大波に飲まれた。`);
    }

    (e as unknown as Record<string, number>)._score = turnScore;
  }

  const ranked = [...entries].sort((a, b) => {
    if (a.disqualified && !b.disqualified) return 1;
    if (!a.disqualified && b.disqualified) return -1;
    return ((b as unknown as Record<string, number>)._score ?? 0) - ((a as unknown as Record<string, number>)._score ?? 0);
  });

  ranked.forEach((e, i) => { e.finishOrder = i + 1; });

  const topTactic = ranked.find((e) => !e.disqualified)?.tactic ?? 'nige';
  const kimarite = accidentOccurred ? 'accident' : topTactic;

  commentary.push(buildRaceCommentary(ranked));

  return { venue, weather, entries: ranked, commentary, kimarite };
}

function buildRaceCommentary(ranked: RaceEntry[]): string {
  const winner = ranked.find((e) => e.finishOrder === 1);
  if (!winner) return 'レース結果は波乱の展開となった。';
  const tacticLabel = { nige: '逃げ切り', makuri: 'まくり', sashi: '差し', makurizashi: 'まくり差し' }[winner.tactic];
  return `1マークを制したのは${winner.course}コースの${winner.lane}号艇${winner.racer.name}！ 鮮やかな${tacticLabel}で第1ターンマークを回り、そのまま押し切った！`;
}
