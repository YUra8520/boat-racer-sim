import './styles/main.css';
import type { Racer, Gender, EventDef, Approach, StTarget, FirstTurnTactic, Venue, Meet, MeetGrade, RaceResult } from './engine/types';
import { createRacer, branchList, genderTraits } from './engine/Character';
import { runMonth, applyCommand, type TrainingCommand } from './engine/Training';
import { applyChoice, findEventById, pickEventForTurn } from './engine/EventEngine';
import { decideEnding, MANDATORY_RETIREMENT_AGE } from './engine/Ending';
import { drawMotorsForRace, gradeLabel } from './engine/MotorLottery';
import { assignLanesForDay, buildRaceEntries, generateLaneSchedule, npcRacer, pickRandomVenue } from './engine/RaceSetup';
import { generateWeather, resolveRace } from './engine/RaceCalc';
import { calcRacePrize, calcSponsorIncome } from './engine/Finance';
import { applyRaceResultToCareer, raceFinishPoints, reviewClass, settleTax } from './engine/CareerProgress';
import { LANE_COLORS } from './ui/laneColors';
import { clearSave, loadGame, saveGame, type Screen, type Strategy } from './engine/SaveData';

const app = document.getElementById('app')!;

interface AppState {
  racer: Racer | null;
  month: number;
  meetNumber: number;
  pendingEvent: EventDef | null;
}

const state: AppState = { racer: null, month: 1, meetNumber: 0, pendingEvent: null };

function render(html: string) {
  app.innerHTML = html;
  window.scrollTo(0, 0);
}

function statBar(label: string, value: number, cls = ''): string {
  return `<div><span class="label">${label}</span>${value.toFixed(0)}
    <div class="bar"><div class="bar-fill ${cls}" style="width:${Math.min(100, value)}%"></div></div>
  </div>`;
}

function renderCharacterCreation() {
  const branches = branchList();
  render(`
    <h1>水上の人生 - キャラクター作成</h1>
    <div class="panel">
      <p>養成所に入所するレーサーのプロフィールを決めてください。</p>
      <p>氏名：<input id="name" type="text" value="風間 翔" /></p>
      <p>入所年齢：<input id="age" type="number" min="15" max="29" value="17" /> 歳</p>
      <p>性別：
        <select id="gender">
          <option value="male">男子（最低体重52.0kg／荒れ水面に強い）</option>
          <option value="female">女子（最低体重47.0kg／軽量でスピードに優れる）</option>
        </select>
      </p>
      <p>出身支部：
        <select id="branch">
          ${branches.map((b) => `<option value="${b}">${b}</option>`).join('')}
        </select>
      </p>
      <button class="primary" id="start">養成所に入所する</button>
      <p id="age-error" role="alert"></p>
    </div>
    <div class="panel">
      <h2>このゲームについて</h2>
      <p>ボートレーサーとして養成所に入所し、デビューから引退までの人生を駆け抜けるシミュレーションゲームです。</p>
      <ul>
        <li><strong>養成所編（12か月）</strong>：訓練コマンドを選んで技術・体力などを伸ばします。まれに選択肢のあるイベントが発生します。</li>
        <li><strong>プロ編</strong>：節（5日間の開催）ごとにレースへ出走します。レース前に「進入意欲」「スタート目標」「1マーク戦法」の3つの作戦を選びます。</li>
        <li>年齢・事故・成績によって引退や強制引退を迎え、通算成績に応じたエンディングが表示されます。</li>
        <li>進行は自動で保存されます。ブラウザを閉じて同じURLを開き直すと、続きから再開できます。</li>
      </ul>
    </div>
  `);

  document.getElementById('start')!.addEventListener('click', () => {
    const name = (document.getElementById('name') as HTMLInputElement).value || '名無し';
    const age = (document.getElementById('age') as HTMLInputElement).valueAsNumber;
    if (!Number.isInteger(age) || age < 15 || age > 29) {
      document.getElementById('age-error')!.textContent = '入所年齢は15〜29歳の整数で入力してください';
      return;
    }
    const gender = (document.getElementById('gender') as HTMLSelectElement).value as Gender;
    const branch = (document.getElementById('branch') as HTMLSelectElement).value;
    state.racer = createRacer(name, age, gender, branch);
    state.month = 1;
    renderTrainingMonth();
  });
}

