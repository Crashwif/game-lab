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
  bg: '#141822',
  road: '#252934',
  curb: '#d4d8e2',
  curbRed: '#e63946',
  sidewalk: '#7a8291',
  text: '#ffffff',
  muted: '#9ba7ba',
  accent: '#ffd166',
  crashed: '#ff4d6d',
  cashedOut: '#06d6a0',
  hatchback: '#ff6b6b',
  frontCar: '#212529',
  rearCar: '#3a0ca3',
  taxi: '#ffbe0b',
  hudBg: 'rgba(12, 16, 26, 0.85)',
};

const MILESTONES: [x100: number, caption: string][] = [
  [120, 'Lines up side mirrors with front parked sedan'],
  [150, 'Cuts wheel hard right, starts reverse crawl'],
  [200, 'First impatient taxi taps horn from behind'],
  [250, 'Car sits at awkward 45-degree street angle'],
  [300, 'Bus driver behind cuts engine and crosses arms'],
  [500, 'Pedestrians stop on sidewalk to film attempt'],
  [1000, 'Sweat stings eyes, back up camera shows red line'],
  [10000, 'Seven point turn executed with millimeters left'],
  [100000, 'Entire city block honking in perfect unison'],
  [1000000, 'Spot is actually a designated tow zone anyway'],
];

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const popFont = (w: number, sz: number, pop: number) => `${w} ${sz * (1 + 0.28 * pop * pop)}px system-ui, sans-serif`;

function stakeLine(view: SceneView): [string, string] {
  const crashed = view.phase === 'crashed';
  if (view.cashoutX100 !== null) return [`Parked flush! Cashed out at ${formatX(view.cashoutX100)}`, COLOURS.cashedOut];
  if (view.stake === null) return [crashed ? 'Curb checked hard · Watching round' : 'Watching downtown traffic · No credits placed', COLOURS.muted];
  if (crashed) return [`Curb scraped! Lost ${credits(view.stake)}`, COLOURS.crashed];
  return [`Reversing into the gap · ${credits(view.stake)} on the line`, COLOURS.accent];
}

