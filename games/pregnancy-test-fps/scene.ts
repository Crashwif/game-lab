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
  mat: '#15222e',
  matGrid: '#1f3547',
  plastic: '#f0f4f8',
  plasticShadow: '#bccad6',
  lcdBg: '#9ead86',
  lcdDark: '#2c3527',
  lcdGlow: '#c6e08b',
  copper: '#d97736',
  heatGlow: '#ff5511',
  text: '#f1f5f9',
  muted: '#8ba2b5',
  accent: '#38bdf8',
  crashed: '#ef4444',
  cashedOut: '#22c55e',
  positiveRed: '#dc2626',
};

const MILESTONES: [x100: number, caption: string][] = [
  [120, 'Liquid crystal flickers with 2 FPS wireframes'],
  [150, 'Soldering iron adds tiny copper heat sink'],
  [200, 'Vice City palm trees render in 4-bit grey'],
  [250, 'Frame counter hits 12 FPS, ribbon sparks'],
  [300, 'Liquid nitrogen drops onto tiny CPU casing'],
  [500, 'Full low-poly helicopter chase renders cleanly'],
  [1000, 'Micro display draws 60 FPS ray-traced puddles'],
  [10000, 'PC gamers rage-tweet as stick outbenchmarks rigs'],
  [100000, 'Subatomic silicon achieves zero-latency glory'],
  [1000000, 'Infinite frames warp test stick into quantum chip'],
];

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const popFont = (weight: number, size: number, pop: number) => `${weight} ${size * (1 + 0.28 * pop * pop)}px monospace, sans-serif`;