function renderTrainingMonth() {
  const racer = state.racer!;
  const traits = genderTraits(racer.gender);
  autosave({ kind: 'trainingMonth' });
  render(`
    <h1>養成所編 - ${state.month}か月目 / 12</h1>
    <div class="panel">
      <h2>${racer.name}（${racer.age}歳・${traits.label}・${racer.branch}支部）</h2>
      <div class="stat-grid">
        ${statBar('操縦技術', racer.technique)}
        ${statBar('ターン力', racer.turnPower)}
        ${statBar('ST力', racer.stPower)}
        ${statBar('体力', racer.stamina)}
        ${statBar('メンタル', racer.mental)}
        ${statBar('ストレス', racer.stress, 'stress')}
      </div>
      <p>体重：${racer.weight.toFixed(1)}kg（基準 ${racer.minWeight.toFixed(1)}kg）</p>
    </div>
    <div class="panel">
      <h2>今月の訓練コマンド</h2>
      <div class="choice-list">
        <button data-cmd="piloting">操縦訓練（技術↑ ターン力↑ 体力↓）</button>
        <button data-cmd="maintenance">整備訓練（ST力↑）</button>
        <button data-cmd="fitness">体力/減量訓練（体力↑ 体重↓ ストレス↑）</button>
        <button data-cmd="rest">休息（体力↑ ストレス↓）</button>
      </div>
    </div>
  `);

  document.querySelectorAll('[data-cmd]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const cmd = (btn as HTMLElement).dataset.cmd as TrainingCommand;
      const result = runMonth(racer, state.month, cmd);
      if (result.event) {
        state.pendingEvent = result.event;
        renderEventChoice(result.commandLog);
      } else if (result.gameOver) {
        renderGameOver(result.gameOverReason ?? '退学');
      } else {
        advanceMonth(result.commandLog);
      }
    });
  });
}

function renderEventChoice(precedingLog: string[]) {
  const event = state.pendingEvent!;
  autosave({ kind: 'eventChoice', precedingLog, eventId: event.id });
  render(`
    <h1>養成所編 - ${state.month}か月目 / 12</h1>
    <div class="panel">
      <div class="commentary-log">${precedingLog.join('\n')}</div>
    </div>
    <div class="panel">
      <h2>${event.title}</h2>
      <p>${event.description}</p>
      <div class="choice-list">
        ${event.choices.map((c, i) => `<button data-choice="${i}">${c.text}</button>`).join('')}
      </div>
    </div>
  `);

  document.querySelectorAll('[data-choice]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = parseInt((btn as HTMLElement).dataset.choice!, 10);
      const choice = event.choices[idx];
      const outcome = applyChoice(state.racer!, choice);
      state.pendingEvent = null;
      if (outcome.gameOver) {
        renderGameOver(outcome.reason ?? '退学', outcome.log);
      } else {
        advanceMonth(outcome.log);
      }
    });
  });
}

function advanceMonth(log: string[]) {
  const racer = state.racer!;
  autosave({ kind: 'advanceMonth', log });
  render(`
    <h1>養成所編 - ${state.month}か月目 / 12</h1>
    <div class="panel"><div class="commentary-log">${log.join('\n')}</div></div>
    <button class="primary" id="next">次へ</button>
  `);
  document.getElementById('next')!.addEventListener('click', () => {
    if (state.month >= 12) {
      renderGraduation();
    } else {
      state.month += 1;
      renderTrainingMonth();
    }
    void racer;
  });
}

function renderGraduation() {
  autosave({ kind: 'graduation' });
  render(`
    <h1>卒業試験 合格！</h1>
    <div class="panel">
      <p>${state.racer!.name} は国家試験に合格し、正式にボートレーサーとしてデビューすることになった。</p>
      <button class="primary" id="debut">プロデビュー1節目へ</button>
    </div>
  `);
  document.getElementById('debut')!.addEventListener('click', () => renderPreRaceDay());
}

// 開催日数と休養日数はゲームバランス上の近似値。
const MEET_LENGTH = 5;
const OFF_PERIOD_DAYS = 10;

let meet: Meet | null = null;

function autosave(screen: Screen) {
  saveGame({ racer: state.racer!, month: state.month, meetNumber: state.meetNumber, strategy, meet, screen });
}

const MEET_GRADE_LABEL: Record<MeetGrade, string> = {
  general: '一般戦',
  select: '選抜戦',
  sg: '賞金王決定戦'
};

