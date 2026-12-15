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
  bgDark: '#0a0e17',
  wallTop: '#111827',
  wallBottom: '#1e293b',
  desk: '#334155',
  deskTop: '#475569',
  screenGlow: '#06b6d4',
  gelBg: '#0f2942',
  gelBand: '#38bdf8',
  stampRed: '#ef4444',
  stampBorder: '#dc2626',
  grantGreen: '#22c55e',
  paper: '#f8fafc',
  amber: '#f59e0b',
  muted: '#94a3b8',
};

const MILESTONES: [x100: number, caption: string][] = [
  [120, 'Duplicate control group pasted twice'],
  [150, 'P-value manually typed to 0.049'],
  [200, 'Inverted gel electrophoresis image uploaded'],
  [250, 'Fake co-author from Oxford added'],
  [300, 'Reviewer 2 compliments methodology'],
  [500, 'AI scanner starts high-resolution check'],
  [1000, 'Front page publication in Nature pending'],
  [10000, 'Nobel committee calls private cellphone'],
  [100000, 'Tenure committee approves marble statue'],
  [1000000, 'Universe declared mathematically forged'],
];

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const popFont = (weight: number, size: number, pop: number) =>
  `${weight} ${size * (1 + 0.25 * pop * pop)}px "Courier New", monospace, sans-serif`;

