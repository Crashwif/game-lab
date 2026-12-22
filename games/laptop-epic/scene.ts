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
  [120, 'Talking cat prompt clears first pass'],
  [150, 'CGI baby dragon model generates 1080p'],
  [200, 'Local fan whines like a jet engine'],
  [250, 'YouTube view counter starts spinning fast'],
  [300, 'Hollywood studio heads send panicky DMs'],
  [500, 'Dragon scales render in 4K resolution'],
  [1000, '100M views crack the video server rack'],
  [10000, 'Major film guilds hold emergency summit'],
  [100000, 'Global box office records shattered on WiFi'],
  [1000000, 'Omnipresent AI dragon ascends to canon'],
];

const COLOURS = {
  bg: '#0d081a',
  grid: '#24143d',
  accent: '#00f0ff',
  heat: '#ff3366',
  gold: '#ffd13b',
  text: '#ffffff',
  muted: '#a59bc8',
  crashed: '#ff2d55',
  cashedOut: '#00ff9d',
  bsod: '#0033cc',
};

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function stakeLine(view: SceneView): [string, string] {
  const crashed = view.phase === 'crashed';
  if (view.cashoutX100 !== null) {
    return [`Uploaded & Cashed out at ${formatX(view.cashoutX100)} · Viral Ad Rev Banked!`, COLOURS.cashedOut];
  }
  if (view.stake === null) {
    return [crashed ? 'Laptop popped · Watching safe' : 'Spectating render farm', COLOURS.muted];
  }
  if (crashed) return [`Render rig fried! Lost ${credits(view.stake)}`, COLOURS.crashed];
  return [`Movie rendering with ${credits(view.stake)} riding!`, COLOURS.accent];
}