function pickMeetGrade(racerClass: Racer['class']): MeetGrade {
  // 出場条件と発生確率はゲーム用の近似値。
  if (racerClass === 'A1' && Math.random() < 0.01) return 'sg';
  if ((racerClass === 'A2' || racerClass === 'A1') && Math.random() < 0.08) return 'select';
  return 'general';
}

function renderPreRaceDay(previousVenue?: Venue) {
  const racer = state.racer!;
  if (racer.leaveDaysLeft > 0) {
    renderMaternityLeave();
    return;
  }
  state.meetNumber += 1;
  const grade = pickMeetGrade(racer.class);
  const event = grade === 'general'
    ? (pickEventForTurn('veteran', state.meetNumber, racer) ?? pickEventForTurn('pro', state.meetNumber, racer))
    : null;
  const isWomenOnly = grade === 'general' && racer.gender === 'female' && Math.random() < 0.15;
  const venue = pickRandomVenue(previousVenue);
  const laneSchedule = generateLaneSchedule(racer);
  const playerLane = laneSchedule[0];
  const motors = drawMotorsForRace();
  const excludedNames = new Set<string>();
  meet = {
    grade, venue, motors, laneSchedule, playerLane,
    racers: [racer, ...Array.from({ length: 5 }, (_, index) => {
      const npc = npcRacer(index + 2, isWomenOnly ? 'female' : undefined, excludedNames);
      excludedNames.add(npc.name);
      return npc;
    })],
    meetDay: 1, meetPoints: 0, meetPrizeTotal: 0, sponsorIncome: 0, isWomenOnly, isFinalMeet: false
  };
  if (event) {
    renderProEvent(event, racer);
  } else {
    renderMeetDraw();
  }
}

function womenOnlyBadge() {
  return meet!.isWomenOnly ? ' <span class="meet-badge">女子限定戦</span>' : '';
}

function meetGradeBadge(showGeneral = false) {
  if (meet!.grade === 'general' && !showGeneral) return '';
  return `<span class="meet-badge">【${MEET_GRADE_LABEL[meet!.grade]}】</span> `;
}

function renderProEvent(event: EventDef, racer: Racer) {
  autosave({ kind: 'proEvent', eventId: event.id });
  render(`
    <h1>第${state.meetNumber}節 - 前検日${womenOnlyBadge()}</h1>
    <div class="panel">
      <h2>${event.title}</h2>
      <p>${event.description.replaceAll('{rivalName}', racer.rivalName)}</p>
      <div class="choice-list">
        ${event.choices.map((choice, index) => `<button data-choice="${index}">${choice.text}</button>`).join('')}
      </div>
      <button id="retire">引退を考える</button>
    </div>
  `);
  document.querySelectorAll<HTMLButtonElement>('[data-choice]').forEach((button) => {
    button.addEventListener('click', () => {
      const outcome = applyChoice(racer, event.choices[Number(button.dataset.choice)]);
      if (outcome.gameOver) {
        renderGameOver(outcome.reason ?? '現役続行不能', outcome.log);
      } else if (racer.leaveDaysLeft > 0) {
        checkSuspension();
      } else {
        renderMeetDraw();
      }
    });
  });
  document.getElementById('retire')!.addEventListener('click', () => renderRetireConfirm(() => renderProEvent(event, racer)));
}

function renderMeetDraw() {
  const racer = state.racer!;
  const { venue, playerLane, motors } = meet!;
  const myMotor = motors[0];

  autosave({ kind: 'meetDraw' });
  render(`
    <h1>${meetGradeBadge()}第${state.meetNumber}節 1日目 - 前検日・モーター抽選${womenOnlyBadge()}</h1>
    <div class="panel">
      <p>開催会場：<strong>${venue.name}</strong>（${venue.waterType}・${venue.windTendency}）</p>
      <p>あなたの艇番：${playerLane}号艇</p>
      <p>割り当てられたモーター：<strong>${gradeLabel(myMotor.grade)}</strong>（2連対率 ${(myMotor.niConsecutiveRate * 100).toFixed(1)}%）</p>
      <p>出足 ${myMotor.deashi} / 伸び足 ${myMotor.nobi} / 回り足 ${myMotor.mawari}</p>
      <button class="primary" id="to-sheet">出走表を確認する</button>
      <button id="retire">引退を考える</button>
    </div>
    <div class="panel">
      <h2>現在のステータス</h2>
      <div class="stat-grid">
        ${statBar('操縦技術', racer.technique)}
        ${statBar('ターン力', racer.turnPower)}
        ${statBar('ST力', racer.stPower)}
        ${statBar('体力', racer.stamina)}
        ${statBar('メンタル', racer.mental)}
        ${statBar('ストレス', racer.stress, 'stress')}
      </div>
    </div>
  `);
  document.getElementById('to-sheet')!.addEventListener('click', () => renderStrategyChoice());
  document.getElementById('retire')!.addEventListener('click', () => renderRetireConfirm(renderMeetDraw));
}

