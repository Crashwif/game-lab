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
  bgTop: '#0c1222',
  bgBottom: '#1e293b',
  counter: '#334155',
  counterTop: '#64748b',
  text: '#f8fafc',
  muted: '#94a3b8',
  accent: '#38bdf8',
  crashed: '#ef4444',
  cashedOut: '#4ade80',
  microwaveBody: '#1e2230',
  microwaveDoor: '#0f172a',
  glowWarm: '#f59e0b',
  glowHot: '#ff4500',
  ledGreen: '#22c55e',
  ledRed: '#f43f5e',
};

const MILESTONES: [x100: number, caption: string][] = [
  [120, 'Leftover burrito starts rotating slowly'],
  [150, 'Plastic cover begins sweating condensed steam'],
  [200, 'Sauce bubble pops with mild sizzle'],
  [250, 'Coworker in nearby cubicle turns head'],
  [300, 'Countdown timer hits 5 seconds left'],
  [500, 'Microwave hum vibrates the breakroom counter'],
  [1000, 'Finger hovering 2 millimeters from release'],
  [10000, 'Time dilation hits as seconds crawl by'],
  [100000, 'Microwave core glows like a mini star'],
  [1000000, 'Zero second singularity imminent'],
];

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const popFont = (weight: number, size: number, pop: number) =>
  `${weight} ${size * (1 + 0.28 * pop * pop)}px ui-sans-serif, system-ui, sans-serif`;

