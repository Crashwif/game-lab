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

const TITLE = 'WING STOWAWAY';
const SUBTITLE = 'CLING TO THE TURBINE · VICE CITY AIRSPACE';

const COLOURS = {
  skyTop: '#0b0424',
  skyMid: '#2e0854',
  skyNeon: '#ff2a85',
  wingMetal: '#cbd5e1',
  wingShade: '#64748b',
  turbineDark: '#1e293b',
  turbineGlow: '#00f0ff',
  tapeSilver: '#e2e8f0',
  shirtOrange: '#ff6b35',
  shortsCyan: '#00e5ff',
  skinTan: '#e0a96d',
  accent: '#00f5ff',
  crashed: '#ff3366',
  cashedOut: '#39ff14',
  text: '#ffffff',
  muted: '#c4b5fd',
};

const MILESTONES: [x100: number, caption: string][] = [
  [120, 'Stowaway clings to wing flap'],
  [150, 'Hawaiian shirt flutters wild'],
  [200, 'Storm clouds swallow fuselage'],
  [250, 'Losing grip on wing rivet'],
  [300, 'Duct tape begins peeling'],
  [500, 'Jet enters supersonic climb'],
  [1000, 'Frostbite covers swim trunks'],
  [10000, 'Wing breaks troposphere'],
  [100000, 'Riding satellite slipstream'],
  [1000000, 'Transcends into celestial airspace'],
];

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const popFont = (weight: number, size: number, pop: number) =>
  `${weight} ${size * (1 + 0.28 * pop * pop)}px system-ui, -apple-system, sans-serif`;

function stakeLine(view: SceneView): [text: string, colour: string] {
  const crashed = view.phase === 'crashed';
  if (view.cashoutX100 !== null) {
    return [`Ejected safe at ${formatX(view.cashoutX100)} · Chute open to penthouse hot tub!`, COLOURS.cashedOut];
  }
  if (view.stake === null) {
    return [crashed ? 'Rivet snapped · Spectating only' : 'Standing by in tarmac lounge · No stake active', COLOURS.muted];
  }
  if (crashed) return [`Gale winds tore off your ${credits(view.stake)}!`, COLOURS.crashed];
  return [`White-knuckle grip: ${credits(view.stake)} riding on the wing`, COLOURS.accent];
}

