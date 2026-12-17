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
  bgDark: '#0a0d18',
  warehouseWall: '#151c2e',
  conveyorBed: '#1b2234',
  conveyorBelt: '#28334b',
  hazardYellow: '#ffd000',
  hazardBlack: '#12151d',
  neonYellow: '#ffe600',
  neonCyan: '#00f3ff',
  dangerRed: '#ff2a55',
  successGreen: '#10f085',
  text: '#f2f6ff',
  muted: '#8e9db7',
};

const MILESTONES: [x100: number, caption: string][] = [
  [120, 'Support ticket logged as urgent return'],
  [150, 'Technician unboxes the package on live stream'],
  [200, 'Collector notes explicitly circled in neon marker'],
  [250, 'Automated conveyor bypasses warranty inspection'],
  [300, 'Refurb drone scans the rare cyberpunk chassis'],
  [500, 'Industrial sorting arm reaches for the yellow fin'],
  [1000, 'Warehouse alarms flicker as shredder spins up'],
  [10000, 'eBay reseller alerts ping worldwide for the part'],
  [100000, 'Speedrun past customer support call center floor'],
  [1000000, 'Priceless collector drive rescued from the scrap'],
];

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const popFont = (weight: number, size: number, pop: number) =>
  `${weight} ${Math.round(size * (1 + 0.28 * pop * pop))}px ui-sans-serif, system-ui, sans-serif`;

