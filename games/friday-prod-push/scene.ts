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
  [120, "Branch created with message 'quick fix no test'"],
  [150, "Bypasses branch protection rule with admin key"],
  [200, "Docker container builds with seventy deprecations"],
  [250, "Clock strikes 4:58 PM as lint checks pass"],
  [300, "Lead architect logs off Slack for the weekend"],
  [500, "Production database runs migration script"],
  [1000, "Traffic spikes during deployment roll out"],
  [10000, "All health check endpoints turn neon green"],
  [100000, "Zero regressions detected across old microservices"],
  [1000000, "Flawless Friday deploy etched into company lore"],
];

const COLOURS = {
  bg: '#0c101c',
  screen: '#141d2e',
  screenGlow: '#1f3354',
  amber: '#f59e0b',
  neonGreen: '#10b981',
  neonGreenBright: '#34d399',
  redAlert: '#ef4444',
  text: '#f8fafc',
  muted: '#94a3b8',
  gold: '#fbbf24',
};

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function stakeLine(view: SceneView): [text: string, colour: string] {
  const crashed = view.phase === 'crashed';
  if (view.cashoutX100 !== null) {
    return [`Merged & logged off at ${formatX(view.cashoutX100)} · Weekend secured!`, COLOURS.neonGreenBright];
  }
  if (view.stake === null) {
    return [crashed ? 'Pipeline exploded · Spectating safely' : 'Watching deploy · No credits on main', COLOURS.muted];
  }
  if (crashed) return [`Cluster died! Lost ${credits(view.stake)} in the incident`, COLOURS.redAlert];
  return [`Pushing live · ${credits(view.stake)} riding on master`, COLOURS.amber];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'hardstyle', crash: 'boom' });

  let previousPhase: SceneView['phase'] | null = null;
  let previousCashout: number | null = null;
  let previousMilestone = 0;
  let lastSecond = -1;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const cashed = view.cashoutX100 !== null;
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(Math.max(1, view.currentX100 / 100)) / 3);

    audio.update(view.phase, tension);

    const milestoneIndex = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;
    if (previousPhase !== null && running && cashed && previousCashout === null) {
      audio.cashout();
      audio.fx('door', 0.8);
    }
    if (crashed && previousPhase !== 'crashed') {
      audio.crash('boom', previousPhase === null || view.crashAge > 1500);
      audio.fx('siren', 0.9);
    }
    if (running && previousPhase === 'running') {
      if (milestoneIndex > previousMilestone) {
        audio.milestone(milestoneIndex);
        audio.fx('notify', 0.8);
      }
      const sec = Math.floor(view.elapsed / 600);
      if (sec !== lastSecond && !cashed) {
        lastSecond = sec;
        audio.fx('beep', 0.25 + 0.45 * tension);
      }
    }
    previousPhase = view.phase;
    previousCashout = view.cashoutX100;
    previousMilestone = milestoneIndex;

    const crashAgeSec = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 18 * clamp01(1 - crashAgeSec / 0.8) ** 2 : running ? tension * 2.2 : 0;
    const shakeX = shake * Math.sin(now * 0.08);
    const shakeY = shake * Math.cos(now * 0.095);

    ctx.save();
    ctx.translate(shakeX, shakeY);

    // Background: Dark tech operations center with emergency strobe when crashed
    ctx.fillStyle = COLOURS.bg;
    ctx.fillRect(0, 0, 960, 540);

    if (crashed) {
      const redStrobe = Math.sin(now * 0.015) * 0.5 + 0.5;
      ctx.fillStyle = `rgba(239, 68, 68, ${0.15 + 0.25 * redStrobe})`;
      ctx.fillRect(0, 0, 960, 540);
    }

    // Grid Floor / Desk perspective
    ctx.strokeStyle = crashed ? 'rgba(239, 68, 68, 0.15)' : 'rgba(56, 189, 248, 0.08)';
    ctx.lineWidth = 1;
    for (let x = 0; x < 960; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 540);
      ctx.stroke();
    }
    for (let y = 0; y < 540; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(960, y);
      ctx.stroke();
    }

    // Server Rack Lights & Pipeline Display (Left & Right)
    for (let side = 0; side < 2; side++) {
      const rackX = side === 0 ? 30 : 870;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(rackX, 70, 60, 400);
      ctx.strokeStyle = '#334155';
      ctx.strokeRect(rackX, 70, 60, 400);

      // Blinking rack LEDs
      for (let row = 0; row < 12; row++) {
        const ledY = 90 + row * 30;
        const blink = Math.sin(now * 0.008 + row * 1.5 + side) > 0;
        ctx.fillStyle = crashed
          ? (blink ? COLOURS.redAlert : '#450a0a')
          : blink
          ? (row % 3 === 0 ? COLOURS.amber : COLOURS.neonGreen)
          : '#1e293b';
        ctx.beginPath();
        ctx.arc(rackX + 18, ledY, 4, 0, Math.PI * 2);
        ctx.arc(rackX + 42, ledY, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Centerpiece: The Deploy Station Monitor & Big Merge Interface
    const monitorX = 130;
    const monitorY = 85;
    const monitorW = 700;
    const monitorH = 345;

    // Monitor bezel
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(monitorX - 12, monitorY - 12, monitorW + 24, monitorH + 24, 16);
    ctx.fill();
    ctx.strokeStyle = crashed ? '#dc2626' : cashed ? '#059669' : '#334155';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Screen content
    ctx.fillStyle = crashed ? '#2b0707' : cashed ? '#06281e' : COLOURS.screen;
    ctx.beginPath();
    ctx.roundRect(monitorX, monitorY, monitorW, monitorH, 10);
    ctx.fill();

    // Screen Header Bar
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(monitorX, monitorY, monitorW, 40);

    // Git branch badge
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.roundRect(monitorX + 16, monitorY + 8, 200, 24, 6);
    ctx.fill();
    ctx.font = '600 13px ui-monospace, monospace';
    ctx.fillStyle = COLOURS.text;
    ctx.textAlign = 'left';
    ctx.fillText('git push origin main --force', monitorX + 24, monitorY + 24);

    // Clock: 4:59 PM creeping to 5:00 PM
    const clockMinutes = 59;
    const clockSeconds = Math.min(59, Math.floor((view.elapsed / 1000) % 60));
    ctx.textAlign = 'right';
    ctx.font = '700 16px ui-monospace, monospace';
    ctx.fillStyle = crashed ? COLOURS.redAlert : clockSeconds >= 50 ? COLOURS.amber : COLOURS.neonGreenBright;
    ctx.fillText(`FRIDAY 04:${clockMinutes}:${clockSeconds.toString().padStart(2, '0')} PM`, monitorX + monitorW - 20, monitorY + 25);

    // CI/CD Pipeline Visualizer track
    const pipelineY = monitorY + 80;
    const stages = ['Lint & Style', 'Unit Tests', 'Build Container', 'DB Migration', 'Traffic Shift'];
    const nodeCount = stages.length;
    for (let i = 0; i < nodeCount; i++) {
      const nodeX = monitorX + 80 + i * 135;
      const isPassed = milestoneIndex >= (i + 1) * 2 || (running && tension > (i / nodeCount));
      const isCurrent = running && !isPassed && tension >= ((i - 0.5) / nodeCount);

      // Connecting line
      if (i < nodeCount - 1) {
        ctx.strokeStyle = crashed ? '#7f1d1d' : isPassed ? COLOURS.neonGreen : '#334155';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(nodeX + 16, pipelineY);
        ctx.lineTo(nodeX + 119, pipelineY);
        ctx.stroke();
      }

      // Stage circle
      ctx.beginPath();
      ctx.arc(nodeX, pipelineY, 14, 0, Math.PI * 2);
      ctx.fillStyle = crashed ? COLOURS.redAlert : isPassed ? COLOURS.neonGreen : isCurrent ? COLOURS.amber : '#1e293b';
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Stage label
      ctx.font = '500 11px system-ui, sans-serif';
      ctx.fillStyle = isPassed ? COLOURS.neonGreenBright : isCurrent ? COLOURS.amber : COLOURS.muted;
      ctx.textAlign = 'center';
      ctx.fillText(stages[i] ?? '', nodeX, pipelineY + 26);
    }

    // Center Stage: The Big "Merge to Main" Button or Status Display
    const btnX = 480;
    const btnY = monitorY + 185;

    if (!cashed && !crashed) {
      // Pulsing Merge Button
      const pulse = Math.sin(now * 0.008) * 0.08 + 1;
      const btnW = 260 * pulse;
      const btnH = 58 * pulse;

      // Glow behind button
      const grad = ctx.createRadialGradient(btnX, btnY, 20, btnX, btnY, 140);
      grad.addColorStop(0, running ? 'rgba(16, 185, 129, 0.45)' : 'rgba(56, 189, 248, 0.2)');
      grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad;
      ctx.fillRect(btnX - 160, btnY - 60, 320, 120);

      ctx.fillStyle = running ? COLOURS.neonGreen : '#0284c7';
      ctx.beginPath();
      ctx.roundRect(btnX - btnW / 2, btnY - btnH / 2, btnW, btnH, 12);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Protagonist Hovering Thumb
      const thumbBob = Math.sin(now * 0.007) * 6;
      ctx.fillStyle = '#fbcfe8';
      ctx.beginPath();
      ctx.ellipse(btnX + 80, btnY + 45 + thumbBob, 22, 16, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#be185d';
      ctx.lineWidth = 2;
      ctx.stroke();
    } else if (cashed) {
      // Laptop Snapped Closed / Sunglasses Mode
      ctx.fillStyle = '#065f46';
      ctx.beginPath();
      ctx.roundRect(btnX - 180, btnY - 35, 360, 70, 14);
      ctx.fill();
      ctx.strokeStyle = COLOURS.neonGreenBright;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.font = '700 24px system-ui, sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.fillText('🕶️ LAPTOP CLOSED · WEEKEND COMMENCED', btnX, btnY + 8);
    } else {
      // Crashed: 500 Fatal cluster blowout
      ctx.fillStyle = '#991b1b';
      ctx.beginPath();
      ctx.roundRect(btnX - 220, btnY - 40, 440, 80, 14);
      ctx.fill();
      ctx.strokeStyle = COLOURS.redAlert;
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.font = '900 28px ui-monospace, monospace';
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.fillText('💥 500 CLUSTER MELTDOWN 💥', btnX, btnY - 5);
      ctx.font = '700 15px ui-monospace, monospace';
      ctx.fillStyle = '#fca5a5';
      ctx.fillText('📟 PAGERDUTY: 28 EMERGENCY PAGES TO PHONE', btnX, btnY + 24);
    }

    // Huge multiplier readout on screen
    const multY = monitorY + 285;
    ctx.textAlign = 'center';
    ctx.font = `800 ${64 + 14 * depth}px ui-monospace, monospace`;
    ctx.fillStyle = crashed ? COLOURS.redAlert : cashed ? COLOURS.neonGreenBright : COLOURS.text;
    ctx.shadowColor = crashed ? COLOURS.redAlert : cashed ? COLOURS.neonGreenBright : 'rgba(56, 189, 248, 0.4)';
    ctx.shadowBlur = 18;
    ctx.fillText(formatX(view.currentX100), 480, multY);
    ctx.shadowBlur = 0;

    // Header Title and Tagline outside monitor
    ctx.textAlign = 'center';
    ctx.font = '900 32px system-ui, sans-serif';
    ctx.fillStyle = COLOURS.text;
    ctx.fillText('FRIDAY PROD PUSH', 480, 42);

    ctx.font = '600 14px system-ui, sans-serif';
    ctx.fillStyle = COLOURS.amber;
    ctx.fillText('MERGE STRAIGHT TO PROD 5 MINUTES BEFORE THE WEEKEND', 480, 66);

    // Current Milestone or Phase banner below monitor
    const passedMilestone = running ? MILESTONES[milestoneIndex - 1] : undefined;
    const statusText = passedMilestone ? passedMilestone[1] : view.phase === 'crashed' ? 'CRITICAL INCIDENT: Database migration corrupted production replica!' : view.phase === 'betting' ? 'Staging dirty changes... Push before 5:00 PM!' : 'Standby for deployment window...';

    ctx.font = '700 18px system-ui, sans-serif';
    ctx.fillStyle = crashed ? COLOURS.redAlert : cashed ? COLOURS.neonGreenBright : COLOURS.text;
    ctx.fillText(statusText, 480, 465, 820);

    // Player stake and cashout line
    const [lineText, lineColour] = stakeLine(view);
    ctx.font = '700 17px system-ui, sans-serif';
    ctx.fillStyle = lineColour;
    ctx.fillText(lineText, 480, 502, 820);

    // Vibrating pager popup when crashed
    if (crashed) {
      const phoneShake = Math.sin(now * 0.05) * 8;
      const phoneX = 820 + phoneShake;
      const phoneY = 440;
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.roundRect(phoneX - 35, phoneY - 55, 70, 110, 12);
      ctx.fill();
      ctx.strokeStyle = COLOURS.redAlert;
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = '#ef4444';
      ctx.fillRect(phoneX - 28, phoneY - 45, 56, 90);
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('PAGER', phoneX, phoneY - 20);
      ctx.fillText('DUTY', phoneX, phoneY - 6);
      ctx.fillText('BEEP!!', phoneX, phoneY + 16);
    }

    ctx.restore();
  }

  return { draw };
}
