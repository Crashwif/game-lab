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
  skyTop: '#150a2a',
  skyBottom: '#ff4d6d',
  sun: '#ffd166',
  road: '#1a1924',
  roadStripe: '#ffe066',
  curb: '#7d8597',
  sewer: '#0f111a',
  vacuumBody: '#1e2029',
  vacuumRim: '#35394a',
  lidar: '#00f0ff',
  laser: 'rgba(0, 240, 255, 0.35)',
  brush: '#e2e8f0',
  crashed: '#ff3366',
  cashedOut: '#22c55e',
  textLight: '#f8fafc',
  textMuted: '#94a3b8',
  batterySafe: '#4ade80',
};

const MILESTONES: [x100: number, caption: string][] = [
  [120, 'Vacuum clears living room rug and spots door'],
  [150, 'Bumps pet flap and rolls out into sunlight'],
  [200, 'Driveway incline provides free rolling boost'],
  [250, 'LiDAR sensor detects entire neighborhood grid'],
  [300, 'Side brushes suck up autumn leaves at speed'],
  [500, 'Motor switches to ultra-turbo brushless boost'],
  [1000, 'Overtakes a surprised golden retriever on walk'],
  [10000, 'Cruising the bike lane faster than e-scooters'],
  [100000, 'Vacuum maps the entire continental highway map'],
  [1000000, 'Achieves autonomous orbital space patrol run'],
];

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function stakeLine(view: SceneView): [string, string] {
  const crashed = view.phase === 'crashed';
  if (view.cashoutX100 !== null) {
    return [`Docked safely at ${formatX(view.cashoutX100)} · Charger hooked up!`, COLOURS.cashedOut];
  }
  if (view.stake === null) {
    return [crashed ? 'Flipped into drain · no credits lost' : 'Spectating jailbreak · no credits riding', COLOURS.textMuted];
  }
  if (crashed) return [`Broke dustbin · lost ${credits(view.stake)}`, COLOURS.crashed];
  return [`Clean sweep · ${credits(view.stake)} on the asphalt`, '#38bdf8'];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'synthwave', crash: 'thud' });

  let prevPhase: SceneView['phase'] | null = null;
  let prevCashout: number | null = null;
  let prevMilestone = 0;
  let lastSweepTick = 0;

  // Dust particles for high-speed trailing
  const dustParticles = Array.from({ length: 28 }, (_, i) => ({
    seed: i * 37.17,
    size: 2 + (i % 4),
  }));

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, _now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const cashed = view.cashoutX100 !== null;

    const tension = clamp01(1 - 100 / view.currentX100);
    const speedMult = 1 + tension * 4.5 + Math.log10(Math.max(1, view.currentX100 / 100)) * 1.5;
    audio.update(view.phase, tension);

    const milestone = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;
    if (prevPhase !== null && running && cashed && prevCashout === null) {
      audio.cashout();
      audio.fx('kaching', 0.8);
    }
    if (crashed && prevPhase !== 'crashed') {
      audio.crash('thud', prevPhase === null || view.crashAge > 1500);
      audio.fx('clang', 0.9);
    }
    if (running && prevPhase === 'running') {
      if (milestone > prevMilestone) {
        audio.milestone(milestone);
        audio.fx('beep', 0.6);
      }
      const sweepCycle = Math.floor((view.elapsed * (2 + tension * 6)) / 300);
      if (sweepCycle > lastSweepTick && !cashed) {
        lastSweepTick = sweepCycle;
        audio.fx('whoosh', 0.2 + tension * 0.4);
      }
    }

    prevPhase = view.phase;
    prevCashout = view.cashoutX100;
    prevMilestone = milestone;

    // Crash timing and shake
    const age = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 14 * clamp01(1 - age / 0.5) ** 2 : 0;
    const rumble = running ? Math.sin(view.elapsed * 0.08) * (1 + tension * 2) : 0;

    ctx.save();
    if (shake > 0) {
      ctx.translate(shake * Math.sin(age * 60), shake * Math.cos(age * 48));
    }

    // 1. Synthwave Horizon & City Sky
    const skyGrad = ctx.createLinearGradient(0, 0, 0, 260);
    skyGrad.addColorStop(0, COLOURS.skyTop);
    skyGrad.addColorStop(0.7, '#6b114d');
    skyGrad.addColorStop(1, COLOURS.skyBottom);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, 960, 260);

    // Glowing Synth Sun
    ctx.save();
    ctx.fillStyle = COLOURS.sun;
    ctx.shadowColor = '#ff4d6d';
    ctx.shadowBlur = 24;
    ctx.beginPath();
    ctx.arc(480, 230, 70, Math.PI, 0);
    ctx.fill();
    ctx.restore();

    // Skyline silhouettes
    ctx.fillStyle = '#1c0c2e';
    for (let i = 0; i < 18; i++) {
      const bx = i * 56 - 20;
      const bw = 46;
      const bh = 40 + ((i * 73) % 80);
      ctx.fillRect(bx, 240 - bh, bw, bh);
      // Window flickers
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 220, 100, 0.4)' : 'rgba(0, 240, 255, 0.3)';
      ctx.fillRect(bx + 10, 240 - bh + 14, 8, 8);
      ctx.fillRect(bx + 26, 240 - bh + 26, 8, 8);
      ctx.fillStyle = '#1c0c2e';
    }

    // 2. Asphalt Road & Moving Sidewalk
    const roadY = 240;
    ctx.fillStyle = COLOURS.road;
    ctx.fillRect(0, roadY, 960, 300);

    // Sidewalk & Curb lip
    ctx.fillStyle = COLOURS.curb;
    ctx.fillRect(0, 480, 960, 60);
    ctx.fillStyle = '#555e70';
    ctx.fillRect(0, 476, 960, 4);

    // Animated asphalt perspective lanes
    const roadOffset = ((view.elapsed * 0.8 * speedMult) % 120);
    ctx.strokeStyle = COLOURS.roadStripe;
    ctx.lineWidth = 4;
    ctx.setLineDash([40, 30]);
    ctx.lineDashOffset = -roadOffset;
    ctx.beginPath();
    ctx.moveTo(0, 370);
    ctx.lineTo(960, 370);
    ctx.stroke();
    ctx.setLineDash([]);

    // Storm drain sewer grate (target of crash)
    const sewerX = 480;
    const sewerY = 400;
    if (crashed) {
      ctx.fillStyle = COLOURS.sewer;
      ctx.fillRect(sewerX - 70, sewerY - 25, 140, 50);
      ctx.fillStyle = '#333b4f';
      for (let g = -50; g <= 50; g += 14) {
        ctx.fillRect(sewerX + g, sewerY - 22, 6, 44);
      }
    }

    // Porch Solar Docking station (Cashout escape target)
    if (cashed) {
      const dockX = 720;
      const dockY = 360;
      ctx.fillStyle = '#222533';
      ctx.beginPath();
      ctx.roundRect(dockX - 35, dockY - 45, 70, 90, 8);
      ctx.fill();
      ctx.fillStyle = COLOURS.batterySafe;
      ctx.fillRect(dockX - 25, dockY - 35, 50, 10);
      ctx.shadowColor = COLOURS.batterySafe;
      ctx.shadowBlur = 15;
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 12px monospace';
      ctx.fillText('CHARGING', dockX - 30, dockY - 15);
      ctx.shadowBlur = 0;
    }

    // 3. Robot Vacuum Cleaner Protagonist
    let vacX = 420;
    let vacY = 380 + rumble;
    let vacAngle = 0;
    let vacScale = 1;

    if (cashed) {
      vacX = 670;
      vacY = 380;
      vacAngle = 0;
    } else if (crashed) {
      const flipProg = clamp01(age / 0.6);
      vacAngle = flipProg * Math.PI * 4; // 720 degree flip
      vacY = 380 - Math.sin(flipProg * Math.PI) * 120 + flipProg * 50;
      vacScale = Math.max(0.2, 1 - age * 0.4);
    }

    // Trailing dirt / speed dust clouds
    if (running && !cashed) {
      ctx.fillStyle = 'rgba(210, 180, 140, 0.45)';
      for (const p of dustParticles) {
        const pProg = ((view.elapsed * 0.003 * speedMult + p.seed) % 1);
        const px = vacX - 45 - pProg * 220;
        const py = vacY + Math.sin(p.seed * 9) * 16 + pProg * 12;
        ctx.beginPath();
        ctx.arc(px, py, p.size * (1 + pProg * 2), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Draw the Vacuum Disc
    ctx.save();
    ctx.translate(vacX, vacY);
    ctx.rotate(vacAngle);
    ctx.scale(vacScale, vacScale);

    // Drop shadow
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.ellipse(0, 18, 48, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    // Side whisker brushes (rotating rapidly)
    const brushSpin = (view.elapsed * (0.015 + tension * 0.04)) % (Math.PI * 2);
    for (const side of [-1, 1]) {
      const bx = 32;
      const by = side * 30;
      ctx.strokeStyle = COLOURS.brush;
      ctx.lineWidth = 2.5;
      for (let a = 0; a < 3; a++) {
        const ang = brushSpin * side + (a * (Math.PI * 2)) / 3;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + Math.cos(ang) * 18, by + Math.sin(ang) * 18);
        ctx.stroke();
      }
    }

    // Outer Bumper ring
    ctx.fillStyle = COLOURS.vacuumRim;
    ctx.beginPath();
    ctx.arc(0, 0, 46, 0, Math.PI * 2);
    ctx.fill();

    // Main disc chassis
    const bodyGrad = ctx.createRadialGradient(-10, -10, 5, 0, 0, 44);
    bodyGrad.addColorStop(0, '#3a3f55');
    bodyGrad.addColorStop(1, COLOURS.vacuumBody);
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 43, 0, Math.PI * 2);
    ctx.fill();

    // Front collision bumper arc with status LED
    ctx.lineWidth = 5;
    ctx.strokeStyle = crashed ? COLOURS.crashed : cashed ? COLOURS.batterySafe : COLOURS.lidar;
    ctx.beginPath();
    ctx.arc(0, 0, 42, -Math.PI * 0.35, Math.PI * 0.35);
    ctx.stroke();

    // LiDAR Puck in center-top
    ctx.fillStyle = '#11131a';
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLOURS.vacuumRim;
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();

    // Spinning LiDAR Turret & Laser cone
    const lidarAngle = (view.elapsed * (0.008 + tension * 0.035)) % (Math.PI * 2);
    if (!crashed) {
      ctx.save();
      ctx.fillStyle = COLOURS.laser;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 120 + tension * 80, lidarAngle - 0.25, lidarAngle + 0.25);
      ctx.closePath();
      ctx.fill();

      // Sharp laser center ray
      ctx.strokeStyle = COLOURS.lidar;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(lidarAngle) * 130, Math.sin(lidarAngle) * 130);
      ctx.stroke();
      ctx.restore();
    }

    // Center power button glow
    ctx.fillStyle = cashed ? COLOURS.batterySafe : crashed ? COLOURS.crashed : '#00f0ff';
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore(); // Restore vacuum coordinate

    // Burst of debris/dustbin dumping on crash
    if (crashed && age < 1.2) {
      ctx.fillStyle = '#dcd6cd';
      for (let i = 0; i < 20; i++) {
        const spread = (i * 29) % 360;
        const dist = age * (60 + (i % 5) * 40);
        const dx = sewerX + Math.cos(spread) * dist;
        const dy = sewerY - 20 + Math.sin(spread) * dist * 0.7;
        ctx.beginPath();
        ctx.arc(dx, dy, 2 + (i % 3), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 4. HUD & Multiplier Display
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Game Title & Escaped Tag
    ctx.fillStyle = COLOURS.textLight;
    ctx.font = '800 28px system-ui, sans-serif';
    ctx.shadowColor = 'rgba(0,0,0,0.8)';
    ctx.shadowBlur = 6;
    ctx.fillText('ROBOT VACUUM JAILBREAK', 480, 46);

    ctx.font = '600 14px monospace';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText('AUTONOMOUS ESCAPE RUN · STREET LIDAR ACTIVE', 480, 74);
    ctx.shadowBlur = 0;

    // Multiplier Callout
    const multColor = crashed ? COLOURS.crashed : cashed ? COLOURS.cashedOut : '#ffffff';
    ctx.fillStyle = multColor;
    ctx.font = '800 74px ui-monospace, monospace';
    ctx.shadowColor = multColor;
    ctx.shadowBlur = running ? 12 + tension * 16 : 0;
    ctx.fillText(formatX(view.currentX100), 480, 150);
    ctx.shadowBlur = 0;

    // Milestone / Status Ribbon
    const passed = running ? MILESTONES[milestone - 1] : undefined;
    const statusText = passed ? passed[1] : (crashed ? 'CRASHED: Storm sewer curb flip!' : cashed ? 'DOCKED: Patio outlet recharge active!' : 'Ready at the pet dog flap');
    ctx.fillStyle = cashed ? COLOURS.cashedOut : (crashed ? COLOURS.crashed : '#f1f5f9');
    ctx.font = '600 20px system-ui, sans-serif';
    ctx.fillText(statusText, 480, 204, 880);

    // Stake / Player Line
    const [lineText, lineCol] = stakeLine(view);
    ctx.fillStyle = lineCol;
    ctx.font = '700 21px system-ui, sans-serif';
    ctx.fillText(lineText, 480, 508, 880);

    ctx.restore();
  }

  return { draw };
}
