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
  [120, 'Desk reaches optimal ergonomic standing height'],
  [150, 'Desk ignores down button beep completely'],
  [200, 'Desk top punches first ceiling acoustic tile'],
  [250, 'Worker greets confusion in 3rd floor accounting'],
  [300, 'Dual monitors start dangling by power cords'],
  [500, 'Desk busts through 10th floor boardroom table'],
  [1000, 'Desk punctures roof tar and enters open sky'],
  [10000, 'Pigeons flutter in shock as desk enters clouds'],
  [100000, 'Airliner passenger snaps photo of desk outside'],
  [1000000, 'Desk docks peacefully with International Space Station'],
];

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function stakeLine(view: SceneView): [text: string, colour: string] {
  const crashed = view.phase === 'crashed';
  if (view.cashoutX100 !== null) {
    return [`Cashed out at ${formatX(view.cashoutX100)} · Safe in plush beanbag!`, '#6ee7b7'];
  }
  if (view.stake === null) {
    return [crashed ? 'Desk smashed steel girder · no credits lost' : 'Watching the lift · place a bet next round', '#94a3b8'];
  }
  if (crashed) return [`Smashed girder · ${credits(view.stake)} lost to the ceiling`, '#f87171'];
  return [`Riding high · ${credits(view.stake)} standing tall`, '#38bdf8'];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'chiptune', crash: 'boom' });
  let previousPhase: SceneView['phase'] | null = null;
  let previousCashout: number | null = null;
  let previousMilestone = 0;
  let lastBeepTime = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const cashedOut = view.cashoutX100 !== null;
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(view.currentX100 / 100) / 4);

    audio.update(view.phase, tension);
    const milestoneIdx = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;

    if (previousPhase !== null && running && cashedOut && previousCashout === null) {
      audio.cashout();
      audio.fx('pop', 0.8);
      audio.fx('cheer', 0.6);
    }
    if (crashed && previousPhase !== 'crashed') {
      audio.crash('boom', previousPhase === null || view.crashAge > 1500);
      audio.fx('clang', 0.9);
    }
    if (running && previousPhase === 'running') {
      if (milestoneIdx > previousMilestone) {
        audio.milestone(milestoneIdx);
        audio.fx('ratchet', 0.6);
      }
      if (now - lastBeepTime > Math.max(160, 800 - tension * 600)) {
        audio.fx('beep', 0.2 + tension * 0.4);
        lastBeepTime = now;
      }
    }
    previousPhase = view.phase;
    previousCashout = view.cashoutX100;
    previousMilestone = milestoneIdx;

    const crashSec = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 18 * clamp01(1 - crashSec / 0.7) ** 2 : running ? (1 + tension * 3.5) : 0;
    const shakeX = (Math.sin(now * 0.08) + Math.cos(now * 0.17)) * 0.5 * shake;
    const shakeY = (Math.cos(now * 0.09) - Math.sin(now * 0.14)) * 0.5 * shake;

    ctx.save();
    ctx.translate(shakeX, shakeY);

    // Environment background: transitions from office drywall to blue sky to deep cosmic purple
    const bgGrad = ctx.createLinearGradient(0, 0, 0, 540);
    if (depth < 0.25) {
      const p = depth / 0.25;
      bgGrad.addColorStop(0, '#1c1917');
      bgGrad.addColorStop(1, p > 0.5 ? '#1e293b' : '#292524');
    } else if (depth < 0.7) {
      bgGrad.addColorStop(0, '#0284c7');
      bgGrad.addColorStop(1, '#38bdf8');
    } else {
      bgGrad.addColorStop(0, '#09090b');
      bgGrad.addColorStop(0.6, '#1e1b4b');
      bgGrad.addColorStop(1, '#0284c7');
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 960, 540);

    // Stars / flying clouds / office dust debris
    const speed = running ? (120 + tension * 500) : crashed ? 10 : 25;
    const scroll = (view.elapsed * 0.001 * speed) % 540;
    ctx.save();
    for (let i = 0; i < 28; i++) {
      const px = ((i * 137.5) % 940) + 10;
      const py = (i * 49 + scroll) % 540;
      if (depth > 0.6) {
        ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#93c5fd';
        ctx.beginPath();
        ctx.arc(px, py, (i % 3) + 1, 0, Math.PI * 2);
        ctx.fill();
      } else if (depth > 0.2) {
        // Clouds rushing downwards
        ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
        ctx.beginPath();
        ctx.ellipse(px, py, 40 + (i % 4) * 20, 16, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Ceiling tiles / drywall crumbs
        ctx.fillStyle = i % 3 === 0 ? 'rgba(226, 232, 240, 0.4)' : 'rgba(203, 213, 225, 0.25)';
        ctx.fillRect(px, py, 6 + (i % 8), 12 + (i % 15));
      }
    }
    ctx.restore();

    // Telescoping Motorized Desk Legs
    const deskBaseY = 320 + Math.sin(now * 0.015) * (running ? (1.5 + tension * 3) : 0);
    const legX1 = 380;
    const legX2 = 580;
    const legExtensionCount = 5;

    ctx.save();
    for (let step = 0; step < legExtensionCount; step++) {
      const segW = 28 - step * 3;
      const segY = deskBaseY + 28 + step * 44;
      const segH = 540 - segY;
      ctx.fillStyle = step % 2 === 0 ? '#475569' : '#334155';
      ctx.fillRect(legX1 - segW / 2, segY, segW, segH);
      ctx.fillRect(legX2 - segW / 2, segY, segW, segH);
      // Telescoping joint ring
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(legX1 - (segW + 4) / 2, segY, segW + 4, 6);
      ctx.fillRect(legX2 - (segW + 4) / 2, segY, segW + 4, 6);
    }
    ctx.restore();

    // Motor control handset with glowing LED display
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(590, deskBaseY + 16, 42, 22);
    ctx.fillStyle = running ? '#ef4444' : '#22c55e';
    ctx.font = '700 9px monospace';
    const cmHeight = Math.floor(75 + (view.currentX100 - 100) * 1.8);
    ctx.fillText(`▲${cmHeight}cm`, 593, deskBaseY + 31);

    // Desk Top (Beveled ergonomic walnut slab)
    ctx.fillStyle = '#78350f';
    ctx.beginPath();
    ctx.roundRect(320, deskBaseY, 320, 24, 6);
    ctx.fill();
    ctx.fillStyle = '#92400e';
    ctx.fillRect(322, deskBaseY + 2, 316, 5);

    // Vibrating Dual Monitors
    const monVibe = running ? Math.sin(now * 0.04) * (1 + tension * 4) : 0;
    ctx.save();
    ctx.translate(0, monVibe);
    // Monitor arms
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(430, deskBaseY);
    ctx.lineTo(410, deskBaseY - 32);
    ctx.moveTo(530, deskBaseY);
    ctx.lineTo(550, deskBaseY - 32);
    ctx.stroke();

    // Monitor 1 (Left)
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(350, deskBaseY - 95, 78, 56);
    ctx.fillStyle = crashed ? '#450a0a' : '#1e3a8a';
    ctx.fillRect(353, deskBaseY - 92, 72, 50);
    // Spreadsheet on screen
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(357, deskBaseY - 86, 64, 4);
    ctx.fillRect(357, deskBaseY - 78, 48, 3);
    ctx.fillRect(357, deskBaseY - 72, 58, 3);

    // Monitor 2 (Right, dangling if high tension)
    const dangleRot = tension > 0.4 ? Math.sin(now * 0.01) * 0.25 : 0;
    ctx.save();
    ctx.translate(540, deskBaseY - 67);
    ctx.rotate(dangleRot);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-39, -28, 78, 56);
    ctx.fillStyle = crashed ? '#450a0a' : '#064e3b';
    ctx.fillRect(-36, -25, 72, 50);
    ctx.fillStyle = '#34d399';
    ctx.font = '700 8px monospace';
    ctx.fillText('ERR: ELEVATE', -30, -5);
    ctx.restore();
    ctx.restore();

    // Character or Cashout Beanbag
    if (cashedOut) {
      // Safe worker relaxing in plush orange beanbag on floating floor platform
      ctx.save();
      const beanX = 480;
      const beanY = 270;
      // Big plush beanbag
      ctx.fillStyle = '#ea580c';
      ctx.beginPath();
      ctx.ellipse(beanX, beanY + 20, 60, 42, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.ellipse(beanX - 8, beanY + 12, 45, 28, -0.1, 0, Math.PI * 2);
      ctx.fill();

      // Worker lounging
      ctx.fillStyle = '#0284c7'; // hoodie
      ctx.beginPath();
      ctx.arc(beanX, beanY - 5, 20, 0, Math.PI * 2);
      ctx.fill();
      // Head
      ctx.fillStyle = '#fed7aa';
      ctx.beginPath();
      ctx.arc(beanX, beanY - 26, 14, 0, Math.PI * 2);
      ctx.fill();
      // Sunglasses
      ctx.fillStyle = '#09090b';
      ctx.fillRect(beanX - 8, beanY - 28, 18, 5);
      // Iced latte in hand
      ctx.fillStyle = '#d97706';
      ctx.fillRect(beanX + 16, beanY - 14, 10, 16);
      ctx.strokeStyle = '#22c55e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(beanX + 21, beanY - 14);
      ctx.lineTo(beanX + 24, beanY - 24);
      ctx.stroke();
      ctx.restore();
    } else if (!crashed) {
      // Remote worker riding the desk
      const workX = 480;
      const workY = deskBaseY - 2;

      // Legs / slippers
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(workX - 16, workY - 48, 12, 48);
      ctx.fillRect(workX + 4, workY - 48, 12, 48);
      // Pink bunny slippers
      ctx.fillStyle = '#f472b6';
      ctx.beginPath();
      ctx.ellipse(workX - 10, workY, 10, 5, 0, 0, Math.PI * 2);
      ctx.ellipse(workX + 10, workY, 10, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Hoodie body (blowing in wind)
      ctx.fillStyle = '#0284c7';
      ctx.beginPath();
      ctx.roundRect(workX - 22, workY - 110, 44, 64, 8);
      ctx.fill();

      // Panicked Face
      ctx.fillStyle = '#fed7aa';
      ctx.beginPath();
      ctx.arc(workX, workY - 128, 18, 0, Math.PI * 2);
      ctx.fill();

      // Hair blowing upwards wildly
      ctx.fillStyle = '#7c2d12';
      ctx.beginPath();
      ctx.moveTo(workX - 16, workY - 138);
      ctx.lineTo(workX - 24, workY - 160 - tension * 18);
      ctx.lineTo(workX - 8, workY - 144);
      ctx.lineTo(workX + 2, workY - 168 - tension * 20);
      ctx.lineTo(workX + 10, workY - 142);
      ctx.lineTo(workX + 22, workY - 158 - tension * 16);
      ctx.lineTo(workX + 16, workY - 134);
      ctx.fill();

      // Wide eyes & mouth
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(workX - 6, workY - 130, 4, 0, Math.PI * 2);
      ctx.arc(workX + 6, workY - 130, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(workX - 6, workY - 130, 2, 0, Math.PI * 2);
      ctx.arc(workX + 6, workY - 130, 2, 0, Math.PI * 2);
      ctx.fill();
      // Screaming O mouth
      ctx.fillStyle = '#881337';
      ctx.beginPath();
      ctx.ellipse(workX, workY - 120, 4, 6 + tension * 4, 0, 0, Math.PI * 2);
      ctx.fill();

      // Lukewarm iced latte clutched in hand
      const latteX = workX + 24;
      const latteY = workY - 80;
      ctx.fillStyle = '#fed7aa';
      ctx.beginPath();
      ctx.arc(latteX, latteY, 6, 0, Math.PI * 2);
      ctx.fill();
      // Cup & lid
      ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.fillRect(latteX + 4, latteY - 14, 12, 18);
      ctx.fillStyle = '#78350f'; // Coffee liquid
      ctx.fillRect(latteX + 5, latteY - 6, 10, 9);
      // Green straw
      ctx.strokeStyle = '#22c55e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(latteX + 10, latteY - 14);
      ctx.lineTo(latteX + 14, latteY - 24);
      ctx.stroke();

      // Spill droplets floating upward
      if (tension > 0.3) {
        ctx.fillStyle = 'rgba(120, 53, 15, 0.85)';
        for (let d = 0; d < 4; d++) {
          const dy = (latteY - 28 - (d * 14 + (now * 0.1) % 40));
          ctx.beginPath();
          ctx.arc(latteX + 12 + Math.sin(d + now * 0.01) * 6, dy, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else {
      // Crashed: Colossal Steel Girder Impact & Debris
      ctx.save();
      // Steel I-beam across top
      ctx.fillStyle = '#b91c1c';
      ctx.fillRect(200, 110, 560, 36);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(200, 114, 560, 6);
      ctx.fillStyle = '#7f1d1d';
      ctx.fillRect(200, 140, 560, 6);

      // Yellow sparks & shards
      const shardAge = Math.min(crashSec, 1.2);
      for (let s = 0; s < 26; s++) {
        const ang = (s / 26) * Math.PI * 2;
        const dist = 50 + shardAge * 320;
        const sx = 480 + Math.cos(ang) * dist;
        const sy = 130 + Math.sin(ang) * (dist * 0.7);
        ctx.fillStyle = s % 2 === 0 ? '#facc15' : '#fb923c';
        ctx.beginPath();
        ctx.arc(sx, sy, Math.max(1, 6 * (1 - shardAge / 1.2)), 0, Math.PI * 2);
        ctx.fill();
      }

      // Flying iced latte spinning in orbit
      ctx.save();
      ctx.translate(480 + shardAge * 80, 130 - shardAge * 90);
      ctx.rotate(shardAge * 14);
      ctx.fillStyle = '#fed7aa';
      ctx.fillRect(-6, -10, 12, 18);
      ctx.strokeStyle = '#22c55e';
      ctx.strokeRect(-6, -10, 12, 18);
      ctx.restore();
      ctx.restore();
    }

    // Top HUD Title & Multiplier
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 24px system-ui, sans-serif';
    ctx.fillText('STANDING DESK LIFT', 480, 32);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 13px system-ui, sans-serif';
    ctx.fillText('MOTORIZED OVERRIDE · PUNCHING THROUGH FLOORS', 480, 54);

    // Huge Multiplier Display
    const multColor = crashed ? '#f87171' : cashedOut ? '#4ade80' : '#38bdf8';
    ctx.fillStyle = multColor;
    const pulse = running ? 1 + tension * 0.12 * Math.sin(now * 0.01) : 1;
    ctx.font = `900 ${Math.floor(76 * pulse)}px ui-monospace, monospace`;
    ctx.fillText(formatX(view.currentX100), 480, 120);

    // Current Milestone or Status Banner
    const milestoneCaption = running
      ? (MILESTONES[milestoneIdx - 1]?.[1] ?? 'Dual motors ascending at rated 1.4 in/s')
      : crashed
      ? 'CRUNCH! Hit structural steel girder — desk in low orbit'
      : view.phase === 'betting'
      ? 'Prepare desk elevation · place your bet'
      : 'Awaiting next motorized lift';

    ctx.fillStyle = '#ffffff';
    ctx.font = '600 17px system-ui, sans-serif';
    ctx.fillText(milestoneCaption, 480, 474);

    // Stake line
    const [line, colour] = stakeLine(view);
    ctx.fillStyle = colour;
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.fillText(line, 480, 508);

    ctx.restore();
  }

  return { draw };
}
