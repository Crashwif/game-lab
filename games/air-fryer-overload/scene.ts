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
  bgDark: '#0e1117',
  counterTop: '#242a35',
  counterEdge: '#171c24',
  tileGrout: '#1e2430',
  tileBase: '#2a3242',
  chromeDark: '#363d4a',
  chromeLight: '#7c889e',
  chromeHi: '#d8e1f0',
  neonOrange: '#ff5500',
  heatRed: '#ff1a40',
  plasmaViolet: '#c341ff',
  tastyGold: '#ffb300',
  marinara: '#a81313',
  text: '#f3f6fc',
  muted: '#8f9db5',
  crashed: '#ff3b30',
  cashedOut: '#34c759',
};

const MILESTONES: [x100: number, caption: string][] = [
  [120, 'Tater tots begin sizzling gently'],
  [150, 'Cheddar wedge starts weeping grease'],
  [200, 'Coils glow cherry red through vent slats'],
  [250, 'Frozen pizza rolls seal together into a sphere'],
  [300, 'Vibration slides spice shakers off counter'],
  [500, 'Thick hickory smoke triggers hall alarm'],
  [1000, 'The basket handle glows translucent white'],
  [10000, 'Drawer bulges outward against locking latch'],
  [100000, 'Grease plume forms plasma arc inside chamber'],
  [1000000, 'Countertop begins sublimating into fried ash'],
];

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function stakeLine(view: SceneView): [text: string, colour: string] {
  const crashed = view.phase === 'crashed';
  if (view.cashoutX100 !== null) {
    return [`Golden crunch served at ${formatX(view.cashoutX100)} · feast secured`, COLOURS.cashedOut];
  }
  if (view.stake === null) {
    return [crashed ? 'Basket detonated · spectator unharmed' : 'Watching the countertop rattle · no credits riding', COLOURS.muted];
  }
  if (crashed) return [`${credits(view.stake)} vaporized with the drywall`, COLOURS.crashed];
  return [`Cranking up the heat · ${credits(view.stake)} frying`, COLOURS.tastyGold];
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  type: 'smoke' | 'spark' | 'grease' | 'tender';
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'hardstyle', crash: 'boom' });
  const particles: Particle[] = [];
  let previousPhase: SceneView['phase'] | null = null;
  let previousCashout: number | null = null;
  let previousMilestone = 0;
  let lastParticleSpawn = 0;

  function spawnSmoke(x: number, y: number, tension: number) {
    particles.push({
      x: x + (Math.random() - 0.5) * 40,
      y,
      vx: (Math.random() - 0.5) * (30 + tension * 60),
      vy: -(40 + Math.random() * 80 + tension * 120),
      life: 0,
      maxLife: 1.2 + Math.random() * 0.8,
      size: 10 + Math.random() * 16,
      type: 'smoke',
    });
  }

  function spawnExplosion(cx: number, cy: number) {
    for (let i = 0; i < 45; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 120 + Math.random() * 450;
      particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 60,
        life: 0,
        maxLife: 1.0 + Math.random() * 1.5,
        size: 8 + Math.random() * 18,
        type: Math.random() < 0.4 ? 'tender' : Math.random() < 0.7 ? 'grease' : 'spark',
      });
    }
  }

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const cashedOut = view.cashoutX100 !== null;
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(Math.max(1, view.currentX100 / 100)) / 3);

    audio.update(view.phase, tension);

    const milestoneIndex = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;
    if (previousPhase !== null && running && cashedOut && previousCashout === null) {
      audio.cashout();
      audio.fx('ding', 0.9);
      audio.fx('kaching', 0.6);
    }
    if (crashed && previousPhase !== 'crashed') {
      audio.crash('boom', previousPhase === null || view.crashAge > 1500);
      audio.fx('shatter', 0.8);
      spawnExplosion(480, 310);
    }
    if (running && previousPhase === 'running' && milestoneIndex > previousMilestone) {
      audio.milestone(milestoneIndex);
      audio.fx('hiss', 0.5 + 0.5 * tension);
    }
    previousPhase = view.phase;
    previousCashout = view.cashoutX100;
    previousMilestone = milestoneIndex;

    const crashAgeSec = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const crashShake = crashed ? 18 * Math.exp(-crashAgeSec * 3.5) : 0;
    const runShake = running ? (1 + tension * 10 + depth * 6) : 0;
    const totalShake = crashShake + runShake;
    const shakeX = (Math.sin(now * 0.08) + Math.cos(now * 0.13)) * 0.5 * totalShake;
    const shakeY = (Math.cos(now * 0.09) - Math.sin(now * 0.11)) * 0.4 * totalShake;

    // Spawn smoke when heating
    if (running && now - lastParticleSpawn > Math.max(30, 160 - tension * 130)) {
      lastParticleSpawn = now;
      spawnSmoke(440, 205, tension);
      spawnSmoke(520, 205, tension);
    }

    // Update particles (capped delta)
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i]!;
      p.life += 0.016;
      p.x += p.vx * 0.016;
      p.y += p.vy * 0.016;
      if (p.type === 'smoke') {
        p.size += 0.35;
        p.vx += (Math.random() - 0.5) * 5;
      } else {
        p.vy += 280 * 0.016; // gravity for tenders/grease
      }
      if (p.life >= p.maxLife) particles.splice(i, 1);
    }

    ctx.save();
    ctx.translate(shakeX, shakeY);

    // 1. Kitchen background (wall tiles + counter)
    ctx.fillStyle = COLOURS.bgDark;
    ctx.fillRect(-20, -20, 1000, 580);

    // Subway tiles
    ctx.strokeStyle = COLOURS.tileGrout;
    ctx.lineWidth = 2;
    for (let y = 0; y < 380; y += 38) {
      const offset = (Math.floor(y / 38) % 2) * 45;
      for (let x = -40; x < 1000; x += 90) {
        ctx.fillStyle = COLOURS.tileBase;
        ctx.fillRect(x + offset, y, 88, 36);
        ctx.strokeRect(x + offset, y, 88, 36);
      }
    }

    // Grease splatters on wall
    ctx.fillStyle = 'rgba(70, 40, 10, 0.28)';
    ctx.beginPath();
    ctx.arc(380, 180, 24, 0, Math.PI * 2);
    ctx.arc(590, 160, 32, 0, Math.PI * 2);
    ctx.arc(320, 240, 16, 0, Math.PI * 2);
    ctx.fill();

    // Countertop
    const counterGrad = ctx.createLinearGradient(0, 370, 0, 540);
    counterGrad.addColorStop(0, COLOURS.counterTop);
    counterGrad.addColorStop(1, COLOURS.counterEdge);
    ctx.fillStyle = counterGrad;
    ctx.fillRect(-20, 370, 1000, 170);
    ctx.fillStyle = '#3a4354';
    ctx.fillRect(-20, 370, 1000, 8); // counter top highlight

    // Spice shakers that slide/tip
    const shakerShift = tension > 0.5 ? Math.min(60, (tension - 0.5) * 120) : 0;
    const shakerTilted = tension > 0.8;
    ctx.save();
    ctx.translate(760 + shakerShift, 368);
    if (shakerTilted) ctx.rotate(0.35);
    ctx.fillStyle = '#b0bec5';
    ctx.fillRect(-12, -45, 24, 45);
    ctx.fillStyle = '#cfd8dc';
    ctx.fillRect(-10, -52, 20, 7);
    ctx.fillStyle = '#e53935'; // Paprika label
    ctx.fillRect(-12, -32, 24, 16);
    ctx.restore();

    // 2. Air Fryer Centerpiece
    const fryerX = 480;
    const fryerY = 320;
    const fryerW = 210 + (running ? Math.sin(now * 0.05) * tension * 8 : 0);
    const fryerH = 220;

    // Heat color escalation: orange -> deep red -> ultra plasma violet
    const coilColor = tension < 0.4
      ? COLOURS.neonOrange
      : tension < 0.75
      ? COLOURS.heatRed
      : COLOURS.plasmaViolet;

    // Glowing aura behind unit when hot
    if (tension > 0.1 && !crashed) {
      const glow = ctx.createRadialGradient(fryerX, fryerY, 30, fryerX, fryerY, 200);
      glow.addColorStop(0, coilColor);
      glow.addColorStop(1, 'transparent');
      ctx.globalAlpha = 0.25 + tension * 0.45;
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(fryerX, fryerY, 210, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // Fryer Main Housing
    ctx.save();
    ctx.translate(fryerX, fryerY);

    if (!crashed || crashAgeSec > 0.08) {
      // Main Body
      const bodyGrad = ctx.createLinearGradient(-fryerW / 2, -fryerH / 2, fryerW / 2, fryerH / 2);
      bodyGrad.addColorStop(0, COLOURS.chromeHi);
      bodyGrad.addColorStop(0.3, COLOURS.chromeLight);
      bodyGrad.addColorStop(0.7, COLOURS.chromeDark);
      bodyGrad.addColorStop(1, '#1b1f26');
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.roundRect(-fryerW / 2, -fryerH / 2, fryerW, fryerH, [36, 36, 18, 18]);
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#5a6578';
      ctx.stroke();

      // Top Vent Grille
      ctx.fillStyle = '#141820';
      ctx.beginPath();
      ctx.roundRect(-fryerW * 0.4, -fryerH / 2 + 12, fryerW * 0.8, 22, 6);
      ctx.fill();
      for (let vx = -fryerW * 0.35; vx <= fryerW * 0.35; vx += 12) {
        ctx.fillStyle = running && tension > 0.2 ? coilColor : '#2c3340';
        ctx.fillRect(vx, -fryerH / 2 + 15, 6, 16);
      }

      // Digital Control Panel
      ctx.fillStyle = '#0a0d12';
      ctx.beginPath();
      ctx.roundRect(-fryerW * 0.38, -fryerH / 2 + 42, fryerW * 0.76, 40, 8);
      ctx.fill();
      ctx.fillStyle = tension > 0.6 ? COLOURS.heatRed : '#00e5ff';
      ctx.font = '700 15px ui-monospace, monospace';
      ctx.textAlign = 'center';
      const tempReadout = running
        ? `${Math.min(9999, Math.floor(350 + tension * 4200))}°F`
        : crashed
        ? 'ERR: MELT'
        : 'READY 400°';
      ctx.fillText(tempReadout, 0, -fryerH / 2 + 67);

      // Basket Drawer & Window
      const drawerY = -fryerH / 2 + 92;
      const drawerH = fryerH - 100;
      const drawerW = fryerW * 0.88;

      ctx.fillStyle = '#1e242d';
      ctx.beginPath();
      ctx.roundRect(-drawerW / 2, drawerY, drawerW, drawerH, 12);
      ctx.fill();
      ctx.strokeStyle = '#475366';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Basket Window Glass
      const winW = drawerW * 0.75;
      const winH = drawerH * 0.55;
      ctx.fillStyle = '#06080c';
      ctx.beginPath();
      ctx.roundRect(-winW / 2, drawerY + 12, winW, winH, 8);
      ctx.fill();

      // Food & internal fury visible through glass
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(-winW / 2, drawerY + 12, winW, winH, 8);
      ctx.clip();

      // Churning heat gradient inside
      const churnGrad = ctx.createRadialGradient(0, drawerY + 36, 10, 0, drawerY + 36, winW * 0.6);
      churnGrad.addColorStop(0, coilColor);
      churnGrad.addColorStop(1, '#2b0900');
      ctx.fillStyle = churnGrad;
      ctx.globalAlpha = 0.4 + tension * 0.55;
      ctx.fillRect(-winW / 2, drawerY + 12, winW, winH);
      ctx.globalAlpha = 1;

      // Swirling food silhouettes (tots, mozzarella sticks, pizza rolls)
      const swirl = now * 0.005 + tension * 4;
      ctx.fillStyle = '#c77800';
      ctx.beginPath();
      ctx.arc(Math.sin(swirl) * 25, drawerY + 35 + Math.cos(swirl) * 12, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e69500';
      ctx.beginPath();
      ctx.roundRect(Math.cos(swirl * 1.2) * 30 - 15, drawerY + 28, 30, 10, 4);
      ctx.fill();
      ctx.restore();

      // Drawer Handle (heats up to white hot)
      const handleY = drawerY + winH + 16;
      const handleGrad = ctx.createLinearGradient(0, handleY, 0, handleY + 22);
      if (tension > 0.7) {
        handleGrad.addColorStop(0, '#ffffff');
        handleGrad.addColorStop(1, coilColor);
      } else {
        handleGrad.addColorStop(0, '#475366');
        handleGrad.addColorStop(1, '#1b1f27');
      }
      ctx.fillStyle = handleGrad;
      ctx.beginPath();
      ctx.roundRect(-24, handleY, 48, 18, 6);
      ctx.fill();
      ctx.strokeStyle = '#7c889e';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.restore();

    // 3. Smoke & Shrapnel Particles
    for (const p of particles) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      if (p.type === 'smoke') {
        ctx.fillStyle = `rgba(${160 + tension * 60}, ${150 - tension * 80}, ${160 - tension * 100}, ${alpha * 0.6})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.type === 'spark') {
        ctx.fillStyle = coilColor;
        ctx.fillRect(p.x, p.y, p.size * 0.6, p.size * 0.6);
      } else if (p.type === 'tender') {
        ctx.fillStyle = COLOURS.tastyGold;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.size, p.size * 0.6, p.vx * 0.01, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.type === 'grease') {
        ctx.fillStyle = COLOURS.marinara;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 0.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    // 4. Cashed Out Celebration Overlay (Crispy Feast Served)
    if (cashedOut && !crashed) {
      ctx.save();
      ctx.translate(480, 410);
      // Porcelain Serving Plate
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(0, 0, 120, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#e0e6ed';
      ctx.lineWidth = 4;
      ctx.stroke();

      // Crispy golden mozzarella sticks with cheese pull
      ctx.fillStyle = COLOURS.tastyGold;
      ctx.beginPath();
      ctx.roundRect(-45, -20, 38, 14, 6);
      ctx.roundRect(-5, -24, 42, 14, 6);
      ctx.roundRect(15, -16, 36, 12, 6);
      ctx.fill();

      // Marinara dip cup
      ctx.fillStyle = '#f8f9fa';
      ctx.beginPath();
      ctx.arc(-65, -8, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = COLOURS.marinara;
      ctx.beginPath();
      ctx.arc(-65, -8, 10, 0, Math.PI * 2);
      ctx.fill();

      // Cheesy steam wafts
      ctx.strokeStyle = 'rgba(255, 240, 190, 0.7)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-15, -26);
      ctx.quadraticCurveTo(-22, -45, -12, -60);
      ctx.moveTo(12, -26);
      ctx.quadraticCurveTo(24, -45, 16, -60);
      ctx.stroke();
      ctx.restore();
    }

    // 5. Crash Visual Aftermath
    if (crashed) {
      // Wall Hole Blast Mark
      ctx.fillStyle = 'rgba(15, 10, 8, 0.85)';
      ctx.beginPath();
      ctx.arc(480, 310, 95, 0, Math.PI * 2);
      ctx.fill();

      // Blown Door Fragment wedged in counter
      ctx.save();
      ctx.translate(480 + Math.sin(crashAgeSec * 2) * 10, 360);
      ctx.rotate(-0.4);
      ctx.fillStyle = '#1b1f27';
      ctx.fillRect(-60, -30, 120, 60);
      ctx.strokeStyle = COLOURS.heatRed;
      ctx.lineWidth = 3;
      ctx.strokeRect(-60, -30, 120, 60);
      ctx.restore();

      // Fire Flash Overlay on initial explosion
      if (crashAgeSec < 0.25) {
        ctx.fillStyle = `rgba(255, 120, 20, ${1 - crashAgeSec / 0.25})`;
        ctx.fillRect(-20, -20, 1000, 580);
      }
    }

    // 6. HUD / Titles / Multiplier Readout
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Header Title
    ctx.fillStyle = COLOURS.text;
    ctx.font = '900 40px system-ui, sans-serif';
    ctx.fillText('AIR FRYER OVERLOAD', 480, 48);

    ctx.fillStyle = COLOURS.muted;
    ctx.font = '600 16px system-ui, sans-serif';
    ctx.fillText('CRAM THE BASKET · CRANK PAST MANUFACTURER LIMITS', 480, 78);

    // Multiplier Display
    const multColor = crashed
      ? COLOURS.crashed
      : cashedOut
      ? COLOURS.cashedOut
      : tension > 0.6
      ? coilColor
      : COLOURS.text;
    const multScale = running ? 1 + tension * 0.12 : 1;
    ctx.fillStyle = multColor;
    ctx.font = `900 ${Math.round(82 * multScale)}px ui-monospace, monospace`;
    ctx.fillText(formatX(view.currentX100), 480, 142);

    // Live Milestone Story Beat
    const activeMilestone = MILESTONES[milestoneIndex - 1];
    const caption = running
      ? (activeMilestone ? activeMilestone[1] : 'Heating coils priming...')
      : crashed
      ? 'DRAWER BLOWN THROUGH DRYWALL · CRASHED'
      : cashedOut
      ? 'CRISPY PERFECTION SERVED'
      : 'Set timer and prepare the basket';

    ctx.fillStyle = tension > 0.75 ? COLOURS.neonOrange : COLOURS.text;
    ctx.font = '600 24px system-ui, sans-serif';
    ctx.fillText(caption, 480, 472, 880);

    // Stake / Player Status
    const [line, lineCol] = stakeLine(view);
    ctx.fillStyle = lineCol;
    ctx.font = '700 21px system-ui, sans-serif';
    ctx.fillText(line, 480, 510, 880);

    ctx.restore();
  }

  return { draw };
}
