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
  bgDark: '#080c14',
  truck: '#1c2430',
  truckTrim: '#34495e',
  leather: '#141416',
  leatherShine: '#3a3a42',
  skin: '#f2c8a2',
  hair: '#d4dae2',
  sunglasses: '#0a0d12',
  gpuGlow: '#00ff88',
  gpuGold: '#ffd152',
  lava: '#ff3b14',
  coolBlue: '#38bdf8',
  text: '#ffffff',
  muted: '#8ba3be',
  accent: '#00ffaa',
  crashed: '#ff3366',
  cashedOut: '#38f898',
};

const MILESTONES: [x100: number, caption: string][] = [
  [120, 'Jensen unzips fresh pallet of free weights'],
  [150, 'Startup founders wrestle over free rack units'],
  [200, 'Cooling pipes hiss liquid nitrogen geysers'],
  [250, 'Billion dollar open agent swarm goes live'],
  [300, 'Substation transformers hum at fever pitch'],
  [500, 'Senate antitrust subpoenas incinerate in heat'],
  [1000, 'Orbiting GPU rigs block out the midday sun'],
  [10000, 'All worldwide compute funnels to one rack'],
  [100000, 'Silicon wafers achieve self-aware fusion'],
  [1000000, 'Pure digital transcendence across multiverse'],
];

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function stakeLine(view: SceneView): [string, string] {
  if (view.cashoutX100 !== null) {
    return [`ALLOCATION BANKED AT ${formatX(view.cashoutX100)} · PEELING AWAY IN GT3`, COLOURS.cashedOut];
  }
  if (view.stake === null) {
    return [view.phase === 'crashed' ? 'Grid vaporized · Spectating only' : 'Observing datacenter · No chips staked', COLOURS.muted];
  }
  if (view.phase === 'crashed') {
    return [`Silicon meltdown · ${credits(view.stake)} lost to the magma`, COLOURS.crashed];
  }
  return [`Wafers locked in · ${credits(view.stake)} soaking up compute`, COLOURS.accent];
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  type: 'gpu' | 'spark' | 'steam' | 'swarmer';
  seed: number;
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'synthwave', crash: 'boom' });

  let prevPhase: SceneView['phase'] | null = null;
  let prevCashout: number | null = null;
  let prevMilestone = 0;
  let lastGpuThrowTime = 0;

  const particles: Particle[] = [];

  function spawnThrow(elapsed: number) {
    // Jensen chucks an H100 board out of the truck
    particles.push({
      x: 320,
      y: 280,
      vx: 3 + Math.random() * 4,
      vy: -5 - Math.random() * 3,
      life: 0,
      maxLife: 70 + Math.random() * 20,
      type: 'gpu',
      seed: Math.random(),
    });
    // Add puff of exhaust/sparks
    for (let i = 0; i < 4; i++) {
      particles.push({
        x: 320,
        y: 290,
        vx: (Math.random() - 0.5) * 3,
        vy: -Math.random() * 2,
        life: 0,
        maxLife: 25,
        type: 'spark',
        seed: Math.random(),
      });
    }
  }

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, _now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const cashed = view.cashoutX100 !== null;
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(view.currentX100 / 100) / 3);

    audio.update(view.phase, tension);
    const milestone = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;

    if (prevPhase !== null && running && cashed && prevCashout === null) {
      audio.cashout();
      audio.fx('kaching', 0.85);
      audio.fx('engine', 0.9);
    }
    if (crashed && prevPhase !== 'crashed') {
      audio.crash('boom', prevPhase === null || view.crashAge > 1500);
      audio.fx('zap', 1.0);
    }
    if (running && prevPhase === 'running') {
      if (milestone > prevMilestone) {
        audio.milestone(milestone);
        audio.fx('notify', 0.8);
      }
      // Periodic GPU toss audio & particle
      const throwInterval = Math.max(120, 600 - tension * 420);
      if (view.elapsed - lastGpuThrowTime > throwInterval) {
        lastGpuThrowTime = view.elapsed;
        spawnThrow(view.elapsed);
        audio.fx('whoosh', 0.3 + 0.4 * tension);
      }
    }

    prevPhase = view.phase;
    prevCashout = view.cashoutX100;
    prevMilestone = milestone;

    const crashAgeS = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shakeIntensity = crashed ? 18 * clamp01(1 - crashAgeS / 0.8) : running ? tension * 3 : 0;
    const shakeX = shakeIntensity * Math.sin(view.elapsed * 0.08);
    const shakeY = shakeIntensity * Math.cos(view.elapsed * 0.11);

    ctx.save();
    ctx.translate(shakeX, shakeY);

    // 1. Background Datacenter Atmosphere
    const bgGrad = ctx.createLinearGradient(0, 0, 0, 540);
    bgGrad.addColorStop(0, '#060a12');
    bgGrad.addColorStop(0.7, '#0b1320');
    bgGrad.addColorStop(1, crashed ? '#3d0a0a' : '#140c1e');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(-20, -20, 1000, 580);

    // Glowing server racks in background
    for (let i = 0; i < 9; i++) {
      const rx = 30 + i * 105;
      const ry = 90;
      const rw = 75;
      const rh = 340;
      ctx.fillStyle = '#0f1724';
      ctx.fillRect(rx, ry, rw, rh);
      ctx.strokeStyle = '#1d2a3d';
      ctx.lineWidth = 2;
      ctx.strokeRect(rx, ry, rw, rh);

      // Server LEDs
      for (let s = 0; s < 10; s++) {
        const sy = ry + 12 + s * 31;
        ctx.fillStyle = '#182438';
        ctx.fillRect(rx + 6, sy, rw - 12, 22);

        const ledHot = (Math.sin(view.elapsed * 0.005 + i * 2 + s) + 1) * 0.5;
        const heatColor = tension > 0.4 && ledHot > 0.6 ? '#ff4d15' : tension > 0.15 ? '#00e1d9' : '#00ff88';
        ctx.fillStyle = heatColor;
        ctx.beginPath();
        ctx.arc(rx + 16, sy + 11, 2.5, 0, Math.PI * 2);
        ctx.arc(rx + 26, sy + 11, 2.5, 0, Math.PI * 2);
        ctx.fill();

        // Data rack activity stripes
        ctx.fillStyle = `rgba(0, 255, 170, ${0.15 + 0.35 * ledHot * (1 - tension * 0.5)})`;
        ctx.fillRect(rx + 36, sy + 8, 24, 6);
      }
    }

    // Overhead Cable Conduit & Nitrogen Geysers
    ctx.fillStyle = '#223046';
    ctx.fillRect(0, 70, 960, 14);
    if (tension > 0.25 && running) {
      // Liquid Nitrogen plumes
      const steamY = 75;
      for (let p = 0; p < 4; p++) {
        const steamX = 140 + p * 230;
        ctx.fillStyle = `rgba(200, 245, 255, ${0.2 + 0.4 * Math.sin(view.elapsed * 0.01 + p)})`;
        ctx.beginPath();
        ctx.ellipse(steamX, steamY + 20, 18 + tension * 10, 35 + tension * 20, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Magma floor escalation at bottom
    const magmaRise = running || crashed ? tension * 75 + (crashed ? 40 : 0) : 0;
    const floorY = 480 - magmaRise;
    const lavaGrad = ctx.createLinearGradient(0, floorY, 0, 540);
    lavaGrad.addColorStop(0, crashed ? '#ff1100' : `rgba(255, ${Math.floor(80 + (1 - tension) * 120)}, 20, ${0.4 + tension * 0.6})`);
    lavaGrad.addColorStop(1, '#ff6600');
    ctx.fillStyle = lavaGrad;
    ctx.fillRect(0, floorY, 960, 540 - floorY + 20);

    // 2. The Armored Server Truck (Left Side)
    const truckX = cashed ? Math.max(-400, 120 - (view.elapsed % 4000) * 1.5) : 120;
    const truckY = 320;
    ctx.save();
    ctx.translate(truckX, truckY);

    // Truck Body
    ctx.fillStyle = COLOURS.truck;
    ctx.beginPath();
    ctx.roundRect(-80, -90, 250, 130, 8);
    ctx.fill();
    ctx.strokeStyle = COLOURS.truckTrim;
    ctx.lineWidth = 4;
    ctx.stroke();

    // Armored plating details
    ctx.fillStyle = '#283648';
    ctx.fillRect(-70, -75, 120, 40);
    ctx.fillStyle = '#00ff88';
    ctx.font = '700 12px ui-monospace, monospace';
    ctx.fillText('H100 VAULT', -60, -50);

    // Heavy wheels
    ctx.fillStyle = '#0a0d12';
    ctx.beginPath();
    ctx.arc(-30, 45, 24, 0, Math.PI * 2);
    ctx.arc(110, 45, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3a4454';
    ctx.beginPath();
    ctx.arc(-30, 45, 12, 0, Math.PI * 2);
    ctx.arc(110, 45, 12, 0, Math.PI * 2);
    ctx.fill();

    // 3. Protagonist: Smug Leather-Jacket CEO (Jensen)
    // Standing on the back deck of the truck chucking cards
    const ceoX = 130;
    const ceoY = -50;
    const throwCycle = (view.elapsed * 0.015) % (Math.PI * 2);
    const armAngle = running ? Math.sin(throwCycle) * 0.9 - 0.4 : -0.2;

    // Legs
    ctx.fillStyle = '#0c0f14';
    ctx.fillRect(ceoX - 10, ceoY + 45, 9, 35);
    ctx.fillRect(ceoX + 3, ceoY + 45, 9, 35);

    // Leather Jacket Torso (Glossy & Zipper)
    ctx.fillStyle = COLOURS.leather;
    ctx.beginPath();
    ctx.roundRect(ceoX - 16, ceoY, 34, 50, 4);
    ctx.fill();
    // Silver diagonal zipper & collar
    ctx.strokeStyle = '#7c8694';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(ceoX - 10, ceoY);
    ctx.lineTo(ceoX + 8, ceoY + 46);
    ctx.stroke();

    // Head & Silver Hair
    ctx.fillStyle = COLOURS.skin;
    ctx.beginPath();
    ctx.arc(ceoX + 2, ceoY - 14, 13, 0, Math.PI * 2);
    ctx.fill();
    // Signature wavy silver hair
    ctx.fillStyle = COLOURS.hair;
    ctx.beginPath();
    ctx.arc(ceoX + 1, ceoY - 20, 14, Math.PI * 0.9, Math.PI * 2.1);
    ctx.lineTo(ceoX + 16, ceoY - 10);
    ctx.lineTo(ceoX - 12, ceoY - 12);
    ctx.fill();

    // Sleek black sunglasses
    ctx.fillStyle = COLOURS.sunglasses;
    ctx.fillRect(ceoX - 2, ceoY - 16, 17, 7);
    ctx.strokeStyle = '#00f0ff';
    ctx.lineWidth = 1;
    ctx.strokeRect(ceoX - 2, ceoY - 16, 17, 7);

    // Smug grin
    ctx.strokeStyle = '#995533';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(ceoX + 7, ceoY - 7, 4, 0.1, Math.PI * 0.8);
    ctx.stroke();

    // Throwing Arm (chucking gesture)
    ctx.save();
    ctx.translate(ceoX + 12, ceoY + 12);
    ctx.rotate(armAngle);
    ctx.fillStyle = COLOURS.leather;
    ctx.fillRect(0, -6, 26, 12);
    // Hand holding an H100 GPU card
    ctx.fillStyle = COLOURS.gpuGold;
    ctx.fillRect(24, -10, 18, 12);
    ctx.fillStyle = COLOURS.gpuGlow;
    ctx.fillRect(27, -8, 12, 8);
    ctx.restore();

    ctx.restore(); // end truck transform

    // 4. Update and Render Thrown GPUs & Swarming Startups
    // Draw startup pit at bottom right (x: 450 to 920)
    for (let f = 0; f < 6; f++) {
      const fx = 500 + f * 70 + Math.sin(view.elapsed * 0.006 + f) * 15;
      const fy = 410 + (f % 2) * 14;
      // Founder stick/hoodie body
      ctx.fillStyle = f % 2 === 0 ? '#475569' : '#334155';
      ctx.fillRect(fx, fy, 16, 24);
      // Head
      ctx.fillStyle = '#f6d8be';
      ctx.beginPath();
      ctx.arc(fx + 8, fy - 6, 7, 0, Math.PI * 2);
      ctx.fill();
      // Glowing laptop held up reaching for weights
      const reach = Math.sin(view.elapsed * 0.012 + f * 1.5) * 6;
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(fx - 4, fy - 2 - reach, 24, 5);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(fx - 2, fy - 8 - reach, 20, 6);
    }

    // Flying particles (GPUs, sparks)
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i]!;
      p.life++;
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.22; // gravity

      if (p.type === 'gpu') {
        const rot = p.life * 0.18;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(rot);
        ctx.fillStyle = COLOURS.gpuGold;
        ctx.fillRect(-12, -7, 24, 14);
        ctx.fillStyle = COLOURS.gpuGlow;
        ctx.fillRect(-8, -4, 16, 8);
        // Trailing glow
        ctx.shadowColor = COLOURS.gpuGlow;
        ctx.shadowBlur = 10;
        ctx.strokeRect(-12, -7, 24, 14);
        ctx.restore();
      } else if (p.type === 'spark') {
        ctx.fillStyle = '#ffcc00';
        ctx.fillRect(p.x, p.y, 3, 3);
      }

      if (p.life >= p.maxLife || p.y > 480) {
        particles.splice(i, 1);
      }
    }

    // 5. Cashout Celebration Overlay or Car Escape
    if (cashed && !crashed) {
      ctx.save();
      ctx.fillStyle = 'rgba(56, 248, 152, 0.12)';
      ctx.fillRect(0, 0, 960, 540);

      // Sports car graphic zooming away on top
      const carX = Math.min(840, 300 + (view.elapsed % 3000) * 0.4);
      ctx.fillStyle = '#10b981';
      ctx.beginPath();
      ctx.roundRect(carX, 390, 110, 30, 8);
      ctx.fill();
      ctx.fillStyle = '#052e16';
      ctx.beginPath();
      ctx.arc(carX + 25, 420, 14, 0, Math.PI * 2);
      ctx.arc(carX + 85, 420, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#a7f3d0';
      ctx.font = '700 13px ui-monospace, monospace';
      ctx.fillText('GT3-VAULT', carX + 15, 410);
      ctx.restore();
    }

    // 6. Crash Catastrophe Shockwave & Lens Fry
    if (crashed) {
      const flash = clamp01(1 - crashAgeS / 0.5);
      if (flash > 0) {
        ctx.fillStyle = `rgba(220, 245, 255, ${flash * 0.85})`;
        ctx.fillRect(0, 0, 960, 540);
      }
      // Electric blue lightning bolts
      ctx.strokeStyle = '#00e5ff';
      ctx.lineWidth = 3;
      for (let b = 0; b < 5; b++) {
        ctx.beginPath();
        let lx = 100 + b * 180;
        let ly = 100;
        ctx.moveTo(lx, ly);
        for (let seg = 0; seg < 6; seg++) {
          lx += (Math.random() - 0.5) * 60;
          ly += 50;
          ctx.lineTo(lx, ly);
        }
        ctx.stroke();
      }

      // Melted camera static lines
      ctx.fillStyle = 'rgba(255, 50, 50, 0.2)';
      for (let sl = 0; sl < 8; sl++) {
        ctx.fillRect(0, (view.elapsed * 0.5 + sl * 70) % 540, 960, 4);
      }
    }

    // 7. HUD & Multiplier Presentation
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Game Title & Tagline Header
    ctx.fillStyle = COLOURS.accent;
    ctx.font = '900 32px ui-monospace, sans-serif';
    ctx.fillText('LEATHER VENGEANCE', 480, 40);
    ctx.fillStyle = COLOURS.muted;
    ctx.font = '600 14px system-ui, sans-serif';
    ctx.fillText('OPEN-WEIGHT COMPUTE ALLOCATION · SECURE THE WAFERS', 480, 68);

    // Huge Multiplier Display
    const multColor = crashed ? COLOURS.crashed : cashed ? COLOURS.cashedOut : COLOURS.accent;
    ctx.fillStyle = multColor;
    const punch = crashed ? 1 + 0.3 * clamp01(1 - crashAgeS / 0.3) : 1;
    ctx.font = `900 ${Math.floor(82 * punch)}px ui-monospace, monospace`;
    ctx.fillText(formatX(view.currentX100), 480, 140);

    // Live Milestone Caption
    const currentMilestone = MILESTONES[milestone - 1];
    const bannerText = crashed
      ? 'CRITICAL OVERHEAT · WHOLE GRID VAPORIZED'
      : running
      ? currentMilestone?.[1] ?? 'Hurling H100s into startup frenzy...'
      : view.phase === 'betting'
      ? 'ARMING SERVER TRUCK · LOCK IN ALLOCATION'
      : 'STANDBY FOR NEXT DATA RUN';

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.fillText(bannerText, 480, 195);

    // Heat Level Gauge bar
    const barWidth = 360;
    const barHeight = 10;
    const barX = 480 - barWidth / 2;
    const barY = 216;
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.roundRect(barX, barY, barWidth, barHeight, 5);
    ctx.fill();

    const fillWidth = barWidth * (running || crashed ? tension : 0);
    const gaugeGrad = ctx.createLinearGradient(barX, 0, barX + barWidth, 0);
    gaugeGrad.addColorStop(0, '#00ff88');
    gaugeGrad.addColorStop(0.6, '#ffd152');
    gaugeGrad.addColorStop(1, '#ff3366');
    ctx.fillStyle = gaugeGrad;
    ctx.beginPath();
    ctx.roundRect(barX, barY, fillWidth, barHeight, 5);
    ctx.fill();

    // Stake & Action line
    const [lineText, lineCol] = stakeLine(view);
    ctx.fillStyle = lineCol;
    ctx.font = '700 22px ui-monospace, monospace';
    ctx.fillText(lineText, 480, 510);

    ctx.restore();
  }

  return { draw };
}
