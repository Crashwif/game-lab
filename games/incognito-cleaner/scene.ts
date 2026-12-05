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
  [120, 'Last 24 hours cleared smoothly'],
  [150, 'Odd shopping cart history scrubbed'],
  [200, 'Unfiltered gaming forums purged'],
  [250, 'VPN logs scrambled just in time'],
  [300, 'Corporate drone hovers outside cube'],
  [500, 'Disk overwrite at 80 percent speed'],
  [1000, 'Zero-day audit probe deflected'],
  [10000, 'MAC address spoofed into toaster'],
  [100000, 'IT team deletes own credentials'],
  [1000000, 'Promoted to Chief Security Officer'],
];

const COLOURS = {
  bgDark: '#0b0f19',
  cubicle: '#1e293b',
  cubicleWall: '#151d2a',
  desk: '#2d3748',
  screenCyan: '#00f2fe',
  screenRed: '#ff2a5f',
  screenGreen: '#10b981',
  warningYellow: '#f59e0b',
  text: '#f8fafc',
  muted: '#94a3b8',
  accent: '#38bdf8',
  crashed: '#ef4444',
  safe: '#34d399',
};

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function stakeLine(view: SceneView): [string, string] {
  if (view.cashoutX100 !== null) {
    return [`Swapped to spreadsheet at ${formatX(view.cashoutX100)} · IT walked right past!`, COLOURS.safe];
  }
  if (view.stake === null) {
    return [view.phase === 'crashed' ? 'Audit alarm blasted · no credits lost' : 'Watching network crawl · no credits riding', COLOURS.muted];
  }
  if (view.phase === 'crashed') {
    return [`Full audit broadcast! Your ${credits(view.stake)} seized by HR`, COLOURS.crashed];
  }
  return [`Deleting furiously · ${credits(view.stake)} riding`, COLOURS.accent];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'techno', crash: 'siren' });

  let prevPhase: SceneView['phase'] | null = null;
  let prevCashout: number | null = null;
  let prevMilestone = 0;
  let lastKeyTick = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const cashedOut = view.cashoutX100 !== null;
    const tension = clamp01(1 - 100 / Math.max(100, view.currentX100));
    const depth = clamp01(Math.log10(Math.max(1, view.currentX100 / 100)) / 3);

    audio.update(view.phase, tension);
    const milestoneIdx = MILESTONES.filter(([x]) => view.currentX100 >= x).length;

    if (prevPhase !== null && running && cashedOut && prevCashout === null) audio.cashout();
    if (crashed && prevPhase !== 'crashed') audio.crash('siren', prevPhase === null || view.crashAge > 1500);
    if (running && prevPhase === 'running') {
      if (milestoneIdx > prevMilestone) audio.milestone(milestoneIdx);
      const keyInterval = Math.max(70, 240 - tension * 170);
      if (now - lastKeyTick > keyInterval && !cashedOut) {
        audio.fx('click', 0.25 + 0.45 * tension);
        lastKeyTick = now;
      }
    }
    prevPhase = view.phase;
    prevCashout = view.cashoutX100;
    prevMilestone = milestoneIdx;

    const crashSec = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 14 * clamp01(1 - crashSec / 0.8) ** 2 : (running && !cashedOut ? tension * 2.2 : 0);
    const shakeX = shake * Math.sin(now * 0.08);
    const shakeY = shake * Math.cos(now * 0.09);

    ctx.save();
    ctx.translate(shakeX, shakeY);

    // Background - Corporate office & ceiling grid
    ctx.fillStyle = COLOURS.bgDark;
    ctx.fillRect(0, 0, 960, 540);

    // Ceiling tiles and fluorescent tube lights
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2;
    for (let x = 60; x < 960; x += 120) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 160);
      ctx.stroke();
    }
    ctx.strokeRect(0, 50, 960, 1);
    ctx.strokeRect(0, 110, 960, 1);

    // IT Scanning Drones from ceiling
    const droneCount = 2 + Math.floor(tension * 3);
    for (let i = 0; i < droneCount; i++) {
      const droneX = 140 + i * 190 + Math.sin(now * 0.003 + i) * 25;
      const droneY = 40 + (crashed ? 40 : 15 * tension) + Math.cos(now * 0.004 + i) * 6;

      // Scan beam down
      const beamAlpha = crashed ? 0.35 + 0.2 * Math.sin(now * 0.03) : (0.08 + 0.22 * tension);
      const beamColor = crashed ? `rgba(239, 68, 68, ${beamAlpha})` : `rgba(245, 158, 11, ${beamAlpha})`;
      ctx.fillStyle = beamColor;
      ctx.beginPath();
      ctx.moveTo(droneX, droneY + 12);
      ctx.lineTo(droneX - 55 - tension * 35, 340);
      ctx.lineTo(droneX + 55 + tension * 35, 340);
      ctx.closePath();
      ctx.fill();

      // Drone body
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.roundRect(droneX - 22, droneY, 44, 16, 6);
      ctx.fill();
      // Drone eye
      ctx.fillStyle = crashed || tension > 0.6 ? '#ef4444' : '#38bdf8';
      ctx.beginPath();
      ctx.arc(droneX, droneY + 8, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Cubicle partition wall & Desk
    ctx.fillStyle = COLOURS.cubicleWall;
    ctx.fillRect(80, 180, 800, 170);
    ctx.fillStyle = COLOURS.cubicle;
    ctx.fillRect(100, 200, 760, 150);

    // Desk surface
    ctx.fillStyle = COLOURS.desk;
    ctx.beginPath();
    ctx.roundRect(140, 350, 680, 150, 12);
    ctx.fill();

    // Protagonist & Screen Centerpiece
    const workerX = 480;
    const workerY = 320;

    if (cashedOut) {
      // SAFE STATE: Laptop shut, sipping coffee mug, calm posture
      // Closed laptop
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(400, 335, 160, 12);
      ctx.fillStyle = '#10b981';
      ctx.fillRect(470, 338, 20, 4); // Little green sleep LED

      // Person sitting upright sipping coffee
      ctx.fillStyle = '#3b82f6'; // Clean shirt
      ctx.beginPath();
      ctx.ellipse(workerX, workerY + 45, 42, 38, 0, 0, Math.PI * 2);
      ctx.fill();
      // Head
      ctx.fillStyle = '#fbcfe8';
      ctx.beginPath();
      ctx.arc(workerX, workerY, 24, 0, Math.PI * 2);
      ctx.fill();
      // Cool sunglasses / peaceful smirk
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(workerX - 16, workerY - 4, 32, 6);
      // Coffee mug held up
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(workerX + 18, workerY + 2, 18, 22);
      ctx.fillStyle = '#10b981';
      ctx.font = '700 8px sans-serif';
      ctx.fillText('#1', workerX + 27, workerY + 14);

      // Security officer silhouette walking past in background
      const guardX = 720 - ((now * 0.05) % 80);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.7)';
      ctx.beginPath();
      ctx.arc(guardX, 220, 18, 0, Math.PI * 2);
      ctx.rect(guardX - 16, 238, 32, 70);
      ctx.fill();
    } else if (crashed) {
      // CRASHED STATE: Red sirens flashing, panic hands, audit broadcast
      const sirenPulse = Math.sin(now * 0.02) > 0;
      ctx.fillStyle = sirenPulse ? 'rgba(239, 68, 68, 0.22)' : 'rgba(239, 68, 68, 0.08)';
      ctx.fillRect(0, 0, 960, 540);

      // Screen flashing ALERT / WEBCAM
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(320, 200, 320, 140);
      ctx.fillStyle = '#b91c1c';
      ctx.fillRect(325, 205, 310, 130);
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 18px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('⚠ AUDIT COMPROMISED ⚠', 480, 240);
      ctx.font = '600 12px monospace';
      ctx.fillText('WEBCAM & TAB HISTORY BROADCASTING', 480, 270);
      ctx.fillStyle = '#fde047';
      ctx.fillText('HR NOTIFIED // NETWORK LOCKED', 480, 300);

      // Person clutching head in despair
      ctx.fillStyle = '#e11d48';
      ctx.beginPath();
      ctx.ellipse(workerX, workerY + 65, 46, 36, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fbcfe8';
      ctx.beginPath();
      ctx.arc(workerX, workerY + 20, 24, 0, Math.PI * 2);
      ctx.fill();
      // Panicked hands on head
      ctx.fillStyle = '#fbcfe8';
      ctx.beginPath();
      ctx.arc(workerX - 26, workerY + 12, 11, 0, Math.PI * 2);
      ctx.arc(workerX + 26, workerY + 12, 11, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // RUNNING / WAITING STATE: Sweaty furiously deleting tabs
      const mash = running ? Math.sin(now * 0.04) * 8 : 0;
      const sweat = running ? Math.sin(now * 0.015) : 0;

      // Ultra-wide monitor
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.roundRect(290, 185, 380, 150, 8);
      ctx.fill();
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(296, 191, 368, 138);

      // Mini browser tabs on screen closing rapidly
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(296, 191, 368, 20);
      const tabCount = Math.max(1, 7 - Math.floor(tension * 6));
      for (let t = 0; t < tabCount; t++) {
        ctx.fillStyle = t === tabCount - 1 ? '#ef4444' : '#475569';
        ctx.fillRect(302 + t * 50, 194, 46, 15);
      }

      // Screen content: progress bars and purge logs
      ctx.fillStyle = '#0369a1';
      ctx.fillRect(306, 220, 348, 100);
      ctx.fillStyle = '#38bdf8';
      ctx.font = '600 11px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`SCRUB SPEED: ${(100 + tension * 900).toFixed(0)} MB/s`, 316, 240);
      ctx.fillText(`CORPORATE PROBE: ${(tension * 100).toFixed(0)}% CLOSE`, 316, 260);

      // Scrub progress bar
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(316, 275, 328, 14);
      ctx.fillStyle = tension > 0.7 ? '#ef4444' : '#10b981';
      ctx.fillRect(318, 277, (324 * ((now * 0.001) % 1)), 10);

      // Worker body hunched over
      ctx.fillStyle = '#2563eb';
      ctx.beginPath();
      ctx.ellipse(workerX, workerY + 65, 48, 38, 0, 0, Math.PI * 2);
      ctx.fill();

      // Sweaty face
      ctx.fillStyle = '#fbcfe8';
      ctx.beginPath();
      ctx.arc(workerX, workerY + 22, 26, 0, Math.PI * 2);
      ctx.fill();

      // Panicked wide eyes
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(workerX - 8, workerY + 18, 6, 0, Math.PI * 2);
      ctx.arc(workerX + 8, workerY + 18, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(workerX - 8, workerY + 18, 3 + tension * 1.5, 0, Math.PI * 2);
      ctx.arc(workerX + 8, workerY + 18, 3 + tension * 1.5, 0, Math.PI * 2);
      ctx.fill();

      // Sweat droplets flying off
      if (running && tension > 0.2) {
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(workerX + 28 + sweat * 5, workerY + 10 - sweat * 6, 3 + tension * 2, 0, Math.PI * 2);
        ctx.arc(workerX - 28 - sweat * 5, workerY + 12 + sweat * 4, 3 + tension * 2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Furious mashing hands on keyboard
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(workerX - 80, workerY + 76, 160, 20); // Keyboard
      ctx.fillStyle = '#fbcfe8';
      ctx.beginPath();
      ctx.arc(workerX - 40 + mash, workerY + 78, 12, 0, Math.PI * 2);
      ctx.arc(workerX + 40 - mash, workerY + 78, 12, 0, Math.PI * 2);
      ctx.fill();
    }

    // TOP HUD & MULTIPLIER DISPLAY
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Game Title
    ctx.font = '800 24px system-ui, sans-serif';
    ctx.fillStyle = COLOURS.screenCyan;
    ctx.fillText('INCOGNITO CLEANER', 480, 36);

    // Subtitle / IT Crawler radar alert
    ctx.font = '600 13px monospace';
    ctx.fillStyle = crashed ? COLOURS.screenRed : (tension > 0.6 ? COLOURS.warningYellow : COLOURS.muted);
    const subText = crashed
      ? 'CRITICAL BREACH // CORPORATE AUDIT ACTIVE'
      : (running ? `RADAR PING: PROBE AT T-${Math.max(1, 10 - tension * 9.5).toFixed(1)}s` : 'READY TO PURGE BROWSER TRACES');
    ctx.fillText(subText, 480, 62);

    // Central Big Multiplier
    const multColor = crashed ? COLOURS.crashed : (cashedOut ? COLOURS.safe : (tension > 0.7 ? '#f97316' : COLOURS.screenCyan));
    const punchScale = crashed ? 1 + 0.2 * clamp01(1 - crashSec / 0.3) : 1;
    ctx.fillStyle = multColor;
    ctx.font = `800 ${Math.round((78 + depth * 14) * punchScale)}px ui-monospace, monospace`;
    ctx.fillText(formatX(view.currentX100), 480, 128);

    // Milestone / Status Banner
    const currentMilestone = MILESTONES[milestoneIdx - 1];
    const milestoneCaption = running && currentMilestone ? currentMilestone[1] : (crashed ? 'CACHE OVERWRITTEN TOO LATE' : 'Scrub your cache before the scan drone flags you');
    ctx.font = '600 20px system-ui, sans-serif';
    ctx.fillStyle = cashedOut ? COLOURS.safe : (crashed ? COLOURS.crashed : COLOURS.text);
    ctx.fillText(milestoneCaption, 480, 485, 880);

    // Stake line
    const [lineText, lineCol] = stakeLine(view);
    ctx.font = '500 16px system-ui, sans-serif';
    ctx.fillStyle = lineCol;
    ctx.fillText(lineText, 480, 515, 880);

    ctx.restore();
  }

  return { draw };
}
