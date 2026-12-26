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
  bgTop: '#0b1021',
  bgFloor: '#181f3b',
  gridLine: '#2b3b6e',
  accent: '#ffd13b',
  scissors: '#e2e8f0',
  scissorsHandle: '#ff3d68',
  text: '#ffffff',
  muted: '#8e9eb8',
  crashed: '#ff496a',
  cashedOut: '#38ef7d',
  goldMaster: '#ffd700',
  paper: '#f8fafc',
};

const PHASE_LABELS: Record<SceneView['phase'], string> = {
  waiting: 'Calibrating Mocap Rig...',
  betting: 'Place Bets · Prepare Garden Shears',
  running: 'SNIPPING STUDIO BLOAT',
  crashed: '40 YEARS OF WATER PHYSICS ADDED',
};

const MILESTONES: [x100: number, caption: string][] = [
  [120, 'Snip away the five-million dollar palm tree physics'],
  [150, 'Cut the studio catering sushi budget in half'],
  [200, 'Replace orchestra recording with synthesizer tape'],
  [250, 'Downgrade 4K mud splatters to medium resolution'],
  [300, 'CFO starts crying tears of relief into ledger'],
  [500, 'Cut celebrity radio DJ down to ten soundbites'],
  [1000, 'Budget reduced to reasonable nine figures'],
  [10000, 'Game runs on potato PC at smooth sixty frames'],
  [100000, 'Development team goes home at five on Friday'],
  [1000000, 'President of Video Games declares total solvency'],
];

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function stakeLine(view: SceneView): [string, string] {
  const crashed = view.phase === 'crashed';
  if (view.cashoutX100 !== null) {
    return [
      `SHIPPED GOLD MASTER AT ${formatX(view.cashoutX100)} · ${crashed ? 'ESCAPED INVOICE CRUSH' : 'ON SHELVES FOR $60'}`,
      COLOURS.cashedOut,
    ];
  }
  if (view.stake === null) {
    return [crashed ? 'Mocap Crane Toppled · Watched From Studio Bleachers' : 'Watching Budget Balloon · No Credits Riding', COLOURS.muted];
  }
  if (crashed) return [`Crushed under studio debt · ${credits(view.stake)} lost to invoices`, COLOURS.crashed];
  return [`Chopping bloat with ${credits(view.stake)} committed`, COLOURS.accent];
}

