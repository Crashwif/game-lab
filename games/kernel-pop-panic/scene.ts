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
  wall: '#1b222d',
  counter: '#2a3443',
  microwaveBody: '#d9e0ea',
  cavityDark: '#1a1811',
  cavityLight: '#ffd666',
  turntable: 'rgba(255,255,255,0.25)',
  bagBrown: '#be8744',
  bagGrease: '#d89b35',
  butterPop: '#fff4b8',
  charcoal: '#1a1918',
  smoke: 'rgba(30, 26, 25, 0.85)',
  sprinkler: '#63b3ed',
  digitalGreen: '#48bb78',
  digitalRed: '#f56565',
  textGold: '#ecc94b',
  textMuted: '#94a3b8',
  white: '#ffffff',
};

const MILESTONES: [x100: number, caption: string][] = [
  [120, 'First lazy pop shakes the turntable'],
  [150, 'Paper bag unfolds its pleated edges'],
  [200, 'Rapid pop staccato hits tempo'],
  [250, 'Artificial butter scent fills the hallway'],
  [300, 'Bag swells to completely fill cavity'],
  [500, 'Time between pops stretches to one second'],
  [1000, 'Hand hovers sweating over the open latch'],
  [10000, 'Golden ratio of zero unpopped seeds reached'],
  [100000, 'Gourmet theater truffle aroma manifests'],
  [1000000, 'Supreme kernel transcendence achieved'],
];

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function stakeLine(view: SceneView): [string, string] {
  const crashed = view.phase === 'crashed';
  if (view.cashoutX100 !== null) {
    return [`Cashed out at ${formatX(view.cashoutX100)} · Golden fluffy perfection saved!`, '#68d391'];
  }
  if (view.stake === null) {
    return [crashed ? 'Smelled the burn from the hallway · 0 credits lost' : 'Watching the breakroom microwave · no credits riding', COLOURS.textMuted];
  }
  if (crashed) {
    return [`Burned to a crisp! Your ${credits(view.stake)} went up in smoke`, '#fc8181'];
  }
  return [`Baking now: ${credits(view.stake)} riding on the butter bag`, '#f6e05e'];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'eurodance', crash: 'boom' });
  let prevPhase: SceneView['phase'] | null = null;
  let prevCashout: number | null = null;
  let prevMilestone = 0;
  let lastPopTime = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const cashedOut = view.cashoutX100 !== null;
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(view.currentX100 / 100) / 3);

    audio.update(view.phase, tension);
    const milestoneCount = MILESTONES.filter(([x]) => view.currentX100 >= x).length;

    if (prevPhase !== null && running && cashedOut && prevCashout === null) {
      audio.cashout();
      audio.fx('ding', 0.9);
      audio.fx('door', 0.8);
    }
    if (crashed && prevPhase !== 'crashed') {
      audio.crash('boom', prevPhase === null || view.crashAge > 1200);
      audio.fx('siren', 0.75);
    }
    if (running && prevPhase === 'running') {
      if (milestoneCount > prevMilestone) audio.milestone(milestoneCount);
      // Kernel pop sound interval quickens with tension
      const interval = Math.max(80, 480 - tension * 360);
      if (now - lastPopTime > interval) {
        audio.fx('pop', 0.35 + 0.5 * tension);
        lastPopTime = now;
      }
    }

    prevPhase = view.phase;
    prevCashout = view.cashoutX100;
    prevMilestone = milestoneCount;

    const crashAgeSec = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shakeMag = crashed ? 14 * clamp01(1 - crashAgeSec / 0.8) : running ? (1.5 + 4.5 * tension) : 0;
    const shakeX = shakeMag * Math.sin(now * 0.05);
    const shakeY = shakeMag * Math.cos(now * 0.063);

    ctx.save();
    ctx.translate(shakeX, shakeY);

    // 1. Room Background & Counter
    ctx.fillStyle = COLOURS.wall;
    ctx.fillRect(-20, -20, 1000, 580);

    // Breakroom tiled wall pattern
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
    ctx.lineWidth = 2;
    for (let x = 0; x < 960; x += 60) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 440);
      ctx.stroke();
    }
    for (let y = 0; y < 440; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(960, y);
      ctx.stroke();
    }

    // Counter top
    ctx.fillStyle = COLOURS.counter;
    ctx.fillRect(0, 430, 960, 110);
    ctx.fillStyle = '#1e2633';
    ctx.fillRect(0, 430, 960, 8);

    // 2. Microwave Chassis
    const mwX = 140;
    const mwY = 60;
    const mwW = 680;
    const mwH = 360;

    // Outer shadow & body
    ctx.shadowColor = 'rgba(0,0,0,0.5)';
    ctx.shadowBlur = 24;
    ctx.fillStyle = COLOURS.microwaveBody;
    ctx.beginPath();
    ctx.roundRect(mwX, mwY, mwW, mwH, 16);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Microwave Cavity Window
    const winX = mwX + 24;
    const winY = mwY + 24;
    const winW = mwW - 190;
    const winH = mwH - 48;

    ctx.fillStyle = '#0f1115';
    ctx.beginPath();
    ctx.roundRect(winX, winY, winW, winH, 8);
    ctx.fill();

    // Cavity Interior Warm Glow
    const glowAlpha = running ? 0.35 + 0.3 * Math.sin(now * 0.01) : cashedOut ? 0.7 : crashed ? 0.15 : 0.05;
    const glowGrad = ctx.createRadialGradient(winX + winW * 0.5, winY + winH * 0.6, 20, winX + winW * 0.5, winY + winH * 0.6, winW * 0.6);
    const glowCol = crashed ? 'rgba(230, 40, 20, ' : 'rgba(255, 214, 102, ';
    glowGrad.addColorStop(0, `${glowCol}${glowAlpha})`);
    glowGrad.addColorStop(1, 'rgba(10, 10, 10, 0)');
    ctx.fillStyle = glowGrad;
    ctx.fillRect(winX, winY, winW, winH);

    // Rotating Turntable Dish
    const plateCenterX = winX + winW * 0.5;
    const plateCenterY = winY + winH * 0.82;
    const plateRadiusX = winW * 0.38;
    const plateRadiusY = 28;
    const turntableRot = (view.elapsed * 0.0018) % (Math.PI * 2);

    ctx.fillStyle = COLOURS.turntable;
    ctx.beginPath();
    ctx.ellipse(plateCenterX, plateCenterY, plateRadiusX, plateRadiusY, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 3;
    ctx.stroke();

    // 3. Popcorn Bag Centerpiece
    const bagW = 80 + tension * 90 + depth * 30;
    const bagH = 46 + tension * 110 + depth * 40;
    const bagPulse = running ? Math.sin(now * 0.035 + tension * 10) * (2 + tension * 8) : 0;
    const bagX = plateCenterX + Math.cos(turntableRot) * 22;
    const bagY = plateCenterY - bagH * 0.55 + bagPulse;

    ctx.save();
    ctx.translate(bagX, bagY);

    if (crashed) {
      // Charcoal charred collapsed bag
      ctx.fillStyle = COLOURS.charcoal;
      ctx.beginPath();
      ctx.ellipse(0, bagH * 0.2, bagW * 0.45, bagH * 0.25, 0, 0, Math.PI * 2);
      ctx.fill();
      // Glowing embers inside bag
      ctx.fillStyle = '#ff4500';
      for (let i = 0; i < 5; i++) {
        const ox = Math.sin(i * 1.7) * 20;
        const oy = Math.cos(i * 2.3) * 10;
        ctx.beginPath();
        ctx.arc(ox, oy, 4 + Math.sin(now * 0.02 + i) * 2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Inflating Brown/Yellow Popcorn Bag
      ctx.fillStyle = COLOURS.bagBrown;
      ctx.beginPath();
      ctx.roundRect(-bagW * 0.5, -bagH * 0.5, bagW, bagH, 18);
      ctx.fill();

      // Pleat edges & butter grease soak patch
      ctx.fillStyle = COLOURS.bagGrease;
      ctx.beginPath();
      ctx.ellipse(0, 0, bagW * 0.35, bagH * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();

      // Brand Logo / Stamp on the bag
      ctx.fillStyle = '#78350f';
      ctx.font = '900 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('HOT & BUTTERY', 0, -4);
      ctx.font = '700 9px system-ui, sans-serif';
      ctx.fillText('2-SEC RULE', 0, 8);
    }
    ctx.restore();

    // Popping popcorn particles
    if (running || cashedOut) {
      const pCount = Math.floor(4 + tension * 16);
      ctx.fillStyle = COLOURS.butterPop;
      for (let i = 0; i < pCount; i++) {
        const t = (now * 0.003 + i * 0.45) % 1;
        const px = plateCenterX + Math.sin(i * 9.1) * (winW * 0.34);
        const py = plateCenterY - Math.sin(t * Math.PI) * (winH * 0.45) - (i % 3) * 10;
        ctx.beginPath();
        ctx.arc(px, py, 5 + (i % 4), 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#eab308';
        ctx.beginPath();
        ctx.arc(px + 1, py + 1, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = COLOURS.butterPop;
      }
    }

    // Door Tint & Mesh Dots (unless cashed out with open door)
    if (!cashedOut) {
      ctx.fillStyle = 'rgba(240, 200, 60, 0.12)';
      ctx.fillRect(winX, winY, winW, winH);

      // Microwave door grid perforation lines
      ctx.strokeStyle = 'rgba(20, 20, 20, 0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let y = winY + 6; y < winY + winH; y += 8) {
        ctx.moveTo(winX, y);
        ctx.lineTo(winX + winW, y);
      }
      ctx.stroke();

      // Protagonist worker nose pressed on glass (reflection)
      const workerOpacity = 0.5 + tension * 0.4;
      ctx.save();
      ctx.globalAlpha = workerOpacity;
      const faceX = winX + winW * 0.85;
      const faceY = winY + winH * 0.65;
      // Pink nose pressed flat
      ctx.fillStyle = '#f6ad55';
      ctx.beginPath();
      ctx.arc(faceX, faceY, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#dd6b20';
      ctx.lineWidth = 3;
      ctx.stroke();
      // Eyes wide open staring
      ctx.fillStyle = COLOURS.white;
      ctx.beginPath();
      ctx.arc(faceX - 22, faceY - 26, 14, 0, Math.PI * 2);
      ctx.arc(faceX + 10, faceY - 26, 14, 0, Math.PI * 2);
      ctx.fill();
      // Tiny pupils pinned in stress
      ctx.fillStyle = '#000000';
      const pupilOffset = Math.sin(now * 0.01) * 3;
      ctx.beginPath();
      ctx.arc(faceX - 22 + pupilOffset, faceY - 26, 4, 0, Math.PI * 2);
      ctx.arc(faceX + 10 + pupilOffset, faceY - 26, 4, 0, Math.PI * 2);
      ctx.fill();
      // Sweat drop sliding down
      if (tension > 0.3) {
        ctx.fillStyle = '#63b3ed';
        const sweatY = faceY - 30 + ((now * 0.08) % 40);
        ctx.beginPath();
        ctx.ellipse(faceX - 38, sweatY, 3, 6, 0.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else {
      // Cashed out: Door swings open wide! Fluffy steam bursts out
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      for (let s = 0; s < 6; s++) {
        const sx = plateCenterX + Math.sin(s * 1.5) * 60;
        const sy = winY + 80 - s * 14;
        ctx.beginPath();
        ctx.arc(sx, sy, 24 + s * 8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 4. Microwave Control Panel
    const panelX = mwX + mwW - 150;
    const panelY = mwY + 24;
    const panelW = 126;
    const panelH = winH;

    ctx.fillStyle = '#1e2430';
    ctx.beginPath();
    ctx.roundRect(panelX, panelY, panelW, panelH, 6);
    ctx.fill();

    // Microwave Digital 7-Segment Readout
    ctx.fillStyle = '#0a0d12';
    ctx.fillRect(panelX + 10, panelY + 14, panelW - 20, 52);
    ctx.strokeStyle = '#2d3748';
    ctx.strokeRect(panelX + 10, panelY + 14, panelW - 20, 52);

    ctx.fillStyle = crashed ? COLOURS.digitalRed : COLOURS.digitalGreen;
    ctx.font = '700 24px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(formatX(view.currentX100), panelX + panelW * 0.5, panelY + 48);

    // Keypad decorative buttons
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 3; col++) {
        const bx = panelX + 16 + col * 34;
        const by = panelY + 82 + row * 28;
        ctx.fillStyle = '#334155';
        ctx.beginPath();
        ctx.roundRect(bx, by, 26, 20, 3);
        ctx.fill();
      }
    }

    // Big START / POP Latch Button
    const latchY = panelY + panelH - 58;
    ctx.fillStyle = crashed ? '#742a2a' : cashedOut ? '#22543d' : '#2b6cb0';
    ctx.beginPath();
    ctx.roundRect(panelX + 14, latchY, panelW - 28, 44, 6);
    ctx.fill();
    ctx.fillStyle = COLOURS.white;
    ctx.font = '800 13px system-ui, sans-serif';
    ctx.fillText(crashed ? 'CHARRED' : cashedOut ? 'POPPED!' : 'POPPING', panelX + panelW * 0.5, latchY + 27);

    // 5. Crash Event: Billowing Charcoal Smoke & Sprinkler heads
    if (crashed) {
      // Heavy toxic black smoke plume
      ctx.fillStyle = COLOURS.smoke;
      for (let i = 0; i < 9; i++) {
        const smX = winX + winW * 0.45 + Math.sin(now * 0.004 + i * 1.1) * (50 + i * 14);
        const smY = winY + winH * 0.7 - i * 36 - crashAgeSec * 30;
        ctx.beginPath();
        ctx.arc(smX, smY, 28 + i * 12, 0, Math.PI * 2);
        ctx.fill();
      }

      // Breakroom ceiling sprinkler nozzle spray
      ctx.fillStyle = COLOURS.sprinkler;
      for (let sp = 0; sp < 35; sp++) {
        const dropX = (sp * 29 + now * 0.4) % 960;
        const dropY = (now * 0.9 + sp * 31) % 540;
        ctx.beginPath();
        ctx.ellipse(dropX, dropY, 2, 7, 0.1, 0, Math.PI * 2);
        ctx.fill();
      }

      // Red Alarm Strobe Overlay
      const alarmFlash = Math.sin(now * 0.015);
      if (alarmFlash > 0) {
        ctx.fillStyle = `rgba(220, 38, 38, ${alarmFlash * 0.28})`;
        ctx.fillRect(-20, -20, 1000, 580);
      }
    }

    // 6. HUD / Multiplier & Status
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Game Title & Hook
    ctx.fillStyle = COLOURS.textGold;
    ctx.font = '900 34px system-ui, sans-serif';
    ctx.fillText('KERNEL POP PANIC', 480, 32);

    // Multiplier Header
    const multColor = crashed ? COLOURS.digitalRed : cashedOut ? '#68d391' : COLOURS.cavityLight;
    ctx.fillStyle = multColor;
    ctx.font = '900 52px ui-monospace, monospace';
    ctx.fillText(formatX(view.currentX100), 480, 110);

    // Milestone Caption
    const currentMilestone = MILESTONES[milestoneCount - 1];
    ctx.font = '600 20px system-ui, sans-serif';
    ctx.fillStyle = COLOURS.white;
    const statusText = currentMilestone ? currentMilestone[1] : (running ? 'Microwave humming...' : 'Press Start to microwave');
    ctx.fillText(statusText, 480, 470);

    // Stake line
    const [lineText, lineColour] = stakeLine(view);
    ctx.font = '600 17px system-ui, sans-serif';
    ctx.fillStyle = lineColour;
    ctx.fillText(lineText, 480, 504);

    ctx.restore();
  }

  return { draw };
}
