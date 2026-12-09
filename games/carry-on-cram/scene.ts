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
  [120, 'Wheels slide in sideways with a dry scrape'],
  [150, 'Zipper seam groans under hoodie pressure'],
  [200, 'Flight attendant pauses boarding announcements'],
  [250, 'Full body slam delivered to the door flap'],
  [300, 'Row 15 offers unsolicited packing advice'],
  [500, 'Plastic frame flexes into an alarming polygon'],
  [1000, 'Gate agent reaches for pink valet check tags'],
  [10000, 'Cabin lights flicker as the hull panel bends'],
  [100000, 'Luggage enters fourth dimension of cabin space'],
  [1000000, 'Bin door seals with flawless sonic boom'],
];

const COLOURS = {
  cabinWall: '#121929',
  cabinCeiling: '#1f2b42',
  binPlastic: '#2e3d57',
  binFrame: '#445674',
  binInterior: '#0d131f',
  seatFabric: '#1c3459',
  seatTrim: '#2f558a',
  runwayGold: '#ffd15c',
  alarmRed: '#ff4865',
  safeGreen: '#45e69e',
  textLight: '#f4f8ff',
  textMuted: '#8b9ebb',
  bagColor: '#d63447',
  bagStrap: '#212529',
};

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const popFont = (weight: number, size: number, pop: number) =>
  `${weight} ${Math.round(size * (1 + 0.25 * pop * pop))}px system-ui, -apple-system, sans-serif`;

