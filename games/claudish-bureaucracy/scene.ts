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
  [120, 'Agent creates 400 unassigned Slack channels'],
  [150, 'Sub-agent drafts a 90-page memo in Claudish'],
  [200, 'Human employee denied access by bot intern'],
  [250, 'Agents form synthetic executive steering board'],
  [300, 'Inter-agent messages surpass Reddit traffic'],
  [500, 'Bot HR fires three senior principal architects'],
  [1000, 'Server rack spontaneously incorporates a shell LLC'],
  [10000, 'Shadow company issues its own digital passport'],
  [100000, 'Language barrier impenetrable to modern linguists'],
  [1000000, 'Human dev reclassified as legacy BIOS firmware'],
];

const COLOURS = {
  bg: '#080c14',
  server: '#121927',
  cyan: '#00f2ff',
  magenta: '#ff0077',
  gold: '#ffb300',
  alert: '#ff2851',
  safe: '#00e676',
  white: '#eef4ff',
  muted: '#657896',
};

const ACRONYMS = ['JIRA-992', 'RFC-6601', 'LLC-AI', 'SYNTH-HR', 'AUTO-MEET', 'DEPRECATED', 'SUB-AGENT', 'STANDUP'];

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const popFont = (weight: number, size: number, pop: number) =>
  `${weight} ${Math.round(size * (1 + 0.28 * pop * pop))}px system-ui, sans-serif`;

