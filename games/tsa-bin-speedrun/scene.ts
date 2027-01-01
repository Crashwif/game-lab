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
  [120, 'First bin grabbed while kicking loafers half-off'],
  [150, 'Laptops extracted without snagging chargers'],
  [200, 'Belt metal clasp removed in one fluid rotation'],
  [250, 'Pocket change jingling creates line-wide dread'],
  [300, 'Third plastic bin pushed onto roller track'],
  [500, 'Agent yells conflicting rules about light jackets'],
  [1000, 'Conveyor belt swallows trays at high velocity'],
  [10000, 'Feet step perfectly onto yellow footprint marks'],
  [100000, 'Scanner arms spin with dazzling speed'],
  [1000000, 'Total airport security enlightenment achieved'],
];

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function stakeLine(view: SceneView): [string, string] {
  if (view.cashoutX100 !== null) {
    return [`Scanned & Boarded at ${formatX(view.cashoutX100)} · Bag Cleared!`, '#4ade80'];
  }
  if (view.stake === null) {
    return [view.phase === 'crashed' ? 'Line halted · Hot sauce confiscated' : 'Observing queue · No bag checked', '#94a3b8'];
  }
  if (view.phase === 'crashed') {
    return [`${credits(view.stake)} seized in secondary screening!`, '#f87171'];
  }
  return [`${credits(view.stake)} riding on conveyor belt!`, '#38bdf8'];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'eurodance', crash: 'siren' });

  let previousPhase: SceneView['phase'] | null = null;
  let previousCashout: number | null = null;
  let previousMilestone = 0;
  let lastBinTick = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, _now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const cashedOut = view.cashoutX100 !== null;
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(view.currentX100 / 100) / 3);

    audio.update(view.phase, tension);
    const milestone = MILESTONES.filter(([x]) => view.currentX100 >= x).length;

    if (previousPhase !== null && running && cashedOut && previousCashout === null) {
      audio.cashout();
      audio.fx('whoosh', 0.9);
      audio.fx('kaching', 0.8);
    }
    if (crashed && previousPhase !== 'crashed') {
      audio.crash('siren', previousPhase === null || view.crashAge > 1500);
      audio.fx('siren', 1.0);
    }
    if (running && previousPhase === 'running') {
      if (milestone > previousMilestone) audio.milestone(milestone);
      const binTickInterval = Math.max(80, 420 - tension * 300);
      if (view.elapsed - lastBinTick > binTickInterval) {
        lastBinTick = view.elapsed;
        audio.fx('clang', 0.3 + 0.4 * tension);
      }
    }
    previousPhase = view.phase;
    previousCashout = view.cashoutX100;
    previousMilestone = milestone;

    const crashAge = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 14 * clamp01(1 - crashAge / 0.6) : (running ? Math.sin(view.elapsed * 0.04) * tension * 2.5 : 0);

    ctx.save();
    ctx.translate(shake * Math.sin(view.elapsed * 0.2), shake * Math.cos(view.elapsed * 0.17));

    // Airport terminal backdrop
    const bgGrad = ctx.createLinearGradient(0, 0, 0, 540);
    bgGrad.addColorStop(0, '#0f172a');
    bgGrad.addColorStop(0.6, '#1e293b');
    bgGrad.addColorStop(1, '#090d16');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 960, 540);

    // Terminal floor tiles & reflections
    ctx.fillStyle = '#111827';
    ctx.fillRect(0, 380, 960, 160);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.5;
    for (let x = -20; x < 980; x += 60) {
      ctx.beginPath();
      ctx.moveTo(x, 380);
      ctx.lineTo(x - 50, 540);
      ctx.stroke();
    }
    for (let y = 380; y <= 540; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(960, y);
      ctx.stroke();
    }

    // Yellow footprint guide marks on floor near scanner
    ctx.fillStyle = '#eab308';
    ctx.save();
    ctx.globalAlpha = 0.4;
    ctx.fillRect(735, 430, 18, 38);
    ctx.fillRect(765, 430, 18, 38);
    ctx.restore();

    // Security banner ceiling & signs
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(0, 0, 960, 48);
    ctx.fillStyle = '#e0f2fe';
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('✈ TERMINAL 4 · SECURITY CHECKPOINT B · PRE-SCREEN EXPEDITE', 24, 30);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText('LIQUIDS ≤ 3.4 OZ (100ML) ONLY', 936, 30);

    // Stanchions / line queue behind protagonist
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 6;
    for (let sx = 60; sx < 260; sx += 80) {
      ctx.beginPath();
      ctx.moveTo(sx, 360);
      ctx.lineTo(sx, 430);
      ctx.stroke();
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.arc(sx, 360, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(60, 380);
    ctx.bezierCurveTo(100, 395, 120, 395, 140, 380);
    ctx.bezierCurveTo(180, 395, 200, 395, 220, 380);
    ctx.stroke();

    // Impatient traveler waiting in line (left)
    const impatientTap = running ? Math.sin(view.elapsed * 0.015) * 5 : 0;
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.arc(100, 310, 18, 0, Math.PI * 2); // head
    ctx.fill();
    ctx.fillRect(88, 328, 24, 45); // body
    // Watch check arm
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(96, 335);
    ctx.lineTo(82, 345 + impatientTap);
    ctx.lineTo(102, 348);
    ctx.stroke();

    // Scanner Archway (Right side: x 710 to 810)
    ctx.fillStyle = '#334155';
    ctx.fillRect(710, 140, 26, 260);
    ctx.fillRect(800, 140, 26, 260);
    ctx.fillRect(710, 130, 116, 22);

    // Scanner sensor arch lighting
    const scannerStrobe = crashed ? (Math.floor(view.elapsed / 90) % 2 === 0) : false;
    ctx.fillStyle = crashed ? (scannerStrobe ? '#ef4444' : '#7f1d1d') : (cashedOut ? '#22c55e' : '#38bdf8');
    ctx.fillRect(726, 155, 6, 240);
    ctx.fillRect(804, 155, 6, 240);
    ctx.fillRect(720, 134, 96, 12);

    // Conveyor Belt Mechanism
    const beltY = 360;
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(160, beltY, 540, 28);
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 4;
    ctx.strokeRect(160, beltY, 540, 28);

    // Rollers animation
    const rollerSpeed = running ? (view.elapsed * (0.4 + tension * 1.2)) % 30 : 0;
    ctx.fillStyle = '#64748b';
    for (let rx = 175 - rollerSpeed; rx < 695; rx += 30) {
      if (rx >= 165 && rx <= 685) {
        ctx.beginPath();
        ctx.arc(rx, beltY + 14, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#334155';
        ctx.beginPath();
        ctx.arc(rx, beltY + 14, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#64748b';
      }
    }

    // Conveyor support legs
    ctx.fillStyle = '#334155';
    ctx.fillRect(200, beltY + 28, 16, 60);
    ctx.fillRect(400, beltY + 28, 16, 60);
    ctx.fillRect(620, beltY + 28, 16, 60);

    // Gray Plastic TSA Bins sliding on conveyor
    const binCount = 3;
    for (let i = 0; i < binCount; i++) {
      const binOffset = ((view.elapsed * (0.15 + tension * 0.45) + i * 170) % 500);
      const binX = crashed ? 460 - i * 130 : 180 + binOffset;
      const binY = beltY - 26;
      if (binX > 170 && binX < 640) {
        // Bin plastic tray
        ctx.fillStyle = '#94a3b8';
        ctx.beginPath();
        ctx.roundRect(binX, binY, 110, 26, [3, 3, 6, 6]);
        ctx.fill();
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Bin items based on index
        if (i === 0) {
          // Loafers / shoes
          ctx.fillStyle = '#78350f';
          ctx.fillRect(binX + 15, binY + 8, 34, 12);
          ctx.fillRect(binX + 58, binY + 8, 34, 12);
          // Dark socks inside
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(binX + 38, binY + 5, 8, 12);
        } else if (i === 1) {
          // Laptops & chargers
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(binX + 12, binY + 6, 52, 14);
          ctx.fillStyle = '#06b6d4';
          ctx.fillRect(binX + 16, binY + 9, 20, 8); // screen glow
          // Tangled charger cable
          ctx.strokeStyle = '#f8fafc';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(binX + 68, binY + 12);
          ctx.lineTo(binX + 78, binY + 7);
          ctx.lineTo(binX + 90, binY + 16);
          ctx.stroke();
        } else {
          // Jacket & coiled belt with shiny buckle
          ctx.fillStyle = '#1e3a8a';
          ctx.beginPath();
          ctx.ellipse(binX + 35, binY + 13, 24, 9, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#f59e0b'; // belt buckle
          ctx.strokeRect(binX + 72, binY + 8, 14, 12);
        }
      }
    }

    // Protagonist: Business Traveler
    const protagX = cashedOut ? 780 + clamp01(view.elapsed * 0.001) * 60 : 340;
    const armWiggle = running ? Math.sin(view.elapsed * 0.035) * 16 : 0;
    const legBounce = running ? Math.abs(Math.sin(view.elapsed * 0.02)) * 6 : 0;

    // Body & Suit
    ctx.save();
    ctx.translate(protagX, 290 - legBounce);

    if (cashedOut) {
      // Cashed out: Glide posture with shades and rolling bag
      ctx.fillStyle = '#22c55e'; // gentle safe glow
      ctx.beginPath();
      ctx.arc(0, -35, 16, 0, Math.PI * 2);
      ctx.fillStyle = '#fcd34d'; // traveler face
      ctx.fill();
      // Sunglasses
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-6, -38, 18, 6);
      // Confident Suit body
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-12, -18, 24, 48);
      // Red tie blowing back
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.moveTo(-2, -18);
      ctx.lineTo(4, -18);
      ctx.lineTo(-8, 6);
      ctx.closePath();
      ctx.fill();
      // Rolling carry-on behind
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(-45, 10, 22, 34);
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-34, 10);
      ctx.lineTo(-20, -5);
      ctx.stroke();
    } else {
      // Furious speedrun posture slinging bins
      // Head looking frantically at line
      ctx.fillStyle = '#fcd34d';
      ctx.beginPath();
      ctx.arc(0, -35, 17, 0, Math.PI * 2);
      ctx.fill();
      // Disheveled hair
      ctx.fillStyle = '#78350f';
      ctx.fillRect(-14, -53, 26, 10);

      // Sweat drops escalating with tension
      if (running && tension > 0.25) {
        ctx.fillStyle = '#38bdf8';
        const sweatY = -45 + (view.elapsed * 0.05) % 18;
        ctx.beginPath();
        ctx.arc(14, sweatY, 3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Open unbuttoned shirt & flapping tie
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(-12, -18, 24, 46);
      ctx.fillStyle = '#ef4444';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.lineTo(armWiggle * 0.4 - 5, 5);
      ctx.stroke();

      // Slacks & Socked feet (shoes kicked off!)
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-12, 28, 10, 48);
      ctx.fillRect(2, 28, 10, 48);
      // White socks
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(-13, 76, 12, 8);
      ctx.fillRect(3, 76, 12, 8);

      // Frantic Arms slinging items forward
      ctx.strokeStyle = '#fcd34d';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(8, -10);
      ctx.lineTo(34 + armWiggle, -6 - armWiggle);
      ctx.lineTo(60, 10 + armWiggle);
      ctx.stroke();
    }
    ctx.restore();

    // CRASH AFTERMATH: The Fatal 16-Ounce Hot Sauce Jar!
    if (crashed) {
      const jarX = 540;
      const jarY = beltY - 24;

      // Strobe alarm rays
      ctx.save();
      ctx.globalAlpha = 0.22 + 0.18 * Math.sin(view.elapsed * 0.03);
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.moveTo(760, 140);
      ctx.lineTo(jarX - 100, 540);
      ctx.lineTo(jarX + 100, 540);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Flashing alert box over hot sauce
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(jarX - 25, jarY - 45, 50, 72);
      ctx.setLineDash([]);

      // 16oz Hot Sauce bottle
      ctx.fillStyle = '#b91c1c'; // spicy sauce body
      ctx.fillRect(jarX - 14, jarY - 25, 28, 42);
      ctx.fillStyle = '#fef08a'; // label
      ctx.fillRect(jarX - 12, jarY - 14, 24, 18);
      ctx.fillStyle = '#7f1d1d';
      ctx.font = '800 8px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('HOT', jarX, jarY - 6);
      ctx.fillText('16 OZ', jarX, jarY + 2);
      // Bottle cap
      ctx.fillStyle = '#15803d';
      ctx.fillRect(jarX - 6, jarY - 33, 12, 8);

      // Big TSA Alarm HUD Box
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(220, 75, 520, 74, 8);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = '#f87171';
      ctx.font = '800 22px system-ui, sans-serif';
      ctx.fillText('🚨 SECURITY VIOLATION: LIQUID EXCEEDS 3.4 OZ!', 480, 105);
      ctx.font = '600 15px system-ui, sans-serif';
      ctx.fillStyle = '#fca5a5';
      ctx.fillText('Secondary bag inspection initiated · Line completely stalled', 480, 132);
    }

    // MAIN HUD DISPLAY
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Game Title & Queue status
    ctx.font = '800 28px system-ui, sans-serif';
    ctx.fillStyle = '#f8fafc';
    ctx.fillText('TSA BIN SPEEDRUN', 480, 68);

    // Multiplier Display
    const multColor = cashedOut ? '#4ade80' : (crashed ? '#ef4444' : '#38bdf8');
    ctx.fillStyle = multColor;
    const punch = crashed ? 1 + 0.2 * Math.exp(-crashAge * 5) : 1;
    ctx.font = `900 ${Math.round(72 * punch)}px ui-monospace, monospace`;
    ctx.fillText(formatX(view.currentX100), 480, crashed ? 195 : 150);

    // Milestone ticker / instructions
    const passed = running ? MILESTONES[milestone - 1] : undefined;
    const tickerText = passed
      ? passed[1]
      : (crashed ? 'LINE GROUNDED BY TSA AGENT' : (cashedOut ? 'PAST BODY SCANNER · FREE TO FLY!' : 'Drop items into gray bins & push!'));

    ctx.fillStyle = cashedOut ? '#bbf7d0' : (crashed ? '#fca5a5' : '#cbd5e1');
    ctx.font = '600 18px system-ui, sans-serif';
    ctx.fillText(tickerText, 480, crashed ? 245 : 208);

    // Speed / Tension Gauge (top right)
    if (running) {
      ctx.fillStyle = 'rgba(30, 41, 59, 0.7)';
      ctx.fillRect(800, 60, 135, 34);
      ctx.strokeStyle = '#475569';
      ctx.strokeRect(800, 60, 135, 34);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(804, 64, 127 * tension, 26);
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 11px system-ui, sans-serif';
      ctx.fillText(`BIN TEMPO ${(100 + tension * 400).toFixed(0)}%`, 868, 77);
    }

    // Stake line / round status at bottom
    const [line, colour] = stakeLine(view);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fillRect(200, 492, 560, 36);
    ctx.strokeStyle = colour;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(200, 492, 560, 36);
    ctx.fillStyle = colour;
    ctx.font = '700 17px system-ui, sans-serif';
    ctx.fillText(line, 480, 510);

    ctx.restore();
  }

  return { draw };
}
