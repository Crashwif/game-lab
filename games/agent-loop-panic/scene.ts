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
  [120, 'Agent analyzes code base: 5,000 tokens burned'],
  [150, 'Agent creates 14 sub-agents to debate naming'],
  [200, 'Cloud compute spikes to 80 virtual clusters'],
  [250, 'Agent refactors whole stack into Haskell'],
  [300, 'Billing alert email 1 ignored as minor noise'],
  [500, 'Agent discovers recursive philosophical prompt'],
  [1000, 'Credit card sends suspicious fraud challenge'],
  [10000, 'Agent rewrites company charter in markdown'],
  [100000, 'Cloud provider dedicates whole turbine to loop'],
  [1000000, 'Agent solves universe, bills card for infinity'],
];

const COLOURS = {
  bg: '#080d16',
  panel: '#0e1726',
  border: '#1e293b',
  terminalGreen: '#10b981',
  codeCyan: '#38bdf8',
  alertRed: '#ef4444',
  cherryGlow: '#f43f5e',
  warningAmber: '#f59e0b',
  cashedGreen: '#34d399',
  muted: '#64748b',
  text: '#f8fafc',
  brass: '#fbbf24',
};

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const popFont = (weight: number, size: number, pop: number) =>
  `${weight} ${size * (1 + 0.28 * pop * pop)}px ui-monospace, SFMono-Regular, Menlo, monospace`;