interface CloudParticle {
  x: number;
  y: number;
  r: number;
  speed: number;
  alpha: number;
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'synthwave', crash: 'trombone' });

  let previousPhase: SceneView['phase'] | null = null;
  let previousCashout: number | null = null;
  let previousMilestone = 0;
  let windTick = 0;

  // Background neon cloud drift
  const clouds: CloudParticle[] = Array.from({ length: 18 }, (_, i) => ({
    x: (i * 60) % 960,
    y: 80 + (i * 27) % 260,
    r: 30 + ((i * 19) % 55),
    speed: 3 + ((i * 7) % 8),
    alpha: 0.15 + ((i * 5) % 30) / 100,
  }));

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, _now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const cashedOut = view.cashoutX100 !== null;
    const tension = clamp01(1 - 100 / view.currentX100);
    const altitude = clamp01(Math.log10(view.currentX100 / 100) / 3.5);

    audio.update(view.phase, tension);
    const milestoneCount = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;

    if (previousPhase !== null && running && cashedOut && previousCashout === null) {
      audio.cashout();
      audio.fx('whoosh', 0.8);
      audio.fx('cheer', 0.7);
    }
    if (crashed && previousPhase !== 'crashed') {
      audio.crash('trombone', previousPhase === null || view.crashAge > 1200);
      audio.fx('boom', 0.9);
      audio.fx('scream', 0.8);
    }
    if (running && previousPhase === 'running') {
      if (milestoneCount > previousMilestone) audio.milestone(milestoneCount);
      windTick += 1;
      if (windTick % 22 === 0 && !cashedOut) {
        audio.fx('whoosh', 0.3 + 0.5 * tension);
      }
    }

    previousPhase = view.phase;
    previousCashout = view.cashoutX100;
    previousMilestone = milestoneCount;

    const crashAgeSec = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 14 * clamp01(1 - crashAgeSec / 0.6) : (running ? tension * 3.5 : 0);
    const shakeX = shake * Math.sin(view.elapsed * 0.08);
    const shakeY = shake * Math.cos(view.elapsed * 0.11);

    ctx.save();
    ctx.translate(shakeX, shakeY);

    // 1. SKY GRADIENT (Escalates from Vice City pink/purple sunset to space void)
    const skyGrad = ctx.createLinearGradient(0, 0, 0, 540);
    if (altitude < 0.6) {
      skyGrad.addColorStop(0, COLOURS.skyTop);
      skyGrad.addColorStop(0.5, COLOURS.skyMid);
      skyGrad.addColorStop(1, COLOURS.skyNeon);
    } else {
      skyGrad.addColorStop(0, '#000008');
      skyGrad.addColorStop(0.7, '#120428');
      skyGrad.addColorStop(1, '#3b0764');
    }
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, 960, 540);

    // Stars at high altitude
    if (altitude > 0.3) {
      ctx.fillStyle = '#ffffff';
      const starAlpha = clamp01((altitude - 0.3) / 0.5);
      ctx.globalAlpha = starAlpha;
      for (let s = 0; s < 35; s++) {
        const sx = (s * 89 + (s % 3) * 11) % 960;
        const sy = (s * 47) % 240;
        ctx.fillRect(sx, sy, (s % 2) + 1, (s % 2) + 1);
      }
      ctx.globalAlpha = 1;
    }

    // Vice City grid / clouds streaming backwards
    const windSpeed = running ? (12 + tension * 45) : 3;
    for (const c of clouds) {
      c.x -= c.speed * (windSpeed / 12);
      if (c.x < -100) c.x = 1040;
      ctx.fillStyle = altitude > 0.5 ? '#4c1d95' : '#ff007f';
      ctx.globalAlpha = c.alpha * (0.6 + tension * 0.4);
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Supersonic Mach lines
    if (running && tension > 0.25) {
      ctx.strokeStyle = '#00f5ff';
      ctx.lineWidth = 1.8;
      for (let l = 0; l < 8; l++) {
        const lx = ((view.elapsed * (0.8 + l * 0.2)) % 960);
        const ly = 120 + l * 40 + Math.sin(l * 9) * 20;
        ctx.globalAlpha = clamp01(tension * 0.8);
        ctx.beginPath();
        ctx.moveTo(960 - lx, ly);
        ctx.lineTo(960 - lx - 90 - tension * 120, ly + (l - 4) * 4);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    // 2. JET WING & TURBINE
    const wingY = 320 + Math.sin(view.elapsed * 0.005) * (running ? 6 : 2);
    // Huge metallic swept wing
    ctx.save();
    ctx.translate(0, wingY);

    // Jet engine pod
    const jetThrust = Math.sin(view.elapsed * 0.04) * 2;
    const podGrad = ctx.createLinearGradient(160, 40, 400, 140);
    podGrad.addColorStop(0, COLOURS.turbineDark);
    podGrad.addColorStop(0.5, '#334155');
    podGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = podGrad;
    ctx.beginPath();
    ctx.ellipse(280 + jetThrust, 90, 110, 52, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Turbine intake spinning glow
    const intakeGrad = ctx.createRadialGradient(180, 90, 5, 180, 90, 48);
    intakeGrad.addColorStop(0, '#ffffff');
    intakeGrad.addColorStop(0.4, COLOURS.turbineGlow);
    intakeGrad.addColorStop(1, '#020617');
    ctx.fillStyle = intakeGrad;
    ctx.beginPath();
    ctx.ellipse(180, 90, 24, 46, 0, 0, Math.PI * 2);
    ctx.fill();

    // Jet wing surface
    const wingGrad = ctx.createLinearGradient(0, -60, 960, 80);
    wingGrad.addColorStop(0, COLOURS.wingMetal);
    wingGrad.addColorStop(0.6, COLOURS.wingShade);
    wingGrad.addColorStop(1, '#475569');
    ctx.fillStyle = wingGrad;
    ctx.beginPath();
    ctx.moveTo(0, 40);
    ctx.lineTo(960, -40);
    ctx.lineTo(960, 140);
    ctx.lineTo(0, 180);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Rivet line along wing
    ctx.fillStyle = '#1e293b';
    for (let r = 80; r < 920; r += 50) {
      ctx.beginPath();
      ctx.arc(r, 45 - (r * 0.08), 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Duct tape patches
    ctx.fillStyle = COLOURS.tapeSilver;
    ctx.fillRect(440, 20, 45, 14);
    ctx.fillRect(490, 28, 40, 12);
    // Flapping tape peel
    if (running && tension > 0.4) {
      const peelW = Math.sin(view.elapsed * 0.06) * 12;
      ctx.fillRect(475, 12, 10 + peelW, 8);
    }

    // 3. PROTAGONIST: Guy in Hawaiian Shirt clinging for dear life
    const guyX = 460;
    const guyY = 25;
    const wildFlutter = Math.sin(view.elapsed * 0.05) * (running ? (6 + tension * 12) : 2);
    const bodyAngle = crashed ? Math.min(Math.PI, crashAgeSec * 14) : (tension * 0.28 + wildFlutter * 0.02);

    ctx.save();
    ctx.translate(guyX, guyY);
    ctx.rotate(bodyAngle);

    if (crashed) {
      // Flung backwards off the wing
      const flingDist = crashAgeSec * 750;
      ctx.translate(-flingDist * 0.8, -flingDist * 0.6);
      ctx.rotate(crashAgeSec * 10);
    }

    // Hands gripped on rivet
    ctx.fillStyle = COLOURS.skinTan;
    ctx.beginPath();
    ctx.arc(-22, -6, 7, 0, Math.PI * 2);
    ctx.arc(18, -6, 7, 0, Math.PI * 2);
    ctx.fill();

    // Arms
    ctx.strokeStyle = COLOURS.skinTan;
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-22, -6);
    ctx.lineTo(-12, 18);
    ctx.moveTo(18, -6);
    ctx.lineTo(8, 18);
    ctx.stroke();

    // Torso: Hawaiian shirt
    ctx.fillStyle = COLOURS.shirtOrange;
    ctx.fillRect(-18, 16, 36, 42);
    // Hawaiian hibiscus dots
    ctx.fillStyle = '#fde047';
    ctx.fillRect(-10, 24, 6, 6);
    ctx.fillRect(6, 34, 6, 6);
    ctx.fillRect(-8, 44, 7, 5);

    // Board shorts
    ctx.fillStyle = COLOURS.shortsCyan;
    ctx.fillRect(-17, 58, 34, 24);

    // Legs fluttering in the gale
    ctx.strokeStyle = COLOURS.skinTan;
    ctx.lineWidth = 7;
    const legWiggle = Math.sin(view.elapsed * 0.06) * (running ? (10 + tension * 18) : 3);
    ctx.beginPath();
    ctx.moveTo(-10, 82);
    ctx.lineTo(-16 + legWiggle, 115);
    ctx.moveTo(10, 82);
    ctx.lineTo(16 - legWiggle, 115);
    ctx.stroke();

    // Head
    ctx.fillStyle = COLOURS.skinTan;
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    ctx.fill();

    // Sunglasses
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-12, -4, 10, 7);
    ctx.fillRect(2, -4, 10, 7);
    ctx.fillStyle = '#00f5ff';
    ctx.fillRect(-10, -2, 6, 2);
    ctx.fillRect(4, -2, 6, 2);

    // Disheveled wind-blown hair
    ctx.fillStyle = '#78350f';
    ctx.beginPath();
    ctx.arc(0, -10, 13, Math.PI, 0);
    ctx.fill();

    // Mouth: smiling when safe, screaming in fear under tension
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    if (tension > 0.3 || crashed) {
      ctx.arc(0, 9, 5, 0, Math.PI);
    } else {
      ctx.arc(0, 6, 4, 0, Math.PI);
    }
    ctx.stroke();

    // Chute deployed celebration if cashed out
    if (cashedOut && !crashed) {
      ctx.save();
      ctx.translate(0, -90);
      // Parachute canopy
      const chuteGrad = ctx.createLinearGradient(-60, 0, 60, 0);
      chuteGrad.addColorStop(0, '#ff0055');
      chuteGrad.addColorStop(0.5, '#ffe600');
      chuteGrad.addColorStop(1, '#00f5ff');
      ctx.fillStyle = chuteGrad;
      ctx.beginPath();
      ctx.arc(0, 0, 65, Math.PI, 0);
      ctx.fill();
      // Chute lines
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-60, 0);
      ctx.lineTo(0, 80);
      ctx.moveTo(60, 0);
      ctx.lineTo(0, 80);
      ctx.moveTo(0, -50);
      ctx.lineTo(0, 80);
      ctx.stroke();
      // Piña colada in hand
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(24, 75, 10, 16);
      ctx.fillStyle = '#ec4899';
      ctx.fillRect(27, 68, 12, 3);
      ctx.restore();
    }

    ctx.restore(); // protagonist
    ctx.restore(); // wing

    // 4. CRASH BURST OVERLAY
    if (crashed) {
      const flash = clamp01(1 - crashAgeSec / 0.5);
      if (flash > 0) {
        ctx.fillStyle = `rgba(255, 51, 102, ${flash * 0.45})`;
        ctx.fillRect(0, 0, 960, 540);
      }
    }

    // 5. HUD READOUTS
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Title & Subtitle
    ctx.fillStyle = COLOURS.text;
    ctx.font = '800 28px system-ui, sans-serif';
    ctx.fillText(TITLE, 480, 44);

    ctx.fillStyle = COLOURS.muted;
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.fillText(SUBTITLE, 480, 72);

    // Multiplier readout
    const multiColour = crashed ? COLOURS.crashed : (cashedOut ? COLOURS.cashedOut : COLOURS.accent);
    const popScale = running ? clamp01(1 - Math.log(view.currentX100 / (MILESTONES[milestoneCount - 1]?.[0] ?? 100)) / 0.06) : 0;
    ctx.fillStyle = multiColour;
    ctx.font = popFont(800, 84, popScale);
    ctx.fillText(formatX(view.currentX100), 480, 142);

    // Altitude Milestone Bar
    const activeMilestone = running ? MILESTONES[milestoneCount - 1] : undefined;
    const milestoneText = activeMilestone ? activeMilestone[1] : (crashed ? 'TURBINE GALE DETONATION' : 'AWAITING TAKEOFF');
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 19px system-ui, sans-serif';
    ctx.fillText(milestoneText, 480, 204);

    // Bottom Stake Status Banner
    const [line, colour] = stakeLine(view);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
    ctx.fillRect(160, 486, 640, 38);
    ctx.strokeStyle = colour;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(160, 486, 640, 38);

    ctx.fillStyle = colour;
    ctx.font = '700 16px system-ui, sans-serif';
    ctx.fillText(line, 480, 505);

    ctx.restore();
  }

  return { draw };
}
