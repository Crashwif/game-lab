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
  bgDark: '#080816',
  neonCyan: '#00f3ff',
  neonMagenta: '#ff2a85',
  gold: '#ffcf33',
  text: '#f8fafc',
  muted: '#94a3b8',
  crashed: '#ff3366',
  cashedOut: '#38ef7d',
  studioDesk: '#1a1b35',
  sweat: '#7dd3fc',
};

const MILESTONES: [x100: number, caption: string][] = [
  [120, 'Interviewer asks where the revenue comes from'],
  [150, 'Billionaire explains money is a mental construct'],
  [200, 'Studio teleprompter displays infinity glyphs'],
  [250, 'CFO in front row downs a flask in horror'],
  [300, 'Chart shows post-scarcity coffee for all humans'],
  [500, 'Quarter-billion followers cited as collateral'],
  [1000, 'Federal Reserve chair tweets confusion emoji'],
  [10000, 'Global GDP replaced by vibes-per-second index'],
  [100000, 'Interviewer gets hypnotized by infinite abundance'],
  [1000000, 'The universe runs entirely on free compute'],
];

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function stakeLine(view: SceneView): [text: string, colour: string] {
  const crashed = view.phase === 'crashed';
  if (view.cashoutX100 !== null) {
    return [`Vanished via Pod at ${formatX(view.cashoutX100)} · Post-Scarcity Secured!`, COLOURS.cashedOut];
  }
  if (view.stake === null) {
    return [crashed ? 'Broadcast cut · no credits lost' : 'Watching live interview · no stake in play', COLOURS.muted];
  }
  if (crashed) return [`Studio repossessed · your ${credits(view.stake)} vanished`, COLOURS.crashed];
  return [`Live on air · ${credits(view.stake)} riding on vibes`, COLOURS.neonCyan];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'synthwave', crash: 'shatter' });

  let previousPhase: SceneView['phase'] | null = null;
  let previousCashout: number | null = null;
  let previousMilestone = 0;
  let lastSweatTick = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(view.currentX100 / 100) / 3);
    const age = crashed ? Math.max(0, view.crashAge / 1000) : 0;

    audio.update(view.phase, tension);
    const milestoneIdx = MILESTONES.filter(([x]) => view.currentX100 >= x).length;

    if (previousPhase !== null && running && view.cashoutX100 !== null && previousCashout === null) {
      audio.cashout();
      audio.fx('whoosh', 0.9);
      audio.fx('kaching', 0.8);
    }
    if (crashed && previousPhase !== 'crashed') {
      audio.crash('shatter', previousPhase === null || view.crashAge > 1500);
      audio.fx('zap', 1.0);
    }
    if (running && previousPhase === 'running' && milestoneIdx > previousMilestone) {
      audio.milestone(milestoneIdx);
      audio.fx('airhorn', 0.6 + tension * 0.4);
    }

    if (running && view.elapsed - lastSweatTick > Math.max(120, 500 - tension * 380)) {
      lastSweatTick = view.elapsed;
      if (view.cashoutX100 === null) audio.fx('bubble', 0.3 + 0.4 * tension);
    }

    previousPhase = view.phase;
    previousCashout = view.cashoutX100;
    previousMilestone = milestoneIdx;

    // Shake on crash
    const shake = crashed ? 14 * clamp01(1 - age / 0.5) ** 2 : 0;
    const sx = shake ? Math.sin(age * 80) * shake : 0;
    const sy = shake ? Math.cos(age * 60) * shake : 0;

    ctx.save();
    ctx.translate(sx, sy);

    // Studio Background
    const bgGrad = ctx.createLinearGradient(0, 0, 0, 540);
    if (crashed) {
      const darkPulse = Math.max(0.08, 1 - age * 2);
      bgGrad.addColorStop(0, `rgba(15, 5, 10, ${darkPulse})`);
      bgGrad.addColorStop(1, '#050205');
    } else {
      bgGrad.addColorStop(0, '#0a0d24');
      bgGrad.addColorStop(0.6, '#131135');
      bgGrad.addColorStop(1, '#080816');
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 960, 540);

    // Grid Floor
    ctx.strokeStyle = crashed ? 'rgba(255, 50, 100, 0.1)' : 'rgba(0, 243, 255, 0.15)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= 960; x += 60) {
      ctx.beginPath();
      ctx.moveTo(x, 380);
      ctx.lineTo(480 + (x - 480) * 2, 540);
      ctx.stroke();
    }
    for (let y = 380; y <= 540; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(960, y);
      ctx.stroke();
    }

    // Studio Center Wall Monitor (The Balance Sheet vs Vibes)
    ctx.fillStyle = '#0f1124';
    ctx.fillRect(240, 70, 480, 230);
    ctx.strokeStyle = crashed ? COLOURS.crashed : COLOURS.neonMagenta;
    ctx.lineWidth = 3;
    ctx.strokeRect(240, 70, 480, 230);

    // Monitor Holographic Visual
    const chartTime = view.elapsed * 0.003;
    ctx.save();
    ctx.beginPath();
    ctx.rect(242, 72, 476, 226);
    ctx.clip();
    if (!crashed) {
      // Cosmic infinite wave
      ctx.beginPath();
      ctx.strokeStyle = `hsl(${(now * 0.1) % 360}, 90%, 65%)`;
      ctx.lineWidth = 3;
      for (let px = 0; px <= 480; px += 10) {
        const py = 180 + Math.sin(px * 0.03 + chartTime) * (20 + tension * 45);
        if (px === 0) ctx.moveTo(240 + px, py);
        else ctx.lineTo(240 + px, py);
      }
      ctx.stroke();

      // Infinity symbol projection at higher tension
      if (tension > 0.2) {
        ctx.strokeStyle = `rgba(0, 243, 255, ${tension * 0.7})`;
        ctx.lineWidth = 4 + depth * 4;
        ctx.beginPath();
        const ix = 480;
        const iy = 150;
        const scale = 24 + tension * 20;
        for (let t = 0; t <= Math.PI * 2; t += 0.1) {
          const rx = ix + (scale * 2 * Math.cos(t)) / (1 + Math.sin(t) ** 2);
          const ry = iy + (scale * 2 * Math.sin(t) * Math.cos(t)) / (1 + Math.sin(t) ** 2);
          if (t === 0) ctx.moveTo(rx, ry);
          else ctx.lineTo(rx, ry);
        }
        ctx.stroke();
      }

      ctx.fillStyle = COLOURS.neonCyan;
      ctx.font = '700 13px ui-monospace, monospace';
      ctx.fillText(tension < 0.4 ? 'GAAP EARNINGS: -$420,691,000' : 'VIBES INDEX: ∞ POST-SCARCITY', 480, 95);
    } else {
      // Repossession notice
      ctx.fillStyle = '#ff2244';
      ctx.font = '900 24px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('⚡ POWER CUT BY LANDLORD ⚡', 480, 160);
      ctx.font = '600 16px system-ui, sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText('OUTSTANDING FIAT RENT: $68,400.00 DUE NOW', 480, 195);
    }
    ctx.restore();

    // Studio Desk
    ctx.fillStyle = COLOURS.studioDesk;
    ctx.beginPath();
    ctx.moveTo(80, 480);
    ctx.lineTo(880, 480);
    ctx.lineTo(820, 540);
    ctx.lineTo(140, 540);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#2b2d5c';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Characters
    const founderFleeing = view.cashoutX100 !== null;
    const podLift = founderFleeing ? Math.min(320, (view.elapsed - (view.cashoutX100 ?? 0)) * 0.4) : 0;
    const sweatAmount = Math.floor(tension * 12);

    // Left Character: Aggressive Anchor
    ctx.save();
    ctx.translate(190, 420);
    // Anchor Body / Suit
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-35, -70, 70, 80);
    // Tie
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.moveTo(-6, -65);
    ctx.lineTo(6, -65);
    ctx.lineTo(0, -10);
    ctx.closePath();
    ctx.fill();
    // Head
    ctx.fillStyle = '#fbcfe8';
    ctx.beginPath();
    ctx.arc(0, -95, 26, 0, Math.PI * 2);
    ctx.fill();
    // Hair
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.arc(0, -108, 26, Math.PI, Math.PI * 2);
    ctx.fill();
    // Open shouting mouth pointing at founder
    ctx.fillStyle = '#881337';
    ctx.beginPath();
    ctx.ellipse(12, -90, 8, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    // Mic in hand
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(25, -60, 8, 30);
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(29, -65, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Right Character: Sweaty Founder (or Titanium Escape Pod)
    ctx.save();
    ctx.translate(760, 420 - podLift);

    if (founderFleeing) {
      // Escape Pod!
      ctx.fillStyle = COLOURS.gold;
      ctx.beginPath();
      ctx.ellipse(0, -80, 55, 95, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4;
      ctx.stroke();
      // Glass viewport with grinning face
      ctx.fillStyle = '#67e8f9';
      ctx.beginPath();
      ctx.arc(0, -95, 25, 0, Math.PI * 2);
      ctx.fill();
      // Thrust particles
      ctx.fillStyle = COLOURS.neonCyan;
      ctx.beginPath();
      ctx.moveTo(-25, 15);
      ctx.lineTo(25, 15);
      ctx.lineTo(0, 50 + Math.sin(now * 0.05) * 20);
      ctx.closePath();
      ctx.fill();
      // Banner bubble
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-110, -200, 220, 28);
      ctx.fillStyle = '#000000';
      ctx.font = '700 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('“CHECK MY FOLLOWER COUNT!”', 0, -181);
    } else {
      // Founder in black tee
      const gestRate = 4 + tension * 12;
      const armSwing = Math.sin(now * 0.01 * gestRate) * (15 + tension * 25);
      ctx.fillStyle = '#09090b'; // minimalist tee
      ctx.fillRect(-35, -70, 70, 80);

      // Frantic gesturing arms
      ctx.strokeStyle = '#fed7aa';
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-30, -50);
      ctx.lineTo(-60, -80 + armSwing);
      ctx.moveTo(30, -50);
      ctx.lineTo(60, -80 - armSwing);
      ctx.stroke();

      // Head
      ctx.fillStyle = '#fed7aa';
      ctx.beginPath();
      ctx.arc(0, -95, 26, 0, Math.PI * 2);
      ctx.fill();

      // Big stressed eyes
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-9, -96, 7, 0, Math.PI * 2);
      ctx.arc(9, -96, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.arc(-9, -96, 3, 0, Math.PI * 2);
      ctx.arc(9, -96, 3, 0, Math.PI * 2);
      ctx.fill();

      // Nervous mouth
      ctx.strokeStyle = '#9a3412';
      ctx.lineWidth = 3;
      ctx.beginPath();
      const mouthY = -82;
      ctx.moveTo(-10, mouthY + Math.sin(now * 0.02) * 3);
      ctx.lineTo(10, mouthY - Math.sin(now * 0.02) * 3);
      ctx.stroke();

      // Sweat drops flying off!
      if (!crashed && running) {
        ctx.fillStyle = COLOURS.sweat;
        for (let i = 0; i < sweatAmount; i++) {
          const dropSeed = i * 2.39 + now * 0.008;
          const dropX = Math.sin(dropSeed) * (35 + i * 4);
          const dropY = -120 + ((dropSeed * 80) % 70);
          ctx.beginPath();
          ctx.arc(dropX, dropY, 3 + (i % 3), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.restore();

    // Crash Scene overlay (Repo Worker unplugging power)
    if (crashed) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
      ctx.fillRect(0, 0, 960, 540);

      // Flashlight cone
      const gradFlash = ctx.createRadialGradient(480, 270, 20, 480, 270, 380);
      gradFlash.addColorStop(0, 'rgba(255, 255, 220, 0.45)');
      gradFlash.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gradFlash;
      ctx.fillRect(0, 0, 960, 540);

      // Unplugged Cord visual
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(350, 470);
      ctx.bezierCurveTo(420, 500, 460, 440, 520, 465);
      ctx.stroke();

      // Electric spark at the plug
      ctx.fillStyle = '#67e8f9';
      for (let s = 0; s < 8; s++) {
        const sa = (s * Math.PI) / 4 + now * 0.02;
        const sr = 14 + (s % 3) * 6;
        ctx.fillRect(520 + Math.cos(sa) * sr, 465 + Math.sin(sa) * sr, 4, 4);
      }

      ctx.fillStyle = '#f87171';
      ctx.font = '700 20px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('[BROADCAST TERMINATED: NONPAYMENT OF ELECTRIC BILL]', 480, 340);
    }

    // Top Broadcast Banner
    ctx.fillStyle = 'rgba(10, 14, 30, 0.9)';
    ctx.fillRect(0, 0, 960, 56);
    ctx.fillStyle = COLOURS.crashed;
    ctx.fillRect(20, 14, 80, 28);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('LIVE', 60, 33);

    ctx.fillStyle = COLOURS.text;
    ctx.font = '800 20px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('QUASI INFINITE · “REVENUE IS A MENTAL CONSTRUCT”', 115, 34);

    // Multiplier Display
    ctx.textAlign = 'center';
    const multColor = crashed ? COLOURS.crashed : (view.cashoutX100 !== null ? COLOURS.cashedOut : COLOURS.text);
    ctx.fillStyle = multColor;
    const punch = crashed ? Math.max(0, 1 - age * 3) : 0;
    ctx.font = `900 ${68 * (1 + punch * 0.2)}px ui-monospace, monospace`;
    ctx.fillText(formatX(view.currentX100), 480, 235);

    // Subtitle / Milestone Headline
    const currentMilestone = MILESTONES[milestoneIdx - 1];
    const headline = currentMilestone ? currentMilestone[1] : (crashed ? 'Landlord pulled the plug' : 'Awaiting opening revenue question...');
    ctx.fillStyle = crashed ? '#fda4af' : COLOURS.gold;
    ctx.font = '600 20px system-ui, sans-serif';
    ctx.fillText(`BREAKING: ${headline}`, 480, 385);

    // Bottom News Ticker / Stake Line
    ctx.fillStyle = '#0b0f19';
    ctx.fillRect(0, 495, 960, 45);
    ctx.fillStyle = '#ff2a85';
    ctx.fillRect(0, 492, 960, 3);

    const [lineText, lineCol] = stakeLine(view);
    ctx.fillStyle = lineCol;
    ctx.font = '700 17px system-ui, sans-serif';
    ctx.fillText(lineText, 480, 520);

    ctx.restore();
  }

  return { draw };
}
