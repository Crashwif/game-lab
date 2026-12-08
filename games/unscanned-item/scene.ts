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

const MILESTONES: [x100: number, caption: string][] = [
  [120, 'First barcode scans with crisp beep'],
  [150, 'Reusable tote bag placed on scale'],
  [200, 'Machine doubts the weight of a single plum'],
  [250, 'Supervisor keycard light flashes amber'],
  [300, 'Red strobe lights activate above kiosk'],
  [500, 'Robotic voice repeats warning at 120dB'],
  [1000, 'Entire store pauses to stare at your kiosk'],
  [10000, 'Loss prevention team deploys caution tape'],
  [100000, 'SWAT team of cashiers forms a tactical ring'],
  [1000000, 'Register ascends into pure automated retail orbit'],
];

const COLOURS = {
  bgTop: '#0b101d',
  bgFloor: '#182030',
  kioskBody: '#2a3547',
  kioskBezel: '#1a2230',
  metalScale: '#94a3b8',
  scaleTrim: '#cbd5e1',
  scannerGlow: '#00e5ff',
  scannerLaser: '#ff2d55',
  alertRed: '#ff1744',
  alertYellow: '#ffea00',
  safeGreen: '#00e676',
  textMain: '#f8fafc',
  textMuted: '#94a3b8',
};

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function stakeLine(view: SceneView): [text: string, colour: string] {
  const crashed = view.phase === 'crashed';
  if (view.cashoutX100 !== null) {
    return [`RECEIPT ACQUIRED AT ${formatX(view.cashoutX100)} · STROLLING OUT FREE`, COLOURS.safeGreen];
  }
  if (view.stake === null) {
    return [crashed ? 'Kiosk locked down · just watching' : 'Spectating checkout line · no credits in bag', COLOURS.textMuted];
  }
  if (crashed) return [`BAGGING VIOLATION: ${credits(view.stake)} seized by terminal`, COLOURS.alertRed];
  return [`Bagging rapidly · ${credits(view.stake)} on the scale plate`, COLOURS.scannerGlow];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'techno', crash: 'siren' });

  let previousPhase: SceneView['phase'] | null = null;
  let previousCashout: number | null = null;
  let previousMilestone = 0;
  let lastScanTick = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const cashedOut = view.cashoutX100 !== null;
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(Math.max(1, view.currentX100 / 100)) / 3);
    audio.update(view.phase, tension);

    const milestoneIndex = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;

    // Audio cues
    if (previousPhase !== null && running && cashedOut && previousCashout === null) {
      audio.cashout();
      audio.fx('kaching', 0.85);
      audio.fx('door', 0.6);
    }
    if (crashed && previousPhase !== 'crashed') {
      audio.crash('siren', previousPhase === null || view.crashAge > 1500);
    }
    if (running && previousPhase === 'running') {
      if (milestoneIndex > previousMilestone) {
        audio.milestone(milestoneIndex);
        audio.fx('beep', 0.7 + 0.3 * tension);
      }
      const scanPeriod = Math.max(120, 500 - tension * 360);
      if (now - lastScanTick > scanPeriod && !cashedOut) {
        lastScanTick = now;
        audio.fx('click', 0.3 + 0.4 * tension);
      }
    }
    previousPhase = view.phase;
    previousCashout = view.cashoutX100;
    previousMilestone = milestoneIndex;

    const crashAgeSec = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shakeMag = crashed ? 14 * clamp01(1 - crashAgeSec / 0.7) ** 2 : (running ? tension * 3 : 0);
    const shakeX = shakeMag ? (Math.sin(now * 0.08) * 0.7 + Math.sin(now * 0.03) * 0.3) * shakeMag : 0;
    const shakeY = shakeMag ? (Math.cos(now * 0.09) * 0.7 + Math.cos(now * 0.04) * 0.3) * shakeMag : 0;

    ctx.save();
    ctx.translate(shakeX, shakeY);

    // 1. Background: Supermarket self-checkout aisle with overhead neon strips
    const bgGrad = ctx.createLinearGradient(0, 0, 0, 540);
    bgGrad.addColorStop(0, COLOURS.bgTop);
    bgGrad.addColorStop(0.68, '#141d2d');
    bgGrad.addColorStop(0.7, '#1e293b');
    bgGrad.addColorStop(1, COLOURS.bgFloor);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 960, 540);

    // Supermarket floor tiles
    ctx.strokeStyle = '#263449';
    ctx.lineWidth = 1;
    for (let x = -80; x < 1040; x += 80) {
      ctx.beginPath();
      ctx.moveTo(x + (x - 480) * 0.4, 380);
      ctx.lineTo(x + (x - 480) * 1.5, 540);
      ctx.stroke();
    }
    for (let y = 380; y <= 540; y += 38) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(960, y);
      ctx.stroke();
    }

    // Overhead aisle lights
    for (let i = 0; i < 3; i++) {
      const lx = 200 + i * 280;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.fillRect(lx - 60, 10, 120, 8);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.02)';
      ctx.beginPath();
      ctx.moveTo(lx - 60, 18);
      ctx.lineTo(lx + 60, 18);
      ctx.lineTo(lx + 130, 260);
      ctx.lineTo(lx - 130, 260);
      ctx.closePath();
      ctx.fill();
    }

    // 2. Self-Checkout Kiosk Machine (Center-Right: 400 to 760)
    // Main kiosk pedestal
    ctx.fillStyle = COLOURS.kioskBody;
    ctx.beginPath();
    ctx.roundRect(460, 150, 320, 240, 16);
    ctx.fill();
    ctx.strokeStyle = '#3e4e68';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Touchscreen Terminal Bezel
    ctx.fillStyle = COLOURS.kioskBezel;
    ctx.beginPath();
    ctx.roundRect(480, 165, 280, 150, 10);
    ctx.fill();

    // Touchscreen Content
    const screenGrad = ctx.createLinearGradient(490, 175, 750, 305);
    if (crashed) {
      screenGrad.addColorStop(0, '#7f1d1d');
      screenGrad.addColorStop(1, '#450a0a');
    } else if (cashedOut) {
      screenGrad.addColorStop(0, '#064e3b');
      screenGrad.addColorStop(1, '#022c22');
    } else {
      screenGrad.addColorStop(0, '#0f2942');
      screenGrad.addColorStop(1, '#0a192f');
    }
    ctx.fillStyle = screenGrad;
    ctx.beginPath();
    ctx.roundRect(488, 173, 264, 134, 8);
    ctx.fill();

    // Terminal Light Bar / Strobe atop kiosk
    const strobeTime = now * 0.015;
    const isStrobeActive = crashed || tension > 0.5;
    const strobeColor = crashed
      ? (Math.floor(strobeTime * 2) % 2 === 0 ? COLOURS.alertRed : '#450a0a')
      : (tension > 0.65 ? (Math.floor(strobeTime) % 2 === 0 ? COLOURS.alertYellow : '#713f12') : COLOURS.scannerGlow);

    ctx.fillStyle = strobeColor;
    ctx.beginPath();
    ctx.roundRect(570, 134, 100, 14, 7);
    ctx.fill();
    if (isStrobeActive) {
      ctx.shadowColor = strobeColor;
      ctx.shadowBlur = 24;
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    // Metal Bagging Scale Plate (Bottom Left of Kiosk: 330 to 520)
    const scaleJitter = running ? Math.sin(now * 0.05) * tension * 4 : 0;
    ctx.fillStyle = COLOURS.metalScale;
    ctx.beginPath();
    ctx.roundRect(310, 360 + scaleJitter, 210, 26, 6);
    ctx.fill();
    ctx.fillStyle = COLOURS.scaleTrim;
    ctx.fillRect(320, 364 + scaleJitter, 190, 4);

    // Sensor Load-Cell springs under the scale
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 3;
    for (const sx of [345, 415, 485]) {
      ctx.beginPath();
      ctx.moveTo(sx, 386 + scaleJitter);
      ctx.lineTo(sx - 4, 394);
      ctx.lineTo(sx + 4, 402);
      ctx.lineTo(sx, 410);
      ctx.stroke();
    }

    // Items on Scale (piles grow as multiplier rises)
    const itemCount = Math.min(6, Math.floor(tension * 7) + (running ? 1 : 0));
    // Tote bag base
    ctx.fillStyle = '#2563eb';
    ctx.beginPath();
    ctx.roundRect(340, 310 + scaleJitter, 80, 50, 4);
    ctx.fill();
    // Tote handles
    ctx.strokeStyle = '#1d4ed8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(380, 310 + scaleJitter, 18, Math.PI, 0);
    ctx.stroke();

    // Groceries peeking out
    if (itemCount >= 2) {
      // Cereal box
      ctx.fillStyle = '#f97316';
      ctx.fillRect(355, 275 + scaleJitter, 28, 45);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(358, 280 + scaleJitter, 22, 10);
    }
    if (itemCount >= 3) {
      // Plum / Fruit
      ctx.fillStyle = '#7e22ce';
      ctx.beginPath();
      ctx.arc(400, 320 + scaleJitter, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#15803d';
      ctx.fillRect(399, 305 + scaleJitter, 3, 6);
    }
    if (itemCount >= 4) {
      // Soda can / Milk
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.roundRect(435, 305 + scaleJitter, 26, 55, 4);
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(435, 322 + scaleJitter, 26, 8);
    }

    // Barcode scanner red laser beam
    const laserSweeping = running && !cashedOut;
    if (laserSweeping) {
      const laserY = 320 + Math.sin(now * 0.02) * 35;
      ctx.strokeStyle = COLOURS.scannerLaser;
      ctx.lineWidth = 2.5;
      ctx.shadowColor = '#ff2d55';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(330, laserY);
      ctx.lineTo(470, laserY + 10);
      ctx.stroke();
      ctx.shadowBlur = 0;
    }

    // 3. Protagonist Shopper (Left: 120 to 290)
    const shopperX = 210;
    const shopperY = 320;
    const sweatAmount = tension;
    const shopperBob = running ? Math.sin(now * 0.015) * (2 + tension * 4) : 0;

    // Shopper Body / Hoodie
    ctx.fillStyle = cashedOut ? '#10b981' : (crashed ? '#64748b' : '#3b82f6');
    ctx.beginPath();
    ctx.ellipse(shopperX, shopperY + 110 + shopperBob, 46, 68, 0, 0, Math.PI * 2);
    ctx.fill();

    // Shopper Head
    ctx.fillStyle = '#ffdfba'; // Skin tone
    ctx.beginPath();
    ctx.arc(shopperX, shopperY + shopperBob, 32, 0, Math.PI * 2);
    ctx.fill();

    // Shopper Hair
    ctx.fillStyle = '#472a17';
    ctx.beginPath();
    ctx.arc(shopperX, shopperY - 8 + shopperBob, 33, Math.PI, Math.PI * 2);
    ctx.fill();

    // Shopper Eyes
    const eyeOffset = cashedOut ? -2 : (crashed ? 0 : 2);
    ctx.fillStyle = '#0f172a';
    if (cashedOut) {
      // Happy arcs
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(shopperX + 10, shopperY - 2 + shopperBob, 6, Math.PI * 1.1, Math.PI * 1.9);
      ctx.arc(shopperX + 24, shopperY - 2 + shopperBob, 6, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    } else if (crashed) {
      // X X eyes
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 3;
      for (const ex of [shopperX + 10, shopperX + 24]) {
        ctx.beginPath();
        ctx.moveTo(ex - 4, shopperY - 6 + shopperBob);
        ctx.lineTo(ex + 4, shopperY + 2 + shopperBob);
        ctx.moveTo(ex + 4, shopperY - 6 + shopperBob);
        ctx.lineTo(ex - 4, shopperY + 2 + shopperBob);
        ctx.stroke();
      }
    } else {
      // Wide stressed staring eyes
      const eyeWide = 4 + tension * 3;
      ctx.beginPath();
      ctx.arc(shopperX + 10 + eyeOffset, shopperY - 2 + shopperBob, eyeWide, 0, Math.PI * 2);
      ctx.arc(shopperX + 24 + eyeOffset, shopperY - 2 + shopperBob, eyeWide, 0, Math.PI * 2);
      ctx.fill();
    }

    // Shopper Mouth
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    if (cashedOut) {
      ctx.arc(shopperX + 18, shopperY + 12 + shopperBob, 9, 0.1 * Math.PI, 0.9 * Math.PI);
    } else if (crashed) {
      ctx.arc(shopperX + 18, shopperY + 18 + shopperBob, 10, 1.1 * Math.PI, 1.9 * Math.PI);
    } else {
      // Wavy panicked grimace
      const mouthWobble = Math.sin(now * 0.04) * (2 + tension * 4);
      ctx.moveTo(shopperX + 10, shopperY + 14 + shopperBob + mouthWobble);
      ctx.lineTo(shopperX + 18, shopperY + 14 + shopperBob - mouthWobble);
      ctx.lineTo(shopperX + 26, shopperY + 14 + shopperBob + mouthWobble);
    }
    ctx.stroke();

    // Sweat beads flying off when high tension
    if (running && sweatAmount > 0.25) {
      ctx.fillStyle = '#38bdf8';
      const sweatDropCount = Math.floor(sweatAmount * 4);
      for (let s = 0; s < sweatDropCount; s++) {
        const dropX = shopperX - 25 - s * 14 + Math.sin(now * 0.01 + s) * 6;
        const dropY = shopperY - 10 + ((now * 0.15 + s * 30) % 50);
        ctx.beginPath();
        ctx.arc(dropX, dropY, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Hand holding barcode scanner gun
    ctx.fillStyle = '#ffdfba';
    const handX = shopperX + 54;
    const handY = shopperY + 50 + shopperBob;
    ctx.beginPath();
    ctx.arc(handX, handY, 11, 0, Math.PI * 2);
    ctx.fill();

    // Scanner Gun
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.roundRect(handX + 6, handY - 12, 28, 16, 4);
    ctx.fill();
    ctx.fillStyle = COLOURS.scannerGlow;
    ctx.fillRect(handX + 32, handY - 10, 4, 12);

    // 4. Periphery Supervisors / Loss Prevention clerks lurking in shadows
    const supervisorVis = crashed ? 1 : clamp01(tension * 1.4 - 0.2);
    if (supervisorVis > 0) {
      ctx.save();
      ctx.globalAlpha = supervisorVis;
      // Supervisor 1 (Far right)
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.ellipse(870, 360, 35, 75, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(870, 270, 24, 0, Math.PI * 2);
      ctx.fill();
      // Glowing keycard in hand
      ctx.fillStyle = crashed ? COLOURS.alertRed : COLOURS.alertYellow;
      ctx.shadowColor = ctx.fillStyle;
      ctx.shadowBlur = 10;
      ctx.fillRect(835, 330, 20, 28);
      ctx.shadowBlur = 0;
      // Badge text
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 8px monospace';
      ctx.fillText('STAFF', 837, 344);

      // Supervisor 2 (Creeping on far left)
      if (tension > 0.6 || crashed) {
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.ellipse(70, 370, 30, 70, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(70, 285, 20, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 5. Printed Receipt banner on cashout
    if (cashedOut) {
      ctx.save();
      const receiptX = 580;
      const receiptY = 220;
      ctx.fillStyle = '#f8fafc';
      ctx.shadowColor = 'rgba(0, 230, 118, 0.5)';
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.roundRect(receiptX - 60, receiptY, 120, 110, 4);
      ctx.fill();
      ctx.shadowBlur = 0;

      ctx.fillStyle = '#0f172a';
      ctx.textAlign = 'center';
      ctx.font = '800 12px monospace';
      ctx.fillText('*** APPROVED ***', receiptX, receiptY + 22);
      ctx.font = '700 11px monospace';
      ctx.fillText(`PAID: ${formatX(view.cashoutX100 ?? 100)}`, receiptX, receiptY + 44);
      ctx.fillText('THANK YOU', receiptX, receiptY + 66);
      ctx.font = '900 16px monospace';
      ctx.fillStyle = '#059669';
      ctx.fillText('HAVE A NICE DAY', receiptX, receiptY + 92);
      ctx.restore();
    }

    // 6. Crashed Lockdown Banner
    if (crashed) {
      ctx.save();
      const flash = Math.floor(crashAgeSec * 8) % 2 === 0;
      ctx.fillStyle = flash ? 'rgba(255, 23, 68, 0.35)' : 'rgba(0, 0, 0, 0.55)';
      ctx.fillRect(0, 0, 960, 540);

      // Warning Strobe Banner across center
      ctx.fillStyle = '#b91c1c';
      ctx.fillRect(0, 175, 960, 70);
      ctx.fillStyle = '#ff1744';
      ctx.fillRect(0, 180, 960, 60);

      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '900 32px ui-monospace, monospace';
      ctx.shadowColor = '#000000';
      ctx.shadowBlur = 8;
      ctx.fillText('⚠️ UNEXPECTED ITEM IN BAGGING AREA ⚠️', 480, 210);
      ctx.font = '700 16px ui-monospace, monospace';
      ctx.fillText('PLEASE WAIT FOR STORE ASSISTANCE · TERMINAL LOCKED', 480, 232);
      ctx.shadowBlur = 0;
      ctx.restore();
    }

    // 7. Heads Up Display (HUD) & Multiplier readouts
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Game Title & Tagline
    ctx.fillStyle = COLOURS.textMain;
    ctx.font = '900 38px system-ui, sans-serif';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.7)';
    ctx.shadowBlur = 6;
    ctx.fillText('UNSCANNED ITEM PANIC', 480, 42);

    ctx.font = '600 15px system-ui, sans-serif';
    ctx.fillStyle = COLOURS.textMuted;
    ctx.fillText('HYPERSENSITIVE WEIGHT SENSOR RUNNER · CASH OUT BEFORE RED LOCKDOWN', 480, 74);
    ctx.shadowBlur = 0;

    // Center Multiplier display inside / floating over kiosk screen
    const multiPunch = crashed ? (1 - clamp01((crashAgeSec - 0.1) / 0.3)) * 0.25 : 0;
    const multiColor = crashed ? COLOURS.alertRed : (cashedOut ? COLOURS.safeGreen : COLOURS.scannerGlow);

    ctx.fillStyle = multiColor;
    ctx.font = `900 ${76 * (1 + multiPunch)}px ui-monospace, monospace`;
    ctx.shadowColor = multiColor;
    ctx.shadowBlur = 14;
    ctx.fillText(formatX(view.currentX100), 620, 235);
    ctx.shadowBlur = 0;

    // Weight Sensor Gauge Meter Bar (Bottom of HUD)
    const barX = 280;
    const barY = 100;
    const barW = 400;
    const barH = 12;
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW, barH, 6);
    ctx.fill();

    const gaugeFill = clamp01(tension * 0.9 + depth * 0.1);
    const gaugeGrad = ctx.createLinearGradient(barX, barY, barX + barW, barY);
    gaugeGrad.addColorStop(0, '#00e5ff');
    gaugeGrad.addColorStop(0.6, '#eab308');
    gaugeGrad.addColorStop(1, '#ff1744');
    ctx.fillStyle = gaugeGrad;
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW * gaugeFill, barH, 6);
    ctx.fill();

    ctx.fillStyle = COLOURS.textMuted;
    ctx.font = '700 11px ui-monospace, monospace';
    ctx.fillText(`SCALE TOLERANCE SENSITIVITY: ${(gaugeFill * 100).toFixed(0)}%`, 480, barY + 22);

    // Milestone ticker caption
    const activeMilestone = running ? MILESTONES[milestoneIndex - 1] : undefined;
    const milestoneText = activeMilestone ? activeMilestone[1] : (crashed ? 'EMPLOYEE ASSISTANCE SUMMONED' : 'Awaiting next shopper...');
    ctx.fillStyle = crashed ? COLOURS.alertRed : (cashedOut ? COLOURS.safeGreen : COLOURS.textMain);
    ctx.font = '700 24px system-ui, sans-serif';
    ctx.fillText(milestoneText, 480, 460);

    // Stake line
    const [lineText, lineCol] = stakeLine(view);
    ctx.fillStyle = lineCol;
    ctx.font = '700 18px ui-monospace, monospace';
    ctx.fillText(lineText, 480, 500);

    ctx.restore();
  }

  return { draw };
}