let strategy: Strategy = {
  approach: 'wakunari', stTarget: 'hyojun', tactic: 'nige'
};

function renderStrategyChoice() {
  const currentMeet = meet!;
  const { venue, playerLane, motors } = currentMeet;
  const motor = motors[0];
  const dayIntro = `
    <p>${currentMeet.meetDay}日目${currentMeet.meetDay === MEET_LENGTH ? '（開催最終日）' : ''}</p>
    <p>モーター：<strong>${gradeLabel(motor.grade)}</strong>（2連対率 ${(motor.niConsecutiveRate * 100).toFixed(1)}%）</p>
    <p>出足 ${motor.deashi} / 伸び足 ${motor.nobi} / 回り足 ${motor.mawari}</p>
  `;
  let chosenApproach = false;
  let chosenSt = false;
  let chosenTactic = false;

  autosave({ kind: 'strategyChoice' });
  render(`
    <h1>${meetGradeBadge()}出走表・作戦選択${womenOnlyBadge()}</h1>
    <div class="panel">
      ${dayIntro}
      <p>会場：${venue.name}　1コース基本勝率 ${(venue.course1WinRate * 100).toFixed(0)}%　荒れやすさ ${venue.roughness}/5</p>
      <p>あなたの艇番：${playerLane}号艇</p>
    </div>
    <div class="panel">
      <h2>進入意欲</h2>
      <div class="choice-list">
        <button data-approach="wakunari">枠なり（安定志向）</button>
        <button data-approach="maezuke">前づけ（コースを奪いに行く）</button>
      </div>
    </div>
    <div class="panel">
      <h2>スタート目標</h2>
      <div class="choice-list">
        <button data-st="zensoku">全速（0.10目標・ハイリスク）</button>
        <button data-st="hyojun">標準（0.15目標）</button>
        <button data-st="anzen">安全（0.22目標・フライング回避重視）</button>
      </div>
    </div>
    <div class="panel">
      <h2>1マーク戦法</h2>
      <div class="choice-list">
        <button data-tactic="nige">逃げ</button>
        <button data-tactic="makuri">まくり</button>
        <button data-tactic="sashi">差し</button>
        <button data-tactic="makurizashi">まくり差し</button>
      </div>
    </div>
    <button class="primary" id="confirm">この作戦でレースへ</button>
    <p id="strategy-error" role="alert"></p>
  `);

  document.querySelectorAll('[data-approach]').forEach((b) => b.addEventListener('click', () => {
    strategy.approach = (b as HTMLElement).dataset.approach as Approach;
    chosenApproach = true;
    highlight(b);
  }));
  document.querySelectorAll('[data-st]').forEach((b) => b.addEventListener('click', () => {
    strategy.stTarget = (b as HTMLElement).dataset.st as StTarget;
    chosenSt = true;
    highlight(b);
  }));
  document.querySelectorAll('[data-tactic]').forEach((b) => b.addEventListener('click', () => {
    strategy.tactic = (b as HTMLElement).dataset.tactic as FirstTurnTactic;
    chosenTactic = true;
    highlight(b);
  }));
  document.getElementById('confirm')!.addEventListener('click', () => {
    if (!chosenApproach || !chosenSt || !chosenTactic) {
      document.getElementById('strategy-error')!.textContent = '進入意欲・スタート目標・1マーク戦法をすべて選んでください';
      return;
    }
    runRace();
  });
}

function highlight(el: Element) {
  const parent = el.parentElement!;
  parent.querySelectorAll('button').forEach((b) => (b as HTMLElement).style.borderColor = '#3a4758');
  (el as HTMLElement).style.borderColor = '#e8c21a';
}

