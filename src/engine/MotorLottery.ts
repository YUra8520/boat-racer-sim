import type { Motor, MotorGrade } from './types';

function gradeFromRate(rate: number): MotorGrade {
  if (rate >= 0.5) return 'super';
  if (rate >= 0.38) return 'good';
  if (rate >= 0.3) return 'normal';
  if (rate >= 0.22) return 'bad';
  return 'worst';
}

export function drawMotor(number: number): Motor {
  // 2連対率は20%台〜60%超まで分布。運要素として正規分布っぽく散らす。
  const base = 0.2 + Math.random() * 0.45;
  const niConsecutiveRate = Math.round(base * 1000) / 1000;
  const grade = gradeFromRate(niConsecutiveRate);

  const gradeFactor = { super: 1.3, good: 1.1, normal: 1.0, bad: 0.85, worst: 0.7 }[grade];

  return {
    number,
    grade,
    niConsecutiveRate,
    deashi: Math.round(50 * gradeFactor + (Math.random() * 10 - 5)),
    nobi: Math.round(50 * gradeFactor + (Math.random() * 10 - 5)),
    mawari: Math.round(50 * gradeFactor + (Math.random() * 10 - 5))
  };
}

export function gradeLabel(grade: MotorGrade): string {
  switch (grade) {
    case 'super': return '超抜エース機';
    case 'good': return '良機';
    case 'normal': return '標準機';
    case 'bad': return '不振機';
    case 'worst': return 'ワースト機';
  }
}

export function drawMotorsForRace(): Motor[] {
  return [1, 2, 3, 4, 5, 6].map((n) => drawMotor(n));
}
