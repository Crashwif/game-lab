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
  bgDark: '#080d0d',
  toxicSlime: '#39ff14',
  hazmatYellow: '#ffd000',
  hazmatOrange: '#ff8800',
  visorCyan: '#38fdf8',
  streamLedPurple: '#9333ea',
  trashBrown: '#4d3725',
  cardboard: '#9f7041',
  sporeGreen: '#86efac',
  alertRed: '#ff2d55',
  sanitizedWhite: '#f0fdf4',
  textWhite: '#f8fafc',
  textMuted: '#94a3b8',
};

const PHASE_LABELS: Record<SceneView['phase'], string> = {
  waiting: 'VENTILATING STREAMER LAIR...',
  betting: 'SUIT UP · BIOHAZARD SQUAD PREPPING',
  running: 'EXCAVATING SEDIMENT · MOP AT MAX RPM',
  crashed: 'TRASH COLLAPSE · SPORE SPREAD BREACH',
};

const MILESTONES: [x100: number, caption: string][] = [
  [120, 'First layer of 2018 soda cans cleared'],
  [150, 'Mop head dissolves in mystery carpet slime'],
  [200, 'Uncovered a working CRT monitor from 2004'],
  [250, 'Biohazard crew calls for backup respirators'],
  [300, 'Found the missing pet snake inside a shoebox'],
  [500, 'Archaeological layer of dried ramen discovered'],
  [1000, 'Hazmat lieutenant drops his clip-on badge'],
  [10000, 'Living mold civilization starts negotiating'],
  [100000, 'Subfloor reaches mirror shine reflection'],
  [1000000, 'Lair passes health board inspection forever'],
];

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function stakeLine(view: SceneView): [text: string, colour: string] {
  const crashed = view.phase === 'crashed';
  if (view.cashoutX100 !== null) {
    return [`Airlock sealed at ${formatX(view.cashoutX100)} · Hazard pay secured!`, COLOURS.sporeGreen];
  }
  if (view.stake === null) {
    return [crashed ? 'Sediment collapsed · clean spectator mask' : 'Observing bio-excavation · no gear at risk', COLOURS.textMuted];
  }
  if (crashed) {
    return [`Buried in 20-year debris · lost ${credits(view.stake)}`, COLOURS.alertRed];
  }
  return [`Hazmat team deployed with ${credits(view.stake)} stake`, COLOURS.hazmatYellow];
}

