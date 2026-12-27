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
  [120, 'Microwave hums as frost melts away'],
  [150, 'Tiny sizzles leak from the crimped edge'],
  [200, 'Crust inflates into a tight dough ball'],
  [250, 'Sauce begins bubbling through micro fissures'],
  [300, 'Turntable spins faster as steam vents hiss'],
  [500, 'Core temp reaches surface of the sun'],
  [1000, 'Red marinara flares scorch the magnetron'],
  [10000, 'Corporate R&D engineers scream at radar glass'],
  [100000, 'Crust reaches nuclear containment threshold'],
  [1000000, 'Pure cheesy plasma achieves fusion ignition'],
];

const COLOURS = {
  bg: '#121318',
  panel: '#1e222d',
  chamber: '#282c37',
  cavityDark: '#1a1c23',
  microwaveGlow: 'rgba(255, 175, 45, 0.28)',
  accent: '#ffb300',
  crashed: '#ff3d47',
  cashedOut: '#4be59c',
  cheese: '#ffd54f',
  sauce: '#d32f2f',
  crustBase: '#d49b52',
  crustPuff: '#e86134',
  text: '#f8fafc',
  muted: '#8f9ba8',
};

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function stakeLine(view: SceneView): [string, string] {
  if (view.cashoutX100 !== null) {
    const note = view.phase === 'crashed' ? 'safely plated' : 'tongs secured';
    return [`Extracted at ${formatX(view.cashoutX100)} · ${note}!`, COLOURS.cashedOut];
  }
  if (view.stake === null) {
    return [view.phase === 'crashed' ? 'Pocket detonated · spectator only' : 'Microwave idling · watching test', COLOURS.muted];
  }
  if (view.phase === 'crashed') {
    return [`Blown out! ${credits(view.stake)} lost to the cheese blast`, COLOURS.crashed];
  }
  return [`Baking snack · ${credits(view.stake)} on turntable`, COLOURS.accent];
}

interface SauceSplat {
  x: number;
  y: number;
  r: number;
  cheese: boolean;
}

const SPLATS: SauceSplat[] = [
  { x: 340, y: 220, r: 68, cheese: false },
  { x: 490, y: 190, r: 92, cheese: true },
  { x: 570, y: 270, r: 54, cheese: false },
  { x: 260, y: 310, r: 42, cheese: true },
  { x: 620, y: 170, r: 58, cheese: false },
  { x: 420, y: 340, r: 76, cheese: false },
  { x: 380, y: 160, r: 45, cheese: true },
  { x: 530, y: 360, r: 62, cheese: true },
];

