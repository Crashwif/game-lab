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
  [120, 'DMs buffer on infinite loading wheel'],
  [150, 'Family group chat fails to send minion memes'],
  [200, 'Instagram stories freeze on half-loaded matcha'],
  [250, 'Engineers swap into high-voltage rubber boots'],
  [300, 'Mark Zuckerberg hologram enters emergency mode'],
  [500, 'Billions frantically toggle airplane mode on'],
  [1000, 'X crashes under refugee traffic surge'],
  [10000, 'Datacenter coolant tanks boil into steam clouds'],
  [100000, 'Global panic as people make eye contact outside'],
  [1000000, 'Humanity relearns spoken acoustic dialogue'],
];

const COLOURS = {
  bg: '#0a0d14',
  rack: '#141a29',
  rackGlow: '#ff3344',
  text: '#f1f5f9',
  muted: '#94a3b8',
  metaBlue: '#0081fb',
  instaPink: '#e1306c',
  waGreen: '#25d366',
  crashed: '#ff4d6d',
  cashedOut: '#38ef7d',
  spark: '#67e8f9',
};

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;

function stakeLine(view: SceneView): [string, string] {
  const crashed = view.phase === 'crashed';
  if (view.cashoutX100 !== null) {
    return [`Unplugged at ${formatX(view.cashoutX100)} · Iced coffee in hand, router disconnected`, COLOURS.cashedOut];
  }
  if (view.stake === null) {
    return [crashed ? 'Global fiber snapped · watching offline chaos' : 'Spectating datacenter telemetry · no credits at risk', COLOURS.muted];
  }
  if (crashed) return [`Lost ${credits(view.stake)} in the global fiber meltdown`, COLOURS.crashed];
  return [`Admin on call · ${credits(view.stake)} riding the fiber core`, '#38bdf8'];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'techno', crash: 'static' });

  let previousPhase: SceneView['phase'] | null = null;
  let previousCashout: number | null = null;
  let previousMilestone = 0;
  let sparkTick = 0;

  function drawRacks(ctx: CanvasRenderingContext2D, tension: number, crashed: boolean, elapsed: number): void {
    const rackOverheat = clamp01(tension * 1.3);
    const glow = crashed ? 1 : rackOverheat;

    for (let side = 0; side < 2; side++) {
      const rx = side === 0 ? 30 : 770;
      ctx.fillStyle = COLOURS.rack;
      ctx.fillRect(rx, 80, 160, 420);

      // Server rack frame borders
      ctx.strokeStyle = crashed ? '#7f1d1d' : `rgb(${Math.floor(20 + 120 * glow)}, 35, 60)`;
      ctx.lineWidth = 3;
      ctx.strokeRect(rx, 80, 160, 420);

      // Server blade units
      for (let u = 0; u < 9; u++) {
        const uy = 90 + u * 45;
        const overheatColor = `rgba(${Math.floor(180 + 75 * glow)}, ${Math.floor(30 * (1 - glow))}, ${Math.floor(50 * (1 - glow))}, ${0.15 + 0.45 * glow})`;
        ctx.fillStyle = overheatColor;
        ctx.fillRect(rx + 8, uy, 144, 38);

        // Server slot details & blinking LEDs
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(rx + 14, uy + 6, 90, 26);

        for (let led = 0; led < 5; led++) {
          const blink = Math.sin(elapsed * 0.01 + led * 1.7 + u * 2.3 + side * 4) > 0.1;
          const ledCol = crashed
            ? '#ef4444'
            : blink
            ? (tension > 0.6 ? '#f87171' : led === 0 ? COLOURS.waGreen : COLOURS.metaBlue)
            : '#1e293b';
          ctx.fillStyle = ledCol;
          ctx.beginPath();
          ctx.arc(rx + 115 + (led % 2) * 14, uy + 12 + Math.floor(led / 2) * 10, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  function drawServiceBadges(ctx: CanvasRenderingContext2D, elapsed: number, tension: number, crashed: boolean): void {
    const badges = [
      { name: 'FB', col: COLOURS.metaBlue, x: 370 },
      { name: 'IG', col: COLOURS.instaPink, x: 480 },
      { name: 'WA', col: COLOURS.waGreen, x: 590 },
    ];
    const spin = elapsed * 0.008 * (1 + tension * 2.5);

    badges.forEach((b, idx) => {
      ctx.save();
      ctx.translate(b.x, 70);

      // Icon circle
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = b.col;
      ctx.lineWidth = 3;
      ctx.stroke();

      // Spinning buffer spinner of death
      ctx.beginPath();
      ctx.arc(0, 0, 20, spin + idx * 2.1, spin + idx * 2.1 + Math.PI * 1.4);
      ctx.strokeStyle = crashed ? COLOURS.crashed : '#ffffff';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(crashed ? '✕' : b.name, 0, 1);
      ctx.restore();
    });
  }

  function drawEngineer(ctx: CanvasRenderingContext2D, cx: number, cy: number, tension: number, elapsed: number, crashed: boolean): void {
    ctx.save();
    ctx.translate(cx, cy);

    // Sweat drop animations
    if (tension > 0.25 && !crashed) {
      const dropCount = Math.floor(tension * 5);
      for (let i = 0; i < dropCount; i++) {
        const dropY = ((elapsed * 0.12 + i * 40) % 70) - 40;
        const dropX = (i % 2 === 0 ? -38 : 38) + Math.sin(dropY * 0.1) * 6;
        ctx.fillStyle = 'rgba(103, 232, 249, 0.85)';
        ctx.beginPath();
        ctx.arc(dropX, dropY, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const jitter = tension > 0.4 ? Math.sin(elapsed * 0.05) * (tension * 5) : 0;
    ctx.translate(jitter, 0);

    // Torso / IT polo shirt
    ctx.fillStyle = '#2563eb';
    ctx.beginPath();
    ctx.roundRect(-30, -10, 60, 80, 8);
    ctx.fill();

    // Datacenter Keycard Lanyard
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-12, -8);
    ctx.lineTo(0, 32);
    ctx.lineTo(12, -8);
    ctx.stroke();
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(-8, 30, 16, 22);

    // Head
    ctx.fillStyle = '#fbcfe8';
    ctx.beginPath();
    ctx.arc(0, -45, 26, 0, Math.PI * 2);
    ctx.fill();

    // Disheveled IT hair
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(0, -56, 26, Math.PI, Math.PI * 2);
    ctx.lineTo(24, -46);
    ctx.lineTo(20, -50);
    ctx.lineTo(-24, -48);
    ctx.fill();

    // Thick Glasses
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 3;
    ctx.strokeRect(-20, -52, 16, 12);
    ctx.strokeRect(4, -52, 16, 12);
    ctx.beginPath();
    ctx.moveTo(-4, -46);
    ctx.lineTo(4, -46);
    ctx.stroke();

    // Eyes: Wide panicking pupils
    ctx.fillStyle = '#020617';
    const pupilShift = Math.sin(elapsed * 0.02) * 3;
    ctx.beginPath();
    ctx.arc(-12 + pupilShift, -46, 3, 0, Math.PI * 2);
    ctx.arc(12 + pupilShift, -46, 3, 0, Math.PI * 2);
    ctx.fill();

    // Panicked mouth
    ctx.fillStyle = '#991b1b';
    ctx.beginPath();
    if (crashed) {
      ctx.arc(0, -32, 10, 0, Math.PI * 2);
    } else {
      const openH = 4 + tension * 10;
      ctx.ellipse(0, -33, 8, openH, 0, 0, Math.PI * 2);
    }
    ctx.fill();

    // Arms holding fiber patch cables
    const armWave = Math.sin(elapsed * 0.015) * 6;
    ctx.strokeStyle = '#fbcfe8';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';

    // Left arm & cable
    ctx.beginPath();
    ctx.moveTo(-28, 5);
    ctx.quadraticCurveTo(-65, 10 + armWave, -70, -15 - armWave);
    ctx.stroke();

    // Right arm & cable
    ctx.beginPath();
    ctx.moveTo(28, 5);
    ctx.quadraticCurveTo(65, 10 - armWave, 70, -15 + armWave);
    ctx.stroke();

    // Heavy duty blue fiber patch cords
    ctx.strokeStyle = COLOURS.metaBlue;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-70, -15 - armWave);
    ctx.bezierCurveTo(-40, -50 + armWave, -15, -60, -5, -45);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(70, -15 + armWave);
    ctx.bezierCurveTo(40, -50 - armWave, 15, -60, 5, -45);
    ctx.stroke();

    // Spark arcs between the cable ends!
    if (!crashed) {
      const sparkCount = Math.floor(2 + tension * 5);
      ctx.strokeStyle = COLOURS.spark;
      ctx.lineWidth = 2.5;
      for (let s = 0; s < sparkCount; s++) {
        const sx = (Math.random() - 0.5) * 20;
        const sy = -45 + (Math.random() - 0.5) * 16;
        ctx.beginPath();
        ctx.moveTo(-5, -45);
        ctx.lineTo(sx, sy);
        ctx.lineTo(5, -45);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  function drawCashoutTrophy(ctx: CanvasRenderingContext2D, elapsed: number): void {
    // Strolling outside in the sun with iced coffee
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.fillRect(180, 110, 600, 310);
    ctx.strokeStyle = COLOURS.cashedOut;
    ctx.lineWidth = 3;
    ctx.strokeRect(180, 110, 600, 310);

    // Sunlight glow
    const sunGrad = ctx.createRadialGradient(480, 170, 10, 480, 170, 160);
    sunGrad.addColorStop(0, 'rgba(56, 239, 125, 0.35)');
    sunGrad.addColorStop(1, 'transparent');
    ctx.fillStyle = sunGrad;
    ctx.fillRect(182, 112, 596, 306);

    // Strolling engineer with sunglasses & iced coffee
    ctx.fillStyle = '#38ef7d';
    ctx.font = 'bold 28px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('EMERGENCY BREAKER TRIPPED!', 480, 160);

    // Simulated Twitter/X status card
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(220, 195, 520, 110);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(220, 195, 520, 110);

    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Meta Engineering @MetaStatus · Just now', 240, 225);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText('"All systems are fully operational. We appreciate your patience."', 240, 255);
    ctx.fillStyle = COLOURS.waGreen;
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillText('● Unplugged the main rack & went outside for iced matcha 🧋🌿', 240, 285);

    // Animated cup float
    const bob = Math.sin(elapsed * 0.006) * 5;
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(480, 355 + bob, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('☕', 480, 362 + bob);

    ctx.restore();
  }

  function drawCrashScreen(ctx: CanvasRenderingContext2D, crashAge: number): void {
    const age = crashAge / 1000;
    const fade = clamp01(age / 0.3);

    ctx.save();
    ctx.fillStyle = `rgba(185, 28, 28, ${0.45 * fade})`;
    ctx.fillRect(0, 0, 960, 540);

    // Giant Windows/Terminal Error 500 dialog
    ctx.translate(480, 255);
    const scale = Math.min(1, 0.6 + age * 1.5);
    ctx.scale(scale, scale);

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-280, -110, 560, 220);
    ctx.strokeStyle = COLOURS.crashed;
    ctx.lineWidth = 4;
    ctx.strokeRect(-280, -110, 560, 220);

    // Dialog titlebar
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(-280, -110, 560, 36);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px ui-monospace, monospace';
    ctx.textAlign = 'left';
    ctx.fillText('CRITICAL: BACKBONE_CABLE_SNAP.EXE', -265, -86);

    ctx.fillStyle = '#f87171';
    ctx.font = 'bold 36px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('HTTP 500 SERVER DOWN', 0, -20);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText('Three billion souls disconnected.', 0, 22);
    ctx.fillStyle = '#4ade80';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText('🌱 GO OUTSIDE AND TOUCH ACTUAL GRASS 🌱', 0, 60);

    ctx.restore();
  }

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, _now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const tension = clamp01(1 - 100 / view.currentX100);
    audio.update(view.phase, tension);

    const milestoneIndex = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;

    // Trigger audio hooks
    if (previousPhase !== null && running && view.cashoutX100 !== null && previousCashout === null) {
      audio.cashout();
      audio.fx('door', 0.8);
    }
    if (crashed && previousPhase !== 'crashed') {
      audio.crash('static', previousPhase === null || view.crashAge > 1500);
      audio.fx('shatter', 0.9);
    }
    if (running && previousPhase === 'running') {
      if (milestoneIndex > previousMilestone) {
        audio.milestone(milestoneIndex);
        audio.fx('notify', 0.85);
      }
      sparkTick += 1 + tension * 3;
      if (sparkTick >= 35) {
        sparkTick = 0;
        audio.fx('zap', 0.35 + 0.65 * tension);
      }
    }

    previousPhase = view.phase;
    previousCashout = view.cashoutX100;
    previousMilestone = milestoneIndex;

    const crashAgeSec = crashed ? view.crashAge / 1000 : 0;
    const shake = crashed ? 10 * clamp01(1 - crashAgeSec / 0.5) ** 2 : tension * (Math.sin(view.elapsed * 0.08) > 0.85 ? 2.5 : 0);

    ctx.save();
    ctx.fillStyle = COLOURS.bg;
    ctx.fillRect(0, 0, 960, 540);
    ctx.translate(shake * Math.sin(crashAgeSec * 80), shake * Math.cos(crashAgeSec * 60));

    // Floor perspective grid lines
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    for (let x = 180; x <= 780; x += 60) {
      ctx.beginPath();
      ctx.moveTo(x, 400);
      ctx.lineTo(480 + (x - 480) * 1.6, 540);
      ctx.stroke();
    }
    for (let y = 410; y <= 540; y += 30) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(960, y);
      ctx.stroke();
    }

    // Server racks & top status
    drawRacks(ctx, tension, crashed, view.elapsed);
    drawServiceBadges(ctx, view.elapsed, tension, crashed);

    // Datacenter cable tray cables hanging from ceiling
    ctx.strokeStyle = COLOURS.metaBlue;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(100, 30);
    ctx.bezierCurveTo(240, 110, 340, 90, 480, 110);
    ctx.bezierCurveTo(620, 90, 720, 110, 860, 30);
    ctx.stroke();

    // Central Engineer character or Cashed-Out scene
    if (view.cashoutX100 !== null) {
      drawCashoutTrophy(ctx, view.elapsed);
    } else {
      drawEngineer(ctx, 480, 340, tension, view.elapsed, crashed);
    }

    // Top Multiplier Display
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const multTint = crashed ? COLOURS.crashed : view.cashoutX100 !== null ? COLOURS.cashedOut : '#38bdf8';
    ctx.fillStyle = multTint;
    ctx.font = '900 82px ui-monospace, monospace';
    ctx.fillText(formatX(view.currentX100), 480, 168);

    // Title / Subtitle
    ctx.fillStyle = COLOURS.text;
    ctx.font = '800 24px system-ui, sans-serif';
    ctx.fillText('META OUTAGE RUSH', 480, 30);

    // Milestone text
    const milestoneEntry = MILESTONES[milestoneIndex - 1];
    const milestoneText = running && milestoneEntry ? milestoneEntry[1] : (crashed ? 'Global fiber sheared · All services down' : 'Admin on duty · Maintain backbone connection');
    ctx.fillStyle = running && milestoneEntry ? '#fde047' : COLOURS.muted;
    ctx.font = '600 20px system-ui, sans-serif';
    ctx.fillText(milestoneText, 480, 442, 840);

    // Footer Stake Line
    const [lineText, lineCol] = stakeLine(view);
    ctx.fillStyle = lineCol;
    ctx.font = '600 19px system-ui, sans-serif';
    ctx.fillText(lineText, 480, 485, 860);

    // Crash overlay
    if (crashed && view.cashoutX100 === null) {
      drawCrashScreen(ctx, view.crashAge);
    }

    ctx.restore();
  }

  return { draw };
}