interface Spore {
  x: number;
  y: number;
  speed: number;
  radius: number;
  phaseShift: number;
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'techno', crash: 'shatter' });

  let prevPhase: SceneView['phase'] | null = null;
  let prevCashout: number | null = null;
  let prevMilestone = 0;
  let lastHissTime = 0;

  // Floating ambient mold spores
  const spores: Spore[] = Array.from({ length: 36 }, (_, i) => ({
    x: (i * 29 + 17) % 960,
    y: (i * 37 + 43) % 540,
    speed: 0.3 + (i % 5) * 0.25,
    radius: 1.5 + (i % 3) * 1.5,
    phaseShift: (i * 1.3) % (Math.PI * 2),
  }));

  function drawBackground(ctx: CanvasRenderingContext2D, elapsed: number, tension: number, depth: number) {
    // Grim hoarder room streamer lair backdrop
    const grad = ctx.createLinearGradient(0, 0, 0, 540);
    grad.addColorStop(0, '#040808');
    grad.addColorStop(0.5, '#0e1a16');
    grad.addColorStop(1, '#050a07');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 960, 540);

    // Flickering dirty RGB LED streamer strip in the back
    const ledFlicker = Math.sin(elapsed * 0.008) * 0.4 + Math.sin(elapsed * 0.02) * 0.2;
    ctx.strokeStyle = `rgba(168, 85, 247, ${0.25 + 0.25 * ledFlicker})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(40, 70);
    ctx.lineTo(920, 70);
    ctx.stroke();

    // Towering trash silhouettes on left and right
    ctx.fillStyle = '#0a1310';
    ctx.beginPath();
    ctx.moveTo(0, 540);
    ctx.lineTo(0, 220);
    ctx.lineTo(120, 260);
    ctx.lineTo(190, 360);
    ctx.lineTo(240, 540);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(960, 540);
    ctx.lineTo(960, 200);
    ctx.lineTo(840, 250);
    ctx.lineTo(760, 380);
    ctx.lineTo(720, 540);
    ctx.fill();

    // Floating spore motes
    const sporeAlpha = 0.3 + tension * 0.5;
    for (const s of spores) {
      const sy = (s.y - (elapsed * 0.04 * s.speed)) % 540;
      const actualY = sy < 0 ? sy + 540 : sy;
      const actualX = s.x + Math.sin(elapsed * 0.002 + s.phaseShift) * 14;
      ctx.fillStyle = depth > 0.4 ? COLOURS.toxicSlime : COLOURS.sporeGreen;
      ctx.globalAlpha = sporeAlpha * (0.4 + 0.4 * Math.sin(elapsed * 0.005 + s.phaseShift));
      ctx.beginPath();
      ctx.arc(actualX, actualY, s.radius * (1 + tension * 0.6), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Steam pipe / vent in the ceiling puffing steam
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(120, 0);
    ctx.lineTo(120, 110);
    ctx.lineTo(170, 110);
    ctx.stroke();

    // Steam puffs
    const puffScale = 1 + tension * 1.5;
    for (let p = 0; p < 4; p++) {
      const pAge = ((elapsed * 0.0015 + p * 0.3) % 1.2);
      ctx.fillStyle = 'rgba(200, 240, 230, 0.12)';
      ctx.beginPath();
      ctx.arc(170 + pAge * 70, 110 + Math.sin(pAge * 4) * 16, (14 + pAge * 32) * puffScale, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawTrashPyramid(ctx: CanvasRenderingContext2D, tension: number, elapsed: number) {
    const wobble = Math.sin(elapsed * 0.01) * (tension * 4);

    // Main central mound
    ctx.save();
    ctx.translate(480, 480);

    const mGrad = ctx.createLinearGradient(0, -180, 0, 60);
    mGrad.addColorStop(0, '#533b2a');
    mGrad.addColorStop(0.5, '#302217');
    mGrad.addColorStop(1, '#1b130c');
    ctx.fillStyle = mGrad;

    ctx.beginPath();
    ctx.moveTo(-290, 60);
    ctx.bezierCurveTo(-220, -70 + wobble, -140, -170, 0, -180);
    ctx.bezierCurveTo(140, -170, 220, -70 - wobble, 290, 60);
    ctx.closePath();
    ctx.fill();

    // Stacked ancient pizza boxes
    const boxCount = 7;
    for (let i = 0; i < boxCount; i++) {
      const bx = -90 + (i % 3) * 60 + Math.sin(i * 1.8 + elapsed * 0.004) * (tension * 3);
      const by = -80 - i * 14;
      ctx.fillStyle = i % 2 === 0 ? COLOURS.cardboard : '#784e27';
      ctx.strokeStyle = '#27170a';
      ctx.lineWidth = 2;
      ctx.fillRect(bx, by, 72, 12);
      ctx.strokeRect(bx, by, 72, 12);
      // Pizza logo smear
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(bx + 26, by + 3, 20, 6);
    }

    // Crushed energy drink cans scattered
    const canColors = ['#00e5ff', '#39ff14', '#e11d48', '#facc15'];
    for (let c = 0; c < 10; c++) {
      const cx = -180 + c * 38;
      const cy = -30 - Math.sin((c / 10) * Math.PI) * 90;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((c * 0.7) + (tension * 0.2));
      ctx.fillStyle = canColors[c % canColors.length] ?? '#39ff14';
      ctx.fillRect(-10, -6, 20, 12);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      ctx.strokeRect(-10, -6, 20, 12);
      ctx.restore();
    }

    // Ancient CRT monitor embedded in sediment
    ctx.fillStyle = '#64748b';
    ctx.fillRect(110, -120 + wobble * 0.5, 64, 52);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(116, -114 + wobble * 0.5, 52, 40);
    // Green faint flicker lines on CRT
    ctx.fillStyle = `rgba(57, 255, 20, ${0.4 + 0.3 * Math.sin(elapsed * 0.03)})`;
    ctx.fillRect(120, -100 + wobble * 0.5, 44, 4);

    ctx.restore();
  }

  function drawHazmatCleaner(ctx: CanvasRenderingContext2D, elapsed: number, tension: number, mopSpeed: number) {
    ctx.save();
    ctx.translate(480, 280);

    // Mop sweeping arm angle
    const sweep = Math.sin(elapsed * 0.015 * mopSpeed);
    const fearTremble = (Math.sin(elapsed * 0.06) + Math.cos(elapsed * 0.09)) * (tension * 3);

    ctx.translate(fearTremble, fearTremble * 0.5);

    // Hazmat Suit Body
    ctx.fillStyle = COLOURS.hazmatYellow;
    ctx.beginPath();
    ctx.ellipse(0, 20, 28, 38, 0, 0, Math.PI * 2);
    ctx.fill();

    // Heavy duty rubber boots
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-22, 54, 18, 16);
    ctx.fillRect(4, 54, 18, 16);

    // Biohazard Logo on chest
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(0, 14, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLOURS.hazmatYellow;
    ctx.beginPath();
    ctx.arc(0, 14, 4, 0, Math.PI * 2);
    ctx.fill();

    // Hazmat Hood & Helmet
    ctx.fillStyle = COLOURS.hazmatOrange;
    ctx.beginPath();
    ctx.ellipse(0, -22, 26, 28, 0, 0, Math.PI * 2);
    ctx.fill();

    // Visor glass with reflection & panicked eyes inside
    ctx.fillStyle = '#041c2c';
    ctx.beginPath();
    ctx.ellipse(0, -22, 19, 15, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cyan protective tint
    ctx.strokeStyle = COLOURS.visorCyan;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Panicked sweat / bulging eyes inside visor
    const eyeSize = 3 + tension * 2.5;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-7, -23, eyeSize, 0, Math.PI * 2);
    ctx.arc(7, -23, eyeSize, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#090d16';
    const pupilLook = sweep * 1.5;
    ctx.beginPath();
    ctx.arc(-7 + pupilLook, -23, 2, 0, Math.PI * 2);
    ctx.arc(7 + pupilLook, -23, 2, 0, Math.PI * 2);
    ctx.fill();

    // Industrial Mop Handle and Head
    const mopAngle = (sweep * 0.45) - 0.2;
    ctx.save();
    ctx.rotate(mopAngle);

    // Mop stick
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(10, 0);
    ctx.lineTo(40, 75);
    ctx.stroke();

    // Mop brush head
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(25, 75, 36, 16);
    // Foam & soap suds spray
    ctx.fillStyle = 'rgba(56, 253, 248, 0.6)';
    ctx.beginPath();
    ctx.arc(43, 85, 14 + tension * 10, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // Filter respirator cannister on side of suit
    ctx.fillStyle = '#475569';
    ctx.fillRect(-32, -18, 10, 14);
    ctx.fillRect(22, -18, 10, 14);

    ctx.restore();
  }

  function drawSanitizedDecontamination(ctx: CanvasRenderingContext2D, cashoutX: number, elapsed: number) {
    // Sparkling sanitized high-tech trophy chamber
    const cleanGrad = ctx.createLinearGradient(0, 0, 960, 540);
    cleanGrad.addColorStop(0, '#064e3b');
    cleanGrad.addColorStop(0.5, '#042f2e');
    cleanGrad.addColorStop(1, '#022c22');
    ctx.fillStyle = cleanGrad;
    ctx.fillRect(0, 0, 960, 540);

    // Decontamination chamber chrome blast doors sealed
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 6;
    ctx.strokeRect(80, 50, 800, 440);

    // Diagonal warning stripes on border
    ctx.save();
    ctx.beginPath();
    ctx.rect(80, 50, 800, 30);
    ctx.clip();
    for (let x = 60; x < 900; x += 30) {
      ctx.fillStyle = (x / 30) % 2 === 0 ? '#10b981' : '#022c22';
      ctx.fillRect(x, 50, 20, 30);
    }
    ctx.restore();

    // Sparkling decontamination UV lights
    ctx.fillStyle = 'rgba(56, 253, 248, 0.15)';
    ctx.fillRect(100, 90, 760, 380);

    // Happy cleaner holding bonus check / golden pay envelope
    ctx.save();
    ctx.translate(480, 300);
    // Cleaner body
    ctx.fillStyle = '#10b981';
    ctx.beginPath();
    ctx.ellipse(0, 15, 30, 40, 0, 0, Math.PI * 2);
    ctx.fill();

    // Helmet with big smile through clean visor
    ctx.fillStyle = COLOURS.hazmatYellow;
    ctx.beginPath();
    ctx.ellipse(0, -30, 26, 28, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.ellipse(0, -30, 20, 16, 0, 0, Math.PI * 2);
    ctx.fill();

    // Big happy closed eyes ^^
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(-7, -32, 5, Math.PI, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(7, -32, 5, Math.PI, 0);
    ctx.stroke();

    // Golden Bonus Pay Envelope held up proudly
    const floatBonus = Math.sin(elapsed * 0.005) * 8;
    ctx.translate(0, floatBonus);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(28, -25, 54, 38);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.strokeRect(28, -25, 54, 38);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('PAY', 55, -2);

    ctx.restore();

    // Sparkles
    for (let i = 0; i < 8; i++) {
      const sx = 200 + (i * 85) + Math.sin(elapsed * 0.003 + i) * 20;
      const sy = 160 + ((i * 47) % 200) + Math.cos(elapsed * 0.004 + i) * 15;
      const sSize = 6 + 4 * Math.sin(elapsed * 0.008 + i * 2);
      ctx.fillStyle = '#34d399';
      ctx.beginPath();
      ctx.arc(sx, sy, Math.max(1, sSize), 0, Math.PI * 2);
      ctx.fill();
    }

    // Cashout confirmation banner
    ctx.textAlign = 'center';
    ctx.font = '700 34px system-ui, sans-serif';
    ctx.fillStyle = COLOURS.sporeGreen;
    ctx.fillText('DECONTAMINATION COMPLETE', 480, 135);
    ctx.font = '600 22px ui-monospace, monospace';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`EVACUATED WITH MULTIPLIER ${formatX(cashoutX)}`, 480, 175);
  }

  function drawCrashCloud(ctx: CanvasRenderingContext2D, crashAge: number, currentX100: number) {
    const ageSec = Math.max(0, crashAge / 1000);
    const progress = clamp01(ageSec / 1.5);

    // Thick billowing mold spore fog overtaking stream camera
    const fogAlpha = Math.min(0.88, progress * 1.2);
    ctx.fillStyle = `rgba(10, 35, 16, ${fogAlpha})`;
    ctx.fillRect(0, 0, 960, 540);

    // Falling avalanche of toxic pizza boxes and cans burying the scene
    ctx.save();
    for (let i = 0; i < 18; i++) {
      const dropY = -60 + (progress * 560 * (1 + (i % 4) * 0.3)) - (i * 22);
      const dropX = 80 + i * 48;
      ctx.translate(dropX, Math.min(500, dropY));
      ctx.rotate(progress * 4 + i);
      ctx.fillStyle = i % 2 === 0 ? '#b45309' : '#15803d';
      ctx.fillRect(-25, -12, 50, 24);
      ctx.restore();
      ctx.save();
    }
    ctx.restore();

    // Mold spores splattered directly on lens
    for (let j = 0; j < 12; j++) {
      const mx = (j * 89 + 50) % 960;
      const my = (j * 67 + 90) % 540;
      const mRad = 20 + (j % 5) * 16;
      ctx.fillStyle = `rgba(57, 255, 20, ${0.4 * progress})`;
      ctx.beginPath();
      ctx.arc(mx, my, mRad, 0, Math.PI * 2);
      ctx.fill();
    }

    // Heavy red emergency biohazard breach flash
    const strobe = Math.sin(ageSec * 14) > 0 ? 0.35 : 0.05;
    ctx.fillStyle = `rgba(239, 68, 68, ${strobe})`;
    ctx.fillRect(0, 0, 960, 540);

    // Warning text
    ctx.textAlign = 'center';
    ctx.font = '900 44px system-ui, sans-serif';
    ctx.fillStyle = COLOURS.alertRed;
    ctx.fillText('CRITICAL SPORE BREACH', 480, 220);
    ctx.font = '700 24px ui-monospace, monospace';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`STREAMER SEDIMENT BURIED AT ${formatX(currentX100)}`, 480, 270);
  }

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, _now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(view.currentX100 / 100) / 3);

    audio.update(view.phase, tension);
    const milestoneCount = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;

    // Audio triggers
    if (prevPhase !== null && running && view.cashoutX100 !== null && prevCashout === null) {
      audio.cashout();
      audio.fx('door', 0.8);
      audio.fx('kaching', 0.9);
    }
    if (crashed && prevPhase !== 'crashed') {
      audio.crash('shatter', prevPhase === null || view.crashAge > 1500);
      audio.fx('siren', 0.7);
    }
    if (running && prevPhase === 'running') {
      if (milestoneCount > prevMilestone) {
        audio.milestone(milestoneCount);
        audio.fx('spray', 0.7);
      }
      // Periodical steam cleaner hiss
      if (view.elapsed - lastHissTime > 1800 - tension * 1000) {
        audio.fx('hiss', 0.25 + 0.45 * tension);
        lastHissTime = view.elapsed;
      }
    }

    prevPhase = view.phase;
    prevCashout = view.cashoutX100;
    prevMilestone = milestoneCount;

    // Screen shake when tension is high or on crash
    const ageSec = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const crashShake = crashed ? 14 * clamp01(1 - ageSec / 0.6) ** 2 : 0;
    const tensionJitter = running ? tension * 1.8 * Math.sin(view.elapsed * 0.05) : 0;
    const totalShake = crashShake + tensionJitter;

    ctx.save();
    if (totalShake > 0) {
      ctx.translate(totalShake * Math.sin(view.elapsed * 0.08), totalShake * Math.cos(view.elapsed * 0.07));
    }

    // 1. Scene Background & Environment
    drawBackground(ctx, view.elapsed, tension, depth);

    // 2. Normal Gameplay or Cashout / Crash visual states
    if (view.cashoutX100 !== null) {
      drawSanitizedDecontamination(ctx, view.cashoutX100, view.elapsed);
    } else {
      drawTrashPyramid(ctx, tension, view.elapsed);
      drawHazmatCleaner(ctx, view.elapsed, tension, 1 + tension * 2.2);
    }

    if (crashed && view.cashoutX100 === null) {
      drawCrashCloud(ctx, view.crashAge, view.currentX100);
    }

    // 3. HUD Overlay: Game Title, Multiplier, Milestone, Stake Status
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Top Title & Subtitle
    ctx.font = '900 32px system-ui, sans-serif';
    ctx.fillStyle = COLOURS.hazmatYellow;
    ctx.fillText('DEEP CLEAN PANIC', 480, 36);

    ctx.font = '600 14px system-ui, sans-serif';
    ctx.fillStyle = COLOURS.textMuted;
    ctx.fillText('STREAMER SEDIMENT ARCHAEOLOGY · BIOHAZARD HAZARD PAY', 480, 62);

    // Center Multiplier display
    if (view.cashoutX100 === null) {
      const punch = crashed ? (1 - clamp01((ageSec - 0.1) / 0.2)) ** 2 : 0;
      const numSize = 88 * (1 + 0.15 * punch);
      ctx.font = `900 ${numSize}px ui-monospace, monospace`;
      ctx.fillStyle = crashed ? COLOURS.alertRed : tension > 0.6 ? COLOURS.toxicSlime : COLOURS.textWhite;
      ctx.shadowColor = crashed ? COLOURS.alertRed : COLOURS.toxicSlime;
      ctx.shadowBlur = 12 * tension;
      ctx.fillText(formatX(view.currentX100), 480, 160);
      ctx.shadowBlur = 0;
    }

    // Biohazard Spore Meter gauge underneath the multiplier
    const meterWidth = 320;
    const meterHeight = 10;
    const meterX = 480 - meterWidth / 2;
    const meterY = 210;
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(meterX, meterY, meterWidth, meterHeight);
    ctx.fillStyle = tension > 0.7 ? COLOURS.alertRed : tension > 0.35 ? COLOURS.hazmatYellow : COLOURS.toxicSlime;
    ctx.fillRect(meterX, meterY, meterWidth * tension, meterHeight);
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1;
    ctx.strokeRect(meterX, meterY, meterWidth, meterHeight);

    // Current Milestone or Status readout
    const activeMilestone = running ? MILESTONES[milestoneCount - 1] : undefined;
    const statusText = activeMilestone ? `[ ${activeMilestone[1]} ]` : PHASE_LABELS[view.phase];
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.fillStyle = COLOURS.sporeGreen;
    ctx.fillText(statusText, 480, 480);

    // Player stake / cash-out line
    const [line, colour] = stakeLine(view);
    ctx.font = '600 18px system-ui, sans-serif';
    ctx.fillStyle = colour;
    ctx.fillText(line, 480, 514);

    ctx.restore();
  }

  return { draw };
}