interface PaperParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vRot: number;
  w: number;
  h: number;
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'chiptune', crash: 'slam' });

  let previousPhase: SceneView['phase'] | null = null;
  let previousCashout: number | null = null;
  let previousMilestone = 0;
  let lastSnip = 0;

  const papers: PaperParticle[] = Array.from({ length: 28 }, (_, i) => ({
    x: (i * 37) % 960,
    y: (i * 23) % 400 + 70,
    vx: -2 - (i % 4),
    vy: (i % 3) - 1,
    rot: i * 0.4,
    vRot: 0.05 * ((i % 5) - 2),
    w: 12 + (i % 8),
    h: 8 + (i % 6),
  }));

  function drawCritic(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    runCycle: number,
    snipAngle: number,
    isEscaped: boolean,
    isCrashed: boolean,
  ): void {
    ctx.save();
    ctx.translate(x, y);

    if (isCrashed) {
      // Critic flat on the floor with spiral glasses
      ctx.fillStyle = '#64748b';
      ctx.fillRect(-30, 20, 60, 16);
      ctx.fillStyle = '#f87171';
      ctx.beginPath();
      ctx.arc(35, 18, 14, 0, Math.PI * 2);
      ctx.fill();
      // Broken glasses
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3;
      ctx.strokeRect(30, 12, 10, 8);
      ctx.strokeRect(43, 12, 10, 8);
      ctx.restore();
      return;
    }

    if (isEscaped) {
      // Strolling smugly holding gold master DVD
      const bob = Math.sin(runCycle * 0.5) * 4;
      ctx.translate(0, bob);
      // Legs leisurely walking
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-6, 20);
      ctx.lineTo(-12, 42);
      ctx.moveTo(6, 20);
      ctx.lineTo(14, 42);
      ctx.stroke();

      // Tweed jacket & body
      ctx.fillStyle = '#92400e';
      ctx.beginPath();
      ctx.roundRect(-16, -10, 32, 34, 6);
      ctx.fill();

      // Head
      ctx.fillStyle = '#fed7aa';
      ctx.beginPath();
      ctx.arc(0, -22, 15, 0, Math.PI * 2);
      ctx.fill();

      // Messy critic hair
      ctx.fillStyle = '#451a03';
      ctx.beginPath();
      ctx.arc(0, -28, 13, Math.PI, 0);
      ctx.fill();

      // Round glasses
      ctx.strokeStyle = '#0f172a';
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(5, -22, 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fill();

      // Whistling mouth
      ctx.fillStyle = '#7c2d12';
      ctx.beginPath();
      ctx.arc(10, -15, 2.5, 0, Math.PI * 2);
      ctx.fill();

      // Holding DVD Case with "GOLD MASTER" sticker
      ctx.save();
      ctx.translate(24, 0);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, -20, 26, 36);
      ctx.fillStyle = '#ffd700';
      ctx.beginPath();
      ctx.arc(13, -2, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#000000';
      ctx.font = 'bold 7px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText('GOLD', 13, -4);
      ctx.fillText('60$', 13, 3);
      ctx.restore();

      ctx.restore();
      return;
    }

    // Running & Snipping Critic
    const legSwing = Math.sin(runCycle) * 22;
    const legSwing2 = -legSwing;
    const bodyBob = Math.abs(Math.sin(runCycle)) * 6;
    ctx.translate(0, -bodyBob);

    // Legs
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, 18);
    ctx.lineTo(-6 + legSwing, 46);
    ctx.moveTo(6, 18);
    ctx.lineTo(6 + legSwing2, 46);
    ctx.stroke();

    // Tweed jacket
    ctx.fillStyle = '#b45309';
    ctx.beginPath();
    ctx.roundRect(-18, -12, 36, 34, 6);
    ctx.fill();

    // Red necktie flapping behind
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.moveTo(-4, -6);
    ctx.lineTo(-24 - Math.sin(runCycle * 2) * 5, -2);
    ctx.lineTo(-4, 4);
    ctx.fill();

    // Head
    ctx.fillStyle = '#fed7aa';
    ctx.beginPath();
    ctx.arc(4, -24, 16, 0, Math.PI * 2);
    ctx.fill();

    // Disheveled critic hair
    ctx.fillStyle = '#451a03';
    ctx.beginPath();
    ctx.arc(2, -30, 15, Math.PI * 0.9, 0.1);
    ctx.fill();

    // Giant Round Glasses with shine
    ctx.strokeStyle = '#020617';
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(10, -24, 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(2, -24, 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fill();

    // Determined grin
    ctx.strokeStyle = '#7c2d12';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(10, -16, 4, 0.1, Math.PI * 0.9);
    ctx.stroke();

    // Giant Garden Shears (Cardboard budget shears)
    ctx.save();
    ctx.translate(14, 4);

    // Handles
    ctx.fillStyle = COLOURS.scissorsHandle;
    ctx.beginPath();
    ctx.roundRect(-18, 2, 16, 6, 2);
    ctx.roundRect(-18, -8, 16, 6, 2);
    ctx.fill();

    // Top Blade
    ctx.save();
    ctx.rotate(-snipAngle);
    ctx.fillStyle = COLOURS.scissors;
    ctx.beginPath();
    ctx.moveTo(0, -2);
    ctx.lineTo(46, -10);
    ctx.lineTo(40, -1);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();

    // Bottom Blade
    ctx.save();
    ctx.rotate(snipAngle);
    ctx.fillStyle = COLOURS.scissors;
    ctx.beginPath();
    ctx.moveTo(0, 2);
    ctx.lineTo(46, 10);
    ctx.lineTo(40, 1);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();

    // Hinge screw
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
    ctx.restore();
  }

  function drawBackground(ctx: CanvasRenderingContext2D, elapsed: number, tension: number, crashed: boolean): void {
    // Studio gradient
    const grad = ctx.createLinearGradient(0, 0, 0, 540);
    grad.addColorStop(0, crashed ? '#260911' : COLOURS.bgTop);
    grad.addColorStop(0.65, '#131b38');
    grad.addColorStop(1, COLOURS.bgFloor);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 960, 540);

    // Ceiling mocap trusses and red tracking cameras
    ctx.strokeStyle = '#223055';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 50);
    ctx.lineTo(960, 50);
    ctx.moveTo(0, 75);
    ctx.lineTo(960, 75);
    for (let x = 0; x < 960; x += 40) {
      ctx.moveTo(x, 50);
      ctx.lineTo(x + 20, 75);
      ctx.lineTo(x + 40, 50);
    }
    ctx.stroke();

    // Mocap tracking cameras with blinking red LEDs
    for (let i = 80; i < 960; i += 160) {
      ctx.fillStyle = '#334155';
      ctx.fillRect(i - 8, 75, 16, 14);
      const blink = Math.sin(elapsed * 0.008 + i) > 0.1;
      ctx.fillStyle = blink ? (crashed ? '#ff1e44' : '#ff4444') : '#471414';
      ctx.beginPath();
      ctx.arc(i, 89, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Floor mocap perspective grid scrolling left
    const floorY = 360;
    const speed = crashed ? 0 : 250 + tension * 450;
    const scrollOffset = (elapsed * 0.001 * speed) % 60;

    ctx.strokeStyle = crashed ? '#4c1d2d' : COLOURS.gridLine;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    // Horizontal floor grid lines
    for (let y = floorY; y <= 540; y += 24) {
      ctx.moveTo(0, y);
      ctx.lineTo(960, y);
    }
    // Vertical perspective lines
    for (let x = -60 + scrollOffset; x < 1020; x += 60) {
      ctx.moveTo(x, floorY);
      ctx.lineTo(x - 80, 540);
    }
    ctx.stroke();

    // Giant Hollywood Soundstage background signage
    ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
    ctx.font = '900 68px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText('STAGE 404: QUAD-A HYPER-PRODUCTION', 480, 160);

    // Mocap horse / diamond wireframe drifting past
    if (!crashed) {
      const propX = 960 - ((elapsed * 0.28) % 1200);
      ctx.save();
      ctx.translate(propX, 290);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      // Wireframe horse body
      ctx.strokeRect(-30, -20, 60, 30);
      ctx.moveTo(30, -10);
      ctx.lineTo(45, -35);
      ctx.lineTo(55, -32);
      ctx.lineTo(35, 10);
      ctx.stroke();
      // Mocap tracking balls
      ctx.fillStyle = '#38bdf8';
      for (const [bx, by] of [[-30, -20], [30, -20], [-30, 10], [30, 10], [45, -35], [55, -32]]) {
        ctx.beginPath();
        ctx.arc(bx, by, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.font = '600 11px system-ui';
      ctx.fillStyle = '#38bdf8';
      ctx.fillText('$85M MOCAP STALLION', 0, -32);
      ctx.restore();
    }
  }

  function drawCutInvoices(ctx: CanvasRenderingContext2D, elapsed: number, crashed: boolean): void {
    if (crashed) return;
    for (let i = 0; i < papers.length; i++) {
      const p = papers[i]!;
      p.x += p.vx;
      p.y += Math.sin(elapsed * 0.005 + i) * 0.8;
      p.rot += p.vRot;
      if (p.x < -30) {
        p.x = 980 + Math.random() * 50;
        p.y = 220 + Math.random() * 140;
      }

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = COLOURS.paper;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-p.w / 2 + 2, -p.h / 2 + 2, p.w - 4, 2);
      ctx.restore();
    }
  }

  function drawCraneCrash(ctx: CanvasRenderingContext2D, age: number): void {
    const fallT = clamp01(age / 0.8);
    const angle = fallT * (Math.PI * 0.38);

    ctx.save();
    ctx.translate(760, 420);
    ctx.rotate(angle);

    // Crane Mast
    ctx.strokeStyle = '#e11d48';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -320);
    ctx.stroke();

    // Crane Boom & cables
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#fbbf24';
    ctx.beginPath();
    ctx.moveTo(0, -320);
    ctx.lineTo(-240, -290);
    ctx.stroke();

    // Water Physics Tank hanging off crane
    ctx.fillStyle = 'rgba(56, 189, 248, 0.7)';
    ctx.fillRect(-270, -280, 60, 50);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 9px system-ui';
    ctx.fillText('WATER FX', -240, -250);

    ctx.restore();

    // Giant Delayed Invoices blizzard falling
    const invoiceCount = Math.min(60, Math.floor(age * 80));
    ctx.fillStyle = '#ffffff';
    for (let j = 0; j < invoiceCount; j++) {
      const px = 200 + ((j * 123) % 650);
      const py = 50 + ((j * 67 + age * 300) % 450);
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(j * 0.4);
      ctx.fillRect(-14, -8, 28, 16);
      ctx.fillStyle = '#dc2626';
      ctx.font = 'bold 8px system-ui';
      ctx.fillText('PAST DUE', -10, 2);
      ctx.fillStyle = '#ffffff';
      ctx.restore();
    }
  }

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, _now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const tension = clamp01(1 - 100 / view.currentX100);
    const isEscaped = view.cashoutX100 !== null;

    audio.update(view.phase, tension);

    const milestoneIndex = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;

    // Audio triggers
    if (previousPhase !== null && running && isEscaped && previousCashout === null) {
      audio.cashout();
      audio.fx('kaching', 0.85);
    }
    if (crashed && previousPhase !== 'crashed') {
      audio.crash('slam', previousPhase === null || view.crashAge > 1500);
      audio.fx('clang', 0.8);
    }
    if (running && previousPhase === 'running') {
      if (milestoneIndex > previousMilestone) {
        audio.milestone(milestoneIndex);
        audio.fx('whoosh', 0.75);
      }
      // Rhythmic snip sound every 380ms down to 180ms
      const snipInterval = Math.max(160, 380 - tension * 200);
      if (view.elapsed - lastSnip > snipInterval) {
        lastSnip = view.elapsed;
        if (!isEscaped) audio.fx('click', 0.5 + 0.4 * tension);
      }
    }

    previousPhase = view.phase;
    previousCashout = view.cashoutX100;
    previousMilestone = milestoneIndex;

    const crashSec = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 14 * clamp01(1 - crashSec / 0.5) ** 2 : 0;

    ctx.save();
    ctx.translate(shake * Math.sin(crashSec * 60), shake * Math.sin(crashSec * 45));

    // Render environment
    drawBackground(ctx, view.elapsed, tension, crashed);
    drawCutInvoices(ctx, view.elapsed, crashed);

    if (crashed) {
      drawCraneCrash(ctx, crashSec);
    }

    // Critic position & snip animation
    const runCycle = view.elapsed * 0.016;
    const snipAngle = 0.15 + 0.35 * Math.abs(Math.sin(runCycle * 2.5));
    const criticX = isEscaped ? 540 : 380;
    const criticY = 350;

    drawCritic(ctx, criticX, criticY, runCycle, snipAngle, isEscaped, crashed);

    // Floating Budget Counter / Multiplier banner
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Header Title
    ctx.fillStyle = COLOURS.text;
    ctx.font = '800 36px system-ui, sans-serif';
    ctx.fillText('BUDGET CHOPPER RUN', 480, 40);

    ctx.fillStyle = COLOURS.muted;
    ctx.font = '600 15px system-ui, sans-serif';
    ctx.fillText('CHOP THE $400M BLOAT · SHIP A COMPACT $60 CLASSIC', 480, 68);

    // Big central Multiplier
    const multColor = crashed ? COLOURS.crashed : isEscaped ? COLOURS.cashedOut : COLOURS.accent;
    ctx.fillStyle = multColor;
    ctx.font = '900 88px ui-monospace, monospace';
    ctx.fillText(formatX(view.currentX100), 480, 142);

    // Dynamic spending slashed badge
    const budgetSlashedMillions = Math.floor((view.currentX100 / 100) * 42);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.roundRect(330, 192, 300, 32, 16);
    ctx.fill();

    ctx.fillStyle = '#38bdf8';
    ctx.font = '700 15px system-ui';
    ctx.fillText(`✂ $${budgetSlashedMillions}M EXCESS BUDGET EXCISED`, 480, 208);

    // Milestone ticker / Subtitle
    const currentMilestone = running ? MILESTONES[milestoneIndex - 1] : undefined;
    const statusText = currentMilestone?.[1] ?? PHASE_LABELS[view.phase];
    ctx.fillStyle = crashed ? COLOURS.crashed : COLOURS.text;
    ctx.font = '700 24px system-ui, sans-serif';
    ctx.fillText(statusText, 480, 442, 880);

    // Stake line
    const [line, colour] = stakeLine(view);
    ctx.fillStyle = colour;
    ctx.font = '700 21px system-ui, sans-serif';
    ctx.fillText(line, 480, 485, 880);

    // Safe Gold Master Escaped stamp overlay
    if (isEscaped && !crashed) {
      ctx.save();
      ctx.translate(140, 110);
      ctx.rotate(-0.15);
      ctx.fillStyle = COLOURS.goldMaster;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.fillRect(-80, -32, 160, 64);
      ctx.strokeRect(-80, -32, 160, 64);
      ctx.fillStyle = '#000000';
      ctx.font = '900 20px system-ui';
      ctx.fillText('GOLD MASTER', 0, -8);
      ctx.font = '800 13px system-ui';
      ctx.fillText('SHIPPED TO STORES', 0, 14);
      ctx.restore();
    }

    ctx.restore();
  }

  return { draw };
}
