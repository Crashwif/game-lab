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
  [120, 'Ignoring first story phone call'],
  [150, 'Bypassing tutorial marker for a dirt bike'],
  [200, 'Spending 4 hours customizing shoe laces'],
  [250, 'Chapter 1 marker stalks player across map'],
  [300, "Still haven't triggered the opening heist"],
  [500, 'Hunting rare swamp iguanas for sport'],
  [1000, '80 hours logged still at 3% completion'],
  [10000, 'NPC quest giver breaks screen crying'],
  [100000, 'All map icons turn into angry dev pings'],
  [1000000, 'Achieved legendary 0.01% Story Avoider Trophy'],
];

const COLOURS = {
  skyTop: '#130429',
  skyBottom: '#ff2d78',
  ocean: '#0d486b',
  road: '#1a1b2e',
  sun: '#ffe54c',
  neonCyan: '#00f7ff',
  neonPink: '#ff3df1',
  questYellow: '#ffd000',
  text: '#ffffff',
  muted: '#c4b5fd',
  cashedOut: '#4ade80',
  crashed: '#f43f5e',
};

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const popFont = (weight: number, size: number, pop: number) =>
  `${weight} ${size * (1 + 0.3 * pop * pop)}px "Trebuchet MS", system-ui, sans-serif`;

