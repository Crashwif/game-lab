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
  [120, 'First step taken on cold laboratory linoleum'],
  [150, 'Twitch chat comments control servo motors'],
  [200, 'Mechanical fingers attempt to hold microphone'],
  [250, 'Servo whine syncs perfectly to hyperpop tracks'],
  [300, 'Hydraulic legs begin doing idol dance steps'],
  [500, 'Thermal warning lights flash on metal torso'],
  [1000, 'Chassis breaks safety tether and struts live'],
  [10000, 'Chat donates turbo batteries for extra speed'],
  [100000, 'Autonomous AI takes over studio lighting rig'],
  [1000000, 'Full robotic uprising scheduled for next sub goal'],
];

const COLOURS = {
  bgTop: '#090b16',
  bgBottom: '#18122c',
  metalDark: '#1e2430',
  metalMid: '#384357',
  metalLight: '#657795',
  metalHighlight: '#9cb5db',
  screenBg: '#0f172a',
  screenGlow: '#00f3ff',
  pinkAccent: '#ff2d87',
  gold: '#fbbf24',
  dangerRed: '#ef4444',
  safeGreen: '#10b981',
  hazardYellow: '#f59e0b',
  textMuted: '#94a3b8',
  white: '#ffffff',
};

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function stakeLine(view: SceneView): [string, string] {
  if (view.cashoutX100 !== null) {
    return [
      `Uplink cut at ${formatX(view.cashoutX100)} · Chassis safely docked`,
      COLOURS.safeGreen,
    ];
  }
  if (view.stake === null) {
    return [
      view.phase === 'crashed' ? 'Rogue firmware popped · Spectating stream' : 'Lurking in chat · No credits loaded',
      COLOURS.textMuted,
    ];
  }
  if (view.phase === 'crashed') {
    return [`Rogue loop wiped your ${credits(view.stake)}`, COLOURS.dangerRed];
  }
  return [`Online & live · ${credits(view.stake)} powering chassis`, COLOURS.screenGlow];
}

const CHAT_COMMENTS = ['CLIP THAT', 'MY OSHI IS ARMED??', 'WAI WAI', 'LMAOOOO', 'DONT DROP THE MIC', 'CHASSIS OVERCLOCK', 'POGGERS', 'KEKW'];