function runRace() {
  const currentMeet = meet!;
  const racer = state.racer!;
  const { venue, playerLane, motors, racers } = currentMeet;
  const weather = generateWeather(venue);
  const racersForDay = assignLanesForDay(racers, playerLane);
  const motorsForDay = assignLanesForDay(motors, playerLane);
  const entries = buildRaceEntries(racer, playerLane, strategy.approach, strategy.stTarget, strategy.tactic, motorsForDay, racersForDay);
  const result = resolveRace(venue, weather, entries);

  const player = result.entries.find((e) => e.lane === playerLane)!;
  const prize = calcRacePrize(player.finishOrder ?? 6, player.disqualified, currentMeet.grade);
  const suspensionDays = applyRaceResultToCareer(racer, player, prize);
  if (player.capsized === true && Math.random() < 0.20) {
    racer.injuryDaysLeft = 90;
  }
  currentMeet.meetPoints += raceFinishPoints(player);
  currentMeet.meetPrizeTotal += prize.total;
  if (!player.disqualified && player.finishOrder !== undefined) {
    currentMeet.bestFinish = Math.min(currentMeet.bestFinish ?? player.finishOrder, player.finishOrder);
  }

  renderRaceResult(result, prize, suspensionDays);
}

function renderRaceResult(result: RaceResult, prize: ReturnType<typeof calcRacePrize>, suspensionDays: number) {
  const racer = state.racer!;
  const { venue, playerLane } = meet!;
  const player = result.entries.find((e) => e.lane === playerLane)!;
  const sheetRows = result.entries
    .slice()
    .sort((a, b) => a.lane - b.lane)
    .map((e) => {
      const c = LANE_COLORS[e.lane];
      const isPlayer = e.lane === playerLane;
      return `<tr style="${isPlayer ? 'outline:2px solid #e8c21a;' : ''}">
        <td><span class="lane-badge" style="background:${c.bg};color:${c.fg}">${e.lane}</span></td>
        <td>${isPlayer ? '<strong>' + e.racer.name + '（あなた）</strong>' : e.racer.name}</td>
        <td>${gradeLabel(e.motor.grade)}</td>
        <td>${e.course}</td>
        <td>${e.flying ? 'F' : e.lateStart ? 'L' : e.st.toFixed(2)}</td>
        <td>${e.capsized ? '転覆' : e.disqualified ? '失格' : (e.finishOrder ?? '-') + '着'}</td>
      </tr>`;
    }).join('');

  autosave({ kind: 'raceResult', result, prize, suspensionDays });
  render(`
    <h1>${venue.name} - レース結果</h1>
    <div class="big-clock">ST ${player.st >= 0 ? player.st.toFixed(2) : 'F.' + Math.abs(player.st).toFixed(2)}</div>
    <div class="panel"><div class="commentary-log">${result.commentary.join('\n')}</div></div>
    <div class="panel">
      <div class="table-scroll">
        <table class="race-sheet">
          <thead><tr><th>枠</th><th>選手</th><th>モーター</th><th>進入</th><th>ST</th><th>着順</th></tr></thead>
          <tbody>${sheetRows}</tbody>
        </table>
      </div>
    </div>
    <div class="panel">
      <h2>収支</h2>
      <p>着順：${player.disqualified ? (player.capsized ? '転覆・失格' : 'フライング・失格') : player.finishOrder + '着'}</p>
      <p>賞金：${prize.prize.toLocaleString()}円　完走手当：${prize.allowance.toLocaleString()}円　合計：${prize.total.toLocaleString()}円</p>
      <p>生涯獲得賞金：${racer.totalPrizeMoney.toLocaleString()}円</p>
      <p>人気度：${racer.popularity}</p>
      ${suspensionDays > 0 ? `<p>フライング確定。謹慎${suspensionDays}日（累積${racer.flyingCount}回目）</p>` : ''}
    </div>
    <button class="primary" id="next-race">次のレースへ</button>
  `);

  document.getElementById('next-race')!.addEventListener('click', () => {
    if (racer.careerStarts % 10 === 0) {
      renderClassReview(reviewClass(racer));
    } else {
      checkTaxReport();
    }
  });
}

function renderClassReview({ oldClass, newClass, avgPoints, accidentRate, reason }: ReturnType<typeof reviewClass>) {
  autosave({ kind: 'classReview', review: { oldClass, newClass, avgPoints, accidentRate, reason } });
  render(`
    <h1>第${state.racer!.careerStarts / 10}回 級別審査</h1>
    <div class="panel">
      <p>平均得点：${avgPoints.toFixed(2)}点</p>
      <p>事故率：${(accidentRate * 100).toFixed(2)}%</p>
      <p>結果：${reason}（${oldClass} → ${newClass}）</p>
      ${reason === '昇級' ? '<p class="class-promotion">おめでとうございます！</p>' : ''}
      ${reason === '降級' ? '<p class="class-demotion">次の審査までに成績を立て直しましょう。</p>' : ''}
      <button class="primary" id="review-next">次へ</button>
    </div>
  `);
  document.getElementById('review-next')!.addEventListener('click', checkTaxReport);
}

