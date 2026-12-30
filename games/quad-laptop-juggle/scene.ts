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
  bg: '#0a0d16',
  desk: '#161d2d',
  deskTop: '#1e283d',
  text: '#f1f5f9',
  muted: '#94a3b8',
  accent: '#38bdf8',
  crashed: '#ef4444',
  cashedOut: '#10b981',
  warn: '#f59e0b',
  ledGreen: '#22c55e',
  ledRed: '#f43f5e',
};

const MILESTONES: [x100: number, caption: string][] = [
  [120, 'First laptop muted on Zoom.'],
  [150, 'Second laptop camera taped over.'],
  [200, 'Nodding along to two different standups.'],
  [250, 'Third manager calls your name directly.'],
  [300, 'Simultaneous headset cough button spam.'],
  [500, 'Fourth laptop fan reaches jet turbine RPM.'],
  [1000, 'AI voice cloner handles Project B sprint.'],
  [10000, 'Collecting four six-figure salaries at once.'],
  [100000, 'Elected employee of the month twice.'],
  [1000000, 'Transcendent automated corporate godhead.'],
];

const LAPTOPS = [
  { x: 195, y: 345, angle: 0.22, company: 'FintechCorp', app: 'Zoom' },
  { x: 375, y: 325, angle: 0.07, company: 'HealthAI', app: 'Teams' },
  { x: 585, y: 325, angle: -0.07, company: 'CryptoDAO', app: 'Meet' },
  { x: 765, y: 345, angle: -0.22, company: 'MegaCorp', app: 'Webex' },
];

const NOTIFICATIONS = [
  'Slack: "Can everyone see my screen?"',
  'Boss 2: "Dave, you there? Turn on video."',
  'Ping: "Quick sync on Q4 deliverables?"',
  'Discord: "HOT MIC WARNING IN ROOM 3"',
];

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const popFont = (weight: number, size: number, pop: number) =>
  `${weight} ${size * (1 + 0.25 * pop * pop)}px system-ui, sans-serif`;

