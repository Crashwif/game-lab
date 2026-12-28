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
  wall: '#1b2333',
  floor: '#111622',
  trim: '#2d3b54',
  desk: '#d97736',
  padFrame: '#2a2e39',
  belt: '#171a21',
  beltLine: '#ffea00',
  blazer: '#1e3a8a',
  pajamas: '#ef4444',
  pajamaPattern: '#ffffff',
  skin: '#fbcfe8',
  hair: '#78350f',
  tie: '#dc2626',
  accent: '#38bdf8',
  crashed: '#f43f5e',
  cashedOut: '#4ade80',
  text: '#f8fafc',
  muted: '#94a3b8',
  warning: '#fbbf24',
};

const MILESTONES: [x100: number, caption: string][] = [
  [120, 'Brisk 2.0 MPH pace keeps breath fairly steady'],
  [150, 'Remote buttons click stuck on higher speed rung'],
  [200, 'Slide 4 presented while jogging at brisk 5 MPH'],
  [250, 'Webcam bobbing frantically alarms project lead'],
  [300, 'Tie flies over shoulder as belt hits sprint mode'],
  [500, 'Presentation slides flip backward from foot shock'],
  [1000, 'Smoke billows from the tiny Chinese belt motor'],
  [10000, 'Legs achieve roadrunner supersonic wheel spin'],
  [100000, 'Kinetic treadmill energy powers the subdivision'],
  [1000000, 'Running backward in time to fix production outage'],
];

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const popFont = (weight: number, size: number, pop: number) =>
  `${weight} ${size * (1 + 0.28 * pop * pop)}px system-ui, sans-serif`;

