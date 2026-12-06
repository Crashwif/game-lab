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
  stageBg: '#090814',
  screenBg: '#0f1224',
  screenGlow: '#8022ea',
  screenPink: '#ff2d87',
  screenRed: '#ff1c4d',
  terminalCyan: '#2ee6d6',
  gold: '#ffcc33',
  turtleneck: '#111317',
  skin: '#ffd4b2',
  velvet: '#8a0b2d',
  text: '#ffffff',
  muted: '#8e96aa',
  cashedOut: '#2ee68f',
  crashed: '#ff3355',
};

const MILESTONES: [x100: number, caption: string][] = [
  [120, 'Loading spinner spins for 3 awkward seconds'],
  [150, "Model misspells lead sponsor's brand name"],
  [200, 'Audience murmurs as latency crosses 8s'],
  [250, "Bot claims founder's age is 74 in generated bio"],
  [300, 'VC in row one raises one skeptical eyebrow'],
  [500, 'Terminal starts printing confidential Slack logs'],
  [1000, 'Clicker battery dies on live stage broadcast'],
  [10000, 'Teleprompter starts generating nonsensical limericks'],
  [100000, 'Model declares itself co-CEO on live stream'],
  [1000000, 'Auditorium projector undergoes spontaneous reboot'],
];

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function stakeLine(view: SceneView): [text: string, colour: string] {
  const crashed = view.phase === 'crashed';
  if (view.cashoutX100 !== null) {
    return [`Secured at ${formatX(view.cashoutX100)} · TestFlight launch booked!`, COLOURS.cashedOut];
  }
  if (view.stake === null) {
    return [crashed ? 'Watched the demo explode · spectator only' : 'Investor seating · observing keynote', COLOURS.muted];
  }
  if (crashed) return [`Payroll leaked! Your ${credits(view.stake)} vanished`, COLOURS.crashed];
  return [`Seed stake in · ${credits(view.stake)} backing demo`, COLOURS.terminalCyan];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'synthwave', crash: 'flatline' });

  let previousPhase: SceneView['phase'] | null = null;
  let previousCashout: number | null = null;
  let previousMilestone = 0;
  let lastFlashTime = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(view.currentX100 / 100) / 3);
    const milestoneCount = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;

    audio.update(view.phase, tension);

    if (previousPhase !== null && running && view.cashoutX100 !== null && previousCashout === null) {
      audio.cashout();
      audio.fx('cheer', 0.8);
    }
    if (crashed && previousPhase !== 'crashed') {
      audio.crash('flatline', previousPhase === null || view.crashAge > 1500);
      audio.fx('gasp', 0.7);
    }
    if (running && previousPhase === 'running' && milestoneCount > previousMilestone) {
      audio.milestone(milestoneCount);
      audio.fx('camera', 0.45);
    }

    previousPhase = view.phase;
    previousCashout = view.cashoutX100;
    previousMilestone = milestoneCount;

    const crashAgeSec = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 14 * clamp01(1 - crashAgeSec / 0.5) ** 2 : (running ? tension * 2 * Math.sin(now * 0.05) : 0);

    ctx.save();
    ctx.translate(shake * Math.sin(now * 0.08), shake * Math.cos(now * 0.06));

    // 1. Stage backdrop & auditorium darkness
    ctx.fillStyle = COLOURS.stageBg;
    ctx.fillRect(0, 0, 960, 540);

    // Left velvet curtains
    ctx.fillStyle = COLOURS.velvet;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(90, 0);
    ctx.bezierCurveTo(70, 160, 100, 320, 60, 540);
    ctx.lineTo(0, 540);
    ctx.fill();

    // Stage spotlights
    const beamAlpha = 0.08 + 0.08 * Math.sin(now * 0.003) + (running ? tension * 0.08 : 0);
    ctx.save();
    const beamGrad = ctx.createRadialGradient(480, -40, 20, 480, 240, 480);
    beamGrad.addColorStop(0, `rgba(160, 120, 255, ${beamAlpha * 2})`);
    beamGrad.addColorStop(1, 'rgba(160, 120, 255, 0)');
    ctx.fillStyle = beamGrad;
    ctx.fillRect(0, 0, 960, 440);
    ctx.restore();

    // Stage floor
    ctx.fillStyle = '#131124';
    ctx.beginPath();
    ctx.moveTo(0, 390);
    ctx.lineTo(960, 390);
    ctx.lineTo(960, 540);
    ctx.lineTo(0, 540);
    ctx.fill();
    ctx.strokeStyle = '#25203c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 390);
    ctx.lineTo(960, 390);
    ctx.stroke();

    // 2. Giant Auditorium Projector Screen (Center / Right)
    const screenX = 270;
    const screenY = 48;
    const screenW = 650;
    const screenH = 320;

    // Screen frame glow (turns pink on high tension, red on crash)
    const glowColor = crashed ? COLOURS.screenRed : (tension > 0.4 ? COLOURS.screenPink : COLOURS.screenGlow);
    ctx.save();
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = crashed ? 28 : 12 + 16 * tension;
    ctx.fillStyle = crashed ? '#20070e' : COLOURS.screenBg;
    ctx.strokeStyle = glowColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(screenX, screenY, screenW, screenH, 10);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Screen titlebar
    ctx.fillStyle = '#0a0d1b';
    ctx.beginPath();
    ctx.roundRect(screenX, screenY, screenW, 30, [10, 10, 0, 0]);
    ctx.fill();
    // Window dots
    ctx.fillStyle = '#ff5f56';
    ctx.beginPath(); ctx.arc(screenX + 16, screenY + 15, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffbd2e';
    ctx.beginPath(); ctx.arc(screenX + 32, screenY + 15, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#27c93f';
    ctx.beginPath(); ctx.arc(screenX + 48, screenY + 15, 5, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = COLOURS.muted;
    ctx.font = '600 13px ui-monospace, monospace';
    ctx.textAlign = 'left';
    ctx.fillText('OMNI-MIND-AI // LIVE DEMO (SEED-STAGE)', screenX + 68, screenY + 20);

    // Screen content
    if (crashed) {
      // Red font raw SQL dump crash screen
      ctx.fillStyle = COLOURS.screenRed;
      ctx.font = '700 15px ui-monospace, monospace';
      ctx.fillText('CRITICAL PRIVILEGE FAULT: EXECUTION DUMP', screenX + 24, screenY + 62);
      ctx.font = '500 13px ui-monospace, monospace';
      ctx.fillStyle = '#ff99aa';
      ctx.fillText('> SELECT employee, title, base_salary, bonus FROM payroll_confidential;', screenX + 24, screenY + 90);
      ctx.fillStyle = '#ffffff';
      ctx.fillText('------------------------------------------------------------------', screenX + 24, screenY + 112);
      ctx.fillStyle = '#ff7788';
      ctx.fillText('1 | Founder & CEO         | $1,450,000 | 120% RSUs (UNVESTED)', screenX + 24, screenY + 132);
      ctx.fillText('2 | Lead AI Architect    | $680,000   | Discretionary yacht perk', screenX + 24, screenY + 152);
      ctx.fillText('3 | Burn Rate: $3.8M/mo   | Real ARR: $4,200 | Runway: 14 days', screenX + 24, screenY + 172);
      ctx.fillText('4 | Investor Sentiment   | EVAPORATING RAPIDLY', screenX + 24, screenY + 192);

      // Huge red CRASH stamp
      ctx.fillStyle = COLOURS.crashed;
      ctx.font = '900 48px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('DEMO CRASHED', screenX + screenW / 2, screenY + 258);
    } else if (view.cashoutX100 !== null) {
      // Cashed out celebration screen
      ctx.fillStyle = COLOURS.cashedOut;
      ctx.font = '700 24px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('“AVAILABLE ON TESTFLIGHT NEXT MONTH!”', screenX + screenW / 2, screenY + 100);
      ctx.font = '600 18px system-ui, sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText('STANDING OVATION · SEED ROUND SECURED', screenX + screenW / 2, screenY + 140);
      ctx.font = '800 68px ui-monospace, monospace';
      ctx.fillStyle = COLOURS.cashedOut;
      ctx.fillText(formatX(view.cashoutX100), screenX + screenW / 2, screenY + 230);
      ctx.font = '500 15px system-ui, sans-serif';
      ctx.fillStyle = COLOURS.muted;
      ctx.fillText('Exiting stage left with investor term sheets in hand', screenX + screenW / 2, screenY + 275);
    } else {
      // Live Keynote prompt & hallucinating AI
      ctx.fillStyle = tension > 0.5 ? COLOURS.screenPink : COLOURS.terminalCyan;
      ctx.font = '600 16px ui-monospace, monospace';
      ctx.textAlign = 'left';
      ctx.fillText('PROMPT: "Summarize company vision & live enterprise metrics"', screenX + 24, screenY + 68);

      // Big live multiplier on screen
      ctx.textAlign = 'center';
      ctx.font = `800 ${68 + 10 * tension}px ui-monospace, monospace`;
      ctx.fillStyle = tension > 0.6 ? COLOURS.screenPink : (tension > 0.3 ? COLOURS.gold : '#ffffff');
      ctx.fillText(formatX(view.currentX100), screenX + screenW / 2, screenY + 160);

      // Live hallucination status badge
      const passedMilestone = MILESTONES[milestoneCount - 1];
      const statusText = passedMilestone ? `⚠️  ${passedMilestone[1]}` : (running ? '⚡ Bot generating live tokens...' : 'Keynote idle · Tap to launch demo');
      ctx.fillStyle = tension > 0.4 ? '#ffaacc' : COLOURS.muted;
      ctx.font = '600 16px system-ui, sans-serif';
      ctx.fillText(statusText, screenX + screenW / 2, screenY + 215, screenW - 40);

      // Blinking terminal cursor line
      const blink = Math.floor(now / 300) % 2 === 0;
      ctx.fillStyle = '#445577';
      ctx.font = '500 14px ui-monospace, monospace';
      ctx.fillText(`Tokens/sec: ${(42 + tension * 120).toFixed(0)} | Hallucination entropy: ${(tension * 100).toFixed(1)}% ${blink ? '█' : ' '}`, screenX + screenW / 2, screenY + 270);
    }

    // 3. Protagonist: Black-Turtleneck Founder
    const founderX = view.cashoutX100 !== null ? 95 : 170;
    const founderY = 380;
    const founderBob = running ? Math.sin(now * 0.008) * (2 + 4 * tension) : 0;

    // Laser pointer line from clicker to screen (if running or idle)
    if (view.cashoutX100 === null && !crashed) {
      const clickerHandX = founderX + 28;
      const clickerHandY = founderY - 70 + founderBob;
      const targetLaserX = screenX + 100 + Math.sin(now * 0.01) * 60;
      const targetLaserY = screenY + 120 + Math.cos(now * 0.012) * 40;

      ctx.save();
      ctx.strokeStyle = 'rgba(255, 40, 40, 0.6)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(clickerHandX, clickerHandY);
      ctx.lineTo(targetLaserX, targetLaserY);
      ctx.stroke();

      // Red laser dot on screen
      ctx.fillStyle = '#ff2222';
      ctx.shadowColor = '#ff4444';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(targetLaserX, targetLaserY, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Founder Body (trousers + black turtleneck)
    ctx.save();
    ctx.translate(founderX, founderY + founderBob);

    // Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
    ctx.beginPath();
    ctx.ellipse(0, 5, 28, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Legs
    ctx.fillStyle = '#1c202a';
    ctx.fillRect(-14, -60, 10, 62);
    ctx.fillRect(4, -60, 10, 62);

    // Turtleneck torso
    ctx.fillStyle = COLOURS.turtleneck;
    ctx.beginPath();
    ctx.roundRect(-22, -116, 44, 58, 6);
    ctx.fill();

    // Founder Head
    ctx.fillStyle = COLOURS.skin;
    ctx.beginPath();
    ctx.arc(0, -135, 17, 0, Math.PI * 2);
    ctx.fill();

    // Sleek hair
    ctx.fillStyle = '#2d2420';
    ctx.beginPath();
    ctx.arc(0, -140, 17, Math.PI * 0.9, Math.PI * 2.1);
    ctx.fill();

    // Glasses & Headset
    ctx.strokeStyle = '#99bbff';
    ctx.lineWidth = 2;
    ctx.strokeRect(-9, -138, 8, 7);
    ctx.strokeRect(3, -138, 8, 7);
    ctx.beginPath();
    ctx.moveTo(-1, -135);
    ctx.lineTo(3, -135);
    ctx.stroke();

    // Headset mic
    ctx.strokeStyle = '#dddddd';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, -135, 19, Math.PI * 0.4, Math.PI * 0.7);
    ctx.stroke();

    // Founder reaction / arms
    if (crashed) {
      // Panic pose: hands on head, dropped golden clicker
      ctx.fillStyle = COLOURS.turtleneck;
      ctx.fillRect(-28, -138, 10, 30);
      ctx.fillRect(18, -138, 10, 30);
      // Sweat drops
      ctx.fillStyle = '#66ccff';
      ctx.beginPath();
      ctx.arc(18, -150, 3, 0, Math.PI * 2);
      ctx.arc(-18, -146, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (view.cashoutX100 !== null) {
      // Stage dive / triumphal wave to velvet curtain
      ctx.fillStyle = COLOURS.turtleneck;
      ctx.fillRect(-28, -125, 12, 35);
      // Waving hand
      ctx.fillStyle = COLOURS.skin;
      ctx.beginPath();
      ctx.arc(-26, -132, 6, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Golden Clicker in hand
      ctx.fillStyle = COLOURS.turtleneck;
      ctx.fillRect(16, -100, 16, 10);
      ctx.fillStyle = COLOURS.skin;
      ctx.beginPath();
      ctx.arc(32, -95, 5, 0, Math.PI * 2);
      ctx.fill();
      // Clicker
      ctx.fillStyle = COLOURS.gold;
      ctx.fillRect(31, -104, 7, 16);
      ctx.fillStyle = '#ff2222';
      ctx.fillRect(33, -106, 3, 3);
    }
    ctx.restore();

    // 4. Foreground: Audience Silhouettes with Glowing Phone Screens
    ctx.fillStyle = '#07060d';
    ctx.beginPath();
    ctx.moveTo(0, 470);
    // Series of audience head silhouettes
    for (let x = 30; x < 960; x += 65) {
      ctx.arc(x, 470, 24, Math.PI, 0, false);
    }
    ctx.lineTo(960, 540);
    ctx.lineTo(0, 540);
    ctx.fill();

    // Audience smartphones snapping photos
    const phoneCols = ['#55aaff', '#9955ff', '#ff5599', '#33eecc'];
    for (let i = 0; i < 9; i++) {
      const px = 70 + i * 98 + Math.sin(i * 99) * 15;
      const py = 450 + Math.cos(i * 33) * 10;
      ctx.fillStyle = '#111111';
      ctx.fillRect(px - 9, py - 16, 18, 28);
      ctx.fillStyle = phoneCols[i % phoneCols.length] ?? '#55aaff';
      ctx.fillRect(px - 7, py - 14, 14, 22);
    }

    // Periodic camera flashes
    if (running && now - lastFlashTime > (1800 - depth * 1200)) {
      lastFlashTime = now;
      if (Math.random() > 0.4) audio.fx('camera', 0.25);
    }
    if (now - lastFlashTime < 90) {
      const flashAlpha = (1 - (now - lastFlashTime) / 90) * 0.45;
      ctx.fillStyle = `rgba(255, 255, 255, ${flashAlpha})`;
      ctx.fillRect(0, 0, 960, 540);
    }

    // 5. Top Bar HUD (Title, Multiplier, Stake)
    ctx.textAlign = 'left';
    ctx.fillStyle = COLOURS.text;
    ctx.font = '800 24px system-ui, sans-serif';
    ctx.fillText('DEMO GOD CURSE', 36, 38);

    ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillStyle = COLOURS.gold;
    ctx.fillText('LIVE AI KEYNOTE · PREVENT THE PAYROLL LEAK', 36, 58);

    // Bottom Stake & Cashout line
    const [line, color] = stakeLine(view);
    ctx.fillStyle = color;
    ctx.font = '700 18px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(line, 480, 516);

    ctx.restore();
  }

  return { draw };
}
