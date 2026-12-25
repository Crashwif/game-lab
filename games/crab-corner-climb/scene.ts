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
  bg: '#141724',
  wall: '#1e2438',
  wood: '#3b251a',
  slabRim: '#d8e2ec',
  slabPlastic: 'rgba(215, 235, 255, 0.22)',
  crabBrown: '#8b4513',
  crabShell: '#c06028',
  crabEye: '#ffffff',
  gold: '#ffcc33',
  foil: '#80e5ff',
  cardBg: '#e8dbba',
  text: '#f2f6fc',
  muted: '#94a7c2',
  accent: '#5eead4',
  crashed: '#ff4d6d',
  cashedOut: '#4ade80',
};

const MILESTONES: [x100: number, caption: string][] = [
  [120, 'First 69 copies organized into penny sleeves'],
  [150, 'Collection hits 500 copies; room fills with mail'],
  [200, '1,000 crab cards achieved; local shops notice'],
  [250, 'Online market price spikes from $1 to $38'],
  [300, 'eBay sellers panic and start canceling orders'],
  [500, 'Retail giants offer exclusive early access dibs'],
  [1000, 'Fans demand you ink signatures on live crabs'],
  [10000, 'Single autographed crab sells for $51,100'],
  [100000, 'Celebrity streamers beg to buy your personal copy'],
  [1000000, 'You own literally every brown crab card on Earth'],
];

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const popFont = (w: number, s: number, pop: number) => `${w} ${s * (1 + 0.26 * pop * pop)}px system-ui, sans-serif`;

function stakeLine(view: SceneView): [string, string] {
  const crashed = view.phase === 'crashed';
  if (view.cashoutX100 !== null) {
    return [`Vaulted at ${formatX(view.cashoutX100)} · Gem Mint 10 Secured!`, COLOURS.cashedOut];
  }
  if (view.stake === null) {
    return [crashed ? 'Market collapsed · you watched from afar' : 'Spectating auction · zero credits riding', COLOURS.muted];
  }
  if (crashed) return [`All orders canceled · ${credits(view.stake)} lost to the void`, COLOURS.crashed];
  return [`Cornering the float · ${credits(view.stake)} riding`, COLOURS.accent];
}