function stakeLine(view: SceneView): [text: string, colour: string] {
  const crashed = view.phase === 'crashed';
  if (view.cashoutX100 !== null) {
    return [`Clipped safety tether at ${formatX(view.cashoutX100)} · Swivel chair secured!`, COLOURS.cashedOut];
  }
  if (view.stake === null) {
    return [crashed ? 'Launched into drywall · spectator only' : 'Watching deck review · no credits riding', COLOURS.muted];
  }
  if (crashed) return [`Ejected rearward! Lost ${credits(view.stake)}`, COLOURS.crashed];
  return [`Delivering live · ${credits(view.stake)} at risk`, COLOURS.accent];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'techno', crash: 'thud' });

  let previousPhase: SceneView['phase'] | null = null;
  let previousCashout: number | null = null;
  let previousMilestone = 0;
  let previousFootstep = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, _now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(Math.max(100, view.currentX100) / 100) / 3);

    audio.update(view.phase, tension);

    const milestoneIndex = MILESTONES.filter(([x]) => view.currentX100 >= x).length;
    const runRate = 8 + 35 * tension + 15 * depth;
    const runCycle = (view.elapsed / 1000) * runRate;
    const footstep = Math.floor(runCycle * 2);

    if (previousPhase !== null && running && view.cashoutX100 !== null && previousCashout === null) {
      audio.cashout();
      audio.fx('click', 0.8);
    }
    if (crashed && previousPhase !== 'crashed') {
      audio.crash('thud', previousPhase === null || view.crashAge > 1500);
      audio.fx('whoosh', 0.9);
    }
    if (running && previousPhase === 'running') {
      if (milestoneIndex > previousMilestone) {
        audio.milestone(milestoneIndex);
        audio.fx('beep', 0.6);
      }
      if (footstep > previousFootstep && view.cashoutX100 === null) {
        audio.fx('tick', 0.25 + 0.5 * tension);
      }
    }

    previousPhase = view.phase;
    previousCashout = view.cashoutX100;
    previousMilestone = milestoneIndex;
    previousFootstep = footstep;

    const crashAgeSec = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const screenShake = crashed ? 14 * clamp01(1 - crashAgeSec / 0.5) ** 2 : (running ? tension * 2.5 * Math.sin(view.elapsed * 0.05) : 0);

    ctx.save();
    ctx.translate(screenShake * Math.cos(view.elapsed * 0.08), screenShake * Math.sin(view.elapsed * 0.07));

    // 1. Room Background
    ctx.fillStyle = COLOURS.wall;
    ctx.fillRect(0, 0, 960, 380);
    ctx.fillStyle = COLOURS.trim;
    ctx.fillRect(0, 370, 960, 16);
    ctx.fillStyle = COLOURS.floor;
    ctx.fillRect(0, 386, 960, 154);

    // Wall Posters / Drywall seams
    ctx.strokeStyle = '#273449';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(280, 0); ctx.lineTo(280, 370);
    ctx.moveTo(760, 0); ctx.lineTo(760, 370);
    ctx.stroke();

    // Drywall hole if crashed
    if (crashed) {
      const holeBurst = clamp01(crashAgeSec * 3);
      ctx.save();
      ctx.fillStyle = '#0a0d14';
      ctx.beginPath();
      ctx.ellipse(820, 260, 65 * holeBurst, 85 * holeBurst, 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 3;
      for (let i = 0; i < 8; i++) {
        const ang = (i * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(820 + Math.cos(ang) * 55 * holeBurst, 260 + Math.sin(ang) * 70 * holeBurst);
        ctx.lineTo(820 + Math.cos(ang) * (80 + (i % 2) * 25) * holeBurst, 260 + Math.sin(ang) * (100 + (i % 2) * 20) * holeBurst);
        ctx.stroke();
      }
      ctx.fillStyle = COLOURS.text;
      ctx.font = '700 13px system-ui';
      ctx.fillText('HOLE IN DRYWALL', 820, 360);
      ctx.restore();
    }

    // 2. Standing Desk & Dual Monitors (Left side)
    const deskX = 300;
    const deskY = 240;
    // Desk surface
    ctx.fillStyle = COLOURS.desk;
    ctx.fillRect(deskX - 110, deskY, 130, 14);
    // Desk motorized legs
    ctx.fillStyle = '#475569';
    ctx.fillRect(deskX - 95, deskY + 14, 12, 180);
    ctx.fillRect(deskX - 105, deskY + 190, 32, 8);

    // Monitor 1: Slides ("Q3 SYNERGIES")
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(deskX - 95, deskY - 100, 100, 72);
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2;
    ctx.strokeRect(deskX - 95, deskY - 100, 100, 72);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(deskX - 90, deskY - 95, 90, 14);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 9px system-ui';
    ctx.textAlign = 'left';
    ctx.fillText('SLIDE 7: VELOCITY', deskX - 86, deskY - 85);
    // Slide bar chart
    const chartBounce = running ? Math.sin(view.elapsed * 0.02) * 6 : 0;
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(deskX - 85, deskY - 50 - chartBounce, 12, 18 + chartBounce);
    ctx.fillStyle = '#eab308';
    ctx.fillRect(deskX - 68, deskY - 60 - chartBounce * 1.5, 12, 28 + chartBounce * 1.5);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(deskX - 51, deskY - 72 - chartBounce * 2, 12, 40 + chartBounce * 2);

    // Monitor 2: Zoom / Teams Call with Lead
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(deskX + 10, deskY - 88, 80, 58);
    ctx.strokeRect(deskX + 10, deskY - 88, 80, 58);
    // Tiny boss face
    ctx.fillStyle = '#f87171';
    ctx.beginPath();
    ctx.arc(deskX + 50, deskY - 65, 12, 0, Math.PI * 2);
    ctx.fill();
    // Blinking green webcam light
    ctx.fillStyle = (view.elapsed % 600 < 300) ? '#22c55e' : '#ef4444';
    ctx.beginPath();
    ctx.arc(deskX + 50, deskY - 92, 3, 0, Math.PI * 2);
    ctx.fill();

    // 3. Walking Pad Treadmill
    const padX = 350;
    const padY = 430;
    const padW = 280;
    const padH = 26;
    ctx.fillStyle = COLOURS.padFrame;
    ctx.beginPath();
    ctx.roundRect(padX - 10, padY - 2, padW + 20, padH + 8, 8);
    ctx.fill();

    // Treadmill Belt
    ctx.fillStyle = COLOURS.belt;
    ctx.fillRect(padX, padY, padW, padH);
    // Tread belt stripes moving left to right (worker walks facing left)
    const beltOffset = (view.elapsed * (0.3 + tension * 2.2 + depth * 1.8)) % 32;
    ctx.fillStyle = COLOURS.beltLine;
    for (let bx = padX - 32 + beltOffset; bx < padX + padW; bx += 32) {
      if (bx >= padX && bx <= padX + padW - 6) {
        ctx.fillRect(bx, padY + 4, 8, padH - 8);
      }
    }

    // Walking Pad LED Console
    ctx.fillStyle = '#020617';
    ctx.fillRect(padX + 8, padY + 3, 64, 18);
    ctx.fillStyle = COLOURS.crashed;
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'center';
    const mph = (1.5 + tension * 18.5 + depth * 35).toFixed(1);
    ctx.fillText(`${mph} MPH`, padX + 40, padY + 16);

    // Motor Smoke at high tension
    if (tension > 0.65 && running) {
      ctx.fillStyle = 'rgba(200, 200, 210, 0.4)';
      for (let s = 0; s < 5; s++) {
        const sx = padX + 20 - (view.elapsed * 0.08 + s * 22) % 60;
        const sy = padY - ((view.elapsed * 0.05 + s * 14) % 45);
        ctx.beginPath();
        ctx.arc(sx, sy, 7 + s * 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 4. Protagonist: Remote Worker
    const isCashedOut = view.cashoutX100 !== null;
    let workerX = padX + 110;
    let workerY = padY - 78;

    ctx.save();
    if (crashed) {
      // Ejected backwards like cannonball
      const eject = clamp01(crashAgeSec / 0.4);
      workerX = padX + 110 + eject * 360;
      workerY = padY - 78 - Math.sin(eject * Math.PI) * 120 + eject * 40;
      ctx.translate(workerX, workerY);
      ctx.rotate(eject * 3.5);
    } else if (isCashedOut) {
      // Safely kicked back into beanbag chair on right
      workerX = padX + 220;
      workerY = padY - 45;
      ctx.translate(workerX, workerY);

      // Ergonomic chair / Beanbag
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.ellipse(-15, 30, 48, 28, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Bobbing on treadmill
      const bob = running ? Math.sin(runCycle * Math.PI * 2) * (4 + tension * 10) : 0;
      const lean = running ? -0.1 - tension * 0.25 : 0;
      ctx.translate(workerX, workerY + bob);
      ctx.rotate(lean);
    }

    // Legs / Running blur
    const legPhase = runCycle * Math.PI * 2;
    if (crashed) {
      // Splayed flailing legs
      ctx.strokeStyle = COLOURS.pajamas;
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(-10, 20); ctx.lineTo(-45, 45);
      ctx.moveTo(10, 20); ctx.lineTo(35, 60);
      ctx.stroke();
    } else if (isCashedOut) {
      // Crossed relaxed legs
      ctx.strokeStyle = COLOURS.pajamas;
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(0, 15); ctx.lineTo(-25, 30); ctx.lineTo(-10, 42);
      ctx.stroke();
      // Slippers
      ctx.fillStyle = '#3b82f6';
      ctx.fillRect(-15, 40, 18, 9);
    } else {
      // Animated pajama pants legs
      const leftLegKnee = Math.sin(legPhase) * 28;
      const rightLegKnee = Math.sin(legPhase + Math.PI) * 28;
      ctx.lineWidth = 13;
      ctx.lineCap = 'round';

      // Left leg
      ctx.strokeStyle = COLOURS.pajamas;
      ctx.beginPath();
      ctx.moveTo(-6, 20);
      ctx.lineTo(-16 - leftLegKnee * 0.7, 50);
      ctx.lineTo(-24 - leftLegKnee, 84);
      ctx.stroke();

      // Right leg
      ctx.beginPath();
      ctx.moveTo(6, 20);
      ctx.lineTo(8 - rightLegKnee * 0.7, 50);
      ctx.lineTo(12 - rightLegKnee, 84);
      ctx.stroke();

      // Fluff slippers / socks
      ctx.fillStyle = '#60a5fa';
      ctx.fillRect(-32 - leftLegKnee, 78, 20, 10);
      ctx.fillRect(4 - rightLegKnee, 78, 20, 10);

      // Supersonic roadrunner blur rings at high tension
      if (tension > 0.75) {
        ctx.strokeStyle = 'rgba(255, 235, 59, 0.6)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(0, 70, 35, 14, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Torso: Business Blazer & White Shirt
    ctx.fillStyle = COLOURS.blazer;
    ctx.fillRect(-22, -28, 44, 48);
    // White shirt triangle
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(-8, -28); ctx.lineTo(8, -28); ctx.lineTo(0, -6); ctx.closePath();
    ctx.fill();
    // Red necktie (flaps backwards as speed increases)
    ctx.fillStyle = COLOURS.tie;
    ctx.beginPath();
    const tieBlow = running ? (12 + tension * 36) : (isCashedOut ? 2 : 18);
    ctx.moveTo(-3, -24);
    ctx.lineTo(3, -24);
    ctx.lineTo(tieBlow, -2);
    ctx.lineTo(tieBlow - 4, 10);
    ctx.closePath();
    ctx.fill();

    // Head, Hair, Face
    ctx.fillStyle = COLOURS.skin;
    ctx.beginPath();
    ctx.arc(0, -50, 19, 0, Math.PI * 2);
    ctx.fill();
    // Hair
    ctx.fillStyle = COLOURS.hair;
    ctx.beginPath();
    ctx.arc(0, -56, 19, Math.PI, Math.PI * 2);
    ctx.fill();

    // Eyeglasses
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(-14, -56, 11, 9);
    ctx.strokeRect(1, -56, 11, 9);
    ctx.beginPath();
    ctx.moveTo(-3, -51); ctx.lineTo(1, -51);
    ctx.stroke();

    // Eyes: Wide open in terror or chill
    ctx.fillStyle = '#0f172a';
    if (isCashedOut) {
      // Relaxed squint
      ctx.fillRect(-11, -53, 5, 2);
      ctx.fillRect(4, -53, 5, 2);
    } else {
      // Terrified wide pupils
      const pupilOffset = running ? tension * 2 : 0;
      ctx.beginPath();
      ctx.arc(-8 + pupilOffset, -52, 2.5, 0, Math.PI * 2);
      ctx.arc(6 + pupilOffset, -52, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Mouth: Speaking urgently or screaming
    if (crashed) {
      ctx.fillStyle = '#b91c1c';
      ctx.beginPath();
      ctx.arc(0, -41, 7, 0, Math.PI * 2);
      ctx.fill();
    } else if (isCashedOut) {
      // Confident smile
      ctx.strokeStyle = '#991b1b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, -44, 7, 0.2, Math.PI - 0.2);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#b91c1c';
      const jawDrop = 3 + tension * 8;
      ctx.beginPath();
      ctx.ellipse(0, -41, 5, jawDrop, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Headset Microphone
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -50, 21, -Math.PI * 0.7, -Math.PI * 0.1);
    ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(-8, -40, 3, 0, Math.PI * 2);
    ctx.fill();

    // Sweat droplets spraying off
    if (running && tension > 0.2) {
      ctx.fillStyle = '#7dd3fc';
      for (let sw = 0; sw < 4; sw++) {
        const swX = 20 + ((view.elapsed * 0.15 + sw * 30) % 50);
        const swY = -60 + ((view.elapsed * 0.1 + sw * 20) % 35);
        ctx.beginPath();
        ctx.arc(swX, swY, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Magnetic Safety Cord
    if (running && !isCashedOut) {
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-15, 0); // clipped to waist
      ctx.quadraticCurveTo(-35, 40, -70, 70); // connected down to console
      ctx.stroke();
    }

    ctx.restore();

    // 5. HUD & Multiplier Overlay
    const pop = (x100: number) => (running ? clamp01(1 - Math.log(view.currentX100 / x100) / 0.05) : 0);
    const activeColor = isCashedOut ? COLOURS.cashedOut : (crashed ? COLOURS.crashed : COLOURS.accent);

    // Multiplier box at top center
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
    ctx.beginPath();
    ctx.roundRect(320, 20, 320, 110, 14);
    ctx.fill();
    ctx.strokeStyle = activeColor;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = COLOURS.text;
    ctx.font = '800 22px system-ui';
    ctx.fillText('WALKING PAD DASH', 480, 42);

    ctx.fillStyle = activeColor;
    const punch = crashed ? (1 - clamp01((crashAgeSec - 0.1) / 0.25)) ** 2 : 0;
    ctx.font = `900 ${52 * (1 + 0.2 * punch)}px ui-monospace, monospace`;
    ctx.fillText(formatX(view.currentX100), 480, 84);

    // Caption / Milestone readout
    const currentMilestone = running ? MILESTONES[milestoneIndex - 1] : undefined;
    const milestoneCaption = currentMilestone ? currentMilestone[1] : (
      crashed ? 'CRASHED! Presenter launched feet-first into wall' : (
        isCashedOut ? 'SAFETY CORD PULLED! Q3 targets met smoothly' : 'Q3 Deck Ready · Treadmill awaiting start'
      )
    );

    ctx.fillStyle = isCashedOut ? COLOURS.cashedOut : (crashed ? COLOURS.crashed : COLOURS.warning);
    ctx.font = popFont(600, 20, pop(currentMilestone?.[0] ?? 100));
    ctx.fillText(milestoneCaption, 480, 160);

    // Stake line footer
    const [lineText, lineCol] = stakeLine(view);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
    ctx.beginPath();
    ctx.roundRect(180, 485, 600, 42, 8);
    ctx.fill();
    ctx.fillStyle = lineCol;
    ctx.font = popFont(600, 18, view.cashoutX100 !== null ? pop(view.cashoutX100) : 0);
    ctx.fillText(lineText, 480, 506);

    ctx.restore();
  }

  return { draw };
}
