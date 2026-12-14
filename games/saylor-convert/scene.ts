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
  [120, 'First tranche of notes issued smoothly'],
  [150, 'Orange coin reserves cross key milestone'],
  [200, 'Laser eyes beam through quarterly earnings call'],
  [250, 'Digital credit repurchase program activated'],
  [300, 'Treasury holdings exceed sovereign states'],
  [500, 'Financial press headline alert sirens flash'],
  [1000, 'Conference room floor reinforced for gold weight'],
  [10000, 'Entire corporate ledger converted to pure code'],
  [100000, 'Global financial maps label company as continent'],
  [1000000, 'Ascends into immortal energy grid master'],
];

const COLOURS = {
  bgTop: '#0b081d',
  bgBot: '#1f1338',
  orange: '#f7931a',
  laser: '#ff0055',
  laserGlow: '#ff3377',
  gold: '#ffd24d',
  pressMetal: '#2d3345',
  pressHighlight: '#5b6582',
  paper: '#f3f4f6',
  citadelGlow: '#ff6b00',
  crashed: '#ff3b30',
  cashedOut: '#30d158',
  text: '#ffffff',
  muted: '#9ba1b6',
};

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function stakeLine(view: SceneView): [text: string, colour: string] {
  const crashed = view.phase === 'crashed';
  if (view.cashoutX100 !== null) {
    return [`Locked vault at ${formatX(view.cashoutX100)} · Jet airborne with corporate reserves!`, COLOURS.cashedOut];
  }
  if (view.stake === null) {
    return [crashed ? 'Debt loop ruptured · Watching boardroom sidelines' : 'Observing treasury balance sheet', COLOURS.muted];
  }
  if (crashed) return [`${credits(view.stake)} liquidated in convertible debt meltdown`, COLOURS.crashed];
  return [`Stacking with ${credits(view.stake)} · Notes converting to hard reserves`, COLOURS.orange];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'synthwave', crash: 'boom' });

  let prevPhase: SceneView['phase'] | null = null;
  let prevCashout: number | null = null;
  let prevMilestone = 0;
  let lastChuffTime = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, _now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(Math.max(1, view.currentX100 / 100)) / 3);
    const milestoneIdx = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;

    audio.update(view.phase, tension);

    if (prevPhase !== null && running && view.cashoutX100 !== null && prevCashout === null) {
      audio.cashout();
      audio.fx('kaching', 0.85);
      audio.fx('engine', 0.9);
    }
    if (crashed && prevPhase !== 'crashed') {
      audio.crash('boom', prevPhase === null || view.crashAge > 1500);
      audio.fx('siren', 0.8);
    }
    if (running && prevPhase === 'running') {
      if (milestoneIdx > prevMilestone) {
        audio.milestone(milestoneIdx);
        audio.fx('ding', 0.7);
      }
      const chuffInterval = Math.max(180, 500 - tension * 320);
      if (view.elapsed - lastChuffTime > chuffInterval) {
        lastChuffTime = view.elapsed;
        audio.fx('chuff', 0.3 + 0.5 * tension);
      }
    }

    prevPhase = view.phase;
    prevCashout = view.cashoutX100;
    prevMilestone = milestoneIdx;

    const crashSec = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 14 * clamp01(1 - crashSec / 0.5) ** 2 : running ? tension * 1.5 : 0;
    const time = view.elapsed / 1000;

    ctx.save();
    if (shake > 0) {
      ctx.translate((Math.random() - 0.5) * shake * 2, (Math.random() - 0.5) * shake * 2);
    }

    // Sky & Boardroom Citadel
    const bgGrad = ctx.createLinearGradient(0, 0, 0, 540);
    bgGrad.addColorStop(0, COLOURS.bgTop);
    bgGrad.addColorStop(1, COLOURS.bgBot);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 960, 540);

    // City skyline & glowing citadel windows outside
    ctx.save();
    ctx.fillStyle = '#0f0c24';
    for (let i = 0; i < 9; i++) {
      const bx = i * 110 + 10;
      const bh = 140 + Math.sin(i * 1.7) * 60;
      ctx.fillRect(bx, 360 - bh, 85, bh);
      // Skyline windows
      ctx.fillStyle = (i + Math.floor(time * 2)) % 3 === 0 ? COLOURS.orange : '#1c1b3a';
      ctx.fillRect(bx + 15, 380 - bh, 12, 18);
      ctx.fillRect(bx + 40, 410 - bh, 12, 18);
      ctx.fillStyle = '#0f0c24';
    }
    // Floor grid
    ctx.strokeStyle = `rgba(247, 147, 26, ${0.15 + tension * 0.25})`;
    ctx.lineWidth = 1;
    for (let x = 0; x <= 960; x += 60) {
      ctx.beginPath();
      ctx.moveTo(x, 380);
      ctx.lineTo(480 + (x - 480) * 1.8, 540);
      ctx.stroke();
    }
    for (let y = 380; y <= 540; y += 28) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(960, y);
      ctx.stroke();
    }
    ctx.restore();

    // Laser glow atmosphere
    if (running && tension > 0.1) {
      const glow = ctx.createRadialGradient(480, 260, 50, 480, 260, 400);
      glow.addColorStop(0, `rgba(255, 0, 85, ${0.18 * tension})`);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, 960, 540);
    }

    // Vault Door / Printing Press Base (center-right)
    const pressX = 540;
    const pressY = 320;
    const crankAngle = running ? time * (6 + tension * 12) : 0;

    // Left stacks of orange coins & debt certificates
    const stackHeight = Math.min(180, 20 + tension * 140 + depth * 30);
    ctx.save();
    for (let s = 0; s < 4; s++) {
      const sx = 140 + s * 55;
      const sy = 410;
      const sh = stackHeight * (0.6 + 0.4 * Math.sin(s * 1.3));
      // Coin cylinder stacks
      ctx.fillStyle = COLOURS.orange;
      ctx.beginPath();
      ctx.roundRect(sx, sy - sh, 42, sh, 6);
      ctx.fill();
      ctx.fillStyle = COLOURS.gold;
      ctx.beginPath();
      ctx.ellipse(sx + 21, sy - sh, 21, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      // Orange Coin '₿' insignia
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 12px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('₿', sx + 21, sy - sh + 4);
    }
    ctx.restore();

    // The Mechanical Printing Press / Hyper-charged Engine
    ctx.save();
    ctx.translate(pressX, pressY);
    // Vault machine housing
    ctx.fillStyle = COLOURS.pressMetal;
    ctx.fillRect(-80, -40, 160, 110);
    ctx.strokeStyle = COLOURS.pressHighlight;
    ctx.lineWidth = 4;
    ctx.strokeRect(-80, -40, 160, 110);

    // Large Vault wheel / gear
    ctx.save();
    ctx.rotate(crankAngle);
    ctx.beginPath();
    ctx.arc(0, 15, 42, 0, Math.PI * 2);
    ctx.fillStyle = '#1c2233';
    ctx.fill();
    ctx.strokeStyle = COLOURS.orange;
    ctx.lineWidth = 6;
    ctx.stroke();
    for (let g = 0; g < 6; g++) {
      const ga = (g * Math.PI) / 3;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ga) * 12, Math.sin(ga) * 12);
      ctx.lineTo(Math.cos(ga) * 38, Math.sin(ga) * 38);
      ctx.strokeStyle = COLOURS.gold;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    ctx.restore();

    // Spitting out fresh digital certificates / notes
    if (running) {
      const paperOff = (view.elapsed % 400) / 400;
      ctx.fillStyle = COLOURS.paper;
      ctx.save();
      ctx.translate(70 + paperOff * 50, 40 + Math.sin(paperOff * 4) * 8);
      ctx.rotate(paperOff * 0.4);
      ctx.fillRect(-22, -12, 44, 24);
      ctx.fillStyle = COLOURS.orange;
      ctx.fillRect(-18, -2, 36, 4);
      ctx.restore();
    }
    ctx.restore();

    // Titan Executive (Boardroom protagonist cranking the engine)
    const titanX = 390;
    const titanY = 320;
    const bobY = running ? Math.sin(time * 8) * 4 : 0;
    ctx.save();
    ctx.translate(titanX, titanY + bobY);

    // Suit Body
    ctx.fillStyle = '#1a1f36';
    ctx.beginPath();
    ctx.moveTo(-25, 20);
    ctx.lineTo(25, 20);
    ctx.lineTo(35, 90);
    ctx.lineTo(-35, 90);
    ctx.closePath();
    ctx.fill();

    // Red corporate tie
    ctx.fillStyle = '#e11d48';
    ctx.beginPath();
    ctx.moveTo(0, 20);
    ctx.lineTo(6, 65);
    ctx.lineTo(0, 75);
    ctx.lineTo(-6, 65);
    ctx.closePath();
    ctx.fill();

    // Head
    ctx.fillStyle = '#f6d1b1';
    ctx.beginPath();
    ctx.arc(0, -5, 24, 0, Math.PI * 2);
    ctx.fill();

    // Hair
    ctx.fillStyle = '#4b5563';
    ctx.beginPath();
    ctx.arc(0, -14, 25, Math.PI, Math.PI * 2);
    ctx.fill();

    // Laser Sunglasses
    ctx.fillStyle = '#111827';
    ctx.fillRect(-18, -8, 36, 12);

    // Blinding Laser Beams shooting from eyes
    if (running || view.phase === 'betting') {
      const beamAlpha = 0.6 + 0.4 * Math.sin(time * 20);
      ctx.strokeStyle = COLOURS.laser;
      ctx.shadowColor = COLOURS.laserGlow;
      ctx.shadowBlur = 12 + tension * 15;
      ctx.lineWidth = 4 + tension * 4;
      ctx.beginPath();
      ctx.moveTo(10, -2);
      ctx.lineTo(550, -2 + Math.sin(time * 5) * 20);
      ctx.moveTo(-10, -2);
      ctx.lineTo(550, -6 + Math.sin(time * 5) * 20);
      ctx.stroke();
      ctx.shadowBlur = 0;
    }

    // Cranking Arm
    ctx.strokeStyle = '#1a1f36';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(20, 25);
    const armAngle = crankAngle;
    const handX = 70 + Math.cos(armAngle) * 25;
    const handY = 15 + Math.sin(armAngle) * 25;
    ctx.lineTo(handX, handY);
    ctx.stroke();

    // Hand gripping crank
    ctx.fillStyle = '#f6d1b1';
    ctx.beginPath();
    ctx.arc(handX, handY, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Cashout Escaped State: Titan flying away in Digital Corporate Jet
    if (view.cashoutX100 !== null && !crashed) {
      const escapeProgress = clamp01((view.elapsed - 100) / 1200);
      const jetX = 200 + escapeProgress * 700;
      const jetY = 220 - escapeProgress * 150;

      ctx.save();
      ctx.translate(jetX, jetY);
      ctx.rotate(-0.2);

      // Jet exhaust synth stream
      ctx.strokeStyle = COLOURS.citadelGlow;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(-60, 0);
      ctx.lineTo(-140 - Math.random() * 40, 0);
      ctx.stroke();

      // Sleek Golden/Black Corporate Jet Body
      ctx.fillStyle = COLOURS.gold;
      ctx.beginPath();
      ctx.moveTo(70, 0);
      ctx.lineTo(-50, -22);
      ctx.lineTo(-65, -8);
      ctx.lineTo(-65, 8);
      ctx.lineTo(-50, 22);
      ctx.closePath();
      ctx.fill();

      // Wing
      ctx.fillStyle = '#d97706';
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.lineTo(-30, 45);
      ctx.lineTo(-45, 45);
      ctx.lineTo(-20, 0);
      ctx.closePath();
      ctx.fill();

      // Locked Vault Medallion on side
      ctx.fillStyle = '#111827';
      ctx.beginPath();
      ctx.arc(5, -2, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = COLOURS.cashedOut;
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🔒', 5, 2);
      ctx.restore();
    }

    // Crashed Overheat / Vault Explosion State
    if (crashed) {
      const burstAge = clamp01(crashSec / 1.2);
      ctx.save();
      // Exploded Vault Door blown off
      ctx.translate(pressX + burstAge * 220, pressY + burstAge * 100);
      ctx.rotate(burstAge * 6);
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.arc(0, 0, 48, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = COLOURS.crashed;
      ctx.lineWidth = 8;
      ctx.stroke();
      ctx.restore();

      // Millions of press releases & debt notes fluttering in the air
      ctx.fillStyle = COLOURS.paper;
      for (let p = 0; p < 24; p++) {
        const pa = (p * 37) % 360;
        const pdist = burstAge * (180 + (p % 6) * 45);
        const px = pressX + Math.cos(pa) * pdist;
        const py = pressY + Math.sin(pa) * pdist * 0.7;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(pa + burstAge * 10);
        ctx.fillRect(-12, -7, 24, 14);
        ctx.fillStyle = COLOURS.crashed;
        ctx.fillRect(-8, -2, 16, 2);
        ctx.restore();
      }

      // Red emergency overlay flash
      if (crashSec < 0.8) {
        ctx.fillStyle = `rgba(255, 59, 48, ${0.35 * (1 - crashSec / 0.8)})`;
        ctx.fillRect(0, 0, 960, 540);
      }
    }

    // Top HUD
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Game Title
    ctx.font = '800 24px system-ui, sans-serif';
    ctx.fillStyle = COLOURS.citadelGlow;
    ctx.letterSpacing = '3px';
    ctx.fillText('TREASURY INFINITE', 480, 42);

    // Tagline / Subtitle
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillStyle = COLOURS.muted;
    ctx.letterSpacing = '1px';
    ctx.fillText('HYPER-CHARGED CONVERTIBLE NOTE ENGINE · ZERO REDEMPTIONS', 480, 68);

    // Huge Multiplier Readout
    ctx.fillStyle = crashed ? COLOURS.crashed : view.cashoutX100 !== null ? COLOURS.cashedOut : COLOURS.text;
    ctx.font = '900 88px ui-monospace, monospace';
    ctx.shadowColor = crashed ? COLOURS.crashed : COLOURS.orange;
    ctx.shadowBlur = 18;
    ctx.fillText(formatX(view.currentX100), 480, 145);
    ctx.shadowBlur = 0;

    // Milestone / Status Banner
    const currentMilestone = running ? MILESTONES[milestoneIdx - 1] : undefined;
    const bannerText = crashed
      ? 'OVERHEAT MELTDOWN · VAULT SEAL FAILED UNDER TICKER PRESSURE'
      : (currentMilestone?.[1] ?? (running ? 'ISSUING TRANCHE IN ACCELERATING TRANCHES...' : 'CALIBRATING PRINTING PRESS'));

    ctx.fillStyle = crashed ? COLOURS.crashed : COLOURS.gold;
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.fillText(bannerText, 480, 205, 880);

    // Stake line
    const [stkText, stkColor] = stakeLine(view);
    ctx.fillStyle = stkColor;
    ctx.font = '600 17px system-ui, sans-serif';
    ctx.fillText(stkText, 480, 510, 880);

    ctx.restore();
  }

  return { draw };
}
