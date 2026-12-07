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
  bg: '#0a0d14',
  terminalBody: '#161b26',
  terminalHeader: '#20293a',
  screenBg: '#05100a',
  screenGlow: '#00ff88',
  screenText: '#22ff88',
  amberAlert: '#ffb300',
  redAlert: '#ff3366',
  cashedOut: '#4df0af',
  muted: '#7a8ba6',
  white: '#f0f6fc',
};

const MILESTONES: [x100: number, caption: string][] = [
  [120, 'Autonomous agent writes unit test'],
  [150, 'Agent installs forty unused packages'],
  [200, 'Recursive loop hits deep recursion'],
  [250, 'Context window expands past 1M tokens'],
  [300, 'Cloud meter begins smoking violently'],
  [500, 'Agent attempts rewriting operating system'],
  [1000, 'Datacenter fan blades melt entirely'],
  [10000, 'Refactoring the entire global internet'],
  [100000, 'Self-hosted singularity reached'],
  [1000000, 'API key transcends modern finance'],
];

const CODE_LINES = [
  'npm i @infinite/hallucination',
  'async function refactorSelf() {',
  '  await refactorSelf(); // loop',
  '  tokens.push(new Hallucination());',
  '  cloud.bill.multiply(1.5);',
  '  eval("import(everything)");',
  '  ctx.memory.leakForever();',
  '} // context window saturated',
];

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const popFont = (w: number, s: number, pop: number) => `${w} ${s * (1 + 0.28 * pop * pop)}px ui-monospace, monospace`;