function stakeLine(view: SceneView): [text: string, colour: string] {
  const crashed = view.phase === 'crashed';
  if (view.cashoutX100 !== null) {
    return [`Grant Approved at ${formatX(view.cashoutX100)} · Escaped on rolling chair!`, COLOURS.grantGreen];
  }
  if (view.stake === null) {
    return [crashed ? 'Paper retracted · Spectator safe' : 'Observing peer review · No grant staked', COLOURS.muted];
  }
  if (crashed) {
    return [`Grant revoked! ${credits(view.stake)} lost to misconduct fine`, COLOURS.stampRed];
  }
  return [`Paper Submitted · ${credits(view.stake)} grant funding riding`, COLOURS.screenGlow];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'chiptune', crash: 'slam' });

  let previousPhase: SceneView['phase'] | null = null;
  let previousCashout: number | null = null;
  let previousMilestone = 0;
  let lastClickBeat = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, _now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const cashedOut = view.cashoutX100 !== null;
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(view.currentX100 / 100) / 3);

    audio.update(view.phase, tension);
    const milestoneIndex = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;

    // Fast frantic typing sound ticks
    const typingBeat = Math.floor(view.elapsed / (160 - 90 * tension));
    if (running && !cashedOut && typingBeat > lastClickBeat) {
      audio.fx('click', 0.25 + 0.45 * tension);
      lastClickBeat = typingBeat;
    }

    if (previousPhase !== null && running && cashedOut && previousCashout === null) {
      audio.cashout();
      audio.fx('door', 0.9);
    }
    if (crashed && previousPhase !== 'crashed') {
      audio.crash('slam', previousPhase === null || view.crashAge > 1500);
      audio.fx('shatter', 0.9);
    }
    if (running && previousPhase === 'running' && milestoneIndex > previousMilestone) {
      audio.milestone(milestoneIndex);
      audio.fx('notify', 0.8);
    }

    previousPhase = view.phase;
    previousCashout = view.cashoutX100;
    previousMilestone = milestoneIndex;

    const crashSec = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 18 * clamp01(1 - crashSec / 0.7) ** 2 : running ? tension * 3 * Math.sin(view.elapsed * 0.05) : 0;
    const shakeX = shake * Math.sin(crashSec * 60 + view.elapsed * 0.04);
    const shakeY = shake * Math.cos(crashSec * 45 + view.elapsed * 0.03);

    ctx.save();
    ctx.translate(shakeX, shakeY);

    // 1. Background Lab & Ambient Glow
    const bgGrad = ctx.createLinearGradient(0, 0, 0, 540);
    bgGrad.addColorStop(0, crashed ? '#240a0e' : COLOURS.wallTop);
    bgGrad.addColorStop(0.7, crashed ? '#140608' : COLOURS.wallBottom);
    bgGrad.addColorStop(1, COLOURS.bgDark);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 960, 540);

    // Lab tile floor
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 420, 960, 120);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    for (let x = 0; x < 960; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 420);
      ctx.lineTo(x, 540);
      ctx.stroke();
    }

    // AI Peer Review Audit Progress Bar (Top banner)
    const scanProgress = clamp01(view.currentX100 / 1000);
    ctx.fillStyle = '#090d16';
    ctx.fillRect(160, 14, 640, 26);
    ctx.strokeStyle = crashed ? COLOURS.stampRed : '#334155';
    ctx.lineWidth = 2;
    ctx.strokeRect(160, 14, 640, 26);

    const barGrad = ctx.createLinearGradient(162, 0, 800, 0);
    barGrad.addColorStop(0, '#0284c7');
    barGrad.addColorStop(0.6, '#eab308');
    barGrad.addColorStop(1, '#ef4444');
    ctx.fillStyle = barGrad;
    ctx.fillRect(162, 16, 636 * (running || crashed ? scanProgress : 0.08), 22);

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 12px "Courier New", monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`AI AUDIT INTEGRITY CHECK: ${Math.min(99.9, scanProgress * 100).toFixed(1)}% SCANNED`, 172, 31);
    ctx.textAlign = 'right';
    ctx.fillText(`CITATIONS: ${Math.floor(view.currentX100 * 12.4).toLocaleString()}`, 790, 31);

    // Red scanline sweeping across the room
    if (running && !cashedOut) {
      const scanY = 60 + ((view.elapsed * 0.18) % 360);
      const laser = ctx.createLinearGradient(0, scanY - 12, 0, scanY + 12);
      laser.addColorStop(0, 'rgba(239, 68, 68, 0)');
      laser.addColorStop(0.5, `rgba(239, 68, 68, ${0.35 + 0.45 * tension})`);
      laser.addColorStop(1, 'rgba(239, 68, 68, 0)');
      ctx.fillStyle = laser;
      ctx.fillRect(80, scanY - 12, 800, 24);
    }

    // Nobel envelopes piling up on desk right
    const pileCount = Math.min(8, Math.floor(depth * 9));
    for (let i = 0; i < pileCount; i++) {
      ctx.save();
      ctx.translate(620 + (i % 3) * 12, 395 - i * 9);
      ctx.rotate(((i % 2 === 0 ? 1 : -1) * i * 3 * Math.PI) / 180);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(-22, -14, 44, 28);
      ctx.strokeStyle = '#ca8a04';
      ctx.strokeRect(-22, -14, 44, 28);
      ctx.fillStyle = '#eab308';
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Main Protagonist & Desk Section
    const deskX = 480;
    const deskY = 410;
    const panicBob = running ? Math.sin(view.elapsed * 0.02) * (2 + 4 * tension) : 0;
    const escapeOffset = cashedOut ? Math.min(600, (view.elapsed % 4000) * 0.7) : 0;

    ctx.save();
    if (cashedOut) {
      // Zooming away right on office chair!
      ctx.translate(escapeOffset, 0);
    }

    if (!crashed || crashSec > 0.4) {
      // Chair base & back
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.roundRect(deskX - 125, deskY - 95 + panicBob, 50, 70, 8);
      ctx.fill();

      // Professor Body (Lab coat)
      ctx.fillStyle = '#f1f5f9';
      ctx.beginPath();
      ctx.roundRect(deskX - 118, deskY - 55 + panicBob, 46, 55, 6);
      ctx.fill();
      // Collar / Tie
      ctx.fillStyle = '#0284c7';
      ctx.beginPath();
      ctx.moveTo(deskX - 98, deskY - 55 + panicBob);
      ctx.lineTo(deskX - 92, deskY - 30 + panicBob);
      ctx.lineTo(deskX - 95, deskY - 20 + panicBob);
      ctx.lineTo(deskX - 101, deskY - 30 + panicBob);
      ctx.closePath();
      ctx.fill();

      // Head & Mad Hair
      ctx.fillStyle = '#fcd34d';
      ctx.beginPath();
      ctx.arc(deskX - 95, deskY - 78 + panicBob, 18, 0, Math.PI * 2);
      ctx.fill();

      // Wild Hair
      ctx.fillStyle = '#e2e8f0';
      for (let angle = Math.PI * 0.8; angle <= Math.PI * 2.1; angle += 0.28) {
        const hairLen = 22 + Math.sin(angle * 7 + view.elapsed * 0.01) * 5;
        const hx = deskX - 95 + Math.cos(angle) * hairLen;
        const hy = deskY - 78 + panicBob + Math.sin(angle) * hairLen;
        ctx.beginPath();
        ctx.arc(hx, hy, 6, 0, Math.PI * 2);
        ctx.fill();
      }

      // Glasses & Sweating Face
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(deskX - 98, deskY - 82 + panicBob, 10, 8);
      ctx.strokeRect(deskX - 86, deskY - 82 + panicBob, 10, 8);

      // Pupils looking frantically at screen
      const eyeLook = running ? Math.sin(view.elapsed * 0.03) * 2 : 1;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(deskX - 94 + eyeLook, deskY - 79 + panicBob, 3, 3);
      ctx.fillRect(deskX - 82 + eyeLook, deskY - 79 + panicBob, 3, 3);

      // Sweating drops popping off
      if (running && !cashedOut) {
        const dropPhase = (view.elapsed * 0.007) % 1;
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(deskX - 70 + dropPhase * 16, deskY - 88 + dropPhase * 24, 3 * (1 - dropPhase), 0, Math.PI * 2);
        ctx.fill();
      }

      // Typing arms oscillating furiously
      const armOffset = running ? Math.sin(view.elapsed * 0.05) * 8 : 0;
      ctx.strokeStyle = '#f1f5f9';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(deskX - 100, deskY - 45 + panicBob);
      ctx.lineTo(deskX - 70, deskY - 26 + armOffset);
      ctx.stroke();

      // Office chair wheels
      ctx.fillStyle = '#020617';
      ctx.beginPath();
      ctx.arc(deskX - 120, deskY + 22, 6, 0, Math.PI * 2);
      ctx.arc(deskX - 78, deskY + 22, 6, 0, Math.PI * 2);
      ctx.fill();

      // Cashed out item: Giant Grant Check or Champagne
      if (cashedOut) {
        ctx.save();
        ctx.translate(deskX - 50, deskY - 50);
        ctx.rotate(-0.15);
        ctx.fillStyle = '#bbf7d0';
        ctx.fillRect(-10, -20, 80, 42);
        ctx.strokeStyle = '#15803d';
        ctx.lineWidth = 2;
        ctx.strokeRect(-10, -20, 80, 42);
        ctx.fillStyle = '#166534';
        ctx.font = '700 9px monospace';
        ctx.fillText('LIFETIME GRANT', 0, -8);
        ctx.font = '900 13px monospace';
        ctx.fillText('PAID IN FULL', 0, 8);
        ctx.restore();
      }
    }
    ctx.restore();

    // Lab Desk & Computer Monitors
    if (!crashed || crashSec > 0.3) {
      // Desk Base
      ctx.fillStyle = COLOURS.desk;
      ctx.fillRect(deskX - 80, deskY - 20, 240, 40);
      ctx.fillStyle = COLOURS.deskTop;
      ctx.fillRect(deskX - 90, deskY - 25, 260, 10);

      // Computer Stand & Monitor
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(deskX - 10, deskY - 40, 20, 18);
      ctx.fillRect(deskX - 25, deskY - 25, 50, 4);

      // Glowing Monitor Screen (Gel Electrophoresis display)
      ctx.fillStyle = '#020617';
      ctx.fillRect(deskX - 60, deskY - 130, 120, 90);
      ctx.strokeStyle = running ? COLOURS.screenGlow : '#475569';
      ctx.lineWidth = 3;
      ctx.strokeRect(deskX - 60, deskY - 130, 120, 90);

      // Screen content: cloned Western Blot bands
      ctx.fillStyle = COLOURS.gelBg;
      ctx.fillRect(deskX - 56, deskY - 126, 112, 82);
      ctx.fillStyle = COLOURS.gelBand;
      const cloneW = 16;
      for (let col = 0; col < 4; col++) {
        const cx = deskX - 50 + col * 28;
        const bY = deskY - 110 + (col % 2 === 0 ? 0 : 6);
        ctx.fillRect(cx, bY, cloneW, 5);
        ctx.fillRect(cx, bY + 16, cloneW, 4);
        ctx.fillRect(cx, bY + 34, cloneW, 6);
      }
      // "Photoshop" selection dashed border around duplicated band
      if (running) {
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([3, 3]);
        ctx.lineDashOffset = (view.elapsed * 0.02) % 6;
        ctx.strokeRect(deskX - 24, deskY - 114, 46, 26);
        ctx.setLineDash([]);
      }

      // Keyboard
      ctx.fillStyle = '#475569';
      ctx.fillRect(deskX - 65, deskY - 20, 50, 6);
    } else {
      // Crashed: Desk crushed to pieces
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.moveTo(deskX - 90, deskY);
      ctx.lineTo(deskX - 20, deskY + 15);
      ctx.lineTo(deskX + 40, deskY - 8);
      ctx.lineTo(deskX + 160, deskY + 25);
      ctx.lineTo(deskX + 140, deskY + 40);
      ctx.lineTo(deskX - 80, deskY + 40);
      ctx.closePath();
      ctx.fill();

      // Shattered screen shards
      ctx.fillStyle = '#38bdf8';
      for (let i = 0; i < 9; i++) {
        const sx = deskX - 40 + (i * 19) % 90;
        const sy = deskY - 30 + ((i * 31) % 50);
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + 10, sy - 14);
        ctx.lineTo(sx + 16, sy + 4);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Crashed: Big RETRACTED Stamp
    if (crashed) {
      ctx.save();
      const stampPop = clamp01(crashSec / 0.15);
      const stampScale = 1 + (1 - stampPop) * 0.6;
      ctx.translate(480, 240);
      ctx.rotate((-14 * Math.PI) / 180);
      ctx.scale(stampScale, stampScale);

      // Red flashing alert tint behind
      ctx.fillStyle = `rgba(239, 68, 68, ${0.15 * Math.sin(crashSec * 16) + 0.25})`;
      ctx.fillRect(-480, -240, 960, 540);

      // Stamp Outer & Inner Border
      ctx.strokeStyle = COLOURS.stampRed;
      ctx.lineWidth = 12;
      ctx.strokeRect(-290, -68, 580, 136);
      ctx.lineWidth = 3;
      ctx.strokeRect(-278, -56, 556, 112);

      // Stamp Text
      ctx.fillStyle = COLOURS.stampRed;
      ctx.font = '900 78px Impact, "Arial Black", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('RETRACTED', 0, 2);

      ctx.font = '700 16px "Courier New", monospace';
      ctx.fillText('RESEARCH MISCONDUCT DETECTED BY PEER-BOT v4.2', 0, 42);
      ctx.restore();
    }

    // 2. HUD & Multiplier Readout
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Game Title
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 28px "Courier New", monospace';
    ctx.fillText('PEER REVIEW PANIC', 480, 68);

    // Multiplier Number
    const multColour = crashed ? COLOURS.stampRed : cashedOut ? COLOURS.grantGreen : COLOURS.screenGlow;
    const multPop = running ? clamp01(1 - Math.log(view.currentX100 / 100) * 0.05) : 0;
    ctx.fillStyle = multColour;
    ctx.font = popFont(900, crashed ? 86 : 80, multPop);
    ctx.fillText(formatX(view.currentX100), 480, 132);

    // Milestone / Stage Caption
    const currentMilestone = running ? MILESTONES[milestoneIndex - 1] : undefined;
    const captionText =
      view.phase === 'betting'
        ? 'Upload fabricated draft · Ready to join'
        : view.phase === 'waiting'
          ? 'Connecting to high-throughput journal...'
          : crashed
            ? 'SECURITY ESCORTING PROFESSOR OUT OF SYMPOSIUM'
            : currentMilestone?.[1] ?? 'Manipulating western blots...';

    ctx.fillStyle = crashed ? COLOURS.stampRed : COLOURS.amber;
    ctx.font = '700 20px "Courier New", monospace';
    ctx.fillText(captionText, 480, 185);

    // Stake / Cashout Status Line
    const [statusText, statusColour] = stakeLine(view);
    ctx.fillStyle = statusColour;
    ctx.font = '600 17px "Courier New", monospace';
    ctx.fillText(statusText, 480, 502);

    ctx.restore();
  }

  return { draw };
}
