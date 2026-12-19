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
  feltGreen: '#0a3d24',
  feltDark: '#052214',
  gold: '#fcd34d',
  goldBright: '#fef08a',
  crimson: '#dc2626',
  cyanGlow: '#38bdf8',
  amberAlert: '#f59e0b',
  terminalBody: '#1e293b',
  textLight: '#f8fafc',
  textMuted: '#94a3b8',
  cashoutGreen: '#4ade80',
};

const MILESTONES: [x100: number, caption: string][] = [
  [120, 'Terminal predicts red 7 on first bounce'],
  [150, 'Croupier checks the ball for microchips'],
  [200, 'Pit boss wipes forehead with a napkin'],
  [250, 'Eye-in-the-sky cameras zoom onto screen'],
  [300, 'Crowd begins cheering on every cycle'],
  [500, 'Floor manager calls the state gaming board'],
  [1000, 'Holographic telemetry predicts next 10 numbers'],
  [10000, 'Casino treasury starts sweating pure cold sweat'],
  [100000, 'Vegas strip power flickers in sync with spins'],
  [1000000, 'Casino ownership deeds print from the terminal'],
];

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function stakeLine(view: SceneView): [string, string] {
  if (view.cashoutX100 !== null) {
    return [`ESCAPED WITH PLAQUES AT ${formatX(view.cashoutX100)}`, COLOURS.cashoutGreen];
  }
  if (view.phase === 'crashed') {
    return [view.stake !== null ? `Security confiscated ${credits(view.stake)}` : 'Security swarmed the table', COLOURS.crimson];
  }
  if (view.stake === null) return ['Observing the high-roller wheel · Place bet', COLOURS.textMuted];
  return [`AI Rig calibrated · ${credits(view.stake)} on the layout`, COLOURS.gold];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'casino', crash: 'slam' });

  let previousPhase: SceneView['phase'] | null = null;
  let previousCashout: number | null = null;
  let previousMilestone = 0;
  let previousTickSpin = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const cashed = view.cashoutX100 !== null;
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(view.currentX100 / 100) / 3);

    audio.update(view.phase, tension);
    const milestoneCount = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;

    // Wheel spin math
    const spinSpeed = running ? (1.5 + tension * 4.5 + depth * 2.0) : crashed ? 0.2 : 0.8;
    const wheelAngle = (view.elapsed * 0.003 * spinSpeed) % (Math.PI * 2);
    const tickIndex = Math.floor(wheelAngle / (Math.PI / 8));

    if (previousPhase !== null && running && cashed && previousCashout === null) {
      audio.cashout();
      audio.fx('kaching', 0.85);
    }
    if (crashed && previousPhase !== 'crashed') {
      audio.crash('slam', previousPhase === null || view.crashAge > 1500);
      audio.fx('punch', 0.9);
    }
    if (running && previousPhase === 'running') {
      if (milestoneCount > previousMilestone) audio.milestone(milestoneCount);
      if (tickIndex !== previousTickSpin && !cashed) {
        audio.fx('tick', 0.35 + tension * 0.4);
      }
    }
    previousPhase = view.phase;
    previousCashout = view.cashoutX100;
    previousMilestone = milestoneCount;
    previousTickSpin = tickIndex;

    const crashAgeSec = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 18 * clamp01(1 - crashAgeSec / 0.5) ** 2 : 0;

    ctx.save();
    ctx.translate(shake * Math.sin(crashAgeSec * 85), shake * Math.cos(crashAgeSec * 60));

    // Casino Velvet Background & Felt Table Gradient
    const bgGrad = ctx.createRadialGradient(480, 260, 50, 480, 270, 550);
    bgGrad.addColorStop(0, COLOURS.feltGreen);
    bgGrad.addColorStop(0.7, COLOURS.feltDark);
    bgGrad.addColorStop(1, '#020d07');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 960, 540);

    // High Roller Room Gold Trimming and VIP Curtains
    ctx.strokeStyle = 'rgba(252, 211, 77, 0.18)';
    ctx.lineWidth = 4;
    ctx.strokeRect(16, 16, 928, 508);
    ctx.strokeRect(24, 24, 912, 492);

    // Chandelier glow / casino overhead lights
    const glowT = (Math.sin(now * 0.004) + 1) * 0.5;
    const ceilGlow = ctx.createLinearGradient(480, 0, 480, 180);
    ceilGlow.addColorStop(0, `rgba(254, 240, 138, ${0.12 + 0.08 * glowT})`);
    ceilGlow.addColorStop(1, 'transparent');
    ctx.fillStyle = ceilGlow;
    ctx.fillRect(0, 0, 960, 200);

    // Ambient Casino Chip Racks & Felt Table markings
    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    for (let i = 0; i < 6; i++) {
      ctx.fillRect(360 + i * 40, 360, 32, 70);
      ctx.strokeRect(360 + i * 40, 360, 32, 70);
    }

    // Roulette Wheel Setup (Center-Right: 640, 310)
    const wheelX = 640;
    const wheelY = 300;
    const wheelR = 140;

    // Outer Mahogany Wood Rim
    ctx.beginPath();
    ctx.arc(wheelX, wheelY, wheelR + 24, 0, Math.PI * 2);
    ctx.fillStyle = '#3b1808';
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = COLOURS.gold;
    ctx.stroke();

    // Wheel Track
    ctx.beginPath();
    ctx.arc(wheelX, wheelY, wheelR, 0, Math.PI * 2);
    ctx.fillStyle = '#0f172a';
    ctx.fill();

    // Roulette Slots (Alternating Red, Black, Green)
    const totalPockets = 16;
    for (let i = 0; i < totalPockets; i++) {
      const startA = wheelAngle + (i * Math.PI * 2) / totalPockets;
      const endA = startA + (Math.PI * 2) / totalPockets;
      ctx.beginPath();
      ctx.moveTo(wheelX, wheelY);
      ctx.arc(wheelX, wheelY, wheelR - 6, startA, endA);
      ctx.closePath();
      if (i === 0) ctx.fillStyle = '#16a34a'; // 0 Green
      else ctx.fillStyle = i % 2 === 0 ? COLOURS.crimson : '#1e1e1e';
      ctx.fill();
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // Wheel Spindle & Center Brass Cone
    const spindle = ctx.createRadialGradient(wheelX, wheelY, 5, wheelX, wheelY, 45);
    spindle.addColorStop(0, '#fef08a');
    spindle.addColorStop(0.5, '#ca8a04');
    spindle.addColorStop(1, '#78350f');
    ctx.beginPath();
    ctx.arc(wheelX, wheelY, 40, 0, Math.PI * 2);
    ctx.fillStyle = spindle;
    ctx.fill();

    // Spindle cross bars
    ctx.save();
    ctx.translate(wheelX, wheelY);
    ctx.rotate(-wheelAngle * 1.5);
    ctx.strokeStyle = COLOURS.goldBright;
    ctx.lineWidth = 4;
    for (let a = 0; a < 4; a++) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(38, 0);
      ctx.stroke();
    }
    ctx.restore();

    // Roulette Ball (Ivory, orbits in counter-rotation)
    const ballOrbitR = wheelR - 18;
    const ballAngle = -(wheelAngle * 2.6);
    const ballX = wheelX + Math.cos(ballAngle) * ballOrbitR;
    const ballY = wheelY + Math.sin(ballAngle) * ballOrbitR;

    ctx.shadowColor = '#ffffff';
    ctx.shadowBlur = running ? 10 + tension * 15 : 4;
    ctx.beginPath();
    ctx.arc(ballX, ballY, 7, 0, Math.PI * 2);
    ctx.fillStyle = '#f8fafc';
    ctx.fill();
    ctx.shadowBlur = 0;

    // AI Rig Protagonist (Center-Left: 250, 310)
    const rigX = 250;
    const rigY = 320;
    const rigBob = running ? Math.sin(view.elapsed * 0.007) * 4 : 0;

    ctx.save();
    ctx.translate(rigX, rigY + rigBob);

    if (crashed) {
      // Rig knocked sideways
      const knock = clamp01(crashAgeSec * 3);
      ctx.rotate(knock * 0.45);
      ctx.translate(knock * 25, knock * 15);
    }

    // Terminal Pedestal
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-50, 60, 100, 30);

    // Server Tower Body
    ctx.fillStyle = COLOURS.terminalBody;
    ctx.strokeStyle = COLOURS.gold;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-42, -90, 84, 150, 12);
    ctx.fill();
    ctx.stroke();

    // Glowing Terminal Monitor Face
    const screenGrad = ctx.createLinearGradient(0, -80, 0, -10);
    screenGrad.addColorStop(0, '#042f2e');
    screenGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = screenGrad;
    ctx.fillRect(-34, -80, 68, 68);
    ctx.strokeStyle = COLOURS.cyanGlow;
    ctx.lineWidth = 2;
    ctx.strokeRect(-34, -80, 68, 68);

    // Digital Screen Eye / Telemetry Scan Line
    const scanY = -76 + ((now * 0.08) % 60);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.4)';
    ctx.fillRect(-32, scanY, 64, 4);

    // Sunglasses on the terminal (Viral Protagonist)
    ctx.fillStyle = '#020617';
    ctx.beginPath();
    ctx.roundRect(-30, -56, 26, 15, 3);
    ctx.roundRect(4, -56, 26, 15, 3);
    ctx.fill();
    ctx.strokeStyle = COLOURS.gold;
    ctx.lineWidth = 2;
    ctx.stroke();
    // Sunglasses bridge
    ctx.beginPath();
    ctx.moveTo(-4, -50);
    ctx.lineTo(4, -50);
    ctx.stroke();
    // Sunglasses Glint
    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.fillRect(-24, -54, 8, 3);
    ctx.fillRect(10, -54, 8, 3);

    // Server blinking LED bays
    for (let r = 0; r < 3; r++) {
      const ledOn = Math.sin(now * 0.01 + r * 1.5) > 0;
      ctx.fillStyle = ledOn ? (r === 1 ? COLOURS.gold : COLOURS.cyanGlow) : '#334155';
      ctx.beginPath();
      ctx.arc(-26 + r * 26, 20, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Robotic scooper arm holding chip plaques
    ctx.fillStyle = '#64748b';
    ctx.fillRect(38, -30, 28, 12);
    ctx.fillRect(60, -38, 12, 35);
    // Gold chip rack in claw
    ctx.fillStyle = COLOURS.gold;
    ctx.fillRect(68, -44, 20, 14);
    ctx.fillStyle = COLOURS.crimson;
    ctx.fillRect(68, -28, 20, 14);

    ctx.restore();

    // Holographic Telemetry Arc linking Rig to the Wheel
    if (running && !crashed) {
      ctx.save();
      ctx.strokeStyle = COLOURS.cyanGlow;
      ctx.lineWidth = 2 + tension * 3;
      ctx.shadowColor = COLOURS.cyanGlow;
      ctx.shadowBlur = 12;
      ctx.setLineDash([8, 6]);
      ctx.lineDashOffset = -now * 0.05;

      ctx.beginPath();
      ctx.moveTo(rigX + 40, rigY - 45);
      ctx.quadraticCurveTo(450, 160 - tension * 40, ballX, ballY);
      ctx.stroke();
      ctx.restore();

      // Holographic Target Lock on wheel
      ctx.strokeStyle = COLOURS.goldBright;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ballX, ballY, 16 + Math.sin(now * 0.015) * 4, 0, Math.PI * 2);
      ctx.stroke();

      // Predicted Target HUD pill
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.strokeStyle = COLOURS.cyanGlow;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(ballX - 44, ballY - 42, 88, 22, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = COLOURS.goldBright;
      ctx.font = '700 11px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`LOCKED: #${(7 + Math.floor(view.elapsed / 2500) % 36)}`, ballX, ballY - 27);
    }

    // Background Pit Boss Escaping / Sweating
    const bossX = 840;
    const bossY = 240;
    ctx.save();
    // Pit boss silhouette / tuxedo
    ctx.fillStyle = '#1e1b4b';
    ctx.beginPath();
    ctx.arc(bossX, bossY - 32, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(bossX - 22, bossY - 14, 44, 60);
    // White shirt and bow tie
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(bossX, bossY - 10);
    ctx.lineTo(bossX - 10, bossY + 12);
    ctx.lineTo(bossX + 10, bossY + 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = COLOURS.crimson;
    ctx.fillRect(bossX - 6, bossY - 8, 12, 5);

    // Boss sweating napkin / radio
    if (tension > 0.25 && !crashed) {
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(bossX - 28, bossY - 26, 12, 12); // Napkin wiping forehead
      // Sweat drop
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(bossX - 18, bossY - 36 + ((now * 0.05) % 15), 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // CRASHED STATE: Security Guard Tackle & Scattered Dice/Chips
    if (crashed) {
      const tackleIn = clamp01(crashAgeSec / 0.35);
      const guardX = rigX + 90 - (1 - tackleIn) * 160;
      const guardY = rigY - 10;

      // Burly Security Guard in suit tackling server
      ctx.save();
      ctx.fillStyle = '#090d16';
      ctx.beginPath();
      ctx.arc(guardX, guardY - 45, 22, 0, Math.PI * 2); // Head
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(guardX - 35, guardY - 22, 70, 75, 10); // Broad torso
      ctx.fill();
      // Security badge
      ctx.fillStyle = COLOURS.gold;
      ctx.beginPath();
      ctx.arc(guardX + 12, guardY - 5, 6, 0, Math.PI * 2);
      ctx.fill();

      // Tackle impact lines
      if (crashAgeSec < 0.6) {
        ctx.strokeStyle = COLOURS.goldBright;
        ctx.lineWidth = 4;
        for (let a = 0; a < 6; a++) {
          const ang = (a * Math.PI) / 3;
          ctx.beginPath();
          ctx.moveTo(rigX + 20, rigY - 20);
          ctx.lineTo(rigX + 20 + Math.cos(ang) * 50, rigY - 20 + Math.sin(ang) * 50);
          ctx.stroke();
        }
      }
      ctx.restore();

      // Scattered Chips & Dice across carpet
      for (let c = 0; c < 12; c++) {
        const cx = 140 + (c * 57) % 680;
        const cy = 370 + (c * 23) % 110;
        ctx.fillStyle = c % 2 === 0 ? COLOURS.gold : COLOURS.crimson;
        ctx.beginPath();
        ctx.arc(cx, cy, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }

    // CASHOUT CELEBRATION: Getaway Limo & Plaque Scoop
    if (cashed && !crashed) {
      ctx.save();
      ctx.fillStyle = 'rgba(74, 222, 128, 0.15)';
      ctx.fillRect(0, 0, 960, 540);
      ctx.strokeStyle = COLOURS.cashoutGreen;
      ctx.lineWidth = 6;
      ctx.strokeRect(40, 40, 880, 460);
      ctx.restore();
    }

    // MAIN HUD DISPLAY
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Game Title & Casino Tagline
    ctx.fillStyle = COLOURS.gold;
    ctx.font = '800 24px system-ui, sans-serif';
    ctx.fillText('ASTRA ROULETTE', 480, 42);

    ctx.fillStyle = COLOURS.textMuted;
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillText('HIGH-ROLLER AI PREDICTOR · CASINO DECK', 480, 66);

    // Multiplier Giant Readout
    const multColor = crashed ? COLOURS.crimson : cashed ? COLOURS.cashoutGreen : COLOURS.goldBright;
    ctx.fillStyle = multColor;
    ctx.shadowColor = multColor;
    ctx.shadowBlur = running ? 15 : 0;
    ctx.font = '900 78px ui-monospace, monospace';
    ctx.fillText(formatX(view.currentX100), 480, 132);
    ctx.shadowBlur = 0;

    // Milestone / Stage Banner
    const currentMilestone = MILESTONES[milestoneCount - 1];
    const bannerText = running
      ? (currentMilestone ? currentMilestone[1] : 'Calibrating ball velocity & bounce telemetry...')
      : crashed
      ? 'SECURITY TACKLE! SERVER DECOMMISSIONED'
      : 'WAITING FOR NEXT SPIN CYCLE';

    ctx.fillStyle = crashed ? COLOURS.crimson : COLOURS.cyanGlow;
    ctx.font = '700 17px system-ui, sans-serif';
    ctx.fillText(bannerText, 480, 185);

    // Stake & Action Status line
    const [lineText, lineCol] = stakeLine(view);
    ctx.fillStyle = lineCol;
    ctx.font = '700 21px system-ui, sans-serif';
    ctx.fillText(lineText, 480, 492);

    ctx.restore();
  }

  return { draw };
}
