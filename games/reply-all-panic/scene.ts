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
  [120, 'First intern replies asking to be removed'],
  [150, 'Five regional managers reply complaining about spam'],
  [200, 'VP of Legal chimes in demanding immediate silence'],
  [250, 'Automated out-of-office loops trigger recursively'],
  [300, 'Server fans scream as 100k messages queue up'],
  [500, 'HR blasts urgent warning: Do NOT press reply all'],
  [1000, 'Someone accidentally attaches a 4GB lasagna recipe'],
  [10000, 'Exchange database partitions spontaneously corrupt'],
  [100000, 'Global IT initiates company-wide internet blackout'],
  [1000000, 'CEO forced to communicate via smoke signals'],
];

const NOTIFS = [
  'RE: PLEASE REMOVE ME FROM THIS THREAD!',
  'Automatic Reply: Out of office until 2038',
  'LEGAL: STOP HITTING REPLY ALL IMMEDIATELY',
  'FWD: [URGENT] Do NOT reply to all!',
  'Attachment: grandma_lasagna_hi_res.tiff (4.2 GB)',
  'IT Alert: Exchange cluster thermal throttling 99°C',
];

const COLOURS = {
  wall: '#1b2333',
  cubicle: '#2d3748',
  desk: '#4a5568',
  screen: '#0f172a',
  outlook: '#0078d4',
  danger: '#ef4444',
  warning: '#f59e0b',
  success: '#22c55e',
  text: '#f8fafc',
  muted: '#94a3b8',
};

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function stakeLine(view: SceneView): [string, string] {
  if (view.cashoutX100 !== null) {
    return [`Cord yanked at ${formatX(view.cashoutX100)}! Blamed an IT glitch`, COLOURS.success];
  }
  if (view.stake === null) {
    return [view.phase === 'crashed' ? 'Observed server meltdown · 0 credits lost' : 'Watching the inbox implode', COLOURS.muted];
  }
  if (view.phase === 'crashed') {
    return [`Severed! Your ${credits(view.stake)} purged with the domain`, COLOURS.danger];
  }
  return [`In the blast zone · ${credits(view.stake)} riding`, COLOURS.warning];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'techno', crash: 'siren' });

  let previousPhase: SceneView['phase'] | null = null;
  let previousCashout: number | null = null;
  let previousMilestone = 0;
  let lastNotifTick = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const cashedOut = view.cashoutX100 !== null;
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(view.currentX100 / 100) / 3);

    audio.update(view.phase, tension);
    const milestoneCount = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;

    if (previousPhase !== null && running && cashedOut && previousCashout === null) {
      audio.cashout();
      audio.fx('zap', 0.8);
      audio.fx('whistle', 0.6);
    }
    if (crashed && previousPhase !== 'crashed') {
      audio.crash('siren', previousPhase === null || view.crashAge > 1500);
      audio.fx('boom', 0.9);
    }
    if (running && previousPhase === 'running') {
      if (milestoneCount > previousMilestone) {
        audio.milestone(milestoneCount);
        audio.fx('notify', 0.7);
      }
      const tickCadence = Math.max(120, 480 - tension * 320);
      if (now - lastNotifTick > tickCadence) {
        lastNotifTick = now;
        if (!cashedOut) audio.fx('click', 0.2 + tension * 0.4);
      }
    }
    previousPhase = view.phase;
    previousCashout = view.cashoutX100;
    previousMilestone = milestoneCount;

    const crashAgeSec = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed
      ? 14 * clamp01(1 - crashAgeSec / 0.8) ** 2
      : running
        ? (tension > 0.4 ? (tension - 0.4) * 4 * Math.sin(now * 0.03) : 0)
        : 0;

    ctx.save();
    ctx.translate(shake * Math.sin(now * 0.05), shake * Math.cos(now * 0.04));

    // Cubicle Office Background
    ctx.fillStyle = COLOURS.wall;
    ctx.fillRect(0, 0, 960, 540);

    // Ceiling fluorescent lights
    for (let i = 0; i < 4; i++) {
      const lx = 80 + i * 220;
      const flicker = running && Math.random() < tension * 0.15 ? 0.3 : 1;
      ctx.fillStyle = `rgba(230, 245, 255, ${0.85 * flicker})`;
      ctx.fillRect(lx, 8, 140, 10);
      ctx.fillStyle = `rgba(180, 220, 255, ${0.12 * flicker * (1 + tension)})`;
      ctx.beginPath();
      ctx.moveTo(lx - 20, 18);
      ctx.lineTo(lx + 160, 18);
      ctx.lineTo(lx + 220, 260);
      ctx.lineTo(lx - 80, 260);
      ctx.closePath();
      ctx.fill();
    }

    // Cubicle partition wall
    ctx.fillStyle = COLOURS.cubicle;
    ctx.fillRect(40, 140, 880, 260);
    ctx.strokeStyle = '#374151';
    ctx.lineWidth = 4;
    ctx.strokeRect(40, 140, 880, 260);

    // Desk surface
    ctx.fillStyle = COLOURS.desk;
    ctx.fillRect(60, 360, 840, 140);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(60, 480, 840, 30);

    // Server rack tower on right side (combusts on crash)
    const serverX = 760;
    const serverY = 180;
    ctx.fillStyle = '#111827';
    ctx.fillRect(serverX, serverY, 110, 180);
    ctx.strokeStyle = '#475569';
    ctx.strokeRect(serverX, serverY, 110, 180);
    // Server drive bays & blinking LEDs
    for (let r = 0; r < 5; r++) {
      const by = serverY + 16 + r * 30;
      ctx.fillStyle = '#1f2937';
      ctx.fillRect(serverX + 8, by, 94, 22);
      const ledOn = crashed ? Math.random() > 0.5 : Math.sin(now * 0.01 + r * 2) > 0;
      ctx.fillStyle = crashed ? COLOURS.danger : ledOn ? (tension > 0.5 ? COLOURS.danger : COLOURS.success) : '#064e3b';
      ctx.beginPath();
      ctx.arc(serverX + 90, by + 11, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Server sparks / smoke
    if (crashed || tension > 0.6) {
      const count = crashed ? 18 : 6;
      for (let s = 0; s < count; s++) {
        const sparkT = (now * 0.003 + s * 1.3) % 1;
        const sx = serverX + 20 + Math.sin(s * 9 + now * 0.01) * 35;
        const sy = serverY + 10 - sparkT * (crashed ? 100 : 40);
        ctx.fillStyle = s % 2 === 0 ? '#ffea00' : COLOURS.danger;
        ctx.beginPath();
        ctx.arc(sx, sy, 2 + (1 - sparkT) * 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Huge Primary Monitor on Cubicle Desk
    const monX = 140;
    const monY = 160;
    const monW = 340;
    const monH = 200;
    // Stand
    ctx.fillStyle = '#334155';
    ctx.fillRect(monX + 140, monY + monH, 60, 25);
    ctx.fillRect(monX + 110, monY + monH + 25, 120, 8);
    // Bezel
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(monX, monY, monW, monH);
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 3;
    ctx.strokeRect(monX, monY, monW, monH);

    // Screen display: Outlook / Crash Blue Screen
    if (crashed) {
      ctx.fillStyle = '#0055aa';
      ctx.fillRect(monX + 4, monY + 4, monW - 8, monH - 8);
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 13px ui-monospace, monospace';
      ctx.fillText(':( YOUR PC HIT A PROBLEM', monX + 20, monY + 40);
      ctx.font = '500 10px ui-monospace, monospace';
      ctx.fillText('STOP CODE: DOMAIN_PURGE_CORRUPT', monX + 20, monY + 68);
      ctx.fillText('IT VP DISPATCHED WITH CARDBOARD BOX', monX + 20, monY + 88);
    } else {
      ctx.fillStyle = COLOURS.screen;
      ctx.fillRect(monX + 4, monY + 4, monW - 8, monH - 8);
      // Outlook title bar
      ctx.fillStyle = COLOURS.outlook;
      ctx.fillRect(monX + 4, monY + 4, monW - 8, 22);
      ctx.fillStyle = '#ffffff';
      ctx.font = '600 10px system-ui, sans-serif';
      ctx.fillText('Microsoft Outlook - (Global All-Hands Disaster)', monX + 12, monY + 18);

      // Stacking notification popups on the screen
      const totalPopups = Math.min(6, 1 + Math.floor(tension * 6));
      for (let p = 0; p < totalPopups; p++) {
        const py = monY + 34 + p * 26;
        ctx.fillStyle = p === 0 ? '#b91c1c' : '#1e293b';
        ctx.fillRect(monX + 10, py, monW - 20, 22);
        ctx.strokeStyle = '#f87171';
        ctx.lineWidth = 1;
        ctx.strokeRect(monX + 10, py, monW - 20, 22);
        ctx.fillStyle = '#ffffff';
        ctx.font = '600 9px system-ui, sans-serif';
        const msg = NOTIFS[(p + milestoneCount) % NOTIFS.length] ?? 'PLEASE REMOVE';
        ctx.fillText(`✉ [ALERT] ${msg}`, monX + 16, py + 15, monW - 32);
      }
    }

    // Protagonist (Junior Analyst) at Cubicle
    const charX = 570;
    const charY = 320;
    const sweatCount = Math.floor(tension * 5);

    if (cashedOut) {
      // CASHED OUT: Dived under desk whistling innocently holding severed cable
      // Empty chair
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(charX - 25, charY - 20, 50, 60);
      ctx.fillRect(charX - 10, charY + 40, 20, 45);

      // Head peeking out from under desk
      ctx.fillStyle = '#fbcfe8';
      ctx.beginPath();
      ctx.arc(charX + 20, 410, 22, 0, Math.PI * 2);
      ctx.fill();
      // Cheerful whistling mouth & wink
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(charX + 30, 414, 5, 0, Math.PI * 2);
      ctx.fill();
      // Musical whistling notes
      ctx.fillStyle = '#38bdf8';
      ctx.font = '600 18px system-ui, sans-serif';
      ctx.fillText('♪ ♫', charX + 42, 395);

      // Severed blue Ethernet cable held up
      ctx.strokeStyle = '#2563eb';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(charX - 40, 470);
      ctx.quadraticCurveTo(charX - 10, 450, charX + 5, 420);
      ctx.stroke();
      // Frayed wires sparking at severed end
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2;
      ctx.strokeRect(charX + 5, 417, 6, 6);
    } else if (crashed) {
      // CRASHED: IT VP arrives with cardboard box on the left, analyst head on desk
      // Analyst slumped on desk
      ctx.fillStyle = '#38bdf8'; // Blue shirt
      ctx.beginPath();
      ctx.ellipse(charX, 360, 45, 25, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fbcfe8';
      ctx.beginPath();
      ctx.arc(charX - 20, 350, 20, 0, Math.PI * 2);
      ctx.fill();

      // IT VP towering in cubicle entrance
      const vpX = 80;
      const vpY = 240;
      // Body
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(vpX, vpY + 50, 50, 100);
      // Head with angry glasses
      ctx.fillStyle = '#fed7aa';
      ctx.beginPath();
      ctx.arc(vpX + 25, vpY + 30, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(vpX + 15, vpY + 25, 22, 6);
      // Cardboard box in hands
      ctx.fillStyle = '#b45309';
      ctx.fillRect(vpX + 15, vpY + 70, 48, 35);
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 8px system-ui, sans-serif';
      ctx.fillText('PACK UP', vpX + 19, vpY + 90);
    } else {
      // RUNNING / WAITING: Sweating junior analyst frantically staring at screen
      const headBob = Math.sin(now * (0.01 + tension * 0.03)) * (2 + tension * 6);
      // Chair back
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(charX - 28, charY - 60, 56, 75);

      // Torso & corporate tie
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(charX - 25, charY + 10, 50, 55);
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.moveTo(charX, charY + 15);
      ctx.lineTo(charX + 6, charY + 45);
      ctx.lineTo(charX, charY + 55);
      ctx.lineTo(charX - 6, charY + 45);
      ctx.closePath();
      ctx.fill();

      // Head
      ctx.fillStyle = '#fbcfe8';
      ctx.beginPath();
      ctx.arc(charX, charY - 15 + headBob, 26, 0, Math.PI * 2);
      ctx.fill();

      // Hair
      ctx.fillStyle = '#7c2d12';
      ctx.beginPath();
      ctx.arc(charX, charY - 26 + headBob, 24, Math.PI, 0, false);
      ctx.fill();

      // Huge stressed eyes looking left at screen
      const eyeOffset = -6;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(charX + eyeOffset - 7, charY - 15 + headBob, 7, 9, 0, 0, Math.PI * 2);
      ctx.ellipse(charX + eyeOffset + 7, charY - 15 + headBob, 7, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      // Pupils shrinking as tension soars
      const pupilSize = Math.max(2, 4 - tension * 2);
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(charX + eyeOffset - 9, charY - 15 + headBob, pupilSize, 0, Math.PI * 2);
      ctx.arc(charX + eyeOffset + 5, charY - 15 + headBob, pupilSize, 0, Math.PI * 2);
      ctx.fill();

      // Frantic trembling mouth
      ctx.strokeStyle = '#991b1b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      const mouthOpen = tension * 6;
      ctx.arc(charX + eyeOffset, charY - 2 + headBob, 4 + mouthOpen, 0.2, Math.PI - 0.2);
      ctx.stroke();

      // Flying sweat drops
      for (let w = 0; w < sweatCount; w++) {
        const dropT = (now * 0.005 + w * 0.4) % 1;
        const swX = charX + 22 + dropT * 24;
        const swY = charY - 25 + headBob + dropT * 20;
        ctx.fillStyle = '#60a5fa';
        ctx.beginPath();
        ctx.arc(swX, swY, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Top Status HUD Overlay
    // Banner background
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.fillRect(0, 0, 960, 115);
    ctx.fillStyle = COLOURS.outlook;
    ctx.fillRect(0, 115, 960, 3);

    // Title & Subtitle
    ctx.fillStyle = COLOURS.text;
    ctx.font = '800 24px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('REPLY ALL PANIC', 36, 40);
    ctx.fillStyle = COLOURS.muted;
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.fillText('UNSUBSCRIBE BEFORE TOTAL DOMAIN MELTDOWN', 36, 62);

    // Live Unread Inbox Counter
    const unread = running
      ? Math.floor(14 + Math.pow(view.currentX100 / 100, 2.2) * 85)
      : crashed
        ? '999,999+'
        : '14';
    ctx.fillStyle = tension > 0.4 ? COLOURS.danger : COLOURS.warning;
    ctx.font = '700 13px ui-monospace, monospace';
    ctx.fillText(`INBOX QUEUE: ${unread} UNREAD EMAILS`, 36, 88);

    // Center Big Multiplier Readout
    ctx.textAlign = 'center';
    const multColor = crashed ? COLOURS.danger : cashedOut ? COLOURS.success : tension > 0.6 ? COLOURS.danger : '#38bdf8';
    ctx.fillStyle = multColor;
    ctx.font = `900 ${crashed ? 68 : 64}px ui-monospace, monospace`;
    ctx.fillText(formatX(view.currentX100), 540, 58);

    // Current Milestone / Event Banner
    const currentMilestone = running ? MILESTONES[milestoneCount - 1] : undefined;
    const captionText = currentMilestone?.[1] ?? (crashed ? 'EMERGENCY DOMAIN PURGE INITIATED' : 'Thread quiet... for now');
    ctx.fillStyle = crashed ? COLOURS.danger : '#e2e8f0';
    ctx.font = '600 15px system-ui, sans-serif';
    ctx.fillText(captionText, 540, 92);

    // Bottom Stake line
    const [line, color] = stakeLine(view);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.fillRect(160, 495, 640, 36);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.strokeRect(160, 495, 640, 36);
    ctx.fillStyle = color;
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.fillText(line, 480, 518);

    // Red warning strobe flashing at extreme tension
    if (tension > 0.7 && !cashedOut && running) {
      const strobe = Math.sin(now * 0.015) * 0.5 + 0.5;
      ctx.fillStyle = `rgba(239, 68, 68, ${0.18 * strobe * depth})`;
      ctx.fillRect(0, 0, 960, 540);
    }

    ctx.restore();
  }

  return { draw };
}
