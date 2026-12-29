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
  bgDark: '#0d1117',
  wallTile: '#1a222d',
  counter: '#334155',
  metal: '#64748b',
  text: '#f8fafc',
  muted: '#94a3b8',
  gold: '#fbbf24',
  neonGreen: '#22c55e',
  neonCyan: '#06b6d4',
  neonOrange: '#f97316',
  neonPink: '#ec4899',
  crashed: '#ef4444',
  cashedOut: '#4ade80',
};

const PHASE_LABELS = {
  waiting: 'Wiping down the solitary toaster...',
  betting: 'Log in to 19 delivery apps...',
  running: 'Rush hour madness in full swing!',
  crashed: 'HEALTH INSPECTOR SHUTDOWN!',
};

const MILESTONES: [x100: number, caption: string][] = [
  [120, 'Tablet pings for an artisanal keto taco bowl'],
  [150, 'Second tablet adds a gourmet waffle concept'],
  [200, 'Cook drops frozen fries into single tabletop vat'],
  [250, 'Six food apps chime simultaneously in sync'],
  [300, 'Cook swaps restaurant aprons at lightning speed'],
  [500, 'Microwave ding echoes over five open orders'],
  [1000, 'Scooter armada surrounds the driveway curbside'],
  [10000, 'One garage kitchen feeds an entire metro borough'],
  [100000, 'Venture capitalists drop term sheets by drone'],
  [1000000, 'Automated kitchen achieves infinite food margin'],
];

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function stakeLine(view: SceneView): [text: string, colour: string] {
  const crashed = view.phase === 'crashed';
  if (view.cashoutX100 !== null) {
    return [`Orders dispatched at ${formatX(view.cashoutX100)} · 5-Star Courier Out!`, COLOURS.cashedOut];
  }
  if (view.stake === null) {
    return [crashed ? 'Inspection raid witnessed · no credits lost' : 'Lurking in alley · no credits riding', COLOURS.muted];
  }
  if (crashed) return [`Busted! ${credits(view.stake)} seized as contamination fine`, COLOURS.crashed];
  return [`Rush order live · ${credits(view.stake)} riding on the grill`, COLOURS.gold];
}

const BRANDS = [
  { name: 'SUSHI LAB', col: '#06b6d4' },
  { name: 'SMASH BUN', col: '#f97316' },
  { name: 'KETO BOWL', col: '#22c55e' },
  { name: 'WAFFLE BOYS', col: '#eab308' },
  { name: 'GHOST TACO', col: '#ec4899' },
  { name: 'CHICKEN SHACK', col: '#a855f7' },
];