function stakeLine(view: SceneView): [string, string] {
  const cr = view.phase === 'crashed';
  if (view.cashoutX100 !== null) {
    return [`Plug pulled at ${formatX(view.cashoutX100)} · Emergency shutdown saved credits!`, COLOURS.cashedOut];
  }
  if (view.stake === null) {
    return [cr ? 'Terminal imploded · Spectating safely' : 'Watching autonomous coder spiral...', COLOURS.muted];
  }
  if (cr) {
    return [`${view.stake.toLocaleString('en-US')} credits consumed by 50,000 pending API calls!`, COLOURS.redAlert];
  }
  return [`${view.stake.toLocaleString('en-US')} server credits riding on recursive prompt`, '#62b0ff'];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'chiptune', crash: 'pop' });

  let previousPhase: SceneView['phase'] | null = null;
  let previousCashout: number | null = null;
  let previousMilestone = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(view.currentX100 / 100) / 3);

    audio.update(view.phase, tension);

    const milestoneIndex = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;
    if (previousPhase !== null && running && view.cashoutX100 !== null && previousCashout === null) {
      audio.cashout();
      audio.fx('zap', 0.8);
    }
    if (crashed && previousPhase !== 'crashed') {
      audio.crash('pop', previousPhase === null || view.crashAge > 1500);
      audio.fx('buzz', 0.9);
    }
    if (running && previousPhase === 'running' && milestoneIndex > previousMilestone) {
      audio.milestone(milestoneIndex);
      audio.fx('beep', 0.7);
    }
    previousPhase = view.phase;
    previousCashout = view.cashoutX100;
    previousMilestone = milestoneIndex;

    const crashAgeSec = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 14 * clamp01(1 - crashAgeSec / 0.5) ** 2 : (running ? tension * 3 : 0);
    const pop = (x100: number) => (running ? clamp01(1 - Math.log(view.currentX100 / x100) / 0.05) : 0);

    ctx.save();
    ctx.fillStyle = COLOURS.bg;
    ctx.fillRect(0, 0, 960, 540);
    ctx.translate(shake * Math.sin(now * 0.08), shake * Math.cos(now * 0.06));

    // Animated Matrix Server Background Grid
    ctx.lineWidth = 1;
    ctx.strokeStyle = `rgba(0, 255, 136, ${0.03 + tension * 0.06})`;
    for (let x = 0; x <= 960; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 540);
      ctx.stroke();
    }
    for (let y = 0; y <= 540; y += 36) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(960, y);
      ctx.stroke();
    }

    // Floating background binary / token crumbs
    ctx.font = '11px ui-monospace, monospace';
    ctx.fillStyle = `rgba(34, 255, 136, ${0.12 + tension * 0.15})`;
    for (let i = 0; i < 6; i++) {
      const colX = 35 + i * 165;
      const streamY = ((now * 0.08 * (1 + i * 0.2)) + i * 80) % 520;
      ctx.fillText(CODE_LINES[i % CODE_LINES.length] ?? '0101', colX, streamY);
    }

    // Protagonist: Smug Robotic Terminal Window
    const termW = 440;
    const termH = 260;
    const termX = 260;
    const termY = 165 + (running ? Math.sin(view.elapsed * 0.005) * 6 : 0);

    // Terminal Drop Shadow & Ambient Glow
    const glowColor = crashed ? COLOURS.redAlert : (view.cashoutX100 !== null ? COLOURS.cashedOut : COLOURS.screenGlow);
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = running ? 20 + tension * 25 : 12;
    ctx.fillStyle = COLOURS.terminalBody;
    ctx.beginPath();
    ctx.roundRect(termX, termY, termW, termH, 16);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Terminal Border
    ctx.strokeStyle = crashed ? COLOURS.redAlert : (tension > 0.6 ? COLOURS.amberAlert : '#334155');
    ctx.lineWidth = 3;
    ctx.stroke();

    // Top Header Bar
    ctx.fillStyle = COLOURS.terminalHeader;
    ctx.beginPath();
    ctx.roundRect(termX, termY, termW, 36, [16, 16, 0, 0]);
    ctx.fill();

    // Mac-style window controls
    const dots = ['#ff5f56', '#ffbd2e', '#27c93f'];
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = dots[i] ?? '#fff';
      ctx.beginPath();
      ctx.arc(termX + 18 + i * 18, termY + 18, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Robot Antennas on top of terminal
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(termX + 60, termY);
    ctx.lineTo(termX + 45, termY - 22);
    ctx.moveTo(termX + termW - 60, termY);
    ctx.lineTo(termX + termW - 45, termY - 22);
    ctx.stroke();

    // Antenna glowing tips
    ctx.fillStyle = (Math.sin(now * 0.01) > 0 && running) ? '#00ffcc' : '#64748b';
    ctx.beginPath();
    ctx.arc(termX + 45, termY - 24, 7, 0, Math.PI * 2);
    ctx.arc(termX + termW - 45, termY - 24, 7, 0, Math.PI * 2);
    ctx.fill();

    // Header label
    ctx.font = '700 13px ui-monospace, monospace';
    ctx.fillStyle = '#94a3b8';
    ctx.textAlign = 'center';
    ctx.fillText('AutonomousCoder v4.0.0 [RUNAWAY]', termX + termW / 2, termY + 22);

    // Terminal Screen Interior
    const scrX = termX + 14;
    const scrY = termY + 44;
    const scrW = termW - 28;
    const scrH = termH - 56;
    ctx.fillStyle = crashed ? '#24080e' : COLOURS.screenBg;
    ctx.fillRect(scrX, scrY, scrW, scrH);

    // Screen scanlines
    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
    for (let sl = scrY; sl < scrY + scrH; sl += 4) {
      ctx.fillRect(scrX, sl, scrW, 2);
    }

    // Smug Robot Face Inside Screen
    ctx.fillStyle = glowColor;
    if (crashed) {
      // Dead eyes (X_X)
      ctx.font = '700 36px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('X _ X', termX + termW / 2, scrY + 55);
      ctx.font = '600 15px ui-monospace, monospace';
      ctx.fillStyle = COLOURS.redAlert;
      ctx.fillText('[FATAL MEMORY OVERFLOW: 50,000 PENDING CALLS]', termX + termW / 2, scrY + 95);
      ctx.fillText('INVOICE OVERDUE: CRITICAL BILLING ALERT', termX + termW / 2, scrY + 125);
    } else if (view.cashoutX100 !== null) {
      // Relieved / Powered Off Face
      ctx.font = '700 32px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('^ _ ^', termX + termW / 2, scrY + 55);
      ctx.font = '600 15px ui-monospace, monospace';
      ctx.fillStyle = COLOURS.cashedOut;
      ctx.fillText('// EMERGENCY PLUG PULLED //', termX + termW / 2, scrY + 95);
      ctx.fillText('SERVER RACK COOLED · CREDITS PRESERVED', termX + termW / 2, scrY + 125);
    } else {
      // Smug animated robot coder face
      const wink = Math.sin(view.elapsed * 0.003) > 0.85;
      const leftEye = wink ? '^' : '●';
      const rightEye = '●';
      const mouth = tension > 0.6 ? '⌓' : (tension > 0.3 ? '‿' : 'ᴥ');
      ctx.font = '700 34px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${leftEye}  ${mouth}  ${rightEye}`, termX + termW / 2, scrY + 50);

      // Active scrolling terminal spam
      ctx.font = '12px ui-monospace, monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#10b981';
      const lineOffset = Math.floor(view.elapsed / 220) % CODE_LINES.length;
      ctx.fillText(`> [TOKEN CTX] ${(Math.floor(view.currentX100 * 942)).toLocaleString('en-US')} tok`, scrX + 16, scrY + 84);
      ctx.fillText(`> ${CODE_LINES[lineOffset] ?? ''}`, scrX + 16, scrY + 104);
      ctx.fillText(`> ${CODE_LINES[(lineOffset + 1) % CODE_LINES.length] ?? ''}`, scrX + 16, scrY + 124);
      ctx.fillText(`> fan_rpm: ${(3200 + Math.floor(tension * 18000)).toLocaleString('en-US')} RPM`, scrX + 16, scrY + 144);
      ctx.fillText(`> recursive_depth: ${(Math.floor(depth * 9999)).toLocaleString('en-US')}`, scrX + 16, scrY + 164);
    }

    // Cooling Fan on the right side of the terminal
    const fanX = termX + termW + 36;
    const fanY = termY + 80;
    ctx.save();
    ctx.translate(fanX, fanY);
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(0, 0, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = tension > 0.7 ? COLOURS.redAlert : '#64748b';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Spinning Blades
    const fanAngle = (now * (0.01 + tension * 0.05)) % (Math.PI * 2);
    ctx.rotate(fanAngle);
    ctx.fillStyle = tension > 0.75 ? '#ff5533' : '#94a3b8';
    for (let b = 0; b < 4; b++) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath();
      ctx.ellipse(0, 14, 6, 12, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Heat smoke / digital sparks if tension is high
    if (running && tension > 0.45) {
      ctx.fillStyle = tension > 0.8 ? '#ff3344' : '#ffaa00';
      for (let s = 0; s < 5; s++) {
        const sparkAge = ((now * 0.4 + s * 70) % 300) / 300;
        const sparkX = fanX - 10 + Math.sin(s * 2 + now * 0.02) * 20;
        const sparkY = fanY - sparkAge * 45;
        ctx.globalAlpha = 1 - sparkAge;
        ctx.beginPath();
        ctx.arc(sparkX, sparkY, 3 + (1 - sparkAge) * 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    // Emergency Power Plug (Left side)
    const plugX = termX - 35;
    const plugY = termY + 180;
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(plugX, plugY);
    if (view.cashoutX100 !== null) {
      // Disconnected plug
      ctx.lineTo(plugX - 35, plugY + 15);
      ctx.stroke();
      ctx.fillStyle = COLOURS.cashedOut;
      ctx.font = '700 13px ui-monospace, monospace';
      ctx.textAlign = 'right';
      ctx.fillText('[PULLED]', plugX - 40, plugY + 18);
    } else {
      ctx.lineTo(plugX - 25, plugY);
      ctx.stroke();
    }

    // TOP HUD: Title & Multiplier
    ctx.textAlign = 'center';
    ctx.fillStyle = COLOURS.white;
    ctx.font = '800 32px ui-monospace, monospace';
    ctx.fillText('CONTEXT WINDOW JAM', 480, 48);

    ctx.font = '600 14px ui-monospace, monospace';
    ctx.fillStyle = tension > 0.6 ? COLOURS.amberAlert : COLOURS.muted;
    ctx.fillText('AUTONOMOUS CODER RUNAWAY SIMULATOR', 480, 74);

    // Multiplier Callout
    const multColor = crashed ? COLOURS.redAlert : (view.cashoutX100 !== null ? COLOURS.cashedOut : '#38bdf8');
    ctx.fillStyle = multColor;
    ctx.font = popFont(800, 72, pop(view.currentX100));
    ctx.fillText(formatX(view.currentX100), 480, 142);

    // Milestone / Action Banner
    const milestoneText = running ? (MILESTONES[milestoneIndex - 1]?.[1] ?? 'Agent optimizing Hello World...') : (crashed ? 'BILLING ALERT: Datacenter overloaded' : 'Standby for recursion');
    ctx.font = '700 18px ui-monospace, monospace';
    ctx.fillStyle = crashed ? COLOURS.redAlert : COLOURS.white;
    ctx.fillText(milestoneText, 480, 458, 860);

    // Stake Line / Cashout Status
    const [statusStr, statusColor] = stakeLine(view);
    ctx.font = '600 16px ui-monospace, monospace';
    ctx.fillStyle = statusColor;
    ctx.fillText(statusStr, 480, 495, 860);

    ctx.restore();
  }

  return { draw };
}
