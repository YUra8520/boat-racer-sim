import type { Gender, Racer } from './types';

const BRANCHES = [
  '北海道', '東北', '群馬', '埼玉', '東京', '神奈川', '新潟', '長野',
  '静岡', '愛知', '三重', '福井', '滋賀', '大阪', '兵庫', '徳島',
  '香川', '岡山', '広島', '山口', '福岡', '佐賀', '長崎', '沖縄'
];

const RIVAL_NAMES = ['黒崎 蓮', '霧島 蒼', '高瀬 凪', '白石 湊', '神谷 翼', '朝倉 澪'];

export function pickRivalName(): string {
  return RIVAL_NAMES[Math.floor(Math.random() * RIVAL_NAMES.length)];
}

export function createRacer(name: string, age: number, gender: Gender, branch: string): Racer {
  const minWeight = gender === 'male' ? 52.0 : 47.0;
  return {
    name,
    age,
    gender,
    branch,
    weight: minWeight + (gender === 'male' ? 2.5 : 2.0),
    minWeight,
    technique: 20,
    turnPower: 20,
    stPower: 20,
    stamina: 70,
    mental: 50,
    stress: 10,
    rivalBond: 50,
    popularity: 20,
    rivalName: pickRivalName(),
    disciplineRisk: 0,
    playstyle: 'normal',
    class: 'B2',
    careerStarts: 0,
    careerPoints: 0,
    careerAccidents: 0,
    careerAccidentRate: 0,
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

export function branchList(): string[] {
  return BRANCHES;
}

export function genderTraits(gender: Gender): { label: string; note: string } {
  if (gender === 'male') {
    return {
      label: '男子',
      note: '最低体重52.0kg。減量苦は厳しいが、荒れ水面でのパワーに優れる。'
    };
  }
  return {
    label: '女子',
    note: '最低体重47.0kg。軽量メリットでスピードに優れるが、荒天時に引き波に飲まれやすい。女子限定戦・産休育休制度あり。'
  };
}
