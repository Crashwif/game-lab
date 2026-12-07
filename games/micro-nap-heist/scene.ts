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
  [120, 'Coat propped on chair; snoozing under desk'],
  [150, 'Pillow made of folded quarterly reports'],
  [200, 'HR specialist walks past without noticing'],
  [250, 'Deep REM stage unlocked beneath ethernet cables'],
  [300, 'Snore bubbles sync with mechanical keyboard clatter'],
  [500, "Coffee runner places fresh latte on dummy's desk"],
  [1000, 'Earned full lunch hour while completely comatose'],
  [10000, 'Promoted to Senior Nap Strategist on autopilot'],
  [100000, 'Cubicle declared sacred zero-interruption sanctuary'],
  [1000000, 'Ascends to immortal corporate dreamland royalty'],
];

const COLOURS = {
  bg: '#161922',
  wall: '#2a324b',
  partition: '#415278',
  deskWood: '#9e6938',
  deskShadow: '#1a1829',
  accent: '#facc15',
  cashout: '#4ade80',
  crashed: '#f87171',
  text: '#f3f4f6',
  muted: '#9ca3af',
  coffee: '#451a03',
  sleeper: '#38bdf8',
};

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;

export function createScene(): Scene {
  const audio = pageAudio({ style: 'lofi', crash: 'slam' });

  let prevPhase: SceneView['phase'] | null = null;
  let prevCashout: number | null = null;
  let prevMilestone = 0;
  let prevSnoreStep = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, _now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const cashedOut = view.cashoutX100 !== null;
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(view.currentX100 / 100) / 3);

    audio.update(view.phase, tension);
    const milestoneCount = MILESTONES.filter(([m]) => view.currentX100 >= m).length;

    // Snore cycle pacing
    const snoreStep = Math.floor(view.elapsed / 900);
    if (running && snoreStep > prevSnoreStep && !cashedOut) {
      audio.fx('bubble', 0.25 + 0.4 * tension);
    }
    if (prevPhase !== null && running && cashedOut && prevCashout === null) {
      audio.cashout();
      audio.fx('whoosh', 0.9);
      audio.fx('kaching', 0.8);
    }
    if (crashed && prevPhase !== 'crashed') {
      audio.crash('slam', prevPhase === null || view.crashAge > 1400);
      audio.fx('thud', 1.0);
    }
    if (running && prevPhase === 'running' && milestoneCount > prevMilestone) {
      audio.milestone(milestoneCount);
    }

    prevPhase = view.phase;
    prevCashout = view.cashoutX100;
    prevMilestone = milestoneCount;
    prevSnoreStep = snoreStep;

    const crashAgeSec = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shakeMag = crashed ? 14 * clamp01(1 - crashAgeSec / 0.5) ** 2 : (running ? Math.sin(view.elapsed * 0.01) * tension * 2 : 0);
    const shakeX = shakeMag * Math.sin(view.elapsed * 0.05);
    const shakeY = shakeMag * Math.cos(view.elapsed * 0.06);

    ctx.save();
    ctx.translate(shakeX, shakeY);

    // 1. Cubicle Room Background
    ctx.fillStyle = COLOURS.bg;
    ctx.fillRect(-20, -20, 1000, 580);

    // Partition fabric wall
    ctx.fillStyle = COLOURS.partition;
    ctx.fillRect(80, 50, 800, 310);
    ctx.fillStyle = COLOURS.wall;
    ctx.fillRect(80, 50, 800, 14);

    // Sticky notes & poster on partition
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(130, 90, 48, 48);
    ctx.fillStyle = '#fbcfe8';
    ctx.fillRect(190, 96, 44, 44);
    ctx.fillStyle = '#bae6fd';
    ctx.fillRect(780, 85, 60, 70);
    ctx.fillStyle = '#1e293b';
    ctx.font = '700 8px sans-serif';
    ctx.fillText('POSTURE!', 135, 110);
    ctx.fillText('URGENT', 195, 115);
    ctx.fillText('HANG IN', 788, 115);
    ctx.fillText('THERE', 793, 128);

    // Manager shadow sweeping across background as tension rises
    if (running || crashed) {
      const shadowSweep = (view.elapsed * 0.08) % 1200 - 200;
      const shadowGrad = ctx.createRadialGradient(shadowSweep, 180, 20, shadowSweep, 180, 190);
      shadowGrad.addColorStop(0, `rgba(15, 23, 42, ${0.45 + 0.35 * tension})`);
      shadowGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
      ctx.fillStyle = shadowGrad;
      ctx.fillRect(80, 50, 800, 310);
    }

    // 2. The Desk & Cubicle Floor
    ctx.fillStyle = '#1e2330';
    ctx.fillRect(60, 360, 840, 180); // floor
    // Desk Surface
    ctx.fillStyle = COLOURS.deskWood;
    ctx.beginPath();
    ctx.roundRect(140, 270, 680, 24, 6);
    ctx.fill();
    // Desk shadow under table
    ctx.fillStyle = COLOURS.deskShadow;
    ctx.fillRect(230, 294, 500, 190);
    // Desk legs
    ctx.fillStyle = '#64748b';
    ctx.fillRect(210, 294, 20, 180);
    ctx.fillRect(730, 294, 20, 180);

    // Tangle of ethernet cables under desk
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(240, 300);
    ctx.bezierCurveTo(270, 420, 320, 470, 410, 465);
    ctx.stroke();
    ctx.strokeStyle = '#e11d48';
    ctx.beginPath();
    ctx.moveTo(710, 300);
    ctx.bezierCurveTo(680, 410, 610, 460, 520, 470);
    ctx.stroke();

    // Pillow of folded quarterly reports
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(300, 440, 90, 30);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(305, 444, 80, 4);
    ctx.fillRect(305, 452, 60, 4);
    ctx.fillRect(305, 460, 75, 4);

    // Monitor on Desk
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(490, 175, 170, 95);
    ctx.fillStyle = '#334155';
    ctx.fillRect(565, 270, 20, 24);
    ctx.fillRect(540, 288, 70, 6);
    // Monitor screen glow
    const screenGlow = cashedOut ? '#22c55e' : (crashed ? '#ef4444' : '#38bdf8');
    ctx.fillStyle = screenGlow;
    ctx.globalAlpha = 0.85;
    ctx.fillRect(496, 181, 158, 83);
    ctx.globalAlpha = 1.0;
    // Mock code / spreadsheet lines on screen
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(504, 190, 60, 6);
    ctx.fillRect(504, 202, 100, 4);
    ctx.fillRect(504, 212, 130, 4);
    ctx.fillRect(504, 222, 90, 4);
    ctx.fillRect(504, 234, 110, 4);
    if (cashedOut) {
      ctx.fillStyle = '#14532d';
      ctx.font = '900 12px sans-serif';
      ctx.fillText('EMAIL SENT!', 520, 252);
    }

    // Keyboard & Coffee Mug
    ctx.fillStyle = '#475569';
    ctx.fillRect(490, 276, 95, 10);
    // Coffee mug with shivering ripples
    const coffeeSway = running ? Math.sin(view.elapsed * 0.03) * (tension * 3) : 0;
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(685 + coffeeSway, 260, 24, 30);
    ctx.fillStyle = COLOURS.coffee;
    ctx.beginPath();
    ctx.ellipse(697 + coffeeSway, 260, 10, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // 3. Characters & States
    if (!cashedOut) {
      // Swivel Chair with Dummy Coat
      const chairX = 390;
      const chairY = 240;
      // Chair back
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.roundRect(chairX - 35, chairY - 50, 70, 90, 12);
      ctx.fill();

      if (!crashed) {
        // Coat Dummy on Chair: Propped coat + football/wig head
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.roundRect(chairX - 30, chairY - 35, 60, 75, 8); // coat body
        ctx.fill();
        // Fake collar & tie
        ctx.fillStyle = '#e2e8f0';
        ctx.beginPath();
        ctx.moveTo(chairX - 8, chairY - 35);
        ctx.lineTo(chairX + 8, chairY - 35);
        ctx.lineTo(chairX, chairY - 20);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(chairX - 2, chairY - 20, 4, 25);
        // Hat / wig atop chair
        ctx.fillStyle = '#78350f';
        ctx.beginPath();
        ctx.arc(chairX, chairY - 55, 18, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Crashed: Dummy collapsed in a heap!
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(chairX - 35, chairY + 45, 70, 20);
        ctx.fillStyle = '#78350f';
        ctx.beginPath();
        ctx.arc(chairX + 45, chairY + 55, 14, 0, Math.PI * 2);
        ctx.fill();
      }

      // Protagonist sleeping under the desk
      const sleepBreath = Math.sin(view.elapsed * 0.005) * 4;
      const snoozerX = 380;
      const snoozerY = 430 + (crashed ? 10 : sleepBreath);

      if (!crashed) {
        // Curled up peacefully
        ctx.fillStyle = COLOURS.sleeper;
        ctx.beginPath();
        ctx.ellipse(snoozerX + 50, snoozerY + 15, 45, 24, 0.1, 0, Math.PI * 2); // torso
        ctx.fill();
        // Head with sleep mask
        ctx.fillStyle = '#fbcfe8';
        ctx.beginPath();
        ctx.arc(snoozerX, snoozerY + 8, 20, 0, Math.PI * 2); // face
        ctx.fill();
        // Black sleep mask
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(snoozerX - 14, snoozerY + 2, 26, 10);
        // Floating Zzz Snore Bubbles
        const snoreProgress = (view.elapsed % 1800) / 1800;
        const zX = snoozerX + 30 + snoreProgress * 60;
        const zY = snoozerY - 15 - snoreProgress * 80;
        ctx.fillStyle = '#67e8f9';
        ctx.font = `bold ${16 + snoreProgress * 14}px monospace`;
        ctx.globalAlpha = 1 - snoreProgress;
        ctx.fillText('Z z z', zX, zY);
        ctx.globalAlpha = 1.0;
      } else {
        // Crashed: Busted wide awake under desk!
        ctx.fillStyle = COLOURS.sleeper;
        ctx.beginPath();
        ctx.ellipse(snoozerX + 50, snoozerY + 15, 45, 24, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fbcfe8';
        ctx.beginPath();
        ctx.arc(snoozerX, snoozerY + 5, 20, 0, Math.PI * 2);
        ctx.fill();
        // Huge panic eyes
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(snoozerX - 5, snoozerY + 3, 7, 0, Math.PI * 2);
        ctx.arc(snoozerX + 8, snoozerY + 3, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(snoozerX - 5, snoozerY + 3, 3, 0, Math.PI * 2);
        ctx.arc(snoozerX + 8, snoozerY + 3, 3, 0, Math.PI * 2);
        ctx.fill();
        // Open screaming mouth
        ctx.fillStyle = '#991b1b';
        ctx.beginPath();
        ctx.arc(snoozerX + 1, snoozerY + 14, 5, 0, Math.PI);
        ctx.fill();

        // Giant falling 3-ring binder slamming the desk
        const binderDrop = clamp01(crashAgeSec / 0.15);
        const binderY = 160 + binderDrop * 110;
        ctx.fillStyle = '#b91c1c';
        ctx.save();
        ctx.translate(340, binderY);
        ctx.rotate(-0.15);
        ctx.fillRect(-45, -25, 90, 50);
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 11px sans-serif';
        ctx.fillText('AUDIT BINDER', -40, 2);
        ctx.restore();
      }
    } else {
      // Cashed out: Ninja-rolled back onto chair! Typing like a maniac!
      const chairX = 490;
      const chairY = 245;
      const typeWiggle = Math.sin(view.elapsed * 0.05) * 4;

      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.roundRect(chairX - 35, chairY - 50, 70, 90, 12);
      ctx.fill();
      // Worker sitting up straight
      ctx.fillStyle = COLOURS.sleeper;
      ctx.beginPath();
      ctx.roundRect(chairX - 25, chairY - 30, 50, 70, 6);
      ctx.fill();
      // Energetic head with confident eyes
      ctx.fillStyle = '#fbcfe8';
      ctx.beginPath();
      ctx.arc(chairX, chairY - 45, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(chairX + 2, chairY - 48, 8, 3);
      // Arms reaching forward to keyboard
      ctx.fillStyle = COLOURS.sleeper;
      ctx.fillRect(chairX + 15, chairY - 15 + typeWiggle, 40, 12);

      // Speed lines & sparks near keyboard
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        const lx = 540 + i * 15;
        ctx.beginPath();
        ctx.moveTo(lx, 260);
        ctx.lineTo(lx - 10, 250 - (i % 2) * 10);
        ctx.stroke();
      }
    }

    // 4. HUD Multiplier, Milestone & Stake Readout
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Game Title & Tagline
    ctx.fillStyle = COLOURS.muted;
    ctx.font = '600 14px monospace';
    ctx.fillText('MICRO NAP HEIST · OFFICE STEALTH SNOOZE', 480, 28);

    // Multiplier Callout
    const multColor = crashed ? COLOURS.crashed : (cashedOut ? COLOURS.cashout : COLOURS.accent);
    const pulse = running ? 1 + 0.04 * Math.sin(view.elapsed * 0.01) : 1;
    ctx.fillStyle = multColor;
    ctx.font = `900 ${Math.floor(70 * pulse)}px monospace`;
    ctx.fillText(formatX(view.currentX100), 480, 90);

    // Milestone / Status Capsule Banner
    const currentMilestone = MILESTONES[milestoneCount - 1];
    let bannerText = 'Desk secured · Sneaking into position';
    if (crashed) bannerText = 'BUSTED! VP dropped the heavy audit binder!';
    else if (cashedOut) bannerText = `SAFE! Ninja-rolled back to desk at ${formatX(view.cashoutX100 ?? 100)}`;
    else if (currentMilestone) bannerText = currentMilestone[1];

    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.beginPath();
    ctx.roundRect(160, 124, 640, 32, 16);
    ctx.fill();
    ctx.strokeStyle = multColor;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = COLOURS.text;
    ctx.font = '600 15px sans-serif';
    ctx.fillText(bannerText, 480, 140);

    // Bottom Stake & Earnings Line
    let bottomText = 'Watching nap stealth run';
    let bottomCol = COLOURS.muted;
    if (cashedOut && view.payout !== null) {
      bottomText = `Secured ${credits(view.payout)} · Productive legend dodged the VP!`;
      bottomCol = COLOURS.cashout;
    } else if (view.stake !== null) {
      if (crashed) {
        bottomText = `${credits(view.stake)} caught snoring under the desk`;
        bottomCol = COLOURS.crashed;
      } else {
        bottomText = `${credits(view.stake)} resting on the line (${depth > 0.5 ? 'DEEP REM' : 'LIGHT SNOOZE'})`;
        bottomCol = COLOURS.accent;
      }
    }

    ctx.fillStyle = bottomCol;
    ctx.font = '700 17px monospace';
    ctx.fillText(bottomText, 480, 514);

    ctx.restore();
  }

  return { draw };
}
