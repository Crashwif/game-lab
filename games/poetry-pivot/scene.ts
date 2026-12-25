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
  [120, 'Stashes away the supercar controller'],
  [150, 'Unrolls Li Bai parchment on RGB desk'],
  [200, 'Dips massive bamboo brush in inkwell'],
  [250, 'Rhyme scheme meters begin flashing neon'],
  [300, 'Virtual tea kettle starts whistling'],
  [500, 'Reciting 8-verse sonnets at triple speed'],
  [1000, 'Imperial scholar exams descend from sky'],
  [10000, 'Attains instant poetic enlightenment'],
  [100000, 'Entire room transforms into ink wash art'],
  [1000000, 'Ascends cloud mountain as supreme sage'],
];

const POEM_CHARS = ['床', '前', '明', '月', '光', '疑', '是', '地', '上', '霜', '舉', '頭', '望', '山', '雲', '唐'];

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const popFont = (weight: number, size: number, pop: number) =>
  `${weight} ${size * (1 + 0.28 * pop * pop)}px system-ui, sans-serif`;

function stakeLine(view: SceneView): [text: string, colour: string] {
  const crashed = view.phase === 'crashed';
  if (view.cashoutX100 !== null) {
    return [`Imperial Seal Awarded at ${formatX(view.cashoutX100)} · Imperial Scholar Passed`, '#10b981'];
  }
  if (view.stake === null) {
    return [crashed ? 'Exam over · Ink pot burst (Spectating)' : 'Observing study chamber · No credits placed', '#94a3b8'];
  }
  if (crashed) return [`Failed the Imperial Cutoff · ${credits(view.stake)} lost to the inkwell`, '#f43f5e'];
  return [`Composing 8-verse stanza · ${credits(view.stake)} committed`, '#38bdf8'];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'lofi', crash: 'trombone' });

  let previousPhase: SceneView['phase'] | null = null;
  let previousCashout: number | null = null;
  let previousMilestone = 0;
  let teaWhistled = false;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, _now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(view.currentX100 / 100) / 3);

    audio.update(view.phase, tension);
    const milestoneCount = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;

    if (previousPhase !== null && running && view.cashoutX100 !== null && previousCashout === null) {
      audio.cashout();
      audio.fx('bell', 0.85);
    }
    if (crashed && previousPhase !== 'crashed') {
      audio.crash('trombone', previousPhase === null || view.crashAge > 1500);
      audio.fx('splash', 0.9);
    }
    if (running && previousPhase === 'running' && milestoneCount > previousMilestone) {
      audio.milestone(milestoneCount);
      if (view.currentX100 >= 300 && !teaWhistled) {
        teaWhistled = true;
        audio.fx('whistle', 0.6);
      }
    }
    if (view.phase === 'betting' || view.phase === 'waiting') {
      teaWhistled = false;
    }

    previousPhase = view.phase;
    previousCashout = view.cashoutX100;
    previousMilestone = milestoneCount;

    const age = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 14 * clamp01(1 - age / 0.5) ** 2 : 0;
    const pop = (x100: number) => (running ? clamp01(1 - Math.log(view.currentX100 / x100) / 0.06) : 0);

    ctx.save();
    // Screen shake on crash
    if (shake > 0) {
      ctx.translate((Math.random() - 0.5) * shake * 2, (Math.random() - 0.5) * shake * 2);
    }

    // 1. Dual-World Background: Vice City Neon fading into Sumi-e Mountains
    const bgGrad = ctx.createLinearGradient(0, 0, 0, 540);
    const inkBlend = tension * 0.75 + depth * 0.25;
    bgGrad.addColorStop(0, `rgb(${Math.floor(18 * (1 - inkBlend) + 9 * inkBlend)}, ${Math.floor(8 * (1 - inkBlend) + 14 * inkBlend)}, ${Math.floor(38 * (1 - inkBlend) + 24 * inkBlend)})`);
    bgGrad.addColorStop(1, `rgb(${Math.floor(52 * (1 - inkBlend) + 18 * inkBlend)}, ${Math.floor(16 * (1 - inkBlend) + 26 * inkBlend)}, ${Math.floor(64 * (1 - inkBlend) + 38 * inkBlend)})`);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 960, 540);

    // Misty mountain watercolor scrolls in the background
    const mtnAlpha = 0.2 + 0.45 * inkBlend;
    ctx.fillStyle = `rgba(148, 163, 184, ${mtnAlpha})`;
    ctx.beginPath();
    ctx.moveTo(0, 320);
    ctx.bezierCurveTo(220, 220, 340, 310, 520, 240);
    ctx.bezierCurveTo(680, 180, 810, 280, 960, 210);
    ctx.lineTo(960, 420);
    ctx.lineTo(0, 420);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = `rgba(15, 23, 42, ${0.4 + 0.5 * inkBlend})`;
    ctx.beginPath();
    ctx.moveTo(0, 280);
    ctx.bezierCurveTo(180, 200, 310, 290, 480, 210);
    ctx.bezierCurveTo(640, 140, 770, 250, 960, 170);
    ctx.lineTo(960, 420);
    ctx.lineTo(0, 420);
    ctx.closePath();
    ctx.fill();

    // Floating calligraphy glyphs swirling in the air
    const glyphCount = 8;
    ctx.font = '24px serif';
    for (let i = 0; i < glyphCount; i++) {
      const gAngle = (view.elapsed * 0.0012 + (i * Math.PI * 2) / glyphCount) % (Math.PI * 2);
      const gDist = 180 + Math.sin(view.elapsed * 0.002 + i) * 60;
      const gx = 480 + Math.cos(gAngle) * gDist;
      const gy = 260 + Math.sin(gAngle) * (gDist * 0.45);
      const ch = POEM_CHARS[i % POEM_CHARS.length] ?? '唐';
      ctx.fillStyle = `rgba(56, 189, 248, ${0.25 + 0.45 * tension})`;
      ctx.fillText(ch, gx, gy);
    }

    // 2. Streamer RGB Desk
    const rgbHue = (view.elapsed * 0.06) % 360;
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.ellipse(480, 440, 430, 130, 0, 0, Math.PI * 2);
    ctx.fill();

    // Desk neon RGB edge strip
    ctx.strokeStyle = `hsl(${rgbHue}, 90%, 60%)`;
    ctx.lineWidth = 4 + 3 * tension;
    ctx.stroke();

    // Discarded supercar controller on desk (left side)
    ctx.save();
    ctx.translate(220, 430);
    ctx.rotate(-0.35);
    ctx.fillStyle = '#334155';
    ctx.fillRect(-35, -20, 70, 40);
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(-15, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#00f2fe';
    ctx.beginPath();
    ctx.arc(15, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#64748b';
    ctx.font = '10px monospace';
    ctx.fillText('TURBO DUMPED', -32, 28);
    ctx.restore();

    // Virtual whistling tea kettle on the right
    ctx.save();
    ctx.translate(730, 410);
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.ellipse(0, 0, 24, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(8, -12, 18, 6);
    // Steam puff if boiling
    if (view.currentX100 >= 300) {
      const steamY = (view.elapsed * 0.05) % 30;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.beginPath();
      ctx.arc(28, -16 - steamY, 6 + steamY * 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Unrolled Li Bai Rice Paper Scroll
    ctx.save();
    ctx.fillStyle = '#fef3c7';
    ctx.shadowColor = 'rgba(0,0,0,0.5)';
    ctx.shadowBlur = 15;
    ctx.fillRect(320, 360, 320, 120);
    ctx.shadowBlur = 0;
    // Scroll wooden rod ends
    ctx.fillStyle = '#78350f';
    ctx.fillRect(306, 355, 14, 130);
    ctx.fillRect(640, 355, 14, 130);
    // Classical ink verses on paper
    const versesDone = Math.min(8, Math.floor((view.currentX100 - 100) / 45));
    ctx.fillStyle = '#1c1917';
    ctx.font = '15px serif';
    for (let col = 0; col < 8; col++) {
      const vx = 615 - col * 36;
      if (col < versesDone) {
        const c1 = POEM_CHARS[(col * 2) % POEM_CHARS.length] ?? '唐';
        const c2 = POEM_CHARS[(col * 2 + 1) % POEM_CHARS.length] ?? '詩';
        ctx.fillText(c1, vx, 395);
        ctx.fillText(c2, vx, 440);
      } else {
        ctx.fillStyle = 'rgba(120, 113, 108, 0.25)';
        ctx.fillText('·', vx + 4, 415);
        ctx.fillStyle = '#1c1917';
      }
    }
    ctx.restore();

    // 3. Protagonist: Neon Streamer in Silk Robe & Giant Bamboo Brush
    const nod = running ? Math.sin(view.elapsed * 0.008) * 8 : 0;
    const brushFrenzy = running ? Math.sin(view.elapsed * 0.04) * 28 : 0;

    ctx.save();
    ctx.translate(480, 270 + nod);

    // Silk robe (flowing purple/cyan gradient)
    const robeGrad = ctx.createLinearGradient(-70, -20, 70, 80);
    robeGrad.addColorStop(0, '#6366f1');
    robeGrad.addColorStop(1, '#ec4899');
    ctx.fillStyle = robeGrad;
    ctx.beginPath();
    ctx.moveTo(0, -30);
    ctx.lineTo(65, 80);
    ctx.lineTo(-65, 80);
    ctx.closePath();
    ctx.fill();

    // Head / Hair bun
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.arc(0, -50, 32, 0, Math.PI * 2);
    ctx.fill();
    // Scholar topknot /簪 hairpin
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(-20, -85, 40, 6);

    // Streamer face & Vice Neon Sunglasses
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(0, -44, 24, 0, Math.PI);
    ctx.fill();

    // Neon visor/shades
    ctx.fillStyle = '#00f2fe';
    ctx.beginPath();
    ctx.roundRect(-22, -54, 44, 14, 4);
    ctx.fill();
    ctx.fillStyle = '#ff007f';
    ctx.fillRect(-18, -48, 14, 3);
    ctx.fillRect(4, -48, 14, 3);

    // Calligraphy Arm & Massive Bamboo Brush
    ctx.save();
    ctx.translate(35, 20);
    ctx.rotate(0.3 + (brushFrenzy * Math.PI) / 180);
    // Bamboo shaft
    ctx.fillStyle = '#a3e635';
    ctx.fillRect(-6, -110, 12, 110);
    ctx.fillStyle = '#4d7c0f';
    ctx.fillRect(-7, -80, 14, 4);
    ctx.fillRect(-7, -45, 14, 4);
    // Brush hair & Wet ink tip
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(-6, 0);
    ctx.lineTo(6, 0);
    ctx.lineTo(0, 30);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.moveTo(-4, 12);
    ctx.lineTo(4, 12);
    ctx.lineTo(0, 30);
    ctx.closePath();
    ctx.fill();

    // Ink drops flying from the brush while scribbling
    if (running) {
      ctx.fillStyle = '#09090b';
      for (let s = 0; s < 3; s++) {
        const dropX = Math.sin(view.elapsed * 0.05 + s) * 18;
        const dropY = 32 + (s * 9 + (view.elapsed * 0.03) % 15);
        ctx.beginPath();
        ctx.arc(dropX, dropY, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
    ctx.restore();

    // 4. Stanza Rhyme Scheme Gauge (8 verses indicator)
    ctx.save();
    ctx.translate(480, 496);
    ctx.textAlign = 'center';
    ctx.font = '600 11px system-ui';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('TANG DYNASTY 8-VERSE OCTET METER', 0, -8);
    for (let b = 0; b < 8; b++) {
      const bx = -140 + b * 40;
      const filled = b < versesDone;
      ctx.fillStyle = filled ? (b === 7 ? '#f59e0b' : '#38bdf8') : 'rgba(255,255,255,0.12)';
      ctx.fillRect(bx, 0, 32, 7);
      if (filled) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.strokeRect(bx, 0, 32, 7);
      }
    }
    ctx.restore();

    // 5. HUD - Multiplier, Titles, and Milestones
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 24px system-ui, sans-serif';
    ctx.fillText('POETRY PIVOT', 480, 36);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 14px monospace';
    ctx.fillText('VICE STREAMER IMPERIAL EXAM', 480, 60);

    // Huge Multiplier Display
    const multColor = crashed ? '#f43f5e' : view.cashoutX100 !== null ? '#10b981' : '#f59e0b';
    ctx.fillStyle = multColor;
    ctx.font = `800 ${68 + 16 * tension}px ui-monospace, monospace`;
    ctx.shadowColor = multColor;
    ctx.shadowBlur = 18;
    ctx.fillText(formatX(view.currentX100), 480, 114);
    ctx.shadowBlur = 0;

    // Milestone Caption Banner
    const activeMilestone = running ? MILESTONES[milestoneCount - 1] : undefined;
    const milestoneCaption = activeMilestone ? activeMilestone[1] : (view.phase === 'crashed' ? 'EXAM SESSION TERMINATED' : 'STUDY SESSION ACTIVE');
    ctx.fillStyle = '#e2e8f0';
    ctx.font = popFont(600, 19, pop(activeMilestone?.[0] ?? 100));
    ctx.fillText(milestoneCaption, 480, 160);

    // Stake / Round Status Line
    const [statusText, statusCol] = stakeLine(view);
    ctx.fillStyle = statusCol;
    ctx.font = '600 16px system-ui, sans-serif';
    ctx.fillText(statusText, 480, 190);

    // 6. Cashout Celebration: Glowing Imperial Jade Seal
    if (view.cashoutX100 !== null) {
      ctx.save();
      ctx.translate(480, 270);
      const sealGlow = 0.85 + Math.sin(view.elapsed * 0.006) * 0.15;
      ctx.fillStyle = `rgba(16, 185, 129, ${0.9 * sealGlow})`;
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 6;
      ctx.fillRect(-110, -50, 220, 100);
      ctx.strokeRect(-110, -50, 220, 100);

      ctx.fillStyle = '#064e3b';
      ctx.font = '700 28px serif';
      ctx.fillText('狀元及第', 0, -12);
      ctx.font = '700 16px monospace';
      ctx.fillText('IMPERIAL HONORS PASSED', 0, 24);
      ctx.restore();
    }

    // 7. Crash Ending: Ink Pot Burst & Red Fail Stamp
    if (crashed) {
      ctx.save();
      // Black ink splatters across the monitor
      const splatCount = 14;
      ctx.fillStyle = '#020617';
      for (let s = 0; s < splatCount; s++) {
        const sx = ((s * 197 + 43) % 960);
        const sy = ((s * 131 + 87) % 540);
        const sSize = 25 + (s * 13) % 65;
        ctx.beginPath();
        ctx.arc(sx, sy, sSize, 0, Math.PI * 2);
        ctx.fill();
      }

      // Giant Dynasty Examiners Failing Stamp
      const slamProgress = clamp01(age / 0.18);
      const stampScale = 1 + (1 - slamProgress) * 2;
      ctx.translate(480, 260);
      ctx.scale(stampScale, stampScale);
      ctx.rotate(-0.08);

      ctx.strokeStyle = 'rgba(239, 68, 68, 0.95)';
      ctx.lineWidth = 8;
      ctx.strokeRect(-160, -70, 320, 140);
      ctx.strokeRect(-152, -62, 304, 124);

      ctx.fillStyle = '#ef4444';
      ctx.font = '900 48px serif';
      ctx.fillText('名落孫山', 0, -14);
      ctx.font = '800 20px monospace';
      ctx.fillText('IMPERIAL EXAM FAILED', 0, 34);
      ctx.restore();
    }

    ctx.restore();
  }

  return { draw };
}
