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
  bgTop: '#0b0416',
  bgBot: '#290d3d',
  neonPink: '#ff2d78',
  neonCyan: '#00f0ff',
  neonGold: '#ffd000',
  text: '#ffffff',
  muted: '#c098df',
  policeRed: '#ff1438',
  policeBlue: '#0077ff',
  cashedOut: '#39ff88',
  crashed: '#ff3366',
};

const MILESTONES: [x100: number, caption: string][] = [
  [120, '1 Star: Security guard shakes fist at handholding'],
  [150, '2 Stars: Mall cop cruiser scrapes the curb nearby'],
  [200, 'Valentine hearts sparkle over the getaway sedan'],
  [250, '3 Stars: Spike strip barely misses the rear tire'],
  [300, 'Banter reaches peak cheesy rom-com cringe levels'],
  [500, '4 Stars: Helicopter spotlight lights up your kiss'],
  [1000, 'SWAT van gets side-swiped while whispering vows'],
  [10000, '5 Stars: Entire state patrol joins the wedding rush'],
  [100000, 'Military blockade parted by true outlaw passion'],
  [1000000, 'Syndicate royalty: Miami crime syndicate bow down'],
];

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function drawHeart(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.beginPath();
  const top = -size * 0.4;
  ctx.moveTo(0, top + size * 0.35);
  ctx.bezierCurveTo(-size * 0.6, top - size * 0.3, -size, top + size * 0.5, 0, top + size);
  ctx.bezierCurveTo(size, top + size * 0.5, size * 0.6, top - size * 0.3, 0, top + size * 0.35);
  ctx.fill();
  ctx.restore();
}

function drawStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, filled: boolean, blink: boolean): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = filled ? (blink ? '#ffffff' : COLOURS.neonGold) : 'rgba(255, 255, 255, 0.2)';
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const a = (i * 2 * Math.PI) / 5 - Math.PI / 2;
    const ai = a + Math.PI / 5;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    ctx.lineTo(Math.cos(ai) * (r * 0.45), Math.sin(ai) * (r * 0.45));
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function getStarLevel(x100: number): number {
  if (x100 >= 10000) return 5;
  if (x100 >= 500) return 4;
  if (x100 >= 250) return 3;
  if (x100 >= 150) return 2;
  if (x100 >= 120) return 1;
  return 0;
}