function stakeLine(view: SceneView): [text: string, colour: string] {
  const crashed = view.phase === 'crashed';
  if (view.cashoutX100 !== null) {
    return [`Wi-Fi cut at ${formatX(view.cashoutX100)} · 4 paychecks safely collected!`, COLOURS.cashedOut];
  }
  if (view.stake === null) {
    return [crashed ? 'Hot mic unmuted · watching HR meltdown' : 'Monitoring remote job chatter', COLOURS.muted];
  }
  if (crashed) {
    return [`Hot mic triggered! Your ${credits(view.stake)} terminated by HR`, COLOURS.crashed];
  }
  return [`Juggle running: ${credits(view.stake)} staked across 4 payrolls`, COLOURS.accent];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'techno', crash: 'siren' });

  let previousPhase: SceneView['phase'] | null = null;
  let previousCashout: number | null = null;
  let previousMilestone = 0;
  let lastDingTime = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const cashed = view.cashoutX100 !== null;

    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(view.currentX100 / 100) / 3);
    audio.update(view.phase, tension);

    const milestoneIndex = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;

    // Audio cues
    if (previousPhase !== null && running && cashed && previousCashout === null) {
      audio.cashout();
      audio.fx('kaching', 0.85);
    }
    if (crashed && previousPhase !== 'crashed') {
      audio.crash('siren', previousPhase === null || view.crashAge > 1500);
      audio.fx('scream', 0.8);
    }
    if (running && previousPhase === 'running') {
      if (milestoneIndex > previousMilestone) {
        audio.milestone(milestoneIndex);
        audio.fx('ding', 0.7);
      }
      // Rapid keyboard keystrokes and random notification pings
      if (now - lastDingTime > Math.max(350, 1500 - tension * 1100)) {
        audio.fx('click', 0.25 + 0.4 * tension);
        if (Math.random() < 0.28) audio.fx('notify', 0.45);
        lastDingTime = now;
      }
    }
    previousPhase = view.phase;
    previousCashout = view.cashoutX100;
    previousMilestone = milestoneIndex;

    const age = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 14 * clamp01(1 - age / 0.5) ** 2 : running ? tension * 2.5 * Math.sin(now * 0.05) : 0;

    const pop = (x100: number) => (running ? clamp01(1 - Math.log(view.currentX100 / x100) / 0.05) : 0);

    ctx.save();
    ctx.fillStyle = COLOURS.bg;
    ctx.fillRect(0, 0, 960, 540);

    // Camera shake
    if (shake !== 0) {
      ctx.translate(shake * Math.sin(now * 0.08), shake * Math.cos(now * 0.09));
    }

    // 1. Office background: Venetian blinds with neon gradient
    const ambientGrad = ctx.createLinearGradient(0, 0, 0, 360);
    ambientGrad.addColorStop(0, crashed ? '#350b12' : '#0e172a');
    ambientGrad.addColorStop(1, '#080d1a');
    ctx.fillStyle = ambientGrad;
    ctx.fillRect(0, 0, 960, 370);

    // Window blinds lines
    ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
    for (let y = 30; y < 280; y += 14) {
      ctx.fillRect(60, y, 840, 4);
    }

    // Overhead neon LED strip
    const ledGlow = ctx.createLinearGradient(180, 0, 780, 0);
    ledGlow.addColorStop(0, crashed ? '#ef4444' : cashed ? '#10b981' : '#38bdf8');
    ledGlow.addColorStop(1, crashed ? '#b91c1c' : cashed ? '#059669' : '#818cf8');
    ctx.fillStyle = ledGlow;
    ctx.fillRect(200, 38, 560, 3);

    // 2. Desk Surface
    ctx.fillStyle = COLOURS.desk;
    ctx.beginPath();
    ctx.moveTo(0, 360);
    ctx.lineTo(960, 360);
    ctx.lineTo(960, 540);
    ctx.lineTo(0, 540);
    ctx.fill();

    ctx.fillStyle = COLOURS.deskTop;
    ctx.fillRect(0, 360, 960, 10);

    // 3. Protagonist (The Sweat-Drenched Multi-Jobbed Hero)
    ctx.save();
    const workerX = 480;
    const headBob = running ? Math.sin(now * 0.012) * (2 + tension * 4) : cashed ? 6 : Math.sin(age * 20) * 8;
    const workerY = 275 + headBob;

    // Body / Hoodie
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.ellipse(workerX, workerY + 68, 56, 42, 0, 0, Math.PI * 2);
    ctx.fill();

    // Head
    ctx.fillStyle = '#f6d8ae';
    ctx.beginPath();
    ctx.arc(workerX, workerY, 32, 0, Math.PI * 2);
    ctx.fill();

    // Hair
    ctx.fillStyle = '#3b2f2f';
    ctx.beginPath();
    ctx.arc(workerX, workerY - 10, 32, Math.PI, 0);
    ctx.fill();

    // Eyes & Expression
    if (cashed) {
      // Reclined with cool sunglasses
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(workerX - 24, workerY - 6, 20, 10);
      ctx.fillRect(workerX + 4, workerY - 6, 20, 10);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(workerX - 4, workerY - 2);
      ctx.lineTo(workerX + 4, workerY - 2);
      ctx.stroke();

      // Smug smile
      ctx.strokeStyle = '#991b1b';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(workerX, workerY + 10, 12, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.stroke();
    } else if (crashed) {
      // Wide terrified eyes
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(workerX - 14, workerY - 2, 9, 0, Math.PI * 2);
      ctx.arc(workerX + 14, workerY - 2, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#b91c1c';
      ctx.beginPath();
      ctx.arc(workerX - 14, workerY - 2, 4, 0, Math.PI * 2);
      ctx.arc(workerX + 14, workerY - 2, 4, 0, Math.PI * 2);
      ctx.fill();

      // Screaming O mouth
      ctx.fillStyle = '#1e1b18';
      ctx.beginPath();
      ctx.ellipse(workerX, workerY + 15, 10, 14, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Eyes darting rapidly left and right
      const eyeLook = Math.sin(now * 0.015) * 5;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(workerX - 12, workerY - 2, 7, 0, Math.PI * 2);
      ctx.arc(workerX + 12, workerY - 2, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(workerX - 12 + eyeLook, workerY - 2, 3.5, 0, Math.PI * 2);
      ctx.arc(workerX + 12 + eyeLook, workerY - 2, 3.5, 0, Math.PI * 2);
      ctx.fill();

      // Nervous mouth
      ctx.strokeStyle = '#7c2d12';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(workerX - 10, workerY + 14);
      ctx.lineTo(workerX + 10, workerY + 14 + Math.sin(now * 0.02) * 2);
      ctx.stroke();

      // Flying sweat beads (scales with tension)
      const numDrops = 1 + Math.floor(tension * 5);
      ctx.fillStyle = '#38bdf8';
      for (let i = 0; i < numDrops; i++) {
        const dropPhase = (now * 0.003 + i * 1.5) % 1;
        const dropX = workerX + (i % 2 === 0 ? -38 - dropPhase * 24 : 38 + dropPhase * 24);
        const dropY = workerY - 12 + dropPhase * 40;
        ctx.beginPath();
        ctx.arc(dropX, dropY, 2.5 + tension * 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Headset with two boom mics (one left, one right for different calls)
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(workerX, workerY - 4, 35, Math.PI * 0.85, Math.PI * 0.15, true);
    ctx.stroke();
    // Ear cups
    ctx.fillStyle = '#0369a1';
    ctx.fillRect(workerX - 38, workerY - 12, 8, 18);
    ctx.fillRect(workerX + 30, workerY - 12, 8, 18);
    // Boom mics
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(workerX - 34, workerY);
    ctx.lineTo(workerX - 14, workerY + 16);
    ctx.moveTo(workerX + 34, workerY);
    ctx.lineTo(workerX + 14, workerY + 18);
    ctx.stroke();
    ctx.fillStyle = crashed ? '#ef4444' : '#10b981';
    ctx.beginPath();
    ctx.arc(workerX - 13, workerY + 16, 3, 0, Math.PI * 2);
    ctx.arc(workerX + 13, workerY + 18, 3, 0, Math.PI * 2);
    ctx.fill();

    // Typing hands blur (running) or peace sign (cashed) or panic hands (crashed)
    if (crashed) {
      // Hands on face screaming
      ctx.fillStyle = '#f6d8ae';
      ctx.beginPath();
      ctx.arc(workerX - 32, workerY + 4, 10, 0, Math.PI * 2);
      ctx.arc(workerX + 32, workerY + 4, 10, 0, Math.PI * 2);
      ctx.fill();
    } else if (cashed) {
      // Relaxed thumbs up
      ctx.fillStyle = '#f6d8ae';
      ctx.beginPath();
      ctx.arc(workerX - 44, workerY + 40, 10, 0, Math.PI * 2);
      ctx.arc(workerX + 44, workerY + 40, 10, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Rapid typing motion hands across keyboards
      const typeSwing = Math.sin(now * 0.035) * 14;
      ctx.fillStyle = 'rgba(246, 216, 174, 0.85)';
      ctx.beginPath();
      ctx.arc(workerX - 45 + typeSwing, workerY + 54, 9, 0, Math.PI * 2);
      ctx.arc(workerX + 45 - typeSwing, workerY + 54, 9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 4. Four Laptops on the Desk
    LAPTOPS.forEach((lap, idx) => {
      ctx.save();
      ctx.translate(lap.x, lap.y);
      ctx.rotate(lap.angle);

      const screenW = 148;
      const screenH = 92;

      // Laptop lid shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.fillRect(-screenW / 2 + 4, -screenH + 4, screenW, screenH);

      // Laptop Bezel
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-screenW / 2, -screenH, screenW, screenH, 6);
      ctx.fill();
      ctx.stroke();

      // Screen Display Area
      const innerW = screenW - 12;
      const innerH = screenH - 18;
      const screenX = -innerW / 2;
      const screenY = -screenH + 8;

      let screenBg = '#0f172a';
      if (cashed) {
        screenBg = '#064e3b';
      } else if (crashed) {
        const flash = Math.sin(now * 0.02 + idx) > 0;
        screenBg = flash ? '#991b1b' : '#450a0a';
      } else {
        screenBg = idx % 2 === 0 ? '#0d2238' : '#14213d';
      }

      ctx.fillStyle = screenBg;
      ctx.fillRect(screenX, screenY, innerW, innerH);

      // Webcam LED
      const camX = 0;
      const camY = -screenH + 4;
      ctx.beginPath();
      ctx.arc(camX, camY, 2.5, 0, Math.PI * 2);
      if (crashed) {
        ctx.fillStyle = COLOURS.ledRed;
      } else if (cashed) {
        ctx.fillStyle = '#64748b'; // off
      } else {
        // Blinks amber to green
        const blink = Math.sin(now * 0.008 + idx * 1.5) > 0.2;
        ctx.fillStyle = blink ? COLOURS.ledGreen : COLOURS.warn;
      }
      ctx.fill();

      // Screen Content
      if (cashed) {
        ctx.fillStyle = '#6ee7b7';
        ctx.font = '600 10px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('WI-FI DROPPED', 0, screenY + 24);
        ctx.fillStyle = '#d1fae5';
        ctx.font = '500 8px sans-serif';
        ctx.fillText('Reconnecting...', 0, screenY + 40);
        ctx.fillText('Paycheck # ' + (idx + 1) + ' SAVED', 0, screenY + 56);
      } else if (crashed) {
        ctx.fillStyle = '#fecaca';
        ctx.font = '700 10px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('HOT MIC ACTIVE!', 0, screenY + 20);
        ctx.font = '600 8px sans-serif';
        ctx.fillText('HR ENTERED CALL', 0, screenY + 36);
        // Audio peak meter maxed
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(-innerW / 2 + 10, screenY + 48, innerW - 20, 8);
        ctx.fillStyle = '#ffffff';
        ctx.font = '600 7px monospace';
        ctx.fillText('FEEDBACK LOOP 110dB', 0, screenY + 68);
      } else {
        // Active Meeting UI
        ctx.fillStyle = '#94a3b8';
        ctx.font = '600 8px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(`${lap.app} · ${lap.company}`, screenX + 6, screenY + 12);

        // Grid of tiny avatar boxes
        const boxSize = 18;
        for (let r = 0; r < 2; r++) {
          for (let c = 0; c < 3; c++) {
            const bx = screenX + 8 + c * 24;
            const by = screenY + 20 + r * 22;
            ctx.fillStyle = (r + c + idx) % 2 === 0 ? '#1e293b' : '#334155';
            ctx.fillRect(bx, by, boxSize, boxSize);
            // tiny person silhouette
            ctx.fillStyle = '#64748b';
            ctx.beginPath();
            ctx.arc(bx + boxSize / 2, by + 6, 3, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Hot mic volume meter bar
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(screenX + 88, screenY + 22, 38, 38);
        const micLevel = 4 + Math.sin(now * 0.02 + idx * 2) * 14 + tension * 16;
        ctx.fillStyle = tension > 0.6 ? '#f43f5e' : tension > 0.3 ? '#f59e0b' : '#10b981';
        ctx.fillRect(screenX + 92, screenY + 56 - clamp01(micLevel / 30) * 30, 8, clamp01(micLevel / 30) * 30);

        ctx.fillStyle = '#cbd5e1';
        ctx.font = '600 7px monospace';
        ctx.textAlign = 'left';
        ctx.fillText('MIC: ON', screenX + 104, screenY + 42);
      }

      // Laptop keyboard base (tilted forward)
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-screenW / 2 - 8, 0);
      ctx.lineTo(screenW / 2 + 8, 0);
      ctx.lineTo(screenW / 2 + 14, 26);
      ctx.lineTo(-screenW / 2 - 14, 26);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Keyboard keys grid hint
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-screenW / 2 + 2, 4, screenW - 4, 12);
      // Trackpad
      ctx.fillStyle = '#334155';
      ctx.fillRect(-16, 18, 32, 6);

      ctx.restore();
    });

    // 5. Floating Alert Pill (Slack/Teams ping)
    if (running && tension > 0.15) {
      const pingIdx = Math.floor((now / 2200) % NOTIFICATIONS.length);
      const pingText = NOTIFICATIONS[pingIdx] ?? 'Slack: "Dave? You speaking?"';
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
      ctx.strokeStyle = tension > 0.6 ? COLOURS.crashed : COLOURS.warn;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(310, 182, 340, 28, 14);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#f8fafc';
      ctx.font = '600 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`⚡ ${pingText}`, 480, 200);
      ctx.restore();
    }

    // 6. HUD - Header
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.fillStyle = COLOURS.text;
    ctx.font = '800 38px system-ui, sans-serif';
    ctx.fillText('QUAD LAPTOP JUGGLE', 480, 52);

    ctx.font = '600 14px system-ui, sans-serif';
    ctx.fillStyle = COLOURS.muted;
    ctx.fillText('4 SIMULTANEOUS STANDUPS · KEEP ALL MICS MUTED OR DIE', 480, 84);

    // Multiplier readout
    const punch = crashed ? (1 - clamp01((age - 0.12) / 0.25)) ** 2 : 0;
    const multColor = crashed ? COLOURS.crashed : cashed ? COLOURS.cashedOut : COLOURS.accent;
    ctx.fillStyle = multColor;
    ctx.font = `800 ${76 * (1 + 0.18 * punch + 0.08 * depth)}px ui-monospace, monospace`;
    ctx.fillText(formatX(view.currentX100), 480, 142);

    // Milestone / Phase status
    const passedMilestone = running ? MILESTONES[milestoneIndex - 1] : undefined;
    const phaseLabel = passedMilestone ? passedMilestone[1] : view.phase === 'betting' ? 'Stacking 4 MacBooks on desk...' : view.phase === 'crashed' ? 'ALL 4 MICS HOT! TERMINATED FROM EVERY JOB!' : 'Waiting for sprint sync';
    ctx.fillStyle = crashed ? '#fca5a5' : COLOURS.text;
    ctx.font = popFont(600, 20, pop(passedMilestone?.[0] ?? 100));
    ctx.fillText(phaseLabel, 480, 476, 880);

    // Stake line
    const [line, colour] = stakeLine(view);
    ctx.fillStyle = colour;
    ctx.font = popFont(600, 17, cashed ? pop(view.cashoutX100 ?? 100) : 0);
    ctx.fillText(line, 480, 508, 880);

    ctx.restore();
  }

  return { draw };
}