function checkTaxReport() {
  const racer = state.racer!;
  if (racer.careerStarts % 12 === 0) {
    const { annualIncome, tax, afterTax } = settleTax(racer);
    renderTaxReport(annualIncome, tax, afterTax);
  } else {
    checkSuspension();
  }
}

function renderTaxReport(annualIncome: number, tax: number, afterTax: number) {
  const racer = state.racer!;
  const mustRetire = racer.age >= MANDATORY_RETIREMENT_AGE;
  autosave({ kind: 'taxReport', annualIncome, tax, afterTax });
  render(`
    <h1>確定申告</h1>
    <div class="panel">
      <p>年間賞金：${annualIncome.toLocaleString()}円</p>
      <p>税額：${tax.toLocaleString()}円</p>
      <p>手取り：${afterTax.toLocaleString()}円</p>
      <p>年齢：${racer.age}歳</p>
      ${mustRetire ? '<p>今節の最終レースを引退試合として、現役生活を終えます。</p>' : ''}
      <button class="primary" id="tax-next">次へ</button>
    </div>
  `);
  document.getElementById('tax-next')!.addEventListener('click', () => {
    if (mustRetire) {
      meet!.isFinalMeet = true;
    }
    checkSuspension();
  });
}

function checkSuspension() {
  const currentMeet = meet!;
  const racer = state.racer!;
  const meetCompleted = currentMeet.meetDay >= MEET_LENGTH;
  // 大怪我からの復帰時にもこの関数を通るため、支給済みの収入は再加算しない。
  if (meetCompleted && currentMeet.sponsorIncome === 0) {
    currentMeet.sponsorIncome = calcSponsorIncome(racer.popularity);
    racer.totalPrizeMoney += currentMeet.sponsorIncome;
    racer.annualPrizeMoney += currentMeet.sponsorIncome;
  }

  if (currentMeet.isFinalMeet && meetCompleted) {
    finishCareer('定年による引退');
  } else if (!currentMeet.isFinalMeet && racer.suspensionDaysLeft > 0) {
    renderSuspension();
  } else if (!currentMeet.isFinalMeet && racer.injuryDaysLeft > 0) {
    renderInjury();
  } else if (racer.leaveDaysLeft > 0) {
    renderMaternityLeave();
  } else if (meetCompleted) {
    renderMeetSummary();
  } else {
    currentMeet.meetDay += 1;
    currentMeet.playerLane = currentMeet.laneSchedule[currentMeet.meetDay - 1];
    renderStrategyChoice();
  }
}

function renderMeetSummary() {
  const currentMeet = meet!;
  autosave({ kind: 'meetSummary' });
  render(`
    <h1>${meetGradeBadge(true)}節間成績</h1>
    <div class="panel">
      <h2>${currentMeet.venue.name} 開催成績</h2>
      <p>節間得点：${currentMeet.meetPoints}点</p>
      <p>節間獲得賞金：${currentMeet.meetPrizeTotal.toLocaleString()}円</p>
      <p>スポンサー収入：${currentMeet.sponsorIncome.toLocaleString()}円（人気度${state.racer!.popularity}）</p>
      <p>節間最高着順：${currentMeet.bestFinish === undefined ? '記録なし' : `${currentMeet.bestFinish}着`}</p>
      <button class="primary" id="meet-next">次へ</button>
    </div>
  `);
  document.getElementById('meet-next')!.addEventListener('click', () => renderOffPeriod(currentMeet.venue));
}

function renderOffPeriod(previousVenue: Venue) {
  const racer = state.racer!;
  const event = pickEventForTurn('offPeriod', state.meetNumber, racer);
  if (event) {
    renderOffPeriodEvent(event, racer, previousVenue);
  } else {
    renderOffPeriodSummary(previousVenue);
  }
}

