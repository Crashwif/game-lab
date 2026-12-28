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

const MILESTONES: [number, string][] = [
  [120, 'First down marker rolls over on the turf'],
  [150, 'Cornerback tries latching an airplane lap belt'],
  [200, 'Unbuckles one strap with pure swagger'],
  [250, 'Full five-point racing harness deployed'],
  [300, 'Sideline cheerleaders mirror the unclick motion'],
  [500, 'Mascot rides an imaginary convertible past him'],
  [1000, 'Stadium jumbotron loops the celebration'],
  [10000, 'Escapes three-point latch at midfield'],
  [100000, 'Gravity vanishes as goalposts blast into orbit'],
  [1000000, 'Enshrined in gold hall of fame belt buckle'],
];

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;

export function createScene(): Scene {
  const audio = pageAudio({ style: 'trap', crash: 'siren' });

  let previousPhase: SceneView['phase'] | null = null;
  let previousCashout: number | null = null;
  let previousMilestone = 0;
  let lastUnbuckleStep = 0;

  function drawField(ctx: CanvasRenderingContext2D, elapsed: number, tension: number) {
    const speed = 180 + tension * 420;
    const yardOffset = (elapsed * 0.001 * speed) % 120;

    // Stadium night sky & lights
    const skyGrad = ctx.createLinearGradient(0, 0, 0, 320);
    skyGrad.addColorStop(0, '#040d1a');
    skyGrad.addColorStop(1, '#0e2617');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, 960, 320);

    // Stadium floodlight towers
    for (let i = 0; i < 4; i++) {
      const lx = 80 + i * 260;
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(lx - 12, 40, 24, 110);
      const glow = ctx.createRadialGradient(lx, 40, 4, lx, 40, 90 + tension * 40);
      glow.addColorStop(0, `rgba(240, 250, 255, ${0.45 + tension * 0.4})`);
      glow.addColorStop(1, 'rgba(240, 250, 255, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(lx, 40, 100 + tension * 40, 0, Math.PI * 2);
      ctx.fill();
    }

    // Turf perspective
    const turfGrad = ctx.createLinearGradient(0, 260, 0, 540);
    turfGrad.addColorStop(0, '#14532d');
    turfGrad.addColorStop(1, '#052e16');
    ctx.fillStyle = turfGrad;
    ctx.fillRect(0, 260, 960, 280);

    // Moving yard lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.lineWidth = 4;
    for (let x = -100; x < 1060; x += 120) {
      const drawX = x - yardOffset;
      ctx.beginPath();
      ctx.moveTo(drawX, 280);
      ctx.lineTo(drawX - 40, 540);
      ctx.stroke();

      // Yard numbers
      ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.font = '700 22px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${Math.floor((x / 12) % 50)}`, drawX - 20, 500);
    }
  }

  function drawTightEnd(ctx: CanvasRenderingContext2D, x: number, y: number, view: SceneView, tension: number) {
    const isCashed = view.cashoutX100 !== null;
    const isCrashed = view.phase === 'crashed';
    const strutCycle = Math.sin(view.elapsed * 0.012 + (isCashed ? 2 : 0));
    const bounce = Math.abs(strutCycle) * 14;

    ctx.save();
    ctx.translate(x, y - bounce);

    if (isCashed) {
      // Moonwalk tilt & swagger
      ctx.rotate(-0.08 + Math.sin(view.elapsed * 0.008) * 0.06);
    } else if (isCrashed) {
      ctx.rotate(0.35);
    }

    // Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 80 + bounce, 48, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cleats & legs
    ctx.fillStyle = '#ffffff';
    const legSwing = strutCycle * 22;
    ctx.fillRect(-24 + legSwing, 40, 18, 36);
    ctx.fillRect(8 - legSwing, 40, 18, 36);
    ctx.fillStyle = '#dc2626'; // Red socks
    ctx.fillRect(-24 + legSwing, 48, 18, 14);
    ctx.fillRect(8 - legSwing, 48, 18, 14);

    // Torso / Red Jersey #88
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.roundRect(-42, -32, 84, 76, 12);
    ctx.fill();

    // Golden shoulder pads
    ctx.fillStyle = '#eab308';
    ctx.beginPath();
    ctx.roundRect(-56, -34, 30, 26, 8);
    ctx.roundRect(26, -34, 30, 26, 8);
    ctx.fill();

    // Jersey Number 88
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 32px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('88', 0, 12);

    // Helmet & Visor
    ctx.fillStyle = '#b91c1c';
    ctx.beginPath();
    ctx.arc(0, -52, 28, 0, Math.PI * 2);
    ctx.fill();

    // Metallic mirror visor
    ctx.fillStyle = isCashed ? '#38bdf8' : '#fbbf24';
    ctx.beginPath();
    ctx.roundRect(-16, -58, 36, 14, 4);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.fillRect(-12, -56, 10, 10);

    // Face mask bars
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-16, -42);
    ctx.lineTo(20, -42);
    ctx.moveTo(-10, -36);
    ctx.lineTo(16, -36);
    ctx.stroke();

    // Swagger arm gestures
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    if (isCashed) {
      // Arms pointing back / finger guns celebration
      ctx.beginPath();
      ctx.moveTo(-42, -18);
      ctx.lineTo(-70, -30);
      ctx.lineTo(-84, -14);
      ctx.moveTo(42, -18);
      ctx.lineTo(70, -42);
      ctx.lineTo(92, -60);
      ctx.stroke();
    } else {
      // Pumping arms dodging belts
      ctx.beginPath();
      ctx.moveTo(-42, -18);
      ctx.lineTo(-65, legSwing * 0.8);
      ctx.moveTo(42, -18);
      ctx.lineTo(65, -legSwing * 0.8);
      ctx.stroke();
    }

    // Seatbelt straps reaching or unclicking
    if (!isCashed) {
      const beltCount = Math.min(4, 1 + Math.floor(tension * 3));
      for (let b = 0; b < beltCount; b++) {
        const side = b % 2 === 0 ? -1 : 1;
        const beltY = 12 + b * 10;
        const lash = Math.sin(view.elapsed * 0.015 + b * 1.5) * 16;
        ctx.strokeStyle = b === 2 ? '#f97316' : '#2563eb';
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.moveTo(side * 140, beltY + lash);
        ctx.quadraticCurveTo(side * 70, beltY - 6, side * 18, beltY);
        ctx.stroke();

        // Silver latch buckle
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(side * 24 - 8, beltY - 7, 16, 14);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(side * 24 - 4, beltY - 3, 8, 6);
      }
    } else {
      // Unclicked buckle snapped open with spark
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(-10, 16, 20, 14);
      ctx.strokeStyle = '#22c55e';
      ctx.lineWidth = 3;
      ctx.strokeRect(-12, 14, 24, 18);
    }

    ctx.restore();
  }

  function drawPenaltyFlags(ctx: CanvasRenderingContext2D, crashAge: number) {
    const flagCount = 7;
    for (let i = 0; i < flagCount; i++) {
      const p = clamp01(crashAge / 600);
      const startX = 120 + i * 115;
      const flyY = -60 + (420 + (i % 3) * 35) * Math.min(1, p * 1.4);
      const rot = Math.sin(i * 1.7) * 0.6 + p * 0.4;

      ctx.save();
      ctx.translate(startX, flyY);
      ctx.rotate(rot);

      // Yellow flag cloth
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(46, -12);
      ctx.lineTo(52, 28);
      ctx.lineTo(8, 22);
      ctx.closePath();
      ctx.fill();

      // Weighted ball of flag
      ctx.fillStyle = '#ca8a04';
      ctx.beginPath();
      ctx.arc(0, 0, 9, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, _now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const cashed = view.cashoutX100 !== null;
    const tension = clamp01(1 - 100 / view.currentX100);

    audio.update(view.phase, tension);

    const milestoneIndex = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;

    // Trigger audio cues
    if (previousPhase !== null && running && cashed && previousCashout === null) {
      audio.cashout();
      audio.fx('click', 1.0);
      audio.fx('cheer', 0.8);
    }
    if (crashed && previousPhase !== 'crashed') {
      audio.crash('siren', previousPhase === null || view.crashAge > 1500);
      audio.fx('whistle', 1.0);
    }
    if (running && previousPhase === 'running') {
      if (milestoneIndex > previousMilestone) {
        audio.milestone(milestoneIndex);
        audio.fx('whoosh', 0.65);
      }
      // Rhythmic buckle dodge click
      const currentStep = Math.floor(view.elapsed / 480);
      if (currentStep > lastUnbuckleStep && !cashed) {
        lastUnbuckleStep = currentStep;
        audio.fx('click', 0.25 + 0.5 * tension);
      }
    }

    previousPhase = view.phase;
    previousCashout = view.cashoutX100;
    previousMilestone = milestoneIndex;

    const age = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 14 * clamp01(1 - age / 0.55) ** 2 : 0;

    ctx.save();
    if (shake > 0) {
      ctx.translate(shake * Math.sin(age * 80), shake * Math.sin(age * 63));
    }

    drawField(ctx, view.elapsed, tension);

    // End zone pylon on the right when cashed out
    if (cashed || view.currentX100 > 300) {
      ctx.fillStyle = '#f97316';
      ctx.fillRect(840, 360, 24, 75);
      ctx.fillStyle = '#ea580c';
      ctx.fillRect(844, 360, 16, 75);
    }

    // Hero tight end running / swaggering
    const heroX = cashed ? 560 + Math.min(220, (view.elapsed * 0.12) % 300) : 480;
    const heroY = 360;
    drawTightEnd(ctx, heroX, heroY, view, tension);

    // Crash visual effects: referee whistle flash and yellow flags
    if (crashed) {
      const redFlash = clamp01(1 - age / 0.8) * 0.45;
      ctx.fillStyle = `rgba(220, 38, 38, ${redFlash})`;
      ctx.fillRect(0, 0, 960, 540);

      drawPenaltyFlags(ctx, view.crashAge);

      ctx.fillStyle = '#ef4444';
      ctx.font = '900 44px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('FLAG ON THE PLAY · EJECTED!', 480, 150);
      ctx.font = '600 22px system-ui, sans-serif';
      ctx.fillStyle = '#fecaca';
      ctx.fillText('Excessive taunting & illegal seatbelt restraint', 480, 190);
    }

    // Big Multiplier Display
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = crashed ? '#f87171' : cashed ? '#4ade80' : '#f8fafc';
    ctx.font = '900 86px ui-monospace, monospace';
    ctx.fillText(formatX(view.currentX100), 480, 84);

    // Header Title
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('SEATBELT UNBUCKLE · 4TH & GOAL', 480, 28);

    // Current Milestone or State Banner
    const milestoneText = running && milestoneIndex > 0
      ? (MILESTONES[milestoneIndex - 1]?.[1] ?? '')
      : view.phase === 'betting'
        ? 'STRAP IN · UNCLICK BEFORE THE WHISTLE'
        : view.phase === 'waiting'
          ? 'HUDDLE IN PROGRESS...'
          : '';

    if (milestoneText) {
      ctx.fillStyle = cashed ? '#86efac' : '#fde047';
      ctx.font = '600 23px system-ui, sans-serif';
      ctx.fillText(milestoneText, 480, 440);
    }

    // Stake line
    ctx.font = '600 24px system-ui, sans-serif';
    if (cashed) {
      ctx.fillStyle = '#4ade80';
      ctx.fillText(`TOUCHDOWN CELEBRATION! Cashed at ${formatX(view.cashoutX100!)}`, 480, 482);
    } else if (view.stake === null) {
      ctx.fillStyle = '#94a3b8';
      ctx.fillText(crashed ? 'Play whistled dead · no credits lost' : 'Sideline spectator · no credits riding', 480, 482);
    } else if (crashed) {
      ctx.fillStyle = '#f87171';
      ctx.fillText(`Flags flew · ${credits(view.stake)} lost on the turnover`, 480, 482);
    } else {
      ctx.fillStyle = '#38bdf8';
      ctx.fillText(`Breakaway run · ${credits(view.stake)} riding`, 480, 482);
    }

    ctx.restore();
  }

  return { draw };
}