function drawCar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  bodyColor: string,
  angle: number,
  isPlayer: boolean,
  sweat: number,
  blinker: boolean,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  // Car Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 4, -h / 2 + 6, w, h, 8);
  ctx.fill();

  // Wheels
  ctx.fillStyle = '#111';
  [-w / 2 + 14, w / 2 - 16].forEach(wx => {
    ctx.fillRect(wx - 7, -h / 2 - 3, 14, 5);
    ctx.fillRect(wx - 7, h / 2 - 2, 14, 5);
  });

  // Body
  ctx.fillStyle = bodyColor;
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, 7);
  ctx.fill();
  ctx.strokeStyle = '#00000044';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Roof & Windshields
  ctx.fillStyle = '#1a2230';
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 16, -h / 2 + 5, w - 34, h - 10, 4);
  ctx.fill();

  // Glass highlights
  ctx.fillStyle = '#7dd3fc';
  ctx.fillRect(w / 2 - 24, -h / 2 + 8, 5, h - 16); // Front windshield
  ctx.fillRect(-w / 2 + 18, -h / 2 + 8, 4, h - 16); // Rear windshield

  // Side mirrors
  ctx.fillStyle = bodyColor;
  ctx.fillRect(w / 2 - 28, -h / 2 - 4, 6, 4);
  ctx.fillRect(w / 2 - 28, h / 2, 6, 4);

  // Headlights & Tail lights
  ctx.fillStyle = '#fff4a3';
  ctx.fillRect(w / 2 - 2, -h / 2 + 4, 3, 7);
  ctx.fillRect(w / 2 - 2, h / 2 - 11, 3, 7);

  // Red Tail lights / Reverse lights
  ctx.fillStyle = isPlayer ? '#ffffff' : '#e63946'; // Reverse backup lights for protagonist
  ctx.fillRect(-w / 2 - 1, -h / 2 + 5, 3, 6);
  ctx.fillRect(-w / 2 - 1, h / 2 - 11, 3, 6);

  // Blinker / Hazard flash
  if (blinker) {
    ctx.fillStyle = '#ffb703';
    ctx.beginPath();
    ctx.arc(w / 2 - 2, -h / 2 + 4, 5, 0, Math.PI * 2);
    ctx.arc(-w / 2 - 1, -h / 2 + 5, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Driver inside player car
  if (isPlayer) {
    ctx.fillStyle = '#fca311';
    ctx.beginPath();
    ctx.arc(4, 0, 7, 0, Math.PI * 2);
    ctx.fill();

    // Panicking eyes
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(2, -2, 2.5, 0, Math.PI * 2);
    ctx.arc(2, 2, 2.5, 0, Math.PI * 2);
    ctx.fill();

    // Flying sweat drops
    if (sweat > 0.1) {
      ctx.fillStyle = '#64dfdf';
      for (let i = 0; i < 3; i++) {
        const sx = -12 - i * 8;
        const sy = (i - 1) * 9 * Math.sin(sweat * 10 + i);
        ctx.beginPath();
        ctx.arc(sx, sy, 2.2 + sweat * 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  ctx.restore();
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'dnb', crash: 'thud' });

  let prevPhase: SceneView['phase'] | null = null;
  let prevCashout: number | null = null;
  let prevMilestone = 0;
  let prevTick = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, _now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const cashedOut = view.cashoutX100 !== null;

    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(view.currentX100 / 100) / 3);
    audio.update(view.phase, tension);

    const milestoneIdx = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;

    // Audio triggers
    if (prevPhase !== null && running && cashedOut && prevCashout === null) {
      audio.cashout();
      audio.fx('kaching', 0.8);
      audio.fx('door', 0.6);
    }
    if (crashed && prevPhase !== 'crashed') {
      audio.crash('thud', prevPhase === null || view.crashAge > 1500);
      audio.fx('splash', 0.9);
      audio.fx('squeak', 0.8);
    }
    if (running && prevPhase === 'running') {
      if (milestoneIdx > prevMilestone) {
        audio.milestone(milestoneIdx);
        audio.fx('airhorn', 0.5 + 0.4 * tension);
      }
      // Rapid backing up sensor beeps that speed up with tension
      const tickCycle = Math.floor(view.elapsed / Math.max(80, 420 - tension * 320));
      if (tickCycle > prevTick && !cashedOut) {
        audio.fx('beep', 0.35 + 0.55 * tension);
        prevTick = tickCycle;
      }
    }

    prevPhase = view.phase;
    prevCashout = view.cashoutX100;
    prevMilestone = milestoneIdx;

    const crashSec = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 14 * clamp01(1 - crashSec / 0.6) ** 2 : 0;

    ctx.save();
    ctx.fillStyle = COLOURS.bg;
    ctx.fillRect(0, 0, 960, 540);

    // Apply crash impact screen shake
    if (shake > 0) {
      ctx.translate(shake * Math.sin(crashSec * 65), shake * Math.cos(crashSec * 45));
    }

    // 1. Sidewalk & Downtown Bistro (Top layer, y: 0 to 142)
    ctx.fillStyle = COLOURS.sidewalk;
    ctx.fillRect(0, 0, 960, 142);
    // Sidewalk flagstone lines
    ctx.strokeStyle = '#626977';
    ctx.lineWidth = 1;
    for (let x = 0; x < 960; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 142);
      ctx.stroke();
    }

    // "LE BISTRO" Storefront Awning
    ctx.fillStyle = '#1b4332';
    ctx.fillRect(360, 0, 240, 48);
    // Striped awning
    for (let ax = 360; ax < 600; ax += 24) {
      ctx.fillStyle = '#2d6a4f';
      ctx.fillRect(ax, 0, 12, 48);
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('☕ LE BISTRO DOWNTOWN', 480, 30);

    // Granite Curb
    ctx.fillStyle = COLOURS.curb;
    ctx.fillRect(0, 142, 960, 8);
    ctx.fillStyle = COLOURS.curbRed;
    for (let cx = 0; cx < 960; cx += 50) {
      ctx.fillRect(cx, 142, 25, 8);
    }

    // Fire Hydrant at x: 320, y: 130
    ctx.fillStyle = '#d90429';
    ctx.beginPath();
    ctx.roundRect(315, 122, 16, 20, 3);
    ctx.fill();
    ctx.fillRect(311, 128, 24, 6);

    // 2. Asphalt Roadway (y: 150 to 365)
    ctx.fillStyle = COLOURS.road;
    ctx.fillRect(0, 150, 960, 215);

    // Parking Spot Target Markings
    ctx.strokeStyle = '#ffffff88';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.strokeRect(340, 154, 185, 84);
    ctx.setLineDash([]);

    // Lane divider
    ctx.strokeStyle = '#f1c40f88';
    ctx.lineWidth = 3;
    ctx.setLineDash([24, 16]);
    ctx.beginPath();
    ctx.moveTo(0, 248);
    ctx.lineTo(960, 248);
    ctx.stroke();
    ctx.setLineDash([]);

    // 3. Parked Vehicles (Sedans defining the gap)
    // Front luxury sedan
    drawCar(ctx, 600, 196, 110, 56, COLOURS.frontCar, 0, false, 0, false);
    // Rear luxury sedan
    drawCar(ctx, 240, 196, 105, 56, COLOURS.rearCar, 0, false, 0, false);

    // 4. Protagonist Hatchback Maneuvering
    // Calculate reverse angle and wobble from tension and elapsed
    const blinkerOn = Math.floor(view.elapsed / 250) % 2 === 0;
    let carX = 540;
    let carY = 285;
    let carAngle = 0;

    if (cashedOut) {
      // Flawlessly parked flush against the curb!
      carX = 432;
      carY = 196;
      carAngle = 0;
    } else if (crashed) {
      // Smashed into the fire hydrant & curb
      carX = 338;
      carY = 180;
      carAngle = 0.65;
    } else if (running) {
      // Reverse crawl: car angles in and wobbles back and forth
      const reverseProg = clamp01(tension * 1.3);
      const multiPointTurn = Math.sin(view.elapsed * 0.008) * (0.08 + tension * 0.2);
      carX = 540 - reverseProg * 115 + Math.cos(view.elapsed * 0.005) * (tension * 8);
      carY = 285 - reverseProg * 88;
      carAngle = -reverseProg * 0.65 + multiPointTurn;
    } else {
      // Waiting/Betting: idling in lane with hazard blinker
      carX = 550;
      carY = 288;
      carAngle = 0;
    }

    drawCar(ctx, carX, carY, 82, 50, COLOURS.hatchback, carAngle, true, tension, blinkerOn);

    // If Cashed Out: Driver happily walking into bistro!
    if (cashedOut) {
      const walkProgress = clamp01((view.elapsed - (view.crashAge > 0 ? view.crashAge : 0)) / 1200);
      const walkY = 170 - walkProgress * 90;
      ctx.fillStyle = '#ffb703';
      ctx.beginPath();
      ctx.arc(440, Math.max(50, walkY), 8, 0, Math.PI * 2);
      ctx.fill();
      // Wave hand
      ctx.strokeStyle = '#ffb703';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(440, Math.max(50, walkY));
      ctx.lineTo(454, Math.max(38, walkY - 12));
      ctx.stroke();

      // "CLEAN PARK" badge
      ctx.fillStyle = COLOURS.cashedOut;
      ctx.font = '800 20px system-ui, sans-serif';
      ctx.fillText('✨ PERFECT SLOT-IN! ENGINE CUT ✨', 440, 110);
    }

    // If Crashed: Hydrant geyser & wheel scrape sparks!
    if (crashed) {
      const burstAge = clamp01(crashSec / 1.5);
      // High pressure water geyser from hydrant
      ctx.save();
      ctx.fillStyle = 'rgba(77, 208, 225, 0.75)';
      for (let p = 0; p < 12; p++) {
        const hRad = 20 + p * 8;
        const gX = 320 + Math.sin(p + crashSec * 25) * 20;
        const gY = 120 - p * 14 - Math.sin(crashSec * 30) * 10;
        ctx.beginPath();
        ctx.arc(gX, gY, hRad * 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
      // Screech sparks
      ctx.fillStyle = '#ffe066';
      for (let s = 0; s < 8; s++) {
        ctx.fillRect(340 + Math.random() * 20, 150 + Math.random() * 10, 4, 4);
      }
      ctx.restore();
    }

    // 5. Traffic Queue Behind Protagonist (Taxis, Trucks honking)
    // Impatient Yellow Cab right on bumper!
    const taxiHonk = running && Math.sin(view.elapsed * 0.02) > 0.4;
    drawCar(ctx, 140, 290, 100, 54, COLOURS.taxi, 0, false, 0, taxiHonk);
    // Taxi roof sign
    ctx.fillStyle = '#fff';
    ctx.fillRect(135, 276, 20, 6);

    // High beam headlights shining into hatchback
    if (running && (taxiHonk || tension > 0.4)) {
      ctx.fillStyle = 'rgba(255, 255, 200, 0.18)';
      ctx.beginPath();
      ctx.moveTo(190, 275);
      ctx.lineTo(450, 240);
      ctx.lineTo(450, 340);
      ctx.lineTo(190, 305);
      ctx.fill();

      // Honk speech bubble
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(160, 225, 84, 28, 6);
      ctx.fill();
      ctx.fillStyle = '#d90429';
      ctx.font = '800 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(tension > 0.6 ? 'HONK!! MOVE!' : 'BEEP BEEP!', 202, 244);
    }

    // Bus / Delivery Truck bumper peeking from left
    ctx.fillStyle = '#3a86ff';
    ctx.fillRect(-20, 260, 90, 68);
    ctx.fillStyle = '#fff';
    ctx.font = '700 11px system-ui, sans-serif';
    ctx.fillText('CITY BUS', 25, 298);

    // 6. Lower HUD & Backup Camera Proximity Sensor (y: 365 to 540)
    ctx.fillStyle = COLOURS.hudBg;
    ctx.fillRect(0, 365, 960, 175);
    ctx.strokeStyle = '#2b3548';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 365);
    ctx.lineTo(960, 365);
    ctx.stroke();

    // Backup Camera Radar / Sensor Graphic
    const sensorColor = tension > 0.75 ? '#ff4d6d' : tension > 0.4 ? '#ffd166' : '#06d6a0';
    ctx.strokeStyle = sensorColor;
    ctx.lineWidth = 4;
    const barCount = 6;
    const activeBars = Math.floor(tension * barCount) + 1;
    for (let b = 0; b < barCount; b++) {
      ctx.strokeStyle = b < activeBars ? sensorColor : '#334155';
      const rad = 25 + b * 11;
      ctx.beginPath();
      ctx.arc(140, 452, rad, -Math.PI * 0.4, Math.PI * 0.4);
      ctx.stroke();
    }
    ctx.fillStyle = sensorColor;
    ctx.font = '700 12px monospace';
    ctx.textAlign = 'center';
    const distCm = Math.max(1, Math.round((1 - tension) * 95));
    ctx.fillText(`SENSOR: ${distCm} cm`, 140, 520);

    // Game Title & Status
    ctx.textAlign = 'left';
    ctx.fillStyle = COLOURS.muted;
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.fillText('PARALLEL PARK PANIC · DOWNTOWN GRIDLOCK', 230, 395);

    // Multiplier Display
    const pop = (x100: number) => (running ? clamp01(1 - Math.log(view.currentX100 / x100) / 0.05) : 0);
    const punch = crashed ? (1 - clamp01((crashSec - 0.1) / 0.25)) ** 2 : 0;
    ctx.fillStyle = crashed ? COLOURS.crashed : cashedOut ? COLOURS.cashedOut : COLOURS.text;
    ctx.font = `800 ${68 * (1 + 0.15 * punch)}px ui-monospace, monospace`;
    ctx.fillText(formatX(view.currentX100), 230, 460);

    // Milestone text
    const passed = running ? MILESTONES[milestoneIdx - 1] : undefined;
    const caption = passed?.[1] ?? (running ? 'Wiggling into the tight gap...' : 'Get ready for downtown parking');
    ctx.fillStyle = COLOURS.accent;
    ctx.font = popFont(600, 18, pop(passed?.[0] ?? 100));
    ctx.fillText(`📢 ${caption}`, 230, 492);

    // Stake line
    const [stkText, stkCol] = stakeLine(view);
    ctx.fillStyle = stkCol;
    ctx.font = '600 16px system-ui, sans-serif';
    ctx.fillText(stkText, 230, 522);

    // Traffic Riot Escalation Gauge on Right side
    ctx.textAlign = 'right';
    ctx.fillStyle = COLOURS.muted;
    ctx.font = '700 12px system-ui, sans-serif';
    ctx.fillText('ROAD RAGE METER', 920, 395);

    ctx.fillStyle = '#1e2636';
    ctx.fillRect(720, 408, 200, 14);
    const rageGrad = ctx.createLinearGradient(720, 0, 920, 0);
    rageGrad.addColorStop(0, '#ffd166');
    rageGrad.addColorStop(1, '#ff4d6d');
    ctx.fillStyle = rageGrad;
    ctx.fillRect(720, 408, 200 * (0.1 + 0.9 * tension), 14);
    ctx.strokeStyle = '#3a475f';
    ctx.strokeRect(720, 408, 200, 14);

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.fillText(tension > 0.8 ? '🔥 CITY RIOT COMMENCING' : tension > 0.4 ? '⚠️ HORNS BLAZING' : 'CALM HONKING', 920, 442);

    ctx.restore();
  }

  return { draw };
}