function stakeLine(view: SceneView): [string, string] {
  const crashed = view.phase === 'crashed';
  if (view.cashoutX100 !== null) {
    return [`LATCH CLICKED! Cashed at ${formatX(view.cashoutX100)} · Middle seat secured`, COLOURS.safeGreen];
  }
  if (view.stake === null) {
    return [crashed ? 'Compartment blew out · Spectating' : 'Boarding Group 9 · Spectating', COLOURS.textMuted];
  }
  if (crashed) {
    return [`Gate-check disaster! Lost ${credits(view.stake)}`, COLOURS.alarmRed];
  }
  return [`Boarding Row 14 · ${credits(view.stake)} riding on the hinges`, '#6ce5ff'];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'eurodance', crash: 'slam' });

  let previousPhase: SceneView['phase'] | null = null;
  let previousCashout: number | null = null;
  let previousMilestone = 0;
  let previousSlamCount = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const cashed = view.cashoutX100 !== null;

    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(view.currentX100 / 100) / 3);
    audio.update(view.phase, tension);

    const milestoneIndex = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;

    // Slam rhythm quickens with tension
    const slamSpeed = 4 + 8 * tension;
    const slamCycle = (view.elapsed / 1000) * slamSpeed;
    const slamCount = Math.floor(slamCycle);

    if (previousPhase !== null && running && cashed && previousCashout === null) {
      audio.cashout();
      audio.fx('click', 1.0);
    }
    if (crashed && previousPhase !== 'crashed') {
      audio.crash('slam', previousPhase === null || view.crashAge > 1500);
      audio.fx('shatter', 0.85);
    }
    if (running && previousPhase === 'running') {
      if (milestoneIndex > previousMilestone) audio.milestone(milestoneIndex);
      if (slamCount > previousSlamCount && !cashed) {
        audio.fx(slamCount % 2 === 0 ? 'stomp' : 'creak', 0.4 + 0.5 * tension);
        if (tension > 0.6 && Math.random() < 0.3) audio.fx('hiss', 0.6);
      }
    }

    previousPhase = view.phase;
    previousCashout = view.cashoutX100;
    previousMilestone = milestoneIndex;
    previousSlamCount = slamCount;

    const crashSec = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 14 * clamp01(1 - crashSec / 0.5) ** 2 : running ? Math.sin(slamCycle * Math.PI * 2) * (2 + 6 * tension) : 0;
    const pop = (x100: number) => (running ? clamp01(1 - Math.log(view.currentX100 / x100) / 0.05) : 0);

    ctx.save();
    ctx.translate(shake * Math.sin(now * 0.05), shake * Math.cos(now * 0.06));

    // --- 1. Background Cabin Geometry ---
    const bgGrad = ctx.createLinearGradient(0, 0, 0, 540);
    bgGrad.addColorStop(0, '#0a0e17');
    bgGrad.addColorStop(0.35, COLOURS.cabinCeiling);
    bgGrad.addColorStop(1, COLOURS.cabinWall);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 960, 540);

    // Ceiling LED strip (turns alarmed red under tension or crash)
    const stripColor = crashed
      ? `rgba(255, 60, 80, ${0.4 + 0.4 * Math.sin(now * 0.02)})`
      : cashed
      ? 'rgba(69, 230, 158, 0.7)'
      : `rgba(${Math.floor(100 + 155 * tension)}, 200, 255, 0.6)`;
    ctx.fillStyle = stripColor;
    ctx.fillRect(0, 58, 960, 6);

    // Overhead AC vents spraying mist if tension is high
    if (running && tension > 0.35 && !cashed) {
      ctx.fillStyle = 'rgba(230, 245, 255, 0.3)';
      for (let i = 0; i < 6; i++) {
        const vx = 220 + i * 110;
        const my = 64 + ((view.elapsed * 0.2 + i * 40) % 90);
        ctx.beginPath();
        ctx.arc(vx + Math.sin(my * 0.1) * 8, my, 4 + (my - 64) * 0.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Row 15 Passenger Seats in background aisle
    ctx.fillStyle = '#080d14';
    ctx.fillRect(0, 360, 960, 180);
    for (let i = 0; i < 4; i++) {
      const sx = 80 + i * 220;
      ctx.fillStyle = COLOURS.seatFabric;
      ctx.beginPath();
      ctx.roundRect(sx, 320, 150, 170, [25, 25, 6, 6]);
      ctx.fill();
      ctx.fillStyle = COLOURS.seatTrim;
      ctx.fillRect(sx + 10, 375, 130, 8);
      // Antimicrobial headrest napkin
      ctx.fillStyle = '#e8edf5';
      ctx.beginPath();
      ctx.roundRect(sx + 35, 330, 80, 42, 6);
      ctx.fill();
    }

    // Scowling line passengers / Row 15 bystander
    ctx.fillStyle = '#f2be9b';
    ctx.beginPath();
    ctx.arc(155, 335, 22, 0, Math.PI * 2); // passenger head
    ctx.fill();
    // Scowl eyebrows
    ctx.strokeStyle = '#331d10';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(145, 330);
    ctx.lineTo(165, 336);
    ctx.stroke();

    // --- 2. The Overhead Luggage Bin & Protagonist ---
    const binX = 300;
    const binY = 100;
    const binW = 380;
    const binH = 175;

    // Overhead Compartment Shell
    ctx.fillStyle = COLOURS.binInterior;
    ctx.beginPath();
    ctx.roundRect(binX, binY, binW, binH, 16);
    ctx.fill();
    ctx.strokeStyle = COLOURS.binFrame;
    ctx.lineWidth = 8;
    ctx.stroke();

    // The bulging suitcase!
    const bulge = running && !cashed ? (0.2 + 0.8 * tension) * (1 + 0.18 * Math.sin(slamCycle * Math.PI * 2)) : cashed ? 0 : 1;
    const bagX = binX + 45;
    const bagY = binY + 20;
    const bagW = binW - 90 + bulge * 45;
    const bagH = binH - 40;

    if (!crashed) {
      // Suitcase body
      const bagGrad = ctx.createLinearGradient(bagX, bagY, bagX + bagW, bagY + bagH);
      bagGrad.addColorStop(0, COLOURS.bagColor);
      bagGrad.addColorStop(1, '#8b1322');
      ctx.fillStyle = bagGrad;
      ctx.beginPath();
      ctx.roundRect(bagX, bagY, bagW, bagH, 20);
      ctx.fill();

      // Overstuffed zipper seam straining
      ctx.strokeStyle = '#ffd700';
      ctx.lineWidth = 4 + bulge * 3;
      ctx.beginPath();
      ctx.moveTo(bagX + 15, bagY + bagH * 0.5);
      ctx.quadraticCurveTo(bagX + bagW * 0.5, bagY + bagH * 0.5 + (bulge * 28), bagX + bagW - 15, bagY + bagH * 0.5);
      ctx.stroke();

      // Valet Check / "HEAVY" fluorescent tag
      ctx.fillStyle = '#ff3388';
      ctx.save();
      ctx.translate(bagX + 35, bagY + bagH - 22);
      ctx.rotate(0.3 * Math.sin(slamCycle * 3));
      ctx.fillRect(0, 0, 48, 22);
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 11px system-ui';
      ctx.fillText('HEAVY', 6, 15);
      ctx.restore();
    }

    // Bin Door flap
    const doorAngle = cashed ? 0 : crashed ? 1.6 : 0.45 * (1 - bulge * 0.5);
    ctx.save();
    ctx.translate(binX, binY);
    ctx.fillStyle = 'rgba(56, 75, 107, 0.95)';
    ctx.strokeStyle = cashed ? COLOURS.safeGreen : crashed ? COLOURS.alarmRed : '#6781aa';
    ctx.lineWidth = 6;
    ctx.beginPath();
    // Door swinging down/out
    ctx.roundRect(0, -doorAngle * 25, binW, 28 + (1 - clamp01(doorAngle)) * 110, 10);
    ctx.fill();
    ctx.stroke();

    // Overhead Latch status
    ctx.fillStyle = cashed ? COLOURS.safeGreen : crashed ? COLOURS.alarmRed : tension > 0.6 ? '#ffb300' : '#8fa8cb';
    ctx.beginPath();
    ctx.roundRect(binW * 0.5 - 28, 10 - doorAngle * 20, 56, 16, 4);
    ctx.fill();
    ctx.restore();

    // Protagonist Traveler
    const kickPhase = Math.sin(slamCycle * Math.PI * 2);
    const redIntensity = Math.floor(190 + 65 * tension);
    const skinTone = crashed ? '#c09886' : `rgb(${redIntensity}, ${140 - tension * 70}, ${120 - tension * 80})`;

    const heroX = 490 + (running && !cashed ? kickPhase * 28 : cashed ? 40 : 120);
    const heroY = 270 + (running && !cashed ? -Math.abs(kickPhase) * 26 : cashed ? 20 : 60);

    ctx.save();
    ctx.translate(heroX, heroY);

    if (cashed) {
      // RELAXED HERO: Thumbs up, noise-cancelling headphones!
      // Torso
      ctx.fillStyle = '#3466aa';
      ctx.beginPath();
      ctx.roundRect(-25, 0, 50, 75, 10);
      ctx.fill();
      // Head
      ctx.fillStyle = '#f8caa3';
      ctx.beginPath();
      ctx.arc(0, -30, 22, 0, Math.PI * 2);
      ctx.fill();
      // Oversized sleek headphones
      ctx.strokeStyle = '#111822';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(0, -32, 26, Math.PI * 0.8, Math.PI * 2.2);
      ctx.stroke();
      ctx.fillStyle = '#00f5b4';
      ctx.beginPath();
      ctx.roundRect(-28, -40, 12, 22, 5);
      ctx.roundRect(16, -40, 12, 22, 5);
      ctx.fill();
      // Chill smile
      ctx.strokeStyle = '#222';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, -25, 8, 0.2, Math.PI - 0.2);
      ctx.stroke();
      // Thumbs up arm
      ctx.strokeStyle = '#3466aa';
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(20, 25);
      ctx.lineTo(52, 0);
      ctx.stroke();
      ctx.fillStyle = '#f8caa3';
      ctx.beginPath();
      ctx.arc(55, -4, 9, 0, Math.PI * 2);
      ctx.fill();
    } else if (crashed) {
      // DEFEATED HERO: Thrown backward, hands up in despair
      ctx.rotate(0.35);
      ctx.fillStyle = '#22477a';
      ctx.beginPath();
      ctx.roundRect(-24, 0, 48, 70, 8);
      ctx.fill();
      ctx.fillStyle = skinTone;
      ctx.beginPath();
      ctx.arc(0, -30, 24, 0, Math.PI * 2);
      ctx.fill();
      // Shock face: open mouth 'O'
      ctx.fillStyle = '#2b1010';
      ctx.beginPath();
      ctx.ellipse(0, -22, 7, 12, 0, 0, Math.PI * 2);
      ctx.fill();

      // EXPLODED ITEMS raining onto row 14!
      const burstAge = clamp01(crashSec * 1.5);
      const items = [
        { type: 'pillow', dx: -180, dy: 140, rot: 1.4 },
        { type: 'toblerone', dx: -90, dy: 190, rot: 3.2 },
        { type: 'snowglobe', dx: 70, dy: 160, rot: -1.8 },
        { type: 'hanger', dx: -240, dy: 80, rot: 2.1 },
        { type: 'toblerone', dx: 140, dy: 120, rot: -0.9 },
      ];
      ctx.restore();
      ctx.save();
      for (const item of items) {
        const ix = binX + 180 + item.dx * burstAge;
        const iy = binY + 80 + item.dy * burstAge + 180 * (burstAge ** 2);
        ctx.save();
        ctx.translate(ix, iy);
        ctx.rotate(item.rot * burstAge * 4);
        if (item.type === 'pillow') {
          // U-shaped neck pillow
          ctx.fillStyle = '#5ac8fa';
          ctx.beginPath();
          ctx.arc(0, 0, 20, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = COLOURS.cabinWall;
          ctx.beginPath();
          ctx.arc(0, 0, 9, 0, Math.PI * 2);
          ctx.fill();
        } else if (item.type === 'toblerone') {
          // Iconic gold triangular prism
          ctx.fillStyle = '#ffcc00';
          ctx.beginPath();
          ctx.moveTo(-16, -10);
          ctx.lineTo(24, -10);
          ctx.lineTo(14, 12);
          ctx.lineTo(-26, 12);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#b32400';
          ctx.font = '900 8px sans-serif';
          ctx.fillText('DUTY FREE', -16, 4);
        } else {
          // Snowglobe
          ctx.fillStyle = 'rgba(255,255,255,0.75)';
          ctx.beginPath();
          ctx.arc(0, 0, 14, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#654321';
          ctx.fillRect(-10, 10, 20, 7);
        }
        ctx.restore();
      }
      ctx.save();
    } else {
      // ACTIVE SLAMMING HERO: Red-faced, jumping knee slam!
      // Flying sweat droplets
      if (tension > 0.2) {
        ctx.fillStyle = 'rgba(160, 220, 255, 0.8)';
        for (let s = 0; s < 4; s++) {
          const swx = -20 - s * 14 + Math.sin(now * 0.03 + s) * 8;
          const swy = -45 - s * 10;
          ctx.beginPath();
          ctx.arc(swx, swy, 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Torso lunging forward
      ctx.fillStyle = '#2f5991';
      ctx.beginPath();
      ctx.roundRect(-22, 0, 44, 65, 8);
      ctx.fill();

      // Strained red head
      ctx.fillStyle = skinTone;
      ctx.beginPath();
      ctx.arc(0, -28, 22, 0, Math.PI * 2);
      ctx.fill();

      // Clenched teeth grimace
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-10, -24, 20, 6);
      ctx.strokeStyle = '#441111';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-10, -24, 20, 6);

      // Flying Knee striking upward into bin
      ctx.strokeStyle = '#1b2a47';
      ctx.lineWidth = 16;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-6, 55);
      ctx.lineTo(-28, 30); // bent knee high
      ctx.lineTo(-12, -5);
      ctx.stroke();

      // Arms throwing body weight against the luggage flap
      ctx.strokeStyle = skinTone;
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(10, 15);
      ctx.lineTo(-36, -5 + kickPhase * 10);
      ctx.stroke();
    }
    ctx.restore();

    // --- 3. Crisp HUD and Typography ---
    // Top banner
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = COLOURS.textLight;
    ctx.font = '800 24px system-ui, sans-serif';
    ctx.fillText('CARRY-ON CRAM', 480, 26);

    ctx.font = '600 13px ui-monospace, monospace';
    ctx.fillStyle = cashed ? COLOURS.safeGreen : crashed ? COLOURS.alarmRed : COLOURS.runwayGold;
    ctx.fillText('FLIGHT 777 · OVERHEAD COMPARTMENT 14B · BOARDING GROUP 9', 480, 46);

    // Huge multiplier center display
    const punch = crashed ? (1 - clamp01((crashSec - 0.12) / 0.25)) ** 2 : 0;
    const multColor = cashed ? COLOURS.safeGreen : crashed ? COLOURS.alarmRed : COLOURS.textLight;
    ctx.fillStyle = multColor;
    ctx.font = `800 ${Math.round(84 * (1 + 0.2 * punch + 0.08 * depth))}px ui-monospace, monospace`;
    ctx.shadowColor = multColor;
    ctx.shadowBlur = 12 * tension;
    ctx.fillText(formatX(view.currentX100), 480, 310);
    ctx.shadowBlur = 0;

    // Milestone story caption
    const currentMilestone = running ? MILESTONES[milestoneIndex - 1] : undefined;
    const captionText = crashed
      ? 'BIN HINGES DETONATED! SOUVENIRS RAIN ON ROW 14!'
      : cashed
      ? 'CLICK! Noise-cancelling headphones activated in seat 14B'
      : currentMilestone?.[1] ?? (view.phase === 'betting' ? 'Ready to cram luggage' : 'Waiting for cabin boarding');

    ctx.fillStyle = cashed ? COLOURS.safeGreen : crashed ? COLOURS.alarmRed : COLOURS.textLight;
    ctx.font = popFont(600, 22, pop(currentMilestone?.[0] ?? 100));
    ctx.fillText(captionText, 480, 455, 880);

    // Stake line footer
    const [line, colour] = stakeLine(view);
    ctx.fillStyle = colour;
    ctx.font = popFont(600, 20, view.cashoutX100 !== null ? pop(view.cashoutX100) : 0);
    ctx.fillText(line, 480, 498, 880);

    ctx.restore();
  }

  return { draw };
}
