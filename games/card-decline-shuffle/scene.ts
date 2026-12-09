import { pageAudio } from './audio';

export interface SceneView {
  phase: 'waiting' | 'betting' | 'running' | 'crashed';
  currentX100: number;
  elapsed: number;
  crashAge: number;
  stake: number | null;
  cashoutX100: number | null;
  payout: number | null;
}

export interface Scene {
  draw(ctx: CanvasRenderingContext2D, view: SceneView, now: number): void;
  dispose?(): void;
}

const COLOURS = {
  bgFloor: '#1e2430',
  bgWall: '#2d3748',
  counter: '#3f4e65',
  counterTop: '#55657e',
  conveyor: '#1a202c',
  accent: '#38bdf8',
  crashed: '#ef4444',
  cashedOut: '#22c55e',
  gold: '#fbbf24',
  text: '#f8fafc',
  muted: '#94a3b8',
  cardColors: ['#3b82f6', '#ec4899', '#eab308', '#8b5cf6', '#10b981', '#f97316'],
};

const MILESTONES: [x100: number, caption: string][] = [
  [120, 'First card chip fails read attempt'],
  [150, 'Switching to cracked secondary debit card'],
  [200, 'Person behind takes a loud deep breath'],
  [250, 'App opened to frantically transfer funds'],
  [300, 'Store rewards credit card inserted slowly'],
  [500, 'Cashier reaches under counter for register key'],
  [1000, 'Line extends past the candy and soda aisle'],
  [10000, 'Card wiped vigorously on pant leg denim'],
  [100000, 'Emergency travel card makes contact with terminal'],
  [1000000, 'Approved payment clears with golden sparkle fanfare'],
];

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function stakeLine(view: SceneView): [text: string, colour: string] {
  const crashed = view.phase === 'crashed';
  if (view.cashoutX100 !== null) {
    return [`Approved at ${formatX(view.cashoutX100)} · Receipt printed!`, COLOURS.cashedOut];
  }
  if (view.stake === null) {
    return [crashed ? 'Terminal locked · no credits lost' : 'Watching the register queue', COLOURS.muted];
  }
  if (crashed) {
    return [`Declined! Manager called · ${credits(view.stake)} seized`, COLOURS.crashed];
  }
  return [`Tapping card · ${credits(view.stake)} riding`, COLOURS.accent];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'eurodance', crash: 'static' });

  let prevPhase: SceneView['phase'] | null = null;
  let prevCashout: number | null = null;
  let prevMilestone = 0;
  let prevTapBeat = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const cashed = view.cashoutX100 !== null;
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(view.currentX100 / 100) / 3);

    audio.update(view.phase, tension);

    const milestoneIndex = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;
    const tapRate = 220 - tension * 120; // taps speed up with tension
    const tapCycle = (view.elapsed / tapRate) % 1;
    const tapBeat = Math.floor(view.elapsed / tapRate);

    // Audio cues
    if (prevPhase !== null && running && cashed && prevCashout === null) {
      audio.cashout();
      audio.fx('bell', 0.9);
      audio.fx('cheer', 0.7);
    }
    if (crashed && prevPhase !== 'crashed') {
      audio.crash('static', prevPhase === null || view.crashAge > 1500);
      audio.fx('buzz', 1.0);
      audio.fx('gasp', 0.8);
    }
    if (running && prevPhase === 'running') {
      if (milestoneIndex > prevMilestone) {
        audio.milestone(milestoneIndex);
        audio.fx('notify', 0.7);
      }
      if (tapBeat > prevTapBeat && !cashed) {
        audio.fx(tapBeat % 2 === 0 ? 'beep' : 'click', 0.45 + tension * 0.45);
      }
    }

    prevPhase = view.phase;
    prevCashout = view.cashoutX100;
    prevMilestone = milestoneIndex;
    prevTapBeat = tapBeat;

    const crashSec = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 14 * clamp01(1 - crashSec / 0.5) ** 2 : 0;
    const shakeX = shake * Math.sin(crashSec * 85);
    const shakeY = shake * Math.cos(crashSec * 73);

    ctx.save();
    ctx.translate(shakeX, shakeY);

    // 1. Supermarket Checkout Background
    ctx.fillStyle = COLOURS.bgWall;
    ctx.fillRect(0, 0, 960, 360);
    ctx.fillStyle = COLOURS.bgFloor;
    ctx.fillRect(0, 360, 960, 180);

    // Floor tiles
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 2;
    for (let x = 0; x < 960; x += 60) {
      ctx.beginPath();
      ctx.moveTo(x, 360);
      ctx.lineTo(x - 120, 540);
      ctx.stroke();
    }
    for (let y = 360; y < 540; y += 45) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(960, y);
      ctx.stroke();
    }

    // Checkout Lane Sign (#04)
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(70, 20, 140, 54);
    ctx.fillStyle = '#38bdf8';
    ctx.font = '900 28px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('LANE 04', 140, 52);
    ctx.fillStyle = crashed ? '#ef4444' : cashed ? '#22c55e' : '#f59e0b';
    ctx.beginPath();
    ctx.arc(195, 46, 7, 0, Math.PI * 2);
    ctx.fill();

    // 2. Line of Impatient Shoppers in Background (escalating with tension/depth)
    const queueCount = 1 + Math.min(5, Math.floor(depth * 5) + Math.floor(tension * 3));
    for (let i = queueCount; i >= 1; i--) {
      const qx = 640 + i * 55;
      const qy = 300;
      const footTap = running ? Math.sin((view.elapsed / 160) + i) * 4 : 0;
      // Head
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.arc(qx, qy - 40, 16, 0, Math.PI * 2);
      ctx.fill();
      // Body
      ctx.fillStyle = i % 2 === 0 ? '#475569' : '#334155';
      ctx.fillRect(qx - 14, qy - 20, 28, 65);
      // Crossed arms / purse
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(qx - 18, qy - 8, 36, 12);
      // Tapping foot
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(qx - 8, qy + 45 + footTap, 18, 8);

      // Mutters & sigh bubbles
      if (running && (tapBeat + i) % 7 === 0 && tension > 0.3) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.beginPath();
        ctx.roundRect(qx - 40, qy - 75, 70, 22, 6);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.font = '700 11px system-ui';
        ctx.fillText(i === 1 ? 'Hurry up!!' : '*SIGH*', qx - 5, qy - 60);
      }
    }

    // 3. Checkout Counter & Conveyor Belt
    ctx.fillStyle = COLOURS.counter;
    ctx.fillRect(60, 310, 560, 180);
    ctx.fillStyle = COLOURS.counterTop;
    ctx.fillRect(50, 296, 580, 20);

    // Conveyor belt with divider
    ctx.fillStyle = COLOURS.conveyor;
    ctx.fillRect(70, 302, 280, 10);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(200, 298, 14, 16); // NEXT ORDER bar

    // Cashier (Bored / Annoyed)
    const cashierX = 170;
    const cashierY = 250;
    // Cashier Head
    ctx.fillStyle = '#fed7aa';
    ctx.beginPath();
    ctx.arc(cashierX, cashierY, 24, 0, Math.PI * 2);
    ctx.fill();
    // Cashier Cap
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(cashierX - 25, cashierY - 26, 50, 12);
    // Cashier Blank Eyes
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(cashierX + 2, cashierY - 5, 8, 3);
    ctx.fillRect(cashierX + 16, cashierY - 5, 8, 3);
    // Uniform
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(cashierX - 28, cashierY + 24, 56, 50);

    // Manager Intercom on Counter
    if (crashed) {
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(230, 280, 10 + Math.sin(now * 0.02) * 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = '900 10px sans-serif';
      ctx.fillText('MANAGER!', 230, 260);
    }

    // 4. POS Terminal on Stand
    const termX = 390;
    const termY = 250;
    // Stand pole
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(termX + 32, termY + 45, 12, 35);
    // Terminal body
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.roundRect(termX, termY - 20, 76, 75, 8);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#64748b';
    ctx.stroke();

    // Terminal Screen
    let screenBg = '#0369a1';
    let screenMsg = 'INSERT / TAP';
    if (cashed) {
      screenBg = '#15803d';
      screenMsg = 'APPROVED!';
    } else if (crashed) {
      screenBg = '#b91c1c';
      screenMsg = 'DECLINED!!';
    } else if (running) {
      const isRedBlink = Math.sin(view.elapsed * 0.015) > 0;
      screenBg = isRedBlink ? '#991b1b' : '#0369a1';
      screenMsg = isRedBlink ? 'READ ERROR' : 'TRYING CHIP';
    }
    ctx.fillStyle = screenBg;
    ctx.fillRect(termX + 8, termY - 12, 60, 36);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 8px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(screenMsg, termX + 38, termY + 10);

    // Keypad on terminal
    ctx.fillStyle = '#0f172a';
    for (let kr = 0; kr < 3; kr++) {
      for (let kc = 0; kc < 3; kc++) {
        ctx.fillRect(termX + 16 + kc * 16, termY + 28 + kr * 6, 10, 4);
      }
    }

    // 5. Relieved / Escaped Receipt Roll or Crash Strobe
    if (cashed) {
      // Spewing green approved paper receipt
      const receiptLen = Math.min(80, (view.elapsed % 1000) * 0.12 + 40);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(termX + 18, termY - 14 - receiptLen, 40, receiptLen);
      ctx.fillStyle = '#15803d';
      ctx.font = '900 9px monospace';
      ctx.fillText('*** PAID ***', termX + 38, termY - 20);
      ctx.fillText(`X ${formatX(view.cashoutX100 ?? 100)}`, termX + 38, termY - 32);

      // Golden sparkle fanfare
      for (let s = 0; s < 12; s++) {
        const sa = s * (Math.PI / 6) + now * 0.003;
        const sr = 60 + Math.sin(s * 2 + now * 0.01) * 20;
        ctx.fillStyle = COLOURS.gold;
        ctx.beginPath();
        ctx.arc(termX + 38 + Math.cos(sa) * sr, termY + 10 + Math.sin(sa) * sr, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 6. Protagonist: Flustered Customer Desperately Tapping Cards
    const proX = 540;
    const proY = 240;
    const cardCycleIndex = Math.floor(view.elapsed / 320) % COLOURS.cardColors.length;
    const activeCardColor = COLOURS.cardColors[cardCycleIndex] ?? '#3b82f6';

    // Body shaking with tension
    const nervousJitter = running ? Math.sin(view.elapsed * 0.08) * (2 + tension * 4) : 0;
    const armX = termX + 45 + (running && !cashed ? Math.sin(tapCycle * Math.PI * 2) * 20 : 15);
    const armY = termY + (running && !cashed ? Math.cos(tapCycle * Math.PI * 2) * 12 : 25);

    // Customer Body
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(proX - 25 + nervousJitter, proY + 35, 55, 110);

    // Customer Head
    ctx.fillStyle = cashed ? '#fed7aa' : crashed ? '#fca5a5' : '#fed7aa';
    ctx.beginPath();
    ctx.arc(proX + nervousJitter, proY, 28, 0, Math.PI * 2);
    ctx.fill();

    // Hair
    ctx.fillStyle = '#451a03';
    ctx.beginPath();
    ctx.arc(proX + nervousJitter, proY - 10, 29, Math.PI, Math.PI * 2);
    ctx.fill();

    // Face / Expression
    if (cashed) {
      // Big happy relieved grin
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(proX - 8 + nervousJitter, proY - 2, 7, 0.2, Math.PI - 0.2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(proX + 8 + nervousJitter, proY - 2, 7, 0.2, Math.PI - 0.2);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(proX + nervousJitter, proY + 12, 12, 0, Math.PI);
      ctx.fill();
    } else if (crashed) {
      // Deadpan despair
      ctx.fillStyle = '#0f172a';
      ctx.font = '900 16px monospace';
      ctx.fillText('X', proX - 8 + nervousJitter, proY);
      ctx.fillText('X', proX + 10 + nervousJitter, proY);
      ctx.beginPath();
      ctx.arc(proX + nervousJitter, proY + 18, 10, Math.PI, 0);
      ctx.stroke();
    } else {
      // Wide nervous sweating eyes
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(proX - 10 + nervousJitter, proY - 2, 8, 0, Math.PI * 2);
      ctx.arc(proX + 8 + nervousJitter, proY - 2, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(proX - 10 + nervousJitter, proY - 2, 3, 0, Math.PI * 2);
      ctx.arc(proX + 8 + nervousJitter, proY - 2, 3, 0, Math.PI * 2);
      ctx.fill();
      // Wavy mouth
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(proX - 10 + nervousJitter, proY + 15);
      ctx.quadraticCurveTo(proX + nervousJitter, proY + 10 + Math.sin(view.elapsed * 0.03) * 4, proX + 12 + nervousJitter, proY + 15);
      ctx.stroke();

      // Beads of sweat flying!
      const sweatDrops = Math.floor(tension * 5) + 1;
      ctx.fillStyle = '#38bdf8';
      for (let s = 0; s < sweatDrops; s++) {
        const swX = proX - 25 - s * 14 + nervousJitter;
        const swY = proY - 10 + ((view.elapsed * 0.15 + s * 25) % 60);
        ctx.beginPath();
        ctx.arc(swX, swY, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Arm reaching to terminal holding plastic card
    ctx.strokeStyle = '#fed7aa';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(proX - 15 + nervousJitter, proY + 45);
    ctx.lineTo(armX, armY);
    ctx.stroke();

    // The Tapped Plastic Card
    ctx.save();
    ctx.translate(armX, armY);
    ctx.rotate(running && !cashed ? -0.2 + Math.sin(tapCycle * Math.PI * 2) * 0.3 : 0);
    ctx.fillStyle = activeCardColor;
    ctx.beginPath();
    ctx.roundRect(-22, -14, 44, 28, 4);
    ctx.fill();
    // Golden chip
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(-14, -6, 9, 7);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.strokeRect(-22, -14, 44, 28);
    ctx.restore();

    // Fan of other backup cards in left hand
    ctx.save();
    ctx.translate(proX + 30 + nervousJitter, proY + 60);
    for (let c = 0; c < 4; c++) {
      ctx.rotate(0.2);
      ctx.fillStyle = COLOURS.cardColors[c % COLOURS.cardColors.length] ?? '#ec4899';
      ctx.fillRect(0, -10, 28, 18);
    }
    ctx.restore();

    // Phone zero balance ping notification popup
    if (running && tension > 0.4) {
      const notifyAlpha = 0.7 + 0.3 * Math.sin(view.elapsed * 0.01);
      ctx.fillStyle = `rgba(15, 23, 42, ${notifyAlpha})`;
      ctx.beginPath();
      ctx.roundRect(proX + 45, proY - 80, 150, 42, 8);
      ctx.fill();
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#ef4444';
      ctx.font = '800 10px monospace';
      ctx.textAlign = 'left';
      ctx.fillText('BANK ALERT: $0.00', proX + 54, proY - 62);
      ctx.fillStyle = '#f8fafc';
      ctx.font = '600 9px system-ui';
      ctx.fillText('Transfer failed: No Funds', proX + 54, proY - 48);
    }

    // 7. HUD & Multiplier Readout
    ctx.textAlign = 'center';
    ctx.fillStyle = COLOURS.text;
    ctx.font = '800 24px system-ui, sans-serif';
    ctx.fillText('CARD DECLINE SHUFFLE', 480, 36);

    const multColor = cashed ? COLOURS.cashedOut : crashed ? COLOURS.crashed : COLOURS.text;
    ctx.fillStyle = multColor;
    const multPop = running ? 1 + tension * 0.12 : 1;
    ctx.font = `900 ${Math.floor(76 * multPop)}px monospace`;
    ctx.fillText(formatX(view.currentX100), 480, 114);

    // Milestone / Action Caption
    const milestoneItem = running ? MILESTONES[milestoneIndex - 1] : undefined;
    const bannerText = milestoneItem
      ? milestoneItem[1]
      : crashed
      ? 'TERMINAL LOCKED: CALLING STORE MANAGER'
      : cashed
      ? 'CARD APPROVED: GRAB YOUR RECEIPT!'
      : 'TAP CARD TO START CHECKOUT';

    ctx.fillStyle = cashed ? COLOURS.cashedOut : crashed ? COLOURS.crashed : COLOURS.gold;
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.fillText(bannerText, 480, 160);

    // Stake / Player Line
    const [lineText, lineCol] = stakeLine(view);
    ctx.fillStyle = lineCol;
    ctx.font = '600 18px system-ui, sans-serif';
    ctx.fillText(lineText, 480, 508);

    ctx.restore();
  }

  return { draw };
}
