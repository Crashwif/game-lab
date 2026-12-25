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
  bgDark: '#0e141b',
  bgPanel: '#171a21',
  bgCard: '#1b2838',
  steamBlue: '#66c0f4',
  steamNavy: '#2a475e',
  negativeRed: '#d94126',
  negativeDark: '#8a1d13',
  positiveGreen: '#a4d007',
  textLight: '#f3f6f9',
  textMuted: '#8f98a0',
  accentGold: '#ffc83b',
  vrCyan: '#00f2fe',
};

const PHASE_LABELS: Record<SceneView['phase'], string> = {
  waiting: 'Awaiting Next Launch Queue',
  betting: 'Review embargo lifting soon...',
  running: 'Store page live! Sales soaring...',
  crashed: 'OVERWHELMINGLY NEGATIVE · REFUND PURGE',
};

const MILESTONES: [x100: number, caption: string][] = [
  [120, 'Store page goes live with five stolen screenshots'],
  [150, 'First review calls character hands unnatural'],
  [200, 'Automated dialogue repeats prompt verbatim'],
  [250, 'Viral streamer starts laughing at the physics'],
  [300, 'Community forum flooded with refund guides'],
  [500, 'Review score dips to Mostly Negative rating'],
  [1000, 'Valve algorithm hides store page from searches'],
  [10000, 'Angry gamers post automated chargeback macros'],
  [100000, 'Overwhelmingly Negative badge permanently locks'],
  [1000000, 'Valve CEO personally deletes developer portal'],
];

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function stakeLine(view: SceneView): [text: string, colour: string] {
  const crashed = view.phase === 'crashed';
  if (view.cashoutX100 !== null) {
    return [`Router pulled at ${formatX(view.cashoutX100)} · Profits secured on scooter!`, COLOURS.positiveGreen];
  }
  if (view.stake === null) {
    return [crashed ? 'Review horde arrived · Spectating safe' : 'Watching the store page · No credits riding', COLOURS.textMuted];
  }
  if (crashed) return [`Horde purged ${credits(view.stake)} in chargebacks!`, COLOURS.negativeRed];
  return [`${credits(view.stake)} riding on launch revenue`, COLOURS.steamBlue];
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  type: 'thumb' | 'spark' | 'dollar';
  rot: number;
  rotSpeed: number;
  text?: string;
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'chiptune', crash: 'shatter' });

  let previousPhase: SceneView['phase'] | null = null;
  let previousCashout: number | null = null;
  let previousMilestone = 0;
  let lastReviewTick = 0;

  const particles: Particle[] = [];
  const reviewWords = ['AI SLOP', 'REFUNDED', '1 FPS', 'BROKEN', 'SCAM', 'NO ASSETS', 'BOTS'];

  for (let i = 0; i < 24; i++) {
    particles.push({
      x: Math.random() * 960,
      y: Math.random() * 540,
      vx: (Math.random() - 0.5) * 1.5,
      vy: 1 + Math.random() * 2,
      type: 'thumb',
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 0.05,
    });
  }

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const cashedOut = view.cashoutX100 !== null;
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(view.currentX100 / 100) / 3);

    audio.update(view.phase, tension);
    const milestone = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;

    if (previousPhase !== null && running && cashedOut && previousCashout === null) {
      audio.cashout();
      audio.fx('kaching', 0.85);
      audio.fx('door', 0.6);
    }
    if (crashed && previousPhase !== 'crashed') {
      audio.crash('shatter', previousPhase === null || view.crashAge > 1500);
      audio.fx('boo', 0.7);
    }
    if (running && previousPhase === 'running') {
      if (milestone > previousMilestone) {
        audio.milestone(milestone);
        audio.fx('notify', 0.7);
      }
      const tickCadence = Math.max(180, 700 - tension * 520);
      if (now - lastReviewTick > tickCadence && !cashedOut) {
        lastReviewTick = now;
        audio.fx('pop', 0.35 + 0.45 * tension);
      }
    }

    previousPhase = view.phase;
    previousCashout = view.cashoutX100;
    previousMilestone = milestone;

    const crashSec = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 14 * clamp01(1 - crashSec / 0.5) ** 2 : running ? tension * 3 * Math.sin(now * 0.02) : 0;
    const screenTilt = running ? Math.sin(now * 0.003) * 0.01 * tension : 0;

    ctx.save();
    ctx.translate(480, 270);
    ctx.rotate(screenTilt);
    ctx.translate(-480 + (shake ? (Math.random() - 0.5) * shake * 2 : 0), -270 + (shake ? (Math.random() - 0.5) * shake * 2 : 0));

    // Dashboard background
    const bgGrad = ctx.createLinearGradient(0, 0, 0, 540);
    bgGrad.addColorStop(0, COLOURS.bgDark);
    bgGrad.addColorStop(0.5, '#131e2b');
    bgGrad.addColorStop(1, '#090d12');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 960, 540);

    // Steam grid dashboard lines
    ctx.strokeStyle = 'rgba(102, 192, 244, 0.06)';
    ctx.lineWidth = 1;
    for (let x = 40; x < 960; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 540);
      ctx.stroke();
    }
    for (let y = 30; y < 540; y += 36) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(960, y);
      ctx.stroke();
    }

    // Top Steamworks Bar
    ctx.fillStyle = COLOURS.bgPanel;
    ctx.fillRect(0, 0, 960, 44);
    ctx.fillStyle = '#213244';
    ctx.fillRect(0, 42, 960, 2);
    ctx.font = '700 13px ui-monospace, monospace';
    ctx.fillStyle = COLOURS.steamBlue;
    ctx.textAlign = 'left';
    ctx.fillText('⚡ STEAMWORKS DASHBOARD  ·  APP #849204 [CYBER-WARRIOR VR 2026]', 24, 26);

    // Sales vs Refund live graph background curves
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(40, 240);
    for (let gx = 40; gx <= 920; gx += 40) {
      const graphTension = running ? tension : crashed ? 1 : 0.1;
      const gy = 260 - Math.sin((gx + now * 0.05) * 0.008) * 40 * graphTension - (gx / 920) * 80 * graphTension;
      ctx.lineTo(gx, gy);
    }
    ctx.strokeStyle = crashed ? 'rgba(217, 65, 38, 0.45)' : 'rgba(102, 192, 244, 0.25)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();

    // Falling negative reviews / thumbs
    if (running || crashed) {
      const fallSpeedMult = running ? 1 + tension * 3 : 5;
      for (const p of particles) {
        p.y += p.vy * fallSpeedMult;
        p.x += p.vx;
        p.rot += p.rotSpeed;
        if (p.y > 560) {
          p.y = -20;
          p.x = Math.random() * 960;
          p.text = reviewWords[Math.floor(Math.random() * reviewWords.length)];
        }
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = crashed ? COLOURS.negativeRed : 'rgba(217, 65, 38, 0.4)';
        // Red thumbs down icon
        ctx.beginPath();
        ctx.arc(0, 0, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.font = '900 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('👎', 0, 1);
        if (p.text && (tension > 0.4 || crashed)) {
          ctx.fillStyle = COLOURS.negativeRed;
          ctx.font = '700 10px ui-monospace, monospace';
          ctx.fillText(p.text, 0, 18);
        }
        ctx.restore();
      }
    }

    // Protagonist Area (x: 480, y: 340)
    ctx.save();
    const devBob = Math.sin(view.elapsed * 0.02) * (running ? 3 + tension * 5 : 1);

    if (cashedOut) {
      // Dev fleeing on Electric Scooter with cash bag!
      const scooterProgress = clamp01((now % 4000) / 4000);
      const devX = 180 + scooterProgress * 620;
      const devY = 360 + Math.sin(now * 0.03) * 4;

      // Scooter trail & speed lines
      ctx.strokeStyle = 'rgba(164, 208, 7, 0.4)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(devX - 90, devY + 28);
      ctx.lineTo(devX - 10, devY + 28);
      ctx.stroke();

      // Scooter frame & wheels
      ctx.fillStyle = '#222';
      ctx.beginPath();
      ctx.arc(devX - 35, devY + 30, 12, 0, Math.PI * 2);
      ctx.arc(devX + 40, devY + 30, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#44d362';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(devX - 35, devY + 30);
      ctx.lineTo(devX + 25, devY + 30);
      ctx.lineTo(devX + 35, devY - 10);
      ctx.stroke();

      // Dev body leaning forward
      ctx.fillStyle = '#2b3a4a';
      ctx.beginPath();
      ctx.ellipse(devX + 5, devY - 5, 20, 26, 0.4, 0, Math.PI * 2);
      ctx.fill();

      // Cash bag with $ symbol
      ctx.fillStyle = COLOURS.accentGold;
      ctx.beginPath();
      ctx.arc(devX - 12, devY - 2, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#222';
      ctx.font = '900 14px sans-serif';
      ctx.fillText('$', devX - 12, devY + 3);

      // Dev head & glowing VR goggles
      ctx.fillStyle = '#f6c39f';
      ctx.beginPath();
      ctx.arc(devX + 18, devY - 26, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = COLOURS.positiveGreen;
      ctx.fillRect(devX + 22, devY - 32, 12, 10);

      // Trailing router cord
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(devX - 25, devY + 10);
      ctx.bezierCurveTo(devX - 55, devY + 5, devX - 70, devY + 25, devX - 95, devY + 15);
      ctx.stroke();
    } else if (crashed) {
      // Dev blown back off chair, smoking laptop
      const devX = 480;
      const devY = 365;

      // Broken desk & overturned chair
      ctx.fillStyle = '#3a201d';
      ctx.fillRect(devX - 100, devY + 10, 200, 12);
      ctx.fillRect(devX - 90, devY + 22, 12, 45);
      ctx.fillRect(devX + 78, devY + 22, 12, 45);

      // Smoking laptop
      ctx.fillStyle = '#111';
      ctx.fillRect(devX - 24, devY - 4, 48, 14);
      // Sparks
      ctx.fillStyle = COLOURS.accentGold;
      ctx.beginPath();
      ctx.arc(devX - 10 + Math.sin(now * 0.1) * 8, devY - 14, 4, 0, Math.PI * 2);
      ctx.fill();

      // Slumped dev with crooked VR headset
      ctx.fillStyle = '#202a36';
      ctx.beginPath();
      ctx.ellipse(devX + 55, devY + 24, 22, 28, 0.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f6c39f';
      ctx.beginPath();
      ctx.arc(devX + 80, devY + 10, 16, 0, Math.PI * 2);
      ctx.fill();
      // VR Goggles askew
      ctx.fillStyle = COLOURS.negativeRed;
      ctx.save();
      ctx.translate(devX + 85, devY + 6);
      ctx.rotate(0.4);
      ctx.fillRect(-6, -6, 18, 10);
      ctx.restore();
    } else {
      // Panicked dev furiously mashing keyboard
      const devX = 480;
      const devY = 350 + devBob;

      // Desk
      ctx.fillStyle = '#1d2733';
      ctx.fillRect(devX - 130, devY + 30, 260, 14);
      ctx.fillStyle = '#141c24';
      ctx.fillRect(devX - 120, devY + 44, 14, 50);
      ctx.fillRect(devX + 106, devY + 44, 14, 50);

      // Router with blinking lights
      ctx.fillStyle = '#0f171f';
      ctx.fillRect(devX + 60, devY + 12, 34, 18);
      ctx.fillStyle = running && (now % 300 < 150) ? COLOURS.positiveGreen : '#222';
      ctx.beginPath();
      ctx.arc(devX + 70, devY + 18, 2.5, 0, Math.PI * 2);
      ctx.arc(devX + 78, devY + 18, 2.5, 0, Math.PI * 2);
      ctx.arc(devX + 86, devY + 18, 2.5, 0, Math.PI * 2);
      ctx.fill();

      // Laptop emitting glow
      ctx.fillStyle = '#333f48';
      ctx.fillRect(devX - 50, devY + 22, 55, 8);
      ctx.fillStyle = '#1f2b38';
      ctx.beginPath();
      ctx.moveTo(devX - 45, devY + 22);
      ctx.lineTo(devX - 60, devY - 14);
      ctx.lineTo(devX - 15, devY - 14);
      ctx.lineTo(devX + 5, devY + 22);
      ctx.fill();

      // Screen screen glow on dev face
      const screenLight = ctx.createRadialGradient(devX - 30, devY, 5, devX - 10, devY, 70);
      screenLight.addColorStop(0, 'rgba(0, 242, 254, 0.45)');
      screenLight.addColorStop(1, 'rgba(0, 242, 254, 0)');
      ctx.fillStyle = screenLight;
      ctx.fillRect(devX - 70, devY - 50, 110, 80);

      // Frantic hands slamming keys
      const handOffset = Math.sin(now * (0.04 + tension * 0.08)) * (4 + tension * 8);
      ctx.fillStyle = '#f6c39f';
      ctx.beginPath();
      ctx.arc(devX - 30 + handOffset, devY + 18, 8, 0, Math.PI * 2);
      ctx.arc(devX - 12 - handOffset, devY + 16, 8, 0, Math.PI * 2);
      ctx.fill();

      // Dev body
      ctx.fillStyle = '#1c2834';
      ctx.beginPath();
      ctx.ellipse(devX + 5, devY + 10, 24, 28, -0.15, 0, Math.PI * 2);
      ctx.fill();

      // Head
      ctx.fillStyle = '#f6c39f';
      ctx.beginPath();
      ctx.arc(devX + 8, devY - 22, 17, 0, Math.PI * 2);
      ctx.fill();

      // Glowing VR Goggles
      ctx.fillStyle = COLOURS.vrCyan;
      ctx.shadowColor = COLOURS.vrCyan;
      ctx.shadowBlur = 10;
      ctx.fillRect(devX - 4, devY - 28, 22, 12);
      ctx.shadowBlur = 0;

      // Flying sweat droplets under tension
      if (tension > 0.1) {
        ctx.fillStyle = '#7cd4ff';
        const sweatRate = 4 + Math.floor(tension * 6);
        for (let s = 0; s < sweatRate; s++) {
          const sx = devX + 26 + Math.sin(now * 0.01 + s) * 20;
          const sy = devY - 32 + ((now * 0.15 + s * 30) % 45);
          ctx.beginPath();
          ctx.arc(sx, sy, 2 + tension * 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.restore();

    // Store Review Score Live Meter (Top Center)
    const reviewPct = Math.max(2, Math.floor(98 - tension * 86 - depth * 10));
    ctx.save();
    ctx.fillStyle = 'rgba(23, 26, 33, 0.9)';
    ctx.strokeStyle = '#2a475e';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(330, 54, 300, 32, 6);
    ctx.fill();
    ctx.stroke();

    ctx.font = '700 12px ui-monospace, monospace';
    ctx.textAlign = 'left';
    ctx.fillStyle = reviewPct > 60 ? COLOURS.positiveGreen : reviewPct > 35 ? '#d69e2e' : COLOURS.negativeRed;
    const ratingLabel = reviewPct > 80 ? 'Very Positive' : reviewPct > 60 ? 'Mixed' : reviewPct > 35 ? 'Mostly Negative' : 'Overwhelmingly Negative';
    ctx.fillText(`STORE SCORE: ${reviewPct}% (${ratingLabel})`, 344, 74);
    ctx.restore();

    // Giant Multiplier Display
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const multColor = crashed ? COLOURS.negativeRed : cashedOut ? COLOURS.positiveGreen : COLOURS.textLight;
    const multY = 168;

    // Glowing backing
    ctx.font = '900 84px ui-monospace, monospace';
    ctx.fillStyle = multColor;
    ctx.shadowColor = crashed ? COLOURS.negativeRed : cashedOut ? COLOURS.positiveGreen : COLOURS.steamBlue;
    ctx.shadowBlur = running ? 8 + tension * 16 : 4;
    ctx.fillText(formatX(view.currentX100), 480, multY);
    ctx.shadowBlur = 0;

    // Milestones caption banner
    const currentMilestoneIndex = milestone - 1;
    const passedMilestone = running ? MILESTONES[currentMilestoneIndex] : undefined;
    const bannerText = crashed
      ? 'VALVE INVESTIGATION TRIGGERED · CHARGEBACKS EXECUTED'
      : cashedOut
      ? 'LAUNCH PROFITS CASHED OUT · FORUM COMMENTS DISABLED'
      : passedMilestone?.[1] ?? PHASE_LABELS[view.phase];

    ctx.fillStyle = 'rgba(27, 40, 56, 0.85)';
    ctx.strokeStyle = crashed ? COLOURS.negativeRed : cashedOut ? COLOURS.positiveGreen : COLOURS.steamNavy;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(140, 218, 680, 36, 6);
    ctx.fill();
    ctx.stroke();

    ctx.font = '600 15px system-ui, sans-serif';
    ctx.fillStyle = crashed ? COLOURS.negativeRed : cashedOut ? COLOURS.positiveGreen : COLOURS.textLight;
    ctx.fillText(bannerText, 480, 236, 660);

    // Crashed Massive Overwhelmingly Negative Stamp
    if (crashed) {
      ctx.save();
      ctx.translate(480, 290);
      const stampPop = Math.min(1, crashSec / 0.12);
      ctx.scale(1.2 - 0.2 * stampPop, 1.2 - 0.2 * stampPop);
      ctx.rotate(-0.08);

      ctx.strokeStyle = COLOURS.negativeRed;
      ctx.lineWidth = 7;
      ctx.strokeRect(-240, -42, 480, 84);

      ctx.fillStyle = 'rgba(217, 65, 38, 0.2)';
      ctx.fillRect(-240, -42, 480, 84);

      ctx.fillStyle = COLOURS.negativeRed;
      ctx.font = '900 36px ui-monospace, monospace';
      ctx.fillText('OVERWHELMINGLY NEGATIVE', 0, 8);
      ctx.restore();

      // Screen Glass Crack Lines
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(480, 290);
      ctx.lineTo(320, 160);
      ctx.lineTo(260, 90);
      ctx.moveTo(480, 290);
      ctx.lineTo(660, 210);
      ctx.lineTo(750, 140);
      ctx.moveTo(480, 290);
      ctx.lineTo(440, 420);
      ctx.lineTo(390, 500);
      ctx.moveTo(480, 290);
      ctx.lineTo(590, 390);
      ctx.stroke();
      ctx.restore();
    }

    // Stake line / footer badge
    const [line, colour] = stakeLine(view);
    ctx.fillStyle = colour;
    ctx.font = '600 18px system-ui, sans-serif';
    ctx.fillText(line, 480, 488, 860);

    // Small Tagline
    ctx.font = '500 12px ui-monospace, monospace';
    ctx.fillStyle = COLOURS.textMuted;
    ctx.fillText('STEAM REVIEW BOMB · ESCAPE WITH LAUNCH DAY REVENUE BEFORE THE REFUND HORDE ARRIVES', 480, 518, 900);
    ctx.restore();

    ctx.restore();
  }

  return { draw };
}
