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

const TITLE = 'NOTARY GYM DODGE';
const SUBTITLE = 'BUREAUCRATIC ESCAPE FROM THE 36-MONTH LOCK-IN';

const COLOURS = {
  bgDark: '#0b111e',
  gymCyan: '#00f0ff',
  gymPurple: '#b347eb',
  deskMarble: '#1e293b',
  deskBorder: '#38bdf8',
  parchment: '#fef08a',
  waxRed: '#ef4444',
  stampGreen: '#22c55e',
  neonOrange: '#ff7700',
  textLight: '#f8fafc',
  textMuted: '#94a3b8',
  crashedRed: '#f43f5e',
};

const MILESTONES: [x100: number, caption: string][] = [
  [120, 'Customer presents embossed driver license'],
  [150, 'Front desk offers two free smoothie tokens'],
  [200, 'Notary pulls out gold wax seal stamper'],
  [250, 'Assistant manager summoned from steam room'],
  [300, 'Membership agreement scrolls across floor'],
  [500, 'Desk computer reboots to retention screen'],
  [1000, 'Staff offers lifetime sauna access pass'],
  [10000, 'Legal team appears via holographic link'],
  [100000, 'Wax seal burns through marble counter'],
  [1000000, 'Gym signs ownership over to the customer'],
];

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function stakeLine(view: SceneView): [text: string, colour: string] {
  const crashed = view.phase === 'crashed';
  if (view.cashoutX100 !== null) {
    return [
      `TERMINATION CERTIFIED AT ${formatX(view.cashoutX100)} · SPRINTED OUT EXIT!`,
      COLOURS.stampGreen,
    ];
  }
  if (view.stake === null) {
    return [crashed ? 'Trapped in auto-renew · no credits lost' : 'Watching counter dispute · no credits riding', COLOURS.textMuted];
  }
  if (crashed) {
    return [`AUTO-RENEWED 36 MO · ${credits(view.stake)} seized by club`, COLOURS.crashedRed];
  }
  return [`Affidavit filed · ${credits(view.stake)} riding on cancellation`, COLOURS.gymCyan];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'dnb', crash: 'trombone' });

  let previousPhase: SceneView['phase'] | null = null;
  let previousCashout: number | null = null;
  let previousMilestone = 0;
  let slapCount = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, _now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const cashedOut = view.cashoutX100 !== null;

    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(view.currentX100 / 100) / 3);
    audio.update(view.phase, tension);

    const milestoneIndex = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;
    const currentSlap = Math.floor(view.elapsed / 450);

    // Audio cues
    if (previousPhase !== null && running && cashedOut && previousCashout === null) {
      audio.cashout();
      audio.fx('door', 0.85);
      audio.fx('cheer', 0.6);
    }
    if (crashed && previousPhase !== 'crashed') {
      const isLate = previousPhase === null || view.crashAge > 1500;
      audio.crash('trombone', isLate);
      audio.fx('thud', 0.9);
      audio.fx('boo', 0.65);
    }
    if (running && previousPhase === 'running') {
      if (milestoneIndex > previousMilestone) {
        audio.milestone(milestoneIndex);
        audio.fx('ding', 0.7);
      }
      if (currentSlap > slapCount && !cashedOut) {
        audio.fx('punch', 0.3 + 0.4 * tension);
      }
    }

    previousPhase = view.phase;
    previousCashout = view.cashoutX100;
    previousMilestone = milestoneIndex;
    slapCount = currentSlap;

    // Crash shake & punch
    const age = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 14 * clamp01(1 - age / 0.5) ** 2 : 0;
    const stampDrop = crashed ? clamp01(age / 0.18) : 0;

    ctx.save();
    ctx.translate(shake * Math.sin(age * 55), shake * Math.cos(age * 47));

    // 1. Gym Interior Lobby Background
    const bgGrad = ctx.createLinearGradient(0, 0, 0, 540);
    bgGrad.addColorStop(0, '#050914');
    bgGrad.addColorStop(0.7, '#0f172a');
    bgGrad.addColorStop(1, '#1e1b4b');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 960, 540);

    // Neon ceiling gym lights
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      const lx = 140 + i * 220;
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(0, 240, 255, 0.25)' : 'rgba(179, 71, 235, 0.25)';
      ctx.beginPath();
      ctx.moveTo(lx, 0);
      ctx.lineTo(lx - 40, 120);
      ctx.stroke();
    }

    // Gym Wall Sign
    ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.font = '900 48px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('TITAN IRON APEX FITNESS', 480, 85);

    // Sliding Exit Doors (Right side)
    const doorOpen = cashedOut ? clamp01(view.elapsed / 300) : 0;
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(820 - doorOpen * 45, 120, 50, 260);
    ctx.fillRect(880 + doorOpen * 45, 120, 50, 260);
    ctx.strokeStyle = '#38bdf8';
    ctx.strokeRect(820 - doorOpen * 45, 120, 50, 260);
    ctx.strokeRect(880 + doorOpen * 45, 120, 50, 260);
    ctx.fillStyle = '#38bdf8';
    ctx.font = '700 14px sans-serif';
    ctx.fillText('EXIT →', 875, 145);

    // 2. Marble Front Reception Desk
    const deskY = 320;
    ctx.fillStyle = COLOURS.deskMarble;
    ctx.fillRect(80, deskY, 800, 160);
    ctx.strokeStyle = COLOURS.deskBorder;
    ctx.lineWidth = 4;
    ctx.strokeRect(80, deskY, 800, 160);

    // Counter trim and LED edge
    ctx.fillStyle = COLOURS.gymCyan;
    ctx.fillRect(80, deskY - 6, 800, 6);

    // Computer Monitor on Desk
    ctx.fillStyle = '#334155';
    ctx.fillRect(490, deskY - 95, 110, 75);
    ctx.fillStyle = crashed ? '#7f1d1d' : '#0284c7';
    ctx.fillRect(496, deskY - 89, 98, 63);
    ctx.fillStyle = '#ffffff';
    ctx.font = '10px monospace';
    ctx.fillText(crashed ? 'RENEW 36MO' : 'CANCELLATION', 545, deskY - 55);
    // Monitor stand
    ctx.fillStyle = '#64748b';
    ctx.fillRect(538, deskY - 20, 14, 20);

    // 3. Characters & Bureaucracy Battle
    const slapCycle = Math.sin((view.elapsed / 450) * Math.PI * 2);

    // Receptionist (Right side of counter)
    const recX = 640;
    const recY = deskY - 70;
    // Body & uniform
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(recX, recY, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f87171'; // Gym staff polo
    ctx.fillRect(recX - 25, recY + 22, 50, 50);
    // Name tag
    ctx.fillStyle = '#facc15';
    ctx.fillRect(recX - 18, recY + 36, 16, 8);
    // Headset
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(recX, recY - 6, 26, Math.PI, Math.PI * 2);
    ctx.stroke();

    // Escalating Desk Clutter: scroll / shaker / smoothie tokens
    const scrollLength = Math.min(260, 20 + depth * 240);
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(recX - 70, deskY - 14, scrollLength * 0.7, 18);
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 1;
    ctx.strokeRect(recX - 70, deskY - 14, scrollLength * 0.7, 18);
    ctx.fillStyle = '#b45309';
    ctx.font = '8px sans-serif';
    ctx.fillText('PARAGRAPH 994.B WAIVER', recX - 20, deskY - 2);

    // Complimentary neon shaker bottle
    ctx.fillStyle = COLOURS.neonOrange;
    ctx.fillRect(600, deskY - 45, 22, 40);
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(602, deskY - 52, 18, 7);

    // Customer / Protagonist (Left side)
    const custX = cashedOut ? 760 + clamp01(view.elapsed / 400) * 80 : 250;
    const custY = cashedOut ? deskY - 100 : deskY - 60 + slapCycle * 6;

    // Resolute customer body
    ctx.fillStyle = '#0f766e'; // Trench coat / notary customer
    ctx.fillRect(custX - 28, custY + 20, 56, 60);
    ctx.fillStyle = '#fde047'; // Head
    ctx.beginPath();
    ctx.arc(custX, custY, 26, 0, Math.PI * 2);
    ctx.fill();

    // Determined glasses
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 3;
    ctx.strokeRect(custX - 18, custY - 8, 14, 10);
    ctx.strokeRect(custX + 4, custY - 8, 14, 10);

    // Customer arm slamming parchment affidavits onto marble desk
    const armAngle = cashedOut ? -Math.PI / 3 : Math.max(-0.4, slapCycle * 0.6);
    ctx.save();
    ctx.translate(custX + 18, custY + 28);
    ctx.rotate(armAngle);
    ctx.fillStyle = '#0d9488';
    ctx.fillRect(0, -7, 45, 14);
    // Affidavit parchment stack in hand
    ctx.fillStyle = COLOURS.parchment;
    ctx.fillRect(35, -16, 32, 28);
    ctx.strokeStyle = '#ca8a04';
    ctx.strokeRect(35, -16, 32, 28);
    // Wax seal on affidavit
    ctx.fillStyle = COLOURS.waxRed;
    ctx.beginPath();
    ctx.arc(50, -2, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Stack of filed affidavits on the desk
    ctx.fillStyle = '#fef9c3';
    ctx.fillRect(340, deskY - 10, 48, 14);
    ctx.fillStyle = COLOURS.waxRed;
    ctx.beginPath();
    ctx.arc(364, deskY - 3, 5, 0, Math.PI * 2);
    ctx.fill();

    // 4. Cashed Out Celebration / Escape FX
    if (cashedOut) {
      ctx.fillStyle = 'rgba(34, 197, 94, 0.18)';
      ctx.fillRect(0, 0, 960, 540);

      // Certified Green Receipt
      ctx.save();
      ctx.translate(480, 280);
      ctx.fillStyle = '#ecfdf5';
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 4;
      ctx.fillRect(-170, -60, 340, 120);
      ctx.strokeRect(-170, -60, 340, 120);

      ctx.fillStyle = '#047857';
      ctx.font = '900 24px sans-serif';
      ctx.fillText('OFFICIALLY CANCELLED', 0, -25);
      ctx.font = '700 16px sans-serif';
      ctx.fillText('NOTARIZED DISCHARGE #7709', 0, 5);
      ctx.fillStyle = '#059669';
      ctx.font = '600 14px monospace';
      ctx.fillText(`EXITED WITH FREEDOM AT ${formatX(view.cashoutX100 ?? 100)}`, 0, 32);
      ctx.restore();
    }

    // 5. Crash Overlay: Slams down "RENEWED FOR LIFE"
    if (crashed) {
      const stampScale = 0.5 + 0.5 * stampDrop;
      ctx.save();
      ctx.translate(480, 260);
      ctx.scale(stampScale, stampScale);
      ctx.rotate(-0.08);

      // Huge Ink Stamp Box
      ctx.strokeStyle = COLOURS.crashedRed;
      ctx.lineWidth = 10;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.fillRect(-280, -90, 560, 180);
      ctx.strokeRect(-280, -90, 560, 180);

      ctx.fillStyle = COLOURS.crashedRed;
      ctx.font = '900 52px sans-serif';
      ctx.fillText('RENEWED FOR LIFE', 0, -20);
      ctx.font = '700 22px sans-serif';
      ctx.fillStyle = '#fecdd3';
      ctx.fillText('36-MONTH EXTENSION LOCKED', 0, 24);
      ctx.font = '600 16px monospace';
      ctx.fillStyle = COLOURS.neonOrange;
      ctx.fillText('+ COMPLIMENTARY NEON SHAKER BOTTLE', 0, 58);
      ctx.restore();
    }

    // 6. HUD / Top Bar & Multiplier
    ctx.textAlign = 'center';
    ctx.fillStyle = COLOURS.textLight;
    ctx.font = '800 36px sans-serif';
    ctx.fillText(TITLE, 480, 48);

    ctx.font = '600 14px sans-serif';
    ctx.fillStyle = COLOURS.textMuted;
    ctx.fillText(SUBTITLE, 480, 72);

    // Big central multiplier readout
    const multColor = crashed
      ? COLOURS.crashedRed
      : cashedOut
      ? COLOURS.stampGreen
      : COLOURS.gymCyan;
    ctx.fillStyle = multColor;
    ctx.font = '900 76px ui-monospace, monospace';
    ctx.fillText(formatX(view.currentX100), 480, 150);

    // Escalating Milestone Ticker
    const currentMilestone = MILESTONES[milestoneIndex - 1];
    const tickerText = currentMilestone ? currentMilestone[1] : 'Slapping certified affidavits on the desk...';
    ctx.fillStyle = '#fef08a';
    ctx.font = '600 20px sans-serif';
    ctx.fillText(`“${tickerText}”`, 480, 192);

    // Stake line
    const [statusText, statusColor] = stakeLine(view);
    ctx.fillStyle = statusColor;
    ctx.font = '700 22px sans-serif';
    ctx.fillText(statusText, 480, 510);

    ctx.restore();
  }

  return { draw };
}
