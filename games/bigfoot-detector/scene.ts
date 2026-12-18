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
  [120, 'AI locks green bounding box on hairy shoulders'],
  [150, 'Zero head bob detected across 24 frames'],
  [200, 'Arm-to-leg ratio exceeds human biomechanics'],
  [250, 'Suit creasing analysis returns absolute zero'],
  [300, 'Confidence score locks at 87.8% cryptid match'],
  [500, 'Neural nets verify authentic woodland footprints'],
  [1000, 'Cryptozoology Discord servers erupt in chaos'],
  [10000, 'Pentagon issues briefing on forest ape overlord'],
  [100000, 'Bigfoot designated sovereign biological entity'],
  [1000000, 'Sasquatch rings opening bell on Wall Street'],
];

const COLOURS = {
  bgDark: '#08130e',
  fog: '#1a3328',
  woodGreen: '#0f291e',
  neonGreen: '#39ff14',
  neonCyan: '#00e5ff',
  hudAmber: '#ffaa00',
  crashedRed: '#ff3344',
  suitBrown: '#3a271d',
  goldCert: '#ffd700',
  textLight: '#e6fffa',
  mutedText: '#7ea494',
};

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function stakeLine(view: SceneView): [text: string, colour: string] {
  const crashed = view.phase === 'crashed';
  if (view.cashoutX100 !== null) {
    return [`Verified Non-Human Entity! Cashed at ${formatX(view.cashoutX100)}`, COLOURS.neonGreen];
  }
  if (view.stake === null) {
    return [crashed ? 'Zip pull revealed · zero credits lost' : 'Scanning 16mm archives · spectator mode', COLOURS.mutedText];
  }
  if (crashed) return [`Costume exposed! Lost ${credits(view.stake)} in research grants`, COLOURS.crashedRed];
  return [`GPT-6 Analyzing · ${credits(view.stake)} riding on Sasquatch`, COLOURS.neonCyan];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'synthwave', crash: 'shatter' });

  let previousPhase: SceneView['phase'] | null = null;
  let previousCashout: number | null = null;
  let previousMilestone = 0;
  let lastCameraClick = 0;

  function drawTrees(ctx: CanvasRenderingContext2D, elapsed: number): void {
    const drift = (elapsed * 0.02) % 180;
    // Layer 1 - distant fog trunks
    ctx.fillStyle = '#0f221a';
    for (let x = -60; x < 1020; x += 110) {
      const rx = (x - drift * 0.5 + 1100) % 1060 - 50;
      ctx.fillRect(rx, 60, 28, 420);
      ctx.beginPath();
      ctx.moveTo(rx - 25, 140);
      ctx.lineTo(rx + 14, 80);
      ctx.lineTo(rx + 55, 140);
      ctx.fill();
    }
    // Layer 2 - midground redwood trunks
    ctx.fillStyle = '#0a1a13';
    for (let x = -80; x < 1040; x += 170) {
      const rx = (x - drift + 1200) % 1100 - 80;
      ctx.fillRect(rx, 30, 46, 460);
      ctx.fillRect(rx - 20, 180, 24, 8);
      ctx.fillRect(rx + 42, 260, 30, 9);
    }
    // Ferns and woodland floor
    ctx.fillStyle = '#06110c';
    ctx.fillRect(0, 410, 960, 130);
    ctx.fillStyle = '#0b261a';
    for (let i = 0; i < 960; i += 40) {
      ctx.beginPath();
      ctx.arc(i + ((elapsed * 0.03) % 40), 425, 22, 0, Math.PI);
      ctx.fill();
    }
  }

  function drawSasquatch(
    ctx: CanvasRenderingContext2D,
    bx: number,
    by: number,
    stride: number,
    crashed: boolean,
    cashedOut: boolean,
    zoomCrash: number
  ): void {
    ctx.save();
    ctx.translate(bx, by);
    if (crashed) {
      const zScale = 1 + zoomCrash * 2.5;
      ctx.scale(zScale, zScale);
    }

    const legSwing = Math.sin(stride) * 22;
    const armSwing = Math.sin(stride + Math.PI) * 26;
    const bodyBob = Math.abs(Math.sin(stride * 2)) * 6;

    // Faux-fur body tint
    ctx.fillStyle = crashed ? '#4a2c1f' : COLOURS.suitBrown;

    // Back leg
    ctx.lineWidth = 14;
    ctx.strokeStyle = '#271710';
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 30 - bodyBob);
    ctx.lineTo(-legSwing * 0.8, 65 - bodyBob);
    ctx.lineTo(-legSwing * 1.2 - 4, 105);
    ctx.stroke();

    // Torso (slouched, iconic 1967 frame 352 stride)
    ctx.beginPath();
    ctx.ellipse(4, 18 - bodyBob, 26, 38, 0.22, 0, Math.PI * 2);
    ctx.fill();

    // Back arm
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(10, -8 - bodyBob);
    ctx.lineTo(10 - armSwing * 0.7, 24 - bodyBob);
    ctx.lineTo(12 - armSwing, 58 - bodyBob);
    ctx.stroke();

    // Front leg
    ctx.strokeStyle = crashed ? '#5a3625' : '#331f16';
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.moveTo(-2, 30 - bodyBob);
    ctx.lineTo(legSwing * 0.8, 65 - bodyBob);
    ctx.lineTo(legSwing * 1.3 + 6, 105);
    ctx.stroke();

    // Head with conical cranium
    ctx.beginPath();
    ctx.ellipse(12, -28 - bodyBob, 17, 20, 0.28, 0, Math.PI * 2);
    ctx.fill();
    // Brow & Face silhouette looking back toward camera
    ctx.fillStyle = '#1a0f0a';
    ctx.beginPath();
    ctx.arc(6, -26 - bodyBob, 7, 0, Math.PI * 2);
    ctx.fill();

    // Front arm (iconic swing or polite wave if cashed out)
    ctx.strokeStyle = crashed ? '#5a3625' : '#3f2518';
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(-6, -6 - bodyBob);
    if (cashedOut) {
      // Friendly wave
      ctx.lineTo(-24, -28 + Math.sin(stride * 4) * 8);
      ctx.lineTo(-30, -50 + Math.sin(stride * 4) * 12);
    } else {
      ctx.lineTo(-6 + armSwing * 0.8, 26 - bodyBob);
      ctx.lineTo(-8 + armSwing * 1.2, 64 - bodyBob);
    }
    ctx.stroke();

    // CRASH DETAIL: The dreaded rental zipper pull tab!
    if (crashed && zoomCrash > 0.15) {
      ctx.strokeStyle = '#cccccc';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-6, -8 - bodyBob);
      ctx.lineTo(-12, 42 - bodyBob);
      ctx.stroke();

      // Shiny silver zipper pull tab tag
      ctx.fillStyle = '#f5f5f5';
      ctx.fillRect(-16, 20 - bodyBob, 9, 14);
      ctx.fillStyle = '#ff1122';
      ctx.font = 'bold 7px sans-serif';
      ctx.fillText('YKK', -12, 28 - bodyBob);

      // Hollywood rental tag label
      ctx.fillStyle = '#ffff66';
      ctx.fillRect(8, 4 - bodyBob, 46, 18);
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 1;
      ctx.strokeRect(8, 4 - bodyBob, 46, 18);
      ctx.fillStyle = '#000000';
      ctx.font = '600 7px sans-serif';
      ctx.fillText('PROP DEPT #142', 31, 14 - bodyBob);
    }

    ctx.restore();
  }

  function drawAITelemetry(
    ctx: CanvasRenderingContext2D,
    bx: number,
    by: number,
    tension: number,
    crashed: boolean,
    confidencePct: number
  ): void {
    const boxW = 120 + tension * 10;
    const boxH = 175;
    const left = bx - boxW / 2;
    const top = by - 70;

    const boxColor = crashed ? COLOURS.crashedRed : tension > 0.7 ? COLOURS.neonCyan : COLOURS.neonGreen;
    ctx.strokeStyle = boxColor;
    ctx.lineWidth = 2;

    // Corner brackets
    const cLen = 18;
    ctx.beginPath();
    // Top-left
    ctx.moveTo(left, top + cLen);
    ctx.lineTo(left, top);
    ctx.lineTo(left + cLen, top);
    // Top-right
    ctx.moveTo(left + boxW - cLen, top);
    ctx.lineTo(left + boxW, top);
    ctx.lineTo(left + boxW, top + cLen);
    // Bottom-left
    ctx.moveTo(left, top + boxH - cLen);
    ctx.lineTo(left, top + boxH);
    ctx.lineTo(left + cLen, top + boxH);
    // Bottom-right
    ctx.moveTo(left + boxW - cLen, top + boxH);
    ctx.lineTo(left + boxW, top + boxH);
    ctx.lineTo(left + boxW, top + boxH - cLen);
    ctx.stroke();

    // AI telemetry tags
    ctx.font = '10px ui-monospace, monospace';
    ctx.fillStyle = boxColor;
    ctx.fillText(`BIOPED_ID: 1967-PATTERSON`, left + 4, top - 18);
    ctx.fillText(`CONFIDENCE: ${confidencePct.toFixed(1)}%`, left + 4, top - 6);

    // Target crosshair
    ctx.beginPath();
    ctx.arc(bx + 4, by - 12, 12, 0, Math.PI * 2);
    ctx.moveTo(bx + 4, by - 28);
    ctx.lineTo(bx + 4, by + 4);
    ctx.moveTo(bx - 12, by - 12);
    ctx.lineTo(bx + 20, by - 12);
    ctx.stroke();

    // Skeletal telemetry wireframe
    ctx.save();
    ctx.strokeStyle = crashed ? 'rgba(255, 50, 50, 0.4)' : 'rgba(57, 255, 20, 0.4)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);
    ctx.strokeRect(left + 15, top + 15, boxW - 30, boxH - 30);
    ctx.restore();
  }

  function drawVignetteAndScanlines(ctx: CanvasRenderingContext2D, elapsed: number): void {
    // 16mm film scratches / grain
    ctx.fillStyle = 'rgba(255, 255, 255, 0.025)';
    const scratchX = (elapsed * 1.37) % 960;
    ctx.fillRect(scratchX, 0, 1.5, 540);
    const scratch2 = (elapsed * 2.81 + 450) % 960;
    ctx.fillRect(scratch2, 0, 1, 540);

    // Scanlines
    ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
    for (let y = 0; y < 540; y += 4) {
      ctx.fillRect(0, y, 960, 1);
    }

    // Outer CRT / 16mm vignette
    const grad = ctx.createRadialGradient(480, 270, 240, 480, 270, 500);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, 'rgba(0,0,0,0.72)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 960, 540);
  }

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, _now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const cashedOut = view.cashoutX100 !== null;
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(view.currentX100 / 100) / 3);

    audio.update(view.phase, tension);
    const milestoneCount = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;

    // Sound triggers
    if (previousPhase !== null && running && cashedOut && previousCashout === null) {
      audio.cashout();
      audio.fx('kaching', 0.85);
    }
    if (crashed && previousPhase !== 'crashed') {
      audio.crash('shatter', previousPhase === null || view.crashAge > 1500);
      audio.fx('gasp', 0.9);
    }
    if (running && previousPhase === 'running') {
      if (milestoneCount > previousMilestone) {
        audio.milestone(milestoneCount);
        audio.fx('camera', 0.7);
      }
      if (view.elapsed - lastCameraClick > 950 - tension * 550) {
        audio.fx('click', 0.25 + 0.3 * tension);
        lastCameraClick = view.elapsed;
      }
    }

    previousPhase = view.phase;
    previousCashout = view.cashoutX100;
    previousMilestone = milestoneCount;

    const crashAgeSec = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 14 * clamp01(1 - crashAgeSec / 0.5) ** 2 : 0;
    const zoomCrash = crashed ? clamp01(crashAgeSec / 0.6) : 0;

    ctx.save();
    ctx.fillStyle = COLOURS.bgDark;
    ctx.fillRect(0, 0, 960, 540);

    // Screen shake
    if (shake > 0) {
      ctx.translate((Math.random() - 0.5) * shake * 2, (Math.random() - 0.5) * shake * 2);
    }

    // Foggy Redwood background
    drawTrees(ctx, view.elapsed);

    // Cryptid position: walking from left to right, centered around middle
    const walkStride = view.elapsed * 0.0055;
    const cryptidX = 480 + (cashedOut ? Math.min(260, (view.elapsed % 4000) * 0.08) : 0);
    const cryptidY = 320;

    // Draw Subject
    drawSasquatch(ctx, cryptidX, cryptidY, walkStride, crashed, cashedOut, zoomCrash);

    // AI Neural Bounding Box & HUD
    const confidencePct = Math.min(99.9, 42.0 + tension * 52.0 + depth * 5.9);
    if (!crashed || zoomCrash < 0.7) {
      drawAITelemetry(ctx, cryptidX, cryptidY, tension, crashed, confidencePct);
    }

    // Vintage Film & Scanline overlay
    drawVignetteAndScanlines(ctx, view.elapsed);

    // Top Header
    ctx.textAlign = 'center';
    ctx.fillStyle = COLOURS.neonGreen;
    ctx.font = '900 30px ui-monospace, monospace';
    ctx.fillText('BIGFOOT DETECTOR · GPT-6 CRYPTID TELEMETRY', 480, 48);

    ctx.fillStyle = COLOURS.mutedText;
    ctx.font = '500 15px system-ui, sans-serif';
    ctx.fillText('BLUFF CREEK, CA (1967) · 16MM RESTORATION REEL 04', 480, 72);

    // Multiplier readouts
    const multColor = crashed ? COLOURS.crashedRed : cashedOut ? COLOURS.neonGreen : COLOURS.neonCyan;
    ctx.fillStyle = multColor;
    ctx.font = '900 78px ui-monospace, monospace';
    ctx.fillText(formatX(view.currentX100), 480, 155);

    // Confidence meter bar
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(330, 185, 300, 14);
    ctx.fillStyle = crashed ? COLOURS.crashedRed : tension > 0.8 ? '#ffaa00' : COLOURS.neonGreen;
    ctx.fillRect(332, 187, (300 - 4) * clamp01(confidencePct / 100), 10);
    ctx.strokeStyle = '#275240';
    ctx.strokeRect(330, 185, 300, 14);

    // Milestones caption
    const activeMilestone = running ? MILESTONES[milestoneCount - 1] : undefined;
    const milestoneText = crashed
      ? 'FRAME 142 CRASH: RENTAL GORILLA SUIT ZIPPER DETECTED'
      : (activeMilestone?.[1] ?? (view.phase === 'betting' ? 'Calibrating neural motion trackers...' : 'Feed Patterson film to initiate neural audit'));

    ctx.fillStyle = crashed ? COLOURS.crashedRed : COLOURS.textLight;
    ctx.font = '600 21px system-ui, sans-serif';
    ctx.fillText(milestoneText, 480, 442, 900);

    // Cashout Non-Human Biological Certificate banner
    if (cashedOut) {
      ctx.fillStyle = 'rgba(10, 36, 26, 0.94)';
      ctx.strokeStyle = COLOURS.goldCert;
      ctx.lineWidth = 3;
      ctx.fillRect(230, 218, 500, 56);
      ctx.strokeRect(230, 218, 500, 56);

      ctx.fillStyle = COLOURS.goldCert;
      ctx.font = 'bold 15px ui-monospace, monospace';
      ctx.fillText('★ OFFICIAL CERTIFICATE OF NON-HUMAN BIOLOGY ★', 480, 238);
      ctx.fillStyle = COLOURS.textLight;
      ctx.font = '500 13px system-ui, sans-serif';
      ctx.fillText('Peer-reviewed cryptid proof published · Sasquatch waves goodbye', 480, 258);
    }

    // Stake line
    const [statusMsg, statusCol] = stakeLine(view);
    ctx.fillStyle = statusCol;
    ctx.font = '700 24px system-ui, sans-serif';
    ctx.fillText(statusMsg, 480, 488);

    ctx.restore();
  }

  return { draw };
}
