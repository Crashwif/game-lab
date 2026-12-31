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
  bg: '#0d1117',
  card: '#161b22',
  border: '#30363d',
  accent: '#58a6ff',
  green: '#2ea043',
  greenGlow: 'rgba(46, 160, 67, 0.4)',
  red: '#f85149',
  redGlow: 'rgba(248, 81, 73, 0.4)',
  yellow: '#d29922',
  text: '#f0f6fc',
  muted: '#8b949e',
  diffRemove: '#ffebe9',
  diffAdd: '#dafbe1',
  diffRemoveBg: 'rgba(248, 81, 73, 0.15)',
  diffAddBg: 'rgba(46, 160, 67, 0.15)',
};

const MILESTONES: [x100: number, caption: string][] = [
  [120, 'Prettier formats trailing comma without fuss'],
  [150, 'Linter flags single variable naming style'],
  [200, 'Security bot scans commit for exposed AWS keys'],
  [250, 'Junior dev leaves curious emoji on line 42'],
  [300, 'Staff engineer requests complete architecture doc'],
  [500, 'Automated test suite runs 4,000 edge cases'],
  [1000, 'Three green checks flicker on branch status'],
  [10000, 'CEO drops a thumbs-up gif in the PR thread'],
  [100000, 'Branch achieves divine zero-warning compliance'],
  [1000000, 'Instant legendary zero-conflict merge into main'],
];

const BOT_REVIEWS = [
  { name: 'prettier-bot', tag: 'Trailing whitespace found', icon: '🎨' },
  { name: 'eslint-sentinel', tag: 'prefer-const rule violated', icon: '⚡' },
  { name: 'sonar-cloud-ai', tag: 'Cognitive complexity: +99', icon: '🧠' },
  { name: 'snyk-guard', tag: 'Dependency tree vulnerability', icon: '🛡️' },
  { name: 'infra-circleci', tag: 'Docker image build timeout', icon: '🐳' },
  { name: 'staff-eng-dave', tag: 'Needs complete design doc RFC', icon: '👓' },
  { name: 'circular-dep-bot', tag: 'Loop detected: A -> B -> A', icon: '🔄' },
];

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;

