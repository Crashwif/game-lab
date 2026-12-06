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
  bg: '#0c0a14',
  gymFloor: '#181224',
  mirrorTint: 'rgba(235, 77, 180, 0.12)',
  powderPink: '#ff2a8d',
  powderGlow: '#ff77c6',
  toxicLime: '#44ff77',
  skin: '#e59a68',
  skinShadow: '#b86c42',
  tankTop: '#ffd000',
  vein: '#00e5ff',
  accent: '#ff2a8d',
  crashed: '#ff3b56',
  cashedOut: '#00ffa3',
  waterBlue: '#00d0ff',
  gold: '#ffcc00',
  white: '#ffffff',
  muted: '#8e86a8',
};

const MILESTONES: [x100: number, caption: string][] = [
  [120, 'Single scoop drops down raw with zero water'],
  [150, 'Beta-alanine tingles start itching his forehead'],
  [200, 'Second scoop heaps on as pupils dilate wildly'],
  [250, 'Heart monitor watch begins beeping furiously'],
  [300, 'Sparks arc between his trembling shaker cup teeth'],
  [500, 'Gym mirrors rattle to his pulsating bass aura'],
  [1000, 'Third scoop swallowed dry without flinching once'],
  [10000, 'Temporal workout realm bends under pure taurine'],
  [100000, 'He sees soundwaves vibrating off dumbbell racks'],
  [1000000, 'Ascends into an ethereal cloud of pure creatine'],
];

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function stakeLine(view: SceneView): [text: string, colour: string] {
  const crashed = view.phase === 'crashed';
  if (view.cashoutX100 !== null) {
    return [`Hydrated & flexed at ${formatX(view.cashoutX100)} · ${crashed ? 'Dodged the chalk cloud!' : 'Electrolytes secured!'}`, COLOURS.cashedOut];
  }
  if (view.stake === null) {
    return [crashed ? 'Watched him choke on raw dust · no credits lost' : 'Watching the dry scoop madness · no credits riding', COLOURS.muted];
  }
  if (crashed) return [`Lost ${credits(view.stake)} in the pink powder storm!`, COLOURS.crashed];
  return [`Downing raw dust with ${credits(view.stake)} riding!`, COLOURS.tankTop];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'hardstyle', crash: 'static' });

  let previousPhase: SceneView['phase'] | null = null;
  let previousCashout: number | null = null;
  let previousMilestone = 0;
  let lastBeatSec = -1;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, _now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(Math.max(1, view.currentX100 / 100)) / 3);
    const milestoneIdx = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;
    const isCashed = view.cashoutX100 !== null;

    audio.update(view.phase, tension);

    if (previousPhase !== null && running && isCashed && previousCashout === null) {
      audio.cashout();
      audio.fx('glug', 0.9);
      audio.fx('cheer', 0.6);
    }
    if (crashed && previousPhase !== 'crashed') {
      audio.crash('static', previousPhase === null || view.crashAge > 1500);
      audio.fx('spray', 1.0);
      audio.fx('cough' as never, 0.8);
    }
    if (running && previousPhase === 'running') {
      if (milestoneIdx > previousMilestone) {
        audio.milestone(milestoneIdx);
        audio.fx('zap', 0.7);
      }
      const beatRate = 1.2 + 3.0 * tension;
      const currentBeat = Math.floor((view.elapsed / 1000) * beatRate);
      if (currentBeat > lastBeatSec && !isCashed) {
        lastBeatSec = currentBeat;
        audio.fx('heartbeat', 0.35 + 0.65 * tension);
      }
    }

    previousPhase = view.phase;
    previousCashout = view.cashoutX100;
    previousMilestone = milestoneIdx;

    const crashSec = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const screenShake = crashed
      ? 14 * clamp01(1 - crashSec / 0.8) ** 2
      : running
      ? tension * 4.5 * (Math.sin(view.elapsed * 0.04) > 0.3 ? 1 : -1)
      : 0;

    ctx.save();
    ctx.translate(
      screenShake * Math.sin(view.elapsed * 0.09),
      screenShake * Math.cos(view.elapsed * 0.07)
    );

    // 1. Gym Background with Neon & Mirrors
    const strobe = running ? Math.sin(view.elapsed * (0.015 + 0.03 * tension)) : 0;
    ctx.fillStyle = COLOURS.bg;
    ctx.fillRect(0, 0, 960, 540);

    // Strobe light wall wash
    if (running && tension > 0.3) {
      ctx.fillStyle = strobe > 0.5 ? 'rgba(255, 42, 141, 0.15)' : 'rgba(0, 229, 255, 0.1)';
      ctx.fillRect(0, 0, 960, 340);
    }

    // Mirror backdrop panels
    ctx.fillStyle = COLOURS.mirrorTint;
    for (let i = 0; i < 5; i++) {
      ctx.fillRect(40 + i * 180, 40, 160, 300);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.strokeRect(40 + i * 180, 40, 160, 300);
    }

    // Gym Dumbbell Rack Silhouette on sides
    ctx.fillStyle = '#1c152a';
    ctx.fillRect(20, 260, 140, 80);
    ctx.fillRect(800, 260, 140, 80);
    ctx.fillStyle = '#3a2e54';
    for (let r = 0; r < 3; r++) {
      ctx.beginPath();
      ctx.arc(45 + r * 45, 275, 14, 0, Math.PI * 2);
      ctx.arc(825 + r * 45, 275, 14, 0, Math.PI * 2);
      ctx.fill();
    }

    // Rubber Gym Floor
    const floorGrad = ctx.createLinearGradient(0, 340, 0, 540);
    floorGrad.addColorStop(0, '#241a35');
    floorGrad.addColorStop(1, '#110c1a');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, 340, 960, 200);

    // Neon floor grid lines
    ctx.strokeStyle = running && strobe > 0 ? COLOURS.powderPink : 'rgba(142, 134, 168, 0.2)';
    ctx.lineWidth = 1.5;
    for (let x = 60; x < 960; x += 110) {
      ctx.beginPath();
      ctx.moveTo(x, 340);
      ctx.lineTo(480 + (x - 480) * 1.6, 540);
      ctx.stroke();
    }

    // Center Stage: The Gym Bro Protagonist
    const jitter = running && !isCashed ? (Math.random() - 0.5) * (4 + 14 * tension) : 0;
    const broX = 480 + jitter;
    const broY = 320 + (running ? Math.sin(view.elapsed * 0.012) * 5 : 0);

    if (isCashed) {
      // CASH OUT ESCAPE: Chugging giant blue water bottle & flexing!
      // Golden spotlight
      const spotGrad = ctx.createRadialGradient(broX, broY - 50, 20, broX, broY - 50, 240);
      spotGrad.addColorStop(0, 'rgba(255, 220, 80, 0.45)');
      spotGrad.addColorStop(1, 'rgba(255, 220, 80, 0)');
      ctx.fillStyle = spotGrad;
      ctx.beginPath();
      ctx.arc(broX, broY - 50, 240, 0, Math.PI * 2);
      ctx.fill();

      // Huge bicep flexing pose
      ctx.fillStyle = COLOURS.skin;
      // Left arm flexed high
      ctx.beginPath();
      ctx.arc(broX - 65, broY - 40, 22, 0, Math.PI * 2);
      ctx.arc(broX - 45, broY - 15, 19, 0, Math.PI * 2);
      ctx.fill();
      // Right arm chugging huge jug
      ctx.beginPath();
      ctx.arc(broX + 50, broY - 20, 20, 0, Math.PI * 2);
      ctx.fill();

      // Torso in yellow tank top
      ctx.fillStyle = COLOURS.tankTop;
      ctx.beginPath();
      ctx.moveTo(broX - 35, broY - 10);
      ctx.lineTo(broX + 35, broY - 10);
      ctx.lineTo(broX + 25, broY + 70);
      ctx.lineTo(broX - 25, broY + 70);
      ctx.closePath();
      ctx.fill();

      // Head smiling, sunglasses
      ctx.fillStyle = COLOURS.skin;
      ctx.beginPath();
      ctx.arc(broX, broY - 45, 26, 0, Math.PI * 2);
      ctx.fill();
      // Sunglasses
      ctx.fillStyle = '#111';
      ctx.fillRect(broX - 20, broY - 52, 40, 10);

      // Ice Water Jug
      ctx.fillStyle = 'rgba(0, 208, 255, 0.85)';
      ctx.fillRect(broX + 40, broY - 65, 34, 46);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(broX + 50, broY - 73, 14, 8);
      // Water splashes
      ctx.strokeStyle = COLOURS.waterBlue;
      ctx.lineWidth = 3;
      for (let s = 0; s < 5; s++) {
        const sa = s * 0.7 + view.elapsed * 0.005;
        ctx.beginPath();
        ctx.moveTo(broX + 55, broY - 60);
        ctx.lineTo(broX + 55 + Math.cos(sa) * 24, broY - 60 + Math.sin(sa) * 20);
        ctx.stroke();
      }
    } else if (crashed) {
      // CRASH ENDING: Uncontrollable coughing eruption of neon pink chalk dust!
      const burstAge = clamp01(crashSec / 1.5);
      // Protagonist doubled over, coughing
      ctx.fillStyle = COLOURS.skinShadow;
      ctx.beginPath();
      ctx.ellipse(broX, broY + 15, 35, 22, -0.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = COLOURS.tankTop;
      ctx.beginPath();
      ctx.ellipse(broX + 15, broY + 30, 28, 38, -0.2, 0, Math.PI * 2);
      ctx.fill();

      // Giant radioactive pink chalk dust explosion
      const puffCount = 32;
      for (let p = 0; p < puffCount; p++) {
        const seed = p * 42.13;
        const speed = 40 + (p % 7) * 35;
        const angle = -Math.PI * 0.85 + (p / puffCount) * Math.PI * 1.7;
        const dist = burstAge * speed * 4.5;
        const px = broX - 20 + Math.cos(angle) * dist;
        const py = broY - 10 + Math.sin(angle) * dist * 0.75;
        const rad = (15 + (p % 5) * 12) * (1 + burstAge * 1.8);
        const alpha = Math.max(0, 0.85 - burstAge * 0.9);

        ctx.fillStyle = p % 2 === 0 ? COLOURS.powderPink : COLOURS.powderGlow;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(px, py, rad, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // "CHOKE! COUGH!" cartoon text
      ctx.font = '900 38px system-ui, sans-serif';
      ctx.fillStyle = COLOURS.white;
      ctx.textAlign = 'center';
      ctx.fillText('*CHOKING CHALK CLOUD*', 480, 260);
    } else {
      // RUNNING OR WAITING: Head tilted back, dumping raw powder directly down gullet!
      const scoopAngle = Math.PI * 0.15 + tension * 0.35;
      const shakerX = broX + 25 + Math.cos(scoopAngle) * 40;
      const shakerY = broY - 80 - tension * 20;

      // Muscular Shoulders & Tank Top
      ctx.fillStyle = COLOURS.tankTop;
      ctx.beginPath();
      ctx.moveTo(broX - 42, broY + 15);
      ctx.lineTo(broX + 38, broY + 15);
      ctx.lineTo(broX + 30, broY + 85);
      ctx.lineTo(broX - 35, broY + 85);
      ctx.closePath();
      ctx.fill();

      // Muscular Arms
      ctx.fillStyle = COLOURS.skin;
      // Right arm lifting scoop up to mouth
      ctx.beginPath();
      ctx.ellipse(broX + 44, broY - 30, 16, 32, -0.6, 0, Math.PI * 2);
      ctx.fill();
      // Left arm jittering
      ctx.beginPath();
      ctx.ellipse(broX - 44, broY + 25, 18, 30, 0.3, 0, Math.PI * 2);
      ctx.fill();

      // Popping veins on biceps and temples
      if (tension > 0.15) {
        ctx.strokeStyle = COLOURS.vein;
        ctx.lineWidth = 2 + tension * 2.5;
        ctx.beginPath();
        ctx.moveTo(broX - 42, broY + 10);
        ctx.lineTo(broX - 48, broY + 28);
        ctx.lineTo(broX - 38, broY + 45);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(broX + 42, broY - 38);
        ctx.lineTo(broX + 48, broY - 24);
        ctx.lineTo(broX + 38, broY - 10);
        ctx.stroke();

        // Forehead vein
        ctx.beginPath();
        ctx.moveTo(broX - 18, broY - 65);
        ctx.lineTo(broX - 10, broY - 58);
        ctx.lineTo(broX - 14, broY - 50);
        ctx.stroke();
      }

      // Head tilted back
      ctx.fillStyle = COLOURS.skin;
      ctx.beginPath();
      ctx.ellipse(broX, broY - 45, 26, 30, -0.2, 0, Math.PI * 2);
      ctx.fill();

      // Wide open mouth facing upwards
      ctx.fillStyle = '#3a0815';
      ctx.beginPath();
      ctx.ellipse(broX + 6, broY - 48, 12, 16, -0.3, 0, Math.PI * 2);
      ctx.fill();

      // Teeth gritting / trembling
      ctx.fillStyle = COLOURS.white;
      ctx.fillRect(broX + 3, broY - 60, 10, 4);

      // Twitching dilated eyes
      const eyeTwitch = running ? Math.sin(view.elapsed * 0.08) * 2 : 0;
      ctx.fillStyle = COLOURS.white;
      ctx.beginPath();
      ctx.arc(broX - 10 + eyeTwitch, broY - 55, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#000';
      const pupilR = running ? 2 + tension * 3 : 2.5;
      ctx.beginPath();
      ctx.arc(broX - 10 + eyeTwitch, broY - 55, pupilR, 0, Math.PI * 2);
      ctx.fill();

      // Shaker Cup / Giant Scoop pouring powder
      ctx.save();
      ctx.translate(shakerX, shakerY);
      ctx.rotate(Math.PI * 0.7 + tension * 0.4);
      ctx.fillStyle = '#1e1b2e';
      ctx.fillRect(-15, -25, 30, 50);
      ctx.fillStyle = COLOURS.powderPink;
      ctx.fillRect(-12, -22, 24, 25);
      ctx.fillStyle = '#444';
      ctx.fillRect(-17, 22, 34, 8);
      ctx.restore();

      // Stream of Neon Stimulant Powder falling straight into mouth!
      if (running) {
        ctx.fillStyle = COLOURS.powderPink;
        ctx.beginPath();
        ctx.moveTo(shakerX - 5, shakerY + 10);
        ctx.lineTo(broX + 7, broY - 48);
        ctx.lineTo(broX + 15, broY - 48);
        ctx.lineTo(shakerX + 10, shakerY + 12);
        ctx.closePath();
        ctx.fill();

        // Flying powder particles around mouth
        for (let pt = 0; pt < 10; pt++) {
          const ptOffset = (view.elapsed * 0.2 + pt * 28) % 40;
          ctx.fillStyle = pt % 2 === 0 ? COLOURS.powderPink : COLOURS.powderGlow;
          ctx.beginPath();
          ctx.arc(
            broX + 8 + (Math.sin(pt * 3 + view.elapsed * 0.02) * 16),
            broY - 58 + ptOffset * 0.5,
            2 + (pt % 3),
            0,
            Math.PI * 2
          );
          ctx.fill();
        }
      }
    }

    // 3. Heart Rate HUD / ECG Monitor at Top-Right
    const bpm = running
      ? Math.round(90 + 260 * tension + (Math.sin(view.elapsed * 0.02) * 10))
      : crashed
      ? 0
      : 80;
    ctx.fillStyle = 'rgba(18, 14, 30, 0.85)';
    ctx.strokeStyle = running && tension > 0.5 ? COLOURS.crashed : COLOURS.accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(720, 24, 215, 65, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = COLOURS.muted;
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('HEART RATE MONITOR', 734, 44);

    ctx.font = '800 28px ui-monospace, monospace';
    ctx.fillStyle = bpm > 220 ? COLOURS.crashed : COLOURS.toxicLime;
    ctx.fillText(`${bpm} BPM`, 734, 74);

    // ECG wave line inside gauge
    ctx.strokeStyle = bpm > 220 ? COLOURS.crashed : COLOURS.toxicLime;
    ctx.lineWidth = 2;
    ctx.beginPath();
    const ecgX = 850;
    const ecgY = 65;
    ctx.moveTo(ecgX, ecgY);
    const pulse = (view.elapsed * 0.015) % 30;
    ctx.lineTo(ecgX + 10, ecgY);
    ctx.lineTo(ecgX + 15, ecgY - (pulse < 8 ? 18 : 0));
    ctx.lineTo(ecgX + 22, ecgY + (pulse < 8 ? 12 : 0));
    ctx.lineTo(ecgX + 28, ecgY);
    ctx.lineTo(ecgX + 55, ecgY);
    ctx.stroke();

    // 4. Game Title & Subtitle
    ctx.textAlign = 'center';
    ctx.fillStyle = COLOURS.white;
    ctx.font = '900 40px system-ui, sans-serif';
    ctx.fillText('DRY SCOOP RUSH', 480, 50);

    ctx.font = '700 14px system-ui, sans-serif';
    ctx.fillStyle = COLOURS.toxicLime;
    ctx.letterSpacing = '1px';
    ctx.fillText('PURE PRE-WORKOUT · ZERO WATER · SUPERSONIC HEART RATE', 480, 78);

    // 5. Giant Multiplier Readout
    const multColor = isCashed
      ? COLOURS.cashedOut
      : crashed
      ? COLOURS.crashed
      : tension > 0.6
      ? COLOURS.powderPink
      : COLOURS.white;

    const punchScale = crashed ? 1 + 0.2 * clamp01(1 - crashSec / 0.3) : 1;
    ctx.font = `900 ${88 * punchScale}px ui-monospace, monospace`;
    ctx.fillStyle = multColor;
    ctx.shadowColor = multColor;
    ctx.shadowBlur = running ? 15 + 25 * tension : 0;
    ctx.fillText(formatX(view.currentX100), 480, 160);
    ctx.shadowBlur = 0;

    // 6. Milestone Banner
    const currentMilestone = MILESTONES[milestoneIdx - 1];
    const caption = currentMilestone ? currentMilestone[1] : (running ? 'Scooping raw powder down...' : 'Ready for the next scoop');
    ctx.font = '600 22px system-ui, sans-serif';
    ctx.fillStyle = running && tension > 0.4 ? COLOURS.gold : COLOURS.white;
    ctx.fillText(caption, 480, 420, 860);

    // 7. Stake & Cashout Status Line
    const [statusText, statusColor] = stakeLine(view);
    ctx.font = '700 24px system-ui, sans-serif';
    ctx.fillStyle = statusColor;
    ctx.fillText(statusText, 480, 475, 860);

    // Powder depth indicator bar at bottom
    ctx.fillStyle = 'rgba(255, 42, 141, 0.2)';
    ctx.fillRect(180, 510, 600, 8);
    ctx.fillStyle = COLOURS.powderPink;
    ctx.fillRect(180, 510, 600 * depth, 8);

    ctx.restore();
  }

  return { draw };
}
