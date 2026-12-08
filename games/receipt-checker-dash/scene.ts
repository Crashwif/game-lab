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
  bgTop: '#0f172a',
  bgMid: '#1e293b',
  floor: '#334155',
  floorLine: '#475569',
  cautionYellow: '#facc15',
  cautionDark: '#1e293b',
  text: '#f8fafc',
  muted: '#94a3b8',
  accent: '#38bdf8',
  crashed: '#ef4444',
  cashedOut: '#4ade80',
  receiptPaper: '#fefce8',
  highlighter: '#fde047',
  inspectorVest: '#eab308',
  chickenGlow: '#f97316',
};

const MILESTONES: [x100: number, caption: string][] = [
  [120, 'Gliding past the pharmacy with light momentum'],
  [150, 'Flatbed cart wheel starts squealing loudly'],
  [200, 'Yellow vest auditor makes visual contact'],
  [250, 'Unscanned box of protein bars shifts on top'],
  [300, 'Receipt paper crumbles into sweaty palm'],
  [500, 'Auditor uncaps red highlighter with menace'],
  [1000, 'Item count discrepancy detected in cart belly'],
  [10000, 'Backup cashier called to re-count paper towels'],
  [100000, 'Exit aisle gridlock reaches bakery department'],
  [1000000, 'Full inventory manifest cross-examination audit'],
];

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function stakeLine(view: SceneView): [text: string, colour: string] {
  const crashed = view.phase === 'crashed';
  if (view.cashoutX100 !== null) {
    return [`Checked out at ${formatX(view.cashoutX100)} · Smiley Approved!`, COLOURS.cashedOut];
  }
  if (view.stake === null) {
    return [crashed ? 'Turnstile locked · no credits riding' : 'Bystander watching the exit gate', COLOURS.muted];
  }
  if (crashed) return [`Turnstile clamped · ${credits(view.stake)} seized in audit`, COLOURS.crashed];
  return [`Cargo in transit · ${credits(view.stake)} riding`, COLOURS.accent];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'dnb', crash: 'slam' });

  let previousPhase: SceneView['phase'] | null = null;
  let previousCashout: number | null = null;
  let previousMilestone = 0;
  let lastSqueakTime = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const cashed = view.cashoutX100 !== null;
    const tension = clamp01(1 - 100 / view.currentX100);
    const speedRate = running ? 1 + tension * 2.5 : 0.2;

    audio.update(view.phase, tension);

    const milestoneIndex = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;
    if (previousPhase !== null && running && cashed && previousCashout === null) {
      audio.cashout();
      audio.fx('door', 0.85);
      audio.fx('cheer', 0.7);
    }
    if (crashed && previousPhase !== 'crashed') {
      audio.crash('slam', previousPhase === null || view.crashAge > 1500);
      audio.fx('clang', 0.9);
      audio.fx('scream', 0.65);
    }
    if (running && previousPhase === 'running') {
      if (milestoneIndex > previousMilestone) {
        audio.milestone(milestoneIndex);
        audio.fx('notify', 0.75);
      }
      if (now - lastSqueakTime > Math.max(220, 900 - tension * 700)) {
        audio.fx('squeak', 0.25 + 0.5 * tension);
        lastSqueakTime = now;
      }
    }
    previousPhase = view.phase;
    previousCashout = view.cashoutX100;
    previousMilestone = milestoneIndex;

    const crashAgeSec = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? Math.max(0, 1 - crashAgeSec / 0.6) * 14 : (running ? tension * 3 * Math.sin(now * 0.05) : 0);

    ctx.save();
    if (shake !== 0) {
      ctx.translate((Math.random() - 0.5) * shake * 2, (Math.random() - 0.5) * shake * 2);
    }

    // Warehouse background gradient
    const bgGrad = ctx.createLinearGradient(0, 0, 0, 400);
    bgGrad.addColorStop(0, COLOURS.bgTop);
    bgGrad.addColorStop(1, COLOURS.bgMid);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 960, 540);

    // Ceiling beams & fluorescent lights moving with speed
    const floorY = 380;
    const scrollOffset = (now * 0.4 * speedRate) % 120;
    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, 0, 960, 55);
    for (let x = -120 + scrollOffset; x < 1000; x += 120) {
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(x + 10, 35, 70, 8);
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.beginPath();
      ctx.moveTo(x + 10, 43);
      ctx.lineTo(x + 80, 43);
      ctx.lineTo(x + 110, floorY);
      ctx.lineTo(x - 20, floorY);
      ctx.fill();
    }

    // Polished concrete warehouse floor
    const floorGrad = ctx.createLinearGradient(0, floorY, 0, 540);
    floorGrad.addColorStop(0, COLOURS.floor);
    floorGrad.addColorStop(1, '#1e293b');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, floorY, 960, 540 - floorY);

    // Caution hazard stripes near exit gate
    ctx.fillStyle = COLOURS.cautionYellow;
    ctx.fillRect(0, floorY - 6, 960, 6);
    const stripeOff = (now * 0.3 * speedRate) % 40;
    ctx.fillStyle = COLOURS.cautionDark;
    for (let sx = -40 + stripeOff; sx < 960; sx += 40) {
      ctx.beginPath();
      ctx.moveTo(sx, floorY - 6);
      ctx.lineTo(sx + 15, floorY - 6);
      ctx.lineTo(sx + 5, floorY);
      ctx.lineTo(sx - 10, floorY);
      ctx.fill();
    }

    // Exit Sliding Glass Doors on the right (x: 750 to 920)
    const doorOpen = cashed ? clamp01(now * 0.003 % 2) : 0;
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(720, 110, 200, 26);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('AUTOMATIC EXIT  ▶▶▶', 820, 128);

    // Sliding glass panels
    ctx.fillStyle = 'rgba(186, 230, 253, 0.25)';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    const leftDoorX = 730 - doorOpen * 60;
    const rightDoorX = 815 + doorOpen * 60;
    ctx.fillRect(leftDoorX, 140, 80, floorY - 140);
    ctx.strokeRect(leftDoorX, 140, 80, floorY - 140);
    ctx.fillRect(rightDoorX, 140, 80, floorY - 140);
    ctx.strokeRect(rightDoorX, 140, 80, floorY - 140);

    // Security turnstile barrier gate
    const turnstileLocked = crashed;
    ctx.fillStyle = '#64748b';
    ctx.fillRect(690, 270, 22, floorY - 270);
    ctx.beginPath();
    ctx.arc(701, 270, 11, 0, Math.PI * 2);
    ctx.fill();
    // Turnstile arm
    ctx.save();
    ctx.translate(701, 290);
    const armAngle = turnstileLocked ? Math.PI * 0.5 : (cashed ? -Math.PI * 0.45 : Math.sin(now * 0.005) * 0.1);
    ctx.rotate(armAngle);
    ctx.fillStyle = turnstileLocked ? '#ef4444' : '#f59e0b';
    ctx.fillRect(-6, -4, 60, 8);
    ctx.restore();

    // Yellow-vested receipt checker inspector
    const inspectorX = 640;
    const inspectorY = floorY - 20;
    const auditorAlert = tension > 0.4 || crashed;

    // Body & yellow vest
    ctx.fillStyle = '#1e3a8a'; // pants
    ctx.fillRect(inspectorX - 14, inspectorY - 50, 12, 50);
    ctx.fillRect(inspectorX + 2, inspectorY - 50, 12, 50);

    // High-vis yellow safety vest & torso
    ctx.fillStyle = COLOURS.inspectorVest;
    ctx.beginPath();
    ctx.roundRect(inspectorX - 18, inspectorY - 110, 36, 62, 6);
    ctx.fill();
    // Vest reflective stripes
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(inspectorX - 18, inspectorY - 95, 36, 6);
    ctx.fillRect(inspectorX - 18, inspectorY - 75, 36, 6);

    // Head & face
    ctx.fillStyle = '#fbcfe8';
    ctx.beginPath();
    ctx.arc(inspectorX, inspectorY - 128, 16, 0, Math.PI * 2);
    ctx.fill();
    // Cap
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(inspectorX - 18, inspectorY - 144, 36, 10);
    ctx.fillRect(inspectorX - 22, inspectorY - 138, 20, 4);

    // Thick glasses & expression
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(inspectorX - 12, inspectorY - 132, 10, 8);
    ctx.strokeRect(inspectorX + 1, inspectorY - 132, 10, 8);

    // Auditor arm holding giant highlighter
    ctx.save();
    ctx.translate(inspectorX - 16, inspectorY - 95);
    const penAngle = auditorAlert ? -0.8 + Math.sin(now * 0.015) * 0.15 : -0.2;
    ctx.rotate(penAngle);
    ctx.fillStyle = '#eab308';
    ctx.fillRect(0, -6, 28, 10);
    // Pen marker (Red if tense/crash, Yellow highlighter if cashout)
    ctx.fillStyle = cashed ? '#fef08a' : (auditorAlert ? '#ef4444' : '#facc15');
    ctx.fillRect(28, -8, 22, 14);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(50, -4, 8, 6);
    ctx.restore();

    // Clipboard in other hand
    ctx.fillStyle = '#78350f';
    ctx.fillRect(inspectorX + 14, inspectorY - 100, 16, 24);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(inspectorX + 16, inspectorY - 96, 12, 18);

    // FLATBED TROLLEY & OVERLOADED CARGO TOWER
    // Progress towards exit
    const cartProgress = cashed ? 600 + (now * 0.3 % 200) : (crashed ? 420 : 220 + tension * 150);
    const cartX = cartProgress;
    const cartY = floorY - 15;
    const cartBob = running ? Math.sin(now * 0.02 * speedRate) * (2 + tension * 4) : 0;
    const wobbleAngle = running ? Math.sin(now * 0.012 * speedRate) * (0.02 + tension * 0.08) : 0;

    ctx.save();
    ctx.translate(cartX, cartY + cartBob);

    if (crashed) {
      // Topple cargo pyramid forward across concrete
      const fallProgress = clamp01(crashAgeSec / 0.8);
      ctx.rotate(fallProgress * 0.45);
    } else {
      ctx.rotate(wobbleAngle);
    }

    // Heavy orange industrial flatbed deck
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(-110, -18, 200, 16);
    ctx.fillStyle = '#9a3412';
    ctx.fillRect(-110, -2, 200, 4);

    // Cart handle bar (shopper holds it on the left)
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-105, -18);
    ctx.lineTo(-135, -85);
    ctx.lineTo(-115, -85);
    ctx.stroke();

    // Wheels
    const wheelRot = (now * 0.04 * speedRate) % (Math.PI * 2);
    for (const wx of [-85, -20, 65]) {
      ctx.save();
      ctx.translate(wx, 6);
      ctx.rotate(wheelRot);
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-11, 0); ctx.lineTo(11, 0);
      ctx.moveTo(0, -11); ctx.lineTo(0, 11);
      ctx.stroke();
      ctx.restore();
    }

    // MASSIVE 7-FOOT OVERLOADED CARGO STACK
    // Tier 1: Bulk Toilet Paper & Paper Towel mega-packs
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-95, -70, 80, 52, 6);
    ctx.roundRect(-10, -70, 95, 52, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0284c7';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillText('36 ROLLS', -55, -45);
    ctx.fillText('MEGA TOWELS', 38, -45);

    // Tier 2: Blue Detergent Jugs & Giant Cereal Box
    ctx.fillStyle = '#2563eb';
    ctx.beginPath();
    ctx.roundRect(-90, -125, 45, 55, 6);
    ctx.fill();
    // Detergent handle
    ctx.strokeStyle = '#1d4ed8';
    ctx.lineWidth = 4;
    ctx.strokeRect(-82, -115, 14, 25);

    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.roundRect(-40, -135, 75, 65, 4);
    ctx.fill();
    ctx.fillStyle = '#b45309';
    ctx.font = 'bold 10px system-ui, sans-serif';
    ctx.fillText('BULK OATS', -2, -100);

    // Tier 3: Famous Rotisserie Chicken Domes stacked high!
    for (let c = 0; c < 3; c++) {
      const cx = -65 + c * 48;
      const cy = -150 - (c === 1 ? 16 : 0);
      // Black plastic base tray
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.ellipse(cx, cy, 22, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      // Clear plastic dome with delicious golden roasted chicken inside
      ctx.fillStyle = 'rgba(254, 215, 170, 0.45)';
      ctx.strokeStyle = '#fdba74';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(cx, cy - 8, 20, 16, 0, Math.PI, 0);
      ctx.fill();
      ctx.stroke();
      // Golden roast chicken
      ctx.fillStyle = COLOURS.chickenGlow;
      ctx.beginPath();
      ctx.ellipse(cx, cy - 5, 14, 9, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Top wobbling item: Unscanned box of protein bars & towering loose items
    const topWobble = running ? Math.sin(now * 0.025 * speedRate) * tension * 12 : 0;
    ctx.save();
    ctx.translate(-25 + topWobble, -180);
    ctx.fillStyle = '#10b981';
    ctx.fillRect(-26, -20, 52, 22);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 9px system-ui, sans-serif';
    ctx.fillText('PROTEIN 48PK', 0, -6);
    ctx.restore();

    // Frantic Shopper pushing behind the cart
    const legPhase = running ? Math.sin(now * 0.03 * speedRate) : 0;
    ctx.fillStyle = '#1e293b'; // legs
    ctx.fillRect(-155 - legPhase * 8, -50, 10, 50);
    ctx.fillRect(-140 + legPhase * 8, -50, 10, 50);
    // Shopper torso
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.roundRect(-160, -105, 30, 55, 6);
    ctx.fill();
    // Shopper arm reaching for cart handle
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(-145, -95);
    ctx.lineTo(-120, -85);
    ctx.stroke();
    // Shopper head with sweat droplets if tense
    ctx.fillStyle = '#fed7aa';
    ctx.beginPath();
    ctx.arc(-145, -120, 14, 0, Math.PI * 2);
    ctx.fill();
    if (tension > 0.25 && running) {
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(-130, -126 + (now * 0.05 % 15), 3, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore(); // end cart/cargo save

    // CRASH AFTERMATH: Red Alarm strobe & scattered chickens
    if (crashed) {
      const strobe = Math.sin(now * 0.03) > 0 ? 0.35 : 0.05;
      ctx.fillStyle = `rgba(239, 68, 68, ${strobe})`;
      ctx.fillRect(0, 0, 960, 540);

      // Red Reject Stamp on screen
      ctx.save();
      ctx.translate(480, 290);
      ctx.rotate(-0.15);
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 6;
      ctx.strokeRect(-180, -42, 360, 84);
      ctx.fillStyle = '#ef4444';
      ctx.font = '900 42px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('AUDIT FAIL · LOCKED', 0, 14);
      ctx.restore();
    }

    // CASHOUT CELEBRATION: Huge yellow highlighter smiley receipt!
    if (cashed) {
      ctx.save();
      ctx.translate(760, 240);
      ctx.fillStyle = COLOURS.receiptPaper;
      ctx.shadowColor = 'rgba(0,0,0,0.4)';
      ctx.shadowBlur = 12;
      ctx.fillRect(-70, -100, 140, 200);
      ctx.shadowBlur = 0;

      // Faux receipt lines
      ctx.fillStyle = '#94a3b8';
      for (let ly = -80; ly < 40; ly += 12) {
        ctx.fillRect(-55, ly, 110, 4);
      }

      // Neon highlighter smiley face drawn across it
      ctx.strokeStyle = '#eab308';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.arc(0, 30, 34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-12, 22, 4, 0, Math.PI * 2);
      ctx.arc(12, 22, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, 32, 20, 0.2 * Math.PI, 0.8 * Math.PI);
      ctx.stroke();

      ctx.fillStyle = '#15803d';
      ctx.font = '900 18px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('CLEARED EXIT', 0, 85);
      ctx.restore();
    }

    // HEADS-UP DISPLAY (HUD)
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Title & subtitle
    ctx.fillStyle = COLOURS.text;
    ctx.font = '800 34px system-ui, sans-serif';
    ctx.fillText('RECEIPT GAUNTLET', 480, 48);

    ctx.fillStyle = COLOURS.muted;
    ctx.font = '600 14px system-ui, sans-serif';
    ctx.fillText('ESCAPE THE INSPECTOR · PROTECT THE ROTISSERIE CHICKENS', 480, 78);

    // Big central Multiplier Display
    const multColor = crashed ? COLOURS.crashed : (cashed ? COLOURS.cashedOut : COLOURS.accent);
    const pulseScale = running ? 1 + tension * 0.12 * Math.sin(now * 0.01) : 1;
    ctx.fillStyle = multColor;
    ctx.font = `900 ${Math.round(82 * pulseScale)}px ui-monospace, monospace`;
    ctx.fillText(formatX(view.currentX100), 480, 150);

    // Live milestone banner
    const currentMilestone = running ? MILESTONES[milestoneIndex - 1] : undefined;
    const bannerText = currentMilestone?.[1] ?? (crashed ? 'Barcode unreadable! Security turnstile slammed!' : (cashed ? 'Highlighter smiley approved! You are out in the parking lot!' : 'Ready to trundle cargo towards sliding doors'));
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 19px system-ui, sans-serif';
    ctx.fillText(bannerText, 480, 215, 860);

    // Stake line
    const [statusText, statusCol] = stakeLine(view);
    ctx.fillStyle = statusCol;
    ctx.font = '700 18px system-ui, sans-serif';
    ctx.fillText(statusText, 480, 508, 880);

    ctx.restore();
  }

  return { draw };
}
