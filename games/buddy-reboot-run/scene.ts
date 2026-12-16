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
  bgStudio: '#0d131f',
  greenScreen: '#00dc64',
  greenGrid: '#00a34a',
  scaffold: '#344158',
  suitBlue: '#1d64ec',
  suitTan: '#c48956',
  gold: '#ffcf33',
  fireOrange: '#ff5c1a',
  crashed: '#ff3b5c',
  cashedOut: '#45f398',
  text: '#ffffff',
  muted: '#8da2c0',
  pinkSlip: '#ff70a6',
};

const MILESTONES: [x100: number, caption: string][] = [
  [120, 'First high-five misses completely'],
  [150, 'Director yells for more witty banter'],
  [200, 'Wire rigs launch them into shaky backflips'],
  [250, 'Pyrotechnic charges singe their suit cuffs'],
  [300, 'Studio executives nod with open checkbooks'],
  [500, 'Stunt sports car bursts through candy glass'],
  [1000, 'Full orchestral chase theme kicks in hard'],
  [10000, 'Sequel rights pre-sell across all continents'],
  [100000, 'Franchise approved for nine spin-off shows'],
  [1000000, 'Billion-dollar box office royalty unlocked'],
];

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function stakeLine(view: SceneView): [text: string, colour: string] {
  const crashed = view.phase === 'crashed';
  if (view.cashoutX100 !== null) {
    return [`Contract Signed at ${formatX(view.cashoutX100)} · Escaped on Backlot Golf Cart!`, COLOURS.cashedOut];
  }
  if (view.stake === null) {
    return [crashed ? 'Audition imploded · Budget zeroed (Spectating)' : 'Audition roll running · No credits risked', COLOURS.muted];
  }
  if (crashed) return [`Rig collapsed! Studio axed your ${credits(view.stake)} contract`, COLOURS.crashed];
  return [`Auditioning live · ${credits(view.stake)} on back-end points`, COLOURS.gold];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'eurodance', crash: 'boom' });

  let previousPhase: SceneView['phase'] | null = null;
  let previousCashout: number | null = null;
  let previousMilestone = 0;
  let lastPyroTick = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(Math.max(1, view.currentX100 / 100)) / 3);
    const milestoneCount = MILESTONES.filter(([x]) => view.currentX100 >= x).length;

    audio.update(view.phase, tension);

    if (previousPhase !== null && running && view.cashoutX100 !== null && previousCashout === null) {
      audio.cashout();
      audio.fx('kaching', 0.9);
      audio.fx('engine', 0.8);
    }
    if (crashed && previousPhase !== 'crashed') {
      audio.crash('boom', previousPhase === null || view.crashAge > 1200);
      audio.fx('clang', 0.85);
    }
    if (running && previousPhase === 'running') {
      if (milestoneCount > previousMilestone) {
        audio.milestone(milestoneCount);
        audio.fx(milestoneCount % 2 === 0 ? 'cheer' : 'camera', 0.7);
      }
      if (now - lastPyroTick > Math.max(180, 500 - tension * 320)) {
        lastPyroTick = now;
        audio.fx(tension > 0.4 ? 'whoosh' : 'pop', 0.25 + 0.45 * tension);
      }
    }
    previousPhase = view.phase;
    previousCashout = view.cashoutX100;
    previousMilestone = milestoneCount;

    const crashAgeSec = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 18 * Math.exp(-crashAgeSec * 3) : running ? (tension > 0.6 ? (tension - 0.6) * 6 : 0) : 0;
    const shakeX = shake * Math.sin(now * 0.08);
    const shakeY = shake * Math.cos(now * 0.09);

    ctx.save();
    ctx.translate(shakeX, shakeY);

    // 1. Studio soundstage background
    ctx.fillStyle = COLOURS.bgStudio;
    ctx.fillRect(0, 0, 960, 540);

    // Green Screen cyclorama in center
    const greenWidth = 680;
    const greenHeight = 270;
    const gx = 140;
    const gy = 150;
    ctx.fillStyle = COLOURS.greenScreen;
    ctx.beginPath();
    ctx.roundRect(gx, gy, greenWidth, greenHeight, 18);
    ctx.fill();

    // Studio Green Screen Tracking Markers (+)
    ctx.strokeStyle = COLOURS.greenGrid;
    ctx.lineWidth = 3;
    for (let mx = gx + 60; mx < gx + greenWidth; mx += 100) {
      for (let my = gy + 45; my < gy + greenHeight; my += 70) {
        ctx.beginPath();
        ctx.moveTo(mx - 10, my);
        ctx.lineTo(mx + 10, my);
        ctx.moveTo(mx, my - 10);
        ctx.lineTo(mx, my + 10);
        ctx.stroke();
      }
    }

    // Studio lighting rig trusses along ceiling
    ctx.fillStyle = COLOURS.scaffold;
    ctx.fillRect(80, 50, 800, 16);
    ctx.fillRect(160, 20, 20, 40);
    ctx.fillRect(780, 20, 20, 40);
    for (let tx = 110; tx < 850; tx += 65) {
      ctx.beginPath();
      ctx.arc(tx, 72, 11, 0, Math.PI * 2);
      ctx.fillStyle = running && (Math.floor(now / 150 + tx) % 3 === 0) ? '#ffea75' : '#4f5e78';
      ctx.fill();
    }

    // Pyrotechnics on the sides escalating with tension
    if (running && tension > 0.1) {
      const pyroHeight = 120 * tension + Math.sin(now * 0.03) * 20;
      for (const px of [160, 780]) {
        const grad = ctx.createLinearGradient(px, gy + greenHeight, px, gy + greenHeight - pyroHeight);
        grad.addColorStop(0, '#ffff80');
        grad.addColorStop(0.4, COLOURS.fireOrange);
        grad.addColorStop(1, 'rgba(255, 40, 0, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(px - 28 * tension, gy + greenHeight);
        ctx.lineTo(px, gy + greenHeight - pyroHeight);
        ctx.lineTo(px + 28 * tension, gy + greenHeight);
        ctx.fill();
      }
    }

    // Center Stage Floor Ramp
    ctx.fillStyle = '#222d3d';
    ctx.beginPath();
    ctx.moveTo(120, 420);
    ctx.lineTo(840, 420);
    ctx.lineTo(880, 455);
    ctx.lineTo(80, 455);
    ctx.closePath();
    ctx.fill();

    // Stunt wire rigs hanging from ceiling
    const wireSway = running ? Math.sin(now * 0.006) * (15 + tension * 35) : 0;
    const actorY = 285 + (running ? Math.sin(now * 0.012) * (14 + tension * 20) : 0);

    // Left Actor (Cocky Hero in Flashy Blue Suit & Aviators)
    const a1x = 410 + (crashed ? -70 : wireSway);
    const a1y = crashed ? 405 : actorY;
    const a2x = 550 + (crashed ? 70 : -wireSway);
    const a2y = crashed ? 405 : actorY - 8;

    // Hanging stunt cables
    if (!crashed) {
      ctx.strokeStyle = '#8fa0b5';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(390, 66);
      ctx.lineTo(a1x, a1y - 35);
      ctx.moveTo(570, 66);
      ctx.lineTo(a2x, a2y - 35);
      ctx.stroke();
    }

    // Draw Actor 1 (Blue Suit)
    ctx.save();
    ctx.translate(a1x, a1y);
    if (crashed) ctx.rotate(-1.2);
    // Torso / Suit
    ctx.fillStyle = COLOURS.suitBlue;
    ctx.fillRect(-22, -18, 44, 46);
    // White shirt & red tie
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(-10, -18);
    ctx.lineTo(0, 0);
    ctx.lineTo(10, -18);
    ctx.fill();
    ctx.fillStyle = '#e62424';
    ctx.fillRect(-3, -12, 6, 22);
    // Head
    ctx.fillStyle = '#ffbe8f';
    ctx.beginPath();
    ctx.arc(0, -32, 16, 0, Math.PI * 2);
    ctx.fill();
    // Hair
    ctx.fillStyle = '#2d1b09';
    ctx.beginPath();
    ctx.arc(0, -38, 15, Math.PI, Math.PI * 2);
    ctx.fill();
    // Sunglasses (Aviators)
    ctx.fillStyle = '#111111';
    ctx.fillRect(-12, -34, 11, 7);
    ctx.fillRect(1, -34, 11, 7);
    // Arms / Prop Gun
    ctx.fillStyle = COLOURS.suitBlue;
    ctx.fillRect(-34, -14, 14, 28);
    ctx.fillRect(18, -14, 22, 12);
    // Gold Watch
    ctx.fillStyle = COLOURS.gold;
    ctx.fillRect(28, -14, 6, 12);
    ctx.restore();

    // Draw Actor 2 (Gruff Detective in Tan Trenchcoat & Badge)
    ctx.save();
    ctx.translate(a2x, a2y);
    if (crashed) ctx.rotate(1.3);
    // Torso / Tan Suit
    ctx.fillStyle = COLOURS.suitTan;
    ctx.fillRect(-24, -18, 48, 50);
    // Collar & Badge
    ctx.fillStyle = '#333333';
    ctx.fillRect(-4, -18, 8, 26);
    ctx.fillStyle = COLOURS.gold;
    ctx.beginPath();
    ctx.arc(14, -2, 6, 0, Math.PI * 2);
    ctx.fill();
    // Head
    ctx.fillStyle = '#f0a87a';
    ctx.beginPath();
    ctx.arc(0, -32, 17, 0, Math.PI * 2);
    ctx.fill();
    // Moustache & scowl
    ctx.fillStyle = '#533c2a';
    ctx.fillRect(-10, -38, 20, 6); // hair rim
    ctx.fillRect(-9, -26, 18, 5); // moustache
    // Arms / Holster stance
    ctx.fillStyle = COLOURS.suitTan;
    ctx.fillRect(18, -14, 14, 30);
    ctx.fillRect(-34, -14, 18, 12);
    ctx.restore();

    // High five sparks or bickering speech bubble
    if (running && tension > 0.05) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(435, actorY - 80, 90, 32, 10);
      ctx.fill();
      ctx.fillStyle = '#1e2430';
      ctx.font = '700 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      const banter = tension > 0.6 ? '"WE ESCALATE!"' : '"STICK TO SCRIPT!"';
      ctx.fillText(banter, 480, actorY - 60);
    }

    // Flying sports car stunt silhouette if tension > 0.7
    if (running && tension > 0.65) {
      const carProg = ((now * 0.0018) % 3) - 1;
      const carX = 480 + carProg * 500;
      const carY = 180 - Math.sin(clamp01(carProg + 0.5) * Math.PI) * 70;
      ctx.save();
      ctx.translate(carX, carY);
      ctx.rotate(carProg * 0.35);
      ctx.fillStyle = '#e81d1d';
      ctx.fillRect(-45, -12, 90, 24);
      ctx.fillStyle = '#222';
      ctx.beginPath();
      ctx.arc(-26, 12, 11, 0, Math.PI * 2);
      ctx.arc(26, 12, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // CASHOUT CELEBRATION (Speeding Gold Golf Cart!)
    if (view.cashoutX100 !== null) {
      const cartX = 480 + Math.min(220, (now * 0.15) % 300);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.fillRect(0, 0, 960, 540);

      // Gold Contract Binder & Golf Cart
      ctx.save();
      ctx.translate(cartX, 390);
      ctx.fillStyle = COLOURS.gold;
      ctx.fillRect(-65, -30, 130, 45); // Golf cart base
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-50, -60, 8, 32); // roof poles
      ctx.fillRect(40, -60, 8, 32);
      ctx.fillRect(-60, -65, 120, 10); // roof
      ctx.fillStyle = '#1a1a1a';
      ctx.beginPath();
      ctx.arc(-35, 15, 14, 0, Math.PI * 2);
      ctx.arc(35, 15, 14, 0, Math.PI * 2);
      ctx.fill();

      // Signed Contract Binder
      ctx.fillStyle = '#ffd700';
      ctx.fillRect(-15, -42, 30, 22);
      ctx.fillStyle = '#000';
      ctx.font = '900 10px monospace';
      ctx.fillText('9-PICTURE', 0, -28);
      ctx.restore();

      ctx.fillStyle = COLOURS.cashedOut;
      ctx.font = '800 32px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('MULTI-PICTURE DEAL SECURED!', 480, 110);
    }

    // CRASH OVERLAY: Rig collapse, Styrofoam rubble & Pink Slip
    if (crashed) {
      ctx.fillStyle = 'rgba(255, 40, 60, 0.22)';
      ctx.fillRect(0, 0, 960, 540);

      // Styrofoam rubble chunks
      ctx.fillStyle = '#e8ecf2';
      for (let i = 0; i < 9; i++) {
        const rx = 360 + (i * 37) % 240;
        const ry = 420 - (i * 19) % 50;
        ctx.fillRect(rx, ry, 34, 22);
      }

      // Large Pink Slip envelope falling / pinned
      ctx.save();
      ctx.translate(480, 260);
      ctx.rotate(-0.06);
      ctx.fillStyle = COLOURS.pinkSlip;
      ctx.fillRect(-180, -70, 360, 140);
      ctx.strokeStyle = '#b0103e';
      ctx.lineWidth = 4;
      ctx.strokeRect(-180, -70, 360, 140);

      ctx.fillStyle = '#ffffff';
      ctx.font = '900 36px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('STUDIO PINK SLIP', 0, -22);
      ctx.fillStyle = '#4a081a';
      ctx.font = '700 18px monospace';
      ctx.fillText('BUDGET TERMINATED · PRODUCTION AXED', 0, 15);
      ctx.fillStyle = '#b0103e';
      ctx.font = '800 22px system-ui, sans-serif';
      ctx.fillText('STUNT PROPS DETONATED', 0, 45);
      ctx.restore();
    }

    // HUD Header & Multiplier Display
    ctx.textAlign = 'center';
    ctx.fillStyle = COLOURS.text;
    ctx.font = '900 32px system-ui, sans-serif';
    ctx.fillText('BUDDY REBOOT RUN', 480, 42);

    ctx.fillStyle = COLOURS.muted;
    ctx.font = '600 14px system-ui, sans-serif';
    ctx.fillText('STAGE 4 · HOLLYWOOD EXPLOSIVE BACKLOT AUDITION', 480, 64);

    // Big central/top multiplier
    const multColor = crashed ? COLOURS.crashed : view.cashoutX100 !== null ? COLOURS.cashedOut : COLOURS.gold;
    ctx.fillStyle = multColor;
    const punch = running ? 1 + tension * 0.12 : 1;
    ctx.font = `900 ${Math.floor(70 * punch)}px ui-monospace, monospace`;
    ctx.fillText(formatX(view.currentX100), 480, 130);

    // Milestone ticker caption
    const activeMilestone = running ? MILESTONES[milestoneCount - 1] : undefined;
    const tickerCaption = activeMilestone ? activeMilestone[1] : (crashed ? 'Production cancelled' : 'Awaiting Director "ACTION"');
    ctx.fillStyle = running ? '#ffffff' : COLOURS.muted;
    ctx.font = '600 20px system-ui, sans-serif';
    ctx.fillText(tickerCaption, 480, 482);

    // Stake line
    const [lineText, lineCol] = stakeLine(view);
    ctx.fillStyle = lineCol;
    ctx.font = '700 21px system-ui, sans-serif';
    ctx.fillText(lineText, 480, 514);

    // Director's Clapboard status badge (top right)
    ctx.fillStyle = '#1e2838';
    ctx.beginPath();
    ctx.roundRect(790, 15, 145, 52, 8);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 13px monospace';
    ctx.fillText(running ? 'TAKE #04 [LIVE]' : 'STATUS: CUT', 862, 38);
    ctx.fillStyle = running ? '#00dc64' : (crashed ? COLOURS.crashed : COLOURS.gold);
    ctx.font = '800 14px monospace';
    ctx.fillText(`TENSION ${(tension * 100).toFixed(0)}%`, 862, 56);

    ctx.restore();
  }

  return { draw };
}