function stakeLine(view: SceneView): [string, string] {
  const crashed = view.phase === 'crashed';
  if (view.cashoutX100 !== null) return [`Chilling at the taco arcade · Cashed out at ${formatX(view.cashoutX100)}`, COLOURS.cashedOut];
  if (view.stake === null) return [crashed ? 'Cutscene trapped the city · spectating' : 'Cruising Vice beachfront · zero credits at risk', COLOURS.muted];
  if (crashed) return [`Forced into 45m cutscene · ${credits(view.stake)} lost to story mode`, COLOURS.crashed];
  return [`Dodging main quest · ${credits(view.stake)} enjoying freedom`, COLOURS.questYellow];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'synthwave', crash: 'scratch' });

  let previousPhase: SceneView['phase'] | null = null;
  let previousCashout: number | null = null;
  let previousMilestone = 0;
  let lastHonkTime = 0;

  function drawPalmsAndSkyline(ctx: CanvasRenderingContext2D, offset: number) {
    ctx.fillStyle = '#09081a';
    for (let i = 0; i < 9; i++) {
      const bx = ((i * 125 - offset * 0.4) % 1100 + 1100) % 1100 - 100;
      const h = 70 + (i * 37) % 80;
      ctx.fillRect(bx, 280 - h, 75, h);
      ctx.fillStyle = '#ff3d9a33';
      for (let wy = 285 - h; wy < 270; wy += 14) {
        ctx.fillRect(bx + 10, wy, 12, 7);
        ctx.fillRect(bx + 35, wy, 12, 7);
      }
      ctx.fillStyle = '#09081a';
    }
    // Palm trees
    for (let p = 0; p < 6; p++) {
      const px = ((p * 190 - offset * 0.8) % 1140 + 1140) % 1140 - 90;
      ctx.fillStyle = '#050410';
      ctx.beginPath();
      ctx.moveTo(px, 340);
      ctx.quadraticCurveTo(px + 15, 270, px - 10, 220);
      ctx.lineWidth = 9;
      ctx.strokeStyle = '#080512';
      ctx.stroke();
      ctx.beginPath();
      for (let a = 0; a < 6; a++) {
        const rad = (a * Math.PI) / 3;
        ctx.moveTo(px - 10, 220);
        ctx.quadraticCurveTo(px - 10 + Math.cos(rad) * 45, 220 + Math.sin(rad) * 22, px - 10 + Math.cos(rad) * 60, 235 + Math.sin(rad) * 35);
      }
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#0e0b1f';
      ctx.stroke();
    }
  }

  function drawScooterGuy(ctx: CanvasRenderingContext2D, x: number, y: number, bounce: number, running: boolean, cashed: boolean) {
    ctx.save();
    ctx.translate(x, y + bounce);

    // Neon scooter underglow
    const glow = ctx.createRadialGradient(0, 48, 5, 0, 48, 45);
    glow.addColorStop(0, cashed ? '#22c55e' : '#00f7ff');
    glow.addColorStop(1, '#00000000');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 48, 45, 0, Math.PI * 2);
    ctx.fill();

    // Scooter wheels & deck
    ctx.fillStyle = '#222';
    ctx.beginPath();
    ctx.arc(-32, 45, 11, 0, Math.PI * 2);
    ctx.arc(32, 45, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#00f7ff';
    ctx.beginPath();
    ctx.arc(-32, 45, 5, 0, Math.PI * 2);
    ctx.arc(32, 45, 5, 0, Math.PI * 2);
    ctx.fill();

    // Deck & Stem
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(-35, 36, 68, 6);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(25, 36);
    ctx.lineTo(16, -10);
    ctx.stroke();
    // Handlebars
    ctx.fillStyle = '#ff0077';
    ctx.fillRect(8, -14, 16, 5);

    // Hawaiian Shirt Guy Body
    ctx.fillStyle = '#ff4081'; // floral Hawaiian shirt
    ctx.beginPath();
    ctx.ellipse(0, 2, 17, 24, 0.1, 0, Math.PI * 2);
    ctx.fill();

    // Palm leaf stamps on shirt
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(-4, -4, 4, 0, Math.PI * 2);
    ctx.arc(5, 6, 4, 0, Math.PI * 2);
    ctx.arc(-2, 14, 3, 0, Math.PI * 2);
    ctx.fill();

    // Head & face
    ctx.fillStyle = '#f6ad55';
    ctx.beginPath();
    ctx.arc(5, -24, 13, 0, Math.PI * 2);
    ctx.fill();

    // Sunglasses
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(5, -27, 14, 6);
    ctx.fillStyle = '#00f7ff';
    ctx.fillRect(8, -26, 4, 4);

    // Arms holding handlebars
    ctx.strokeStyle = '#f6ad55';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(2, -2);
    ctx.lineTo(15, -10);
    ctx.stroke();

    // Casual drink in hand if cashed out
    if (cashed) {
      ctx.fillStyle = '#10b981';
      ctx.fillRect(-18, -12, 9, 14);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-15, -17, 3, 6); // straw
    }

    // Scooter speed streaks
    if (running) {
      ctx.strokeStyle = '#00f7ff88';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-50, 42);
      ctx.lineTo(-85, 42);
      ctx.moveTo(-45, 20);
      ctx.lineTo(-75, 20);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawObjectiveMarkers(ctx: CanvasRenderingContext2D, elapsed: number, tension: number, crashed: boolean) {
    if (crashed) return;
    const count = 3 + Math.floor(tension * 9);
    for (let i = 0; i < count; i++) {
      const seed = i * 97.3;
      const dist = 110 + (i * 45);
      const angle = (elapsed * 0.0022 * (1 + tension * 1.5) + seed) % (Math.PI * 2);
      const mx = 480 + Math.cos(angle) * (dist + Math.sin(elapsed * 0.004 + seed) * 35);
      const my = 330 + Math.sin(angle) * (dist * 0.45) - 30;

      ctx.save();
      ctx.translate(mx, my);
      const pulse = 1 + 0.18 * Math.sin(elapsed * 0.01 + seed);
      ctx.scale(pulse, pulse);

      // Quest diamond
      ctx.fillStyle = COLOURS.questYellow;
      ctx.shadowColor = '#ffea00';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.lineTo(13, 0);
      ctx.lineTo(0, 16);
      ctx.lineTo(-13, 0);
      ctx.closePath();
      ctx.fill();

      // Yellow exclamation mark inside
      ctx.fillStyle = '#111';
      ctx.fillRect(-2, -9, 4, 10);
      ctx.fillRect(-2, 4, 4, 4);

      // Desperate quest subtitle for nearby marker
      if (i === 0) {
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#ffea75';
        ctx.font = '700 11px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('MAIN QUEST (0.1 MI)', 0, -22);
      }
      ctx.restore();
    }
  }

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, _now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const cashed = view.cashoutX100 !== null;
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(view.currentX100 / 100) / 3);

    audio.update(view.phase, tension);

    const milestoneIndex = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;

    if (previousPhase !== null && running && cashed && previousCashout === null) {
      audio.cashout();
      audio.fx('kaching', 0.8);
    }
    if (crashed && previousPhase !== 'crashed') {
      audio.crash('scratch', previousPhase === null || view.crashAge > 1500);
    }
    if (running && previousPhase === 'running') {
      if (milestoneIndex > previousMilestone) audio.milestone(milestoneIndex);
      // Ring phone occasionally when ignoring quests
      if (view.elapsed - lastHonkTime > 3200 && Math.sin(view.elapsed * 0.003) > 0.8) {
        audio.fx('phone', 0.25 + 0.35 * tension);
        lastHonkTime = view.elapsed;
      }
    }

    previousPhase = view.phase;
    previousCashout = view.cashoutX100;
    previousMilestone = milestoneIndex;

    const age = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 14 * clamp01(1 - age / 0.6) ** 2 : 0;
    const pop = (x100: number) => (running ? clamp01(1 - Math.log(view.currentX100 / x100) / 0.05) : 0);

    ctx.save();
    ctx.clearRect(0, 0, 960, 540);
    ctx.translate(shake * Math.sin(age * 55), shake * Math.sin(age * 43));

    // Sky gradient
    const sky = ctx.createLinearGradient(0, 0, 0, 360);
    sky.addColorStop(0, COLOURS.skyTop);
    sky.addColorStop(0.65, COLOURS.skyBottom);
    sky.addColorStop(1, '#ff9a3c');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 960, 360);

    // Synthwave Sun
    const sunGrad = ctx.createLinearGradient(480, 110, 480, 280);
    sunGrad.addColorStop(0, COLOURS.sun);
    sunGrad.addColorStop(1, '#ff0077');
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(480, 220, 95, Math.PI, 0, false);
    ctx.fill();

    // Horizontal sun lines
    ctx.fillStyle = COLOURS.skyBottom;
    for (let s = 0; s < 6; s++) {
      ctx.fillRect(380, 160 + s * 9, 200, 2 + s * 0.7);
    }

    // Vice City Ocean Drive Skyline & Palms
    const roadSpeed = running ? (view.elapsed * 0.45) : (view.elapsed * 0.08);
    drawPalmsAndSkyline(ctx, roadSpeed);

    // Ocean Strip
    ctx.fillStyle = COLOURS.ocean;
    ctx.fillRect(0, 320, 960, 35);
    ctx.fillStyle = '#00f7ff33';
    ctx.fillRect(0, 332, 960, 3);

    // Road / Boardwalk
    ctx.fillStyle = COLOURS.road;
    ctx.fillRect(0, 355, 960, 185);

    // Scrolling Neon Road lines
    ctx.strokeStyle = '#ff3df155';
    ctx.lineWidth = 3;
    const lineShift = (roadSpeed * 1.8) % 80;
    ctx.beginPath();
    for (let lx = -80 + lineShift; lx < 1040; lx += 80) {
      ctx.moveTo(lx, 440);
      ctx.lineTo(lx + 45, 440);
    }
    ctx.stroke();

    // Protagonist & Escooter
    const bob = Math.sin(view.elapsed * 0.012) * (running ? 3 : 1);
    drawScooterGuy(ctx, 480, 375, bob, running && !cashed, cashed);

    // Aggressive Objective Markers Swarm
    drawObjectiveMarkers(ctx, view.elapsed, tension, crashed);

    // Cashed out: Strip mall taco stand safe zone
    if (cashed) {
      ctx.fillStyle = 'rgba(7, 24, 18, 0.75)';
      ctx.fillRect(260, 320, 440, 140);
      ctx.strokeStyle = COLOURS.cashedOut;
      ctx.lineWidth = 2;
      ctx.strokeRect(260, 320, 440, 140);

      ctx.fillStyle = COLOURS.cashedOut;
      ctx.font = '700 22px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('TACO STAND & RETRO ARCADE', 480, 355);
      ctx.font = '600 15px monospace';
      ctx.fillStyle = '#ffffff';
      ctx.fillText('SAFE FROM ALL MAIN QUESTS · PLAYING PINBALL', 480, 385);
    }

    // Crashed: Caught by main mission marker!
    if (crashed) {
      // Cinematic letterbox bars
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, 960, 75);
      ctx.fillRect(0, 465, 960, 75);

      // Crashing giant golden mission pillar
      const dropY = Math.min(380, 100 + age * 800);
      const pillarGrad = ctx.createLinearGradient(480, 0, 480, dropY);
      pillarGrad.addColorStop(0, 'rgba(255, 230, 0, 0)');
      pillarGrad.addColorStop(1, 'rgba(255, 210, 0, 0.7)');
      ctx.fillStyle = pillarGrad;
      ctx.fillRect(440, 0, 80, dropY);

      ctx.fillStyle = COLOURS.questYellow;
      ctx.beginPath();
      ctx.moveTo(480, dropY);
      ctx.lineTo(440, dropY - 50);
      ctx.lineTo(520, dropY - 50);
      ctx.closePath();
      ctx.fill();

      // Dialogue bar overlay
      ctx.fillStyle = 'rgba(10, 10, 18, 0.9)';
      ctx.fillRect(160, 415, 640, 46);
      ctx.strokeStyle = COLOURS.crashed;
      ctx.strokeRect(160, 415, 640, 46);

      ctx.fillStyle = COLOURS.crashed;
      ctx.font = '700 14px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('WARNING: UNSKIPPABLE STORY CUTSCENE TRIGGERED [44:59 REMAINING]', 480, 435);
      ctx.fillStyle = '#ffffff';
      ctx.font = '500 12px system-ui, sans-serif';
      ctx.fillText('NPC: "Hey! Glad you finally answered your beeper. Let\'s review our 12-stage bank plan..."', 480, 452);
    }

    // HUD & Multiplier display
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Title & Subtitle
    ctx.fillStyle = COLOURS.neonCyan;
    ctx.font = '900 32px "Trebuchet MS", system-ui, sans-serif';
    ctx.shadowColor = '#00f7ff';
    ctx.shadowBlur = 10;
    ctx.fillText('PROLOGUE SLACKER', 480, 40);
    ctx.shadowBlur = 0;

    ctx.font = '600 14px monospace';
    ctx.fillStyle = COLOURS.muted;
    ctx.fillText('VICE CITY FREE ROAM · DODGE THE STORY MISSIONS', 480, 68);

    // Multiplier readout
    const punch = crashed ? (1 - clamp01((age - 0.1) / 0.2)) ** 2 : 0;
    const multiColour = crashed ? COLOURS.crashed : (cashed ? COLOURS.cashedOut : COLOURS.questYellow);
    ctx.fillStyle = multiColour;
    ctx.font = `900 ${76 * (1 + 0.15 * punch)}px "Trebuchet MS", monospace`;
    ctx.shadowColor = multiColour;
    ctx.shadowBlur = running ? 15 : 0;
    ctx.fillText(formatX(view.currentX100), 480, 135);
    ctx.shadowBlur = 0;

    // Milestone ticker / Phone call prompt
    const passed = running ? MILESTONES[milestoneIndex - 1] : undefined;
    const milestoneText = passed?.[1] ?? (
      crashed ? 'Trapped in dialogue tree forever' :
      view.phase === 'betting' ? 'Ready to cruise Ocean Drive' :
      view.phase === 'waiting' ? 'Waiting for lobby' : 'Ignored opening heist call'
    );
    ctx.fillStyle = COLOURS.text;
    ctx.font = popFont(600, 20, pop(passed?.[0] ?? 100));
    ctx.fillText(milestoneText, 480, 185);

    // Tension meter / evasion gauge
    if (running && !cashed) {
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(340, 206, 280, 10);
      ctx.fillStyle = tension > 0.7 ? COLOURS.crashed : COLOURS.questYellow;
      ctx.fillRect(340, 206, 280 * tension, 10);
      ctx.strokeStyle = '#ffffff44';
      ctx.strokeRect(340, 206, 280, 10);
      ctx.fillStyle = '#fff';
      ctx.font = '700 10px monospace';
      ctx.fillText(`CAMPAIGN EVASION TENSION: ${Math.round(tension * 100)}%`, 480, 226);
    }

    // Stake line
    const [line, colour] = stakeLine(view);
    ctx.fillStyle = colour;
    ctx.font = popFont(600, 20, cashed ? pop(view.cashoutX100 ?? 100) : 0);
    ctx.fillText(line, 480, 508);

    ctx.restore();
  }

  return { draw };
}
