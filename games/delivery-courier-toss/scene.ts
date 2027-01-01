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
  skyTop: '#1b2a47',
  skyBottom: '#43618f',
  grass: '#3b7a3e',
  path: '#c5bfb2',
  pathBorder: '#8a8275',
  porchStep: '#968e80',
  houseWall: '#d8cfbe',
  door: '#7b3127',
  mat: '#1d1d1d',
  vest: '#eaff17',
  vestStripe: '#d1e6f7',
  courierSkin: '#f8b988',
  boxBase: '#c29057',
  boxDark: '#9f7039',
  boxLight: '#deb079',
  tape: '#edd187',
  accent: '#ffcc00',
  crashed: '#ff4d6d',
  cashedOut: '#38ef7d',
  text: '#ffffff',
  muted: '#a3b8cc',
};

const MILESTONES: [x100: number, caption: string][] = [
  [120, 'First step onto slippery aggregate driveway'],
  [150, 'Chin firmly clamped on top flat carton'],
  [200, 'Dog barking behind storm door rattles courier'],
  [250, 'Slight 12-degree tilt corrected by quick hop'],
  [300, 'Smart doorbell chime plays greeting tone'],
  [500, 'Leaping over active spinning lawn sprinkler'],
  [1000, 'One-legged pivot onto front porch step'],
  [10000, 'Tower reaches terminal balance equilibrium'],
  [100000, 'Stack settles silently onto rubber welcome mat'],
  [1000000, 'Flawless delivery photo snapped without blur'],
];