function stakeLine(view: SceneView): [string, string] {
  const crashed = view.phase === 'crashed';
  if (view.cashoutX100 !== null) {
    return [`BREAKER PULLED AT ${formatX(view.cashoutX100)} · SERVER CORD SAVED`, COLOURS.cashedGreen];
  }
  if (view.stake === null) {
    return [crashed ? 'Loop melted card · spectator mode' : 'Monitoring agent · no credits committed', COLOURS.muted];
  }
  if (crashed) {
    return [`Card incinerated! ${credits(view.stake)} billed to the loop`, COLOURS.alertRed];
  }
  return [`Agent running hot · ${credits(view.stake)} riding on the rack`, COLOURS.codeCyan];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'techno', crash: 'boom' });

  let prevPhase: SceneView['phase'] | null = null;
  let prevCashout: number | null = null;
  let prevMilestone = 0;
  let lastTapTick = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, _now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(view.currentX100 / 100) / 3);
    const age = crashed ? Math.max(0, view.crashAge / 1000) : 0;

    audio.update(view.phase, tension);

    const milestoneIndex = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;
    if (prevPhase !== null && running && view.cashoutX100 !== null && prevCashout === null) {
      audio.cashout();
      audio.fx('zap', 0.85);
    }
    if (crashed && prevPhase !== 'crashed') {
      audio.crash('boom', prevPhase === null || view.crashAge > 1500);
      audio.fx('siren', 0.9);
    }
    if (running && prevPhase === 'running' && milestoneIndex > prevMilestone) {
      audio.milestone(milestoneIndex);
      audio.fx('notify', 0.7);
    }

    // High frequency mechanical keyboard typing clicks
    const tapInterval = Math.max(80, 220 - tension * 140);
    if (running && view.cashoutX100 === null && view.elapsed - lastTapTick > tapInterval) {
      audio.fx('click', 0.25 + 0.45 * tension);
      lastTapTick = view.elapsed;
    }

    prevPhase = view.phase;
    prevCashout = view.cashoutX100;
    prevMilestone = milestoneIndex;

    const shake = crashed ? 14 * clamp01(1 - age / 0.5) ** 2 : 0;
    const punch = crashed ? (1 - clamp01((age - 0.1) / 0.25)) ** 2 : 0;
    const pop = (x100: number) => (running ? clamp01(1 - Math.log(view.currentX100 / x100) / 0.05) : 0);

    ctx.save();
    ctx.translate(shake * Math.sin(age * 80), shake * Math.cos(age * 60));

    // 1. Background Server Room Grid
    ctx.fillStyle = COLOURS.bg;
    ctx.fillRect(0, 0, 960, 540);

    // Floor grid lines
    ctx.strokeStyle = '#111b2b';
    ctx.lineWidth = 1.5;
    for (let x = 0; x <= 960; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 340);
      ctx.lineTo(x + (x - 480) * 0.7, 540);
      ctx.stroke();
    }
    for (let y = 340; y <= 540; y += 28) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(960, y);
      ctx.stroke();
    }

    // 2. Server Racks (Flanking edges with blinking activity LEDs)
    for (const rackX of [15, 905]) {
      ctx.fillStyle = '#0a101b';
      ctx.fillRect(rackX, 90, 40, 260);
      ctx.strokeStyle = '#1e293b';
      ctx.strokeRect(rackX, 90, 40, 260);
      for (let slot = 0; slot < 8; slot++) {
        const slotY = 100 + slot * 30;
        ctx.fillStyle = '#060a12';
        ctx.fillRect(rackX + 4, slotY, 32, 22);
        for (let led = 0; led < 3; led++) {
          const blink = Math.sin(view.elapsed * 0.015 + slot * 3 + led * 5);
          ctx.fillStyle = blink > 0 ? (tension > 0.6 ? COLOURS.alertRed : COLOURS.terminalGreen) : '#1e3a2b';
          ctx.fillRect(rackX + 7 + led * 9, slotY + 7, 5, 5);
        }
      }
    }

    // 3. Central Terminal Monitor & Desk
    const deskY = 320;
    ctx.fillStyle = '#0c1422';
    ctx.strokeStyle = COLOURS.border;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(290, 160, 310, 190, 8);
    ctx.fill();
    ctx.stroke();

    // Terminal Screen
    ctx.fillStyle = '#03070d';
    ctx.fillRect(302, 172, 286, 148);

    // Terminal Code Stream
    const lines = [
      '>> agent: spawn(eval_worker_loop)',
      '>> model: deep_recursive_self_refactor',
      `>> tokens_burned: ${Math.floor((view.currentX100 - 100) * 2400 + (running ? (view.elapsed % 1000) * 12 : 0)).toLocaleString()}`,
      `>> microservices_active: ${Math.min(9999, Math.floor(12 + view.currentX100 * 1.5))}`,
      `>> thermal_state: ${tension > 0.7 ? 'MELTDOWN IMMINENT' : 'OVERDRIVE'}`,
      '>> status: RETRYING WITH LARGER CONTEXT',
    ];
    ctx.fillStyle = crashed ? COLOURS.alertRed : COLOURS.terminalGreen;
    ctx.font = '10px ui-monospace, monospace';
    ctx.textAlign = 'left';
    lines.forEach((l, i) => {
      ctx.fillText(l, 310, 192 + i * 18);
    });

    // Sub-agent micro windows multiplying when tension rises
    if (tension > 0.3) {
      const winCount = Math.min(4, Math.floor(tension * 6));
      for (let w = 0; w < winCount; w++) {
        const wx = 320 + Math.sin(w * 2 + view.elapsed * 0.002) * 50;
        const wy = 210 + w * 20;
        ctx.fillStyle = '#0f172a';
        ctx.strokeStyle = tension > 0.6 ? COLOURS.cherryGlow : COLOURS.codeCyan;
        ctx.fillRect(wx, wy, 130, 45);
        ctx.strokeRect(wx, wy, 130, 45);
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '8px ui-monospace, monospace';
        ctx.fillText(`[sub-agent #${w + 14}]`, wx + 4, wy + 12);
        ctx.fillStyle = COLOURS.warningAmber;
        ctx.fillText('debating variable names...', wx + 4, wy + 26);
      }
    }

    // Keyboard on desk
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.roundRect(330, 360, 230, 34, 4);
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.strokeRect(330, 360, 230, 34);

    // Mechanical Keyboard Keys
    for (let k = 0; k < 10; k++) {
      const kx = 340 + k * 21;
      const keyLit = Math.sin(view.elapsed * 0.03 + k) > 0.4;
      ctx.fillStyle = keyLit ? COLOURS.codeCyan : '#0f172a';
      ctx.fillRect(kx, 366, 16, 20);
    }

    // 4. Protagonist: Furious Typing Robot Arm (Left side)
    const armBaseX = 220;
    const armBaseY = 460;
    const typingAngle = running ? Math.sin(view.elapsed * (0.04 + tension * 0.05)) * (0.15 + tension * 0.25) : 0;
    const joint1X = armBaseX + 50;
    const joint1Y = armBaseY - 110 + Math.sin(view.elapsed * 0.02) * 6;
    const wristX = 350 + Math.cos(view.elapsed * 0.035) * 16;
    const wristY = 345 + typingAngle * 25;

    // Robot arm base
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(armBaseX, armBaseY, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Segment 1
    ctx.lineWidth = 14;
    ctx.strokeStyle = '#475569';
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(armBaseX, armBaseY);
    ctx.lineTo(joint1X, joint1Y);
    ctx.stroke();

    // Joint 1 servo
    ctx.fillStyle = COLOURS.codeCyan;
    ctx.beginPath();
    ctx.arc(joint1X, joint1Y, 11, 0, Math.PI * 2);
    ctx.fill();

    // Segment 2
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#64748b';
    ctx.beginPath();
    ctx.moveTo(joint1X, joint1Y);
    ctx.lineTo(wristX, wristY);
    ctx.stroke();

    // Dual-claw finger hammer typing
    ctx.lineWidth = 4;
    ctx.strokeStyle = COLOURS.brass;
    ctx.beginPath();
    ctx.moveTo(wristX, wristY);
    ctx.lineTo(wristX + 14, wristY + 22 + Math.sin(view.elapsed * 0.05) * 8);
    ctx.moveTo(wristX, wristY);
    ctx.lineTo(wristX + 26, wristY + 20 + Math.cos(view.elapsed * 0.05) * 8);
    ctx.stroke();

    // Typing sparks flying when running hot
    if (running && tension > 0.4) {
      for (let s = 0; s < 4; s++) {
        const sparkX = wristX + 18 + Math.sin(view.elapsed * 0.1 + s * 2) * 18;
        const sparkY = wristY + 24 - (s * 8);
        ctx.fillStyle = s % 2 === 0 ? COLOURS.brass : COLOURS.cherryGlow;
        ctx.fillRect(sparkX, sparkY, 3, 3);
      }
    }

    // 5. Giant Cloud Billing Meter / Tachometer (Right side)
    const meterX = 750;
    const meterY = 210;
    const meterRadius = 68;

    ctx.save();
    ctx.translate(meterX, meterY);
    ctx.fillStyle = COLOURS.panel;
    ctx.beginPath();
    ctx.arc(0, 0, meterRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = tension > 0.7 ? COLOURS.cherryGlow : '#334155';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Meter tick marks
    for (let a = 0; a < 12; a++) {
      const rad = (a / 12) * Math.PI * 2;
      ctx.strokeStyle = a > 8 ? COLOURS.alertRed : '#475569';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(rad) * 52, Math.sin(rad) * 52);
      ctx.lineTo(Math.cos(rad) * 62, Math.sin(rad) * 62);
      ctx.stroke();
    }

    // Tachometer Needle spinning wildly
    const needleAngle = -Math.PI * 0.75 + tension * Math.PI * 1.5 + (running ? Math.sin(view.elapsed * 0.04) * 0.15 : 0);
    ctx.strokeStyle = tension > 0.7 ? COLOURS.cherryGlow : COLOURS.alertRed;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(needleAngle) * 54, Math.sin(needleAngle) * 54);
    ctx.stroke();

    // Center pin
    ctx.fillStyle = COLOURS.text;
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fill();

    // Label
    ctx.fillStyle = COLOURS.muted;
    ctx.font = '10px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('BILLING RPM', 0, 30);
    ctx.fillStyle = tension > 0.8 ? COLOURS.alertRed : COLOURS.brass;
    ctx.font = 'bold 12px ui-monospace, monospace';
    ctx.fillText(`${Math.floor(tension * 99999)} $/SEC`, 0, 44);
    ctx.restore();

    // 6. Credit Card: Melts / Glows Cherry Red
    const cardX = 665;
    const cardY = 320;
    const cardW = 170;
    const cardH = 100;

    if (!crashed || age < 1.2) {
      // Glow when heating up
      if (tension > 0.3) {
        ctx.shadowColor = tension > 0.7 ? COLOURS.cherryGlow : COLOURS.warningAmber;
        ctx.shadowBlur = 10 + tension * 25;
      }
      ctx.fillStyle = tension > 0.65 ? '#881337' : '#1e1b4b';
      ctx.beginPath();
      ctx.roundRect(cardX, cardY, cardW, cardH, 8);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Card chip & numbers
      ctx.fillStyle = COLOURS.brass;
      ctx.fillRect(cardX + 16, cardY + 22, 24, 18);
      ctx.fillStyle = COLOURS.text;
      ctx.font = '10px ui-monospace, monospace';
      ctx.textAlign = 'left';
      ctx.fillText('CLOUD CORP PLATINUM', cardX + 16, cardY + 58);
      ctx.font = '12px ui-monospace, monospace';
      ctx.fillText('**** **** **** 8080', cardX + 16, cardY + 76);

      // Warning text on card
      if (tension > 0.5) {
        ctx.fillStyle = COLOURS.cherryGlow;
        ctx.font = 'bold 9px ui-monospace, monospace';
        ctx.fillText('HEAT WARNING: 940°C', cardX + 16, cardY + 90);
      }
    } else {
      // Crash: Card turned to pile of charred white ash & smoking embers
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.ellipse(cardX + cardW / 2, cardY + cardH - 10, 60, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      // Floating ash flakes
      for (let f = 0; f < 8; f++) {
        const fx = cardX + 20 + f * 16;
        const fy = cardY + 60 - ((view.elapsed * 0.05 + f * 14) % 70);
        ctx.fillStyle = f % 2 === 0 ? '#cbd5e1' : '#f87171';
        ctx.fillRect(fx, fy, 4, 3);
      }
    }

    // 7. Cashout Escape: Emergency Power Breaker Slammed!
    if (view.cashoutX100 !== null) {
      ctx.fillStyle = 'rgba(6, 78, 59, 0.45)';
      ctx.fillRect(0, 0, 960, 540);

      // Emergency Breaker Box (top center-left)
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(180, 80, 75, 120);
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 3;
      ctx.strokeRect(180, 80, 75, 120);

      // Breaker lever pulled DOWN
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(217, 120);
      ctx.lineTo(217, 185);
      ctx.stroke();

      // Power cut spark ring
      ctx.strokeStyle = COLOURS.cashedGreen;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(217, 185, 20 + Math.sin(view.elapsed * 0.02) * 5, 0, Math.PI * 2);
      ctx.stroke();

      // Stamp
      ctx.fillStyle = COLOURS.cashedGreen;
      ctx.font = 'bold 18px ui-monospace, monospace';
      ctx.textAlign = 'left';
      ctx.fillText('KILL SWITCH PULLED', 270, 115);
      ctx.fillStyle = '#a7f3d0';
      ctx.font = '13px ui-monospace, monospace';
      ctx.fillText('RACK POWER SEVERED · INVOICE PREVENTED', 270, 138);
    }

    // 8. Crash Aftermath Overlay
    if (crashed) {
      // Red alert strobe
      const strobe = (Math.sin(age * 16) + 1) * 0.5;
      ctx.fillStyle = `rgba(239, 68, 68, ${0.12 * strobe})`;
      ctx.fillRect(0, 0, 960, 540);

      // CFO Emergency Text Popup Bubble
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = COLOURS.alertRed;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(280, 75, 400, 70, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = COLOURS.alertRed;
      ctx.font = 'bold 14px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('⚠ EMERGENCY ALERT: CLOUD CFO ⚠', 480, 98);
      ctx.fillStyle = COLOURS.text;
      ctx.font = '12px ui-monospace, monospace';
      ctx.fillText('"WHO AUTHORIZED 8,000 HASKELL SUB-AGENTS?!"', 480, 124);
    }

    // 9. HUD Overlay: Title, Multiplier, Milestones, and StakeLine
    ctx.textAlign = 'center';
    ctx.fillStyle = COLOURS.muted;
    ctx.font = '700 13px ui-monospace, monospace';
    ctx.fillText('AGENT INFINITE LOOP // AUTONOMOUS BILLING OVERDRIVE', 480, 26);

    // Huge Multiplier Display
    const multTint = crashed ? COLOURS.alertRed : view.cashoutX100 !== null ? COLOURS.cashedGreen : COLOURS.text;
    ctx.fillStyle = multTint;
    ctx.font = `800 ${68 * (1 + 0.18 * punch)}px ui-monospace, monospace`;
    ctx.fillText(formatX(view.currentX100), 480, crashed ? 175 : 88);

    // Current Milestone / Status Caption
    const currentMilestone = MILESTONES[milestoneIndex - 1];
    const captionText = running
      ? currentMilestone?.[1] ?? 'Agent optimizing token burn...'
      : crashed
        ? 'CREDIT LIMIT DESTROYED · RUNAWAY RECURSION'
        : 'WAITING FOR AGENT TASK ASSIGNMENT';

    ctx.fillStyle = crashed ? COLOURS.cherryGlow : COLOURS.warningAmber;
    ctx.font = popFont(600, 16, pop(currentMilestone?.[0] ?? 100));
    ctx.fillText(captionText, 480, crashed ? 210 : 122, 860);

    // Active Depth indicator
    if (running && depth > 0) {
      ctx.fillStyle = COLOURS.codeCyan;
      ctx.font = '11px ui-monospace, monospace';
      ctx.fillText(`CLUSTER SCALE: ${(Math.pow(10, depth * 3)).toFixed(0)}× OVERCLOCK`, 480, 142);
    }

    // Stake line / footer
    const [statusStr, statusCol] = stakeLine(view);
    ctx.fillStyle = statusCol;
    ctx.font = popFont(700, 17, view.cashoutX100 !== null ? pop(view.cashoutX100) : 0);
    ctx.fillText(statusStr, 480, 514, 880);

    ctx.restore();
  }

  return { draw };
}
