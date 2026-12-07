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
  bgFloor: '#1b1b2f',
  bgWall: '#162447',
  windowFrame: '#1f4068',
  windowSky: '#0f172a',
  fridgeSteel: '#94a3b8',
  fridgeHighlight: '#e2e8f0',
  fridgeShadow: '#475569',
  screenGlow: '#00f0ff',
  screenGlitch: '#ff0055',
  cartonOat: '#eab308',
  cartonCardboard: '#d97706',
  accent: '#38bdf8',
  crashed: '#f43f5e',
  cashedOut: '#4ade80',
  text: '#f8fafc',
  muted: '#94a3b8',
};

const MILESTONES: [x100: number, caption: string][] = [
  [120, 'Smart screen recommends adding milk to cart'],
  [150, 'Auto-replenish toggle switches itself on'],
  [200, 'First twelve-pack carton arrives at door'],
  [250, 'Prime one-day delivery van backs into drive'],
  [300, 'Fridge screen flashes firmware update warning'],
  [500, 'Third-party grocery bots start duplicate order'],
  [1000, 'Driveway filled with five stacked wooden pallets'],
  [10000, 'Barista oat milk supply cornered locally'],
  [100000, 'Fleet of cargo haulers idling on front yard'],
  [1000000, 'Neighborhood declared official oat reserve'],
];

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const popFont = (weight: number, size: number, pop: number) =>
  `${weight} ${Math.round(size * (1 + 0.25 * pop * pop))}px system-ui, sans-serif`;