function stakeLine(view: SceneView): [string, string] {
  const crashed = view.phase === 'crashed';
  if (view.cashoutX100 !== null) {
    return [`Getaway secured at ${formatX(view.cashoutX100)} · Escaped into the sunset!`, COLOURS.cashedOut];
  }
  if (view.stake === null) {
    return [crashed ? 'Busted by state patrol · No credits lost' : 'Watching the romance run · No credits riding', COLOURS.muted];
  }
  if (crashed) return [`Busted! Your ${credits(view.stake)} went down in cuffs`, COLOURS.crashed];
  return [`Ride or Die · ${credits(view.stake)} in the loot bag`, COLOURS.neonPink];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'synthwave', crash: 'slam' });

  let prevPhase: SceneView['phase'] | null = null;
  let prevCashout: number | null = null;
  let prevMilestone = 0;
  let lastBeatSec = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, _now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const cashedOut = view.cashoutX100 !== null;
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(view.currentX100 / 100) / 3);

    audio.update(view.phase, tension);

    const milestoneIndex = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;
    const currentStars = getStarLevel(view.currentX100);

    if (prevPhase !== null && running && cashedOut && prevCashout === null) {
      audio.cashout();
      audio.fx('cheer', 0.8);
      audio.fx('engine', 0.9);
    }
    if (crashed && prevPhase !== 'crashed') {
      audio.crash('slam', prevPhase === null || view.crashAge > 1500);
      audio.fx('siren', 0.9);
    }
    if (running && prevPhase === 'running') {
      if (milestoneIndex > prevMilestone) {
        audio.milestone(milestoneIndex);
        audio.fx('siren', 0.5 + 0.5 * tension);
      }
      const currentBeat = Math.floor(view.elapsed / 600);
      if (currentBeat > lastBeatSec && !cashedOut) {
        lastBeatSec = currentBeat;
        audio.fx('heartbeat', 0.4 + 0.4 * tension);
      }
    }
    prevPhase = view.phase;
    prevCashout = view.cashoutX100;
    prevMilestone = milestoneIndex;

    const crashAgeS = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 14 * clamp01(1 - crashAgeS / 0.6) ** 2 : running ? tension * 2.5 * Math.sin(view.elapsed * 0.05) : 0;
    const shakeX = shake * Math.sin(crashAgeS * 45 + view.elapsed * 0.03);
    const shakeY = shake * Math.cos(crashAgeS * 37 + view.elapsed * 0.04);

    ctx.save();
    ctx.translate(shakeX, shakeY);

    // Sky gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, 360);
    skyGrad.addColorStop(0, COLOURS.bgTop);
    skyGrad.addColorStop(0.65, '#200b30');
    skyGrad.addColorStop(1, COLOURS.bgBot);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, 960, 540);

    // Synthwave grid sun / horizon
    const sunY = 220;
    const sunGrad = ctx.createRadialGradient(480, sunY, 15, 480, sunY, 100);
    sunGrad.addColorStop(0, '#fff490');
    sunGrad.addColorStop(0.5, '#ff2d78');
    sunGrad.addColorStop(1, 'rgba(150, 0, 100, 0)');
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(480, sunY, 100, 0, Math.PI * 2);
    ctx.fill();

    // Distant neon skyscrapers
    ctx.fillStyle = 'rgba(18, 5, 30, 0.95)';
    for (let i = 0; i < 14; i++) {
      const bx = (i * 72 - ((view.elapsed * 0.04) % 72)) % 960;
      const bh = 50 + ((i * 37) % 65);
      ctx.fillRect(bx - 30, 320 - bh, 64, bh);
      // Windows
      ctx.fillStyle = i % 2 === 0 ? 'rgba(0, 240, 255, 0.3)' : 'rgba(255, 45, 120, 0.3)';
      for (let w = 0; w < 3; w++) {
        ctx.fillRect(bx - 20 + w * 16, 335 - bh + 10, 6, 8);
      }
      ctx.fillStyle = 'rgba(18, 5, 30, 0.95)';
    }

    // Road surface
    const roadGrad = ctx.createLinearGradient(0, 320, 0, 540);
    roadGrad.addColorStop(0, '#150022');
    roadGrad.addColorStop(1, '#05000a');
    ctx.fillStyle = roadGrad;
    ctx.fillRect(0, 320, 960, 220);

    // Neon speed lines on road
    const speed = running || (crashed && crashAgeS < 0.3) ? 1.4 + tension * 2.5 : 0.2;
    const roadOffset = (view.elapsed * speed) % 90;
    ctx.fillStyle = COLOURS.neonPink;
    ctx.shadowBlur = 8;
    ctx.shadowColor = COLOURS.neonPink;
    for (let x = -90; x < 1050; x += 90) {
      ctx.fillRect(x - roadOffset, 420, 48, 5);
      ctx.fillRect(x - (roadOffset * 1.3) % 90, 490, 65, 7);
    }
    ctx.shadowBlur = 0;

    // Neon palm trees flying by
    const palmSpeed = running ? (view.elapsed * 0.45 * (1 + tension)) % 480 : 0;
    for (let p = 0; p < 3; p++) {
      const px = 980 - ((p * 320 + palmSpeed) % 960);
      ctx.strokeStyle = '#2b0c3f';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(px, 340);
      ctx.quadraticCurveTo(px + 20, 280, px - 15, 220);
      ctx.stroke();
      ctx.fillStyle = COLOURS.neonCyan;
      ctx.shadowColor = COLOURS.neonCyan;
      ctx.shadowBlur = 6;
      for (let l = 0; l < 4; l++) {
        const ang = (l * Math.PI) / 3 - 0.5;
        ctx.beginPath();
        ctx.arc(px - 15 + Math.cos(ang) * 25, 220 + Math.sin(ang) * 16, 12, 0, Math.PI);
        ctx.fill();
      }
      ctx.shadowBlur = 0;
    }

    // Police flashers atmosphere sweep
    const sirenRate = running ? (view.elapsed * (0.01 + tension * 0.02)) : 0;
    const redIntensity = Math.max(0, Math.sin(sirenRate));
    const blueIntensity = Math.max(0, -Math.sin(sirenRate));
    if (running && currentStars > 0) {
      ctx.fillStyle = `rgba(255, 20, 56, ${0.12 * redIntensity * (currentStars / 5)})`;
      ctx.fillRect(0, 0, 480, 540);
      ctx.fillStyle = `rgba(0, 119, 255, ${0.12 * blueIntensity * (currentStars / 5)})`;
      ctx.fillRect(480, 0, 480, 540);
    }

    // Helicopter spotlight when stars >= 4
    if (running && currentStars >= 4) {
      const spotX = 490 + Math.sin(view.elapsed * 0.003) * 120;
      const spotGrad = ctx.createRadialGradient(spotX, 390, 10, spotX, 390, 140);
      spotGrad.addColorStop(0, 'rgba(255, 255, 200, 0.45)');
      spotGrad.addColorStop(1, 'rgba(255, 255, 200, 0)');
      ctx.fillStyle = spotGrad;
      ctx.beginPath();
      ctx.moveTo(400, 0);
      ctx.lineTo(spotX - 120, 410);
      ctx.lineTo(spotX + 120, 410);
      ctx.lineTo(560, 0);
      ctx.fill();
    }

    // Pursuing squad car (left side, approaching as tension rises)
    if (running || (crashed && crashAgeS < 1.0)) {
      const squadX = 80 + tension * 90;
      const squadY = 360 + (running ? Math.sin(view.elapsed * 0.03) * 3 : 0);
      // Car chassis
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(squadX - 70, squadY, 110, 36);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(squadX - 45, squadY - 18, 60, 20);
      // Flashing siren bar
      ctx.fillStyle = redIntensity > 0.5 ? COLOURS.policeRed : '#440000';
      ctx.fillRect(squadX - 25, squadY - 26, 18, 8);
      ctx.fillStyle = blueIntensity > 0.5 ? COLOURS.policeBlue : '#001144';
      ctx.fillRect(squadX - 5, squadY - 26, 18, 8);
      // Headlights
      const hlGrad = ctx.createLinearGradient(squadX + 40, squadY + 15, squadX + 220, squadY + 20);
      hlGrad.addColorStop(0, 'rgba(255, 255, 210, 0.6)');
      hlGrad.addColorStop(1, 'rgba(255, 255, 210, 0)');
      ctx.fillStyle = hlGrad;
      ctx.beginPath();
      ctx.moveTo(squadX + 40, squadY + 12);
      ctx.lineTo(squadX + 240, squadY - 20);
      ctx.lineTo(squadX + 260, squadY + 50);
      ctx.lineTo(squadX + 40, squadY + 28);
      ctx.fill();
    }

    // MAIN CHARACTERS OR CRASHOUT / CASHOUT ANIMATION
    const runCycle = Math.sin(view.elapsed * 0.016 * (1 + tension * 0.5));
    const coupleBaseY = 375;
    const coupleX = 490 + (cashedOut ? Math.min(300, (view.elapsed - (view.cashoutX100 ?? 0)) * 0.3) : 0);

    if (cashedOut) {
      // Pink Getaway Convertible escaping into sunset
      const carX = Math.min(780, 480 + (crashAgeS * 200) + Math.min(260, view.elapsed * 0.08));
      const carY = 360;
      ctx.fillStyle = COLOURS.neonPink;
      ctx.shadowColor = COLOURS.neonPink;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.roundRect(carX - 80, carY, 160, 35, 12);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#111';
      ctx.fillRect(carX - 30, carY - 20, 70, 22); // cockpit
      // Couple inside waving
      ctx.fillStyle = '#ffb3ba';
      ctx.beginPath();
      ctx.arc(carX - 5, carY - 14, 10, 0, Math.PI * 2);
      ctx.arc(carX + 20, carY - 14, 10, 0, Math.PI * 2);
      ctx.fill();
      // Hearts billowing from exhaust
      for (let h = 0; h < 4; h++) {
        const hOffset = ((view.elapsed * 0.15 + h * 30) % 120);
        drawHeart(ctx, carX - 90 - hOffset, carY + 10 - hOffset * 0.3, 14 - h * 2, COLOURS.neonPink);
      }
    } else if (crashed) {
      // Dogpile / tripped over discarded cooler
      const dogpileY = coupleBaseY + 10;
      // Discarded red cooler
      ctx.fillStyle = '#e63946';
      ctx.fillRect(coupleX + 40, dogpileY - 12, 34, 22);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(coupleX + 38, dogpileY - 18, 38, 7);

      // Tangled couple and 10 officer caps in a comical dust cloud
      const cloudPuff = Math.min(1, crashAgeS * 3);
      ctx.fillStyle = `rgba(255, 255, 255, ${0.4 * (1 - clamp01(crashAgeS - 1))})`;
      ctx.beginPath();
      ctx.arc(coupleX, dogpileY, 45 * cloudPuff, 0, Math.PI * 2);
      ctx.arc(coupleX - 25, dogpileY - 15, 35 * cloudPuff, 0, Math.PI * 2);
      ctx.arc(coupleX + 20, dogpileY - 10, 40 * cloudPuff, 0, Math.PI * 2);
      ctx.fill();

      // Scattered police caps
      for (let c = 0; c < 6; c++) {
        const cx = coupleX - 45 + c * 18 + Math.sin(c * 2) * 8;
        const cy = dogpileY - 20 + (c % 2) * 15;
        ctx.fillStyle = COLOURS.policeBlue;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 14, 7, 0.2 * (c - 3), 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = COLOURS.neonGold;
        ctx.fillRect(cx - 3, cy - 3, 6, 6);
      }

      // Handcuffs locking their hands on the ground
      ctx.strokeStyle = '#cccccc';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(coupleX - 8, dogpileY + 12, 8, 0, Math.PI * 2);
      ctx.arc(coupleX + 8, dogpileY + 12, 8, 0, Math.PI * 2);
      ctx.stroke();
      drawHeart(ctx, coupleX, dogpileY - 28, 18, 'rgba(255, 45, 120, 0.7)');
    } else {
      // RUNNING PARTNERS (Holding sticky hands!)
      const bob = Math.abs(runCycle) * 10;
      const leftY = coupleBaseY - bob;
      const rightY = coupleBaseY - (10 - bob);

      // Handholding connection & glowing heart
      const handX = coupleX;
      const handY = coupleBaseY - 14 - bob * 0.5;
      ctx.strokeStyle = '#ffd1b3';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(coupleX - 28, leftY - 8);
      ctx.lineTo(handX, handY);
      ctx.lineTo(coupleX + 28, rightY - 8);
      ctx.stroke();

      // Cheesy floating love hearts between them
      const heartCount = 3 + Math.floor(tension * 5);
      for (let h = 0; h < heartCount; h++) {
        const floatY = handY - 18 - ((view.elapsed * 0.08 + h * 24) % 60);
        const floatX = handX + Math.sin(view.elapsed * 0.006 + h) * 12;
        const hSize = 8 + (h % 3) * 4;
        drawHeart(ctx, floatX, floatY, hSize, COLOURS.neonPink);
      }

      // Partner 1 (Left: Bonnie, magenta bandana, teal top)
      const p1X = coupleX - 35;
      // Legs
      ctx.strokeStyle = '#1d3557';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(p1X, leftY + 10);
      ctx.lineTo(p1X - 14 * runCycle, leftY + 32);
      ctx.moveTo(p1X, leftY + 10);
      ctx.lineTo(p1X + 14 * runCycle, leftY + 32);
      ctx.stroke();
      // Body
      ctx.fillStyle = COLOURS.neonCyan;
      ctx.fillRect(p1X - 12, leftY - 18, 24, 28);
      // Head
      ctx.fillStyle = '#ffd1b3';
      ctx.beginPath();
      ctx.arc(p1X, leftY - 28, 12, 0, Math.PI * 2);
      ctx.fill();
      // Matching Bandana
      ctx.fillStyle = COLOURS.neonPink;
      ctx.fillRect(p1X - 13, leftY - 34, 26, 8);
      // Fluttering bandana tail
      ctx.beginPath();
      ctx.moveTo(p1X - 12, leftY - 32);
      ctx.lineTo(p1X - 24, leftY - 30 + Math.sin(view.elapsed * 0.03) * 5);
      ctx.lineTo(p1X - 12, leftY - 26);
      ctx.fill();

      // Partner 2 (Right: Clyde, matching bandana, gold top)
      const p2X = coupleX + 35;
      // Legs
      ctx.strokeStyle = '#1d3557';
      ctx.beginPath();
      ctx.moveTo(p2X, rightY + 10);
      ctx.lineTo(p2X + 14 * runCycle, rightY + 32);
      ctx.moveTo(p2X, rightY + 10);
      ctx.lineTo(p2X - 14 * runCycle, rightY + 32);
      ctx.stroke();
      // Body
      ctx.fillStyle = COLOURS.neonGold;
      ctx.fillRect(p2X - 12, rightY - 18, 24, 28);
      // Head
      ctx.fillStyle = '#f5c296';
      ctx.beginPath();
      ctx.arc(p2X, rightY - 28, 12, 0, Math.PI * 2);
      ctx.fill();
      // Bandana
      ctx.fillStyle = COLOURS.neonPink;
      ctx.fillRect(p2X - 13, rightY - 34, 26, 8);
      ctx.beginPath();
      ctx.moveTo(p2X + 12, rightY - 32);
      ctx.lineTo(p2X + 24, rightY - 30 + Math.cos(view.elapsed * 0.03) * 5);
      ctx.lineTo(p2X + 12, rightY - 26);
      ctx.fill();
    }

    // TOP HUD & MULTIPLIER DISPLAY
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Game Title & Tagline
    ctx.fillStyle = COLOURS.neonPink;
    ctx.font = '900 24px system-ui, sans-serif';
    ctx.shadowBlur = 10;
    ctx.shadowColor = COLOURS.neonPink;
    ctx.fillText('ROMANCE RAMPAGE', 480, 36);
    ctx.shadowBlur = 0;

    // Wanted Stars meter
    const starY = 66;
    for (let s = 0; s < 5; s++) {
      const isFilled = s < currentStars;
      const isBlinking = isFilled && currentStars === s + 1 && Math.sin(view.elapsed * 0.015) > 0;
      drawStar(ctx, 420 + s * 30, starY, 11, isFilled, isBlinking);
    }

    // Main Multiplier Readout
    const multColor = crashed ? COLOURS.crashed : cashedOut ? COLOURS.cashedOut : '#ffffff';
    ctx.fillStyle = multColor;
    ctx.shadowColor = multColor;
    ctx.shadowBlur = 16 * (0.5 + depth * 0.5);
    ctx.font = '800 84px ui-monospace, monospace';
    ctx.fillText(formatX(view.currentX100), 480, 155);
    ctx.shadowBlur = 0;

    // Milestone / Status ticker
    const passedMilestone = running ? MILESTONES[milestoneIndex - 1] : undefined;
    const tickerText = passedMilestone ? passedMilestone[1] : (crashed ? 'CRASHED · BUSTED FOR EXCESSIVE PDA' : cashedOut ? 'ESCAPED · CONVERTIBLE INTO THE SUNSET' : 'Sprint down the alley · Hold hands for the multiplier');
    
    // Status pill background
    ctx.fillStyle = 'rgba(15, 6, 26, 0.75)';
    ctx.roundRect(140, 206, 680, 38, 19);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 45, 120, 0.4)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = COLOURS.text;
    ctx.font = '600 17px system-ui, sans-serif';
    ctx.fillText(tickerText, 480, 225, 660);

    // Stake line
    const [lineText, lineCol] = stakeLine(view);
    ctx.fillStyle = lineCol;
    ctx.font = '700 22px system-ui, sans-serif';
    ctx.fillText(lineText, 480, 508, 860);

    ctx.restore();
  }

  return { draw };
}