function renderOffPeriodEvent(event: EventDef, racer: Racer, previousVenue: Venue) {
  autosave({ kind: 'offPeriodEvent', eventId: event.id });
  render(`
    <h1>オフ期間</h1>
    <div class="panel">
      <h2>${event.title}</h2>
      <p>${event.description.replaceAll('{rivalName}', racer.rivalName)}</p>
      <div class="choice-list">
        ${event.choices.map((choice, index) => `<button data-choice="${index}">${choice.text.replaceAll('{rivalName}', racer.rivalName)}</button>`).join('')}
      </div>
      <button id="retire">引退を考える</button>
    </div>
  `);
  document.querySelectorAll<HTMLButtonElement>('[data-choice]').forEach((button) => {
    button.addEventListener('click', () => {
      const choice = event.choices[Number(button.dataset.choice)];
      const outcome = applyChoice(racer, { ...choice, text: button.textContent! });
      if (outcome.gameOver) {
        renderGameOver(outcome.reason ?? '現役続行不能', outcome.log);
      } else {
        renderOffPeriodSummary(previousVenue, outcome.log);
      }
    });
  });
  document.getElementById('retire')!.addEventListener('click', () => renderRetireConfirm(() => renderOffPeriodEvent(event, racer, previousVenue)));
}

function renderOffPeriodSummary(previousVenue: Venue, log: string[] = []) {
  autosave({ kind: 'offPeriod', log });
  render(`
    <h1>オフ期間</h1>
    <div class="panel">
      ${log.length ? `<div class="commentary-log">${log.join('\n')}</div>` : ''}
      <p>次の開催まであと${OFF_PERIOD_DAYS}日</p>
      <button class="primary" id="off-next">次の節へ</button>
      <button id="retire">引退を考える</button>
    </div>
  `);
  document.getElementById('off-next')!.addEventListener('click', () => renderPreRaceDay(previousVenue));
  document.getElementById('retire')!.addEventListener('click', () => renderRetireConfirm(() => renderOffPeriodSummary(previousVenue, log)));
}

function renderRetireConfirm(returnToPreviousScreen: () => void) {
  const racer = state.racer!;
  render(`
    <h1>引退を考える</h1>
    <div class="panel">
      <p>本当に引退しますか？</p>
      <p>今の通算成績：${racer.class}級・通算${racer.careerStarts}走・通算賞金${racer.totalPrizeMoney.toLocaleString()}円</p>
      <button class="primary" id="retire-confirm">引退する</button>
      <button id="retire-cancel">まだ続ける</button>
    </div>
  `);
  document.getElementById('retire-confirm')!.addEventListener('click', () => finishCareer('任意引退'));
  document.getElementById('retire-cancel')!.addEventListener('click', returnToPreviousScreen);
}

function finishCareer(reason: string) {
  const racer = state.racer!;
  racer.retired = true;
  racer.retiredReason = reason;
  clearSave();
  renderEnding(decideEnding(racer), racer);
}

function renderEnding(ending: ReturnType<typeof decideEnding>, racer: Racer) {
  render(`
    <h1>${ending.title}</h1>
    <div class="panel">
      <h2>最終成績</h2>
      <p>級：${racer.class}級</p>
      <p>通算勝点：${racer.careerPoints}点</p>
      <p>通算賞金：${racer.totalPrizeMoney.toLocaleString()}円</p>
      <p>通算走数：${racer.careerStarts}走</p>
      <p>事故率：${(racer.careerAccidentRate * 100).toFixed(2)}%</p>
      <p>フライング回数：${racer.flyingCount}回</p>
      <p>年齢：${racer.age}歳</p>
      ${ending.comment ? `<p>${ending.comment}</p>` : ''}
      ${ending.legacyComment ? `<p>${ending.legacyComment}</p>` : ''}
      ${ending.popularityComment ? `<p>${ending.popularityComment}</p>` : ''}
    </div>
    <button class="primary" id="retry">もう一度、養成所から始める</button>
  `);
  document.getElementById('retry')!.addEventListener('click', restartCareer);
}

function renderSuspension() {
  const racer = state.racer!;
  autosave({ kind: 'suspension' });
  render(`
    <h1>謹慎期間中：残り${racer.suspensionDaysLeft}日</h1>
    <button class="primary" id="suspension-next">7日進める</button>
  `);
  document.getElementById('suspension-next')!.addEventListener('click', () => {
    racer.suspensionDaysLeft = Math.max(0, racer.suspensionDaysLeft - 7);
    if (racer.suspensionDaysLeft > 0) {
      renderSuspension();
    } else if (racer.injuryDaysLeft > 0) {
      checkSuspension();
    } else {
      renderPreRaceDay(meet!.venue);
    }
  });
}