export function createScene(): Scene {
  const audio = pageAudio({ style: 'phonk', crash: 'slam' });

  let previousPhase: SceneView['phase'] | null = null;
  let previousCashout: number | null = null;
  let previousMilestone = 0;
  let previousOrderPing = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, _now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(view.currentX100 / 100) / 3);
    const age = crashed ? Math.max(0, view.crashAge / 1000) : 0;

    audio.update(view.phase, tension);

    const milestone = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;
    const pingStep = Math.floor(view.elapsed / Math.max(260, 800 - tension * 540));

    if (previousPhase !== null && running && view.cashoutX100 !== null && previousCashout === null) {
      audio.cashout();
      audio.fx('engine', 0.9);
    }
    if (crashed && previousPhase !== 'crashed') {
      audio.crash('slam', previousPhase === null || view.crashAge > 1500);
      audio.fx('siren', 0.8);
    }
    if (running && previousPhase === 'running') {
      if (milestone > previousMilestone) {
        audio.milestone(milestone);
        audio.fx('bell', 0.75);
      }
      if (pingStep > previousOrderPing && view.cashoutX100 === null) {
        audio.fx('notify', 0.3 + 0.6 * tension);
      }
    }

    previousPhase = view.phase;
    previousCashout = view.cashoutX100;
    previousMilestone = milestone;
    previousOrderPing = pingStep;

    const shake = crashed ? 14 * clamp01(1 - age / 0.5) ** 2 : running ? tension * (Math.sin(view.elapsed * 0.035) * 2.5) : 0;
    const timeSec = view.elapsed * 0.001;

    ctx.save();
    // Screen shake
    ctx.translate(shake * Math.sin(age * 50 + timeSec * 20), shake * Math.cos(age * 45 + timeSec * 15));

    // 1. Garage Ghost Kitchen Background
    ctx.fillStyle = COLOURS.bgDark;
    ctx.fillRect(0, 0, 960, 540);

    // Grimy kitchen tiles
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.5;
    for (let x = 0; x < 960; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 390);
      ctx.stroke();
    }
    for (let y = 0; y < 390; y += 36) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(960, y);
      ctx.stroke();
    }

    // Flickering fluorescent light tube at ceiling
    const hum = Math.sin(timeSec * 35) > 0.92 ? 0.4 : 1.0;
    ctx.fillStyle = `rgba(241, 245, 249, ${0.12 * hum})`;
    ctx.fillRect(180, 0, 600, 24);
    ctx.fillStyle = `rgba(255, 255, 255, ${0.85 * hum})`;
    ctx.fillRect(240, 4, 480, 7);

    // Mounted delivery tablet rack along top/middle wall
    const tabletY = 70;
    for (let i = 0; i < 6; i++) {
      const tx = 60 + i * 148;
      const brand = BRANDS[i % BRANDS.length]!;
      const isPinging = (Math.floor(timeSec * (4 + i * 1.3)) % 2 === 0) && running;

      // Tablet frame
      ctx.fillStyle = '#1e1e24';
      ctx.strokeStyle = isPinging ? brand.col : '#334155';
      ctx.lineWidth = isPinging ? 2.5 : 1;
      ctx.beginPath();
      ctx.roundRect(tx, tabletY, 110, 68, 6);
      ctx.fill();
      ctx.stroke();

      // Screen glow & content
      ctx.fillStyle = isPinging ? `${brand.col}25` : '#0f172a';
      ctx.fillRect(tx + 4, tabletY + 4, 102, 60);

      ctx.fillStyle = brand.col;
      ctx.font = '700 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(brand.name, tx + 55, tabletY + 22);

      // Receipt stream fluttering from tablet
      const receiptLen = running ? 20 + ((view.elapsed * 0.08 + i * 25) % 45) : 18;
      ctx.fillStyle = '#f1f5f9';
      ctx.fillRect(tx + 30, tabletY + 68, 50, receiptLen);
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1;
      for (let r = 8; r < receiptLen; r += 7) {
        ctx.beginPath();
        ctx.moveTo(tx + 35, tabletY + 68 + r);
        ctx.lineTo(tx + 75, tabletY + 68 + r);
        ctx.stroke();
      }
    }

    // Grease-stained steel counter
    const grad = ctx.createLinearGradient(0, 380, 0, 540);
    grad.addColorStop(0, '#475569');
    grad.addColorStop(0.15, '#334155');
    grad.addColorStop(1, '#0f172a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 380, 960, 160);
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 382);
    ctx.lineTo(960, 382);
    ctx.stroke();

    // The solitary overworked toaster on left counter
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.roundRect(140, 320, 80, 62, 8);
    ctx.fill();
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(152, 322, 16, 6);
    ctx.fillRect(182, 322, 16, 6);
    // Smoke / sparks from toaster
    if (running) {
      const smokeCount = 3 + Math.floor(tension * 6);
      for (let s = 0; s < smokeCount; s++) {
        const sy = 310 - ((view.elapsed * 0.07 + s * 18) % 70);
        const sx = 175 + Math.sin(sy * 0.08 + s) * 12;
        ctx.fillStyle = `rgba(148, 163, 184, ${0.4 - (310 - sy) / 180})`;
        ctx.beginPath();
        ctx.arc(sx, sy, 7 + s * 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Cook Protagonist in Center
    const cookX = 480;
    const cookBob = running ? Math.sin(view.elapsed * (0.012 + tension * 0.02)) * 6 : 0;
    const cookY = 320 + cookBob;

    // Sweaty steam / aura around cook as tension climbs
    if (running && tension > 0.25) {
      ctx.fillStyle = `rgba(239, 68, 68, ${0.08 + tension * 0.12})`;
      ctx.beginPath();
      ctx.arc(cookX, cookY - 20, 90 + tension * 35, 0, Math.PI * 2);
      ctx.fill();
    }

    // Chef body & apron
    const apronColor = (Math.floor(timeSec * (2 + tension * 5)) % 2 === 0) ? '#e2e8f0' : '#f97316';
    ctx.fillStyle = apronColor;
    ctx.beginPath();
    ctx.roundRect(cookX - 38, cookY + 5, 76, 65, 8);
    ctx.fill();

    // Chef head
    ctx.fillStyle = '#fbcfe8';
    ctx.beginPath();
    ctx.arc(cookX, cookY - 18, 30, 0, Math.PI * 2);
    ctx.fill();

    // Sweatband & Paper Chef Hat
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(cookX - 30, cookY - 32, 60, 9);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(cookX - 28, cookY - 32);
    ctx.lineTo(cookX - 35, cookY - 65);
    ctx.lineTo(cookX + 35, cookY - 65);
    ctx.lineTo(cookX + 28, cookY - 32);
    ctx.closePath();
    ctx.fill();

    // Frantic wide cartoon eyes
    const eyeJitter = running ? (Math.random() - 0.5) * tension * 4 : 0;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cookX - 11 + eyeJitter, cookY - 18, 8, 0, Math.PI * 2);
    ctx.arc(cookX + 11 + eyeJitter, cookY - 18, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    const pupilSize = running ? 2.5 : 4;
    ctx.arc(cookX - 11 + eyeJitter * 1.5, cookY - 18, pupilSize, 0, Math.PI * 2);
    ctx.arc(cookX + 11 + eyeJitter * 1.5, cookY - 18, pupilSize, 0, Math.PI * 2);
    ctx.fill();

    // Open yelling mouth / gasped expression
    ctx.fillStyle = '#991b1b';
    ctx.beginPath();
    ctx.ellipse(cookX, cookY - 4, 9, 6 + tension * 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Sweat beads popping off cook's temples
    if (running) {
      for (let sw = 0; sw < 5; sw++) {
        const swAngle = timeSec * 8 + sw * 1.4;
        const swDist = 34 + ((timeSec * 50 + sw * 22) % 35);
        const swX = cookX + Math.cos(swAngle) * swDist;
        const swY = cookY - 25 + Math.sin(swAngle) * (swDist * 0.7);
        ctx.fillStyle = COLOURS.neonCyan;
        ctx.beginPath();
        ctx.arc(swX, swY, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Juggling spatula arms (multi-arm blur)
    const arms = running ? 2 + Math.floor(tension * 3) : 2;
    for (let a = 0; a < arms; a++) {
      const armAngle = Math.sin(timeSec * (12 + a * 6)) * 0.8 + (a % 2 === 0 ? 0.6 : -0.6);
      const armLen = 50;
      const handX = cookX + (a % 2 === 0 ? 30 : -30) + Math.cos(armAngle) * armLen;
      const handY = cookY + 20 + Math.sin(armAngle) * armLen;

      ctx.strokeStyle = '#fbcfe8';
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cookX + (a % 2 === 0 ? 25 : -25), cookY + 20);
      ctx.lineTo(handX, handY);
      ctx.stroke();

      // Spatula / pan at hand
      ctx.fillStyle = '#64748b';
      ctx.save();
      ctx.translate(handX, handY);
      ctx.rotate(armAngle);
      ctx.fillRect(0, -5, 26, 10);
      // Flying food atop spatula (burger / sushi / taco)
      ctx.fillStyle = a % 2 === 0 ? '#f97316' : '#22c55e';
      ctx.beginPath();
      ctx.arc(32, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Tabletop fryer on right counter
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.roundRect(740, 315, 90, 68, 6);
    ctx.fill();
    ctx.fillStyle = '#eab308';
    ctx.fillRect(750, 323, 70, 24);
    // Bubbling fryer oil
    if (running) {
      for (let b = 0; b < 6; b++) {
        const bx = 755 + ((view.elapsed * 0.05 + b * 13) % 60);
        const by = 340 - ((view.elapsed * 0.09 + b * 9) % 18);
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(bx, by, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 2. HUD: Header, Multiplier, Milestones
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Game Title & Tagline
    ctx.font = '800 24px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = COLOURS.gold;
    ctx.fillText('GHOST KITCHEN DASH', 480, 26);
    ctx.font = '600 13px monospace';
    ctx.fillStyle = COLOURS.muted;
    ctx.fillText('19 VIRTUAL DELIVERY BRANDS · 1 TOASTER · RUN FROM THE INSPECTOR', 480, 48);

    // Giant multiplier
    const multColor = crashed ? COLOURS.crashed : view.cashoutX100 !== null ? COLOURS.cashedOut : COLOURS.text;
    const pulseScale = running ? 1 + tension * 0.12 * Math.sin(timeSec * 16) : 1;
    ctx.fillStyle = multColor;
    ctx.font = `900 ${Math.round(82 * pulseScale)}px ui-monospace, monospace`;
    ctx.fillText(formatX(view.currentX100), 480, 206);

    // Current milestone caption
    const passed = running ? MILESTONES[milestone - 1] : undefined;
    const bannerText = passed?.[1] ?? PHASE_LABELS[view.phase];
    ctx.fillStyle = running ? COLOURS.gold : COLOURS.muted;
    ctx.font = '700 21px system-ui, sans-serif';
    ctx.fillText(bannerText, 480, 270, 840);

    // Stake line
    const [stkText, stkCol] = stakeLine(view);
    ctx.fillStyle = stkCol;
    ctx.font = '600 22px system-ui, sans-serif';
    ctx.fillText(stkText, 480, 480, 880);

    // 3. Cashout State Overlay: Electric scooter courier speeding off
    if (view.cashoutX100 !== null && !crashed) {
      const courierProgress = clamp01((view.elapsed - 100) / 2000);
      const scooterX = 200 + courierProgress * 650;
      const scooterY = 430;

      // Courier delivery box
      ctx.fillStyle = '#16a34a';
      ctx.beginPath();
      ctx.roundRect(scooterX - 45, scooterY - 35, 40, 36, 6);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 12px sans-serif';
      ctx.fillText('5.0★', scooterX - 25, scooterY - 17);

      // Electric scooter wheels and frame
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(scooterX - 30, scooterY + 2, 60, 6);
      ctx.fillStyle = '#111827';
      ctx.beginPath();
      ctx.arc(scooterX - 25, scooterY + 12, 10, 0, Math.PI * 2);
      ctx.arc(scooterX + 25, scooterY + 12, 10, 0, Math.PI * 2);
      ctx.fill();

      // Speed lines behind scooter
      ctx.strokeStyle = COLOURS.cashedOut;
      ctx.lineWidth = 3;
      for (let s = 0; s < 3; s++) {
        ctx.beginPath();
        ctx.moveTo(scooterX - 60 - s * 25, scooterY - 10 + s * 12);
        ctx.lineTo(scooterX - 110 - s * 30, scooterY - 10 + s * 12);
        ctx.stroke();
      }

      // Safe Escape Banner
      ctx.fillStyle = 'rgba(22, 163, 74, 0.9)';
      ctx.beginPath();
      ctx.roundRect(280, 140, 400, 38, 8);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 18px sans-serif';
      ctx.fillText('DISPATCHED! SCOOTER OUT SAFELY', 480, 159);
    }

    // 4. Crashed State Overlay: Health Inspector Slams Red Violation Notice
    if (crashed) {
      // Red siren strobe on whole screen
      const strobe = Math.sin(age * 18) > 0 ? 0.35 : 0.15;
      ctx.fillStyle = `rgba(239, 68, 68, ${strobe})`;
      ctx.fillRect(0, 0, 960, 540);

      // Inspector clipboard silhouette on right
      ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
      ctx.beginPath();
      ctx.roundRect(680, 80, 220, 340, 12);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 16px sans-serif';
      ctx.fillText('DEPT OF HEALTH', 790, 115);
      ctx.font = '600 12px monospace';
      ctx.fillStyle = '#cbd5e1';
      ctx.fillText('CRITICAL VIOLATIONS:', 790, 145);
      ctx.fillText('• 19 BRANDS / 1 TOASTER', 790, 175);
      ctx.fillText('• FRYER TEMP 390°C', 790, 205);
      ctx.fillText('• SCOOTER GRIDLOCK', 790, 235);
      ctx.fillText('• IMMEDIATE CEASE & DESIST', 790, 265);

      // Giant slanted Grade F Shut Down Sticker
      ctx.save();
      ctx.translate(480, 250);
      ctx.rotate(-0.16);
      const stampPop = clamp01(age / 0.18);
      ctx.scale(stampPop, stampPop);

      // Sticker background
      ctx.fillStyle = '#dc2626';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.roundRect(-260, -80, 520, 160, 16);
      ctx.fill();
      ctx.stroke();

      // Sticker typography
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 68px system-ui, sans-serif';
      ctx.fillText('GRADE F', 0, -25);
      ctx.font = '800 28px monospace';
      ctx.fillText('SHUT DOWN BY INSPECTOR', 0, 35);
      ctx.restore();
    }

    // Bottom depth indicator bar
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.fillRect(0, 532, 960, 8);
    ctx.fillStyle = COLOURS.gold;
    ctx.fillRect(0, 532, 960 * depth, 8);

    ctx.restore();
  }

  return { draw };
}