interface Shard {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  w: number;
  h: number;
  color: string;
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'chiptune', crash: 'shatter' });

  let previousPhase: SceneView['phase'] | null = null;
  let previousCashout: number | null = null;
  let previousMilestone = 0;
  let shards: Shard[] = [];

  function spawnScatterShards() {
    shards = [];
    for (let i = 0; i < 48; i++) {
      const angle = (Math.PI * 2 * i) / 48 + (Math.random() - 0.5) * 0.4;
      const speed = 180 + Math.random() * 420;
      shards.push({
        x: 480 + (Math.random() - 0.5) * 120,
        y: 280 + (Math.random() - 0.5) * 80,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 120,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 12,
        w: 22 + Math.random() * 26,
        h: 30 + Math.random() * 34,
        color: i % 3 === 0 ? '#ffea79' : i % 3 === 1 ? '#c06028' : '#e2f4ff',
      });
    }
  }

  function drawCrabCard(ctx: CanvasRenderingContext2D, cx: number, cy: number, scale: number, foilPop: number, snap: number) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    // Thick Acrylic Slab Case
    ctx.fillStyle = 'rgba(230, 245, 255, 0.18)';
    ctx.strokeStyle = '#b8d6f2';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(-90, -135, 180, 270, 16);
    ctx.fill();
    ctx.stroke();

    // PSA Grading Header Tab
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(-80, -125, 160, 42, 6);
    ctx.fill();
    ctx.strokeStyle = '#d42b2b';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = '#c81e1e';
    ctx.font = '900 13px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('GEM MT', -72, -108);
    ctx.fillStyle = '#111827';
    ctx.font = '800 11px system-ui';
    ctx.fillText('1999 BROWN CRAB #069', -72, -94);
    ctx.fillStyle = '#b91c1c';
    ctx.font = '900 18px monospace';
    ctx.textAlign = 'right';
    ctx.fillText('10', 70, -100);

    // Card Body
    ctx.fillStyle = COLOURS.cardBg;
    ctx.beginPath();
    ctx.roundRect(-78, -75, 156, 200, 8);
    ctx.fill();
    ctx.strokeStyle = '#85612c';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Card Foil Window
    const grad = ctx.createLinearGradient(-65, -60, 65, 45);
    grad.addColorStop(0, '#53a8b6');
    grad.addColorStop(0.5, `rgba(255, 220, 100, ${0.4 + 0.5 * foilPop})`);
    grad.addColorStop(1, '#68b0ab');
    ctx.fillStyle = grad;
    ctx.fillRect(-66, -65, 132, 100);
    ctx.strokeStyle = '#385e38';
    ctx.lineWidth = 2;
    ctx.strokeRect(-66, -65, 132, 100);

    // Cartoon Brown Crab Monster
    const clawBob = Math.sin(snap * 10) * 12;
    // Left Claw
    ctx.fillStyle = COLOURS.crabShell;
    ctx.beginPath();
    ctx.ellipse(-42, -22 + clawBob, 15, 11, -0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-52, -26 + clawBob, 8, 0, Math.PI * 1.4);
    ctx.lineWidth = 4;
    ctx.strokeStyle = COLOURS.crabBrown;
    ctx.stroke();

    // Right Claw
    ctx.fillStyle = COLOURS.crabShell;
    ctx.beginPath();
    ctx.ellipse(42, -22 - clawBob, 15, 11, 0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(52, -26 - clawBob, 8, -Math.PI * 0.4, Math.PI);
    ctx.lineWidth = 4;
    ctx.strokeStyle = COLOURS.crabBrown;
    ctx.stroke();

    // Crab Legs
    ctx.strokeStyle = COLOURS.crabBrown;
    ctx.lineWidth = 3;
    for (let l = -2; l <= 2; l++) {
      if (l === 0) continue;
      const lx = l * 12;
      ctx.beginPath();
      ctx.moveTo(lx, -5);
      ctx.lineTo(lx * 1.5, 14);
      ctx.lineTo(lx * 1.8, 22);
      ctx.stroke();
    }

    // Crab Shell Body
    ctx.fillStyle = COLOURS.crabBrown;
    ctx.beginPath();
    ctx.ellipse(0, -6, 28, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLOURS.crabShell;
    ctx.beginPath();
    ctx.ellipse(0, -8, 22, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    // Googly Eyes
    ctx.fillStyle = COLOURS.crabEye;
    ctx.beginPath();
    ctx.arc(-10, -22, 6, 0, Math.PI * 2);
    ctx.arc(10, -22, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#111';
    ctx.beginPath();
    ctx.arc(-9 + Math.sin(snap * 4) * 2, -22, 3, 0, Math.PI * 2);
    ctx.arc(11 + Math.sin(snap * 4) * 2, -22, 3, 0, Math.PI * 2);
    ctx.fill();

    // Card attack text
    ctx.fillStyle = '#222';
    ctx.font = 'bold 11px system-ui';
    ctx.textAlign = 'left';
    ctx.fillText('Mud Pinch', -66, 62);
    ctx.textAlign = 'right';
    ctx.fillText('40 HP', 66, 62);
    ctx.font = '9px system-ui';
    ctx.fillStyle = '#555';
    ctx.textAlign = 'center';
    ctx.fillText('Special: Multiplies uncontrollably in closets.', 0, 95);

    // Holofoil sheen reflection
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.beginPath();
    ctx.moveTo(-80, -125);
    ctx.lineTo(-20, -125);
    ctx.lineTo(80, 125);
    ctx.lineTo(20, 125);
    ctx.closePath();
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';

    ctx.restore();
  }

  function drawMailersAndSlabs(ctx: CanvasRenderingContext2D, tension: number, elapsed: number) {
    const stackH = Math.min(14, Math.floor(2 + tension * 12));
    // Left stacks: bubble mailers
    for (let i = 0; i < stackH; i++) {
      const wob = Math.sin(elapsed * 0.004 + i) * (2 + tension * 6);
      ctx.save();
      ctx.translate(90 + wob, 470 - i * 22);
      ctx.rotate((Math.sin(i * 1.7) * 0.07) * (1 + tension));
      ctx.fillStyle = i % 2 === 0 ? '#eab308' : '#ca8a04';
      ctx.fillRect(-65, -10, 130, 20);
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-65, -10, 130, 20);
      // "CRAB CARDS" label
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-20, -7, 40, 14);
      ctx.fillStyle = '#991b1b';
      ctx.font = 'bold 8px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('USPS FRAGILE', 0, 3);
      ctx.restore();
    }

    // Right stacks: acrylic slabs skyscrapers
    for (let i = 0; i < stackH; i++) {
      const wob = Math.cos(elapsed * 0.005 + i) * (2 + tension * 8);
      ctx.save();
      ctx.translate(860 + wob, 470 - i * 20);
      ctx.fillStyle = 'rgba(200, 230, 255, 0.4)';
      ctx.strokeStyle = '#93c5fd';
      ctx.lineWidth = 2;
      ctx.fillRect(-55, -9, 110, 18);
      ctx.strokeRect(-55, -9, 110, 18);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(25, -7, 24, 14);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 8px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('10', 37, 3);
      ctx.restore();
    }
  }

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, _now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(view.currentX100 / 100) / 3);
    audio.update(view.phase, tension);

    const milestoneIndex = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;

    // Trigger audio hooks
    if (previousPhase !== null && running && view.cashoutX100 !== null && previousCashout === null) {
      audio.cashout();
      audio.fx('kaching', 0.85);
    }
    if (crashed && previousPhase !== 'crashed') {
      audio.crash('shatter', previousPhase === null || view.crashAge > 1500);
      spawnScatterShards();
    }
    if (running && previousPhase === 'running' && milestoneIndex > previousMilestone) {
      audio.milestone(milestoneIndex);
      audio.fx('notify', 0.6);
    }
    previousPhase = view.phase;
    previousCashout = view.cashoutX100;
    previousMilestone = milestoneIndex;

    const crashSec = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 14 * clamp01(1 - crashSec / 0.6) ** 2 : running ? tension * 3 * Math.sin(view.elapsed * 0.02) : 0;

    // Background Room
    ctx.save();
    ctx.fillStyle = COLOURS.bg;
    ctx.fillRect(0, 0, 960, 540);

    ctx.translate(shake * (Math.sin(crashSec * 80) || 0), shake * (Math.cos(crashSec * 60) || 0));

    // Wooden sorting desk & shelving
    ctx.fillStyle = COLOURS.wall;
    ctx.fillRect(0, 0, 960, 440);
    ctx.fillStyle = COLOURS.wood;
    ctx.fillRect(0, 440, 960, 100);
    ctx.fillStyle = '#2a1a12';
    ctx.fillRect(0, 440, 960, 6);

    // Wall grid / corkboard shelves
    ctx.strokeStyle = '#2b334d';
    ctx.lineWidth = 1;
    for (let x = 60; x < 900; x += 80) {
      ctx.beginPath();
      ctx.moveTo(x, 40);
      ctx.lineTo(x, 440);
      ctx.stroke();
    }

    // Towering mailers & slabs
    drawMailersAndSlabs(ctx, tension, view.elapsed);

    // Center Stage
    const bounce = running ? Math.sin(view.elapsed * 0.007) * (6 + 14 * tension) : 0;
    const cardY = 270 + bounce;
    const cardScale = 1.05 + tension * 0.2 + depth * 0.1;

    if (!crashed) {
      const snapTick = view.elapsed * 0.006;
      drawCrabCard(ctx, 480, cardY, cardScale, tension, snapTick);

      // Safe lockbox animation if cashed out
      if (view.cashoutX100 !== null) {
        ctx.save();
        ctx.fillStyle = 'rgba(20, 40, 25, 0.7)';
        ctx.beginPath();
        ctx.roundRect(350, cardY - 165, 260, 330, 20);
        ctx.fill();
        ctx.strokeStyle = COLOURS.cashedOut;
        ctx.lineWidth = 6;
        ctx.stroke();
        // Titanium Padlock
        ctx.fillStyle = COLOURS.gold;
        ctx.beginPath();
        ctx.arc(480, cardY - 40, 28, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#111';
        ctx.fillRect(476, cardY - 40, 8, 16);
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 16px system-ui';
        ctx.textAlign = 'center';
        ctx.fillText('TITANIUM VAULT SECURED', 480, cardY + 60);
        ctx.restore();
      }
    } else {
      // Avalanche of shards and canceled orders
      const dt = Math.min(crashSec, 1.4);
      for (const s of shards) {
        const sx = s.x + s.vx * dt;
        const sy = s.y + s.vy * dt + 500 * dt * dt;
        const srot = s.rot + s.vrot * dt;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(srot);
        ctx.fillStyle = s.color;
        ctx.fillRect(-s.w / 2, -s.h / 2, s.w, s.h);
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1;
        ctx.strokeRect(-s.w / 2, -s.h / 2, s.w, s.h);
        ctx.restore();
      }

      // Stamp: MASS CANCELLATION
      ctx.save();
      ctx.translate(480, 270);
      ctx.rotate(-0.16);
      const stampPop = clamp01(crashSec / 0.15);
      ctx.scale(stampPop, stampPop);
      ctx.fillStyle = 'rgba(239, 68, 68, 0.92)';
      ctx.fillRect(-260, -50, 520, 100);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 6;
      ctx.strokeRect(-260, -50, 520, 100);
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 36px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText('SELLER CANCELED ORDER', 0, 12);
      ctx.restore();
    }

    // Top HUD Title
    ctx.textAlign = 'center';
    ctx.fillStyle = COLOURS.text;
    ctx.font = '800 28px system-ui, sans-serif';
    ctx.fillText('CRAB CORNER CLIMB', 480, 42);
    ctx.font = '600 14px system-ui, sans-serif';
    ctx.fillStyle = COLOURS.muted;
    ctx.fillText('TCG SPECULATION VAULT · CORNER THE BROWN CRAB FLOAT', 480, 66);

    // Multiplier Callout
    const popVal = running ? clamp01(1 - Math.log(view.currentX100 / (view.currentX100 * 0.98)) / 0.05) : 0;
    ctx.fillStyle = crashed ? COLOURS.crashed : view.cashoutX100 !== null ? COLOURS.cashedOut : COLOURS.accent;
    ctx.font = popFont(900, 78, popVal);
    ctx.fillText(formatX(view.currentX100), 480, 135);

    // Dynamic Milestone Subtitle
    const currentMilestone = MILESTONES[milestoneIndex - 1];
    ctx.font = '600 20px system-ui, sans-serif';
    ctx.fillStyle = running ? COLOURS.gold : COLOURS.muted;
    const banner = running
      ? currentMilestone
        ? `🔥 ${currentMilestone[1]}`
        : 'Ripping sealed booster boxes...'
      : crashed
      ? 'Vendors panicked · Mail crates collapsed into avalanche'
      : 'Card grading submissions opening soon...';
    ctx.fillText(banner, 480, 455);

    // Player Stake Line
    const [statusText, statusCol] = stakeLine(view);
    ctx.fillStyle = statusCol;
    ctx.font = '700 22px system-ui, sans-serif';
    ctx.fillText(statusText, 480, 502);

    ctx.restore();
  }

  return { draw };
}