function stakeLine(view: SceneView): [string, string] {
  if (view.cashoutX100 !== null) {
    return [`Subscription revoked at ${formatX(view.cashoutX100)}! Plug pulled safe!`, COLOURS.cashedOut];
  }
  if (view.stake === null) {
    return [view.phase === 'crashed' ? 'Warehouse unleashed · safe onlooker' : 'Watching rogue appliance', COLOURS.muted];
  }
  if (view.phase === 'crashed') {
    return [`500 crates dumped! Lost ${credits(view.stake)}`, COLOURS.crashed];
  }
  return [`Auto-order armed: ${credits(view.stake)} on line`, COLOURS.accent];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'synthwave', crash: 'thud' });

  let previousPhase: SceneView['phase'] | null = null;
  let previousCashout: number | null = null;
  let previousMilestone = 0;
  let lastGlitchTick = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const tension = clamp01(1 - 100 / Math.max(100, view.currentX100));
    const depth = clamp01(Math.log10(Math.max(1, view.currentX100 / 100)) / 3);
    audio.update(view.phase, tension);

    const milestoneIndex = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;

    if (previousPhase !== null && running && view.cashoutX100 !== null && previousCashout === null) {
      audio.cashout();
      audio.fx('zap', 0.8);
      audio.fx('kaching', 0.9);
    }
    if (crashed && previousPhase !== 'crashed') {
      audio.crash('thud', previousPhase === null || view.crashAge > 1500);
      audio.fx('boom', 0.9);
    }
    if (running && previousPhase === 'running') {
      if (milestoneIndex > previousMilestone) {
        audio.milestone(milestoneIndex);
        audio.fx('notify', 0.7);
      }
      if (now - lastGlitchTick > Math.max(120, 500 - tension * 380)) {
        lastGlitchTick = now;
        audio.fx('beep', 0.25 + 0.4 * tension);
      }
    }
    previousPhase = view.phase;
    previousCashout = view.cashoutX100;
    previousMilestone = milestoneIndex;

    const crashSec = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 18 * Math.exp(-crashSec * 3) : running ? tension * 3 * Math.sin(now * 0.03) : 0;
    const shakeX = (Math.random() - 0.5) * shake;
    const shakeY = (Math.random() - 0.5) * shake;

    ctx.save();
    ctx.translate(shakeX, shakeY);

    // 1. Kitchen Background & Floor
    const bgGrad = ctx.createLinearGradient(0, 0, 0, 540);
    bgGrad.addColorStop(0, '#0c1222');
    bgGrad.addColorStop(0.68, '#18233c');
    bgGrad.addColorStop(0.68, '#1e1b2e');
    bgGrad.addColorStop(1, '#0f0c1b');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 960, 540);

    // Floor tiles perspective lines
    ctx.strokeStyle = '#2b2648';
    ctx.lineWidth = 2;
    for (let x = -200; x <= 1160; x += 110) {
      ctx.beginPath();
      ctx.moveTo(x, 368);
      ctx.lineTo(x + (x - 480) * 0.7, 540);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(0, 430);
    ctx.lineTo(960, 430);
    ctx.moveTo(0, 495);
    ctx.lineTo(960, 495);
    ctx.stroke();

    // 2. Kitchen Window showing driveway & incoming vans
    ctx.fillStyle = '#090d16';
    ctx.fillRect(660, 90, 240, 180);
    // Neon sunset outdoors
    const skyGrad = ctx.createLinearGradient(660, 90, 660, 270);
    skyGrad.addColorStop(0, running ? '#3b0764' : '#1e1b4b');
    skyGrad.addColorStop(1, running ? '#f43f5e' : '#334155');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(664, 94, 232, 172);

    // Window frame
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 6;
    ctx.strokeRect(660, 90, 240, 180);
    ctx.beginPath();
    ctx.moveTo(780, 90);
    ctx.lineTo(780, 270);
    ctx.moveTo(660, 180);
    ctx.lineTo(900, 180);
    ctx.stroke();

    // Outside deliveries: Vans & Drones
    const vanCount = Math.min(5, Math.floor(tension * 5));
    for (let v = 0; v < vanCount; v++) {
      const vx = 860 - v * 42 + Math.sin(now * 0.005 + v) * 3;
      const vy = 220 + v * 7;
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(vx, vy, 38, 22);
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(vx + 4, vy + 4, 10, 8);
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(vx + 8, vy + 22, 4, 0, Math.PI * 2);
      ctx.arc(vx + 30, vy + 22, 4, 0, Math.PI * 2);
      ctx.fill();
      // Amber flashing roof lights
      if (Math.sin(now * 0.02 + v) > 0) {
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(vx + 20, vy - 3, 5, 3);
      }
    }

    // Drones carrying oat milk cartons in sky
    if (tension > 0.4) {
      const droneBob = Math.sin(now * 0.008) * 8;
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(710, 115 + droneBob, 26, 6);
      ctx.fillStyle = COLIRON;
      ctx.fillRect(719, 121 + droneBob, 8, 12);
      // Tiny dangling carton
      ctx.fillStyle = '#d97706';
      ctx.fillRect(718, 133 + droneBob, 10, 14);
    }

    // 3. Monolithic Smart Fridge (Center-Left: x 310 to 570)
    const fx = 320;
    const fy = 110;
    const fw = 220;
    const fh = 360;

    // Fridge Body & Stainless gradient
    const fGrad = ctx.createLinearGradient(fx, fy, fx + fw, fy);
    fGrad.addColorStop(0, '#64748b');
    fGrad.addColorStop(0.2, '#cbd5e1');
    fGrad.addColorStop(0.7, '#94a3b8');
    fGrad.addColorStop(1, '#475569');
    ctx.fillStyle = fGrad;
    ctx.beginPath();
    ctx.roundRect(fx, fy, fw, fh, [16, 16, 4, 4]);
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Door split line & handles
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(fx + fw * 0.52, fy + 8);
    ctx.lineTo(fx + fw * 0.52, fy + fh - 10);
    ctx.stroke();

    // Handles
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(fx + fw * 0.48, fy + 70, 5, 120);
    ctx.fillRect(fx + fw * 0.55, fy + 70, 5, 120);

    // 4. Touchscreen Glitch Display
    const sx = fx + 30;
    const sy = fy + 50;
    const sw = 64;
    const sh = 100;
    ctx.fillStyle = '#050b14';
    ctx.fillRect(sx, sy, sw, sh);

    // Neon Touchscreen glow
    const glitchHue = Math.sin(now * 0.02) > 0.4 ? COLOURS.screenGlitch : COLOURS.screenGlow;
    ctx.strokeStyle = glitchHue;
    ctx.lineWidth = 2;
    ctx.strokeRect(sx, sy, sw, sh);

    // Screen contents: Oat milk icon and rapid glitch ticker
    ctx.fillStyle = glitchHue;
    ctx.fillRect(sx + 14, sy + 18, 36, 46);
    ctx.fillStyle = '#050b14';
    ctx.font = '700 8px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('OAT', sx + 32, sy + 38);
    ctx.fillText('AUTO', sx + 32, sy + 50);

    ctx.fillStyle = '#22c55e';
    ctx.fillRect(sx + 10, sy + 74, 44, 12);
    ctx.fillStyle = '#000';
    ctx.font = '800 8px monospace';
    ctx.fillText(running ? 'ORDER +' : 'HALTED', sx + 32, sy + 83);

    // Glitch scanning lines on screen
    if (running && Math.random() < 0.4) {
      ctx.fillStyle = 'rgba(255, 0, 85, 0.6)';
      ctx.fillRect(sx, sy + Math.random() * sh, sw, 4);
    }

    // 5. Oat Milk Stacks in Kitchen
    const palletBoxes = Math.min(18, Math.floor(tension * 18) + (crashed ? 10 : 0));
    for (let i = 0; i < palletBoxes; i++) {
      const bx = 160 + (i % 4) * 36 + Math.floor(i / 8) * 14;
      const by = 430 - Math.floor(i / 4) * 34;
      ctx.fillStyle = i % 2 === 0 ? COLOURS.cartonOat : COLOURS.cartonCardboard;
      ctx.fillRect(bx, by, 32, 30);
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(bx, by, 32, 30);
      ctx.fillStyle = '#ffffff';
      ctx.font = '600 7px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('BARISTA', bx + 16, by + 14);
      ctx.fillText('OAT', bx + 16, by + 23);
    }

    // 6. Panicked Homeowner Protagonist
    const hx = 240;
    const hy = 320;
    const panicWiggle = running ? Math.sin(now * 0.035) * (3 + tension * 8) : 0;

    if (view.cashoutX100 !== null) {
      // Cashed out: Triumphantly holding pulled Wi-Fi plug cord!
      ctx.strokeStyle = '#22c55e';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(hx + 10, hy + 40);
      ctx.quadraticCurveTo(hx - 20, hy + 60, hx - 50, hy + 80);
      ctx.stroke();

      // Giant wall plug held up
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(hx - 60, hy + 20, 16, 24);
      ctx.fillStyle = '#eab308';
      ctx.fillRect(hx - 62, hy + 12, 4, 8);
      ctx.fillRect(hx - 52, hy + 12, 4, 8);
      // Spark arcs
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(hx - 54, hy + 16, 14, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Homeowner Body
    ctx.fillStyle = view.cashoutX100 !== null ? '#22c55e' : '#f97316';
    ctx.fillRect(hx - 16 + panicWiggle, hy + 30, 32, 54);

    // Arms tapping or pulling plug
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (view.cashoutX100 !== null) {
      ctx.moveTo(hx + 10, hy + 40);
      ctx.lineTo(hx - 48, hy + 30);
      ctx.moveTo(hx - 8, hy + 44);
      ctx.lineTo(hx - 20, hy + 70);
    } else {
      // Frantic tapping arms toward fridge screen
      const armJitter = Math.sin(now * 0.05) * 12;
      ctx.moveTo(hx + 10 + panicWiggle, hy + 42);
      ctx.lineTo(fx + 24, sy + 50 + armJitter);
      ctx.moveTo(hx + 4 + panicWiggle, hy + 48);
      ctx.lineTo(fx + 28, sy + 70 - armJitter);
    }
    ctx.stroke();

    // Head
    const headX = hx + panicWiggle;
    const headY = hy + 8;
    ctx.fillStyle = '#fbcfe8';
    ctx.beginPath();
    ctx.arc(headX, headY, 20, 0, Math.PI * 2);
    ctx.fill();

    // Spiky panicked hair
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.moveTo(headX - 18, headY - 10);
    ctx.lineTo(headX - 26, headY - 26);
    ctx.lineTo(headX - 10, headY - 20);
    ctx.lineTo(headX, headY - 32);
    ctx.lineTo(headX + 10, headY - 20);
    ctx.lineTo(headX + 24, headY - 24);
    ctx.lineTo(headX + 18, headY - 10);
    ctx.closePath();
    ctx.fill();

    // Eyes & Mouth (wide in terror or happy on cashout)
    ctx.fillStyle = '#0f172a';
    if (view.cashoutX100 !== null) {
      // Happy eyes ^ ^
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(headX - 6, headY - 2, 4, Math.PI, 0);
      ctx.arc(headX + 8, headY - 2, 4, Math.PI, 0);
      ctx.stroke();
      // Smile
      ctx.beginPath();
      ctx.arc(headX, headY + 5, 6, 0, Math.PI);
      ctx.stroke();
    } else {
      // Panicked wide eyes
      ctx.beginPath();
      ctx.arc(headX - 5, headY - 2, 5, 0, Math.PI * 2);
      ctx.arc(headX + 7, headY - 2, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(headX - 4, headY - 3, 2, 0, Math.PI * 2);
      ctx.arc(headX + 8, headY - 3, 2, 0, Math.PI * 2);
      ctx.fill();
      // Screaming mouth
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.ellipse(headX + 2, headY + 8, 4 + tension * 4, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 7. Crash Forklift & Avalanche Overlay
    if (crashed) {
      // Avalanche of cartons raining down
      const rainCount = Math.min(40, Math.floor(crashSec * 35));
      for (let r = 0; r < rainCount; r++) {
        const cx = 100 + ((r * 67) % 760);
        const cy = Math.min(480, (crashSec * 650) - (r * 18) % 300);
        ctx.fillStyle = r % 2 === 0 ? COLOURS.cartonOat : '#b45309';
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate((r + crashSec) * 1.5);
        ctx.fillRect(-18, -15, 36, 30);
        ctx.restore();
      }

      // Giant Forklift tines piercing scene from right
      const forkX = Math.max(520, 960 - crashSec * 900);
      ctx.fillStyle = '#eab308';
      ctx.fillRect(forkX, 360, 240, 100);
      ctx.fillStyle = '#1e293b';
      // Fork tines
      ctx.fillRect(forkX - 110, 430, 115, 12);
      ctx.fillRect(forkX - 110, 448, 115, 12);
      // Forklift wheel
      ctx.beginPath();
      ctx.arc(forkX + 50, 470, 28, 0, Math.PI * 2);
      ctx.arc(forkX + 180, 470, 28, 0, Math.PI * 2);
      ctx.fill();

      // Red flashing beacon overlay
      const redFlash = Math.sin(crashSec * 22) * 0.25 + 0.25;
      ctx.fillStyle = `rgba(244, 63, 94, ${redFlash})`;
      ctx.fillRect(0, 0, 960, 540);
    }

    // 8. HUD & Overlays
    const pop = (x100: number) => (running ? clamp01(1 - Math.log(view.currentX100 / x100) / 0.05) : 0);

    // Title & Subtitle banner
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = COLOURS.text;
    ctx.font = '800 34px system-ui, sans-serif';
    ctx.fillText('SMART FRIDGE GLITCH', 480, 40);

    ctx.font = '600 15px system-ui, sans-serif';
    ctx.fillStyle = COLOURS.muted;
    ctx.fillText('ROGUE APPLIANCE · AUTO-DELIVERY DISASTER', 480, 68);

    // Huge Multiplier Center Display
    const multiplierColor = crashed ? COLOURS.crashed : view.cashoutX100 !== null ? COLOURS.cashedOut : COLOURS.screenGlow;
    ctx.fillStyle = multiplierColor;
    const punch = crashed ? Math.max(0, 1 - crashSec * 3) * 0.3 : 0;
    ctx.font = `800 ${Math.round(84 * (1 + punch))}px ui-monospace, monospace`;
    ctx.shadowColor = multiplierColor;
    ctx.shadowBlur = running ? 12 + tension * 16 : 4;
    ctx.fillText(formatX(view.currentX100), 480, 260);
    ctx.shadowBlur = 0;

    // Milestone / Status ticker
    const passed = running ? MILESTONES[milestoneIndex - 1] : undefined;
    const statusText = crashed
      ? 'CRASH! 500 CRATES DUMPED ON PORCH'
      : view.cashoutX100 !== null
      ? 'WI-FI UNPLUGGED · SUBSCRIPTION ABORTED!'
      : (passed?.[1] ?? (view.phase === 'betting' ? 'Tapping fridge touch panel...' : 'Waiting for grocery server...'));

    ctx.fillStyle = crashed ? COLOURS.crashed : COLOURS.text;
    ctx.font = popFont(600, 24, pop(passed?.[0] ?? 100));
    ctx.fillText(statusText, 480, 482, 900);

    // Stake line
    const [line, colour] = stakeLine(view);
    ctx.fillStyle = colour;
    ctx.font = popFont(600, 20, view.cashoutX100 !== null ? pop(view.cashoutX100) : 0);
    ctx.fillText(line, 480, 516, 900);

    ctx.restore();
  }

  return { draw };
}
const COLIRON = '#334155';
