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
  gridBg: '#0f172a',
  gridBorder: '#1e293b',
  rackBody: '#1e2638',
  rackHighlight: '#38bdf8',
  screenNeon: '#22c55e',
  accent: '#38bdf8',
  gold: '#fbbf24',
  alert: '#f43f5e',
  text: '#f8fafc',
  muted: '#64748b',
  tetrisCyan: '#06b6d4',
  tetrisPurple: '#a855f7',
  tetrisOrange: '#f97316',
  tetrisRed: '#ef4444',
  tetrisGreen: '#10b981',
};

const MILESTONES: [x100: number, caption: string][] = [
  [120, 'Hacker script connects to port 8080 innocently'],
  [150, 'Server prompts bot to clear one line to proceed'],
  [200, 'Bot burns 20,000 tokens trying to rotate an L'],
  [250, 'Impossible S-blocks begin raining at 900 BPM'],
  [300, 'Autonomous agent begins hallucinating valid rows'],
  [500, 'OpenAI API bill hits five figures in real-time'],
  [1000, 'Agent harness catches fire from desperate inputs'],
  [10000, '100 rogue LLMs trapped in block placement loop'],
  [100000, 'Entire botnet dedicated to clearing level 99'],
  [1000000, 'Server absorbs all global compute into one line'],
];

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function stakeLine(view: SceneView): [string, string] {
  const crashed = view.phase === 'crashed';
  if (view.cashoutX100 !== null) {
    return [`ROOT PASS SNATCHED at ${formatX(view.cashoutX100)} · Credit briefcase secured!`, COLOURS.screenNeon];
  }
  if (view.stake === null) {
    return [crashed ? 'Botnet crashed into recursion · Spectating' : 'Honeypot armed · Watching rogue bots spin', COLOURS.muted];
  }
  if (crashed) {
    return [`504 Gateway blast vaporized ${credits(view.stake)}`, COLOURS.alert];
  }
  return [`Baiting LLM botnets with ${credits(view.stake)}`, COLOURS.accent];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'chiptune', crash: 'static' });

  let previousPhase: SceneView['phase'] | null = null;
  let previousCashout: number | null = null;
  let previousMilestone = 0;
  let lastTickStep = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const cashed = view.cashoutX100 !== null;
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(view.currentX100 / 100) / 3);

    audio.update(view.phase, tension);

    const milestone = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;
    if (previousPhase !== null && running && cashed && previousCashout === null) {
      audio.cashout();
      audio.fx('kaching', 0.9);
    }
    if (crashed && previousPhase !== 'crashed') {
      audio.crash('static', previousPhase === null || view.crashAge > 1500);
      audio.fx('zap', 0.8);
    }
    if (running && previousPhase === 'running') {
      if (milestone > previousMilestone) {
        audio.milestone(milestone);
        audio.fx('beep', 0.6);
      }
      const tickStep = Math.floor(view.elapsed / Math.max(60, 280 - tension * 200));
      if (tickStep > lastTickStep && !cashed) {
        audio.fx('ratchet', 0.25 + 0.5 * tension);
        lastTickStep = tickStep;
      }
    }

    previousPhase = view.phase;
    previousCashout = view.cashoutX100;
    previousMilestone = milestone;

    const crashAgeSec = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? Math.max(0, 18 * Math.exp(-crashAgeSec * 3.5)) : 0;
    const sx = shake * Math.sin(now * 0.08);
    const sy = shake * Math.cos(now * 0.09);

    ctx.save();
    ctx.translate(sx, sy);

    // Dark cyberspace background with retro digital scanline grid
    ctx.fillStyle = COLOURS.bg;
    ctx.fillRect(0, 0, 960, 540);

    // Perspective wireframe grid
    ctx.strokeStyle = '#1e293b55';
    ctx.lineWidth = 1;
    for (let x = 0; x <= 960; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 540);
      ctx.stroke();
    }
    const scanOffset = (now * 0.04) % 24;
    for (let y = scanOffset; y < 540; y += 24) {
      ctx.strokeStyle = '#0f274433';
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(960, y);
      ctx.stroke();
    }

    // Floating data hex packets
    const streamSpeed = 0.15 + tension * 0.5;
    ctx.font = '10px monospace';
    ctx.fillStyle = '#10b98122';
    for (let i = 0; i < 8; i++) {
      const px = 40 + i * 115;
      const py = ((now * streamSpeed + i * 90) % 520) + 10;
      ctx.fillText(`0x${(i * 47 + Math.floor(now * 0.01)).toString(16).slice(-4).toUpperCase()}`, px, py);
    }

    // --- LEFT CENTER: SMUG PIXEL SERVER RACK (PROTAGONIST) ---
    const rackX = 170;
    const rackY = 240;
    const bob = running ? Math.sin(view.elapsed * 0.007) * (3 + 5 * tension) : 0;

    // Rack Shadow
    ctx.fillStyle = '#00000088';
    ctx.beginPath();
    ctx.ellipse(rackX, rackY + 140, 75, 16, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(rackX, rackY + bob);

    // Server Chassis
    ctx.fillStyle = COLOURS.rackBody;
    ctx.strokeStyle = crashed ? COLOURS.alert : COLOURS.rackHighlight;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-70, -110, 140, 220, 10);
    ctx.fill();
    ctx.stroke();

    // Rack server slots
    for (let row = 0; row < 5; row++) {
      const slotY = -95 + row * 40;
      ctx.fillStyle = '#111827';
      ctx.fillRect(-60, slotY, 120, 32);

      // Blinking status LEDs
      const blink = Math.sin(now * 0.01 + row * 1.5) > 0;
      ctx.fillStyle = crashed ? COLOURS.alert : blink ? COLOURS.screenNeon : '#065f46';
      ctx.beginPath();
      ctx.arc(-48, slotY + 16, 4, 0, Math.PI * 2);
      ctx.fill();

      // HDD activity ticks
      ctx.fillStyle = blink ? COLOURS.tetrisOrange : '#78350f';
      ctx.fillRect(-38, slotY + 13, 16, 6);

      // Vents
      ctx.fillStyle = '#1f2937';
      for (let v = 0; v < 6; v++) {
        ctx.fillRect(-10 + v * 9, slotY + 10, 5, 12);
      }
    }

    // Smug face on central server slot
    const eyeAnim = Math.sin(now * 0.004);
    ctx.fillStyle = crashed ? COLOURS.alert : '#38bdf8';
    if (crashed) {
      // Dead 'X X' eyes
      ctx.font = 'bold 16px monospace';
      ctx.fillText('X', -26, 0);
      ctx.fillText('X', 18, 0);
    } else {
      // Smug narrow eyes
      ctx.fillRect(-32, -4, 18, eyeAnim > 0.95 ? 2 : 6);
      ctx.fillRect(14, -4, 18, eyeAnim > 0.95 ? 2 : 6);
      // Smirk
      ctx.beginPath();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.5;
      ctx.arc(0, 8, 12, 0.2, Math.PI * 0.85);
      ctx.stroke();
    }

    // Dangling Game Boy Honeypot
    const wireSwing = Math.sin(now * 0.005) * (0.15 + tension * 0.2);
    ctx.save();
    ctx.translate(65, 30);
    ctx.rotate(wireSwing);

    // Glowing honeypot wire
    ctx.strokeStyle = COLOURS.screenNeon;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(15, 35, 20, 65);
    ctx.stroke();

    // Neon Game Boy honeypot body
    ctx.translate(20, 65);
    ctx.fillStyle = '#22c55e';
    ctx.shadowColor = '#22c55e';
    ctx.shadowBlur = 12;
    ctx.fillRect(-18, 0, 36, 56);
    ctx.shadowBlur = 0;

    // Game Boy screen
    ctx.fillStyle = '#064e3b';
    ctx.fillRect(-13, 6, 26, 22);
    ctx.fillStyle = '#34d399';
    ctx.font = '7px monospace';
    ctx.fillText('BAIT', -10, 18);

    // D-pad & Buttons
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-11, 34, 10, 3);
    ctx.fillRect(-8, 30, 4, 10);
    ctx.beginPath();
    ctx.arc(7, 36, 3, 0, Math.PI * 2);
    ctx.arc(13, 33, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore(); // Honeypot
    ctx.restore(); // Server Rack

    // --- CENTER RIGHT: THE IMPOSSIBLE AUTH TETROMINO GRID ---
    const gridCols = 8;
    const gridRows = 12;
    const cellSize = 18;
    const gridW = gridCols * cellSize;
    const gridH = gridRows * cellSize;
    const gridX = 400;
    const gridY = 180;

    // Panel Window Header
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = crashed ? COLOURS.alert : '#334155';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(gridX - 14, gridY - 34, gridW + 28, gridH + 50, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = COLOURS.muted;
    ctx.font = '600 11px monospace';
    ctx.fillText('AI_CAPTCHA_PROBE://PORT_8080', gridX, gridY - 18);

    // Interior grid frame
    ctx.fillStyle = COLOURS.gridBg;
    ctx.fillRect(gridX, gridY, gridW, gridH);

    // Render hopeless tetromino stack
    const colors = [COLOURS.tetrisCyan, COLOURS.tetrisPurple, COLOURS.tetrisOrange, COLOURS.tetrisGreen];
    for (let r = 0; r < gridRows; r++) {
      for (let c = 0; c < gridCols; c++) {
        const isFilled = (r > 6 && (c + r) % 3 !== 0) || (r > 9 && c % 2 === 0);
        if (isFilled) {
          const col = colors[(r + c) % colors.length] ?? COLOURS.tetrisCyan;
          ctx.fillStyle = col;
          ctx.fillRect(gridX + c * cellSize + 1, gridY + r * cellSize + 1, cellSize - 2, cellSize - 2);
          ctx.fillStyle = '#ffffff44';
          ctx.fillRect(gridX + c * cellSize + 2, gridY + r * cellSize + 2, cellSize - 4, 3);
        } else {
          ctx.strokeStyle = '#1e293b';
          ctx.strokeRect(gridX + c * cellSize, gridY + r * cellSize, cellSize, cellSize);
        }
      }
    }

    // Frantically tumbling falling piece
    if (running || !crashed) {
      const dropProgress = ((view.elapsed * (0.003 + tension * 0.007)) % 1);
      const dropY = gridY + dropProgress * (gridH - 4 * cellSize);
      const pieceCol = Math.floor(Math.sin(view.elapsed * 0.002) * 2) + 3;
      const rotState = Math.floor(view.elapsed * (0.005 + tension * 0.015)) % 4;

      ctx.save();
      ctx.translate(gridX + pieceCol * cellSize, dropY);
      ctx.fillStyle = rotState % 2 === 0 ? COLOURS.tetrisPurple : COLOURS.tetrisRed;
      // Draw 3-block corner piece
      ctx.fillRect(0, 0, cellSize - 2, cellSize - 2);
      ctx.fillRect(cellSize, 0, cellSize - 2, cellSize - 2);
      ctx.fillRect(cellSize, cellSize, cellSize - 2, cellSize - 2);
      ctx.fillRect(cellSize * 2, cellSize, cellSize - 2, cellSize - 2);
      ctx.restore();
    }

    // --- BOT TERMINALS SWARMING (RIGHT SIDE) ---
    const botCount = 3;
    for (let b = 0; b < botCount; b++) {
      const bx = 600;
      const by = 170 + b * 75;
      ctx.fillStyle = '#090e17ee';
      ctx.strokeStyle = tension > 0.6 ? COLOURS.alert : '#1e3a5f';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(bx, by, 310, 64);
      ctx.fillRect(bx, by, 310, 64);

      // Terminal text
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 10px monospace';
      ctx.fillText(`AGENT_BOTNET_0${b + 1} // MODEL: GPT-VOID`, bx + 10, by + 16);

      const tokensBurned = Math.floor((view.elapsed * (140 + b * 80) + view.currentX100 * 50) * (1 + tension * 5));
      ctx.fillStyle = COLOURS.gold;
      ctx.font = '11px monospace';
      ctx.fillText(`TOKENS CONSUMED: ${tokensBurned.toLocaleString()}`, bx + 10, by + 34);

      const statusText = crashed
        ? 'STATUS: RECURSION FAULT 504'
        : tension > 0.5
        ? 'STATUS: HALLUCINATING ROW CLEARS'
        : 'STATUS: DESPERATE ROTATE(S_BLOCK)';
      ctx.fillStyle = crashed ? COLOURS.alert : COLOURS.screenNeon;
      ctx.font = '10px monospace';
      ctx.fillText(statusText, bx + 10, by + 50);
    }

    // --- ESCALATING API INVOICE COUNTER (FAR RIGHT TOP) ---
    const apiDollars = (view.currentX100 * 12.4 + tension * 450).toFixed(2);
    ctx.fillStyle = '#1e1b4b';
    ctx.strokeStyle = '#4338ca';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(600, 100, 310, 52, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#a5b4fc';
    ctx.font = '9px monospace';
    ctx.fillText('LIVE HOSTED INFERENCE BILLING', 612, 118);
    ctx.fillStyle = COLOURS.alert;
    ctx.font = 'bold 18px monospace';
    ctx.fillText(`$${apiDollars} USD`, 612, 140);

    // --- CRASH / CASHOUT OVERLAYS ---
    if (crashed) {
      // Giant corrupted red Z-block slamming down
      const zSlam = Math.min(1, crashAgeSec / 0.15);
      const zY = -60 + zSlam * 220;
      ctx.save();
      ctx.translate(gridX + 10, zY);
      ctx.fillStyle = COLOURS.tetrisRed;
      ctx.shadowColor = COLOURS.tetrisRed;
      ctx.shadowBlur = 25;
      // Draw massive Z-Block
      const sz = cellSize * 2.2;
      ctx.fillRect(0, 0, sz * 2, sz);
      ctx.fillRect(sz, sz, sz * 2, sz);
      ctx.shadowBlur = 0;
      ctx.restore();

      // 504 Gateway Nuclear static blast
      if (crashAgeSec < 0.8) {
        ctx.fillStyle = `rgba(239, 68, 68, ${0.4 * (1 - crashAgeSec / 0.8)})`;
        ctx.fillRect(0, 0, 960, 540);
      }

      ctx.fillStyle = COLOURS.alert;
      ctx.font = '900 28px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('504 GATEWAY RECURSION OVERFLOW', 480, 290);
      ctx.textAlign = 'start';
    }

    if (cashed) {
      // Golden ethernet yank & root password briefcase
      ctx.fillStyle = '#065f46bb';
      ctx.strokeStyle = COLOURS.screenNeon;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(260, 200, 440, 110, 12);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = COLOURS.gold;
      ctx.font = 'bold 24px monospace';
      ctx.fillText('⚡ ETHERNET YANKED! ROOT SAVED ⚡', 480, 240);
      ctx.fillStyle = COLOURS.text;
      ctx.font = '14px monospace';
      ctx.fillText(`API CREDITS HARVESTED AT ${formatX(view.cashoutX100 ?? 100)}`, 480, 275);
      ctx.textAlign = 'start';
    }

    // --- TOP HUD & MULTIPLIER READOUT ---
    ctx.textAlign = 'center';
    ctx.fillStyle = COLOURS.text;
    ctx.font = '900 34px monospace';
    ctx.fillText('TOKEN TARPIT', 480, 42);

    ctx.font = '600 13px monospace';
    ctx.fillStyle = COLOURS.muted;
    ctx.fillText('BAIT ROGUE LLM BOTNETS INTO UNBEATABLE RETRO STACKS', 480, 64);

    // Multiplier Display
    const multColor = crashed ? COLOURS.alert : cashed ? COLOURS.screenNeon : COLOURS.accent;
    ctx.fillStyle = multColor;
    const fontPulse = 1 + (running ? Math.sin(view.elapsed * 0.01) * 0.04 * tension : 0);
    ctx.font = `bold ${Math.round(58 * fontPulse)}px monospace`;
    ctx.fillText(formatX(view.currentX100), 480, 126);

    // Milestone / Status banner
    const currentMilestone = running ? MILESTONES[milestone - 1] : undefined;
    const bannerText = currentMilestone ? currentMilestone[1] : (crashed ? 'INFINITE TOKEN-DRAIN ACTIVATED' : 'STANDBY: BROADCASTING OPEN RECURSION PORT');
    ctx.fillStyle = crashed ? COLOURS.alert : tension > 0.4 ? COLOURS.gold : COLOURS.text;
    ctx.font = 'bold 15px monospace';
    ctx.fillText(bannerText, 480, 466);

    // Player stake / cashout summary line
    const [line, lineCol] = stakeLine(view);
    ctx.fillStyle = lineCol;
    ctx.font = '600 14px monospace';
    ctx.fillText(line, 480, 502);

    ctx.restore();
  }

  return { draw };
}