const BOX_SPECS = [
  { w: 104, h: 42, label: 'SMART TV 65"' },
  { w: 92, h: 36, label: 'KETTLEBELLS 20KG' },
  { w: 98, h: 38, label: 'BLENDER PRO' },
  { w: 86, h: 34, label: 'DOG FOOD 15KG' },
  { w: 80, h: 30, label: 'CAT LITTER' },
  { w: 74, h: 32, label: 'CERAMIC BOWLS' },
  { w: 66, h: 28, label: 'AIRFRYER XL' },
  { w: 58, h: 26, label: 'FRAGILE WINE' },
];

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function stakeLine(view: SceneView): [text: string, colour: string] {
  const crashed = view.phase === 'crashed';
  if (view.cashoutX100 !== null) {
    return [`Parcel Delivered at ${formatX(view.cashoutX100)} · POD Photo Confirmed!`, COLOURS.cashedOut];
  }
  if (view.stake === null) {
    return [crashed ? 'Tower toppled into rosebush · Watching safe' : 'Watching delivery courier balance parcels', COLOURS.muted];
  }
  if (crashed) return [`Lost ${credits(view.stake)} under crushed cardboard`, COLOURS.crashed];
  return [`Delivering: ${credits(view.stake)} riding on the stack`, COLOURS.accent];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'eurodance', crash: 'slam' });

  let previousPhase: SceneView['phase'] | null = null;
  let previousCashout: number | null = null;
  let previousMilestone = 0;
  let sprinklerTick = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, _now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const cashed = view.cashoutX100 !== null;
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(view.currentX100 / 100) / 3);
    const milestoneIdx = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;

    audio.update(view.phase, tension);

    if (previousPhase !== null && running && cashed && previousCashout === null) {
      audio.cashout();
      audio.fx('camera', 0.9);
      audio.fx('cheer', 0.6);
    }
    if (crashed && previousPhase !== 'crashed') {
      audio.crash('slam', previousPhase === null || view.crashAge > 1500);
      audio.fx('whoosh', 0.8);
      audio.fx('thud', 0.9);
    }
    if (running && previousPhase === 'running') {
      if (milestoneIdx > previousMilestone) {
        audio.milestone(milestoneIdx);
        audio.fx('bell', 0.7);
      }
      sprinklerTick += 0.05 + tension * 0.1;
      if (sprinklerTick > 1) {
        sprinklerTick = 0;
        audio.fx('spray', 0.25 + 0.45 * tension);
      }
    }

    previousPhase = view.phase;
    previousCashout = view.cashoutX100;
    previousMilestone = milestoneIdx;

    const crashAgeSec = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 18 * clamp01(1 - crashAgeSec / 0.5) ** 2 : 0;
    const shakeX = Math.sin(crashAgeSec * 60) * shake;
    const shakeY = Math.cos(crashAgeSec * 45) * shake;

    ctx.save();
    ctx.translate(shakeX, shakeY);

    // Sky & House background
    const skyGrad = ctx.createLinearGradient(0, 0, 0, 320);
    skyGrad.addColorStop(0, COLOURS.skyTop);
    skyGrad.addColorStop(1, COLOURS.skyBottom);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, 960, 320);

    // House facade
    ctx.fillStyle = COLOURS.houseWall;
    ctx.fillRect(520, 40, 440, 280);
    ctx.fillStyle = '#b8ae9c';
    ctx.fillRect(500, 30, 460, 20); // Eaves
    // Porch door & frame
    ctx.fillStyle = '#4a1e18';
    ctx.fillRect(720, 110, 130, 210);
    ctx.fillStyle = COLOURS.door;
    ctx.fillRect(728, 118, 114, 198);
    // Door window & doorbell
    ctx.fillStyle = '#8ec3eb';
    ctx.fillRect(745, 135, 80, 50);
    ctx.fillStyle = running ? (Math.sin(view.elapsed * 0.01) > 0 ? '#00f2ff' : '#0055ff') : '#00ffee';
    ctx.beginPath();
    ctx.arc(710, 210, 5, 0, Math.PI * 2);
    ctx.fill();

    // Lawn & Rosebush
    ctx.fillStyle = COLOURS.grass;
    ctx.fillRect(0, 300, 960, 240);
    // Hedge / Rosebushes on right
    ctx.fillStyle = '#26572a';
    ctx.beginPath();
    ctx.arc(880, 340, 50, 0, Math.PI * 2);
    ctx.arc(930, 360, 55, 0, Math.PI * 2);
    ctx.arc(840, 365, 40, 0, Math.PI * 2);
    ctx.fill();
    // Roses
    ctx.fillStyle = '#ff2b5e';
    for (const [rx, ry] of [[860, 330], [890, 320], [920, 345], [875, 360], [840, 355]]) {
      ctx.beginPath();
      ctx.arc(rx, ry, 6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Flagstone Driveway / Path
    ctx.fillStyle = COLOURS.pathBorder;
    ctx.beginPath();
    ctx.moveTo(80, 540);
    ctx.lineTo(340, 310);
    ctx.lineTo(820, 310);
    ctx.lineTo(760, 540);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = COLOURS.path;
    ctx.beginPath();
    ctx.moveTo(95, 535);
    ctx.lineTo(345, 315);
    ctx.lineTo(810, 315);
    ctx.lineTo(745, 535);
    ctx.closePath();
    ctx.fill();

    // Porch Step & Mat
    ctx.fillStyle = COLOURS.porchStep;
    ctx.fillRect(680, 290, 190, 24);
    ctx.fillStyle = COLOURS.mat;
    ctx.fillRect(710, 300, 130, 14);
    ctx.fillStyle = '#ffbb00';
    ctx.font = '700 9px monospace';
    ctx.fillText('WELCOME', 750, 310);

    // Sprinkler Arc (activated as tension escalates)
    const sprinklerActive = running || crashed;
    const sprinklerAngle = (view.elapsed * 0.008) % Math.PI;
    ctx.fillStyle = '#111';
    ctx.fillRect(260, 350, 10, 14);
    if (sprinklerActive) {
      ctx.save();
      ctx.strokeStyle = 'rgba(160, 230, 255, 0.7)';
      ctx.lineWidth = 2.5;
      for (let s = 0; s < 4; s++) {
        const jetAngle = sprinklerAngle + s * 0.2;
        ctx.beginPath();
        ctx.moveTo(265, 350);
        const sprayX = 265 + Math.cos(jetAngle) * (110 + tension * 70);
        const sprayY = 350 - Math.sin(jetAngle) * (70 + tension * 40);
        ctx.quadraticCurveTo(265 + (sprayX - 265) * 0.5, sprayY - 20, sprayX, sprayY);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Courier Waddling & Tower Balance
    const waddleCycle = running ? Math.sin(view.elapsed * 0.012) : 0;
    const courierBaseX = cashed ? 660 : 420;
    const courierBaseY = 410;
    const legOffset = waddleCycle * 14;

    ctx.save();
    ctx.translate(courierBaseX, courierBaseY);

    if (!crashed || crashAgeSec < 0.1) {
      // Courier Legs
      ctx.fillStyle = '#22334a'; // Shorts
      ctx.fillRect(-22, -18, 18, 20);
      ctx.fillRect(4, -18, 18, 20);

      ctx.fillStyle = COLOURS.courierSkin; // Legs
      ctx.fillRect(-20, 2, 14, 28 + legOffset * 0.4);
      ctx.fillRect(6, 2, 14, 28 - legOffset * 0.4);
      // Shoes
      ctx.fillStyle = '#1c1b18';
      ctx.beginPath();
      ctx.roundRect(-24, 28 + legOffset * 0.4, 22, 12, 4);
      ctx.roundRect(4, 28 - legOffset * 0.4, 22, 12, 4);
      ctx.fill();

      // Courier Torso & High-Vis Vest
      ctx.fillStyle = COLOURS.vest;
      ctx.beginPath();
      ctx.roundRect(-24, -70, 48, 54, 8);
      ctx.fill();
      ctx.fillStyle = COLOURS.vestStripe;
      ctx.fillRect(-24, -50, 48, 10);
      ctx.fillRect(-12, -70, 8, 54);
      ctx.fillRect(4, -70, 8, 54);

      // Courier Head & Cap
      ctx.fillStyle = COLOURS.courierSkin;
      ctx.beginPath();
      ctx.arc(0, -82, 16, 0, Math.PI * 2);
      ctx.fill();
      // Cap
      ctx.fillStyle = '#1d3557';
      ctx.fillRect(-16, -96, 32, 12);
      ctx.fillRect(-6, -90, 32, 6); // Visor
      // Face: Eyes bulging under strain
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(8, -84, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#000';
      ctx.beginPath();
      ctx.arc(9 + tension * 2, -84, 2, 0, Math.PI * 2);
      ctx.fill();
      // Sweat drop
      if (tension > 0.3) {
        ctx.fillStyle = '#7dd3fc';
        ctx.beginPath();
        ctx.arc(15, -92, 3 + tension * 3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Courier Arms wrapping tower
      ctx.fillStyle = COLOURS.courierSkin;
      ctx.beginPath();
      ctx.roundRect(14, -62, 34, 12, 6);
      ctx.fill();

      // Tower of Packages
      // Tower lean / wobble increases with tension and wobbles like an inverted pendulum
      const swayRate = 4 + tension * 7;
      const baseSway = running ? Math.sin(view.elapsed * 0.001 * swayRate) * (0.04 + tension * 0.22) : (cashed ? 0 : 0.02);

      let currentBoxY = -48;
      let accumAngle = baseSway;

      ctx.save();
      ctx.translate(28, currentBoxY);

      if (cashed) {
        // Safe stack shifted onto mat
        ctx.translate(50, -4);
      }

      for (let i = 0; i < BOX_SPECS.length; i++) {
        const spec = BOX_SPECS[i]!;
        // Each higher box swings further and tilts more
        accumAngle += baseSway * 0.35;
        ctx.rotate(accumAngle * 0.18);

        ctx.fillStyle = i % 2 === 0 ? COLOURS.boxBase : COLOURS.boxLight;
        ctx.strokeStyle = COLOURS.boxDark;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(-spec.w / 2, -spec.h, spec.w, spec.h, 4);
        ctx.fill();
        ctx.stroke();

        // Packaging Tape
        ctx.fillStyle = COLOURS.tape;
        ctx.fillRect(-spec.w / 2, -spec.h + spec.h * 0.4, spec.w, 7);

        // Smile / Barcode Stamp
        ctx.strokeStyle = '#1a1a1a';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(0, -spec.h * 0.65, spec.w * 0.2, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();

        // Label on box
        ctx.fillStyle = '#222';
        ctx.font = '700 8px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(spec.label, 0, -spec.h * 0.2);

        // Next box stacks on top
        ctx.translate(0, -spec.h - 1);
      }
      ctx.restore();

      // Cashed out: Phone Camera Flash and Snap Photo
      if (cashed) {
        ctx.fillStyle = '#111';
        ctx.fillRect(45, -78, 16, 26); // Smartphone
        ctx.fillStyle = '#4ade80';
        ctx.fillRect(47, -76, 12, 22);

        // Flash burst
        ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.beginPath();
        ctx.arc(52, -72, 45, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // CRASHED AFTERMATH: Boxes tumbling everywhere into the hedge!
      const tumble = crashAgeSec * 350;
      // Stumbled courier
      ctx.fillStyle = COLOURS.vest;
      ctx.beginPath();
      ctx.roundRect(-40, -30, 48, 48, 8);
      ctx.fill();
      ctx.fillStyle = COLOURS.courierSkin;
      ctx.beginPath();
      ctx.arc(-20, -45, 16, 0, Math.PI * 2);
      ctx.fill();

      // Boxes flying in parabolic arcs
      for (let i = 0; i < BOX_SPECS.length; i++) {
        const spec = BOX_SPECS[i]!;
        const seedAngle = (i - 4) * 0.35;
        const bx = Math.sin(seedAngle) * tumble * (1 + i * 0.15);
        const by = -Math.cos(seedAngle) * tumble * 0.4 + (crashAgeSec ** 2) * 450;
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(crashAgeSec * (i % 2 === 0 ? 5 : -6));
        ctx.fillStyle = i % 2 === 0 ? COLOURS.boxBase : COLOURS.boxLight;
        ctx.beginPath();
        ctx.roundRect(-spec.w / 2, -spec.h / 2, spec.w, spec.h, 4);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Wind gust streaks
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.lineWidth = 3;
      for (let w = 0; w < 5; w++) {
        ctx.beginPath();
        const wx = -180 + w * 60 + crashAgeSec * 400;
        const wy = -150 + w * 40;
        ctx.moveTo(wx, wy);
        ctx.lineTo(wx + 80, wy - 10);
        ctx.stroke();
      }
    }
    ctx.restore();

    // HUD & Overlays
    ctx.save();
    // Delivery Tracker Header Card
    ctx.fillStyle = 'rgba(12, 19, 31, 0.85)';
    ctx.strokeStyle = '#273b5a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(30, 24, 380, 84, 12);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffcc00';
    ctx.font = '800 19px system-ui, sans-serif';
    ctx.fillText('DELIVERY COURIER TOSS', 48, 52);

    ctx.fillStyle = COLOURS.muted;
    ctx.font = '600 13px monospace';
    ctx.fillText(`STATUS: ${crashed ? 'DAMAGE REPORT FILED' : cashed ? 'POD PHOTO UPLOADED' : running ? 'BALANCING EN ROUTE' : 'AT PARCEL VAN'}`, 48, 74);
    ctx.fillText(`WOBBLE INTENSITY: ${(tension * 100).toFixed(0)}%`, 48, 92);

    // Multiplier Display
    ctx.textAlign = 'center';
    const multColor = crashed ? COLOURS.crashed : cashed ? COLOURS.cashedOut : COLOURS.accent;
    ctx.fillStyle = multColor;
    const pulse = running ? 1 + 0.05 * Math.sin(view.elapsed * 0.015) : 1;
    ctx.font = `900 ${Math.floor(74 * pulse)}px ui-monospace, monospace`;
    ctx.fillText(formatX(view.currentX100), 480, 100);

    // Milestone Caption pill
    const currentMilestone = MILESTONES[milestoneIdx - 1];
    const caption = currentMilestone ? currentMilestone[1] : (running ? 'Approaching front walk...' : 'Standby for parcel dispatch');
    ctx.fillStyle = 'rgba(17, 24, 39, 0.8)';
    ctx.beginPath();
    ctx.roundRect(160, 134, 640, 36, 18);
    ctx.fill();
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 14px system-ui, sans-serif';
    ctx.fillText(caption, 480, 157);

    // Stake / Player Line
    const [lineText, lineCol] = stakeLine(view);
    ctx.fillStyle = lineCol;
    ctx.font = '700 22px system-ui, sans-serif';
    ctx.fillText(lineText, 480, 508);
    ctx.restore();

    ctx.restore();
  }

  return { draw };
}
