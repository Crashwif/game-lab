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
  bgDark: '#0b111a',
  bgAisle: '#162030',
  floorTile1: '#1b2432',
  floorTile2: '#131b26',
  kioskBody: '#2a3b4c',
  kioskScreen: '#0d1822',
  screenCyan: '#38e8ff',
  bananaYellow: '#fdd835',
  bananaStem: '#8d6e63',
  redBeacon: '#ff2d55',
  amberBeacon: '#ffab00',
  greenVerified: '#00e676',
  textLight: '#f0f6fc',
  textMuted: '#8b9bb4',
  crashed: '#ff5252',
};

const MILESTONES: [x100: number, caption: string][] = [
  [120, 'Finger taps through fruit categories'],
  [150, 'Line behind shopper shifts weight impatiently'],
  [200, 'Keypad lags on digit four of banana code'],
  [250, 'Automated voice warns about bagging area weight'],
  [300, 'Shopper lifts banana by one inch causing warning'],
  [500, 'Screen prompts: Did you mean fair-trade plantain?'],
  [1000, 'Overhead camera tracks shopper hand movement'],
  [10000, 'Line stretches into frozen food aisle behind kiosk'],
  [100000, 'Blinking amber light catches supervisor radar'],
  [1000000, 'Flawless zero-delay produce checkout legend born'],
];

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function stakeLine(view: SceneView): [string, string] {
  const crashed = view.phase === 'crashed';
  if (view.cashoutX100 !== null) {
    return [`Verified honest citizen at ${formatX(view.cashoutX100)} · Receipt printed!`, COLOURS.greenVerified];
  }
  if (view.stake === null) {
    return [crashed ? 'Security alerted · Spectating only' : 'Standing in line · No credits on scale', COLOURS.textMuted];
  }
  if (crashed) return [`UNEXPECTED ITEM IN BAGGING AREA · ${credits(view.stake)} seized`, COLOURS.crashed];
  return [`Entering 4011 · ${credits(view.stake)} on the scale platter`, COLOURS.screenCyan];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'techno', crash: 'scratch' });

  let previousPhase: SceneView['phase'] | null = null;
  let previousCashout: number | null = null;
  let previousMilestone = 0;
  let lastBeepSec = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, _now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const cashedOut = view.cashoutX100 !== null;
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(view.currentX100 / 100) / 3);

    audio.update(view.phase, tension);
    const milestone = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;

    // Trigger audio cues
    if (previousPhase !== null && running && cashedOut && previousCashout === null) {
      audio.cashout();
      audio.fx('kaching', 0.8);
    }
    if (crashed && previousPhase !== 'crashed') {
      audio.crash('scratch', previousPhase === null || view.crashAge > 1500);
      audio.fx('siren', 0.9);
    }
    if (running && previousPhase === 'running') {
      if (milestone > previousMilestone) {
        audio.milestone(milestone);
        audio.fx('notify', 0.6);
      }
      // Rhythmic checkout scanner/keypad beeps
      const beepSec = Math.floor(view.elapsed / (450 - tension * 260));
      if (beepSec !== lastBeepSec) {
        lastBeepSec = beepSec;
        audio.fx('beep', 0.35 + tension * 0.4);
      }
    }

    previousPhase = view.phase;
    previousCashout = view.cashoutX100;
    previousMilestone = milestone;

    const crashAgeS = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 14 * clamp01(1 - crashAgeS / 0.5) ** 2 : running ? Math.sin(view.elapsed * 0.05) * tension * 2.5 : 0;

    ctx.save();
    ctx.translate(shake * Math.sin(crashAgeS * 60), shake * Math.cos(crashAgeS * 45));

    // 1. Background: Supermarket environment
    ctx.fillStyle = COLOURS.bgDark;
    ctx.fillRect(0, 0, 960, 540);

    // Floor perspective tiles
    ctx.fillStyle = COLOURS.floorTile1;
    ctx.beginPath();
    ctx.moveTo(0, 360);
    ctx.lineTo(960, 360);
    ctx.lineTo(960, 540);
    ctx.lineTo(0, 540);
    ctx.fill();

    ctx.strokeStyle = COLOURS.floorTile2;
    ctx.lineWidth = 2;
    for (let x = -200; x <= 1160; x += 110) {
      ctx.beginPath();
      ctx.moveTo(x + 50, 360);
      ctx.lineTo(x * 1.5 - 200, 540);
      ctx.stroke();
    }

    // Grocery Aisle Shelves Background
    ctx.fillStyle = COLOURS.bgAisle;
    ctx.fillRect(40, 160, 240, 200);
    ctx.fillRect(720, 160, 200, 200);
    for (let sy = 210; sy <= 330; sy += 45) {
      ctx.fillStyle = '#223246';
      ctx.fillRect(40, sy, 240, 8);
      ctx.fillRect(720, sy, 200, 8);
      // Produce boxes on shelves
      for (let bx = 50; bx < 270; bx += 28) {
        ctx.fillStyle = (bx % 56 === 0) ? '#e65100' : '#2e7d32';
        ctx.fillRect(bx, sy - 24, 20, 24);
      }
    }

    // Overhead Lane Light / Banner
    ctx.fillStyle = '#1c2838';
    ctx.fillRect(360, 10, 240, 36);
    ctx.strokeStyle = '#38e8ff';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(360, 10, 240, 36);
    ctx.fillStyle = COLOURS.screenCyan;
    ctx.font = '700 16px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('LANE 04 • SELF-CHECKOUT', 480, 34);

    // Line of customers behind shopper
    const queueTension = running ? Math.sin(view.elapsed * 0.008) * (4 + tension * 8) : 0;
    ctx.fillStyle = '#0f1722';
    // Customer 1
    ctx.beginPath();
    ctx.arc(140 + queueTension, 310, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(115 + queueTension, 336, 50, 80);
    // Customer 2 (impatient foot tapper)
    ctx.beginPath();
    ctx.arc(60 - queueTension, 325, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(40 - queueTension, 347, 40, 70);

    // 2. Kiosk Counter & Touchscreen
    const kx = 520;
    const ky = 230;

    // Pole with overhead beacon light
    ctx.fillStyle = '#546e7a';
    ctx.fillRect(kx + 170, 70, 10, 180);
    const beaconCol = crashed ? COLOURS.redBeacon : cashedOut ? COLOURS.greenVerified : tension > 0.4 ? COLOURS.amberBeacon : '#37474f';
    const beaconPulse = running ? Math.sin(view.elapsed * (0.01 + tension * 0.04)) : crashed ? Math.sin(crashAgeS * 30) : 0;

    // Beacon glow aura
    if (running || crashed || cashedOut) {
      ctx.save();
      ctx.globalAlpha = 0.35 + 0.35 * Math.abs(beaconPulse);
      ctx.fillStyle = beaconCol;
      ctx.beginPath();
      ctx.arc(kx + 175, 70, 48 + tension * 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Beacon dome
    ctx.fillStyle = beaconCol;
    ctx.beginPath();
    ctx.arc(kx + 175, 70, 18, Math.PI, 0, false);
    ctx.fill();
    ctx.fillStyle = '#263238';
    ctx.fillRect(kx + 162, 70, 26, 8);

    // Main Counter Desk
    ctx.fillStyle = COLOURS.kioskBody;
    ctx.beginPath();
    ctx.roundRect(kx - 90, ky + 90, 310, 130, 8);
    ctx.fill();
    ctx.strokeStyle = '#3e5268';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Scale Platter (left of terminal)
    const scaleY = ky + 98;
    ctx.fillStyle = '#78909c';
    ctx.fillRect(kx - 80, scaleY, 140, 16);
    ctx.fillStyle = '#b0bec5';
    ctx.fillRect(kx - 76, scaleY + 2, 132, 6);

    // Glowing scale weight sensor bar
    ctx.fillStyle = crashed ? COLOURS.redBeacon : tension > 0.6 ? COLOURS.amberBeacon : COLOURS.screenCyan;
    ctx.fillRect(kx - 74, scaleY + 11, 128, 3);

    // Touchscreen Display Body
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.roundRect(kx + 70, ky - 50, 140, 150, 10);
    ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Screen Inner Display
    ctx.fillStyle = COLOURS.kioskScreen;
    ctx.fillRect(kx + 78, ky - 42, 124, 134);

    // Keypad UI on screen
    ctx.fillStyle = COLOURS.screenCyan;
    ctx.font = '700 10px ui-monospace, monospace';
    ctx.textAlign = 'left';
    ctx.fillText('PLU LOOKUP', kx + 84, ky - 26);

    // Animated typed banana code: "4011"
    const digits = ['4', '0', '1', '1'];
    const activeDigits = running ? Math.min(4, Math.floor(view.elapsed / 600) % 5) : cashedOut ? 4 : 0;
    let codeStr = '';
    for (let d = 0; d < 4; d++) {
      codeStr += d < activeDigits ? digits[d] : '_ ';
    }
    ctx.fillStyle = cashedOut ? COLOURS.greenVerified : COLOURS.textLight;
    ctx.font = '700 15px ui-monospace, monospace';
    ctx.fillText(codeStr, kx + 84, ky - 8);

    // Mini Keypad Grid
    ctx.fillStyle = '#22384d';
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 3; c++) {
        ctx.fillRect(kx + 84 + c * 24, ky + 6 + r * 19, 20, 15);
      }
    }

    // Receipt printer slot & spooling receipt
    ctx.fillStyle = '#111827';
    ctx.fillRect(kx + 15, ky + 90, 48, 6);
    if (cashedOut) {
      const receiptLen = Math.min(65, (view.elapsed * 0.08));
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(kx + 18, ky + 96, 42, receiptLen);
      ctx.fillStyle = '#000000';
      ctx.font = '600 7px monospace';
      ctx.textAlign = 'center';
      if (receiptLen > 25) ctx.fillText('4011 BANANA', kx + 39, ky + 110);
      if (receiptLen > 45) ctx.fillText('PAID: VERIFIED', kx + 39, ky + 125);
    }

    // 3. Shopper Protagonist & Banana Scale Interaction
    const shopperX = 330;
    const shopperTremble = running ? Math.sin(view.elapsed * 0.08) * (tension * 8) : 0;
    const bananaLift = running ? Math.sin(view.elapsed * 0.005) * 12 : 0;

    // Shopper Body
    ctx.fillStyle = '#263238';
    ctx.beginPath();
    ctx.arc(shopperX + shopperTremble, 260, 36, 0, Math.PI * 2); // Head
    ctx.fill();

    // Shopper Hair / Cap
    ctx.fillStyle = '#455a64';
    ctx.beginPath();
    ctx.arc(shopperX + shopperTremble, 248, 38, Math.PI, 0);
    ctx.fill();

    // Shopper Face Features
    const eyeShock = crashed ? 8 : 4 + tension * 3;
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(shopperX + 16 + shopperTremble, 258, eyeShock, 0, Math.PI * 2);
    ctx.fill();
    // Pupil
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.arc(shopperX + 18 + shopperTremble, 258, 2.5, 0, Math.PI * 2);
    ctx.fill();

    // Sweat drops popping off when tension is high
    if (running && tension > 0.25) {
      ctx.fillStyle = '#4fc3f7';
      const sweatY = 240 + Math.sin(view.elapsed * 0.02) * 15;
      ctx.beginPath();
      ctx.arc(shopperX - 10 + shopperTremble, sweatY, 3 + tension * 2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Shopper Torso
    ctx.fillStyle = '#1e88e5';
    ctx.beginPath();
    ctx.roundRect(shopperX - 25 + shopperTremble, 296, 60, 130, 8);
    ctx.fill();

    // Arm extending toward scale
    const handX = kx - 30 + shopperTremble;
    const handY = scaleY - 30 + bananaLift + shopperTremble * 0.5;

    ctx.strokeStyle = '#1e88e5';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(shopperX + 20 + shopperTremble, 320);
    ctx.lineTo(handX - 25, handY + 15);
    ctx.lineTo(handX, handY);
    ctx.stroke();

    // Hand holding bananas
    ctx.fillStyle = '#ffcc80';
    ctx.beginPath();
    ctx.arc(handX, handY, 10, 0, Math.PI * 2);
    ctx.fill();

    // The Infamous Bunch of Bananas (PLU 4011)
    ctx.save();
    ctx.translate(handX, handY);
    ctx.rotate(0.3 + bananaLift * 0.02);

    // Banana cluster
    for (let b = -1; b <= 1; b++) {
      ctx.fillStyle = COLOURS.bananaYellow;
      ctx.beginPath();
      ctx.ellipse(8 + b * 5, 20 + b * 2, 8, 26, 0.4 + b * 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fbc02d';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    // Banana Stem crown
    ctx.fillStyle = COLOURS.bananaStem;
    ctx.fillRect(-2, 0, 10, 8);
    ctx.restore();

    // 4. Supervisor Ambush on Crash
    if (crashed) {
      const supX = 810 - Math.min(90, crashAgeS * 200);
      ctx.fillStyle = '#b71c1c';
      ctx.beginPath();
      ctx.roundRect(supX, 220, 70, 190, 8);
      ctx.fill();
      ctx.fillStyle = '#ffd54f';
      ctx.beginPath();
      ctx.arc(supX + 35, 195, 24, 0, Math.PI * 2);
      ctx.fill();
      // Supervisor badge
      ctx.fillStyle = '#fff';
      ctx.fillRect(supX + 15, 245, 30, 16);
      ctx.fillStyle = '#000';
      ctx.font = '700 8px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SECURITY', supX + 30, 256);
      // Glaring eyes
      ctx.fillStyle = '#000';
      ctx.fillRect(supX + 22, 192, 8, 3);
      ctx.fillRect(supX + 38, 192, 8, 3);
    }

    // 5. Emergency Crash Overlay / Cashout Celebration
    if (crashed) {
      const redFlash = Math.sin(crashAgeS * 24);
      ctx.fillStyle = `rgba(255, 23, 68, ${0.15 + 0.15 * redFlash})`;
      ctx.fillRect(0, 0, 960, 540);

      // Warning Strobe Banner
      ctx.fillStyle = COLOURS.redBeacon;
      ctx.fillRect(0, 170, 960, 48);
      ctx.fillStyle = '#fff';
      ctx.font = '900 24px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('⚠️ ASSISTANCE REQUIRED! UNREGISTERED WEIGHT DETECTED ⚠️', 480, 202);
    } else if (cashedOut) {
      // Verified green spotlight
      ctx.fillStyle = 'rgba(0, 230, 118, 0.12)';
      ctx.fillRect(0, 0, 960, 540);

      ctx.fillStyle = COLOURS.greenVerified;
      ctx.font = '800 20px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('ITEM VERIFIED: PLU 4011 STANDARD BANANA', 480, 200);
    }

    // 6. HUD - Title, Multiplier, Story Milestones
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Top Title & Subtitle
    ctx.fillStyle = COLOURS.textLight;
    ctx.font = '900 36px system-ui, sans-serif';
    ctx.fillText('PRODUCE CODE PANIC', 480, 68);

    ctx.fillStyle = COLOURS.textMuted;
    ctx.font = '600 15px system-ui, sans-serif';
    ctx.fillText('TYPE 4011 BEFORE THE SCALE LOCKS DOWN', 480, 98);

    // Multiplier Callout
    const multColor = crashed ? COLOURS.crashed : cashedOut ? COLOURS.greenVerified : COLOURS.screenCyan;
    const multScale = running ? 1 + tension * 0.15 : crashed ? 1.25 : 1.0;
    ctx.fillStyle = multColor;
    ctx.font = `900 ${Math.round(68 * multScale)}px ui-monospace, monospace`;
    ctx.fillText(formatX(view.currentX100), 480, 150);

    // Milestone Caption
    const currentMilestone = MILESTONES[milestone - 1];
    const caption = currentMilestone ? currentMilestone[1] : (running ? 'Scale calibrating loose produce...' : 'Place items firmly on scale');
    ctx.fillStyle = running && tension > 0.6 ? COLOURS.amberBeacon : COLOURS.textLight;
    ctx.font = '600 20px system-ui, sans-serif';
    ctx.fillText(caption, 480, 460);

    // Stake line
    const [lineText, lineCol] = stakeLine(view);
    ctx.fillStyle = lineCol;
    ctx.font = '700 22px system-ui, sans-serif';
    ctx.fillText(lineText, 480, 498);

    ctx.restore();
  }

  return { draw };
}
