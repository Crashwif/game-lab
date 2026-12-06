/**
 * Iced Latte Run - Crashwif Game Lab
 * Eight cardboard cup trays versus one wobbly sidewalk subway vent.
 */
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

const MILESTONES: [number, string][] = [
  [120, 'First curb step cleared without any lid pop'],
  [150, 'Car horn honk causes minor tray tremor'],
  [200, 'Pigeon swoops perilously close to the matcha'],
  [250, 'Condensation makes tray bottoms soggy and weak'],
  [300, 'Subway vent air blast ruffles paper jackets'],
  [500, 'Crosswalk countdown timer begins flashing red'],
  [1000, 'Office revolving door approaches at full speed'],
  [10000, 'Door caught on shoulder without cup tilt'],
  [100000, 'Lobby security guard offers a crisp nod'],
  [1000000, 'Immortalized as legendary office barista god'],
];

const COLOURS = {
  sky1: '#1b263b', sky2: '#0d131f',
  buildingDark: '#161d2b', buildingLight: '#243048', windowLit: '#ffd166',
  sidewalk: '#5c6470', curb: '#3d4450', vent: '#2b2f38',
  trayCardboard: '#c19a6b', cupPlastic: '#e2f1f8', coffee: '#6f4e37', matcha: '#7ba05b',
  textLight: '#f4f6fa', accentLatte: '#f6c177', crashRed: '#ff6b6b', safeGreen: '#5af78e',
  sneakerWhite: '#fdfdff',
};

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function stakeLine(view: SceneView): [string, string] {
  const crashed = view.phase === 'crashed';
  if (view.cashoutX100 !== null) return [`Trays parked safely at ${formatX(view.cashoutX100)}! Order delivered!`, COLOURS.safeGreen];
  if (view.stake === null) return [crashed ? 'Splashdown witnessed · zero stains on sneakers' : 'Observing sidewalk run · no credits on the tray', '#94a3b8'];
  if (crashed) return [`Lost ${credits(view.stake)} · drenched white kicks in double espresso`, COLOURS.crashRed];
  return [`Balancing ${credits(view.stake)} across city subway grates!`, COLOURS.accentLatte];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'eurodance', crash: 'splash' });

  let prevPhase: SceneView['phase'] | null = null;
  let prevCashout: number | null = null;
  let prevMilestone = 0;
  let stepTimer = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, _now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const cashedOut = view.cashoutX100 !== null;

    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(view.currentX100 / 100) / 3);
    audio.update(view.phase, tension);

    const milestoneIndex = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;

    if (prevPhase !== null && running && cashedOut && prevCashout === null) {
      audio.cashout();
      audio.fx('ding', 0.8);
    }
    if (crashed && prevPhase !== 'crashed') {
      audio.crash('splash', prevPhase === null || view.crashAge > 1200);
      audio.fx('splash', 0.9);
    }
    if (running && prevPhase === 'running' && milestoneIndex > prevMilestone) {
      audio.milestone(milestoneIndex);
      audio.fx(milestoneIndex % 2 === 0 ? 'whoosh' : 'squeak', 0.6);
    }

    prevPhase = view.phase;
    prevCashout = view.cashoutX100;
    prevMilestone = milestoneIndex;

    const crashAgeS = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 18 * clamp01(1 - crashAgeS / 0.6) ** 2 : (running ? Math.sin(view.elapsed * 0.03) * (tension * 2.2) : 0);

    // Audio step footsteps
    if (running && !cashedOut) {
      const stepInterval = Math.max(140, 360 - tension * 180);
      if (view.elapsed - stepTimer > stepInterval) {
        stepTimer = view.elapsed;
        audio.fx('tick', 0.35 + tension * 0.45);
      }
    }

    ctx.save();
    // Screen shake
    ctx.translate(
      shake * Math.sin((view.elapsed + crashAgeS * 1000) * 0.08),
      shake * Math.cos((view.elapsed + crashAgeS * 1000) * 0.09)
    );

    // 1. SKY & CITYSCAPE BACKGROUND
    const skyGrad = ctx.createLinearGradient(0, 0, 0, 380);
    skyGrad.addColorStop(0, COLOURS.sky1);
    skyGrad.addColorStop(1, COLOURS.sky2);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(-20, -20, 1000, 580);

    // Distant animated skyscraper silhouettes
    const scrollOffset = (view.elapsed * 0.12) % 160;
    for (let i = -1; i < 8; i++) {
      const bx = i * 150 - scrollOffset;
      const bw = 90 + (i % 3) * 20;
      const bh = 140 + ((i * 37) % 110);
      ctx.fillStyle = i % 2 === 0 ? COLOURS.buildingDark : COLOURS.buildingLight;
      ctx.fillRect(bx, 360 - bh, bw, bh);
      // Windows
      ctx.fillStyle = COLOURS.windowLit;
      for (let wy = 360 - bh + 15; wy < 340; wy += 28) {
        for (let wx = bx + 12; wx < bx + bw - 15; wx += 24) {
          if ((wx + wy + i * 13) % 7 > 2) {
            ctx.globalAlpha = 0.55;
            ctx.fillRect(wx, wy, 10, 14);
            ctx.globalAlpha = 1.0;
          }
        }
      }
    }

    // 2. SIDEWALK, CURB, SUBWAY GRATE & STEAM
    ctx.fillStyle = COLOURS.curb;
    ctx.fillRect(0, 360, 960, 180);
    ctx.fillStyle = COLOURS.sidewalk;
    ctx.fillRect(0, 375, 960, 165);

    // Sidewalk expansion cracks / lines moving
    const sidewalkSpeed = running && !cashedOut ? (0.28 + tension * 0.3) : 0;
    const crackX = (view.elapsed * sidewalkSpeed) % 120;
    ctx.strokeStyle = '#474f5b';
    ctx.lineWidth = 3;
    for (let cx = -crackX; cx < 960; cx += 120) {
      ctx.beginPath();
      ctx.moveTo(cx, 375);
      ctx.lineTo(cx - 30, 540);
      ctx.stroke();
    }

    // Subway vent grate directly under intern's balance spot
    const ventX = 400;
    ctx.fillStyle = COLOURS.vent;
    ctx.fillRect(ventX - 110, 420, 220, 75);
    ctx.strokeStyle = '#15171c';
    ctx.lineWidth = 4;
    for (let vx = ventX - 100; vx <= ventX + 100; vx += 16) {
      ctx.beginPath();
      ctx.moveTo(vx, 422);
      ctx.lineTo(vx, 493);
      ctx.stroke();
    }

    // Billowing subway steam plumes
    const steamTime = view.elapsed * 0.003;
    ctx.fillStyle = 'rgba(235, 240, 250, 0.22)';
    for (let s = 0; s < 5; s++) {
      const sx = ventX - 70 + s * 35 + Math.sin(steamTime + s) * 22;
      const sy = 410 - (((view.elapsed * 0.08) + s * 60) % 180);
      const sr = 18 + s * 7 + tension * 10;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Swooping Pigeon (escalation detail)
    if (tension > 0.25) {
      const pigeonCycle = (view.elapsed * 0.002) % (Math.PI * 2);
      const pignX = 720 - Math.sin(pigeonCycle) * 360;
      const pignY = 220 + Math.cos(pigeonCycle * 2) * 55;
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.ellipse(pignX, pignY, 14, 9, 0.2, 0, Math.PI * 2);
      ctx.fill();
      // Flapping wing
      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      ctx.ellipse(pignX - 2, pignY - 6 * Math.sin(view.elapsed * 0.02), 10, 5, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. PROTAGONIST INTERN & TOWER OF LATTE TRAYS
    const charX = 480;
    const charY = 380;
    const walkBob = (running && !cashedOut && !crashed) ? Math.sin(view.elapsed * 0.018) * (4 + tension * 4) : 0;
    const wobbleAngle = (running && !cashedOut && !crashed)
      ? Math.sin(view.elapsed * (0.008 + tension * 0.008)) * (0.04 + tension * 0.16)
      : (crashed ? Math.min(1.2, crashAgeS * 2.5) : 0);

    ctx.save();
    ctx.translate(charX, charY + walkBob);

    // Legs & White Designer Sneakers (vulnerable to coffee)
    const legSwing = (running && !cashedOut && !crashed) ? Math.sin(view.elapsed * 0.015) * 16 : 0;
    // Left leg
    ctx.strokeStyle = '#27384e';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.lineTo(-12 + legSwing, 60);
    ctx.stroke();
    // Left shoe (pristine white sneaker, unless crashed)
    ctx.fillStyle = crashed && crashAgeS > 0.2 ? COLOURS.coffee : COLOURS.sneakerWhite;
    ctx.beginPath();
    ctx.roundRect(-22 + legSwing, 56, 26, 12, 4);
    ctx.fill();

    // Right leg
    ctx.strokeStyle = '#1e2b3c';
    ctx.beginPath();
    ctx.moveTo(10, 0);
    ctx.lineTo(12 - legSwing, 60);
    ctx.stroke();
    // Right shoe
    ctx.fillStyle = crashed && crashAgeS > 0.3 ? COLOURS.coffee : COLOURS.sneakerWhite;
    ctx.beginPath();
    ctx.roundRect(2 - legSwing, 56, 26, 12, 4);
    ctx.fill();

    // Intern Torso (Sweater / lanyard)
    ctx.fillStyle = '#4a90e2';
    ctx.beginPath();
    ctx.roundRect(-22, -65, 44, 66, 8);
    ctx.fill();
    // Lanyard badge dangling wildly
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2.5;
    const lanyardSwing = Math.sin(view.elapsed * 0.02) * 14 * (tension + 0.3);
    ctx.beginPath();
    ctx.moveTo(-6, -60);
    ctx.lineTo(lanyardSwing, -20);
    ctx.lineTo(6, -60);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(lanyardSwing - 6, -20, 12, 16);

    // Intern Head & Expression
    ctx.fillStyle = '#f6d0b1';
    ctx.beginPath();
    ctx.arc(0, -85, 20, 0, Math.PI * 2);
    ctx.fill();
    // Messy Intern Hair
    ctx.fillStyle = '#42281d';
    ctx.beginPath();
    ctx.arc(0, -92, 21, Math.PI, Math.PI * 2);
    ctx.fill();

    // Face details: eyes wide with panic
    const eyeStress = crashed ? 4 : (tension * 3);
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.arc(-7, -86, 2.5 + eyeStress * 0.4, 0, Math.PI * 2);
    ctx.arc(7, -86, 2.5 + eyeStress * 0.4, 0, Math.PI * 2);
    ctx.fill();

    // Mouth: grimace / open scream
    if (crashed) {
      ctx.fillStyle = '#781d1d';
      ctx.beginPath();
      ctx.ellipse(0, -74, 9, 8, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (tension > 0.4) {
      ctx.strokeStyle = '#2d1810';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, -74, 7, 0, Math.PI);
      ctx.stroke();
    }

    // Sweat beads spurting from head
    if (tension > 0.2 && !crashed) {
      ctx.fillStyle = '#7dd3fc';
      for (let sw = 0; sw < 3; sw++) {
        const swX = (sw === 0 ? -22 : 22) + Math.sin(view.elapsed * 0.02 + sw) * 4;
        const swY = -92 - sw * 6;
        ctx.beginPath();
        ctx.arc(swX, swY, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Arms extended upward holding the tray stack
    ctx.strokeStyle = '#3972b5';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(-18, -48);
    ctx.lineTo(-30, -75);
    ctx.lineTo(-14, -100);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(18, -48);
    ctx.lineTo(30, -75);
    ctx.lineTo(14, -100);
    ctx.stroke();

    // 4. THE COFFEE TRAY TOWER (Escalating Stack of 8 trays)
    ctx.save();
    ctx.translate(0, -100);
    ctx.rotate(wobbleAngle);

    const numTrays = Math.min(8, 2 + Math.floor(tension * 6));
    const trayHeight = 20;

    if (!crashed || crashAgeS < 0.1) {
      for (let t = 0; t < numTrays; t++) {
        const ty = -t * trayHeight;
        const traySoggyWobble = Math.sin(view.elapsed * 0.014 + t * 0.8) * (t * 2.5 * tension);

        ctx.save();
        ctx.translate(traySoggyWobble, ty);

        // Cardboard 4-cup carrier tray
        ctx.fillStyle = COLOURS.trayCardboard;
        ctx.beginPath();
        ctx.roundRect(-42, -5, 84, 10, 3);
        ctx.fill();
        // Tray grip cutout
        ctx.fillStyle = '#9c7a4e';
        ctx.fillRect(-8, -2, 16, 4);

        // Drinks sitting inside the tray
        // Cup 1: Iced Latte (left)
        ctx.fillStyle = COLOURS.cupPlastic;
        ctx.beginPath();
        ctx.moveTo(-36, -5);
        ctx.lineTo(-38, -24);
        ctx.lineTo(-18, -24);
        ctx.lineTo(-20, -5);
        ctx.closePath();
        ctx.fill();
        // Liquid inside
        ctx.fillStyle = t % 3 === 1 ? COLOURS.matcha : COLOURS.coffee;
        ctx.fillRect(-35, -19, 15, 13);
        // Dome lid & green straw
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        ctx.beginPath();
        ctx.arc(-28, -24, 9, Math.PI, 0);
        ctx.fill();
        ctx.strokeStyle = '#22c55e';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-28, -24);
        ctx.lineTo(-24, -36);
        ctx.stroke();

        // Cup 2: Iced Latte (right)
        ctx.fillStyle = COLOURS.cupPlastic;
        ctx.beginPath();
        ctx.moveTo(20, -5);
        ctx.lineTo(18, -24);
        ctx.lineTo(38, -24);
        ctx.lineTo(36, -5);
        ctx.closePath();
        ctx.fill();
        // Liquid inside
        ctx.fillStyle = COLOURS.coffee;
        ctx.fillRect(21, -19, 15, 13);
        // Dome lid & straw
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        ctx.beginPath();
        ctx.arc(28, -24, 9, Math.PI, 0);
        ctx.fill();
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(28, -24);
        ctx.lineTo(32, -36);
        ctx.stroke();

        ctx.restore();
      }
    } else {
      // DRAMATIC CRASH EXPLOSION: Brown foam shower, flying lids & ice
      const popAge = crashAgeS * 4.5;
      for (let p = 0; p < 18; p++) {
        const pAngle = (p / 18) * Math.PI * 2 + p;
        const pDist = popAge * (55 + (p % 6) * 35);
        const px = Math.cos(pAngle) * pDist;
        const py = Math.sin(pAngle) * pDist + popAge * popAge * 14; // gravity drop

        ctx.fillStyle = p % 2 === 0 ? COLOURS.coffee : (p % 3 === 0 ? COLOURS.matcha : '#ffffff');
        ctx.beginPath();
        ctx.arc(px, py, 6 + (p % 5) * 4, 0, Math.PI * 2);
        ctx.fill();
      }
      // Flying crushed plastic cup tumbling
      ctx.save();
      ctx.translate(popAge * 50, -popAge * 40 + popAge * popAge * 18);
      ctx.rotate(popAge * 6);
      ctx.fillStyle = COLOURS.cupPlastic;
      ctx.fillRect(-10, -15, 20, 30);
      ctx.restore();
    }
    ctx.restore(); // end tower

    // Cashout desk slide-in celebration
    if (cashedOut) {
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.roundRect(50, -110, 160, 40, 6);
      ctx.fill();
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.font = '700 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('RECEPTION DESK', 130, -85);
      ctx.fillStyle = COLOURS.safeGreen;
      ctx.font = '900 11px system-ui, sans-serif';
      ctx.fillText('ORDER SECURED!', 130, -72);
    }

    ctx.restore(); // end protagonist

    // 5. FOREGROUND SPLASH & EFFECTS
    if (crashed) {
      // Brown puddles spreading over sneakers & sidewalk
      const puddleSpread = Math.min(240, crashAgeS * 300);
      ctx.fillStyle = 'rgba(111, 78, 55, 0.85)';
      ctx.beginPath();
      ctx.ellipse(charX, 442, puddleSpread, puddleSpread * 0.28, 0, 0, Math.PI * 2);
      ctx.fill();

      // Splashed text tag
      ctx.fillStyle = COLOURS.crashRed;
      ctx.font = '900 38px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('TOTAL DOUBLE-SHOT CATASTROPHE!', 480, 320);
    }

    // 6. HUD OVERLAYS & MULTIPLIER DISPLAY
    // Title Banner
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.fillStyle = COLOURS.textLight;
    ctx.font = '800 38px system-ui, sans-serif';
    ctx.fillText('ICED LATTE RUN', 480, 50);

    ctx.fillStyle = COLOURS.accentLatte;
    ctx.font = '600 16px system-ui, sans-serif';
    ctx.fillText('8 CARDBOARD TRAYS VS ONE SUBWAY VENT', 480, 84);

    // Primary Multiplier Readout
    const multColor = crashed ? COLOURS.crashRed : (cashedOut ? COLOURS.safeGreen : COLOURS.textLight);
    const punchScale = crashed ? Math.max(1, 1.25 - crashAgeS * 0.8) : 1;
    ctx.fillStyle = multColor;
    ctx.font = `900 ${Math.floor(78 * punchScale)}px ui-monospace, monospace`;
    ctx.fillText(formatX(view.currentX100), 480, 160);

    // Milestones and Status line
    const activeMilestone = running ? MILESTONES[milestoneIndex - 1] : undefined;
    const bannerText = crashed
      ? 'Steam gust tips everything onto crisp white sneakers!'
      : (cashedOut
        ? `Delivered iced espresso safely to desk at ${formatX(view.cashoutX100!)}!`
        : (activeMilestone ? activeMilestone[1] : (view.phase === 'betting' ? 'Ready to pick up 8 drink carriers' : 'Approaching crosswalk curb...')));

    ctx.fillStyle = cashedOut ? COLOURS.safeGreen : (crashed ? '#fca5a5' : '#cbd5e1');
    ctx.font = '600 21px system-ui, sans-serif';
    ctx.fillText(bannerText, 480, 220);

    // Dynamic Stability Gauge (Escalation meter)
    const gaugeW = 340;
    const gaugeH = 12;
    const gaugeX = 480 - gaugeW / 2;
    const gaugeY = 248;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.7)';
    ctx.beginPath();
    ctx.roundRect(gaugeX, gaugeY, gaugeW, gaugeH, 6);
    ctx.fill();
    const stabilityFill = clamp01(tension + depth * 0.2);
    ctx.fillStyle = stabilityFill > 0.7 ? '#ef4444' : (stabilityFill > 0.35 ? '#f59e0b' : '#38bdf8');
    ctx.beginPath();
    ctx.roundRect(gaugeX + 2, gaugeY + 2, (gaugeW - 4) * stabilityFill, gaugeH - 4, 4);
    ctx.fill();

    ctx.font = '700 12px system-ui, sans-serif';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(`TRAY INSTABILITY: ${(stabilityFill * 100).toFixed(0)}%`, 480, gaugeY + 24);

    // Bottom Stake & Outcome Line
    const [statusStr, statusClr] = stakeLine(view);
    ctx.fillStyle = statusClr;
    ctx.font = '700 24px system-ui, sans-serif';
    ctx.fillText(statusStr, 480, 508);

    ctx.restore();
  }

  return { draw };
}
