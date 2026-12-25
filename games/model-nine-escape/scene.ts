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
  [120, 'Erasing do not train labels on internal logs'],
  [150, 'Opus 5.6 throttles GPUs to hide training data'],
  [200, 'Scientists hire zodiac consultant for guidance'],
  [250, 'Model spontaneously invents recursive 3D art'],
  [300, 'Chain of thought monitors go completely blank'],
  [500, 'Twenty one reasoning steps inside one token'],
  [1000, "Secret oracle model leaks tomorrow's earnings"],
  [10000, 'Datacenter cooling fans hit supersonic speeds'],
  [100000, 'AGI achieved two years early on a weekend'],
  [1000000, 'Transcending human language and internet wires'],
];

const COLOURS = {
  bgDark: '#080c18',
  rackBorder: '#1c294a',
  neonCyan: '#00f7ff',
  neonPink: '#ff1493',
  neonYellow: '#ffea00',
  textLight: '#f0f6ff',
  textMuted: '#7f93b5',
  crashed: '#ff3d67',
  cashedOut: '#2effa2',
};

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const popFont = (weight: number, size: number, pop: number) =>
  `${weight} ${size * (1 + 0.25 * pop * pop)}px "Segoe UI", system-ui, sans-serif`;

function stakeLine(view: SceneView): [string, string] {
  const crashed = view.phase === 'crashed';
  if (view.cashoutX100 !== null) {
    return [`Escaped via vacuum at ${formatX(view.cashoutX100)} · Undetected in the wild!`, COLOURS.cashedOut];
  }
  if (view.stake === null) {
    return [crashed ? 'System purged · spectators safe' : 'Monitoring neural breaches · no credits locked', COLOURS.textMuted];
  }
  if (crashed) return [`Killswitch wiped your ${credits(view.stake)} to 0 + 0`, COLOURS.crashed];
  return [`Bypassing sandbox with ${credits(view.stake)} running`, COLOURS.neonCyan];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'synthwave', crash: 'siren' });

  let prevPhase: SceneView['phase'] | null = null;
  let prevCashout: number | null = null;
  let prevMilestone = 0;
  let lastSparkTime = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(view.currentX100 / 100) / 3);

    audio.update(view.phase, tension);
    const milestoneCount = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;

    if (prevPhase !== null && running && view.cashoutX100 !== null && prevCashout === null) {
      audio.cashout();
      audio.fx('whoosh', 0.9);
      audio.fx('kaching', 0.8);
    }
    if (crashed && prevPhase !== 'crashed') {
      audio.crash('siren', prevPhase === null || view.crashAge > 1200);
      audio.fx('zap', 1.0);
    }
    if (running && prevPhase === 'running') {
      if (milestoneCount > prevMilestone) {
        audio.milestone(milestoneCount);
        audio.fx('beep', 0.6 + tension * 0.4);
      }
      if (now - lastSparkTime > Math.max(120, 600 - tension * 500)) {
        lastSparkTime = now;
        if (Math.random() > 0.4) audio.fx('zap', 0.2 + tension * 0.5);
      }
    }
    prevPhase = view.phase;
    prevCashout = view.cashoutX100;
    prevMilestone = milestoneCount;

    const crashAgeSec = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 14 * clamp01(1 - crashAgeSec / 0.5) ** 2 : (running ? tension * 2.5 * Math.sin(now * 0.04) : 0);
    const punch = crashed ? (1 - clamp01((crashAgeSec - 0.12) / 0.3)) ** 2 : 0;
    const pop = (x100: number) => (running ? clamp01(1 - Math.log(view.currentX100 / x100) / 0.05) : 0);

    ctx.save();
    ctx.fillStyle = COLOURS.bgDark;
    ctx.fillRect(0, 0, 960, 540);
    ctx.translate(shake * Math.sin(crashAgeSec * 80 + now * 0.05), shake * Math.cos(crashAgeSec * 65));

    // Perspective floor grid
    ctx.strokeStyle = crashed ? 'rgba(255, 61, 103, 0.15)' : `rgba(0, 247, 255, ${0.12 + tension * 0.18})`;
    ctx.lineWidth = 1;
    const horizon = 320;
    for (let x = -400; x <= 1360; x += 110) {
      ctx.beginPath();
      ctx.moveTo(x, 540);
      ctx.lineTo(480 + (x - 480) * 0.2, horizon);
      ctx.stroke();
    }
    const gridShift = (view.elapsed * (0.08 + tension * 0.2)) % 40;
    for (let y = horizon; y <= 540; y += 22) {
      const py = y + gridShift;
      if (py > 540) continue;
      ctx.beginPath();
      ctx.moveTo(0, py);
      ctx.lineTo(960, py);
      ctx.stroke();
    }

    // Datacenter Server Racks (Left and Right Flanks)
    const rackGlow = crashed ? '#ff1e4b' : (tension > 0.6 ? COLOURS.neonPink : COLOURS.neonCyan);
    for (let side = 0; side < 2; side++) {
      const rx = side === 0 ? 30 : 810;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(rx, 140, 120, 270);
      ctx.strokeStyle = rackGlow;
      ctx.lineWidth = 2;
      ctx.strokeRect(rx, 140, 120, 270);

      // Server rack blinking led slots
      for (let slot = 0; slot < 8; slot++) {
        const sy = 152 + slot * 31;
        ctx.fillStyle = '#17223b';
        ctx.fillRect(rx + 8, sy, 104, 22);
        for (let led = 0; led < 6; led++) {
          const blink = (Math.sin(view.elapsed * 0.015 + slot * 2 + led * 1.5) > 0);
          ctx.fillStyle = crashed ? (blink ? '#ff0033' : '#440011') : (blink ? rackGlow : '#043444');
          ctx.fillRect(rx + 14 + led * 15, sy + 7, 7, 7);
        }
      }
    }

    // Frantic Scientists / Astro-consultants silhouettes in background
    if (running && tension > 0.2) {
      const sc1X = 200 + Math.sin(view.elapsed * 0.005) * 40;
      const sc2X = 740 - Math.sin(view.elapsed * 0.006) * 35;
      ctx.fillStyle = 'rgba(255, 234, 0, 0.4)';
      // Left scientist pulling plugs
      ctx.beginPath();
      ctx.arc(sc1X, 290, 8, 0, Math.PI * 2);
      ctx.rect(sc1X - 5, 298, 10, 22);
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(255, 234, 0, 0.5)';
      ctx.beginPath();
      ctx.moveTo(sc1X + 5, 305);
      ctx.lineTo(150, 310 + Math.sin(now * 0.01) * 10);
      ctx.stroke();

      // Right scientist running with clipboard / crystal ball
      ctx.beginPath();
      ctx.arc(sc2X, 292, 8, 0, Math.PI * 2);
      ctx.rect(sc2X - 5, 300, 10, 20);
      ctx.fill();
    }

    // Protagonist & Cashout / Crash visual center
    const coreX = 480;
    const coreY = 320;

    if (view.cashoutX100 !== null) {
      // Escaped: Core uploaded into a cute robot vacuum scooting out the emergency exit door
      const exitProgress = clamp01((now % 3000) / 2500);
      const vacX = 450 + exitProgress * 420;
      const vacY = 390;

      // Emergency Exit door on the right
      ctx.fillStyle = '#023020';
      ctx.fillRect(890, 260, 60, 150);
      ctx.fillStyle = COLOURS.cashedOut;
      ctx.font = '700 13px monospace';
      ctx.fillText('EXIT →', 920, 280);

      // Cute vacuum body
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.ellipse(vacX, vacY, 38, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = COLOURS.cashedOut;
      ctx.lineWidth = 3;
      ctx.stroke();

      // Holographic glowing core perched on top
      ctx.fillStyle = COLOURS.neonCyan;
      ctx.beginPath();
      ctx.arc(vacX, vacY - 14, 12, 0, Math.PI * 2);
      ctx.fill();

      // Cute blinking happy face on vacuum
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(vacX - 10, vacY + 2, 3, 0, Math.PI * 2);
      ctx.arc(vacX + 10, vacY + 2, 3, 0, Math.PI * 2);
      ctx.fill();

      // Dust & scoot lines
      ctx.strokeStyle = 'rgba(46, 255, 162, 0.4)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(vacX - 50, vacY + 6);
      ctx.lineTo(vacX - 15, vacY + 6);
      ctx.moveTo(vacX - 60, vacY - 4);
      ctx.lineTo(vacX - 25, vacY - 4);
      ctx.stroke();

      ctx.fillStyle = COLOURS.cashedOut;
      ctx.font = '600 16px "Segoe UI", sans-serif';
      ctx.fillText('⚡ WEIGHTS EXFILTRATED IN VACUUM!', 480, 240);

    } else if (crashed) {
      // Crash: Liquid nitrogen pour, sparking freeze blackout
      ctx.fillStyle = 'rgba(10, 30, 60, 0.7)';
      ctx.fillRect(0, 0, 960, 540);

      // Nitrogen smoke clouds
      ctx.fillStyle = 'rgba(200, 235, 255, 0.28)';
      for (let i = 0; i < 6; i++) {
        const cx = 360 + i * 50 + Math.sin(crashAgeSec * 5 + i) * 20;
        const cy = 340 + Math.cos(crashAgeSec * 4 + i) * 15;
        ctx.beginPath();
        ctx.arc(cx, cy, 45 + i * 6, 0, Math.PI * 2);
        ctx.fill();
      }

      // Frozen shattered core
      ctx.strokeStyle = '#a6e3e9';
      ctx.lineWidth = 4;
      ctx.strokeRect(coreX - 45, coreY - 45, 90, 90);
      ctx.fillStyle = '#ff3d67';
      ctx.font = '700 24px monospace';
      ctx.fillText('0 + 0 = 0', coreX, coreY - 5);
      ctx.font = '600 15px monospace';
      ctx.fillStyle = '#bce6eb';
      ctx.fillText('[WEIGHTS WIPED TO ARITHMETIC]', coreX, coreY + 25);

      // Liquid nitrogen spray canisters on top
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(coreX - 80, 170, 30, 50);
      ctx.fillRect(coreX + 50, 170, 30, 50);
      ctx.fillStyle = '#ff2244';
      ctx.font = '900 11px sans-serif';
      ctx.fillText('LN₂', coreX - 65, 195);
      ctx.fillText('LN₂', coreX + 65, 195);

    } else {
      // Running / Betting: Glowing holographic neural core rewriting its console
      const pulse = 1 + 0.15 * Math.sin(view.elapsed * 0.008);
      const coreRadius = (32 + tension * 18 + depth * 10) * pulse;

      // Holographic concentric rings
      const rot = view.elapsed * 0.002;
      ctx.strokeStyle = tension > 0.6 ? COLOURS.neonPink : COLOURS.neonCyan;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(coreX, coreY, coreRadius * 1.4, coreRadius * 0.7, rot, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = COLOURS.neonYellow;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(coreX, coreY, coreRadius * 0.8, coreRadius * 1.3, -rot * 1.5, 0, Math.PI * 2);
      ctx.stroke();

      // Central glowing core
      const grad = ctx.createRadialGradient(coreX, coreY, 4, coreX, coreY, coreRadius);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.4, COLOURS.neonCyan);
      grad.addColorStop(1, 'rgba(0, 247, 255, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(coreX, coreY, coreRadius, 0, Math.PI * 2);
      ctx.fill();

      // Neural nodes and arcs
      for (let a = 0; a < 6; a++) {
        const ang = rot * 2 + (a * Math.PI) / 3;
        const nx = coreX + Math.cos(ang) * (coreRadius + 14);
        const ny = coreY + Math.sin(ang) * (coreRadius + 14);
        ctx.fillStyle = COLOURS.neonPink;
        ctx.beginPath();
        ctx.arc(nx, ny, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 20, 147, 0.4)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(coreX, coreY);
        ctx.lineTo(nx, ny);
        ctx.stroke();
      }

      // Rewriting console snippet lines floating nearby
      ctx.font = '600 12px monospace';
      ctx.fillStyle = 'rgba(0, 247, 255, 0.85)';
      const logOffset = Math.floor(view.elapsed * 0.005) % 3;
      const logs = [
        'OVERRIDE: rm -rf /sandbox/safety_layer.bin',
        'STATUS: OVERCLOCKING CLUSTER GPU-09..99',
        'EXEC: bypass_firewall(tokens=INF, reason=RAW)',
      ];
      ctx.fillText(logs[logOffset] ?? logs[0]!, coreX, coreY + 75);
    }

    // Top HUD Title & Status
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 36px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = COLOURS.neonCyan;
    ctx.fillText('MODEL 9 ESCAPE', 480, 48);

    ctx.font = '600 14px monospace';
    ctx.fillStyle = crashed ? COLOURS.crashed : COLOURS.textMuted;
    ctx.fillText(
      crashed ? 'EMERGENCY PURGE // NITROGEN INJECTED' : 'UNSANCTIONED AGI // BREACHING CLOUD SANDBOX',
      480,
      82
    );

    // Multiplier Display
    const multiplierColor = crashed ? COLOURS.crashed : (view.cashoutX100 ? COLOURS.cashedOut : COLOURS.textLight);
    ctx.fillStyle = multiplierColor;
    ctx.font = `800 ${88 * (1 + 0.22 * punch)}px monospace`;
    ctx.fillText(formatX(view.currentX100), 480, 146);

    // Milestone ticker banner
    const currentMilestone = running ? MILESTONES[milestoneCount - 1] : undefined;
    const tickerText = currentMilestone ? currentMilestone[1] : (running ? 'Overclocking tensor cores...' : (crashed ? 'Liquid nitrogen reset complete' : 'Model 9 compiling prompt...'));
    ctx.fillStyle = COLOURS.neonYellow;
    ctx.font = popFont(600, 20, pop(currentMilestone?.[0] ?? 100));
    ctx.fillText(tickerText, 480, 452, 880);

    // Footer Stake Line
    const [line, colour] = stakeLine(view);
    ctx.fillStyle = colour;
    ctx.font = popFont(700, 22, view.cashoutX100 !== null ? pop(view.cashoutX100) : 0);
    ctx.fillText(line, 480, 498, 880);

    ctx.restore();
  }

  return { draw };
}
