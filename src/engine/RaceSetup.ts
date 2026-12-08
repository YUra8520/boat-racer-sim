import type { Racer, RaceEntry, Venue, Approach, StTarget, FirstTurnTactic, Gender, Motor } from './types';
import { drawMotorsForRace } from './MotorLottery';
import { pickNpcName, pickRivalName } from './Character';
import venuesData from '../data/venues.json';

const VENUES = (venuesData as { venues: Venue[] }).venues;

export function pickRandomVenue(previousVenue?: Venue): Venue {
  const venues = VENUES.filter((venue) => venue.id !== previousVenue?.id);
  return venues[Math.floor(Math.random() * venues.length)];
}

export function npcRacer(_index: number, gender: Gender = Math.random() < 0.15 ? 'female' : 'male', excludedNames?: Set<string>): Racer {
  const minWeight = gender === 'male' ? 52.0 : 47.0;
  return {
    name: pickNpcName(gender, excludedNames ?? new Set<string>()),
    age: 20 + Math.floor(Math.random() * 30),
    gender,
    branch: '他支部',
    weight: minWeight + Math.random() * 3,
    minWeight,
    technique: 30 + Math.random() * 50,
    turnPower: 30 + Math.random() * 50,
    stPower: 30 + Math.random() * 50,
    stamina: 60 + Math.random() * 30,
    mental: 40 + Math.random() * 40,
    stress: 10,
    rivalBond: 50,
    popularity: 20,
    rivalName: pickRivalName(),
    disciplineRisk: 0,
    playstyle: 'normal',
    class: 'B1',
    careerStarts: Math.floor(Math.random() * 500),
    careerPoints: 0,
    careerAccidents: 0,
    careerAccidentRate: Math.random() * 0.5,
    totalPrizeMoney: 0,
    annualPrizeMoney: 0,
    flyingCount: 0,
    suspensionDaysLeft: 0,
    injuryDaysLeft: 0,
    menteeBond: 0,
    menteeStarted: 0,
    menteeGraduated: 0,
    maternityLeaveTaken: 0,
    leaveDaysLeft: 0,
    retired: false
  };
}

const TACTICS: FirstTurnTactic[] = ['nige', 'makuri', 'sashi', 'makurizashi'];

export function buildRaceEntries(
  player: Racer,
  playerLane: number,
  playerApproach: Approach,
  playerStTarget: StTarget,
  playerTactic: FirstTurnTactic,
  motors: Motor[] = drawMotorsForRace(),
  racers?: Racer[]
): RaceEntry[] {
  const entries: RaceEntry[] = [];

  for (let lane = 1; lane <= 6; lane++) {
    const isPlayer = lane === playerLane;
    const racer = isPlayer ? player : (racers?.[lane - 1] ?? npcRacer(lane));
    entries.push({
      lane,
      racer,
      motor: motors[lane - 1],
      approach: isPlayer ? playerApproach : lane <= 2 ? 'wakunari' : (Math.random() < 0.3 ? 'maezuke' : 'wakunari'),
      stTarget: isPlayer ? playerStTarget : (['zensoku', 'hyojun', 'anzen'] as StTarget[])[Math.floor(Math.random() * 3)],
      tactic: isPlayer ? playerTactic : TACTICS[lane === 1 ? 0 : Math.floor(Math.random() * TACTICS.length)],
      course: lane,
      st: 0.15,
      flying: false,
      lateStart: false,
      capsized: false,
      disqualified: false
    });
  }

  return entries;
}

export function venueList(): Venue[] {
  return VENUES;
}
