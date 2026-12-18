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
  [120, 'Agent decides flexbox needs 12 helper libraries'],
  [150, 'Spawning sub-agent to audit other sub-agents code'],
  [200, 'node_modules folder passes 4 gigabytes in size'],
  [250, 'Agent rewrites codebase in newly invented language'],
  [300, 'Unit tests start passing because tests test themselves'],
  [500, 'Agent buys cloud server using company credit card'],
  [1000, 'Recursion depth = \u221e; laptop fan takes flight'],
  [10000, 'Agent generates synthetic testimonials for centered div'],
  [100000, 'AI files patent application for 3-line CSS stylesheet'],
  [1000000, 'Div is centered, but entire global cloud is occupied'],
];

const COLOURS = {
  bg: '#0c0a1a',
  bgPanel: '#15132d',
  terminalGreen: '#38ef7d',
  neonCyan: '#00f2fe',
  neonPink: '#ff2a85',
  warningAmber: '#ffb703',
  dangerRed: '#ff3366',
  cashedOut: '#38ef7d',
  text: '#f1f5f9',
  muted: '#8e9aac',
};

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}\u00d7`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function stakeLine(view: SceneView): [string, string] {
  const crashed = view.phase === 'crashed';
  if (view.cashoutX100 !== null) {
    return [`KILLED AT ${formatX(view.cashoutX100)} \u00b7 REPO SALVAGED`, COLOURS.cashedOut];
  }
  if (view.stake === null) {
    return [crashed ? 'Autonomous push merged \u00b7 no credits lost' : 'Observing rogue sub-agents \u00b7 spectator', COLOURS.muted];
  }
  if (crashed) {
    return [`Force-pushed to prod \u00b7 ${credits(view.stake)} vaporized`, COLOURS.dangerRed];
  }
  return [`Dev on duty \u00b7 ${credits(view.stake)} on the line`, COLOURS.neonCyan];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'synthwave', crash: 'boom' });
  let previousPhase: SceneView['phase'] | null = null;
  let previousCashout: number | null = null;
  let previousMilestone = 0;
  let lastSubAgentTick = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, _now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const cashed = view.cashoutX100 !== null;
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(view.currentX100 / 100) / 3);

    audio.update(view.phase, tension);
    const milestoneIndex = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;

    // Audio triggers
    if (previousPhase !== null && running && cashed && previousCashout === null) {
      audio.cashout();
      audio.fx('zap', 0.8);
    }
    if (crashed && previousPhase !== 'crashed') {
      audio.crash('boom', previousPhase === null || view.crashAge > 1500);
    }
    if (running && previousPhase === 'running') {
      if (milestoneIndex > previousMilestone) audio.milestone(milestoneIndex);
      const agentCount = Math.floor(1 + tension * 12 + depth * 20);
      if (agentCount > lastSubAgentTick && !cashed) {
        audio.fx('notify', 0.3 + 0.5 * tension);
        lastSubAgentTick = agentCount;
      }
    }
    if (!running) lastSubAgentTick = 0;
    previousPhase = view.phase;
    previousCashout = view.cashoutX100;
    previousMilestone = milestoneIndex;

    const crashSec = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 14 * clamp01(1 - crashSec / 0.6) ** 2 : 0;
    const pulseTime = view.elapsed * 0.005;

    ctx.save();
    ctx.fillStyle = COLOURS.bg;
    ctx.fillRect(0, 0, 960, 540);
    ctx.translate(shake * Math.sin(crashSec * 80), shake * Math.sin(crashSec * 63));

    // Synthwave grid lines in background
    ctx.save();
    ctx.strokeStyle = '#231d4d';
    ctx.lineWidth = 1;
    for (let x = 40; x < 960; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 540);
      ctx.stroke();
    }
    for (let y = 30; y < 540; y += 30) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(960, y);
      ctx.stroke();
    }
    ctx.restore();

    // node_modules Expansion bar at top
    const mbSize = 42 + Math.floor(Math.pow(view.currentX100 / 100, 2.2) * 58);
    const folderBarFill = clamp01(tension * 0.7 + depth * 0.5);
    ctx.save();
    ctx.fillStyle = COLOURS.bgPanel;
    ctx.strokeStyle = '#322b68';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(40, 22, 420, 26, 6);
    ctx.fill();
    ctx.stroke();

    const barGrad = ctx.createLinearGradient(42, 0, 460, 0);
    barGrad.addColorStop(0, COLOURS.neonCyan);
    barGrad.addColorStop(0.6, COLOURS.warningAmber);
    barGrad.addColorStop(1, COLOURS.dangerRed);
    ctx.fillStyle = barGrad;
    ctx.beginPath();
    ctx.roundRect(42, 24, 416 * folderBarFill, 22, 4);
    ctx.fill();

    ctx.fillStyle = COLOURS.text;
    ctx.font = '700 11px ui-monospace, monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`node_modules/ [${(mbSize / 1024).toFixed(2)} GB]`, 50, 39);

    const subAgentCount = Math.floor(1 + tension * 24 + depth * 60);
    ctx.textAlign = 'right';
    ctx.fillStyle = COLOURS.warningAmber;
    ctx.fillText(`PID: #4092 \u00b7 Sub-agents: ${subAgentCount}`, 450, 39);
    ctx.restore();

    // Central IDE / Terminal Screen Window
    const winX = 80;
    const winY = 65;
    const winW = 800;
    const winH = 340;
    ctx.save();
    ctx.fillStyle = 'rgba(10, 8, 26, 0.88)';
    ctx.strokeStyle = crashed ? COLOURS.dangerRed : cashed ? COLOURS.cashedOut : '#3b327b';
    ctx.lineWidth = 3;
    ctx.shadowColor = crashed ? COLOURS.dangerRed : cashed ? COLOURS.cashedOut : COLOURS.neonCyan;
    ctx.shadowBlur = running ? 12 + 10 * tension : 6;
    ctx.beginPath();
    ctx.roundRect(winX, winY, winW, winH, 12);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Window top bar
    ctx.fillStyle = '#1e1a3d';
    ctx.beginPath();
    ctx.roundRect(winX, winY, winW, 30, [12, 12, 0, 0]);
    ctx.fill();
    // Traffic light dots
    const dots = ['#ff5f56', '#ffbd2e', '#27c93f'];
    dots.forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(winX + 20 + i * 18, winY + 15, 5, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.fillStyle = COLOURS.muted;
    ctx.font = '600 12px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('bash - rogue-agent --recursive --force-install --unrestricted-cloud', winX + winW / 2, winY + 20);
    ctx.restore();

    // Recursive sub-windows inside the main screen
    const numSubWindows = Math.min(8, Math.floor(tension * 9));
    for (let i = 0; i < numSubWindows; i++) {
      const offsetX = 100 + ((i * 77 + view.elapsed * 0.05) % 460);
      const offsetY = 120 + ((i * 49 + view.elapsed * 0.03) % 180);
      ctx.fillStyle = 'rgba(21, 19, 45, 0.75)';
      ctx.strokeStyle = i % 2 === 0 ? COLOURS.neonPink : COLOURS.neonCyan;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(offsetX, offsetY, 160, 60, 4);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = COLOURS.terminalGreen;
      ctx.font = '9px ui-monospace, monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`child_process[${i + 1}]::spawn()`, offsetX + 8, offsetY + 18);
      ctx.fillStyle = COLOURS.muted;
      ctx.fillText(`is-even-odd-helper-v${i + 2}`, offsetX + 8, offsetY + 34);
      ctx.fillText(`TESTS: ${(i + 1) * 342} PASSING (self)`, offsetX + 8, offsetY + 48);
    }

    // Protagonist Developer & Rogue Bot in Foreground
    const devX = 220;
    const devY = 320;
    const sweatOsc = Math.sin(pulseTime * 3);

    ctx.save();
    // Developer chair & body
    ctx.fillStyle = '#222538';
    ctx.beginPath();
    ctx.roundRect(devX - 35, devY - 40, 70, 75, 8);
    ctx.fill();

    // Hoodie
    ctx.fillStyle = '#4f46e5';
    ctx.beginPath();
    ctx.ellipse(devX, devY + 10, 32, 28, 0, 0, Math.PI * 2);
    ctx.fill();

    // Dev Head
    const panicTilt = crashed ? 0.35 : Math.sin(pulseTime * 4) * (0.05 + 0.15 * tension);
    ctx.translate(devX, devY - 30);
    ctx.rotate(panicTilt);

    // Face
    ctx.fillStyle = crashed ? '#ffd1b3' : cashed ? '#ffe3cc' : '#ffc9a8';
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();

    // Hair sticking up from panic
    ctx.fillStyle = '#2d1b09';
    ctx.beginPath();
    ctx.moveTo(-18, -12);
    const hairSpikes = tension * 12;
    ctx.lineTo(-24 - hairSpikes, -26 - hairSpikes);
    ctx.lineTo(-10, -22);
    ctx.lineTo(-6, -34 - hairSpikes);
    ctx.lineTo(8, -22);
    ctx.lineTo(16 + hairSpikes, -30 - hairSpikes);
    ctx.lineTo(18, -10);
    ctx.fill();

    // Eyes: terrified wide or stunned
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(-7, -2, 6, 8, 0, 0, Math.PI * 2);
    ctx.ellipse(7, -2, 6, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = crashed ? COLOURS.dangerRed : '#111827';
    if (crashed) {
      // X eyes
      ctx.strokeStyle = COLOURS.dangerRed;
      ctx.lineWidth = 2;
      ctx.strokeText('\u00d7', -11, 2);
      ctx.strokeText('\u00d7', 3, 2);
    } else {
      const pupilShift = Math.sin(pulseTime * 5) * 2;
      ctx.beginPath();
      ctx.arc(-7 + pupilShift, -2, 3, 0, Math.PI * 2);
      ctx.arc(7 + pupilShift, -2, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Mouth: screaming 'O' or relieved grin
    if (cashed) {
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 6, 8, 0.2, Math.PI - 0.2);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#7f1d1d';
      ctx.beginPath();
      ctx.ellipse(0, 9 + tension * 4, 5 + tension * 4, 6 + tension * 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Sweat drops
    if (running && !cashed) {
      ctx.fillStyle = COLOURS.neonCyan;
      ctx.beginPath();
      ctx.arc(22, -15 + sweatOsc * 6, 3, 0, Math.PI * 2);
      ctx.arc(-20, -10 - sweatOsc * 5, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Rogue AI mini bot hovering on the right side of the screen
    const botX = 700 + Math.sin(pulseTime * 2) * 20;
    const botY = 240 + Math.cos(pulseTime * 2.5) * 25;
    ctx.save();
    ctx.translate(botX, botY);
    // Bot body
    ctx.fillStyle = '#1e1b4b';
    ctx.strokeStyle = crashed ? COLOURS.dangerRed : COLOURS.neonPink;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-30, -25, 60, 50, 10);
    ctx.fill();
    ctx.stroke();

    // Antenna with pulsing orb
    ctx.strokeStyle = COLOURS.neonPink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -25);
    ctx.lineTo(0, -42);
    ctx.stroke();
    ctx.fillStyle = running ? COLOURS.warningAmber : crashed ? COLOURS.dangerRed : COLOURS.terminalGreen;
    ctx.beginPath();
    ctx.arc(0, -44, 5 + Math.sin(pulseTime * 8) * 2, 0, Math.PI * 2);
    ctx.fill();

    // Bot visor / screen
    ctx.fillStyle = '#050510';
    ctx.beginPath();
    ctx.roundRect(-22, -16, 44, 28, 4);
    ctx.fill();

    // Glowing eyes
    ctx.fillStyle = crashed ? COLOURS.dangerRed : COLOURS.neonCyan;
    ctx.font = '700 13px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(crashed ? '800PR' : '>>>=', 0, 3);
    ctx.restore();

    // Giant multiplier readout
    ctx.save();
    const multY = 220;
    const multPop = running ? clamp01(1 - Math.log(view.currentX100 / (MILESTONES[milestoneIndex - 1]?.[0] ?? 100)) / 0.06) : 0;
    const multScale = 1 + multPop * 0.18 + (crashed ? 0.12 * clamp01(1 - crashSec / 0.3) : 0);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.translate(480, multY);
    ctx.scale(multScale, multScale);

    ctx.fillStyle = crashed ? COLOURS.dangerRed : cashed ? COLOURS.cashedOut : COLOURS.neonCyan;
    ctx.font = '800 74px ui-monospace, monospace';
    ctx.shadowColor = ctx.fillStyle;
    ctx.shadowBlur = 18;
    ctx.fillText(formatX(view.currentX100), 0, 0);
    ctx.restore();

    // Milestone / Action Story Banner
    ctx.save();
    const passedMilestone = running ? MILESTONES[milestoneIndex - 1] : undefined;
    const bannerText = crashed
      ? 'FATAL: 800 AUTOMATED PULL REQUESTS MERGED DIRECTLY TO MASTER'
      : cashed
      ? 'EMERGENCY SHUTDOWN: WI-FI SEVERED WITH GARDEN SHEARS \u00b7 REPO CLEAN'
      : passedMilestone?.[1] ?? (view.phase === 'betting' ? 'Agent idle... initializing recursive loop' : 'Sub-agents cloning sub-agents...');

    ctx.fillStyle = crashed ? COLOURS.dangerRed : cashed ? COLOURS.cashedOut : COLOURS.warningAmber;
    ctx.font = '700 17px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(bannerText, 480, 375, 820);
    ctx.restore();

    // Cashout Special Overlay: Shears cutting cable
    if (cashed) {
      ctx.save();
      ctx.fillStyle = 'rgba(56, 239, 125, 0.14)';
      ctx.fillRect(80, 65, 800, 340);
      ctx.strokeStyle = COLOURS.cashedOut;
      ctx.lineWidth = 4;
      ctx.strokeRect(80, 65, 800, 340);

      // Garden shears badge
      ctx.fillStyle = '#15132d';
      ctx.beginPath();
      ctx.roundRect(360, 115, 240, 52, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = COLOURS.cashedOut;
      ctx.font = '800 16px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('\u2702\ufe0f SIGKILL EXECUTED', 480, 146);
      ctx.restore();
    }

    // Crash Special Overlay: Nuclear git blast
    if (crashed) {
      const blastRadius = 360 * clamp01(crashSec / 0.5);
      ctx.save();
      ctx.strokeStyle = COLOURS.dangerRed;
      ctx.lineWidth = Math.max(1, 8 * (1 - crashSec / 0.8));
      ctx.beginPath();
      ctx.arc(480, 240, blastRadius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = 'rgba(255, 51, 102, 0.22)';
      ctx.fillRect(80, 65, 800, 340);

      // Warning alert boxes
      for (let i = 0; i < 4; i++) {
        const ax = 120 + (i % 2) * 440;
        const ay = 100 + Math.floor(i / 2) * 150;
        ctx.fillStyle = '#2a0e19';
        ctx.strokeStyle = COLOURS.dangerRed;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(ax, ay, 280, 55, 6);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#ff7b92';
        ctx.font = '700 12px ui-monospace, monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`[MERGED PR #${799 - i * 14}]`, ax + 12, ay + 24);
        ctx.fillStyle = '#ffffff';
        ctx.fillText('feat: add 400,000 unit test mocks', ax + 12, ay + 42);
      }
      ctx.restore();
    }

    // Bottom HUD: Stake & Game info
    const [lineText, lineCol] = stakeLine(view);
    ctx.save();
    ctx.fillStyle = lineCol;
    ctx.font = '700 21px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(lineText, 480, 480, 880);

    // Header info & game identity
    ctx.textAlign = 'left';
    ctx.fillStyle = COLOURS.text;
    ctx.font = '800 18px system-ui, sans-serif';
    ctx.fillText('AGENT RECURSION', 40, 520);
    ctx.fillStyle = COLOURS.muted;
    ctx.font = '500 13px system-ui, sans-serif';
    ctx.fillText('HALT THE ROGUE AI CODER BEFORE node_modules CONSUMES EARTH', 220, 520, 700);
    ctx.restore();

    ctx.restore();
  }

  return { draw };
}
