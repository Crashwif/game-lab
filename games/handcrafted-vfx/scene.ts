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
  [120, 'First frame colored without stylus lag'],
  [150, 'Caffeine drip installed directly to desk'],
  [200, 'Director demands 800 more lens flares'],
  [250, 'Lead modeler begins weeping into keyframes'],
  [300, 'Studio notes arrive: make the cape wetter'],
  [500, 'Three render farms catch fire in tandem'],
  [1000, 'Feige walks in nodding at handcrafted pixels'],
  [10000, 'Oscar nomination secured on pure overtime'],
  [100000, 'Master file exported at 16K resolution'],
  [1000000, 'Every single photon rendered by hand forever'],
];

const COLOURS = {
  bg: '#0c0e17',
  desk: '#1b2030',
  monitorGlow: '#38bdf8',
  tabletGlow: '#fbbf24',
  sparkGold: '#fef08a',
  laserRed: '#f43f5e',
  exitGreen: '#22c55e',
  crashed: '#ef4444',
  text: '#f1f5f9',
  muted: '#94a3b8',
};

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function stakeLine(view: SceneView): [string, string] {
  const crashed = view.phase === 'crashed';
  if (view.cashoutX100 !== null) {
    return [`Master cut exported at ${formatX(view.cashoutX100)}! Grabbed muffin & escaped!`, COLOURS.exitGreen];
  }
  if (view.stake === null) {
    return [crashed ? 'Prompt fired · studio replaced with slop' : 'Observing bullpen crunch · no credits riding', COLOURS.muted];
  }
  if (crashed) return [`Lost ${credits(view.stake)} to synthetic six-fingered slop`, COLOURS.crashed];
  return [`Handcrafting frames · ${credits(view.stake)} riding`, COLOURS.sparkGold];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'chiptune', crash: 'shatter' });

  let prevPhase: SceneView['phase'] | null = null;
  let prevCashout: number | null = null;
  let prevMilestone = 0;
  let sparkCycle = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const cashed = view.cashoutX100 !== null;
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(view.currentX100 / 100) / 3);

    audio.update(view.phase, tension);
    const milestoneIdx = MILESTONES.filter(([x]) => view.currentX100 >= x).length;

    if (prevPhase !== null && running && cashed && prevCashout === null) {
      audio.cashout();
      audio.fx('whoosh', 0.8);
    }
    if (crashed && prevPhase !== 'crashed') {
      audio.crash('shatter', prevPhase === null || view.crashAge > 1500);
      audio.fx('zap', 0.9);
    }
    if (running && prevPhase === 'running' && milestoneIdx > prevMilestone) {
      audio.milestone(milestoneIdx);
      audio.fx('ding', 0.6 + 0.4 * tension);
    }
    prevPhase = view.phase;
    prevCashout = view.cashoutX100;
    prevMilestone = milestoneIdx;

    const crashAgeSec = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 14 * clamp01(1 - crashAgeSec / 0.6) ** 2 : running ? tension * 1.8 * Math.sin(now * 0.04) : 0;

    ctx.save();
    ctx.translate(shake * Math.sin(now * 0.05), shake * Math.cos(now * 0.07));

    // 1. Studio Background
    const bgGrad = ctx.createLinearGradient(0, 0, 0, 540);
    bgGrad.addColorStop(0, '#070913');
    bgGrad.addColorStop(1, '#111827');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 960, 540);

    // Wall grid / server rack lights
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(40, 60, 220, 200);
    for (let r = 0; r < 6; r++) {
      ctx.fillStyle = (now + r * 200) % 600 > 300 ? '#22c55e' : '#f59e0b';
      ctx.fillRect(52, 75 + r * 30, 8, 8);
      ctx.fillStyle = '#0ea5e9';
      ctx.fillRect(68, 75 + r * 30, 16, 4);
    }

    // Emergency Fire Exit Door (Top Right)
    ctx.fillStyle = cashed ? '#15803d' : '#1e293b';
    ctx.fillRect(840, 70, 70, 120);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(845, 75, 60, 20);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 11px ui-monospace, monospace';
    ctx.fillText('EXIT 🏃', 852, 89);
    if (cashed) {
      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 3;
      ctx.strokeRect(840, 70, 70, 120);
    }

    // Workstation Desk
    ctx.fillStyle = COLOURS.desk;
    ctx.fillRect(100, 320, 760, 220);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(80, 340, 800, 18);

    // Dual Monitors
    // Main Drawing Tablet (Angled Cintiq)
    ctx.save();
    ctx.translate(430, 260);
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(-160, -90, 320, 180, 10);
    ctx.fill();

    // Cintiq screen
    ctx.fillStyle = crashed ? '#450a0a' : '#0369a1';
    ctx.fillRect(-148, -78, 296, 156);

    // Render content on screen
    if (!crashed) {
      // Handcrafted superhero lightning spark being drawn
      ctx.strokeStyle = COLOURS.sparkGold;
      ctx.lineWidth = 3 + Math.sin(now * 0.02);
      ctx.beginPath();
      ctx.moveTo(-100, 20);
      ctx.lineTo(-40, -30);
      ctx.lineTo(10, 10);
      ctx.lineTo(80, -40);
      ctx.lineTo(120, 30);
      ctx.stroke();

      // Lens flare circles
      ctx.fillStyle = 'rgba(254, 240, 138, 0.35)';
      ctx.beginPath();
      ctx.arc(10, 10, 24 + tension * 16, 0, Math.PI * 2);
      ctx.fill();

      // Frame scrubber & UI
      ctx.fillStyle = 'rgba(15, 23, 42, 0.7)';
      ctx.fillRect(-148, 50, 296, 28);
      ctx.fillStyle = '#38bdf8';
      ctx.font = '600 10px monospace';
      ctx.fillText(`FRM ${Math.floor(view.elapsed / 41)} / 2400 · HANDCRAFTED`, -140, 68);
    } else {
      // Crashed: Uncanny prompt slop representation
      ctx.fillStyle = '#dc2626';
      ctx.font = '900 13px ui-monospace, monospace';
      ctx.fillText('⚠ PROMPT BUTTON OVERRIDE ⚠', -120, -50);
      // Six-fingered melted hands
      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = 4;
      for (let f = 0; f < 6; f++) {
        ctx.beginPath();
        ctx.moveTo(-80 + f * 28, 40);
        ctx.lineTo(-75 + f * 28 + Math.sin(crashAgeSec * 8 + f) * 12, -20);
        ctx.stroke();
      }
      ctx.fillStyle = '#f43f5e';
      ctx.fillText('MUTANT SLOP: 6 FINGERS DETECTED', -115, 66);
    }
    ctx.restore();

    // Secondary Monitor (Timeline / Notes)
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(180, 200, 130, 100);
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(185, 205, 120, 90);
    ctx.fillStyle = '#e0f2fe';
    ctx.font = '500 8px monospace';
    ctx.fillText('VFX_v99_FINAL_REAL.mov', 190, 218);
    ctx.fillText(`Caffeine: ${Math.min(999, Math.floor(100 + tension * 800))}%`, 190, 232);
    ctx.fillText(`Flares: ${Math.floor(200 + depth * 1400)}`, 190, 246);
    ctx.fillText('Notes: MORE WET', 190, 260);

    // Laser pointer dots targeting screen (studio execs)
    if (running && tension > 0.2) {
      const lx = 430 + Math.sin(now * 0.009) * 110;
      const ly = 240 + Math.cos(now * 0.012) * 45;
      ctx.fillStyle = COLOURS.laserRed;
      ctx.beginPath();
      ctx.arc(lx, ly, 4 + Math.sin(now * 0.05), 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.4)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(960, 100);
      ctx.lineTo(lx, ly);
      ctx.stroke();
    }

    // Coffee Mugs Stacking (escalates with tension)
    const cupCount = Math.min(10, Math.floor(2 + tension * 8 + depth * 4));
    for (let c = 0; c < cupCount; c++) {
      const cx = 330 + (c % 2) * 2;
      const cy = 310 - c * 14;
      ctx.fillStyle = c % 2 === 0 ? '#f8fafc' : '#cbd5e1';
      ctx.fillRect(cx - 10, cy, 20, 12);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(cx + 8, cy + 2, 4, 8); // handle
    }
    // Steam from topmost cup
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.beginPath();
    ctx.moveTo(330, 310 - cupCount * 14);
    ctx.quadraticCurveTo(335 + Math.sin(now * 0.01) * 6, 290 - cupCount * 14, 330, 275 - cupCount * 14);
    ctx.stroke();

    // Protagonist Artist / Escape / Crash
    if (cashed) {
      // Safe Cashout Escape: Artist sprinting toward exit with muffin & master drive
      ctx.fillStyle = COLOURS.exitGreen;
      ctx.font = '700 18px ui-monospace, monospace';
      ctx.fillText('🏃💨 CASHOUT ESCAPE!', 710, 180);
      // Empty spinning office chair at desk
      ctx.fillStyle = '#334155';
      ctx.fillRect(600, 330, 36, 12);
      ctx.fillRect(614, 342, 8, 40);
      ctx.beginPath();
      ctx.arc(618, 305, 26, 0, Math.PI * 2);
      ctx.fill();
    } else if (crashed) {
      // Crash State: Big red executive prompt button slammed down
      const slamY = Math.min(220, 80 + crashAgeSec * 450);
      ctx.fillStyle = '#991b1b';
      ctx.fillRect(490, slamY - 30, 120, 50);
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(550, slamY - 30, 45, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 15px ui-monospace, monospace';
      ctx.fillText('[ GENERATE ]', 505, slamY - 36);

      // Huge corporate hand
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(520, 0, 60, slamY - 60);

      // Shatter overlay
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.7)';
      ctx.lineWidth = 3;
      for (let s = 0; s < 8; s++) {
        const ang = (s * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(550, slamY);
        ctx.lineTo(550 + Math.cos(ang) * (80 + crashAgeSec * 160), slamY + Math.sin(ang) * (80 + crashAgeSec * 160));
        ctx.stroke();
      }
    } else {
      // Normal / Running: Hunched exhausted artist rapidly drawing
      const hunch = Math.sin(now * 0.03) * 4;
      const handSpeed = running ? 12 : 2;
      const handX = 490 + Math.sin(now * 0.05 * handSpeed) * 16;
      const handY = 280 + hunch;

      // Chair back
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(590, 240, 24, 90);

      // Artist Torso (hoodie)
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.roundRect(550, 230 + hunch, 50, 80, 12);
      ctx.fill();

      // Head with messy hair & dark eye bags
      ctx.fillStyle = '#fed7aa';
      ctx.beginPath();
      ctx.arc(555, 195 + hunch, 22, 0, Math.PI * 2);
      ctx.fill();
      // Messy black hair
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(558, 185 + hunch, 23, Math.PI * 0.8, Math.PI * 2.2);
      ctx.fill();
      // Eye bag
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(540, 198 + hunch, 10, 4);

      // Drawing Arm & Stylus
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 12;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(560, 250 + hunch);
      ctx.lineTo(handX, handY);
      ctx.stroke();

      // Stylus pen
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(handX - 6, handY + 6);
      ctx.lineTo(handX - 18, handY + 18);
      ctx.stroke();

      // Pen Sparks Flying!
      if (running) {
        sparkCycle = (sparkCycle + 1) % 6;
        for (let sp = 0; sp < 4; sp++) {
          const sa = (now * 0.02 + sp * 1.5);
          const sr = 12 + Math.random() * 18 * (1 + tension);
          ctx.fillStyle = COLOURS.sparkGold;
          ctx.beginPath();
          ctx.arc(handX - 18 + Math.cos(sa) * sr, handY + 18 + Math.sin(sa) * sr, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // HUD & Multiplier Overlay
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Title & Tagline
    ctx.fillStyle = COLOURS.text;
    ctx.font = '800 32px system-ui, sans-serif';
    ctx.fillText('HANDCRAFTED VFX', 480, 44);

    ctx.font = '600 14px ui-monospace, monospace';
    ctx.fillStyle = COLOURS.muted;
    ctx.fillText('BEAT THE PROMPT · EXPORT BEFORE AI REPLACES THE ART TEAM', 480, 74);

    // Multiplier Callout
    const multColor = crashed ? COLOURS.crashed : cashed ? COLOURS.exitGreen : COLOURS.sparkGold;
    ctx.fillStyle = multColor;
    const multSize = 78 + (running ? tension * 16 : crashed ? Math.max(0, 14 - crashAgeSec * 20) : 0);
    ctx.font = `900 ${multSize}px ui-monospace, monospace`;
    ctx.fillText(formatX(view.currentX100), 480, 145);

    // Milestone Caption Banner
    const currentMilestone = MILESTONES[milestoneIdx - 1];
    const caption = crashed
      ? 'CRASHED: AI PROMPT BUTTON FIRED · SLOP UNLEASHED'
      : running
      ? (currentMilestone ? `★ ${currentMilestone[1]}` : 'Manually rendering frame-by-frame...')
      : 'Ready your stylus...';

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(140, 452, 680, 32, 8);
    ctx.fill();
    ctx.strokeStyle = crashed ? COLOURS.crashed : '#334155';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.font = '600 14px system-ui, sans-serif';
    ctx.fillStyle = crashed ? COLOURS.crashed : COLOURS.text;
    ctx.fillText(caption, 480, 468);

    // Stake / Player Line
    const [line, colour] = stakeLine(view);
    ctx.font = '600 17px system-ui, sans-serif';
    ctx.fillStyle = colour;
    ctx.fillText(line, 480, 508);

    ctx.restore();
  }

  return { draw };
}
