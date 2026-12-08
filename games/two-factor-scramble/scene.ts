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
  [120, 'Authenticator launched, circular timer at full blue'],
  [150, 'First three numbers memorized: six, four, nine'],
  [200, 'Typing into browser prompt with trembling index finger'],
  [250, 'Pie slice shrinks to yellow, five seconds remaining'],
  [300, 'Typos fifth digit, frantic backspacing begins'],
  [500, 'Phone screen dims due to auto-lock timeout warning'],
  [1000, 'Taps phone frantically to keep screen brightness alive'],
  [10000, 'Dial flashes crimson red with under one second left'],
  [100000, 'Submitting form at exact nanosecond edge of cycle'],
  [1000000, 'Quantum bypass authenticates without entering code'],
];

const COLOURS = {
  bgDark: '#070b14',
  monitorBg: '#0f172a',
  monitorBorder: '#1e293b',
  phoneBody: '#18181b',
  pieBlue: '#38bdf8',
  pieYellow: '#fbbf24',
  pieRed: '#ef4444',
  accentGreen: '#22c55e',
  textLight: '#f8fafc',
  textMuted: '#94a3b8',
  alertRed: '#f43f5e',
};

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function stakeLine(view: SceneView): [string, string] {
  if (view.cashoutX100 !== null) {
    return [`Verified at ${formatX(view.cashoutX100)} · Session Authenticated!`, COLOURS.accentGreen];
  }
  if (view.stake === null) {
    return [view.phase === 'crashed' ? 'Session expired · Observation mode' : 'Spectating · No token submitted', COLOURS.textMuted];
  }
  if (view.phase === 'crashed') {
    return [`Access Revoked · ${credits(view.stake)} locked in vault`, COLOURS.alertRed];
  }
  return [`Token active · ${credits(view.stake)} pending 2FA clearance`, '#60a5fa'];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'dnb', crash: 'static' });

  let previousPhase: SceneView['phase'] | null = null;
  let previousCashout: number | null = null;
  let previousMilestone = 0;
  let lastTypingTick = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const cashed = view.cashoutX100 !== null;
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(view.currentX100 / 100) / 3);

    audio.update(view.phase, tension);

    const milestoneIndex = MILESTONES.filter(([x]) => view.currentX100 >= x).length;
    if (running && milestoneIndex > previousMilestone) audio.milestone(milestoneIndex);
    if (cashed && previousCashout === null) audio.cashout();
    if (crashed && previousPhase !== 'crashed') audio.crash('static', previousPhase === null || view.crashAge > 1200);

    // Audio typing clicks
    if (running && !cashed && now - lastTypingTick > Math.max(70, 300 - tension * 220)) {
      audio.fx('click', 0.2 + tension * 0.4);
      lastTypingTick = now;
    }

    previousPhase = view.phase;
    previousCashout = view.cashoutX100;
    previousMilestone = milestoneIndex;

    const crashSec = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shakeAmt = crashed
      ? Math.sin(crashSec * 80) * 12 * Math.max(0, 1 - crashSec / 0.8)
      : running
      ? Math.sin(now * 0.04) * (tension * 3.5)
      : 0;

    ctx.save();
    ctx.translate(shakeAmt, (shakeAmt * 0.7) * Math.cos(now * 0.05));

    // Background: Dark IT Office Setup
    ctx.fillStyle = COLOURS.bgDark;
    ctx.fillRect(0, 0, 960, 540);

    // Server rack background glows & office scanlines
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(40, 20, 880, 490);
    ctx.strokeStyle = crashed ? '#450a0a' : '#1e293b';
    ctx.lineWidth = 3;
    ctx.strokeRect(40, 20, 880, 490);

    // Subtle server lights grid
    for (let i = 0; i < 6; i++) {
      const active = (Math.sin(now * 0.005 + i) > 0.1);
      ctx.fillStyle = crashed ? '#ef4444' : (active ? '#38bdf8' : '#1e293b');
      ctx.beginPath();
      ctx.arc(65, 45 + i * 16, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Top Header Terminal Bar
    ctx.fillStyle = crashed ? '#7f1d1d' : '#1e293b';
    ctx.fillRect(40, 20, 880, 38);
    ctx.fillStyle = COLOURS.textLight;
    ctx.font = '700 15px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('AUTH_PORTAL_v4.09 // SECURE CORPORATE GATEWAY // TLS 1.3', 60, 44);

    ctx.textAlign = 'right';
    ctx.fillStyle = crashed ? '#fca5a5' : '#38bdf8';
    ctx.fillText(crashed ? 'ERR: DISCONNECTED' : (cashed ? 'TOKEN VERIFIED' : 'SYNCING OTP...'), 900, 44);

    // Left Pane: Corporate Login Screen on Monitor
    const monX = 70;
    const monY = 80;
    const monW = 460;
    const monH = 340;

    ctx.fillStyle = COLOURS.monitorBg;
    ctx.fillRect(monX, monY, monW, monH);
    ctx.strokeStyle = '#334155';
    ctx.strokeRect(monX, monY, monW, monH);

    // Login Box UI
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(monX + 30, monY + 40, monW - 60, 50);
    ctx.fillStyle = COLOURS.textMuted;
    ctx.font = '12px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('USERNAME / SSO IDENTITY', monX + 40, monY + 58);
    ctx.fillStyle = COLOURS.textLight;
    ctx.font = '600 15px monospace';
    ctx.fillText('sysadmin_sweat@crashwif.corp', monX + 40, monY + 78);

    // 2FA Code input blocks
    ctx.fillStyle = COLOURS.textMuted;
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText('ENTER 6-DIGIT MFA TOKEN:', monX + 40, monY + 122);

    const codeDigits = ['8', '4', '2', '9', '1', '7'];
    const filledCount = crashed
      ? 5
      : cashed
      ? 6
      : running
      ? Math.min(6, Math.floor(tension * 7))
      : 0;

    for (let d = 0; d < 6; d++) {
      const bx = monX + 40 + d * 62;
      const by = monY + 135;
      const isFilled = d < filledCount;
      const isCurrent = d === filledCount && running && !cashed;

      ctx.fillStyle = isFilled ? '#1e293b' : '#090d16';
      ctx.strokeStyle = crashed
        ? '#ef4444'
        : cashed
        ? '#22c55e'
        : isCurrent
        ? '#38bdf8'
        : '#475569';
      ctx.lineWidth = isCurrent ? 2 : 1;
      ctx.fillRect(bx, by, 52, 60);
      ctx.strokeRect(bx, by, 52, 60);

      if (isFilled) {
        ctx.fillStyle = crashed ? '#f87171' : cashed ? '#4ade80' : '#f8fafc';
        ctx.font = '700 28px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(codeDigits[d] ?? '*', bx + 26, by + 40);
      } else if (isCurrent && Math.sin(now * 0.015) > 0) {
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(bx + 24, by + 12, 3, 36);
      }
    }

    // Submit Button
    const btnY = monY + 225;
    const btnColor = crashed ? '#dc2626' : cashed ? '#16a34a' : '#2563eb';
    ctx.fillStyle = btnColor;
    ctx.beginPath();
    ctx.roundRect(monX + 40, btnY, monW - 80, 46, 8);
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 16px system-ui, sans-serif';
    const btnText = crashed
      ? '❌ 2FA TOKEN EXPIRED — TICKET #94821'
      : cashed
      ? '✔ ACCESS GRANTED — SESSION ACTIVE'
      : running
      ? `AUTHENTICATING [SUBMIT ENTER ↵]`
      : 'AWAITING MFA DISPATCH';
    ctx.fillText(btnText, monX + monW / 2, btnY + 29);

    // Sweaty IT Admin Face/Hands Peeking at bottom of screen
    const sweatPanic = clamp01(tension * 1.2);
    const headX = 300;
    const headY = 480;

    // Hands frantically over keyboard
    ctx.fillStyle = '#fbcfe8';
    const handJitter = running && !cashed ? Math.sin(now * 0.08) * (4 + sweatPanic * 6) : 0;
    ctx.beginPath();
    ctx.arc(headX - 60 + handJitter, 440, 18, 0, Math.PI * 2);
    ctx.arc(headX + 60 - handJitter, 440, 18, 0, Math.PI * 2);
    ctx.fill();

    // Sweat drops flying off
    if (running && !cashed && tension > 0.3) {
      ctx.fillStyle = '#7dd3fc';
      for (let s = 0; s < 4; s++) {
        const dropX = headX - 80 + s * 55 + Math.sin(now * 0.02 + s) * 20;
        const dropY = 410 + ((now * 0.2 + s * 40) % 50);
        ctx.beginPath();
        ctx.arc(dropX, dropY, 3 + s, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Right Pane: Glowing Mobile Authenticator Phone
    const phoneX = 570;
    const phoneY = 70;
    const phoneW = 320;
    const phoneH = 360;

    // Phone chassis
    ctx.fillStyle = COLOURS.phoneBody;
    ctx.beginPath();
    ctx.roundRect(phoneX, phoneY, phoneW, phoneH, 28);
    ctx.fill();
    ctx.strokeStyle = '#3f3f46';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Screen area
    const screenX = phoneX + 14;
    const screenY = phoneY + 16;
    const screenW = phoneW - 28;
    const screenH = phoneH - 32;

    const dimFactor = (!running && !crashed && !cashed) ? 0.6 : (tension > 0.8 && Math.sin(now * 0.03) > 0.5 ? 0.4 : 1.0);
    ctx.fillStyle = crashed ? '#180709' : cashed ? '#052e16' : `rgba(15, 23, 42, ${dimFactor})`;
    ctx.beginPath();
    ctx.roundRect(screenX, screenY, screenW, screenH, 20);
    ctx.fill();

    // Authenticator App Header
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Authenticator Pro', screenX + screenW / 2, screenY + 28);

    // The Famous 30-Second Shrinking Pie Timer Dial!
    const dialCenterX = screenX + screenW / 2;
    const dialCenterY = screenY + 140;
    const dialRadius = 68;

    // Remaining angle in radians: shrinks from 2PI down to 0
    // As tension rises (up to 1), pie remaining drops towards zero
    const pieRemaining = crashed
      ? 0
      : cashed
      ? 0.12
      : Math.max(0.015, 1 - tension * 0.98);

    const dialColor = crashed
      ? COLOURS.pieRed
      : cashed
      ? COLOURS.accentGreen
      : tension > 0.75
      ? (Math.floor(now / 150) % 2 === 0 ? COLOURS.pieRed : '#ffe4e6')
      : tension > 0.45
      ? COLOURS.pieYellow
      : COLOURS.pieBlue;

    // Background track
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(dialCenterX, dialCenterY, dialRadius, 0, Math.PI * 2);
    ctx.stroke();

    // Remaining Pie Arc
    ctx.strokeStyle = dialColor;
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    // Arc starts at top (-PI/2) and goes clockwise
    ctx.arc(dialCenterX, dialCenterY, dialRadius, -Math.PI / 2, -Math.PI / 2 + pieRemaining * Math.PI * 2, false);
    ctx.stroke();

    // Authenticator 6-digit text inside phone
    ctx.fillStyle = COLOURS.textLight;
    ctx.font = '800 36px monospace';
    ctx.fillText('842 917', dialCenterX, dialCenterY + 11);

    ctx.fillStyle = COLOURS.textMuted;
    ctx.font = '500 12px monospace';
    const secsLeft = crashed
      ? '0.00s'
      : cashed
      ? '0.12s'
      : `${Math.max(0.02, (30 * pieRemaining)).toFixed(1)}s remaining`;
    ctx.fillText(secsLeft, dialCenterX, dialCenterY + 95);

    // Multiplier Centerpiece Banner over top / center
    ctx.textAlign = 'center';
    ctx.fillStyle = crashed ? COLOURS.alertRed : cashed ? COLOURS.accentGreen : dialColor;
    ctx.font = `800 ${64 + tension * 12 + depth * 8}px monospace`;
    ctx.fillText(formatX(view.currentX100), dialCenterX, screenY + 285);

    ctx.fillStyle = COLOURS.textMuted;
    ctx.font = '600 14px system-ui, sans-serif';
    ctx.fillText('SECURITY RISK MULTIPLIER', dialCenterX, screenY + 312);

    // Crash or Cashed Out Fullscreen Alert Overlay
    if (crashed) {
      const alpha = Math.min(0.85, crashSec * 2);
      ctx.fillStyle = `rgba(127, 29, 29, ${alpha})`;
      ctx.fillRect(40, 20, 880, 490);

      // Warning Box
      ctx.fillStyle = '#1e1b4b';
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(180, 160, 600, 190, 16);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ef4444';
      ctx.font = '900 38px system-ui, sans-serif';
      ctx.fillText('🔒 CODE EXPIRED: ACCOUNT LOCKED', 480, 220);

      ctx.fillStyle = '#fca5a5';
      ctx.font = '600 18px monospace';
      ctx.fillText('TICKET #94821 SUBMITTED TO IT HELPDESK', 480, 260);
      ctx.font = '500 15px system-ui, sans-serif';
      ctx.fillText('Cooldown lock duration: 24 Hours. Admin notified.', 480, 295);
      ctx.fillText(`Final Expired Multiplier: ${formatX(view.currentX100)}`, 480, 325);
    } else if (cashed) {
      // Big green approved stamp
      ctx.save();
      ctx.translate(480, 240);
      ctx.rotate(-0.06);
      ctx.strokeStyle = '#22c55e';
      ctx.lineWidth = 6;
      ctx.strokeRect(-260, -55, 520, 110);
      ctx.fillStyle = 'rgba(22, 101, 52, 0.92)';
      ctx.fillRect(-260, -55, 520, 110);

      ctx.fillStyle = '#86efac';
      ctx.font = '900 42px system-ui, sans-serif';
      ctx.fillText('✔ 2FA ACCESS APPROVED', 0, -4);
      ctx.font = '700 20px monospace';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(`TOKEN ACCEPTED AT ${formatX(view.cashoutX100!)}`, 0, 32);
      ctx.restore();
    }

    // Bottom Milestones and Stake status line
    const passed = running ? MILESTONES[milestoneIndex - 1] : undefined;
    const milestoneText = passed?.[1] ?? (running ? 'Keep typing, beat the shrinking clock!' : 'Submit token before the pie dial expires');

    ctx.fillStyle = running ? (tension > 0.6 ? '#fde047' : '#93c5fd') : COLOURS.textMuted;
    ctx.font = '600 17px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(milestoneText, 480, 470, 840);

    const [bottomText, bottomColor] = stakeLine(view);
    ctx.fillStyle = bottomColor;
    ctx.font = '700 18px monospace';
    ctx.fillText(bottomText, 480, 500, 840);

    ctx.restore();
  }

  return { draw };
}