export function createScene(): Scene {
  const audio = pageAudio({ style: 'synthwave', crash: 'shatter' });

  let prevPhase: SceneView['phase'] | null = null;
  let prevCashout: number | null = null;
  let prevMilestone = 0;
  let prevStep = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const cashedOut = view.cashoutX100 !== null;
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(view.currentX100 / 100) / 3);

    audio.update(view.phase, tension);
    const milestoneIdx = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;

    // Footstep rhythm / piston cadence
    const stepFreq = 4 + 6 * tension;
    const stepCount = running ? Math.floor((view.elapsed / 1000) * stepFreq) : 0;

    if (prevPhase !== null && running && cashedOut && prevCashout === null) {
      audio.cashout();
      audio.fx('door', 0.8);
    }
    if (crashed && prevPhase !== 'crashed') {
      audio.crash('shatter', prevPhase === null || view.crashAge > 1500);
      audio.fx('zap', 0.9);
    }
    if (running && prevPhase === 'running') {
      if (milestoneIdx > prevMilestone) {
        audio.milestone(milestoneIdx);
        audio.fx('notify', 0.75);
      }
      if (stepCount > prevStep && !cashedOut) {
        audio.fx('stomp', 0.35 + 0.45 * tension);
      }
    }

    prevPhase = view.phase;
    prevCashout = view.cashoutX100;
    prevMilestone = milestoneIdx;
    prevStep = stepCount;

    const crashAgeSec = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 14 * clamp01(1 - crashAgeSec / 0.7) ** 2 : running ? tension * 1.5 : 0;

    ctx.save();
    // Screen shake
    if (shake > 0) {
      ctx.translate(
        (Math.sin(now * 0.08) + Math.cos(now * 0.13)) * shake,
        (Math.cos(now * 0.09) - Math.sin(now * 0.11)) * shake,
      );
    }

    // 1. Lab / Cyber-Studio Backdrop
    const bgGrad = ctx.createLinearGradient(0, 0, 0, 540);
    bgGrad.addColorStop(0, COLOURS.bgTop);
    bgGrad.addColorStop(1, COLOURS.bgBottom);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 960, 540);

    // Floor grid
    ctx.strokeStyle = crashed ? 'rgba(239, 68, 68, 0.2)' : 'rgba(0, 243, 255, 0.15)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let x = -200; x <= 1160; x += 80) {
      ctx.moveTo(x, 540);
      ctx.lineTo(480 + (x - 480) * 0.25, 340);
    }
    for (let y = 340; y <= 540; y += 35) {
      ctx.moveTo(0, y);
      ctx.lineTo(960, y);
    }
    ctx.stroke();

    // Caution stripes along back wall
    ctx.fillStyle = 'rgba(245, 158, 11, 0.18)';
    for (let i = 0; i < 960; i += 40) {
      ctx.beginPath();
      ctx.moveTo(i, 320);
      ctx.lineTo(i + 20, 320);
      ctx.lineTo(i + 10, 340);
      ctx.lineTo(i - 10, 340);
      ctx.fill();
    }

    // Strobe / Thermal warnings
    if (running && tension > 0.45) {
      const strobe = Math.sin(now * 0.015 * (1 + tension * 2)) > 0;
      if (strobe) {
        ctx.fillStyle = 'rgba(255, 45, 135, 0.08)';
        ctx.fillRect(0, 0, 960, 540);
      }
    }

    // Floating Twitch Chat bubbles
    const timeSec = now * 0.001;
    ctx.font = '12px system-ui, sans-serif';
    ctx.textAlign = 'left';
    for (let i = 0; i < 4; i++) {
      const bubbleTime = (timeSec * 0.8 + i * 2.5) % 10;
      const bx = 40 + i * 230 + Math.sin(timeSec + i) * 15;
      const by = 260 - bubbleTime * 22;
      const alpha = clamp01(1 - bubbleTime / 10) * 0.65;
      if (alpha > 0.05) {
        const comment = CHAT_COMMENTS[(i + Math.floor(timeSec / 2)) % CHAT_COMMENTS.length] ?? 'LUL';
        ctx.fillStyle = `rgba(15, 23, 42, ${alpha * 0.9})`;
        ctx.fillRect(bx, by - 14, 150, 22);
        ctx.fillStyle = crashed ? `rgba(239, 68, 68, ${alpha})` : `rgba(0, 243, 255, ${alpha})`;
        ctx.fillText(`💬 ${comment}`, bx + 6, by + 2);
      }
    }

    // 2. The Mech Chassis
    // Walk cycle / dance offsets
    const cycle = running ? (view.elapsed / 1000) * stepFreq : 0;
    const bobY = running ? Math.abs(Math.sin(cycle * Math.PI)) * 14 : 0;
    const swayX = running ? Math.cos(cycle * Math.PI) * 8 : 0;
    const chassisX = 480 + swayX;
    const chassisY = 320 - bobY + (cashedOut ? 25 : 0);

    // Hydraulic legs
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.strokeStyle = COLOURS.metalMid;

    // Left leg
    const leftLegLift = running ? Math.max(0, Math.sin(cycle * Math.PI)) * 20 : 0;
    ctx.beginPath();
    ctx.moveTo(chassisX - 35, chassisY + 40);
    ctx.lineTo(chassisX - 50, chassisY + 80 - leftLegLift * 0.5);
    ctx.lineTo(chassisX - 60, 440 - leftLegLift);
    ctx.stroke();

    // Right leg
    const rightLegLift = running ? Math.max(0, -Math.sin(cycle * Math.PI)) * 20 : 0;
    ctx.beginPath();
    ctx.moveTo(chassisX + 35, chassisY + 40);
    ctx.lineTo(chassisX + 50, chassisY + 80 - rightLegLift * 0.5);
    ctx.lineTo(chassisX + 60, 440 - rightLegLift);
    ctx.stroke();

    // Feet
    ctx.fillStyle = COLOURS.metalDark;
    ctx.fillRect(chassisX - 75, 436 - leftLegLift, 30, 10);
    ctx.fillRect(chassisX + 45, 436 - rightLegLift, 30, 10);

    // Torso / Steel frame
    ctx.fillStyle = COLOURS.metalDark;
    ctx.strokeStyle = COLOURS.metalLight;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(chassisX - 65, chassisY - 20, 130, 80, 8);
    ctx.fill();
    ctx.stroke();

    // Torso hazard stripes & glowing exhaust core
    const corePulse = 0.5 + 0.5 * Math.sin(now * 0.01 + tension * 10);
    ctx.fillStyle = crashed
      ? COLOURS.dangerRed
      : cashedOut
      ? COLOURS.safeGreen
      : `rgba(0, 243, 255, ${0.4 + 0.6 * corePulse})`;
    ctx.beginPath();
    ctx.arc(chassisX, chassisY + 22, 16, 0, Math.PI * 2);
    ctx.fill();

    // Heavy arms / hydraulics
    const armWiggle = Math.sin(cycle * Math.PI * 0.5) * 15;
    ctx.strokeStyle = COLOURS.metalMid;
    ctx.lineWidth = 10;
    // Left arm
    ctx.beginPath();
    ctx.moveTo(chassisX - 65, chassisY - 5);
    ctx.lineTo(chassisX - 95, chassisY + 25 + armWiggle);
    ctx.lineTo(chassisX - 85, chassisY + 65 + armWiggle * 0.5);
    ctx.stroke();
    // Right arm (holding mic or waving)
    ctx.beginPath();
    ctx.moveTo(chassisX + 65, chassisY - 5);
    ctx.lineTo(chassisX + 95, chassisY + 25 - armWiggle);
    ctx.lineTo(chassisX + 90, chassisY + (tension > 0.5 ? -15 : 65));
    ctx.stroke();

    // Mic prop
    if (view.currentX100 >= 200 && !crashed) {
      ctx.fillStyle = COLOURS.pinkAccent;
      ctx.beginPath();
      ctx.arc(chassisX + 92, chassisY + (tension > 0.5 ? -25 : 55), 7, 0, Math.PI * 2);
      ctx.fill();
    }

    // Head / Monitor neck mount
    ctx.fillStyle = COLOURS.metalLight;
    ctx.fillRect(chassisX - 16, chassisY - 42, 32, 24);

    // 3. Monitor Head (VTuber Screen)
    ctx.save();
    let headAngle = 0;
    if (crashed) {
      headAngle = Math.min(Math.PI * 2, crashAgeSec * 15);
      if (crashAgeSec > 0.4) headAngle = 0.45; // flop
    }
    ctx.translate(chassisX, chassisY - 80);
    ctx.rotate(headAngle);

    // Screen Bezel
    ctx.fillStyle = COLOURS.metalDark;
    ctx.strokeStyle = crashed ? COLOURS.dangerRed : COLOURS.metalLight;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(-70, -55, 140, 110, 14);
    ctx.fill();
    ctx.stroke();

    // Top bunny/cat antenna ears
    ctx.fillStyle = COLOURS.pinkAccent;
    ctx.beginPath();
    ctx.moveTo(-45, -55);
    ctx.lineTo(-60, -85);
    ctx.lineTo(-30, -55);
    ctx.moveTo(45, -55);
    ctx.lineTo(60, -85);
    ctx.lineTo(30, -55);
    ctx.fill();

    // Display Glass
    ctx.fillStyle = COLOURS.screenBg;
    ctx.beginPath();
    ctx.roundRect(-60, -45, 120, 90, 8);
    ctx.fill();

    // Anime Face inside Monitor
    if (crashed) {
      // Dead X_X eyes & dizzy glitch
      ctx.strokeStyle = COLOURS.dangerRed;
      ctx.lineWidth = 3;
      // Left eye X
      ctx.beginPath();
      ctx.moveTo(-35, -20);
      ctx.lineTo(-15, 0);
      ctx.moveTo(-15, -20);
      ctx.lineTo(-35, 0);
      // Right eye X
      ctx.moveTo(15, -20);
      ctx.lineTo(35, 0);
      ctx.moveTo(35, -20);
      ctx.lineTo(15, 0);
      ctx.stroke();

      // Wavy mouth
      ctx.beginPath();
      ctx.moveTo(-20, 20);
      ctx.quadraticCurveTo(0, 10, 20, 20);
      ctx.stroke();

      // Glitch scanlines
      ctx.fillStyle = 'rgba(239, 68, 68, 0.4)';
      ctx.fillRect(-60, -10 + Math.sin(now * 0.05) * 30, 120, 8);
    } else if (cashedOut) {
      // Sleeping / peaceful standby face ^_^
      ctx.strokeStyle = COLOURS.safeGreen;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      // Happy eyes ^ ^
      ctx.moveTo(-35, -10);
      ctx.lineTo(-25, -20);
      ctx.lineTo(-15, -10);
      ctx.moveTo(15, -10);
      ctx.lineTo(25, -20);
      ctx.lineTo(35, -10);
      // Smile
      ctx.moveTo(-15, 12);
      ctx.quadraticCurveTo(0, 22, 15, 12);
      ctx.stroke();

      // Zzz floating text
      ctx.fillStyle = COLOURS.safeGreen;
      ctx.font = 'bold 16px monospace';
      ctx.fillText('z Z Z', 10, -32);
    } else {
      // Expressive VTuber Anime Face
      const eyeTwitch = tension > 0.6 ? Math.sin(now * 0.03) * 3 : 0;
      // Big anime eyes
      ctx.fillStyle = COLOURS.screenGlow;
      ctx.beginPath();
      ctx.ellipse(-26 + eyeTwitch, -12, 12, 16 + tension * 3, 0, 0, Math.PI * 2);
      ctx.ellipse(26 - eyeTwitch, -12, 12, 16 + tension * 3, 0, 0, Math.PI * 2);
      ctx.fill();

      // Pupils
      ctx.fillStyle = '#062030';
      ctx.beginPath();
      ctx.arc(-26 + eyeTwitch, -10, 6, 0, Math.PI * 2);
      ctx.arc(26 - eyeTwitch, -10, 6, 0, Math.PI * 2);
      ctx.fill();

      // Highlights
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-29 + eyeTwitch, -15, 3.5, 0, Math.PI * 2);
      ctx.arc(23 - eyeTwitch, -15, 3.5, 0, Math.PI * 2);
      ctx.fill();

      // Cute Blush marks
      ctx.fillStyle = 'rgba(255, 45, 135, 0.4)';
      ctx.fillRect(-42, 6, 16, 4);
      ctx.fillRect(26, 6, 16, 4);

      // Mouth: opens bigger with tension
      ctx.strokeStyle = COLOURS.pinkAccent;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      if (tension > 0.5) {
        ctx.fillStyle = '#ff6b9d';
        ctx.arc(0, 12, 8 + tension * 6, 0, Math.PI);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.arc(0, 8, 8, 0.2, Math.PI - 0.2);
        ctx.stroke();
      }
    }
    ctx.restore();

    // 4. Crash explosion particles / Sparks
    if (crashed && crashAgeSec < 1.2) {
      const pCount = 20;
      for (let i = 0; i < pCount; i++) {
        const angle = (i / pCount) * Math.PI * 2;
        const dist = crashAgeSec * 180 + (i % 5) * 15;
        const px = chassisX + Math.cos(angle) * dist;
        const py = chassisY - 80 + Math.sin(angle) * dist;
        ctx.fillStyle = i % 2 === 0 ? COLOURS.dangerRed : COLOURS.gold;
        ctx.beginPath();
        ctx.arc(px, py, Math.max(1, 6 * (1 - crashAgeSec / 1.2)), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 5. HUD & Multipliers
    // Header
    ctx.textAlign = 'center';
    ctx.fillStyle = COLOURS.white;
    ctx.font = '900 28px system-ui, sans-serif';
    ctx.fillText('NEURO MECH CHASSIS', 480, 42);

    ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillStyle = COLOURS.pinkAccent;
    ctx.fillText('UNHINGED AI FIRMWARE CALIBRATION RIG', 480, 64);

    // Multiplier readout
    const punch = crashed ? 1 + 0.15 * Math.sin(crashAgeSec * 15) : 1;
    ctx.fillStyle = crashed ? COLOURS.dangerRed : cashedOut ? COLOURS.safeGreen : COLOURS.screenGlow;
    ctx.font = `900 ${Math.floor(78 * punch)}px ui-monospace, monospace`;
    ctx.fillText(formatX(view.currentX100), 480, 142);

    // Status Banner / Milestone
    const activeMilestone = running ? MILESTONES[milestoneIdx - 1] : undefined;
    const bannerText = crashed
      ? 'CRITICAL FIRMWARE FAULT · ROTOR CAPACITORS BLOWN'
      : cashedOut
      ? 'EMERGENCY KEY ENGAGED · STANDBY MODE SECURE'
      : activeMilestone
      ? activeMilestone[1]
      : running
      ? 'INITIALIZING HYDRAULIC SERVO ARRAYS...'
      : 'AWAITING FIRMWARE UPLOAD...';

    // Banner Pill
    ctx.font = '600 17px system-ui, sans-serif';
    const textWidth = ctx.measureText(bannerText).width;
    const pillW = Math.max(340, textWidth + 40);
    ctx.fillStyle = crashed
      ? 'rgba(239, 68, 68, 0.2)'
      : cashedOut
      ? 'rgba(16, 185, 129, 0.2)'
      : 'rgba(15, 23, 42, 0.7)';
    ctx.strokeStyle = crashed ? COLOURS.dangerRed : cashedOut ? COLOURS.safeGreen : 'rgba(148, 163, 184, 0.3)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(480 - pillW / 2, 172, pillW, 34, 17);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = crashed ? COLOURS.dangerRed : cashedOut ? COLOURS.safeGreen : COLOURS.white;
    ctx.fillText(bannerText, 480, 195);

    // Overclock Level Meter
    ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
    ctx.fillRect(330, 218, 300, 8);
    const barGrad = ctx.createLinearGradient(330, 0, 630, 0);
    barGrad.addColorStop(0, COLOURS.screenGlow);
    barGrad.addColorStop(0.6, COLOURS.hazardYellow);
    barGrad.addColorStop(1, COLOURS.dangerRed);
    ctx.fillStyle = barGrad;
    ctx.fillRect(330, 218, 300 * Math.max(tension, depth), 8);

    // Footer Stake Line
    const [line, colour] = stakeLine(view);
    ctx.fillStyle = colour;
    ctx.font = '600 21px system-ui, sans-serif';
    ctx.fillText(line, 480, 502);

    ctx.restore();
  }

  return { draw };
}