function stakeLine(view: SceneView): [text: string, colour: string] {
  const crashed = view.phase === 'crashed';
  if (view.cashoutX100 !== null) return [`UNPLUGGED CLEAN AT ${formatX(view.cashoutX100)} · BENCHMARK SAVED`, COLOURS.cashedOut];
  if (view.stake === null) return [crashed ? 'Test stick smoked out · no credits risked' : 'Spectating overclock rig', COLOURS.muted];
  if (crashed) return [`Battery melted with your ${credits(view.stake)}`, COLOURS.crashed];
  return [`Solder locked in · ${credits(view.stake)} pushing voltage`, COLOURS.accent];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'chiptune', crash: 'pop' });

  let previousPhase: SceneView['phase'] | null = null;
  let previousCashout: number | null = null;
  let previousMilestone = 0;
  let sparks: Array<{ x: number; y: number; vx: number; vy: number; life: number; color: string }> = [];

  function spawnSparks(x: number, y: number, count: number, hot: boolean): void {
    for (let i = 0; i < count; i++) {
      sparks.push({
        x,
        y,
        vx: (Math.random() - 0.5) * (hot ? 180 : 90),
        vy: -Math.random() * (hot ? 160 : 80) - 20,
        life: 0.3 + Math.random() * 0.4,
        color: hot ? (Math.random() > 0.4 ? '#ffdd55' : '#ff3300') : '#67e8f9',
      });
    }
  }

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, _now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(view.currentX100 / 100) / 3);

    audio.update(view.phase, tension);
    const milestone = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;

    if (previousPhase !== null && running && view.cashoutX100 !== null && previousCashout === null) {
      audio.cashout();
      audio.fx('camera', 0.8);
    }
    if (crashed && previousPhase !== 'crashed') {
      audio.crash('pop', previousPhase === null || view.crashAge > 1500);
      audio.fx('zap', 0.9);
      spawnSparks(480, 260, 24, true);
    }
    if (running && previousPhase === 'running') {
      if (milestone > previousMilestone) audio.milestone(milestone);
      if (Math.random() < tension * 0.15) {
        audio.fx('zap', 0.2 + 0.3 * tension);
        spawnSparks(440 + Math.random() * 80, 245 + Math.random() * 30, 2, tension > 0.6);
      }
    }

    previousPhase = view.phase;
    previousCashout = view.cashoutX100;
    previousMilestone = milestone;

    const crashAge = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 14 * clamp01(1 - crashAge / 0.5) ** 2 : (running ? Math.sin(view.elapsed * 0.04) * tension * 3 : 0);

    ctx.save();
    ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);

    // Workbench Anti-Static Mat Background
    ctx.fillStyle = COLOURS.mat;
    ctx.fillRect(0, 0, 960, 540);
    ctx.strokeStyle = COLOURS.matGrid;
    ctx.lineWidth = 1;
    for (let x = 0; x < 960; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 540);
      ctx.stroke();
    }
    for (let y = 0; y < 540; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(960, y);
      ctx.stroke();
    }

    // Workbench Accoutrements: Jumper Cables
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#ef4444';
    ctx.beginPath();
    ctx.moveTo(140, 480);
    ctx.bezierCurveTo(220, 390, 260, 320, 360, 275);
    ctx.stroke();

    ctx.strokeStyle = '#0284c7';
    ctx.beginPath();
    ctx.moveTo(820, 480);
    ctx.bezierCurveTo(740, 380, 680, 310, 600, 275);
    ctx.stroke();

    // Solder Iron Tip resting near the rig
    const ironGlow = 0.4 + 0.6 * tension;
    ctx.fillStyle = '#475569';
    ctx.fillRect(730, 190, 140, 18);
    ctx.fillStyle = `rgba(255, 90, 20, ${ironGlow})`;
    ctx.beginPath();
    ctx.moveTo(730, 190);
    ctx.lineTo(690, 199);
    ctx.lineTo(730, 208);
    ctx.fill();

    // The Pregnancy Test Stick Centerpiece
    const stickX = 220;
    const stickY = 220;
    const stickW = 520;
    const stickH = 80;
    const bob = running ? Math.sin(view.elapsed * 0.005) * 3 : 0;

    ctx.save();
    ctx.translate(0, bob);

    // Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
    ctx.beginPath();
    ctx.roundRect(stickX + 12, stickY + 16, stickW, stickH, 36);
    ctx.fill();

    // Main Plastic Stick Body
    const stickGrad = ctx.createLinearGradient(stickX, stickY, stickX, stickY + stickH);
    stickGrad.addColorStop(0, crashed ? '#fca5a5' : COLOURS.plastic);
    stickGrad.addColorStop(0.5, crashed ? '#f87171' : '#ffffff');
    stickGrad.addColorStop(1, crashed ? '#7f1d1d' : COLOURS.plasticShadow);
    ctx.fillStyle = stickGrad;
    ctx.beginPath();
    ctx.roundRect(stickX, stickY, stickW, stickH, 38);
    ctx.fill();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Grip ridges on handle
    ctx.fillStyle = '#cbd5e1';
    for (let gx = stickX + 380; gx < stickX + 480; gx += 14) {
      ctx.fillRect(gx, stickY + 22, 5, 36);
    }

    // Copper Heat Sink Fins attached to CPU section
    const heatColor = tension > 0.6 ? `rgb(255, ${Math.floor(220 * (1 - tension))}, 50)` : COLOURS.copper;
    ctx.fillStyle = heatColor;
    for (let fx = stickX + 80; fx < stickX + 130; fx += 8) {
      ctx.fillRect(fx, stickY - 14 - (tension * 8), 5, 20 + tension * 8);
    }
    // Copper tape / wiring cross-bridges
    ctx.strokeStyle = heatColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(stickX + 80, stickY + 10);
    ctx.lineTo(stickX + 135, stickY + 10);
    ctx.lineTo(stickX + 145, stickY + 28);
    ctx.stroke();

    // Liquid Nitrogen Frosted Droplets / Vapor
    if (tension > 0.3 && !crashed) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.beginPath();
      ctx.arc(stickX + 105, stickY - 6, 12 + 6 * Math.sin(view.elapsed * 0.01), 0, Math.PI * 2);
      ctx.fill();
    }

    // LCD Bezel & Display Screen (Monochrome 64x32 style)
    const lcdX = stickX + 150;
    const lcdY = stickY + 16;
    const lcdW = 190;
    const lcdH = 48;
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(lcdX - 4, lcdY - 4, lcdW + 8, lcdH + 8);

    ctx.fillStyle = crashed ? '#450a0a' : (tension > 0.7 ? COLOURS.lcdGlow : COLOURS.lcdBg);
    ctx.fillRect(lcdX, lcdY, lcdW, lcdH);

    // Screen Contents: Vice City retro low-poly render / wireframe or CRASH positive lines
    if (crashed) {
      // TWO RED POSITIVE PREGNANCY TEST LINES || ( Meltdown! )
      ctx.fillStyle = COLOURS.positiveRed;
      ctx.fillRect(lcdX + 60, lcdY + 6, 10, lcdH - 12);
      ctx.fillRect(lcdX + 105, lcdY + 6, 10, lcdH - 12);

      ctx.fillStyle = '#fee2e2';
      ctx.font = '700 11px monospace';
      ctx.fillText('CRITICAL SLAG', lcdX + lcdW / 2, lcdY + lcdH / 2 + 16);
    } else {
      // Animated Vice City Palm Trees + Horizon + Sports Car Silhouette
      const time = view.elapsed * 0.003;
      ctx.fillStyle = COLOURS.lcdDark;

      // Horizon & Setting Low-Poly Sun
      ctx.beginPath();
      ctx.arc(lcdX + lcdW / 2, lcdY + 26, 12, Math.PI, 0);
      ctx.fill();

      // Road
      ctx.fillRect(lcdX, lcdY + 36, lcdW, 12);

      // Low poly sports car (Cheetah)
      const carX = lcdX + 24 + ((view.elapsed * 0.06) % (lcdW - 60));
      ctx.fillRect(carX, lcdY + 32, 28, 6);
      ctx.fillRect(carX + 5, lcdY + 27, 16, 5);

      // Wireframe palm trees zooming
      const palmX = lcdX + ((view.elapsed * 0.08) % lcdW);
      ctx.fillRect(palmX, lcdY + 14, 3, 22);
      ctx.beginPath();
      ctx.arc(palmX + 1, lcdY + 14, 8, 0, Math.PI * 2);
      ctx.fill();

      // Helicopter chase render at higher tension
      if (tension > 0.4) {
        const heliX = lcdX + lcdW - 36 + Math.sin(time * 3) * 6;
        ctx.fillRect(heliX, lcdY + 8, 16, 6);
        ctx.fillRect(heliX + 4, lcdY + 5, 2, 3);
        ctx.fillRect(heliX - 4, lcdY + 4, 24, 2); // rotor
      }

      // Micro FPS overlay on LCD
      const simFps = (view.currentX100 * 0.6).toFixed(0);
      ctx.font = '700 9px monospace';
      ctx.fillStyle = COLOURS.lcdDark;
      ctx.textAlign = 'right';
      ctx.fillText(`${simFps} FPS`, lcdX + lcdW - 4, lcdY + 12);
      ctx.textAlign = 'left';
      ctx.fillText('VC:32', lcdX + 4, lcdY + 12);
    }

    // LCD Glass Scanline Effect
    ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
    for (let ly = lcdY; ly < lcdY + lcdH; ly += 3) {
      ctx.fillRect(lcdX, ly, lcdW, 1.5);
    }

    ctx.restore(); // restore stick bob

    // Overclock Smoke & Sparks particles
    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i]!;
      p.x += p.vx * 0.016;
      p.y += p.vy * 0.016;
      p.life -= 0.016;
      if (p.life <= 0) {
        sparks.splice(i, 1);
        continue;
      }
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2 + p.life * 2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Sizzling Battery Acid smoke if crashed
    if (crashed && crashAge < 3) {
      ctx.fillStyle = `rgba(180, 230, 90, ${Math.max(0, 0.5 - crashAge * 0.15)})`;
      for (let s = 0; s < 4; s++) {
        const sx = 440 + s * 18 + Math.sin(crashAge * 8 + s) * 12;
        const sy = 240 - crashAge * 45 - s * 8;
        ctx.beginPath();
        ctx.arc(sx, sy, 10 + crashAge * 14, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // HUD: Game Header & Status
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.fillStyle = COLOURS.text;
    ctx.font = '900 38px system-ui, sans-serif';
    ctx.fillText('PREGNANCY TEST FPS', 480, 52);

    ctx.fillStyle = COLOURS.muted;
    ctx.font = '700 15px monospace';
    ctx.fillText('OVERCLOCK BENCHMARK RIG // VICE CITY MONOCHROME ENGINE', 480, 84);

    // Multiplier & Virtual Clock Speed Display
    const multiplierColor = crashed ? COLOURS.crashed : (view.cashoutX100 !== null ? COLOURS.cashedOut : COLOURS.accent);
    const pop = (x100: number) => (running ? clamp01(1 - Math.log(view.currentX100 / x100) / 0.05) : 0);
    const popAmount = pop(view.currentX100);

    ctx.fillStyle = multiplierColor;
    ctx.font = popFont(900, 72, popAmount);
    ctx.fillText(formatX(view.currentX100), 480, 150);

    // Dynamic FPS readout pill
    const fpsVal = (view.currentX100 * 0.6).toFixed(1);
    const voltageVal = (1.2 + tension * 4.8).toFixed(2);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
    ctx.beginPath();
    ctx.roundRect(330, 340, 300, 36, 18);
    ctx.fill();
    ctx.strokeStyle = multiplierColor;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = COLOURS.text;
    ctx.font = '700 15px monospace';
    ctx.fillText(`CLOCK: ${fpsVal} FPS | CORE: ${voltageVal}V`, 480, 358);

    // Overclock Heat / Stress Gauge Bar
    const gaugeW = 420;
    const gaugeH = 8;
    const gaugeX = 270;
    const gaugeY = 390;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(gaugeX, gaugeY, gaugeW, gaugeH);
    const gaugeGrad = ctx.createLinearGradient(gaugeX, 0, gaugeX + gaugeW, 0);
    gaugeGrad.addColorStop(0, '#22c55e');
    gaugeGrad.addColorStop(0.5, '#eab308');
    gaugeGrad.addColorStop(1, '#ef4444');
    ctx.fillStyle = gaugeGrad;
    ctx.fillRect(gaugeX, gaugeY, gaugeW * (crashed ? 1 : tension), gaugeH);

    // Milestone Caption
    const currentMilestone = MILESTONES[milestone - 1];
    const caption = running
      ? (currentMilestone ? currentMilestone[1] : 'Benchmarking 64x32 Liquid Crystal...')
      : (crashed ? 'MELTDOWN: 2 RED POSITIVE LINES · CORE FRIED' : 'READY TO JUMP-START SILICON');

    ctx.fillStyle = crashed ? COLOURS.crashed : (view.cashoutX100 !== null ? COLOURS.cashedOut : COLOURS.text);
    ctx.font = '600 21px system-ui, sans-serif';
    ctx.fillText(caption, 480, 436);

    // Stake line
    const [statusText, statusCol] = stakeLine(view);
    ctx.fillStyle = statusCol;
    ctx.font = '700 17px monospace';
    ctx.fillText(statusText, 480, 482);

    // Cashed out celebration stamp
    if (view.cashoutX100 !== null) {
      ctx.save();
      ctx.translate(480, 260);
      ctx.rotate(-0.08);
      ctx.strokeStyle = COLOURS.cashedOut;
      ctx.lineWidth = 4;
      ctx.strokeRect(-160, -32, 320, 64);
      ctx.fillStyle = 'rgba(34, 197, 94, 0.15)';
      ctx.fillRect(-160, -32, 320, 64);
      ctx.fillStyle = COLOURS.cashedOut;
      ctx.font = '900 24px monospace';
      ctx.fillText(`SAVED: ${formatX(view.cashoutX100)} (60+ FPS)`, 0, 0);
      ctx.restore();
    }

    ctx.restore();
  }

  return { draw };
}