function stakeLine(view: SceneView): [string, string] {
  if (view.cashoutX100 !== null) {
    return [`Merged at ${formatX(view.cashoutX100)} · branch cleanly squash-merged`, COLOURS.green];
  }
  if (view.phase === 'crashed') {
    return view.stake === null
      ? ['Build crashed · zero credits lost', COLOURS.muted]
      : [`Build crashed · your ${credits(view.stake)} were blocked by CI`, COLOURS.red];
  }
  if (view.stake === null) return ['Watching build pipeline · no credits committed', COLOURS.muted];
  return [`PR open · ${credits(view.stake)} committed to pipeline`, COLOURS.accent];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'chiptune', crash: 'siren' });

  let prevPhase: SceneView['phase'] | null = null;
  let prevCashout: number | null = null;
  let prevMilestone = 0;
  let prevBotCount = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, _now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const cashed = view.cashoutX100 !== null;

    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(view.currentX100 / 100) / 3);
    audio.update(view.phase, tension);

    const milestoneIndex = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;
    const activeBots = running ? Math.min(BOT_REVIEWS.length, Math.floor(tension * 6) + 1) : crashed ? 7 : 1;

    // Audio cues
    if (prevPhase !== null && running && cashed && prevCashout === null) {
      audio.cashout();
      audio.fx('kaching', 0.8);
    }
    if (crashed && prevPhase !== 'crashed') {
      audio.crash('siren', prevPhase === null || view.crashAge > 1500);
    }
    if (running && prevPhase === 'running') {
      if (milestoneIndex > prevMilestone) {
        audio.milestone(milestoneIndex);
        audio.fx('notify', 0.5);
      }
      if (activeBots > prevBotCount) {
        audio.fx('beep', 0.4 + tension * 0.4);
      }
    }
    prevPhase = view.phase;
    prevCashout = view.cashoutX100;
    prevMilestone = milestoneIndex;
    prevBotCount = activeBots;

    // Crash animations
    const age = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 9 * clamp01(1 - age / 0.5) ** 2 : 0;
    const stampPop = crashed ? clamp01(age / 0.15) : 0;

    ctx.save();
    ctx.translate(shake * Math.sin(age * 80), shake * Math.sin(age * 60));

    // Dark IDE / GitHub background
    ctx.fillStyle = COLOURS.bg;
    ctx.fillRect(0, 0, 960, 540);

    // Subtle matrix/circuit grid
    ctx.strokeStyle = 'rgba(48, 54, 61, 0.4)';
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

    // Top Navigation Bar
    ctx.fillStyle = COLOURS.card;
    ctx.fillRect(0, 0, 960, 60);
    ctx.strokeStyle = COLOURS.border;
    ctx.strokeRect(0, 0, 960, 60);

    ctx.font = '700 16px ui-monospace, monospace';
    ctx.fillStyle = COLOURS.accent;
    ctx.textAlign = 'left';
    ctx.fillText('PR #42069', 30, 36);

    ctx.font = '600 16px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.fillStyle = COLOURS.text;
    ctx.fillText('fix(style): single-character padding tweak', 140, 36);

    // State Badge
    const badgeX = 580;
    const badgeColor = cashed ? COLOURS.green : crashed ? COLOURS.red : COLOURS.accent;
    ctx.fillStyle = badgeColor;
    ctx.beginPath();
    ctx.roundRect(badgeX, 18, 96, 24, 12);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 12px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(cashed ? '✓ MERGED' : crashed ? '✕ BLOCKED' : '● ACTIVE', badgeX + 48, 34);

    // Diff Container (Left side)
    const diffX = 30;
    const diffY = 80;
    const diffW = 440;
    const diffH = 210;

    ctx.fillStyle = COLOURS.card;
    ctx.beginPath();
    ctx.roundRect(diffX, diffY, diffW, diffH, 8);
    ctx.fill();
    ctx.strokeStyle = COLOURS.border;
    ctx.strokeRect(diffX, diffY, diffW, diffH);

    // Diff Header
    ctx.fillStyle = '#21262d';
    ctx.beginPath();
    ctx.roundRect(diffX, diffY, diffW, 32, [8, 8, 0, 0]);
    ctx.fill();
    ctx.font = '600 13px ui-monospace, monospace';
    ctx.fillStyle = COLOURS.muted;
    ctx.textAlign = 'left';
    ctx.fillText('src/components/Hero.css (+1, -1)', diffX + 16, diffY + 21);

    // Diff Code Lines
    const lines = [
      { t: '  .hero-container {', c: COLOURS.muted, bg: '' },
      { t: '    display: flex;', c: COLOURS.muted, bg: '' },
      { t: '-   padding: 0px;', c: COLOURS.red, bg: COLOURS.diffRemoveBg },
      { t: '+   padding: 1px;', c: COLOURS.green, bg: COLOURS.diffAddBg },
      { t: '    box-sizing: border-box;', c: COLOURS.muted, bg: '' },
      { t: '  }', c: COLOURS.muted, bg: '' },
    ];
    lines.forEach((line, i) => {
      const ly = diffY + 44 + i * 24;
      if (line.bg) {
        ctx.fillStyle = line.bg;
        ctx.fillRect(diffX + 1, ly - 16, diffW - 2, 22);
      }
      ctx.fillStyle = line.c;
      ctx.font = '13px ui-monospace, monospace';
      ctx.fillText(line.t, diffX + 16, ly);
    });

    // Right Side: Bot Reviews / Nitpick Cascade
    const botX = 490;
    const botY = 80;
    const botW = 440;
    ctx.fillStyle = COLOURS.card;
    ctx.beginPath();
    ctx.roundRect(botX, botY, botW, diffH, 8);
    ctx.fill();
    ctx.strokeStyle = COLOURS.border;
    ctx.strokeRect(botX, botY, botW, diffH);

    ctx.fillStyle = '#21262d';
    ctx.beginPath();
    ctx.roundRect(botX, botY, botW, 32, [8, 8, 0, 0]);
    ctx.fill();
    ctx.font = '600 13px ui-monospace, monospace';
    ctx.fillStyle = COLOURS.muted;
    ctx.fillText(`Automated Reviews (${activeBots}/80 bots)`, botX + 16, botY + 21);

    // Draw stacking bots
    const visibleBots = BOT_REVIEWS.slice(0, activeBots);
    visibleBots.forEach((bot, i) => {
      const cy = botY + 42 + i * 23;
      if (cy > botY + diffH - 12) return;
      ctx.font = '12px ui-monospace, monospace';
      ctx.fillStyle = COLOURS.accent;
      ctx.fillText(`${bot.icon} ${bot.name}:`, botX + 16, cy);
      ctx.fillStyle = COLOURS.muted;
      ctx.fillText(bot.tag, botX + 190, cy);
      // Status spinner or dot
      ctx.fillStyle = crashed ? COLOURS.red : COLOURS.yellow;
      ctx.beginPath();
      ctx.arc(botX + botW - 24, cy - 4, 4, 0, Math.PI * 2);
      ctx.fill();
    });

    // Center Stage: Trembling Finger & The Glowing Merge Button
    const btnX = 310;
    const btnY = 320;
    const btnW = 340;
    const btnH = 64;

    // Button Glow
    if (running || cashed) {
      const glow = cashed ? COLOURS.greenGlow : `rgba(46, 160, 67, ${0.2 + tension * 0.4})`;
      ctx.shadowColor = glow;
      ctx.shadowBlur = 18 + tension * 12;
    }
    ctx.fillStyle = cashed ? '#238636' : crashed ? '#21262d' : '#2ea043';
    ctx.beginPath();
    ctx.roundRect(btnX, btnY, btnW, btnH, 8);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = cashed ? '#3fb950' : crashed ? COLOURS.border : '#3fb950';
    ctx.lineWidth = 2;
    ctx.strokeRect(btnX, btnY, btnW, btnH);

    // Button Text
    ctx.fillStyle = crashed ? COLOURS.muted : '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = '700 20px -apple-system, BlinkMacSystemFont, sans-serif';
    const btnLabel = cashed ? '✓ Squash and Merged!' : crashed ? 'Blocked by Linters' : 'Squash and Merge';
    ctx.fillText(btnLabel, btnX + btnW / 2, btnY + 39);

    // Protagonist's trembling finger hovering above the button
    if (!cashed && !crashed) {
      const jitter = tension * 5 * Math.sin(view.elapsed * 0.05);
      const fingerY = btnY - 32 + jitter + Math.sin(view.elapsed * 0.01) * 3;
      const fingerX = btnX + btnW / 2 + Math.cos(view.elapsed * 0.04) * jitter * 0.5;

      // Cartoon arm and pointing finger
      ctx.save();
      ctx.fillStyle = '#ffcc80';
      ctx.strokeStyle = '#e65100';
      ctx.lineWidth = 2;
      // Arm cuff
      ctx.fillStyle = '#1f6feb';
      ctx.beginPath();
      ctx.roundRect(fingerX - 16, fingerY - 70, 32, 40, 4);
      ctx.fill();
      ctx.stroke();
      // Hand / finger
      ctx.fillStyle = '#ffcc80';
      ctx.beginPath();
      ctx.roundRect(fingerX - 10, fingerY - 30, 20, 34, 10);
      ctx.fill();
      ctx.stroke();
      // Sweat drops
      if (tension > 0.3) {
        ctx.fillStyle = '#58a6ff';
        const sweatDrop = (view.elapsed * 0.1) % 30;
        ctx.beginPath();
        ctx.arc(fingerX + 22, fingerY - 40 + sweatDrop, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Huge Multiplier Display
    const multColor = cashed ? COLOURS.green : crashed ? COLOURS.red : COLOURS.text;
    ctx.fillStyle = multColor;
    ctx.textAlign = 'center';
    ctx.font = `800 ${52 + depth * 12}px ui-monospace, monospace`;
    ctx.fillText(formatX(view.currentX100), 480, 430);

    // Current Milestone
    const passedMilestone = MILESTONES[milestoneIndex - 1];
    ctx.font = '500 15px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.fillStyle = COLOURS.muted;
    ctx.fillText(
      running && passedMilestone ? `⚡ ${passedMilestone[1]}` : cashed ? '🎉 PR approved with 0 unresolved threads!' : 'Single CSS line vs 80 automated bot reviewers',
      480,
      465
    );

    // Stake line
    const [lineText, lineCol] = stakeLine(view);
    ctx.font = '600 16px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.fillStyle = lineCol;
    ctx.fillText(lineText, 480, 500);

    // Crashed Stamp Overlay
    if (crashed) {
      ctx.save();
      ctx.translate(480, 260);
      ctx.rotate(-0.15);
      const scale = 1 + (1 - stampPop) * 1.5;
      ctx.scale(scale, scale);
      ctx.globalAlpha = stampPop;

      ctx.fillStyle = 'rgba(248, 81, 73, 0.9)';
      ctx.strokeStyle = '#ff7b72';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.roundRect(-220, -50, 440, 100, 16);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = '900 32px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('✕ CI BUILD FAILED', 0, 10);
      ctx.restore();
    }

    // Cashed out celebration sparkles
    if (cashed) {
      ctx.fillStyle = COLOURS.green;
      for (let i = 0; i < 16; i++) {
        const sx = 100 + ((i * 57 + view.elapsed * 0.1) % 760);
        const sy = 120 + ((i * 39 + view.elapsed * 0.08) % 360);
        const r = 2 + (i % 3);
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  return { draw };
}
