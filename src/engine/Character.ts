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

const NPC_NAMES_MALE = [
  '鷹野 迅', '早瀬 旭', '桐生 拓海', '不知火 蒼真', '荒木 陣',
  '水嶋 颯', '轟 健太郎', '風間 悠人', '獅子倉 豪', '潮 直樹',
  '天童 一馬', '速水 蓮司', '雷電 剛', '栄螺 誠', '疾風 俊介',
  '鯨岡 大地', '飛龍 航', '波多野 翔太', '鋼田 力', '夜叉神 蓮',
  '鳴海 隼人', '御影 晃', '真壁 鉄平', '青柳 和真', '海堂 岳',
  '竜崎 駿', '鳳 悠斗', '久我 龍之介', '石動 拳', '千波 啓介',
  '鏑木 将吾', '水城 蒼士', '九条 遼', '鴻上 匠', '赤城 武',
  '岩城 剛志', '芦原 陽一', '沖田 達也', '滝沢 勇樹', '北条 伊吹',
  '砂川 晴人', '越智 雅也', '榊原 直哉', '立花 聡', '鷲尾 魁',
  '笹原 貴志', '弓削 玲央', '黒羽 智也', '瀬川 朔', '深町 勇輝',
  '鹿島 柊', '朝比奈 櫂', '汐崎 大河', '雨宮 颯介', '鶴見 玄',
  '峰岸 涼平', '柊木 修平', '浦風 亮', '城戸 慎吾', '海原 壮一'
];

const NPC_NAMES_FEMALE = [
  '美波 凛', '氷室 彩乃', '夕凪 さくら', '朝霧 結衣', '流星 芽依',
  '蒼井 美月', '花菱 詩織', '潮見 真由', '雫石 瑞希', '桜庭 奈緒',
  '風早 優奈', '白鷺 千尋', '水無月 葵', '星野 陽菜', '霜月 莉子',
  '綾瀬 可憐', '銀杏 麻衣', '虹川 美桜', '雪代 乃愛', '藤堂 日和',
  '花守 紗良', '月城 琴音', '小鳥遊 柚葉', '浅葱 澄花', '水瀬 碧',
  '葉山 里帆', '雨野 栞', '三日月 菫', '春野 つばき', '七瀬 実咲',
  '桐谷 朱音', '真砂 美緒', '夏目 花音', '千草 遥', '宮波 明莉',
  '若菜 紬', '結城 雫', '桜井 心春', '白波 渚', '雪村 香澄',
  '花房 遥香', '星崎 絵里', '江波 紗季', '青葉 千秋', '小浜 芳乃',
  '湊川 優里', '風見 美羽', '月岡 千夏', '深雪 玲奈', '藤波 旭美',
  '汐入 茉莉', '日向 瑠璃', '羽鳥 奏', '橘 美琴', '藤崎 千景',
  '浜名 沙耶', '千鳥 天音', '菊川 初音', '泉 朝陽', '朝凪 すず'
];

export function pickNpcName(gender: Gender, excluded: Set<string>): string {
  const pool = gender === 'male' ? NPC_NAMES_MALE : NPC_NAMES_FEMALE;
  const available = pool.filter((name) => !excluded.has(name));
  if (available.length > 0) {
    return available[Math.floor(Math.random() * available.length)];
  }

  let index = 1;
  while (excluded.has(`NPC選手${index}`)) index++;
  return `NPC選手${index}`;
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
