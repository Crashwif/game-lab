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
  skyDeep: '#0f172a',
  skyBlue: '#1e3a8a',
  sunsetGold: '#f59e0b',
  goldBright: '#fbbf24',
  text: '#f8fafc',
  muted: '#94a3b8',
  accent: '#38bdf8',
  crashed: '#f43f5e',
  cashedOut: '#34d399',
  ticketEdge: '#d97706',
};

const PHASE_LABELS = {
  waiting: 'Boarding gate opening...',
  betting: 'Scan boarding pass to join flight',
  running: 'Stacking first class vouchers!',
  crashed: 'Audited! Birth certificate flagged',
};

const MILESTONES: [x100: number, caption: string][] = [
  [120, 'First diaper change earns automatic Silver tier'],
  [150, 'Upgraded to bassinet with complimentary peanuts'],
  [200, 'Purser hands over 18 consecutive boarding passes'],
  [250, 'Baby enrolls in pre-k to unlock bonus years'],
  [300, 'Sky lounge bartender blends organic purees'],
  [500, 'Infant passport stamped across seven continents'],
  [1000, 'Earns lifetime titanium mileage executive perks'],
  [10000, 'Claims personal priority jetway straight to Paris'],
  [100000, 'Buys entire aircraft using accumulated sky points'],
  [1000000, 'Renames airline after infant birth certificate'],
];

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function stakeLine(view: SceneView): [text: string, colour: string] {
  const crashed = view.phase === 'crashed';
  if (view.cashoutX100 !== null) {
    return [`Secured 25-yr Penthouse Lounge at ${formatX(view.cashoutX100)}!`, COLOURS.cashedOut];
  }
  if (view.stake === null) {
    return [crashed ? 'Audited at gate · Spectating pass' : 'Watching boarding desk · No credits riding', COLOURS.muted];
  }
  if (crashed) return [`Boarding revoked! ${credits(view.stake)} relegated to row 38B middle`, COLOURS.crashed];
  return [`Baby riding high · ${credits(view.stake)} on golden pass`, COLOURS.accent];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'eurodance', crash: 'trombone' });

  let previousPhase: SceneView['phase'] | null = null;
  let previousCashout: number | null = null;
  let previousMilestone = 0;
  let ticketTickCounter = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const cashed = view.cashoutX100 !== null;
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(view.currentX100 / 100) / 3);

    audio.update(view.phase, tension);

    const milestoneIndex = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;
    if (previousPhase !== null && running && cashed && previousCashout === null) {
      audio.cashout();
      audio.fx('cheer', 0.85);
      audio.fx('kaching', 0.9);
    }
    if (crashed && previousPhase !== 'crashed') {
      audio.crash('trombone', previousPhase === null || view.crashAge > 1500);
      audio.fx('whistle', 0.8);
    }
    if (running && previousPhase === 'running') {
      if (milestoneIndex > previousMilestone) {
        audio.milestone(milestoneIndex);
        audio.fx('airhorn', 0.6);
      }
      const tickCycle = Math.floor(view.elapsed / 260);
      if (tickCycle > ticketTickCounter && !cashed) {
        audio.fx('whoosh', 0.25 + 0.3 * tension);
        ticketTickCounter = tickCycle;
      }
    }
    previousPhase = view.phase;
    previousCashout = view.cashoutX100;
    previousMilestone = milestoneIndex;

    const crashSec = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 14 * clamp01(1 - crashSec / 0.45) ** 2 : 0;
    const shakeX = shake * Math.sin(crashSec * 60);
    const shakeY = shake * Math.cos(crashSec * 75);

    ctx.save();
    ctx.translate(shakeX, shakeY);

    // Dynamic sky background
    const bgGrad = ctx.createLinearGradient(0, 0, 0, 540);
    bgGrad.addColorStop(0, '#020617');
    bgGrad.addColorStop(0.4, depth > 0.4 ? '#311042' : COLOURS.skyDeep);
    bgGrad.addColorStop(1, depth > 0.6 ? '#7c2d12' : '#0369a1');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 960, 540);

    // Cabin ceiling opening rays & rushing clouds
    const t = now * 0.001;
    ctx.save();
    ctx.globalAlpha = 0.18 + 0.15 * tension;
    for (let i = 0; i < 7; i++) {
      const rayAngle = -0.6 + i * 0.2 + Math.sin(t * 1.5 + i) * 0.05;
      ctx.beginPath();
      ctx.moveTo(480, 0);
      ctx.lineTo(480 + Math.tan(rayAngle) * 540 - 40, 540);
      ctx.lineTo(480 + Math.tan(rayAngle) * 540 + 40, 540);
      ctx.fillStyle = COLOURS.goldBright;
      ctx.fill();
    }
    ctx.restore();

    // Drifting clouds & ticket confetti
    const cloudSpeed = (running ? 160 + tension * 260 : 40);
    for (let i = 0; i < 5; i++) {
      const cy = ((i * 120 + t * cloudSpeed) % 600) - 60;
      const cx = 100 + i * 190 + Math.sin(t + i) * 40;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.beginPath();
      ctx.arc(cx, cy, 45, 0, Math.PI * 2);
      ctx.arc(cx + 35, cy - 10, 32, 0, Math.PI * 2);
      ctx.arc(cx - 30, cy + 5, 28, 0, Math.PI * 2);
      ctx.fill();
    }

    // Stacked First-Class Boarding Passes lifting baby upward
    const stackHeight = Math.min(240, 40 + tension * 180 + depth * 50);
    const stackBaseX = 480;
    const stackBaseY = 440;
    const babyY = stackBaseY - stackHeight;

    if (!crashed) {
      // Boarding ticket pile
      const layers = Math.min(18, 5 + Math.floor(tension * 12));
      for (let j = 0; j < layers; j++) {
        const step = (stackHeight / layers) * j;
        const ty = stackBaseY - step;
        const tw = 170 - j * 3;
        const wobble = Math.sin(t * 8 + j * 0.6) * (3 + tension * 7);
        ctx.fillStyle = j % 2 === 0 ? '#fef08a' : '#fde047';
        ctx.strokeStyle = COLOURS.ticketEdge;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(stackBaseX - tw / 2 + wobble, ty - 9, tw, 18, 4);
        ctx.fill();
        ctx.stroke();

        // Barcode lines on ticket
        ctx.fillStyle = '#78350f';
        ctx.fillRect(stackBaseX + tw / 2 + wobble - 28, ty - 6, 20, 12);
        ctx.fillStyle = '#b45309';
        ctx.font = '700 8px monospace';
        ctx.textAlign = 'left';
        ctx.fillText('1ST CLASS', stackBaseX - tw / 2 + wobble + 6, ty + 3);
      }
    }

    // Popping Apple Juice boxes on sides
    if (running && !crashed) {
      const juicePop = Math.sin(t * 12);
      for (const side of [-1, 1]) {
        const jx = 480 + side * (140 + tension * 40);
        const jy = babyY + 30 + juicePop * 10;
        ctx.save();
        ctx.translate(jx, jy);
        ctx.rotate(side * 0.25);
        ctx.fillStyle = '#84cc16';
        ctx.fillRect(-16, -24, 32, 48);
        ctx.fillStyle = '#ec4899';
        ctx.fillRect(-10, -18, 20, 16);
        ctx.fillStyle = '#ffffff';
        ctx.font = '800 8px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('JUICE', 0, 15);
        // Straw
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(0, -24);
        ctx.lineTo(side * 8, -42);
        ctx.stroke();
        // Golden drops
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(side * 14, -48 + Math.sin(t * 15) * 6, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // Draw Protagonist (Swaddled Aviator Baby) or Crash/Escape
    if (cashed) {
      // Golden emergency slide into Paris Penthouse
      ctx.save();
      const slideGrad = ctx.createLinearGradient(480, 220, 780, 480);
      slideGrad.addColorStop(0, '#fef08a');
      slideGrad.addColorStop(0.5, '#f59e0b');
      slideGrad.addColorStop(1, '#b45309');
      ctx.strokeStyle = slideGrad;
      ctx.lineWidth = 36;
      ctx.beginPath();
      ctx.moveTo(380, 240);
      ctx.quadraticCurveTo(560, 280, 820, 480);
      ctx.stroke();

      // Eiffel tower silhouette in golden glow
      ctx.fillStyle = 'rgba(251, 191, 36, 0.4)';
      ctx.beginPath();
      ctx.moveTo(820, 360);
      ctx.lineTo(840, 480);
      ctx.lineTo(800, 480);
      ctx.fill();

      // Gliding baby on slide
      const slidePos = clamp01((now % 1800) / 1800);
      const bx = 380 + (820 - 380) * slidePos;
      const by = 240 + (480 - 240) * Math.sin(slidePos * Math.PI * 0.5);
      drawBaby(ctx, bx, by - 24, true, false, t);
      ctx.restore();
    } else if (crashed) {
      // Crash State: Auditor snaps golden pass, stamps REJECTED, baby in middle seat near lavatory
      const snapAge = Math.min(1, crashSec * 2);
      ctx.save();
      // Broken ticket fragments flying apart
      const splitDist = snapAge * 70;
      ctx.save();
      ctx.translate(480 - splitDist, 280 - snapAge * 30);
      ctx.rotate(-0.35 * snapAge);
      drawTicketHalf(ctx, true);
      ctx.restore();

      ctx.save();
      ctx.translate(480 + splitDist, 280 + snapAge * 40);
      ctx.rotate(0.45 * snapAge);
      drawTicketHalf(ctx, false);
      ctx.restore();

      // Crying infant reassigned to seat 38B
      drawBaby(ctx, 480, 350 + snapAge * 30, false, true, t);

      // Huge red AUDITED stamp overlay
      ctx.save();
      ctx.translate(480, 210);
      ctx.rotate(-0.15);
      ctx.strokeStyle = COLOURS.crashed;
      ctx.lineWidth = 6;
      ctx.strokeRect(-210, -38, 420, 76);
      ctx.fillStyle = 'rgba(244, 63, 94, 0.15)';
      ctx.fillRect(-210, -38, 420, 76);
      ctx.fillStyle = COLOURS.crashed;
      ctx.font = '900 36px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('AUDITED · ROW 38B', 0, 0);
      ctx.restore();
      ctx.restore();
    } else {
      // Normal / Running state: baby sitting on rising stack
      const bobY = babyY + Math.sin(t * 6) * 5;
      drawBaby(ctx, stackBaseX, bobY, false, false, t);
    }

    // Top HUD Bar
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = COLOURS.text;
    ctx.font = '800 24px system-ui, sans-serif';
    ctx.fillText('FREE FLIGHT BABY', 480, 38);

    ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillStyle = COLOURS.goldBright;
    ctx.fillText('★ FIRST CLASS PASS ESCALATION · 25-YEAR PENTHOUSE RUN ★', 480, 62);

    // Multiplier Callout
    const mainColor = crashed ? COLOURS.crashed : cashed ? COLOURS.cashedOut : COLOURS.goldBright;
    ctx.fillStyle = mainColor;
    const pulse = running ? 1 + tension * 0.14 * Math.sin(t * 14) : 1;
    ctx.font = `900 ${Math.round(84 * pulse)}px ui-monospace, monospace`;
    ctx.fillText(formatX(view.currentX100), 480, 134);

    // Milestone / Phase Status Banner
    const currentMilestone = MILESTONES[milestoneIndex - 1];
    ctx.fillStyle = 'rgba(15, 23, 42, 0.7)';
    ctx.beginPath();
    ctx.roundRect(160, 185, 640, 36, 18);
    ctx.fill();
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.35)';
    ctx.stroke();

    ctx.fillStyle = COLOURS.text;
    ctx.font = '600 16px system-ui, sans-serif';
    const statusText = running
      ? (currentMilestone ? `✈ ${currentMilestone[1]}` : PHASE_LABELS.running)
      : PHASE_LABELS[view.phase];
    ctx.fillText(statusText, 480, 203, 610);

    // Bottom Stake Line
    const [lineText, lineCol] = stakeLine(view);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fillRect(0, 486, 960, 54);
    ctx.fillStyle = lineCol;
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.fillText(lineText, 480, 513, 900);

    ctx.restore();
  }

  function drawBaby(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    isSliding: boolean,
    isCrying: boolean,
    t: number
  ): void {
    ctx.save();
    ctx.translate(x, y);

    // Swaddle blanket
    ctx.fillStyle = isCrying ? '#94a3b8' : '#e0f2fe';
    ctx.beginPath();
    ctx.ellipse(0, 14, 26, 36, isSliding ? -0.4 : 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Baby head
    ctx.fillStyle = '#fed7aa';
    ctx.beginPath();
    ctx.arc(0, -18, 22, 0, Math.PI * 2);
    ctx.fill();

    // Swaddle ribbon knot
    ctx.fillStyle = '#0284c7';
    ctx.beginPath();
    ctx.arc(0, 6, 7, 0, Math.PI * 2);
    ctx.fill();

    // Pilot Leather Helmet / Cap
    ctx.fillStyle = '#78350f';
    ctx.beginPath();
    ctx.arc(0, -22, 23, Math.PI, Math.PI * 2);
    ctx.lineTo(22, -14);
    ctx.lineTo(-22, -14);
    ctx.closePath();
    ctx.fill();

    // Ear flaps
    ctx.fillStyle = '#451a03';
    ctx.fillRect(-23, -16, 6, 18);
    ctx.fillRect(17, -16, 6, 18);

    if (isCrying) {
      // Tears streaming down
      ctx.fillStyle = '#38bdf8';
      const tearLen = 8 + Math.sin(t * 15) * 4;
      ctx.fillRect(-8, -12, 4, tearLen);
      ctx.fillRect(4, -12, 4, tearLen);
      // Wailing mouth
      ctx.fillStyle = '#be123c';
      ctx.beginPath();
      ctx.arc(0, -10, 8, 0, Math.PI);
      ctx.fill();
    } else {
      // Cool Aviator Goggles
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-18, -25, 36, 12);
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.roundRect(-16, -24, 14, 10, 3);
      ctx.roundRect(2, -24, 14, 10, 3);
      ctx.fill();
      // Goggle shine
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-13, -22, 4, 3);
      ctx.fillRect(5, -22, 4, 3);

      // Pacifier
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(0, -8, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, -4, 4, 0, Math.PI);
      ctx.stroke();

      // Golden boarding pass gripped in baby hand
      ctx.save();
      ctx.translate(18, 2);
      ctx.rotate(0.3 + Math.sin(t * 5) * 0.15);
      ctx.fillStyle = COLOURS.goldBright;
      ctx.fillRect(-14, -8, 28, 16);
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 1;
      ctx.strokeRect(-14, -8, 28, 16);
      ctx.fillStyle = '#78350f';
      ctx.font = '800 6px sans-serif';
      ctx.fillText('VIP', -4, 3);
      ctx.restore();
    }

    ctx.restore();
  }

  function drawTicketHalf(ctx: CanvasRenderingContext2D, isLeft: boolean): void {
    ctx.fillStyle = '#fbbf24';
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (isLeft) {
      ctx.moveTo(-60, -22);
      ctx.lineTo(0, -22);
      ctx.lineTo(-12, -4);
      ctx.lineTo(4, 8);
      ctx.lineTo(-8, 22);
      ctx.lineTo(-60, 22);
    } else {
      ctx.moveTo(60, -22);
      ctx.lineTo(0, -22);
      ctx.lineTo(-12, -4);
      ctx.lineTo(4, 8);
      ctx.lineTo(-8, 22);
      ctx.lineTo(60, 22);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#78350f';
    ctx.font = '900 10px monospace';
    ctx.fillText(isLeft ? 'PRIORITY' : 'REVOKED', isLeft ? -45 : 12, 4);
  }

  return { draw };
}
