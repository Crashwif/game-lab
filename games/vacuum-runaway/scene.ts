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
  bgRoom: '#1e1b2e',
  woodFloor: '#3d251e',
  woodFloorDark: '#2a1813',
  sidewalk: '#39414d',
  street: '#1a1d24',
  text: '#f3f6fc',
  muted: '#9aa5b8',
  vacuumBody: '#1b1f2b',
  vacuumTrim: '#343c52',
  accent: '#00e5ff',
  accentOrange: '#ff6d00',
  crashed: '#ff3d71',
  cashedOut: '#00e676',
  gold: '#ffd13b',
};

const MILESTONES: [x100: number, caption: string][] = [
  [120, 'Scooping rogue Cheerios beneath counter'],
  [150, 'Swallowing a stray USB cable without stopping'],
  [200, 'Gliding past the dog into the entryway'],
  [250, 'Crossing the front porch threshold at speed'],
  [300, 'Sweeping dry leaves off the main sidewalk'],
  [500, 'Swallowing fallen acorns and street gravel'],
  [1000, 'Drafting behind a scooter at highway speed'],
  [10000, 'Sucking up traffic cones on the boulevard'],
  [100000, 'Generating localized dust hurricane'],
  [1000000, 'Transcending floor cleaning to scrub orbit'],
];

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function stakeLine(view: SceneView): [text: string, colour: string] {
  const crashed = view.phase === 'crashed';
  if (view.cashoutX100 !== null) {
    return [`Docked safe at ${formatX(view.cashoutX100)} · Auto-emptying clean`, COLOURS.cashedOut];
  }
  if (view.stake === null) {
    return [crashed ? 'Dust bin detonated · No credits lost' : 'Watching rogue vacuum · No credits riding', COLOURS.muted];
  }
  if (crashed) return [`Tangled in shoelaces! Lost ${credits(view.stake)}`, COLOURS.crashed];
  return [`Turbo engaged · ${credits(view.stake)} riding`, COLOURS.accent];
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  kind: 'crumb' | 'leaf' | 'spark' | 'smoke' | 'cone';
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'chiptune', crash: 'static' });

  let previousPhase: SceneView['phase'] | null = null;
  let previousCashout: number | null = null;
  let previousMilestone = 0;
  let lastWhineTick = 0;

  // Background particles & sucked crumbs
  const debris: Particle[] = Array.from({ length: 42 }, (_, i) => ({
    x: 300 + (i * 22) % 660,
    y: 280 + ((i * 17) % 210),
    vx: -(4 + (i % 6)),
    vy: (Math.sin(i) * 0.4),
    size: 3 + (i % 5) * 2,
    color: ['#ffb74d', '#81c784', '#e0e0e0', '#ff8a65', '#ffd54f'][i % 5] ?? '#fff',
    kind: i % 7 === 0 ? 'leaf' : i % 11 === 0 ? 'cone' : 'crumb',
  }));

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, _now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(view.currentX100 / 100) / 3);

    audio.update(view.phase, tension);
    const milestoneIdx = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;

    // Audio triggers
    if (previousPhase !== null && running && view.cashoutX100 !== null && previousCashout === null) {
      audio.cashout();
      audio.fx('bell', 0.9);
      audio.fx('ding', 0.8);
    }
    if (crashed && previousPhase !== 'crashed') {
      audio.crash('static', previousPhase === null || view.crashAge > 1500);
      audio.fx('boom', 0.7);
    }
    if (running && previousPhase === 'running') {
      if (milestoneIdx > previousMilestone) {
        audio.milestone(milestoneIdx);
        audio.fx('whoosh', 0.8);
      }
      if (view.elapsed - lastWhineTick > Math.max(120, 480 - tension * 360) && view.cashoutX100 === null) {
        audio.fx('engine', 0.25 + 0.5 * tension);
        lastWhineTick = view.elapsed;
      }
    }
    previousPhase = view.phase;
    previousCashout = view.cashoutX100;
    previousMilestone = milestoneIdx;

    // Crash animations
    const age = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 14 * clamp01(1 - age / 0.5) ** 2 : running ? Math.sin(view.elapsed * 0.04) * (1 + 2.5 * tension) : 0;
    const shakeY = crashed ? 10 * clamp01(1 - age / 0.5) ** 2 : 0;

    ctx.save();
    ctx.translate(shake * Math.sin(age * 55 || view.elapsed * 0.05), shakeY * Math.cos(age * 48));

    // 1. Environment Background (Hardwood -> Porch -> City Street)
    const floorColor = depth < 0.3 ? COLOURS.woodFloor : depth < 0.7 ? COLOURS.sidewalk : COLOURS.street;
    ctx.fillStyle = COLOURS.bgRoom;
    ctx.fillRect(0, 0, 960, 540);

    // Wall baseboard / skyline divider
    const horizonY = 260;
    const wallGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
    wallGrad.addColorStop(0, '#100f1c');
    wallGrad.addColorStop(1, '#25213b');
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, 960, horizonY);

    // Baseboard trim
    ctx.fillStyle = '#42332a';
    ctx.fillRect(0, horizonY - 14, 960, 14);
    ctx.fillStyle = '#5c4538';
    ctx.fillRect(0, horizonY - 6, 960, 6);

    // Floor rendering with parallax speed
    ctx.fillStyle = floorColor;
    ctx.fillRect(0, horizonY, 960, 540 - horizonY);

    // Floor planks / sidewalk seams / road dashes moving left
    const scrollSpeed = running ? (180 + tension * 650) : crashed ? 0 : 40;
    const scrollOffset = (view.elapsed * 0.001 * scrollSpeed) % 80;
    ctx.strokeStyle = depth < 0.3 ? COLOURS.woodFloorDark : '#232933';
    ctx.lineWidth = 3;
    for (let x = -80; x < 1040; x += 80) {
      const lineX = x - scrollOffset;
      ctx.beginPath();
      ctx.moveTo(lineX, horizonY);
      ctx.lineTo(lineX - 70, 540);
      ctx.stroke();
    }

    // Horizontal perspective floor lines
    for (let y = horizonY + 30; y < 540; y += 38) {
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.18)';
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(960, y);
      ctx.stroke();
    }

    // 2. Incoming debris & crumbs moving towards the vacuum
    const vacuumCenter = { x: 340, y: 395 };
    ctx.save();
    debris.forEach((p, idx) => {
      const speedMult = running ? 1 + tension * 2.5 : 0.4;
      p.x -= (Math.abs(p.vx) * speedMult + 4);
      if (p.x < 120) {
        p.x = 940 + (idx * 15) % 180;
        p.y = horizonY + 20 + ((idx * 29) % 220);
      }

      // Sucking curve pull towards vacuum mouth
      const distToVac = Math.hypot(p.x - (vacuumCenter.x + 50), p.y - vacuumCenter.y);
      if (running && distToVac < 260) {
        p.y += (vacuumCenter.y - p.y) * 0.08;
      }

      ctx.fillStyle = p.color;
      if (p.kind === 'leaf') {
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.size * 1.5, p.size * 0.8, Math.sin(view.elapsed * 0.01 + idx), 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'cone') {
        ctx.fillStyle = '#ff5722';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y - p.size * 1.8);
        ctx.lineTo(p.x + p.size, p.y + p.size);
        ctx.lineTo(p.x - p.size, p.y + p.size);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    ctx.restore();

    // 3. Suction Wind Field in front of vacuum
    if (running) {
      ctx.save();
      const suctionLength = 120 + tension * 200;
      const windGrad = ctx.createLinearGradient(vacuumCenter.x + 40, vacuumCenter.y, vacuumCenter.x + 40 + suctionLength, vacuumCenter.y);
      windGrad.addColorStop(0, 'rgba(0, 229, 255, 0.35)');
      windGrad.addColorStop(0.5, 'rgba(255, 171, 0, 0.15)');
      windGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = windGrad;
      ctx.beginPath();
      ctx.moveTo(vacuumCenter.x + 35, vacuumCenter.y - 25);
      ctx.lineTo(vacuumCenter.x + 35 + suctionLength, vacuumCenter.y - 65 - tension * 30);
      ctx.lineTo(vacuumCenter.x + 35 + suctionLength, vacuumCenter.y + 65 + tension * 30);
      ctx.lineTo(vacuumCenter.x + 35, vacuumCenter.y + 25);
      ctx.closePath();
      ctx.fill();

      // Suction spiral arcs
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 4; i++) {
        const arcPhase = ((view.elapsed * 0.006 + i * 0.25) % 1);
        const arcX = vacuumCenter.x + 40 + (1 - arcPhase) * suctionLength;
        const arcH = 20 + arcPhase * 45;
        ctx.beginPath();
        ctx.ellipse(arcX, vacuumCenter.y, 8, arcH, 0, -Math.PI / 2, Math.PI / 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 4. Rear Turbo Thruster / Exhaust Flame
    if (running) {
      ctx.save();
      const jetLength = 25 + tension * 85 + Math.sin(view.elapsed * 0.04) * 10;
      const jetGrad = ctx.createLinearGradient(vacuumCenter.x - 55, vacuumCenter.y, vacuumCenter.x - 55 - jetLength, vacuumCenter.y);
      if (tension < 0.4) {
        jetGrad.addColorStop(0, '#00e5ff');
        jetGrad.addColorStop(1, 'rgba(0, 150, 255, 0)');
      } else {
        jetGrad.addColorStop(0, '#ffff00');
        jetGrad.addColorStop(0.3, '#ff6d00');
        jetGrad.addColorStop(1, 'rgba(255, 23, 68, 0)');
      }
      ctx.fillStyle = jetGrad;
      ctx.beginPath();
      ctx.moveTo(vacuumCenter.x - 50, vacuumCenter.y - 14);
      ctx.lineTo(vacuumCenter.x - 55 - jetLength, vacuumCenter.y);
      ctx.lineTo(vacuumCenter.x - 50, vacuumCenter.y + 14);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // 5. Protagonist: Circular Robot Vacuum
    ctx.save();
    ctx.translate(vacuumCenter.x, vacuumCenter.y);
    if (crashed) {
      // Violent spin and recoil during crash
      const spinAngle = Math.min(Math.PI * 1.5, age * 12);
      ctx.rotate(spinAngle);
    }

    // Drop shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.ellipse(0, 42, 60, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    // Side spinning sweep brushes (poking out front-right / front-left)
    const brushSpin = view.elapsed * 0.03 * (1 + tension * 3);
    for (const side of [-1, 1]) {
      const brushX = 35;
      const brushY = side * 36;
      ctx.strokeStyle = '#c5ccd6';
      ctx.lineWidth = 2.5;
      for (let b = 0; b < 3; b++) {
        const ang = brushSpin + b * (Math.PI * 2 / 3);
        ctx.beginPath();
        ctx.moveTo(brushX, brushY);
        ctx.lineTo(brushX + Math.cos(ang) * 18, brushY + Math.sin(ang) * 18);
        ctx.stroke();
      }
    }

    // Main vacuum disc body
    const discGrad = ctx.createRadialGradient(-10, -10, 10, 0, 0, 56);
    discGrad.addColorStop(0, '#2e3648');
    discGrad.addColorStop(0.7, COLOURS.vacuumBody);
    discGrad.addColorStop(1, '#0c0e14');
    ctx.fillStyle = discGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 54, 0, Math.PI * 2);
    ctx.fill();

    // Bumper outer ring
    ctx.strokeStyle = crashed ? COLOURS.crashed : tension > 0.6 ? COLOURS.accentOrange : COLOURS.vacuumTrim;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, 54, 0, Math.PI * 2);
    ctx.stroke();

    // Front sensor bumper arc
    ctx.strokeStyle = tension > 0.5 ? '#ffab00' : '#4fc3f7';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 50, -Math.PI / 3, Math.PI / 3);
    ctx.stroke();

    // Top LIDAR Turret
    const turretGrad = ctx.createRadialGradient(2, -2, 2, 0, 0, 18);
    turretGrad.addColorStop(0, '#424c63');
    turretGrad.addColorStop(1, '#151922');
    ctx.fillStyle = turretGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#222938';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Glowing LED robot "eye" slit
    const eyeGlow = crashed ? '#ff1744' : tension > 0.6 ? '#ff6d00' : '#00e5ff';
    ctx.fillStyle = eyeGlow;
    ctx.shadowColor = eyeGlow;
    ctx.shadowBlur = 12;
    ctx.fillRect(8, -4, 9, 8);
    ctx.shadowBlur = 0;

    // Dust Hatch Door (pops open on crash)
    if (crashed) {
      ctx.fillStyle = '#ff3d71';
      ctx.beginPath();
      ctx.arc(-22, 0, 16, Math.PI * 0.4, Math.PI * 1.6);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 6. Cashout Safe Dock Celebration or Crash Detonation
    if (view.cashoutX100 !== null) {
      // Home base charging dock slides in and mates with vacuum
      const dockX = vacuumCenter.x + 58;
      const dockY = vacuumCenter.y - 32;
      ctx.fillStyle = '#f0f4f8';
      ctx.fillRect(dockX, dockY, 26, 64);
      ctx.fillStyle = '#37474f';
      ctx.fillRect(dockX + 4, dockY + 8, 18, 48);

      // Green charge pulse
      ctx.fillStyle = COLOURS.cashedOut;
      ctx.shadowColor = COLOURS.cashedOut;
      ctx.shadowBlur = 18;
      ctx.fillRect(dockX + 10, dockY + 22, 6, 20);
      ctx.shadowBlur = 0;

      // Happy beep sparks
      ctx.fillStyle = '#b9f6ca';
      for (let s = 0; s < 5; s++) {
        const sx = dockX + 12 + Math.cos(s * 1.3 + view.elapsed * 0.005) * 35;
        const sy = dockY + 32 + Math.sin(s * 1.3 + view.elapsed * 0.005) * 35;
        ctx.beginPath();
        ctx.arc(sx, sy, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (crashed) {
      // Detonation of dust bin: tangled earbuds, lint explosion, shoelaces!
      ctx.save();
      // Tangled shoelace/earbuds around center
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(vacuumCenter.x - 30, vacuumCenter.y - 40);
      ctx.bezierCurveTo(vacuumCenter.x + 20, vacuumCenter.y - 10, vacuumCenter.x - 10, vacuumCenter.y + 40, vacuumCenter.x + 45, vacuumCenter.y + 35);
      ctx.stroke();

      // Earbud tip
      ctx.fillStyle = '#e0e0e0';
      ctx.beginPath();
      ctx.arc(vacuumCenter.x + 45, vacuumCenter.y + 35, 6, 0, Math.PI * 2);
      ctx.fill();

      // Bursting dust cloud & debris
      const burstProgress = clamp01(age / 0.8);
      const burstRadius = burstProgress * 180;
      ctx.globalAlpha = clamp01(1 - burstProgress * 0.9);
      for (let d = 0; d < 18; d++) {
        const dAngle = d * (Math.PI * 2 / 18);
        const dx = vacuumCenter.x + Math.cos(dAngle) * burstRadius;
        const dy = vacuumCenter.y + Math.sin(dAngle) * (burstRadius * 0.7);
        ctx.fillStyle = d % 3 === 0 ? '#b0bec5' : d % 2 === 0 ? '#ffb74d' : '#8d6e63';
        ctx.beginPath();
        ctx.arc(dx, dy, 7 + (d % 6), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 7. Heads Up Display (HUD)
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Game Title & Subtitle Banner
    ctx.fillStyle = COLOURS.text;
    ctx.font = '800 32px "Trebuchet MS", system-ui, sans-serif';
    ctx.fillText('VACUUM RUNAWAY', 480, 52);
    ctx.font = '600 14px system-ui, sans-serif';
    ctx.fillStyle = COLOURS.accent;
    ctx.fillText('⚡ ROGUE AI CLEANER ESCAPES THE HOME ⚡', 480, 84);

    // Multiplier Callout
    const punch = crashed ? (1 - clamp01((age - 0.12) / 0.25)) ** 2 : 0;
    const multColor = crashed ? COLOURS.crashed : view.cashoutX100 !== null ? COLOURS.cashedOut : tension > 0.65 ? COLOURS.accentOrange : COLOURS.accent;
    ctx.fillStyle = multColor;
    ctx.font = `800 ${84 * (1 + 0.15 * punch)}px "Courier New", monospace`;
    ctx.shadowColor = multColor;
    ctx.shadowBlur = running ? 14 : 4;
    ctx.fillText(formatX(view.currentX100), 480, 154);
    ctx.shadowBlur = 0;

    // Comical Suction RPM / Turbo Gauge
    const rpmValue = Math.floor(2500 + tension * 48000 + (running ? Math.sin(view.elapsed * 0.05) * 450 : 0));
    ctx.fillStyle = COLOURS.muted;
    ctx.font = '700 13px system-ui, monospace';
    ctx.fillText(`MOTOR TURBO: ${running || crashed ? rpmValue.toLocaleString() : 'IDLE'} RPM  |  BIN CAPACITY: ${Math.min(100, Math.floor(15 + tension * 85))}%`, 480, 204);

    // Milestone Callout
    const passedMilestone = running ? MILESTONES[milestoneIdx - 1] : undefined;
    const milestoneText = passedMilestone ? `★ ${passedMilestone[1]} ★` : view.phase === 'betting' ? 'Ready for deployment · Place your bet' : view.phase === 'crashed' ? '💥 SNAGGED ON EARBUDS · DUST HATCH BLOWN' : 'Initializing AI navigation systems';
    ctx.fillStyle = crashed ? COLOURS.crashed : COLOURS.gold;
    ctx.font = '600 18px system-ui, sans-serif';
    ctx.fillText(milestoneText, 480, 474);

    // Bottom Stake Line
    const [line, lineColour] = stakeLine(view);
    ctx.fillStyle = lineColour;
    ctx.font = '700 18px system-ui, sans-serif';
    ctx.fillText(line, 480, 508);

    ctx.restore();
  }

  return { draw };
}
