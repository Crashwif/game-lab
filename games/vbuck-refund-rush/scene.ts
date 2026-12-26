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

const MILESTONES: [number, string][] = [
  [120, 'Accidental battle pass purchase registered'],
  [150, 'FTC settlement check drafted in court'],
  [200, "Mom's stolen credit card charges reversed"],
  [250, 'Lobby store dark patterns detected by feds'],
  [300, 'Automated class action refund pipeline opens'],
  [500, '48 million dollars dumped into your cart'],
  [1000, 'Epic Games legal team submits written apology'],
  [10000, 'Federal regulators seize the virtual item shop'],
  [100000, 'Every emote on the planet refunded in cold cash'],
  [1000000, 'You buy the entire Unreal Engine out of spite'],
];

const COLOURS = {
  bgTop: '#0b0826',
  bgBot: '#1f1042',
  neonCyan: '#00f3ff',
  neonPink: '#ff2a85',
  neonGold: '#ffe600',
  emerald: '#10f08a',
  banRed: '#ff2040',
  text: '#f4f6ff',
  subText: '#98a2c8',
};

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function stakeLine(view: SceneView): [string, string] {
  if (view.cashoutX100 !== null) {
    return [`REFUND APPROVED AT ${formatX(view.cashoutX100)} · FTC CHECK SECURED!`, COLOURS.emerald];
  }
  if (view.stake === null) {
    return [view.phase === 'crashed' ? 'Watched the banhammer strike · zero lost' : 'Spectating lobby · no credits locked', COLOURS.subText];
  }
  if (view.phase === 'crashed') {
    return [`TRANSACTION DENIED · ${credits(view.stake)} trapped in default skin`, COLOURS.banRed];
  }
  return [`REFUND IN FLIGHT · ${credits(view.stake)} ESCAPING DARK PATTERNS`, COLOURS.neonCyan];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'chiptune', crash: 'shatter' });
  let prevPhase: SceneView['phase'] | null = null;
  let prevCashout: number | null = null;
  let prevMilestone = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, _now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const cashedOut = view.cashoutX100 !== null;
    const tension = clamp01(1 - 100 / view.currentX100);
    const speed = running ? 1 + tension * 3 : crashed ? 0.2 : 0.6;
    const timeSec = view.elapsed / 1000;
    const crashAgeSec = Math.max(0, view.crashAge / 1000);

    audio.update(view.phase, tension);
    const milestoneCount = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;

    if (prevPhase !== null && running && cashedOut && prevCashout === null) {
      audio.cashout();
      audio.fx('kaching', 0.9);
    }
    if (crashed && prevPhase !== 'crashed') {
      audio.crash('shatter', prevPhase === null || view.crashAge > 1500);
      audio.fx('scream', 0.8);
    }
    if (running && prevPhase === 'running' && milestoneCount > prevMilestone) {
      audio.milestone(milestoneCount);
      audio.fx('coin', 0.7);
    }

    prevPhase = view.phase;
    prevCashout = view.cashoutX100;
    prevMilestone = milestoneCount;

    // Camera shake on crash
    const shake = crashed ? Math.max(0, 1 - crashAgeSec / 0.6) * 14 : 0;
    const shakeX = shake ? (Math.sin(crashAgeSec * 70) * shake) : 0;
    const shakeY = shake ? (Math.cos(crashAgeSec * 60) * shake) : 0;

    ctx.save();
    ctx.translate(shakeX, shakeY);

    // 1. Neon Battle Bus Slipstream Sky
    const bgGrad = ctx.createLinearGradient(0, 0, 0, 540);
    bgGrad.addColorStop(0, COLOURS.bgTop);
    bgGrad.addColorStop(0.65, COLOURS.bgBot);
    bgGrad.addColorStop(1, '#050212');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 960, 540);

    // Neon speedstream lines & grid
    ctx.save();
    ctx.lineWidth = 2;
    for (let i = 0; i < 18; i++) {
      const lineOffset = (i * 55 + view.elapsed * 0.4 * speed) % 960;
      const alpha = 0.12 + 0.2 * Math.sin(i + timeSec * 4);
      ctx.strokeStyle = i % 2 === 0 ? `rgba(0, 243, 255, ${alpha})` : `rgba(255, 42, 133, ${alpha})`;
      ctx.beginPath();
      ctx.moveTo(960 - lineOffset, 40 + i * 16);
      ctx.lineTo(960 - lineOffset - 120 * speed, 500 - (i % 5) * 40);
      ctx.stroke();
    }
    // Neon floor grid
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(120, 80, 255, 0.35)';
    for (let y = 380; y <= 540; y += 30) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(960, y);
      ctx.stroke();
    }
    for (let x = -80; x < 1040; x += 60) {
      const scrollX = (x - (view.elapsed * 0.3 * speed) % 60);
      ctx.beginPath();
      ctx.moveTo(scrollX + 60, 380);
      ctx.lineTo(scrollX * 1.5 - 200, 540);
      ctx.stroke();
    }
    ctx.restore();

    // 2. Flying Dark-Pattern Popups & FTC envelopes
    const popups = [
      { text: '⚠️ ACCIDENTAL 1-CLICK BUY!', col: COLOURS.neonPink, size: 140 },
      { text: '⚖️ FTC REFUND ENVELOPE', col: COLOURS.emerald, size: 160 },
      { text: '⚡ LIMITED BUNDLE 9999 V-BUCKS', col: COLOURS.neonGold, size: 170 },
      { text: '🔒 UNVERIFIED PARENTAL PIN', col: COLOURS.neonCyan, size: 150 },
    ];
    for (let i = 0; i < popups.length; i++) {
      const p = popups[i]!;
      const travel = (view.elapsed * (0.2 + i * 0.08) * speed + i * 260) % 1160;
      const px = 1000 - travel;
      const py = 90 + (i * 65);
      if (px > -180 && px < 980) {
        ctx.save();
        ctx.translate(px, py + Math.sin(timeSec * 3 + i) * 12);
        ctx.fillStyle = 'rgba(15, 10, 35, 0.75)';
        ctx.strokeStyle = p.col;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(-8, -14, p.size, 26, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = p.col;
        ctx.font = '700 11px ui-monospace, monospace';
        ctx.fillText(p.text, 0, 4);
        ctx.restore();
      }
    }

    // 3. Protagonist: Armored Shopping Cart & Kid
    const cartBaseX = 380;
    const cartBob = running ? Math.sin(timeSec * (8 + tension * 12)) * 6 : 0;
    const cartBaseY = 370 + cartBob;

    if (!crashed && !cashedOut) {
      // Thruster Flame
      ctx.save();
      const flameLen = 40 + tension * 60 + Math.random() * 20;
      const thrusterGrad = ctx.createLinearGradient(cartBaseX - 50, cartBaseY + 15, cartBaseX - 50 - flameLen, cartBaseY + 15);
      thrusterGrad.addColorStop(0, COLOURS.neonCyan);
      thrusterGrad.addColorStop(0.5, COLOURS.neonPink);
      thrusterGrad.addColorStop(1, 'transparent');
      ctx.fillStyle = thrusterGrad;
      ctx.beginPath();
      ctx.moveTo(cartBaseX - 50, cartBaseY + 5);
      ctx.lineTo(cartBaseX - 50 - flameLen, cartBaseY + 15);
      ctx.lineTo(cartBaseX - 50, cartBaseY + 25);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Cart body & wheels
      ctx.save();
      ctx.translate(cartBaseX, cartBaseY);

      // Rocket Booster Cylinder
      ctx.fillStyle = '#4a5568';
      ctx.fillRect(-52, 6, 24, 18);
      ctx.fillStyle = COLOURS.neonCyan;
      ctx.fillRect(-48, 9, 16, 12);

      // Wire shopping cart basket
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-35, -20);
      ctx.lineTo(45, -20);
      ctx.lineTo(35, 20);
      ctx.lineTo(-30, 20);
      ctx.closePath();
      ctx.stroke();
      // Cart grid lines
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = 'rgba(255,255,255,0.4)';
      for (let gx = -20; gx < 35; gx += 14) {
        ctx.beginPath();
        ctx.moveTo(gx, -20);
        ctx.lineTo(gx - 4, 20);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(-32, 0);
      ctx.lineTo(40, 0);
      ctx.stroke();

      // Piled glowing V-Bucks in cart
      const coinCount = Math.min(18, 5 + Math.floor(tension * 15));
      for (let c = 0; c < coinCount; c++) {
        const cx = -20 + (c % 5) * 11 + (c > 5 ? 4 : 0);
        const cy = 10 - Math.floor(c / 5) * 11;
        ctx.fillStyle = COLOURS.neonCyan;
        ctx.beginPath();
        ctx.arc(cx, cy, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 8px sans-serif';
        ctx.fillText('V', cx - 3, cy + 3);
      }

      // Wheels
      const spin = (view.elapsed * 0.03 * speed) % (Math.PI * 2);
      for (const wx of [-20, 25]) {
        ctx.save();
        ctx.translate(wx, 28);
        ctx.rotate(spin);
        ctx.fillStyle = '#2d3748';
        ctx.beginPath();
        ctx.arc(0, 0, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = COLOURS.neonPink;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-9, 0);
        ctx.lineTo(9, 0);
        ctx.moveTo(0, -9);
        ctx.lineTo(0, 9);
        ctx.stroke();
        ctx.restore();
      }

      // Gamer Kid Character
      ctx.fillStyle = '#f6ad55'; // Head
      ctx.beginPath();
      ctx.arc(0, -42, 14, 0, Math.PI * 2);
      ctx.fill();
      // Gamer Headset
      ctx.strokeStyle = COLOURS.neonPink;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, -44, 16, Math.PI, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = COLOURS.neonPink;
      ctx.fillRect(-18, -48, 6, 12);
      ctx.fillRect(12, -48, 6, 12);
      // Sweating / panicking eyes
      ctx.fillStyle = '#1a202c';
      ctx.fillRect(-6, -45, 3, 5);
      ctx.fillRect(4, -45, 3, 5);
      // Hoodie Body
      ctx.fillStyle = '#4c51bf';
      ctx.fillRect(-12, -28, 24, 20);
      // Arms gripping handlebar
      ctx.strokeStyle = '#4c51bf';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-4, -22);
      ctx.lineTo(24, -18);
      ctx.stroke();
      ctx.restore();
    } else if (cashedOut) {
      // 4. Cashout Victory: Kid parachuting down with FTC Settlement Check!
      const floatAge = Math.min(1.5, (view.elapsed - (view.cashoutX100 ?? 0)) / 1000);
      const kidY = cartBaseY - 60 - floatAge * 20 + Math.sin(timeSec * 4) * 8;
      ctx.save();
      ctx.translate(cartBaseX + 60, kidY);

      // Parachute canopy
      ctx.fillStyle = COLOURS.emerald;
      ctx.beginPath();
      ctx.arc(0, -80, 50, Math.PI, 0);
      ctx.fill();
      // Parachute lines
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-50, -80);
      ctx.lineTo(0, -30);
      ctx.moveTo(50, -80);
      ctx.lineTo(0, -30);
      ctx.moveTo(0, -80);
      ctx.lineTo(0, -30);
      ctx.stroke();

      // FTC Government Settlement Check
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#276749';
      ctx.lineWidth = 2;
      ctx.fillRect(-45, -30, 90, 48);
      ctx.strokeRect(-45, -30, 90, 48);
      ctx.fillStyle = '#22543d';
      ctx.font = '700 8px sans-serif';
      ctx.fillText('⚖️ UNITED STATES FTC', -40, -18);
      ctx.fillText('OFFICIAL REFUND CHECK', -40, -8);
      ctx.fillStyle = '#c53030';
      ctx.font = '900 11px ui-monospace, monospace';
      ctx.fillText(`$ ${(view.cashoutX100 ?? 100) * 12}.00`, -38, 10);

      // Joyful Gamer Kid
      ctx.fillStyle = '#f6ad55';
      ctx.beginPath();
      ctx.arc(0, 32, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#38a169'; // smiling eyes
      ctx.font = '12px sans-serif';
      ctx.fillText('^‿^', -10, 35);
      ctx.restore();
    } else {
      // 5. Crashed State: Transaction Denied modal & shattered debris
      ctx.save();
      ctx.translate(cartBaseX, cartBaseY);
      // Shattered debris flying out
      for (let i = 0; i < 8; i++) {
        const angle = (i * Math.PI) / 4 + crashAgeSec * 3;
        const dist = Math.min(140, crashAgeSec * 160);
        ctx.fillStyle = i % 2 === 0 ? COLOURS.banRed : '#718096';
        ctx.fillRect(Math.cos(angle) * dist, Math.sin(angle) * dist, 12, 8);
      }
      ctx.restore();

      // Huge "TRANSACTION DENIED / ACCOUNT BANNED" modal
      const modalAlpha = clamp01(crashAgeSec * 3);
      ctx.save();
      ctx.globalAlpha = modalAlpha;
      ctx.fillStyle = 'rgba(20, 0, 8, 0.88)';
      ctx.strokeStyle = COLOURS.banRed;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(260, 260, 440, 150, 12);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = COLOURS.banRed;
      ctx.font = '900 24px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('❌ TRANSACTION DENIED', 480, 305);

      ctx.fillStyle = '#f7fafc';
      ctx.font = '600 14px system-ui, sans-serif';
      ctx.fillText('Dark Pattern Settlement Revoked by Lobby Store', 480, 338);

      ctx.fillStyle = COLOURS.subText;
      ctx.font = '500 13px system-ui, sans-serif';
      ctx.fillText('Trapped forever in non-refundable Default Skin #001', 480, 365);
      ctx.fillText('Mom notified via text message · Banhammer active', 480, 385);
      ctx.restore();
    }

    // 6. Main HUD: Multiplier & Badges
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Game Title & Subtitle
    ctx.fillStyle = COLOURS.neonCyan;
    ctx.font = '900 28px ui-monospace, monospace';
    ctx.shadowColor = 'rgba(0, 243, 255, 0.6)';
    ctx.shadowBlur = 12;
    ctx.fillText('V-BUCK REFUND RUSH', 480, 42);
    ctx.shadowBlur = 0;

    ctx.fillStyle = COLOURS.subText;
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillText('FTC CLASS ACTION SETTLEMENT ESCAPE RUN', 480, 70);

    // Multiplier Display
    const multCol = crashed ? COLOURS.banRed : cashedOut ? COLOURS.emerald : COLOURS.neonGold;
    ctx.fillStyle = multCol;
    ctx.shadowColor = multCol;
    ctx.shadowBlur = running ? 15 + tension * 15 : 0;
    ctx.font = `900 ${running ? 82 + tension * 14 : 78}px ui-monospace, monospace`;
    ctx.fillText(formatX(view.currentX100), 480, 150);
    ctx.shadowBlur = 0;

    // Milestone Ticker
    const currentMilestone = running ? MILESTONES[milestoneCount - 1] : undefined;
    const tickerText = currentMilestone ? `🚨 ${currentMilestone[1]}` : (crashed ? '⚠️ LOBBY STORE POLICIES ENFORCED' : 'AWAITING ITEM SHOP CLEARANCE');
    ctx.fillStyle = running ? COLOURS.neonPink : COLOURS.subText;
    ctx.font = '700 16px system-ui, sans-serif';
    ctx.fillText(tickerText, 480, 215);

    // Stake / Player Status Bar
    const [statusText, statusCol] = stakeLine(view);
    ctx.fillStyle = statusCol;
    ctx.font = '700 17px ui-monospace, monospace';
    ctx.fillText(statusText, 480, 495);

    ctx.restore();
  }

  return { draw };
}