interface SmokeSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  size: number;
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'synthwave', crash: 'boom' });
  let previousPhase: SceneView['phase'] | null = null;
  let previousCashout: number | null = null;
  let previousMilestone = 0;
  let lastFanTick = 0;

  const sparks: SmokeSpark[] = [];

  function drawDeskFan(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number, speed: number) {
    ctx.save();
    ctx.translate(x, y);
    // Fan stand
    ctx.fillStyle = '#2a223f';
    ctx.fillRect(-6, 20, 12, 28);
    ctx.fillStyle = '#181226';
    ctx.fillRect(-22, 44, 44, 8);
    // Cage
    ctx.strokeStyle = '#4e4170';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 32, 0, Math.PI * 2);
    ctx.stroke();
    // Spinning Blades
    ctx.save();
    ctx.rotate(angle * speed);
    ctx.fillStyle = '#7a68a6';
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath();
      ctx.ellipse(0, -16, 7, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    // Center cap
    ctx.fillStyle = '#00f0ff';
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const cashed = view.cashoutX100 !== null;
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(view.currentX100 / 100) / 3);

    audio.update(view.phase, tension);
    const milestoneIdx = MILESTONES.filter(([x]) => view.currentX100 >= x).length;

    // Audio triggers
    if (previousPhase !== null && running && cashed && previousCashout === null) {
      audio.cashout();
      audio.fx('kaching', 0.9);
      audio.fx('cheer', 0.8);
    }
    if (crashed && previousPhase !== 'crashed') {
      audio.crash('boom', previousPhase === null || view.crashAge > 1500);
      audio.fx('zap', 1.0);
      audio.fx('shatter', 0.9);
    }
    if (running && previousPhase === 'running') {
      if (milestoneIdx > previousMilestone) {
        audio.milestone(milestoneIdx);
        audio.fx('notify', 0.8);
      }
      const fanInterval = Math.max(120, 400 - tension * 280);
      if (now - lastFanTick > fanInterval) {
        lastFanTick = now;
        audio.fx('hiss', 0.15 + 0.45 * tension);
      }
    }
    previousPhase = view.phase;
    previousCashout = view.cashoutX100;
    previousMilestone = milestoneIdx;

    const crashAgeSec = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 14 * clamp01(1 - crashAgeSec / 0.7) ** 2 : running ? tension * 3 : 0;
    const jitterX = shake * Math.sin(now * 0.08);
    const jitterY = shake * Math.cos(now * 0.09);

    ctx.save();
    ctx.translate(jitterX, jitterY);

    // Synthwave room background & grid
    const bgGrad = ctx.createLinearGradient(0, 0, 0, 540);
    bgGrad.addColorStop(0, '#0a0614');
    bgGrad.addColorStop(0.65, '#190e2b');
    bgGrad.addColorStop(1, '#080310');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 960, 540);

    // Cyber synthwave desk floor grid
    ctx.strokeStyle = COLOURS.grid;
    ctx.lineWidth = 1.5;
    for (let x = 0; x <= 960; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 340);
      ctx.lineTo(x + (x - 480) * 0.7, 540);
      ctx.stroke();
    }
    for (let y = 340; y <= 540; y += 28) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(960, y);
      ctx.stroke();
    }

    // Desk surface
    ctx.fillStyle = '#140f22';
    ctx.fillRect(140, 360, 680, 150);
    ctx.strokeStyle = '#2d224b';
    ctx.lineWidth = 3;
    ctx.strokeRect(140, 360, 680, 150);

    // Twin desk fans
    const fanSpeed = running ? 15 + tension * 40 : 4;
    drawDeskFan(ctx, 330, 380, now * 0.001, fanSpeed);
    drawDeskFan(ctx, 630, 380, -now * 0.001, fanSpeed);

    // Spawning thermal smoke / sparks
    if (running && Math.random() < 0.35 + tension * 0.5) {
      sparks.push({
        x: 480 + (Math.random() - 0.5) * 110,
        y: 380,
        vx: (Math.random() - 0.5) * 3,
        vy: -1.5 - Math.random() * (2 + tension * 4),
        life: 1.0,
        color: Math.random() > 0.4 ? '#ff3b69' : '#00f0ff',
        size: 3 + Math.random() * (4 + tension * 6),
      });
    }
    if (crashed && crashAgeSec < 1.2 && Math.random() < 0.8) {
      for (let i = 0; i < 3; i++) {
        sparks.push({
          x: 480 + (Math.random() - 0.5) * 140,
          y: 370 + (Math.random() - 0.5) * 30,
          vx: (Math.random() - 0.5) * 12,
          vy: -Math.random() * 8 - 2,
          life: 1.0,
          color: Math.random() > 0.5 ? '#00e5ff' : '#ff9900',
          size: 4 + Math.random() * 8,
        });
      }
    }

    // Render & update sparks/smoke
    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i]!;
      p.x += p.vx;
      p.y += p.vy;
      p.life -= 0.025;
      if (p.life <= 0) {
        sparks.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = p.life * 0.75;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // LAPTOP BASE & SCREEN
    ctx.save();
    const meltOffset = crashed ? Math.min(22, crashAgeSec * 35) : 0;
    // Laptop keyboard base
    const baseGrad = ctx.createLinearGradient(380, 410, 580, 440);
    baseGrad.addColorStop(0, crashed ? '#441122' : '#28233d');
    baseGrad.addColorStop(1, crashed ? '#1a050d' : '#141021');
    ctx.fillStyle = baseGrad;
    ctx.beginPath();
    ctx.moveTo(380 - meltOffset * 0.5, 415 + meltOffset);
    ctx.lineTo(580 + meltOffset * 0.5, 415 + meltOffset);
    ctx.lineTo(600 + meltOffset, 445 + meltOffset);
    ctx.lineTo(360 - meltOffset, 445 + meltOffset);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = crashed ? COLOURS.crashed : '#3d345e';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Glowing keyboard keys
    ctx.fillStyle = running ? (Math.random() > 0.1 ? '#ff0055' : '#00ffff') : '#443b66';
    for (let k = 0; k < 6; k++) {
      ctx.fillRect(400 + k * 26, 422 + (crashed ? Math.sin(k * 2) * 5 : 0), 18, 6);
      ctx.fillRect(405 + k * 25, 432 + (crashed ? Math.cos(k * 2) * 7 : 0), 17, 6);
    }

    // Laptop Screen Display
    const screenX = 390;
    const screenY = 270;
    const screenW = 180;
    const screenH = 145;

    // Outer screen bezel
    ctx.fillStyle = '#19152b';
    ctx.fillRect(screenX - 8, screenY - 8, screenW + 16, screenH + 16);

    // Screen contents
    if (crashed) {
      // Blue screen of death
      ctx.fillStyle = COLOURS.bsod;
      ctx.fillRect(screenX, screenY, screenW, screenH);
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 13px ui-monospace, monospace';
      ctx.textAlign = 'left';
      ctx.fillText(':( GPU_MELTDOWN', screenX + 12, screenY + 36);
      ctx.font = '500 9px ui-monospace, monospace';
      ctx.fillText('CORE_TEMP_OVERFLOW', screenX + 12, screenY + 58);
      ctx.fillText('DRAGON_VRAM_LEAK', screenX + 12, screenY + 76);
      ctx.fillText('RESTARTING INDIE RIG...', screenX + 12, screenY + 98);
    } else {
      // AI Dragon Render Viewport
      const sGrad = ctx.createLinearGradient(screenX, screenY, screenX + screenW, screenY + screenH);
      sGrad.addColorStop(0, '#100b20');
      sGrad.addColorStop(1, '#2c103e');
      ctx.fillStyle = sGrad;
      ctx.fillRect(screenX, screenY, screenW, screenH);

      // Rendered AI Creature inside the screen
      const cx = screenX + screenW / 2;
      const cy = screenY + screenH / 2;
      const breath = Math.sin(now * 0.005) * 4;

      // Morphing from talking cat head to flaming CGI dragon based on depth/tension
      ctx.save();
      ctx.translate(cx, cy + breath);
      const dragonMorph = clamp01(tension * 1.3);

      // Creature Body
      const creatureGrad = ctx.createRadialGradient(0, 0, 5, 0, 0, 40);
      creatureGrad.addColorStop(0, dragonMorph > 0.4 ? '#ff5500' : '#ff99bb');
      creatureGrad.addColorStop(1, dragonMorph > 0.4 ? '#aa0033' : '#663399');
      ctx.fillStyle = creatureGrad;
      ctx.beginPath();
      ctx.ellipse(0, 0, 22 + dragonMorph * 14, 18 + dragonMorph * 10, 0, 0, Math.PI * 2);
      ctx.fill();

      // Dragon Wings or Cat Ears
      if (dragonMorph > 0.3) {
        // Dragon wings
        const wingFlap = Math.sin(now * 0.015) * 12;
        ctx.fillStyle = '#ff2a55';
        ctx.beginPath();
        ctx.moveTo(-15, -8);
        ctx.lineTo(-45, -28 + wingFlap);
        ctx.lineTo(-25, 4);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(15, -8);
        ctx.lineTo(45, -28 - wingFlap);
        ctx.lineTo(25, 4);
        ctx.closePath();
        ctx.fill();
      } else {
        // Cat ears
        ctx.fillStyle = '#ff77aa';
        ctx.beginPath();
        ctx.moveTo(-14, -14);
        ctx.lineTo(-20, -28);
        ctx.lineTo(-6, -18);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(14, -14);
        ctx.lineTo(20, -28);
        ctx.lineTo(6, -18);
        ctx.fill();
      }

      // Glowing Eyes
      ctx.fillStyle = '#00ffff';
      ctx.beginPath();
      ctx.arc(-8, -4, 4, 0, Math.PI * 2);
      ctx.arc(8, -4, 4, 0, Math.PI * 2);
      ctx.fill();

      // Fire breath on high tension
      if (dragonMorph > 0.5) {
        ctx.fillStyle = '#ffcc00';
        ctx.beginPath();
        ctx.moveTo(12, 2);
        ctx.lineTo(38 + Math.random() * 8, 8 + (Math.random() - 0.5) * 6);
        ctx.lineTo(12, 10);
        ctx.fill();
      }
      ctx.restore();

      // Render Progress Bar at bottom of screen
      ctx.fillStyle = '#0f0a1c';
      ctx.fillRect(screenX + 8, screenY + screenH - 18, screenW - 16, 10);
      ctx.fillStyle = tension > 0.8 ? COLOURS.heat : COLOURS.accent;
      ctx.fillRect(screenX + 8, screenY + screenH - 18, (screenW - 16) * Math.min(1, view.currentX100 / 500), 10);
    }
    ctx.restore();

    // SOLO INDIE ANIMATOR PROTAGONIST
    ctx.save();
    const animX = 230;
    const animY = 410;
    ctx.translate(animX, animY);

    if (cashed) {
      // Cashed out celebration: wearing cool shades, coffee mug raised, relaxed
      ctx.fillStyle = '#ffba00';
      ctx.beginPath();
      ctx.arc(0, -50, 26, 0, Math.PI * 2); // head
      ctx.fill();
      // Black Sunglasses
      ctx.fillStyle = '#000000';
      ctx.fillRect(-18, -55, 16, 10);
      ctx.fillRect(2, -55, 16, 10);
      ctx.fillRect(-2, -53, 4, 3);
      // Confident smile
      ctx.strokeStyle = '#222';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -42, 10, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.stroke();
      // Body / Hoodie
      ctx.fillStyle = '#00f0ff';
      ctx.fillRect(-22, -24, 44, 55);
    } else if (crashed) {
      // Stunned / defeated face
      ctx.fillStyle = '#e8a87c';
      ctx.beginPath();
      ctx.arc(0, -42, 25, 0, Math.PI * 2);
      ctx.fill();
      // Shocked eyes
      ctx.fillStyle = '#111';
      ctx.fillRect(-14, -48, 8, 8);
      ctx.fillRect(6, -48, 8, 8);
      // Screaming O mouth
      ctx.beginPath();
      ctx.ellipse(0, -32, 7, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      // Hunched Hoodie
      ctx.fillStyle = '#553366';
      ctx.fillRect(-24, -18, 48, 50);
    } else {
      // Crouched intense animator watching render
      const crouch = Math.sin(now * 0.01) * 3;
      ctx.fillStyle = '#f5c6a5';
      ctx.beginPath();
      ctx.arc(10, -46 + crouch, 24, 0, Math.PI * 2);
      ctx.fill();
      // Messy dev hair
      ctx.fillStyle = '#3a2b4c';
      ctx.beginPath();
      ctx.arc(8, -56 + crouch, 23, Math.PI, 2 * Math.PI);
      ctx.fill();
      // Glow on face from screen
      ctx.fillStyle = '#00f0ff';
      ctx.globalAlpha = 0.5;
      ctx.beginPath();
      ctx.arc(18, -46 + crouch, 12, -Math.PI / 2, Math.PI / 2);
      ctx.fill();
      ctx.globalAlpha = 1.0;
      // Slouched Hoodie
      ctx.fillStyle = '#7a3b96';
      ctx.fillRect(-14, -22 + crouch, 42, 55);
    }
    ctx.restore();

    // Raining gold subscriber plaques on Cashout!
    if (cashed) {
      ctx.save();
      const plaqueCount = 8;
      for (let p = 0; p < plaqueCount; p++) {
        const px = 100 + p * 105 + Math.sin(now * 0.003 + p) * 20;
        const py = ((now * 0.2 + p * 90) % 520);
        ctx.fillStyle = COLOURS.gold;
        ctx.fillRect(px, py, 42, 30);
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.moveTo(px + 16, py + 8);
        ctx.lineTo(px + 28, py + 15);
        ctx.lineTo(px + 16, py + 22);
        ctx.fill();
      }
      ctx.restore();
    }

    // Thermal Temperature Gauge (Comical live HUD)
    ctx.save();
    ctx.fillStyle = '#1c142c';
    ctx.strokeStyle = '#3e2e60';
    ctx.lineWidth = 2;
    ctx.strokeRect(700, 360, 160, 65);
    ctx.fillRect(700, 360, 160, 65);

    const tempC = Math.floor(45 + tension * 68 + depth * 40);
    ctx.fillStyle = tempC > 95 ? COLOURS.heat : COLOURS.accent;
    ctx.font = '700 13px ui-monospace, monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`CORE TEMP: ${tempC}°C`, 712, 382);
    ctx.fillText(`FAN RPM: ${Math.floor(2500 + tension * 9500)}`, 712, 400);
    const viewsSim = (view.currentX100 * 1420).toLocaleString('en-US');
    ctx.fillStyle = COLOURS.gold;
    ctx.fillText(`VIEWS: ${viewsSim}`, 712, 418);
    ctx.restore();

    // TOP HUD & MULTIPLIER DISPLAY
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Title & Hook
    ctx.fillStyle = COLOURS.text;
    ctx.font = '800 36px system-ui, sans-serif';
    ctx.fillText('LAPTOP EPIC', 480, 48);

    ctx.font = '600 15px system-ui, sans-serif';
    ctx.fillStyle = COLOURS.muted;
    ctx.fillText('AI CGI DRAGON RENDER · CASHOUT BEFORE CHIPSET DETONATES', 480, 80);

    // Giant Multiplier
    const multColor = crashed ? COLOURS.crashed : cashed ? COLOURS.cashedOut : COLOURS.accent;
    ctx.fillStyle = multColor;
    const multSize = 88 + (running ? Math.sin(now * 0.015) * 4 * tension : 0);
    ctx.font = `800 ${multSize}px ui-monospace, monospace`;
    ctx.fillText(formatX(view.currentX100), 480, 160);

    // Current Milestone or Status banner
    const activeMilestone = running ? MILESTONES[milestoneIdx - 1] : undefined;
    const bannerText = crashed
      ? 'CHIPSET MELTDOWN! EMBER EXPLOSION!'
      : activeMilestone
      ? activeMilestone[1]
      : view.phase === 'betting'
      ? 'Spooling Twin Desk Fans · Set Your Prompt'
      : view.phase === 'waiting'
      ? 'Waiting for Next Movie Render Cycle...'
      : 'Initialising AI Video Diffusion Engine';

    ctx.font = '600 21px system-ui, sans-serif';
    ctx.fillStyle = crashed ? COLOURS.crashed : cashed ? COLOURS.cashedOut : COLOURS.gold;
    ctx.fillText(bannerText, 480, 222);

    // Stake line
    const [stkText, stkCol] = stakeLine(view);
    ctx.font = '600 18px system-ui, sans-serif';
    ctx.fillStyle = stkCol;
    ctx.fillText(stkText, 480, 508);

    ctx.restore();
  }

  return { draw };
}