function renderInjury() {
  const racer = state.racer!;
  autosave({ kind: 'injury' });
  render(`
    <h1>大怪我で長期離脱中：残り${racer.injuryDaysLeft}日</h1>
    <button class="primary" id="injury-next">7日進める</button>
  `);
  document.getElementById('injury-next')!.addEventListener('click', () => {
    racer.injuryDaysLeft = Math.max(0, racer.injuryDaysLeft - 7);
    if (racer.injuryDaysLeft > 0) {
      renderInjury();
    } else {
      racer.stamina = Math.max(0, racer.stamina - 15);
      racer.technique = Math.max(0, racer.technique - 5);
      checkSuspension();
    }
  });
}

function renderMaternityLeave() {
  const racer = state.racer!;
  autosave({ kind: 'maternityLeave' });
  render(`
    <h1>出産・育児中：残り${racer.leaveDaysLeft}日</h1>
    <button class="primary" id="leave-next">7日進める</button>
  `);
  document.getElementById('leave-next')!.addEventListener('click', () => {
    racer.leaveDaysLeft = Math.max(0, racer.leaveDaysLeft - 7);
    if (racer.leaveDaysLeft > 0) {
      renderMaternityLeave();
    } else {
      racer.stamina = Math.max(0, racer.stamina - 10);
      racer.mental = Math.min(100, racer.mental + 15);
      renderPreRaceDay(meet?.venue);
    }
  });
}

function renderGameOver(reason: string, log: string[] = []) {
  clearSave();
  render(`
    <h1>GAME OVER</h1>
    <div class="panel gameover">
      <p>${state.racer?.name ?? '選手'} の挑戦はここで終わった。</p>
      <p><strong>理由：${reason}</strong></p>
      ${log.length ? `<div class="commentary-log">${log.join('\n')}</div>` : ''}
    </div>
    <button class="primary" id="retry">もう一度、養成所から始める</button>
  `);
  document.getElementById('retry')!.addEventListener('click', restartCareer);
}

function restartCareer() {
  clearSave();
  meet = null;
  state.racer = null;
  state.month = 1;
  state.meetNumber = 0;
  state.pendingEvent = null;
  strategy = { approach: 'wakunari', stTarget: 'hyojun', tactic: 'nige' };
  renderCharacterCreation();
}

function bootstrap() {
  const saved = loadGame();
  if (!saved) {
    renderCharacterCreation();
    return;
  }

  const { screen } = saved;
  const event = 'eventId' in screen ? findEventById(screen.eventId) : undefined;
  if ((screen.kind === 'eventChoice' && event?.phase !== 'training')
    || (screen.kind === 'proEvent' && event?.phase !== 'pro' && event?.phase !== 'veteran')
    || (screen.kind === 'offPeriodEvent' && event?.phase !== 'offPeriod')) {
    renderCharacterCreation();
    return;
  }

  state.racer = saved.racer;
  state.month = saved.month;
  state.meetNumber = saved.meetNumber;
  strategy = saved.strategy;
  meet = saved.meet;
  if (meet) meet.racers[0] = saved.racer;

  switch (screen.kind) {
    case 'trainingMonth': renderTrainingMonth(); break;
    case 'eventChoice':
      state.pendingEvent = event!;
      renderEventChoice(screen.precedingLog);
      break;
    case 'advanceMonth': advanceMonth(screen.log); break;
    case 'graduation': renderGraduation(); break;
    case 'proEvent': renderProEvent(event!, saved.racer); break;
    case 'meetDraw': renderMeetDraw(); break;
    case 'strategyChoice': renderStrategyChoice(); break;
    case 'raceResult': renderRaceResult(screen.result, screen.prize, screen.suspensionDays); break;
    case 'classReview': renderClassReview(screen.review); break;
    case 'taxReport': renderTaxReport(screen.annualIncome, screen.tax, screen.afterTax); break;
    case 'meetSummary': renderMeetSummary(); break;
    case 'offPeriodEvent': renderOffPeriodEvent(event!, saved.racer, meet!.venue); break;
    case 'offPeriod': renderOffPeriodSummary(meet!.venue, screen.log); break;
    case 'suspension': renderSuspension(); break;
    case 'injury': renderInjury(); break;
    case 'maternityLeave': renderMaternityLeave(); break;
  }
}

bootstrap();