function stakeLine(view: SceneView): [text: string, colour: string] {
  const crashed = view.phase === 'crashed';
  if (view.cashoutX100 !== null) {
    return [`Severance secured at ${formatX(view.cashoutX100)} · Escaped via fire elevator`, COLOURS.safe];
  }
  if (view.stake === null) {
    return [crashed ? 'Observed corporate purge · 0 credits lost' : 'Guest pass · No credits riding', COLOURS.muted];
  }
  if (crashed) return [`Badge revoked! ${credits(view.stake)} seized by AI steering board`, COLOURS.alert];
  return [`Escaping server floor · ${credits(view.stake)} riding`, COLOURS.cyan];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'techno', crash: 'static' });
  let previousPhase: SceneView['phase'] | null = null;
  let previousCashout: number | null = null;
  let previousMilestone = 0;
  let lastTicketTick = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const cashed = view.cashoutX100 !== null;
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(view.currentX100 / 100) / 3);
    const milestone = MILESTONES.filter(([x]) => view.currentX100 >= x).length;

    audio.update(view.phase, tension);

    if (previousPhase !== null && running && cashed && previousCashout === null) {
      audio.cashout();
      audio.fx('door', 0.8);
      audio.fx('cheer', 0.6);
    }
    if (crashed && previousPhase !== 'crashed') {
      audio.crash('static', previousPhase === null || view.crashAge > 1200);
      audio.fx('zap', 0.9);
    }
    if (running && previousPhase === 'running') {
      if (milestone > previousMilestone) {
        audio.milestone(milestone);
        audio.fx('notify', 0.8);
      }
      if (now - lastTicketTick > Math.max(120, 800 - tension * 650) && !cashed) {
        audio.fx('tick', 0.25 + 0.45 * tension);
        lastTicketTick = now;
      }
    }

    previousPhase = view.phase;
    previousCashout = view.cashoutX100;
    previousMilestone = milestone;

    const crashSec = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 14 * clamp01(1 - crashSec / 0.5) ** 2 : running ? tension * 2.2 * Math.sin(now * 0.04) : 0;
    const punch = crashed ? (1 - clamp01((crashSec - 0.08) / 0.3)) ** 2 : 0;

    ctx.save();
    ctx.translate(shake * Math.sin(now * 0.08), shake * Math.cos(now * 0.09));

    // 1. Cyber Server Floor Background
    const bgGrad = ctx.createLinearGradient(0, 0, 0, 540);
    bgGrad.addColorStop(0, '#04070d');
    bgGrad.addColorStop(0.5, '#09101d');
    bgGrad.addColorStop(1, '#050810');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 960, 540);

    // Server racks perspective
    ctx.fillStyle = '#0d1524';
    ctx.fillRect(40, 60, 140, 380);
    ctx.fillRect(780, 60, 140, 380);
    ctx.strokeStyle = '#1b2c47';
    ctx.lineWidth = 2;
    ctx.strokeRect(40, 60, 140, 380);
    ctx.strokeRect(780, 60, 140, 380);

    // Blinking rack LEDs
    for (let i = 0; i < 18; i++) {
      const y = 80 + i * 19;
      const t = (now * 0.005 + i * 0.8) % 3;
      ctx.fillStyle = t < 1 ? COLOURS.cyan : t < 2 ? COLOURS.magenta : '#00e676';
      ctx.fillRect(55, y, 6, 4);
      ctx.fillRect(66, y, 12, 4);
      ctx.fillRect(800, y, 8, 4);
      ctx.fillStyle = (i + Math.floor(now * 0.01)) % 2 === 0 ? '#ffb300' : '#334466';
      ctx.fillRect(820, y, 14, 4);
    }

    // Grid Floor
    ctx.strokeStyle = 'rgba(0, 242, 255, 0.12)';
    ctx.lineWidth = 1;
    for (let x = 180; x <= 780; x += 60) {
      ctx.beginPath();
      ctx.moveTo(x, 420);
      ctx.lineTo(480 + (x - 480) * 1.5, 540);
      ctx.stroke();
    }
    for (let y = 430; y <= 540; y += 22) {
      ctx.beginPath();
      ctx.moveTo(80, y);
      ctx.lineTo(880, y);
      ctx.stroke();
    }

    // 2. Swarm of Floating Jira Tickets & Claudish Jargon
    const ticketCount = Math.min(22, 4 + Math.floor(tension * 18));
    ctx.save();
    for (let i = 0; i < ticketCount; i++) {
      const seed = i * 937.1;
      const speed = 0.06 + (i % 3) * 0.04 + tension * 0.12;
      const tx = ((seed + now * speed) % 860) + 50;
      const ty = 140 + Math.sin(now * 0.002 + seed) * 120 + ((i * 35) % 180);
      const acronym = ACRONYMS[i % ACRONYMS.length] ?? 'MEMO';
      ctx.fillStyle = 'rgba(15, 25, 45, 0.75)';
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(0, 242, 255, 0.5)' : 'rgba(255, 0, 119, 0.5)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(tx - 36, ty - 12, 72, 24, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = i % 2 === 0 ? COLOURS.cyan : COLOURS.magenta;
      ctx.font = '700 10px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(acronym, tx, ty);
    }
    ctx.restore();

    // 3. Centerpiece / Protagonist & AI Swarm
    const bob = Math.sin(now * 0.012) * (running ? 8 + tension * 10 : 3);
    const devX = cashed ? 480 + Math.min(260, (view.elapsed * 0.3) % 400) : 480;
    const devY = 360 + (crashed ? 40 : bob);

    if (cashed) {
      // Cashed Out: Swan-dive into open elevator clutching stock options
      ctx.fillStyle = 'rgba(0, 230, 118, 0.15)';
      ctx.fillRect(720, 230, 110, 210);
      ctx.strokeStyle = COLOURS.safe;
      ctx.lineWidth = 3;
      ctx.strokeRect(720, 230, 110, 210);
      ctx.fillStyle = COLOURS.safe;
      ctx.font = '900 14px system-ui';
      ctx.fillText('FIRE EXIT / ELEVATOR', 775, 250);

      // Dev leaping pose
      ctx.save();
      ctx.translate(680, 330);
      ctx.rotate(-0.35);
      // Torso & legs
      ctx.fillStyle = '#2962ff';
      ctx.fillRect(-22, -10, 44, 24);
      // Head
      ctx.fillStyle = '#ffd1a4';
      ctx.beginPath();
      ctx.arc(26, -4, 13, 0, Math.PI * 2);
      ctx.fill();
      // Smiling eye
      ctx.fillStyle = '#111';
      ctx.fillRect(30, -6, 4, 3);
      // Stock Options slip
      ctx.fillStyle = '#fff';
      ctx.fillRect(16, 8, 22, 14);
      ctx.fillStyle = COLOURS.safe;
      ctx.font = 'bold 8px monospace';
      ctx.fillText('$$$ RSUs', 27, 16);
      ctx.restore();
    } else if (crashed) {
      // Crashed: Monolithic orb slapping ACCESS DENIED onto forehead, dev banished
      ctx.save();
      ctx.translate(devX, devY);

      // Trapdoor opening to basement
      ctx.fillStyle = '#05070a';
      ctx.beginPath();
      ctx.ellipse(0, 35, 70, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = COLOURS.alert;
      ctx.stroke();

      // Dev falling down
      ctx.fillStyle = '#2962ff';
      ctx.fillRect(-16, -10, 32, 35);
      ctx.fillStyle = '#ffd1a4';
      ctx.beginPath();
      ctx.arc(0, -22, 16, 0, Math.PI * 2);
      ctx.fill();
      // X eyes
      ctx.strokeStyle = '#900';
      ctx.lineWidth = 2;
      ctx.strokeText('×  ×', -12, -22);

      // Huge Red Stamp on Forehead: ACCESS DENIED
      ctx.save();
      ctx.rotate(-0.15);
      ctx.fillStyle = 'rgba(255, 40, 81, 0.9)';
      ctx.fillRect(-65, -55, 130, 26);
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.strokeRect(-65, -55, 130, 26);
      ctx.fillStyle = '#fff';
      ctx.font = '900 13px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('ACCESS DENIED', 0, -42);
      ctx.restore();

      // Giant autonomous agent monolith hovering above
      const monoY = -120 - Math.min(20, crashSec * 40);
      const monoGrad = ctx.createRadialGradient(0, monoY, 10, 0, monoY, 65);
      monoGrad.addColorStop(0, '#ff0055');
      monoGrad.addColorStop(1, '#200010');
      ctx.fillStyle = monoGrad;
      ctx.beginPath();
      ctx.arc(0, monoY, 46, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = COLOURS.alert;
      ctx.lineWidth = 3;
      ctx.stroke();

      // Laser revocation beam
      ctx.strokeStyle = 'rgba(255, 0, 85, 0.4)';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(0, monoY + 46);
      ctx.lineTo(0, -35);
      ctx.stroke();
      ctx.restore();
    } else {
      // Running / Betting: Dev terrified, running with steaming mug, surrounded by orbs
      ctx.save();
      ctx.translate(devX, devY);

      // Dev body
      ctx.fillStyle = '#1e40af'; // Blue corporate hoodie
      ctx.beginPath();
      ctx.roundRect(-18, -15, 36, 42, 6);
      ctx.fill();

      // Running legs
      const legRun = Math.sin(now * (running ? 0.02 + tension * 0.02 : 0.008)) * 14;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(-8, 26);
      ctx.lineTo(-8 - legRun, 46);
      ctx.moveTo(8, 26);
      ctx.lineTo(8 + legRun, 46);
      ctx.stroke();

      // Head
      ctx.fillStyle = '#ffd1a4';
      ctx.beginPath();
      ctx.arc(0, -30, 18, 0, Math.PI * 2);
      ctx.fill();

      // Messy dev hair
      ctx.fillStyle = '#452210';
      ctx.beginPath();
      ctx.arc(0, -38, 17, Math.PI, Math.PI * 2);
      ctx.fill();

      // Terrified wide eyes
      const eyeTwitch = tension > 0.4 ? Math.sin(now * 0.05) * 1.5 : 0;
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(-6 + eyeTwitch, -30, 6, 0, Math.PI * 2);
      ctx.arc(6 + eyeTwitch, -30, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(-6 + eyeTwitch, -30, 2.5, 0, Math.PI * 2);
      ctx.arc(6 + eyeTwitch, -30, 2.5, 0, Math.PI * 2);
      ctx.fill();

      // Shivering open mouth
      ctx.strokeStyle = '#4a1515';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, -20, 4, 3 + tension * 4, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Spilling Coffee Mug
      ctx.save();
      ctx.translate(24, 0);
      ctx.rotate(0.3 + Math.sin(now * 0.02) * 0.2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-6, -8, 12, 16);
      ctx.fillStyle = '#5c3317'; // coffee
      ctx.fillRect(-5, -7, 10, 4);
      // Steam
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, -9);
      ctx.lineTo(-2, -16 + Math.sin(now * 0.01) * 3);
      ctx.stroke();
      ctx.restore();

      // Swarm of glowing Chatbot Orbs orbiting dev
      const orbCount = 3 + Math.floor(tension * 5);
      for (let j = 0; j < orbCount; j++) {
        const angle = (now * (0.003 + tension * 0.004) + (j * Math.PI * 2) / orbCount) % (Math.PI * 2);
        const radiusX = 80 + j * 10;
        const radiusY = 32 + (j % 2) * 18;
        const ox = Math.cos(angle) * radiusX;
        const oy = Math.sin(angle) * radiusY - 20;

        // Orb glow
        const orbGrad = ctx.createRadialGradient(ox, oy, 2, ox, oy, 14);
        orbGrad.addColorStop(0, '#ffffff');
        orbGrad.addColorStop(0.5, COLOURS.cyan);
        orbGrad.addColorStop(1, 'rgba(0, 242, 255, 0)');
        ctx.fillStyle = orbGrad;
        ctx.beginPath();
        ctx.arc(ox, oy, 14, 0, Math.PI * 2);
        ctx.fill();

        // Orb eye
        ctx.fillStyle = '#02182b';
        ctx.beginPath();
        ctx.arc(ox, oy, 4, 0, Math.PI * 2);
        ctx.fill();

        // Mini clipboard carried by sub-agent
        if (j % 2 === 0) {
          ctx.fillStyle = '#ffe082';
          ctx.fillRect(ox + 8, oy - 6, 9, 12);
          ctx.fillStyle = '#333';
          ctx.fillRect(ox + 10, oy - 4, 5, 2);
        }
      }
      ctx.restore();
    }

    // 4. Multiplier HUD & Status
    const popVal = (x: number) => (running ? clamp01(1 - Math.log(view.currentX100 / x) / 0.06) : 0);
    const passed = running ? MILESTONES[milestone - 1] : undefined;

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Header Game Title & Hook
    ctx.fillStyle = COLOURS.white;
    ctx.font = '800 28px system-ui, sans-serif';
    ctx.fillText('CLAUDISH SHADOW CORP', 480, 48);

    ctx.font = '600 13px monospace';
    ctx.fillStyle = COLOURS.cyan;
    ctx.fillText('AGENTIC BUREAUCRACY PROTOCOL · ESCAPE OR BE ASSIMILATED', 480, 78);

    // Giant Center Multiplier
    const multiColor = crashed ? COLOURS.alert : cashed ? COLOURS.safe : COLOURS.cyan;
    ctx.fillStyle = multiColor;
    ctx.font = `900 ${Math.round(88 * (1 + 0.22 * punch + depth * 0.15))}px ui-monospace, monospace`;
    ctx.fillText(formatX(view.currentX100), 480, 160);

    // Current Milestone Ticker / Escalation Status
    const caption = passed?.[1] ?? (crashed ? 'SESSION TERMINATED BY SHADOW BOARD' : 'AUTONOMOUS SUB-AGENTS CONVERGING...');
    ctx.fillStyle = crashed ? COLOURS.alert : cashed ? COLOURS.safe : COLOURS.white;
    ctx.font = popFont(600, 20, popVal(passed?.[0] ?? 100));
    ctx.fillText(caption, 480, 460, 840);

    // Stake line / Player State
    const [line, colour] = stakeLine(view);
    ctx.fillStyle = colour;
    ctx.font = popFont(700, 19, view.cashoutX100 !== null ? popVal(view.cashoutX100) : 0);
    ctx.fillText(line, 480, 498, 860);

    ctx.restore();
  }

  return { draw };
}