function stakeLine(view: SceneView): [string, string] {
  const crashed = view.phase === 'crashed';
  if (view.cashoutX100 !== null) {
    return [`Heist success at ${formatX(view.cashoutX100)} · Grail Heatsink Secured!`, COLOURS.successGreen];
  }
  if (view.stake === null) {
    return [crashed ? 'Heatsink shredded · Spectating RMA floor' : 'Watching drone feeds · No credits riding', COLOURS.muted];
  }
  if (crashed) {
    return [`Scrapped! ${credits(view.stake)} pulverized with generic voucher`, COLOURS.dangerRed];
  }
  return [`Infiltrating RMA center · ${credits(view.stake)} riding`, COLOURS.neonCyan];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'synthwave', crash: 'shatter' });

  let previousPhase: SceneView['phase'] | null = null;
  let previousCashout: number | null = null;
  let previousMilestone = 0;
  let previousStep = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, _now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const cashed = view.cashoutX100 !== null;

    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(view.currentX100 / 100) / 3);
    audio.update(view.phase, tension);

    const milestoneIndex = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;
    const runCycle = (view.elapsed * (1.2 + tension * 1.8)) / 1000;
    const currentStep = Math.floor(runCycle * 2.8);

    if (previousPhase !== null && running && cashed && previousCashout === null) {
      audio.cashout();
      audio.fx('kaching', 0.85);
      audio.fx('door', 0.6);
    }
    if (crashed && previousPhase !== 'crashed') {
      audio.crash('shatter', previousPhase === null || view.crashAge > 1500);
      audio.fx('siren', 0.7);
    }
    if (running && previousPhase === 'running') {
      if (milestoneIndex > previousMilestone) {
        audio.milestone(milestoneIndex);
        audio.fx('notify', 0.5);
      }
      if (currentStep > previousStep && !cashed) {
        audio.fx('tick', 0.3 + 0.4 * tension);
      }
    }

    previousPhase = view.phase;
    previousCashout = view.cashoutX100;
    previousMilestone = milestoneIndex;
    previousStep = currentStep;

    const age = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 14 * clamp01(1 - age / 0.5) ** 2 : 0;
    const punch = crashed ? (1 - clamp01((age - 0.1) / 0.28)) ** 2 : 0;
    const pop = (x100: number) => (running ? clamp01(1 - Math.log(view.currentX100 / x100) / 0.06) : 0);

    ctx.save();
    ctx.translate(shake * Math.sin(age * 85), shake * Math.sin(age * 63));

    // Warehouse Background
    ctx.fillStyle = COLOURS.bgDark;
    ctx.fillRect(0, 0, 960, 540);

    // Wall grid / server racks
    ctx.strokeStyle = '#1a243a';
    ctx.lineWidth = 1;
    for (let x = 40; x < 960; x += 60) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 420);
      ctx.stroke();
    }
    for (let y = 30; y < 420; y += 45) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(960, y);
      ctx.stroke();
    }

    // Emergency alarm strobe glow (escalates with tension)
    if (tension > 0.3 || crashed) {
      const strobe = crashed ? Math.sin(age * 20) : Math.sin(view.elapsed * 0.012);
      if (strobe > 0) {
        ctx.fillStyle = crashed ? `rgba(255, 42, 85, ${0.15 * strobe})` : `rgba(255, 120, 0, ${0.1 * tension * strobe})`;
        ctx.fillRect(0, 0, 960, 540);
      }
    }

    // Overhead robotic gantry track
    ctx.fillStyle = '#1c2538';
    ctx.fillRect(0, 48, 960, 14);
    ctx.fillStyle = '#313e59';
    for (let bx = 10; bx < 960; bx += 40) {
      ctx.fillRect(bx, 50, 16, 10);
    }

    // Industrial Conveyor Belt (Y: 380 - 450)
    ctx.fillStyle = COLOURS.conveyorBed;
    ctx.fillRect(0, 390, 960, 80);
    ctx.fillStyle = COLOURS.conveyorBelt;
    ctx.fillRect(0, 400, 960, 56);

    // Conveyor Rollers & hazard stripes moving left
    const beltOffset = (view.elapsed * (0.2 + tension * 0.4)) % 40;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 400, 960, 56);
    ctx.clip();
    for (let sx = -40; sx < 1000; sx += 40) {
      const hx = sx - beltOffset;
      ctx.fillStyle = (Math.floor(hx / 40) % 2 === 0) ? COLOURS.hazardYellow : COLOURS.hazardBlack;
      ctx.beginPath();
      ctx.moveTo(hx, 456);
      ctx.lineTo(hx + 24, 400);
      ctx.lineTo(hx + 44, 400);
      ctx.lineTo(hx + 20, 456);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Floor edge
    ctx.fillStyle = '#0f1422';
    ctx.fillRect(0, 466, 960, 74);

    // Generic grey drives cascading on the conveyor (background obstacles)
    const driveSpacing = 220;
    const driveSpeed = 0.22 + tension * 0.35;
    for (let i = 0; i < 5; i++) {
      const dx = 980 - ((view.elapsed * driveSpeed + i * driveSpacing) % (960 + driveSpacing));
      if (dx > -60 && dx < 1020) {
        ctx.fillStyle = '#49556d';
        ctx.fillRect(dx, 412, 38, 22);
        ctx.fillStyle = '#7a89a5';
        ctx.fillRect(dx + 4, 415, 12, 6);
        ctx.fillStyle = '#222838';
        ctx.fillRect(dx + 26, 416, 8, 14); // grey generic label
      }
    }

    // Industrial Shredder Chute on the left side
    ctx.fillStyle = '#1e111d';
    ctx.fillRect(0, 310, 80, 150);
    ctx.fillStyle = '#ff2a55';
    ctx.fillRect(72, 320, 8, 130);
    ctx.fillStyle = '#fff';
    ctx.font = '700 11px ui-monospace, monospace';
    ctx.fillText('SHREDDER', 40, 335);

    // Drone / Sorting Arm descending from ceiling
    const droneArmY = crashed
      ? 260 + Math.min(110, age * 300)
      : 120 + tension * 110 + Math.sin(view.elapsed * 0.005) * 16;
    const droneArmX = crashed ? 480 : 540 + Math.cos(view.elapsed * 0.003) * 60;

    // Cable and robotic arm body
    ctx.strokeStyle = '#687794';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(droneArmX, 60);
    ctx.lineTo(droneArmX, droneArmY - 20);
    ctx.stroke();

    // Sorter head
    ctx.fillStyle = '#ff2a55';
    ctx.fillRect(droneArmX - 22, droneArmY - 22, 44, 20);
    ctx.fillStyle = '#111';
    ctx.fillRect(droneArmX - 10, droneArmY - 10, 20, 10);
    // Laser targeting beam
    ctx.strokeStyle = crashed ? 'rgba(255, 42, 85, 0.9)' : `rgba(255, 42, 85, ${0.25 + 0.5 * tension})`;
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(droneArmX, droneArmY);
    ctx.lineTo(droneArmX, 420);
    ctx.stroke();
    ctx.setLineDash([]);

    // Claw pincers
    ctx.fillStyle = '#9cb1d4';
    const clawSpread = crashed ? 6 : 14 + (1 - tension) * 10;
    ctx.fillRect(droneArmX - clawSpread - 6, droneArmY, 6, 24);
    ctx.fillRect(droneArmX + clawSpread, droneArmY, 6, 24);

    // Protagonist: Panicked PC Gamer sprinting with glowing yellow SSD
    const runnerX = cashed ? 680 + Math.min(180, (view.elapsed - (view.cashoutX100 ?? 0)) * 0.4) : 410;
    const bob = Math.sin(runCycle * 14) * 8;
    const legPhase = Math.sin(runCycle * 14);
    const runnerY = 380 + (crashed ? Math.min(50, age * 90) : bob);

    if (!crashed || age < 1.4) {
      ctx.save();
      ctx.translate(runnerX, runnerY);

      if (cashed) {
        // Safe exit door behind
        ctx.fillStyle = '#093a20';
        ctx.fillRect(-120, -180, 80, 180);
        ctx.fillStyle = COLOURS.successGreen;
        ctx.font = '700 12px ui-sans-serif, sans-serif';
        ctx.fillText('EXIT TO RIG', -80, -165);
      }

      // Legs running
      ctx.strokeStyle = '#2b3345';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      // Left leg
      ctx.beginPath();
      ctx.moveTo(-6, -20);
      ctx.lineTo(-6 + legPhase * 22, 10);
      ctx.lineTo(-6 + legPhase * 28, 22);
      ctx.stroke();
      // Right leg
      ctx.beginPath();
      ctx.moveTo(6, -20);
      ctx.lineTo(6 - legPhase * 22, 10);
      ctx.lineTo(6 - legPhase * 28, 22);
      ctx.stroke();

      // Torso / Gaming Hoodie
      ctx.fillStyle = cashed ? '#135c36' : (crashed ? '#631828' : '#233252');
      ctx.beginPath();
      ctx.roundRect(-18, -62, 36, 45, 8);
      ctx.fill();

      // Gamer Head
      ctx.fillStyle = '#ffd1a4';
      ctx.beginPath();
      ctx.arc(0, -78, 16, 0, Math.PI * 2);
      ctx.fill();

      // Panic hair & RGB headset
      ctx.fillStyle = '#412d21';
      ctx.beginPath();
      ctx.arc(-2, -84, 15, Math.PI, Math.PI * 2);
      ctx.fill();

      // RGB Headset
      ctx.strokeStyle = cashed ? COLOURS.successGreen : (crashed ? COLOURS.dangerRed : COLOURS.neonCyan);
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, -80, 18, Math.PI * 0.8, Math.PI * 2.2);
      ctx.stroke();
      ctx.fillStyle = COLOURS.neonCyan;
      ctx.beginPath();
      ctx.arc(14, -78, 6, 0, Math.PI * 2);
      ctx.arc(-14, -78, 6, 0, Math.PI * 2);
      ctx.fill();

      // Panic Eyes (wide)
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(6, -79, 4.5, 0, Math.PI * 2);
      ctx.arc(14, -79, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#111';
      ctx.beginPath();
      const lookX = crashed ? 4 : (cashed ? 8 : 6 + tension * 2);
      ctx.arc(lookX, -79, 2, 0, Math.PI * 2);
      ctx.arc(lookX + 8, -79, 2, 0, Math.PI * 2);
      ctx.fill();

      // Panicked open mouth
      ctx.fillStyle = '#9e2235';
      ctx.beginPath();
      ctx.ellipse(10, -70, 3 + tension * 2, 4 + tension * 3, 0, 0, Math.PI * 2);
      ctx.fill();

      // Arms clutching or holding up the prized Neon Heatsink
      if (!crashed || age < 0.2) {
        const heatsinkX = cashed ? 16 : 14;
        const heatsinkY = cashed ? -85 : -46;

        // Prized Yellow Neon Cyberpunk SSD Heatsink
        ctx.fillStyle = COLOURS.neonYellow;
        ctx.shadowColor = COLOURS.neonYellow;
        ctx.shadowBlur = 18;
        ctx.fillRect(heatsinkX, heatsinkY, 44, 20);
        ctx.shadowBlur = 0;

        // Heatsink cooling fins
        ctx.fillStyle = '#1a1805';
        for (let fin = heatsinkX + 6; fin < heatsinkX + 40; fin += 6) {
          ctx.fillRect(fin, heatsinkY + 2, 3, 16);
        }

        // Cyberpunk neon cyan accent stripe
        ctx.fillStyle = COLOURS.neonCyan;
        ctx.fillRect(heatsinkX + 2, heatsinkY + 8, 40, 3);

        // Arms clutching
        ctx.strokeStyle = '#ffd1a4';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(0, -48);
        ctx.lineTo(heatsinkX + 8, heatsinkY + 12);
        ctx.lineTo(heatsinkX + 32, heatsinkY + 12);
        ctx.stroke();
      }

      ctx.restore();
    }

    // Crashed State: Shredder grind & Replacement voucher
    if (crashed) {
      // Pulverized yellow sparks burst
      const burstAge = Math.min(1, age / 0.8);
      ctx.save();
      for (let s = 0; s < 18; s++) {
        const angle = (s / 18) * Math.PI * 2;
        const dist = burstAge * (60 + (s % 5) * 20);
        ctx.fillStyle = s % 2 === 0 ? COLOURS.neonYellow : COLOURS.dangerRed;
        ctx.beginPath();
        ctx.arc(480 + Math.cos(angle) * dist, 380 + Math.sin(angle) * dist, 4 * (1 - burstAge), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Generic green RMA replacement slip popping up
      const slipRise = clamp01(age / 0.5);
      const slipY = 460 - slipRise * 130;
      ctx.save();
      ctx.fillStyle = '#b7e4c7';
      ctx.strokeStyle = '#2d6a4f';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(400, slipY, 160, 80, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#1b4332';
      ctx.font = '700 11px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('RMA APOLOGY VOUCHER', 480, slipY + 20);
      ctx.font = '500 10px ui-monospace, monospace';
      ctx.fillText('ITEM DESTROYED IN CHUTE', 480, slipY + 38);
      ctx.fillText('REPLACEMENT: 128GB SATA II', 480, slipY + 54);
      ctx.fillText('(GENERIC GREEN PCB)', 480, slipY + 68);
      ctx.restore();
    }

    // Cashed out celebration halo
    if (cashed) {
      ctx.fillStyle = 'rgba(16, 240, 133, 0.08)';
      ctx.beginPath();
      ctx.arc(runnerX, 340, 140, 0, Math.PI * 2);
      ctx.fill();
    }

    // HUD: Multiplier, Milestones, Stake Line
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Game Title & Tagline Header
    ctx.fillStyle = COLOURS.text;
    ctx.font = '800 36px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText('RARE SINK HEIST', 480, 40);

    ctx.fillStyle = COLOURS.neonYellow;
    ctx.font = '600 14px ui-monospace, monospace';
    ctx.fillText('RMA FACILITY · COLLECTOR SSD RESCUE IN PROGRESS', 480, 68);

    // Big Multiplier
    const multiColour = crashed ? COLOURS.dangerRed : (cashed ? COLOURS.successGreen : COLOURS.neonYellow);
    ctx.fillStyle = multiColour;
    ctx.font = `800 ${84 * (1 + 0.22 * punch + 0.08 * depth)}px ui-monospace, monospace`;
    ctx.shadowColor = multiColour;
    ctx.shadowBlur = running ? 12 * tension : 0;
    ctx.fillText(formatX(view.currentX100), 480, 140);
    ctx.shadowBlur = 0;

    // Milestone Caption
    const currentMilestone = running ? MILESTONES[milestoneIndex - 1] : undefined;
    const milestoneText = currentMilestone ? currentMilestone[1] : (crashed ? 'HEATSINK SCRAPPED · RMA CASE CLOSED' : 'RESCUE YOUR NEON HARDWARE');
    ctx.fillStyle = crashed ? COLOURS.dangerRed : (cashed ? COLOURS.successGreen : COLOURS.text);
    ctx.font = popFont(600, 20, pop(currentMilestone?.[0] ?? 100));
    ctx.fillText(milestoneText, 480, 200);

    // Stake / Player Line
    const [lineText, lineColour] = stakeLine(view);
    ctx.fillStyle = lineColour;
    ctx.font = popFont(600, 22, view.cashoutX100 !== null ? pop(view.cashoutX100) : 0);
    ctx.fillText(lineText, 480, 505);

    ctx.restore();
  }

  return { draw };
}
