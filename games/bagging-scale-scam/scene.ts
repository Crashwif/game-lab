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
  bg: '#141824',
  tileA: '#1e2436',
  tileB: '#181e2e',
  text: '#f1f5f9',
  muted: '#94a3b8',
  scaleSilver: '#cbd5e1',
  scaleDark: '#475569',
  scannerRed: '#ef4444',
  bagPlastic: 'rgba(255, 255, 255, 0.65)',
  strobeYellow: '#f59e0b',
  strobeRed: '#dc2626',
  approvedGreen: '#22c55e',
  accent: '#38bdf8',
  crashed: '#f43f5e',
};

const MILESTONES: [x100: number, caption: string][] = [
  [120, 'Organic banana entered as regular Russet potato'],
  [150, 'Scale registers weight flicker but passes'],
  [200, 'Double-scanned soda barcode deftly removed'],
  [250, 'Bagging platform wobbles under heavy canned soup'],
  [300, 'Automated voice pauses with menacing tone'],
  [500, 'Suspicious 2-ounce spice jar balanced on edge'],
  [1000, 'Kiosk flashes yellow, then clears itself'],
  [10000, 'Entire monthly grocery haul loaded without clerk'],
  [100000, 'Barcode scanner achieves clairvoyant sync'],
  [1000000, 'Automated register bows to your master taring'],
];

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function stakeLine(view: SceneView): [string, string] {
  if (view.cashoutX100 !== null) {
    return [`RECEIPT ISSUED AT ${formatX(view.cashoutX100)} · EXIT APPROVED`, COLOURS.approvedGreen];
  }
  if (view.stake === null) {
    return [view.phase === 'crashed' ? 'Scale breached · spectator mode' : 'Approaching kiosk · no credits placed', COLOURS.muted];
  }
  if (view.phase === 'crashed') {
    return [`Scale triggered! ${credits(view.stake)} confiscated by clerk`, COLOURS.crashed];
  }
  return [`BAGGING IN PROGRESS · ${credits(view.stake)} ON SCALE`, COLOURS.accent];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'techno', crash: 'siren' });

  let previousPhase: SceneView['phase'] | null = null;
  let previousCashout: number | null = null;
  let previousMilestone = 0;
  let previousBeep = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, _now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(view.currentX100 / 100) / 3);

    audio.update(view.phase, tension);
    const milestone = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;

    if (previousPhase !== null && running && view.cashoutX100 !== null && previousCashout === null) {
      audio.cashout();
      audio.fx('kaching', 0.9);
      audio.fx('ding', 0.7);
    }
    if (crashed && previousPhase !== 'crashed') {
      audio.crash('siren', previousPhase === null || view.crashAge > 1500);
      audio.fx('scream', 0.6);
    }
    if (running && previousPhase === 'running') {
      if (milestone > previousMilestone) {
        audio.milestone(milestone);
        audio.fx('beep', 0.7);
      }
      const beepInterval = Math.max(200, 1000 - tension * 750);
      const currentBeep = Math.floor(view.elapsed / beepInterval);
      if (currentBeep > previousBeep && view.cashoutX100 === null) {
        audio.fx('click', 0.3 + 0.5 * tension);
        previousBeep = currentBeep;
      }
    }

    previousPhase = view.phase;
    previousCashout = view.cashoutX100;
    previousMilestone = milestone;

    const crashSec = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 18 * Math.max(0, 1 - crashSec / 0.8) : tension * (running ? 2.5 : 0);
    const shakeX = shake * Math.sin(view.elapsed * 0.08);
    const shakeY = shake * Math.cos(view.elapsed * 0.09);

    ctx.save();
    ctx.translate(shakeX, shakeY);

    // Supermarket background
    ctx.fillStyle = COLOURS.bg;
    ctx.fillRect(0, 0, 960, 540);

    // Floor tiles
    ctx.save();
    for (let x = 0; x < 960; x += 60) {
      for (let y = 380; y < 540; y += 30) {
        ctx.fillStyle = ((x / 60 + y / 30) % 2 === 0) ? COLOURS.tileA : COLOURS.tileB;
        ctx.fillRect(x, y, 59, 29);
      }
    }
    ctx.restore();

    // Fluorescent supermarket lighting ceiling
    ctx.fillStyle = '#2a334a';
    ctx.fillRect(0, 0, 960, 60);
    ctx.fillStyle = '#f8fafc';
    ctx.shadowColor = '#ffffff';
    ctx.shadowBlur = 12;
    ctx.fillRect(120, 15, 200, 10);
    ctx.fillRect(400, 15, 200, 10);
    ctx.fillRect(680, 15, 200, 10);
    ctx.shadowBlur = 0;

    // Self-checkout kiosk chassis (left side)
    const kioskX = 140;
    const kioskY = 160;
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.roundRect(kioskX, kioskY, 190, 270, 10);
    ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Terminal Screen
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(kioskX + 16, kioskY + 22, 158, 120);

    // Terminal Screen contents
    if (crashed) {
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(kioskX + 16, kioskY + 22, 158, 120);
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 13px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText('UNEXPECTED ITEM!', kioskX + 95, kioskY + 65);
      ctx.font = '600 11px system-ui';
      ctx.fillText('WAIT FOR CLERK', kioskX + 95, kioskY + 88);
    } else if (view.cashoutX100 !== null) {
      ctx.fillStyle = '#166534';
      ctx.fillRect(kioskX + 16, kioskY + 22, 158, 120);
      ctx.fillStyle = '#86efac';
      ctx.font = '700 14px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText('APPROVED', kioskX + 95, kioskY + 68);
      ctx.font = '600 11px system-ui';
      ctx.fillText('THANK YOU!', kioskX + 95, kioskY + 90);
    } else {
      ctx.fillStyle = tension > 0.6 ? '#f59e0b' : '#38bdf8';
      ctx.font = '700 12px ui-monospace, monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`WEIGHT: ${(1.24 + tension * 4.8 + Math.sin(view.elapsed * 0.02) * 0.08).toFixed(2)} KG`, kioskX + 24, kioskY + 46);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(kioskX + 24, kioskY + 60, 142, 8);
      ctx.fillStyle = tension > 0.6 ? '#ef4444' : '#22c55e';
      ctx.fillRect(kioskX + 24, kioskY + 60, 142 * tension, 8);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 11px system-ui';
      ctx.fillText('PLACE IN BAGGING AREA', kioskX + 24, kioskY + 92);
      ctx.fillText('SCANNER ACTIVE', kioskX + 24, kioskY + 110);
    }

    // Barcode scanner glass & laser line
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(kioskX + 35, kioskY + 160, 120, 24);
    const laserAlpha = 0.5 + 0.5 * Math.sin(view.elapsed * 0.015);
    ctx.strokeStyle = `rgba(239, 68, 68, ${laserAlpha})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(kioskX + 40, kioskY + 172);
    ctx.lineTo(kioskX + 150, kioskY + 172);
    ctx.stroke();

    // Warning Strobe Light Pole atop kiosk
    ctx.fillStyle = '#64748b';
    ctx.fillRect(kioskX + 85, kioskY - 55, 12, 55);
    const strobeColor = crashed ? COLOURS.strobeRed : (tension > 0.5 ? COLOURS.strobeYellow : '#10b981');
    const strobePulse = 0.6 + 0.4 * Math.sin(view.elapsed * (crashed ? 0.03 : 0.015 + tension * 0.02));

    ctx.fillStyle = strobeColor;
    ctx.beginPath();
    ctx.arc(kioskX + 91, kioskY - 60, 18, 0, Math.PI * 2);
    ctx.fill();

    // Red light beam sweep when crashed
    if (crashed) {
      const beamAngle = view.elapsed * 0.012;
      ctx.save();
      ctx.translate(kioskX + 91, kioskY - 60);
      ctx.rotate(beamAngle);
      const beamGrad = ctx.createRadialGradient(0, 0, 10, 0, 0, 480);
      beamGrad.addColorStop(0, 'rgba(239, 68, 68, 0.55)');
      beamGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 520, -0.4, 0.4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Bagging Scale Station (center right)
    const scaleX = 420;
    const scaleY = 380;
    // Scale base support
    ctx.fillStyle = COLOURS.scaleDark;
    ctx.fillRect(scaleX - 20, scaleY, 260, 45);
    ctx.fillStyle = COLOURS.scaleSilver;
    ctx.fillRect(scaleX - 30, scaleY - 14, 280, 16);

    // Silver bag holder hoop arms
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(scaleX, scaleY - 14);
    ctx.lineTo(scaleX, scaleY - 150);
    ctx.lineTo(scaleX + 220, scaleY - 150);
    ctx.lineTo(scaleX + 220, scaleY - 14);
    ctx.stroke();

    // Protagonist: Plastic Bag & Teetering Groceries
    const bagCenterX = scaleX + 110;
    const wobbleSpeed = 0.008 + tension * 0.025;
    const wobbleAngle = (running || crashed ? Math.sin(view.elapsed * wobbleSpeed) : 0) * (0.04 + tension * 0.16);
    const fallTumble = crashed ? Math.min(1.4, crashSec * 2.2) : 0;

    ctx.save();
    ctx.translate(bagCenterX, scaleY - 14);
    ctx.rotate(wobbleAngle + fallTumble);

    // Translucent Plastic Bag Body
    ctx.fillStyle = COLOURS.bagPlastic;
    ctx.beginPath();
    ctx.moveTo(-75, -5);
    ctx.bezierCurveTo(-90, -80, -85, -130, -50, -145);
    ctx.lineTo(-40, -145);
    ctx.bezierCurveTo(-20, -125, 20, -125, 40, -145);
    ctx.lineTo(50, -145);
    ctx.bezierCurveTo(85, -130, 90, -80, 75, -5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Stacked grocery items inside/above bag
    // 1. Heavy Cereal Box ("CRASH-O'S")
    ctx.fillStyle = '#f97316';
    ctx.fillRect(-55, -95, 52, 75);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 8px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText('CRASH-O', -29, -55);

    // 2. Giant Soup Can
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.roundRect(5, -80, 48, 62, 5);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(5, -60, 48, 18);
    ctx.fillStyle = '#1e293b';
    ctx.fillText('SOUP', 29, -47);

    // 3. Teetering Avocado
    ctx.fillStyle = '#15803d';
    ctx.beginPath();
    ctx.ellipse(-10, -115, 18, 14, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#84cc16';
    ctx.beginPath();
    ctx.arc(-10, -115, 7, 0, Math.PI * 2);
    ctx.fill();

    // 4. Soda Bottle / Milk jug (teetering higher with depth)
    const stackHeight = 2 + Math.floor(depth * 3);
    if (stackHeight >= 3) {
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(15, -145, 30, 45);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(23, -154, 14, 9);
    }
    // 5. Delicate spice jar balanced right on top
    if (tension > 0.45) {
      ctx.fillStyle = '#a855f7';
      ctx.fillRect(-22, -160, 18, 30);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(-20, -166, 14, 6);
    }
    ctx.restore();

    // Cashout escape: Shopper pushing cart with receipt flying
    if (view.cashoutX100 !== null) {
      const escapeProgress = clamp01(view.elapsed / 2000);
      const cartX = 640 + escapeProgress * 180;
      ctx.save();
      ctx.fillStyle = '#22c55e';
      ctx.font = '700 22px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText('✓ APPROVED', 525, 220);

      // Long zig-zag receipt tape flying out of kiosk
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(kioskX + 175, kioskY + 70);
      ctx.bezierCurveTo(360, 180, 420, 260, cartX, 290);
      ctx.stroke();

      // Cart basket
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 3;
      ctx.strokeRect(cartX - 40, 310, 80, 45);
      ctx.fillStyle = '#3b82f6';
      ctx.beginPath();
      ctx.arc(cartX - 25, 365, 12, 0, Math.PI * 2);
      ctx.arc(cartX + 25, 365, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Crashed: Store clerk lumbering in from right with dangling keyring
    if (crashed) {
      const clerkX = 960 - Math.min(220, crashSec * 160);
      ctx.save();
      // Clerk silhouette / vest
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(clerkX, 240, 24, 0, Math.PI * 2); // Head
      ctx.fill();
      ctx.fillStyle = '#dc2626'; // Red supermarket employee vest
      ctx.fillRect(clerkX - 22, 264, 44, 75);
      // Keyring in hand
      ctx.strokeStyle = '#eab308';
      ctx.lineWidth = 4;
      const jingle = Math.sin(crashSec * 18) * 8;
      ctx.beginPath();
      ctx.arc(clerkX - 35, 315 + jingle, 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillText('KEYS', clerkX - 35, 340 + jingle);
      ctx.restore();
    }

    // HUD & Multiplier Readout
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Game Title & Tagline
    ctx.fillStyle = COLOURS.text;
    ctx.font = '800 34px system-ui, -apple-system, sans-serif';
    ctx.fillText('BAGGING AREA PANIC', 530, 80);

    // Multiplier Display
    const multColor = crashed ? COLOURS.crashed : (view.cashoutX100 !== null ? COLOURS.approvedGreen : (tension > 0.6 ? COLOURS.strobeYellow : COLOURS.accent));
    ctx.fillStyle = multColor;
    const punch = crashed ? (1 - clamp01((crashSec - 0.1) / 0.3)) * 18 : 0;
    ctx.font = `800 ${84 + punch}px ui-monospace, monospace`;
    ctx.fillText(formatX(view.currentX100), 530, 155);

    // Milestone / Status Banner
    const activeMilestone = running ? MILESTONES[milestone - 1] : undefined;
    const bannerText = activeMilestone ? activeMilestone[1] : (crashed ? '🚨 "UNEXPECTED ITEM IN BAGGING AREA!" 🚨' : 'LOAD GROCERIES · DO NOT TRIP THE SCALE');
    ctx.fillStyle = crashed ? COLOURS.crashed : (activeMilestone ? COLOURS.text : COLOURS.muted);
    ctx.font = '600 20px system-ui, sans-serif';
    ctx.fillText(bannerText, 480, 470, 880);

    // Stake line
    const [line, colour] = stakeLine(view);
    ctx.fillStyle = colour;
    ctx.font = '700 17px system-ui, sans-serif';
    ctx.fillText(line, 480, 508, 880);

    ctx.restore();
  }

  return { draw };
}