function stakeLine(view: SceneView): [string, string] {
  const crashed = view.phase === 'crashed';
  if (view.cashoutX100 !== null) {
    return [`Swiped burrito at ${formatX(view.cashoutX100)} · Stealth 100%`, COLOURS.cashedOut];
  }
  if (view.stake === null) {
    return [crashed ? 'Beep alerted the CEO · Watching' : 'Watching from the hallway', COLOURS.muted];
  }
  if (crashed) return [`BEEP! Lost ${credits(view.stake)} · HR summoned`, COLOURS.crashed];
  return [`Poised to slap door release · ${credits(view.stake)} riding`, COLOURS.accent];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'elevator', crash: 'siren' });

  let previousPhase: SceneView['phase'] | null = null;
  let previousCashout: number | null = null;
  let previousMilestone = 0;
  let lastBubbleTime = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const cashed = view.cashoutX100 !== null;

    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(Math.max(1, view.currentX100 / 100)) / 3);
    audio.update(view.phase, tension);

    const milestone = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;

    if (previousPhase !== null && running && cashed && previousCashout === null) {
      audio.cashout();
      audio.fx('click', 1.0);
    }
    if (crashed && previousPhase !== 'crashed') {
      audio.crash('siren', previousPhase === null || view.crashAge > 1500);
    }
    if (running && previousPhase === 'running') {
      if (milestone > previousMilestone) audio.milestone(milestone);
      if (now - lastBubbleTime > Math.max(300, 1400 - tension * 1000)) {
        lastBubbleTime = now;
        audio.fx('bubble', 0.25 + 0.45 * tension);
      }
    }

    previousPhase = view.phase;
    previousCashout = view.cashoutX100;
    previousMilestone = milestone;

    const crashAgeSec = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed
      ? 14 * clamp01(1 - crashAgeSec / 0.8) * Math.sin(crashAgeSec * 60)
      : running
      ? (0.8 + 2.5 * tension) * Math.sin(view.elapsed * 0.08)
      : 0;

    ctx.save();
    ctx.translate(shake, shake * 0.5);

    // 1. Office Breakroom Background
    const bgGrad = ctx.createLinearGradient(0, 0, 0, 540);
    bgGrad.addColorStop(0, COLOURS.bgTop);
    bgGrad.addColorStop(1, COLOURS.bgBottom);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 960, 540);

    // Fluorescent ceiling lights (flicker slightly with tension)
    const flick = running ? (Math.sin(view.elapsed * 0.04) > 0.95 ? 0.4 : 1) : 1;
    ctx.fillStyle = `rgba(224, 242, 254, ${0.12 * flick})`;
    ctx.fillRect(160, 10, 260, 16);
    ctx.fillRect(540, 10, 260, 16);

    // Cubicle partition in the background
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(20, 160, 400, 190);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(20, 155, 400, 8);

    // Coworker peeking over cubicle wall as tension escalates
    const peekY = running ? Math.min(30, tension * 42) : crashed ? 38 : 0;
    if (peekY > 6) {
      ctx.save();
      ctx.translate(140, 160 - peekY);
      // Coworker head
      ctx.fillStyle = '#fbcfe8';
      ctx.beginPath();
      ctx.arc(0, 0, 18, Math.PI, 0);
      ctx.fill();
      // Anxious wide eyes
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-7, -6, 5, 0, Math.PI * 2);
      ctx.arc(7, -6, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(-6 + (crashed ? 0 : tension * 2), -6, 2.5, 0, Math.PI * 2);
      ctx.arc(8 - (crashed ? 0 : tension * 2), -6, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Breakroom Counter
    ctx.fillStyle = COLOURS.counter;
    ctx.fillRect(0, 350, 960, 190);
    ctx.fillStyle = COLOURS.counterTop;
    ctx.fillRect(0, 345, 960, 10);

    // Coffee mug on counter
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(360, 305, 34, 40);
    ctx.strokeStyle = '#f1f5f9';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(394, 325, 8, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    // Spill or steam
    if (crashed) {
      ctx.fillStyle = '#78350f';
      ctx.beginPath();
      ctx.ellipse(400, 347, 30, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. The Microwave Centerpiece (Right-of-center)
    const microX = 490;
    const microY = 160;
    const microW = 390;
    const microH = 185;

    // Outer microwave chassis
    ctx.fillStyle = COLOURS.microwaveBody;
    ctx.beginPath();
    ctx.roundRect(microX, microY, microW, microH, 14);
    ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Microwave door window
    const winX = microX + 20;
    const winY = microY + 22;
    const winW = 240;
    const winH = 140;
    ctx.fillStyle = COLOURS.microwaveDoor;
    ctx.beginPath();
    ctx.roundRect(winX, winY, winW, winH, 8);
    ctx.fill();

    // Interior glow inside microwave
    if (running || cashed) {
      const glowAlpha = 0.35 + 0.6 * tension;
      const glowGrad = ctx.createRadialGradient(
        winX + winW / 2, winY + winH / 2, 10,
        winX + winW / 2, winY + winH / 2, winW / 2
      );
      glowGrad.addColorStop(0, depth > 0.6 ? '#ffffff' : COLOURS.glowWarm);
      glowGrad.addColorStop(0.7, COLOURS.glowHot);
      glowGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
      ctx.save();
      ctx.globalAlpha = glowAlpha;
      ctx.fillStyle = glowGrad;
      ctx.fillRect(winX, winY, winW, winH);
      ctx.restore();
    } else if (crashed) {
      // Nuclear flash or dark burnt inside
      ctx.fillStyle = crashAgeSec < 0.4 ? 'rgba(255, 255, 255, 0.8)' : 'rgba(239, 68, 68, 0.3)';
      ctx.fillRect(winX, winY, winW, winH);
    }

    // Turntable plate and Burrito
    const turnAngle = (view.elapsed * 0.003) % (Math.PI * 2);
    const burritoCenterY = winY + winH - 32;
    ctx.save();
    ctx.translate(winX + winW / 2, burritoCenterY);

    // Plate
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.ellipse(0, 10, 75, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    // Burrito rotating if running and not cashed
    if (!cashed) {
      const burritoScaleX = Math.cos(turnAngle);
      ctx.fillStyle = '#fed7aa';
      ctx.beginPath();
      ctx.ellipse(0, 3, Math.max(14, Math.abs(burritoScaleX) * 44), 16, 0, 0, Math.PI * 2);
      ctx.fill();
      // Burrito grill marks & red sauce spot
      ctx.fillStyle = '#c2410c';
      ctx.beginPath();
      ctx.arc(burritoScaleX * 12, 0, 5 + 3 * tension, 0, Math.PI * 2);
      ctx.fill();

      // Steam / sauce bubbles
      if (running) {
        for (let i = 0; i < 4; i++) {
          const bubbleY = -12 - ((view.elapsed * 0.08 + i * 22) % 60);
          const bubbleX = (i - 1.5) * 16 + Math.sin(view.elapsed * 0.01 + i) * 8;
          ctx.fillStyle = `rgba(254, 215, 170, ${clamp01(1 + bubbleY / 60)})`;
          ctx.beginPath();
          ctx.arc(bubbleX, bubbleY, 3 + tension * 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.restore();

    // Door latch button on microwave panel (right side)
    const panelX = microX + 276;
    const buttonY = microY + 120;
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.roundRect(panelX, buttonY, 95, 34, 6);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 13px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('OPEN / STOP', panelX + 47, buttonY + 22);

    // Digital LED countdown timer display
    ctx.fillStyle = '#050505';
    ctx.beginPath();
    ctx.roundRect(panelX, microY + 22, 95, 42, 4);
    ctx.fill();
    // Digits logic: shows counting down to 0:01
    const timerDisplay = cashed
      ? '0:01'
      : crashed
      ? '0:00'
      : running
      ? `0:0${Math.max(1, Math.min(9, Math.floor(10 - tension * 9)))}`
      : '0:30';
    ctx.fillStyle = crashed ? COLOURS.ledRed : COLOURS.ledGreen;
    ctx.font = '700 24px ui-monospace, monospace';
    ctx.fillText(timerDisplay, panelX + 47, microY + 52);

    // 3. Protagonist Sneaking Worker (Left)
    ctx.save();
    const stealthSlide = cashed ? Math.min(180, (view.elapsed % 1000) * 0.4) : 0;
    const workerX = 330 - stealthSlide;
    const workerY = 320;
    const tremor = running ? Math.sin(view.elapsed * 0.06) * (2 + 6 * tension) : 0;

    // Body (hunched office worker with shirt and tie)
    ctx.fillStyle = cashed ? '#22c55e' : '#38bdf8';
    ctx.beginPath();
    ctx.ellipse(workerX - 45, workerY - 35, 34, 46, -0.35, 0, Math.PI * 2);
    ctx.fill();

    // Red necktie fluttering
    ctx.fillStyle = '#e11d48';
    ctx.beginPath();
    ctx.moveTo(workerX - 35, workerY - 50);
    ctx.lineTo(workerX - 25, workerY - 10 + tremor);
    ctx.lineTo(workerX - 35, workerY - 5);
    ctx.closePath();
    ctx.fill();

    // Head
    ctx.fillStyle = '#fbcfe8';
    ctx.beginPath();
    ctx.arc(workerX - 25, workerY - 90, 24, 0, Math.PI * 2);
    ctx.fill();

    // Hair
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.arc(workerX - 28, workerY - 96, 22, Math.PI, Math.PI * 1.9);
    ctx.fill();

    // Face / Expression
    if (cashed) {
      // Confident grin
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(workerX - 16, workerY - 86, 9, 0.1, Math.PI * 0.9);
      ctx.stroke();
      // Burrito in hand!
      ctx.fillStyle = '#fed7aa';
      ctx.beginPath();
      ctx.ellipse(workerX - 70, workerY - 40, 24, 12, -0.4, 0, Math.PI * 2);
      ctx.fill();
    } else if (crashed) {
      // Mortified open mouth
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.ellipse(workerX - 14, workerY - 82, 8, 12, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Nervous gritted teeth & sweating
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(workerX - 20, workerY - 85);
      ctx.lineTo(workerX - 10, workerY - 85);
      ctx.stroke();

      // Sweating droplets
      const sweatDropY = (view.elapsed * 0.05) % 35;
      ctx.fillStyle = '#67e8f9';
      ctx.beginPath();
      ctx.arc(workerX - 8, workerY - 95 + sweatDropY, 3 + tension * 2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Extended Arm with Sweaty Finger Poised Over Release Button
    ctx.strokeStyle = '#fbcfe8';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(workerX - 25, workerY - 50);
    // Arm bends toward the microwave button (panelX, buttonY + 17)
    const armTargetX = panelX - (cashed ? 40 : Math.max(6, 40 - tension * 36));
    const armTargetY = buttonY + 17 + tremor;
    ctx.quadraticCurveTo(workerX + 50, workerY - 20, armTargetX, armTargetY);
    ctx.stroke();

    // Trembling Finger tip
    ctx.fillStyle = '#f472b6';
    ctx.beginPath();
    ctx.arc(armTargetX, armTargetY, 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // 4. Crash Alarm Overlay / Sonic Beep Waves
    if (crashed) {
      const ringCount = 3;
      for (let i = 0; i < ringCount; i++) {
        const ringAge = (crashAgeSec * 3 + i * 0.4) % 1.2;
        const ringRad = 40 + ringAge * 450;
        ctx.strokeStyle = `rgba(239, 68, 68, ${Math.max(0, 1 - ringAge)})`;
        ctx.lineWidth = 8 * (1 - ringAge * 0.7);
        ctx.beginPath();
        ctx.arc(panelX + 47, microY + 52, ringRad, 0, Math.PI * 2);
        ctx.stroke();
      }

      // "BEEP! BEEP! BEEP!" comics text
      ctx.fillStyle = COLOURS.crashed;
      ctx.font = '900 46px ui-sans-serif, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('BEEP! BEEP! BEEP!', 480, 100);
    }

    // 5. HUD: Title, Multiplier, Milestone & Stake Line
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Game Title & Tagline
    ctx.fillStyle = COLOURS.text;
    ctx.font = '800 28px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText('MICROWAVE TIMER DASH', 480, 42);

    // Multiplier Display
    const multTint = crashed ? COLOURS.crashed : cashed ? COLOURS.cashedOut : COLOURS.accent;
    const pop = (x100: number) => (running ? clamp01(1 - Math.log(view.currentX100 / x100) / 0.05) : 0);
    const punch = crashed ? (1 - clamp01((crashAgeSec - 0.12) / 0.25)) ** 2 : 0;

    ctx.fillStyle = multTint;
    ctx.font = `800 ${66 * (1 + 0.2 * punch)}px ui-monospace, monospace`;
    ctx.fillText(formatX(view.currentX100), 480, 126);

    // Milestone Caption / Status Banner
    const passed = running ? MILESTONES[milestone - 1] : undefined;
    const bannerText = crashed
      ? '0:00! TRIPLE BEEP RANG THROUGH THE BOARDROOM'
      : cashed
      ? '0:01 SILENT DEFUSE ACHIEVED'
      : passed?.[1] ?? (view.phase === 'betting' ? 'Ready to sneak in' : 'Microwave hums quietly');

    ctx.fillStyle = cashed ? COLOURS.cashedOut : COLOURS.muted;
    ctx.font = popFont(600, 20, pop(passed?.[0] ?? 100));
    ctx.fillText(bannerText, 480, 468, 860);

    // Stake Line
    const [line, colour] = stakeLine(view);
    ctx.fillStyle = colour;
    ctx.font = popFont(600, 20, view.cashoutX100 !== null ? pop(view.cashoutX100) : 0);
    ctx.fillText(line, 480, 504, 860);

    ctx.restore();
  }

  return { draw };
}
