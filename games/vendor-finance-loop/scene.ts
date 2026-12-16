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

const MILESTONES: [x100: number, caption: string][] = [
  [120, 'First invoice prints with zero interest terms'],
  [150, 'Leather jacket gets upgraded gold zippers'],
  [200, 'Conveyor belt speeds up with GPU crates'],
  [250, 'Larry Ellison signs IOUs on cocktail napkins'],
  [300, 'Wall Street upgrades guidance to infinity'],
  [500, 'Liquid cooling line springs an invoice leak'],
  [1000, 'Circular money fountain forms in the boardroom'],
  [10000, 'Automated AI accountant approves everything'],
  [100000, 'Data center powered purely by promissory notes'],
  [1000000, 'Perpetual GDP engine breaks known physics'],
];

const COLOURS = {
  bg: '#080a14',
  grid: '#1a1d36',
  neonGreen: '#00ff9d',
  neonCyan: '#00e5ff',
  neonGold: '#ffd000',
  leather: '#181822',
  crashed: '#ff3366',
  cashedOut: '#39ffaa',
  text: '#f0f5ff',
  muted: '#8e9bbb',
};

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function stakeLine(view: SceneView): [text: string, colour: string] {
  const crashed = view.phase === 'crashed';
  if (view.cashoutX100 !== null) {
    return [`10-K Filed! Cashed out at ${formatX(view.cashoutX100)} · Revenue booked`, COLOURS.cashedOut];
  }
  if (view.stake === null) {
    return [crashed ? 'SEC raid witnessed · 0 credits lost' : 'Observing loop · no credits committed', COLOURS.muted];
  }
  if (crashed) {
    return [`Audit caught you · lost ${credits(view.stake)} in synthetic paper`, COLOURS.crashed];
  }
  return [`Funding the circular loop · ${credits(view.stake)} committed`, COLOURS.neonGold];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'synthwave', crash: 'shatter' });

  let prevPhase: SceneView['phase'] | null = null;
  let prevCashout: number | null = null;
  let prevMilestone = 0;
  let tickCounter = 0;

  // Particle pool for money/invoices
  const bills: { x: number; y: number; vx: number; vy: number; rot: number; spin: number; tag: string }[] = [];
  for (let i = 0; i < 28; i++) {
    bills.push({
      x: 340 + Math.random() * 280,
      y: 280 + Math.random() * 80,
      vx: (Math.random() - 0.5) * 2,
      vy: (Math.random() - 0.5) * 2,
      rot: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.1,
      tag: i % 2 === 0 ? '$' : 'IOU',
    });
  }

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, _now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(view.currentX100 / 100) / 3);
    const milestoneIdx = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;

    audio.update(view.phase, tension);

    if (prevPhase !== null && running && view.cashoutX100 !== null && prevCashout === null) {
      audio.cashout();
      audio.fx('kaching', 0.9);
    }
    if (crashed && prevPhase !== 'crashed') {
      audio.crash('shatter', prevPhase === null || view.crashAge > 1500);
      audio.fx('siren', 0.8);
    }
    if (running && prevPhase === 'running') {
      if (milestoneIdx > prevMilestone) {
        audio.milestone(milestoneIdx);
        audio.fx('ding', 0.7);
      }
      tickCounter += 1;
      if (tickCounter % Math.max(8, Math.floor(25 - tension * 18)) === 0 && view.cashoutX100 === null) {
        audio.fx('coin', 0.25 + 0.45 * tension);
      }
    }

    prevPhase = view.phase;
    prevCashout = view.cashoutX100;
    prevMilestone = milestoneIdx;

    const crashAge = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 14 * clamp01(1 - crashAge / 0.6) ** 2 : 0;
    const beltSpeed = running ? (1.5 + tension * 6 + depth * 3) : 0.4;
    const loopTime = (view.elapsed / 1000) * beltSpeed;

    ctx.save();
    ctx.fillStyle = COLOURS.bg;
    ctx.fillRect(0, 0, 960, 540);
    if (shake > 0) {
      ctx.translate(shake * Math.sin(crashAge * 80), shake * Math.sin(crashAge * 65));
    }

    // Synthwave Floor Grid & Wall LED Tickers
    ctx.strokeStyle = COLOURS.grid;
    ctx.lineWidth = 1;
    for (let x = 0; x < 960; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 380);
      ctx.lineTo(480 + (x - 480) * 2.8, 540);
      ctx.stroke();
    }
    for (let y = 380; y <= 540; y += 30) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(960, y);
      ctx.stroke();
    }

    // Server Skyscraper Racks (Left and Right)
    const rackHeight = 220 + tension * 90;
    const drawRacks = (rx: number, isRight: boolean) => {
      ctx.fillStyle = '#111322';
      ctx.fillRect(rx, 380 - rackHeight, 130, rackHeight);
      ctx.strokeStyle = '#222644';
      ctx.strokeRect(rx, 380 - rackHeight, 130, rackHeight);
      for (let ly = 380 - rackHeight + 10; ly < 370; ly += 18) {
        ctx.fillStyle = crashed ? COLOURS.crashed : (Math.sin(loopTime * 5 + ly) > 0 ? COLOURS.neonCyan : COLOURS.neonGreen);
        ctx.fillRect(rx + (isRight ? 18 : 10), ly, 14, 5);
        ctx.fillRect(rx + (isRight ? 40 : 32), ly, 60, 5);
      }
    };
    drawRacks(30, false);
    drawRacks(800, true);

    // Wall holographic ribbon ticker
    ctx.fillStyle = '#0f132b';
    ctx.fillRect(180, 20, 600, 36);
    ctx.strokeStyle = COLOURS.neonCyan;
    ctx.strokeRect(180, 20, 600, 36);
    ctx.fillStyle = COLOURS.neonCyan;
    ctx.font = '600 13px ui-monospace, monospace';
    ctx.textAlign = 'center';
    const tickerMsg = crashed
      ? 'SEC AUDIT IN PROGRESS · RECURSIVE DEBT DEFAULTED · ALL GUIDANCE HALTED'
      : running
      ? `INFINITY LINE ACTIVE · NV-CREDIT ➔ ORCL-CLOUD ➔ RECURSIVE GPU PURCHASE · TENSION ${Math.floor(tension * 100)}%`
      : 'INITIALIZING SYNTHETIC VENDOR BALANCE SHEET · READY';
    ctx.fillText(tickerMsg, 480, 42);

    // Conveyor Belt Loop
    const cx = 480;
    const cy = 345;
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, cy, 210, 42, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#1e2238';
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = crashed ? COLOURS.crashed : (tension > 0.6 ? COLOURS.neonGold : COLOURS.neonGreen);
    ctx.stroke();

    // Conveyor rollers
    for (let i = 0; i < 16; i++) {
      const angle = (i / 16) * Math.PI * 2 + loopTime * 2.5;
      const rx = cx + Math.cos(angle) * 190;
      const ry = cy + Math.sin(angle) * 36;
      ctx.fillStyle = '#3a4166';
      ctx.beginPath();
      ctx.arc(rx, ry, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Giant Golden Credit Card circling on the loop
    const cardAngle = loopTime * 3;
    const cardX = cx + Math.cos(cardAngle) * 180;
    const cardY = cy + Math.sin(cardAngle) * 32 - 10;
    ctx.save();
    ctx.translate(cardX, cardY);
    ctx.rotate(Math.sin(cardAngle) * 0.3);
    ctx.fillStyle = crashed ? '#44222a' : COLOURS.neonGold;
    ctx.fillRect(-28, -16, 56, 32);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-28, -16, 56, 32);
    ctx.fillStyle = '#000';
    ctx.fillRect(-24, -10, 10, 8); // chip
    ctx.font = '700 8px monospace';
    ctx.fillText('$999B', 4, 6);
    ctx.restore();

    // Executive Left: Jensen (Leather Jacket + Silver Hair)
    ctx.save();
    const jx = 265;
    const jy = 300;
    const jBob = Math.sin(loopTime * 4) * 4;
    // Body & Leather Jacket
    ctx.fillStyle = COLOURS.leather;
    ctx.fillRect(jx - 24, jy + jBob, 48, 64);
    // Gold zipper
    ctx.strokeStyle = milestoneIdx >= 2 ? COLOURS.neonGold : '#888';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(jx, jy + jBob);
    ctx.lineTo(jx, jy + jBob + 50);
    ctx.stroke();
    // Head & Glasses
    ctx.fillStyle = '#f5c6a5';
    ctx.beginPath();
    ctx.arc(jx, jy - 14 + jBob, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#dcdde1'; // silver hair
    ctx.fillRect(jx - 18, jy - 34 + jBob, 36, 14);
    ctx.fillStyle = '#111'; // black sunglasses
    ctx.fillRect(jx - 12, jy - 16 + jBob, 24, 8);
    // Arm pushing cash stack
    ctx.fillStyle = COLOURS.leather;
    ctx.fillRect(jx + 16, jy + 12 + jBob, 28, 12);
    ctx.fillStyle = COLOURS.neonGreen;
    ctx.fillRect(jx + 40, jy + 8 + jBob, 22, 16);
    ctx.fillStyle = '#000';
    ctx.font = '700 9px monospace';
    ctx.fillText('CASH', jx + 42, jy + 20 + jBob);
    ctx.restore();

    // Executive Right: Larry (Bearded Executive with GPU Vending Machine)
    ctx.save();
    const lx = 695;
    const ly = 300;
    const lBob = Math.cos(loopTime * 4) * 4;
    // Body & Jacket
    ctx.fillStyle = '#1c2130';
    ctx.fillRect(lx - 24, ly + lBob, 48, 64);
    // Head & Beard
    ctx.fillStyle = '#e8ba99';
    ctx.beginPath();
    ctx.arc(lx, ly - 14 + lBob, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5c4838'; // brown hair & goatee
    ctx.fillRect(lx - 16, ly - 32 + lBob, 32, 10);
    ctx.fillRect(lx - 8, ly - 2 + lBob, 16, 8);
    // Arm catching card & feeding GPU rack
    ctx.fillStyle = '#1c2130';
    ctx.fillRect(lx - 44, ly + 14 + lBob, 28, 12);
    // GPU Box
    ctx.fillStyle = '#2d334d';
    ctx.fillRect(lx + 24, ly - 10 + lBob, 40, 50);
    ctx.fillStyle = COLOURS.neonCyan;
    ctx.fillRect(lx + 30, ly + 2 + lBob, 28, 8);
    ctx.font = '700 8px monospace';
    ctx.fillStyle = '#fff';
    ctx.fillText('GPU-H100', lx + 27, ly + 25 + lBob);
    ctx.restore();

    // Floating IOUs / Invoices / Currency
    ctx.font = '700 10px monospace';
    bills.forEach((b, i) => {
      if (running) {
        b.x += b.vx * (1 + tension * 2);
        b.y += b.vy * (1 + tension * 2);
        b.rot += b.spin * (1 + tension * 2);
        if (b.x < 300) b.x = 650;
        if (b.x > 660) b.x = 310;
        if (b.y < 260) b.y = 380;
        if (b.y > 390) b.y = 270;
      }
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.rot);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(0, 255, 157, 0.85)' : 'rgba(255, 230, 100, 0.85)';
      ctx.fillRect(-12, -6, 24, 12);
      ctx.fillStyle = '#06130b';
      ctx.fillText(b.tag, -6, 4);
      ctx.restore();
    });

    // Cashout Escape State Overlay
    if (view.cashoutX100 !== null) {
      ctx.save();
      const runX = Math.min(910, 780 + (view.elapsed % 1200) * 0.1);
      // Emergency Exit glowing door
      ctx.fillStyle = COLOURS.neonGreen;
      ctx.fillRect(860, 260, 60, 120);
      ctx.fillStyle = '#0a2414';
      ctx.font = '700 12px sans-serif';
      ctx.fillText('EXIT 10-K', 865, 280);
      // Runner with certified envelope
      ctx.fillStyle = '#fff';
      ctx.fillRect(runX - 15, 310, 26, 40);
      ctx.fillStyle = COLOURS.neonGold;
      ctx.fillRect(runX + 8, 320, 18, 14); // 10-K folder
      ctx.fillStyle = '#000';
      ctx.font = '700 8px sans-serif';
      ctx.fillText('10-K', runX + 9, 330);
      ctx.restore();
    }

    // Crashed Overheat / Audit Raid Overlay
    if (crashed) {
      ctx.save();
      ctx.fillStyle = `rgba(255, 30, 70, ${0.18 + 0.12 * Math.sin(crashAge * 20)})`;
      ctx.fillRect(0, 0, 960, 540);
      // Shredded paper blizzard
      ctx.fillStyle = '#ffffff';
      for (let s = 0; s < 45; s++) {
        const sx = (s * 37 + crashAge * 140) % 960;
        const sy = (s * 29 + crashAge * 260) % 540;
        ctx.fillRect(sx, sy, 4, 8);
      }
      // Big Red Audit Stamp
      ctx.translate(480, 260);
      ctx.rotate(-0.1);
      ctx.strokeStyle = COLOURS.crashed;
      ctx.lineWidth = 6;
      ctx.strokeRect(-190, -45, 380, 90);
      ctx.fillStyle = COLOURS.crashed;
      ctx.font = '900 38px ui-monospace, monospace';
      ctx.fillText('SEC AUDIT IMPLOSION', 0, 12);
      ctx.restore();
    }

    // Multiplier & Central HUD
    const punch = crashed ? (1 - clamp01((crashAge - 0.1) / 0.3)) ** 2 : 0;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 24px system-ui, sans-serif';
    ctx.fillStyle = COLOURS.text;
    ctx.fillText('VENDOR FINANCE LOOP', 480, 80);

    ctx.font = '600 14px system-ui, sans-serif';
    ctx.fillStyle = COLOURS.muted;
    ctx.fillText('Recursive Synthetic GPU Credit Protocol', 480, 106);

    // Multiplier Number
    const mColor = crashed ? COLOURS.crashed : (view.cashoutX100 !== null ? COLOURS.cashedOut : COLOURS.neonGreen);
    ctx.fillStyle = mColor;
    ctx.font = `800 ${88 * (1 + 0.2 * punch)}px ui-monospace, monospace`;
    ctx.fillText(formatX(view.currentX100), 480, 172);

    // Milestones caption
    const activeMilestone = running ? MILESTONES[milestoneIdx - 1] : undefined;
    const milestoneCaption = activeMilestone ? activeMilestone[1] : (crashed ? 'Infinite ledger short-circuited!' : 'Injecting liquidity to fuel silicon demand...');
    ctx.fillStyle = COLOURS.neonGold;
    ctx.font = '600 20px system-ui, sans-serif';
    ctx.fillText(milestoneCaption, 480, 442, 880);

    // Stake line / safe cashout banner
    const [lineText, lineCol] = stakeLine(view);
    ctx.fillStyle = lineCol;
    ctx.font = '700 22px system-ui, sans-serif';
    ctx.fillText(lineText, 480, 485, 880);

    ctx.restore();
  }

  return { draw };
}