export function createScene(): Scene {
  const audio = pageAudio({ style: 'chiptune', crash: 'pop' });
  let prevPhase: SceneView['phase'] | null = null;
  let prevCashout: number | null = null;
  let prevMilestone = 0;
  let prevBeepSec = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, _now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(view.currentX100 / 100) / 3);

    audio.update(view.phase, tension);
    const milestoneCount = MILESTONES.filter(([x]) => view.currentX100 >= x).length;

    if (prevPhase !== null && running && view.cashoutX100 !== null && prevCashout === null) {
      audio.cashout();
      audio.fx('clang', 0.6);
    }
    if (crashed && prevPhase !== 'crashed') {
      audio.crash('pop', prevPhase === null || view.crashAge > 1500);
      audio.fx('boom', 0.85);
    }
    if (running && prevPhase === 'running') {
      if (milestoneCount > prevMilestone) {
        audio.milestone(milestoneCount);
        audio.fx('bubble', 0.5 + 0.5 * tension);
      }
      const sec = Math.floor(view.elapsed / 450);
      if (sec > prevBeepSec) {
        prevBeepSec = sec;
        if (tension > 0.4) audio.fx('hiss', 0.3 + 0.6 * tension);
      }
    }
    prevPhase = view.phase;
    prevCashout = view.cashoutX100;
    prevMilestone = milestoneCount;

    const crashAgeSec = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 18 * clamp01(1 - crashAgeSec / 0.6) ** 2 : running ? tension * 3 * Math.sin(view.elapsed * 0.05) : 0;
    const shakeX = shake * Math.sin(crashAgeSec * 80 + view.elapsed * 0.04);
    const shakeY = shake * Math.cos(crashAgeSec * 60 + view.elapsed * 0.03);

    ctx.save();
    ctx.translate(shakeX, shakeY);

    // 1. Exterior Microwave Body
    ctx.fillStyle = COLOURS.bg;
    ctx.fillRect(-20, -20, 1000, 580);

    ctx.fillStyle = COLOURS.panel;
    ctx.strokeStyle = '#323745';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(40, 24, 880, 492, 16);
    ctx.fill();
    ctx.stroke();

    // 2. Interior Cooking Cavity
    const cavityX = 70;
    const cavityY = 50;
    const cavityW = 620;
    const cavityH = 440;

    const chamberGrad = ctx.createRadialGradient(
      cavityX + cavityW * 0.5, cavityY + cavityH * 0.45, 50,
      cavityX + cavityW * 0.5, cavityY + cavityH * 0.45, 360
    );
    chamberGrad.addColorStop(0, '#363d4e');
    chamberGrad.addColorStop(1, COLOURS.cavityDark);
    ctx.fillStyle = chamberGrad;
    ctx.fillRect(cavityX, cavityY, cavityW, cavityH);

    // Cavity Depth Perspective
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cavityX, cavityY);
    ctx.lineTo(cavityX + 80, cavityY + 70);
    ctx.lineTo(cavityX + cavityW - 80, cavityY + 70);
    ctx.lineTo(cavityX + cavityW, cavityY);
    ctx.moveTo(cavityX, cavityY + cavityH);
    ctx.lineTo(cavityX + 80, cavityY + cavityH - 70);
    ctx.lineTo(cavityX + cavityW - 80, cavityY + cavityH - 70);
    ctx.lineTo(cavityX + cavityW, cavityY + cavityH);
    ctx.stroke();

    // Overheating Magnetron Heat Glow
    if (running || crashed) {
      const heatIntensity = crashed ? Math.max(0, 1 - crashAgeSec * 2) : 0.3 + 0.7 * tension;
      const glowGrad = ctx.createRadialGradient(380, 100, 20, 380, 280, 320);
      glowGrad.addColorStop(0, `rgba(255, 140, 40, ${0.45 * heatIntensity})`);
      glowGrad.addColorStop(0.5, `rgba(255, 60, 20, ${0.2 * heatIntensity})`);
      glowGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glowGrad;
      ctx.fillRect(cavityX, cavityY, cavityW, cavityH);
    }

    // Top Waveguide / Magnetron Grill
    ctx.fillStyle = '#1c1f28';
    ctx.fillRect(280, cavityY + 8, 200, 14);
    ctx.fillStyle = running && tension > 0.7 ? '#ff5722' : '#2b303e';
    for (let g = 0; g < 9; g++) {
      ctx.fillRect(290 + g * 20, cavityY + 11, 12, 8);
    }

    // 3. Rotating Turntable Tray
    const plateCenterX = cavityX + cavityW * 0.5;
    const plateCenterY = 360;
    const plateRadiusX = 220;
    const plateRadiusY = 56;
    const spinSpeed = running ? (0.002 + tension * 0.008) : 0.001;
    const spinAngle = view.elapsed * spinSpeed;

    // Turntable Base & Glass
    ctx.fillStyle = '#181b22';
    ctx.beginPath();
    ctx.ellipse(plateCenterX, plateCenterY + 12, plateRadiusX, plateRadiusY, 0, 0, Math.PI * 2);
    ctx.fill();

    const glassGrad = ctx.createLinearGradient(plateCenterX - plateRadiusX, 0, plateCenterX + plateRadiusX, 0);
    glassGrad.addColorStop(0, 'rgba(160, 210, 240, 0.25)');
    glassGrad.addColorStop(0.5, 'rgba(230, 245, 255, 0.45)');
    glassGrad.addColorStop(1, 'rgba(160, 210, 240, 0.25)');
    ctx.fillStyle = glassGrad;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(plateCenterX, plateCenterY, plateRadiusX, plateRadiusY, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 4. Protagonist: Overclocked Pizza Pocket
    const pocketY = plateCenterY - 18 + (running ? Math.sin(view.elapsed * 0.02) * (2 + 4 * tension) : 0);
    const scaleBase = 1 + tension * 0.55 + depth * 0.2;
    const squish = running ? 1 + Math.sin(view.elapsed * 0.025) * (0.04 * tension) : 1;
    const pocketW = 76 * scaleBase * squish;
    const pocketH = (44 + tension * 32) * scaleBase / squish;
    const angleTilt = Math.sin(spinAngle) * 0.25;

    ctx.save();
    ctx.translate(plateCenterX, pocketY);
    ctx.rotate(angleTilt);

    if (!crashed || crashAgeSec < 0.12) {
      // Golden / Blistered Dough
      const doughGrad = ctx.createRadialGradient(-pocketW * 0.2, -pocketH * 0.2, 5, 0, 0, pocketW);
      if (tension < 0.4) {
        doughGrad.addColorStop(0, '#fbe09b');
        doughGrad.addColorStop(0.6, COLOURS.crustBase);
        doughGrad.addColorStop(1, '#b07228');
      } else {
        doughGrad.addColorStop(0, '#ffc17a');
        doughGrad.addColorStop(0.5, COLOURS.crustPuff);
        doughGrad.addColorStop(1, '#9b1e10');
      }

      // Pillow / Dough body
      ctx.fillStyle = doughGrad;
      ctx.strokeStyle = tension > 0.5 ? '#ffe082' : '#935817';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(-pocketW, -pocketH, pocketW * 2, pocketH * 2, 22 + tension * 12);
      ctx.fill();
      ctx.stroke();

      // Crimped Edge Ridges
      ctx.fillStyle = 'rgba(110, 50, 10, 0.45)';
      const crimps = 7;
      for (let i = 0; i < crimps; i++) {
        const cx = -pocketW * 0.75 + (i / (crimps - 1)) * (pocketW * 1.5);
        ctx.fillRect(cx - 3, pocketH - 8, 6, 9);
        ctx.fillRect(cx - 3, -pocketH - 1, 6, 9);
      }

      // Sauce fissures & blister spots
      if (tension > 0.2) {
        ctx.fillStyle = COLOURS.sauce;
        ctx.beginPath();
        ctx.arc(-pocketW * 0.35, -pocketH * 0.15, 6 + tension * 8, 0, Math.PI * 2);
        ctx.arc(pocketW * 0.2, pocketH * 0.25, 5 + tension * 9, 0, Math.PI * 2);
        ctx.arc(pocketW * 0.3, -pocketH * 0.2, 4 + tension * 6, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = COLOURS.cheese;
        ctx.beginPath();
        ctx.arc(-pocketW * 0.35, -pocketH * 0.15, 2 + tension * 3, 0, Math.PI * 2);
        ctx.arc(pocketW * 0.2, pocketH * 0.25, 2 + tension * 4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Steam Vents
      if (running && tension > 0.15) {
        ctx.fillStyle = `rgba(255, 255, 255, ${0.4 + 0.5 * tension})`;
        const steamShift = (view.elapsed * 0.08) % 24;
        ctx.beginPath();
        ctx.arc(-pocketW * 0.4, -pocketH - 10 - steamShift, 6 + steamShift * 0.4, 0, Math.PI * 2);
        ctx.arc(pocketW * 0.35, -pocketH - 14 - steamShift, 8 + steamShift * 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Scorched smoking crater on turntable after blast
      ctx.fillStyle = 'rgba(40, 20, 15, 0.8)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 48, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#b71c1c';
      ctx.beginPath();
      ctx.arc(-10, -3, 8, 0, Math.PI * 2);
      ctx.arc(14, 4, 11, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 5. Cashout Celebration: Tongs + Paper Plate with Ranch
    if (view.cashoutX100 !== null) {
      const plateSlide = Math.min(1, running ? (view.elapsed % 1000) / 300 : 1);
      const tongsY = 160 + (1 - plateSlide) * -100;
      // Chrome Tongs
      ctx.strokeStyle = '#e0e6ed';
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(plateCenterX - 55, tongsY);
      ctx.lineTo(plateCenterX - 35, plateCenterY - 24);
      ctx.moveTo(plateCenterX + 55, tongsY);
      ctx.lineTo(plateCenterX + 35, plateCenterY - 24);
      ctx.stroke();

      // Dipping Sauce Cup (Cold Ranch)
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(plateCenterX + 120, plateCenterY - 20, 26, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e8f5e9';
      ctx.beginPath();
      ctx.ellipse(plateCenterX + 120, plateCenterY - 22, 20, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2e7d32';
      ctx.fillRect(plateCenterX + 117, plateCenterY - 24, 3, 3);
      ctx.fillRect(plateCenterX + 123, plateCenterY - 21, 2, 2);
    }

    // 6. Crash Blast: Marinara & Cheese Splatters Across Microwave Glass
    if (crashed) {
      const blastProgress = clamp01(crashAgeSec / 0.25);
      const fadeProgress = clamp01(1 - (crashAgeSec - 2.0) / 1.5);
      ctx.save();
      ctx.globalAlpha = blastProgress * fadeProgress;
      for (const splat of SPLATS) {
        ctx.fillStyle = splat.cheese ? '#ffca28' : '#c62828';
        ctx.beginPath();
        ctx.arc(splat.x, splat.y, splat.r * blastProgress, 0, Math.PI * 2);
        ctx.fill();
        // Droplets
        ctx.beginPath();
        ctx.arc(splat.x + splat.r * 0.6, splat.y + splat.r * 0.9, splat.r * 0.2, 0, Math.PI * 2);
        ctx.arc(splat.x - splat.r * 0.5, splat.y + splat.r * 0.7, splat.r * 0.16, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Microwave Glass Mesh Pattern (subtle dots)
    ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
    for (let py = cavityY + 10; py < cavityY + cavityH; py += 16) {
      for (let px = cavityX + 10; px < cavityX + cavityW; px += 16) {
        ctx.fillRect(px, py, 2, 2);
      }
    }

    // 7. Right Side Overclock Control Panel
    const panelX = 708;
    const panelY = 50;
    const panelW = 194;
    const panelH = 440;

    ctx.fillStyle = '#171922';
    ctx.strokeStyle = '#2b3140';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(panelX, panelY, panelW, panelH, 12);
    ctx.fill();
    ctx.stroke();

    // Lab Badge
    ctx.fillStyle = COLOURS.accent;
    ctx.font = '800 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('CRUST BURST LAB', panelX + panelW * 0.5, panelY + 30);
    ctx.fillStyle = COLOURS.muted;
    ctx.font = '600 10px system-ui, sans-serif';
    ctx.fillText('RADAR RANGE MK-IV', panelX + panelW * 0.5, panelY + 46);

    // Multiplier LED Bezel
    ctx.fillStyle = '#0a0b0e';
    ctx.strokeStyle = '#282f3d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(panelX + 12, panelY + 64, panelW - 24, 76, 8);
    ctx.fill();
    ctx.stroke();

    const multColor = crashed ? COLOURS.crashed : view.cashoutX100 !== null ? COLOURS.cashedOut : COLOURS.accent;
    ctx.fillStyle = multColor;
    ctx.font = '700 38px ui-monospace, monospace';
    ctx.fillText(formatX(view.currentX100), panelX + panelW * 0.5, panelY + 114);

    // Wattage / Magnetron Output Bar
    ctx.fillStyle = COLOURS.muted;
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.fillText('CORE WATTAGE', panelX + panelW * 0.5, panelY + 168);

    const wattWatts = Math.floor(1000 + tension * 49000);
    ctx.fillStyle = tension > 0.8 ? '#ff3d47' : '#ffa000';
    ctx.font = '700 13px ui-monospace, monospace';
    ctx.fillText(`${wattWatts.toLocaleString()} W`, panelX + panelW * 0.5, panelY + 186);

    // Thermal Bar Meter
    ctx.fillStyle = '#222836';
    ctx.fillRect(panelX + 18, panelY + 200, panelW - 36, 12);
    const meterFill = (panelW - 36) * tension;
    ctx.fillStyle = tension > 0.75 ? '#ff1744' : tension > 0.4 ? '#ff9100' : '#00e676';
    ctx.fillRect(panelX + 18, panelY + 200, meterFill, 12);

    // Push Buttons
    const buttonLabels = ['DEFROST', 'POPCORN', 'PIZZA', 'MELT', 'TURBO', 'STOP'];
    for (let b = 0; b < buttonLabels.length; b++) {
      const bx = panelX + 22 + (b % 2) * 80;
      const by = panelY + 236 + Math.floor(b / 2) * 44;
      ctx.fillStyle = b === 4 ? '#d32f2f' : b === 5 ? '#37474f' : '#232938';
      ctx.beginPath();
      ctx.roundRect(bx, by, 70, 32, 6);
      ctx.fill();
      ctx.fillStyle = '#cfd8dc';
      ctx.font = '700 9px system-ui, sans-serif';
      const label = buttonLabels[b];
      if (label) ctx.fillText(label, bx + 35, by + 19);
    }

    // Door Latch release
    ctx.fillStyle = '#2f3647';
    ctx.fillRect(panelX + 22, panelY + 380, panelW - 44, 38);
    ctx.fillStyle = '#90a4ae';
    ctx.font = '700 11px system-ui, sans-serif';
    ctx.fillText('DOOR RELEASE', panelX + panelW * 0.5, panelY + 403);

    // 8. Main HUD Overlay & Captions
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const activeMilestone = running ? MILESTONES[milestoneCount - 1] : undefined;
    const caption = activeMilestone ? activeMilestone[1] : (crashed ? 'CRITICAL CONTAINMENT BREACH' : 'OVERCLOCKED MICROWAVE LAB');
    ctx.fillStyle = crashed ? COLOURS.crashed : COLOURS.text;
    ctx.font = '600 21px system-ui, sans-serif';
    ctx.fillText(caption, cavityX + cavityW * 0.5, cavityY + 34, cavityW - 40);

    // Bottom Stake Line
    const [lineText, lineCol] = stakeLine(view);
    ctx.fillStyle = lineCol;
    ctx.font = '600 23px system-ui, sans-serif';
    ctx.fillText(lineText, cavityX + cavityW * 0.5, 458, cavityW - 20);

    ctx.restore();
  }

  return { draw };
}
