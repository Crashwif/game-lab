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
  bgNight: '#0a0d1a',
  bgDawn: '#2a1a36',
  bedWood: '#3d251e',
  pillow: '#e0e6f0',
  blanket: '#1d3557',
  blanketFold: '#152740',
  phoneScreen: '#80d4ff',
  clockGlow: '#ff3b30',
  clockSafe: '#34c759',
  text: '#f1f5f9',
  muted: '#8e9aaf',
  accent: '#38bdf8',
  crashed: '#ff5c5c',
  cashedOut: '#4ade80',
};

const MILESTONES: [x100: number, caption: string][] = [
  [120, 'Clock blinks past 12:30 AM with quick video swipe'],
  [150, 'Algorithm serves satisfying soap-cutting video'],
  [200, 'Mental promise made to stop scrolling at 1:00 AM'],
  [250, 'Random deep-sea creature documentary starts playing'],
  [300, 'Phone slip hits player directly on the bridge of nose'],
  [500, 'Clock hits 3:15 AM while calculating hours left'],
  [1000, 'Realization that sleeping now yields only two hours'],
  [10000, 'Horizon outside blinds starts glowing dull navy'],
  [100000, 'Neighborhood street sweeper rumbles past window'],
  [1000000, 'Full sunrise beams right across exhaustion eyes'],
];

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function getSimulatedTime(currentX100: number): string {
  // Escalates from 12:00 AM through 7:00 AM
  const progress = clamp01(Math.log10(Math.max(100, currentX100) / 100) / 2.6);
  const totalMins = Math.floor(progress * 420); // 0 to 420 mins (7 hours)
  const hour = (Math.floor(totalMins / 60)) % 12;
  const hDisplay = hour === 0 ? 12 : hour;
  const mDisplay = (totalMins % 60).toString().padStart(2, '0');
  return `${hDisplay}:${mDisplay} AM`;
}

function stakeLine(view: SceneView): [text: string, colour: string] {
  const crashed = view.phase === 'crashed';
  if (view.cashoutX100 !== null) {
    return [`Locked phone at ${formatX(view.cashoutX100)} · Caught 8 hours of bliss!`, COLOURS.cashedOut];
  }
  if (view.stake === null) {
    return [crashed ? 'Alarm blasted · You were safely watching' : 'Spectating insomnia scroll · No stake riding', COLOURS.muted];
  }
  if (crashed) return [`BEEP BEEP! ${credits(view.stake)} lost to morning panic`, COLOURS.crashed];
  return [`${credits(view.stake)} riding · Just one more video...`, COLOURS.accent];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'synthwave', crash: 'siren' });

  let previousPhase: SceneView['phase'] | null = null;
  let previousCashout: number | null = null;
  let previousMilestone = 0;
  let lastSwipeIdx = -1;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, _now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const cashedOut = view.cashoutX100 !== null;
    const tension = clamp01(1 - 100 / Math.max(100, view.currentX100));
    const depth = clamp01(Math.log10(view.currentX100 / 100) / 3);

    audio.update(view.phase, tension);
    const milestone = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;

    // Trigger swipes audio every ~1.4 seconds while running
    const swipeIdx = Math.floor(view.elapsed / 1350);
    if (running && !cashedOut && swipeIdx !== lastSwipeIdx) {
      lastSwipeIdx = swipeIdx;
      audio.fx('whoosh', 0.3 + 0.4 * tension);
    }

    if (previousPhase !== null && running && cashedOut && previousCashout === null) {
      audio.cashout();
      audio.fx('click', 0.8);
    }
    if (crashed && previousPhase !== 'crashed') {
      audio.crash('siren', previousPhase === null || view.crashAge > 1500);
      audio.fx('bell', 0.7);
    }
    if (running && previousPhase === 'running' && milestone > previousMilestone) {
      audio.milestone(milestone);
      audio.fx('notify', 0.6);
    }

    previousPhase = view.phase;
    previousCashout = view.cashoutX100;
    previousMilestone = milestone;

    const crashAgeSec = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 14 * clamp01(1 - crashAgeSec / 0.6) ** 2 : 0;
    const breath = Math.sin(view.elapsed / 380) * 4;

    ctx.save();
    ctx.clearRect(0, 0, 960, 540);
    if (shake > 0) {
      ctx.translate(shake * Math.sin(crashAgeSec * 60), shake * Math.cos(crashAgeSec * 45));
    }

    // 1. Bedroom Background & Window (Transitions to Dawn)
    const skyGrad = ctx.createLinearGradient(0, 0, 0, 540);
    if (crashed) {
      skyGrad.addColorStop(0, '#f97316');
      skyGrad.addColorStop(0.5, '#ea580c');
      skyGrad.addColorStop(1, '#1e1b4b');
    } else {
      const r = Math.floor(10 + depth * 35);
      const g = Math.floor(13 + depth * 20);
      const b = Math.floor(26 + depth * 45);
      skyGrad.addColorStop(0, `rgb(${r},${g},${b})`);
      skyGrad.addColorStop(1, '#05070e');
    }
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, 960, 540);

    // Window blinds & skyline
    ctx.fillStyle = '#111827';
    ctx.fillRect(80, 40, 220, 200);
    const dawnAlpha = crashed ? 0.9 : depth * 0.7;
    if (dawnAlpha > 0.05) {
      const sunGrad = ctx.createLinearGradient(80, 240, 300, 40);
      sunGrad.addColorStop(0, `rgba(255, 180, 60, ${dawnAlpha})`);
      sunGrad.addColorStop(1, `rgba(255, 235, 120, ${dawnAlpha * 0.4})`);
      ctx.fillStyle = sunGrad;
      ctx.fillRect(80, 40, 220, 200);
    }
    // Window Blinds Slats
    ctx.fillStyle = '#0a0f1d';
    for (let by = 48; by < 240; by += 16) {
      ctx.fillRect(75, by, 230, 4);
    }
    ctx.strokeStyle = '#222f47';
    ctx.lineWidth = 6;
    ctx.strokeRect(80, 40, 220, 200);

    // Chirping morning birds if crashed
    if (crashed) {
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.fillText('♫ tweet tweet ♫', 150, 70);
    }

    // 2. Headboard & Bed
    ctx.fillStyle = COLOURS.bedWood;
    ctx.beginPath();
    ctx.roundRect(320, 240, 580, 260, [20, 20, 0, 0]);
    ctx.fill();

    // Bedside Nightstand & Digital Alarm Clock
    ctx.fillStyle = '#1e1614';
    ctx.fillRect(160, 330, 160, 190);
    ctx.fillStyle = '#100c0b';
    ctx.fillRect(180, 310, 120, 50);

    // Digital Clock Face
    const displayTime = crashed ? '07:00 AM' : cashedOut ? 'SLEEP' : getSimulatedTime(view.currentX100);
    ctx.fillStyle = cashedOut ? COLOURS.clockSafe : crashed ? COLOURS.clockGlow : '#ff4d4d';
    ctx.font = '700 21px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(displayTime, 240, 335);

    if (crashed) {
      ctx.fillStyle = '#ff2222';
      ctx.font = '900 13px system-ui, sans-serif';
      ctx.fillText('⚡ ALARM ⚡', 240, 352);
    }

    // Pillows
    ctx.fillStyle = COLOURS.pillow;
    ctx.beginPath();
    ctx.ellipse(450, 330, 65, 45, -0.15, 0, Math.PI * 2);
    ctx.fill();

    // 3. Protagonist in Bed (Cocoon)
    const headX = 460;
    const headY = 320 + (cashedOut ? 12 : breath * 0.3);

    // Head
    ctx.fillStyle = '#fed7aa';
    ctx.beginPath();
    ctx.arc(headX, headY, 38, 0, Math.PI * 2);
    ctx.fill();

    // Messy Bedhead Hair
    ctx.fillStyle = '#331f18';
    ctx.beginPath();
    ctx.arc(headX - 6, headY - 14, 34, Math.PI, Math.PI * 2);
    ctx.arc(headX - 28, headY - 8, 14, 0, Math.PI * 2);
    ctx.arc(headX + 22, headY - 18, 16, 0, Math.PI * 2);
    ctx.fill();

    // Eye bags (escalate with tension)
    if (!cashedOut) {
      const bagAlpha = clamp01(0.2 + tension * 0.7);
      ctx.fillStyle = `rgba(100, 70, 110, ${bagAlpha})`;
      ctx.beginPath();
      ctx.ellipse(headX + 8, headY + 7, 10, 5 + tension * 4, 0, 0, Math.PI);
      ctx.ellipse(headX + 28, headY + 5, 10, 5 + tension * 4, 0, 0, Math.PI);
      ctx.fill();
    }

    // Eyes & Expressions
    if (cashedOut) {
      // Peaceful closed eyes
      ctx.strokeStyle = '#472a1e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(headX + 8, headY + 4, 7, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.arc(headX + 26, headY + 3, 7, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.stroke();

      // Gentle smile
      ctx.beginPath();
      ctx.arc(headX + 17, headY + 16, 8, 0.1, Math.PI - 0.1);
      ctx.stroke();

      // Zzz floating
      const zOffset = (view.elapsed % 2000) / 2000;
      ctx.fillStyle = COLOURS.cashedOut;
      ctx.font = 'bold 22px system-ui, sans-serif';
      ctx.fillText('Z', headX + 45 + zOffset * 25, headY - 20 - zOffset * 50);
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.fillText('z', headX + 35 + zOffset * 20, headY - 5 - zOffset * 40);
    } else if (crashed) {
      // Wide terrified eyes
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(headX + 8, headY + 2, 11, 0, Math.PI * 2);
      ctx.arc(headX + 28, headY + 1, 11, 0, Math.PI * 2);
      ctx.fill();
      // Tiny shocked pupils
      ctx.fillStyle = '#b91c1c';
      ctx.beginPath();
      ctx.arc(headX + 8, headY + 2, 3, 0, Math.PI * 2);
      ctx.arc(headX + 28, headY + 1, 3, 0, Math.PI * 2);
      ctx.fill();
      // O-shaped gasp mouth
      ctx.fillStyle = '#450a0a';
      ctx.beginPath();
      ctx.ellipse(headX + 18, headY + 20, 6, 9, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Bloodshot awake eyes glued to screen
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(headX + 8, headY + 2, 9, 0, Math.PI * 2);
      ctx.arc(headX + 28, headY + 1, 9, 0, Math.PI * 2);
      ctx.fill();

      // Red veins when tension > 0.4
      if (tension > 0.4) {
        ctx.strokeStyle = `rgba(239, 68, 68, ${clamp01((tension - 0.4) * 2)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(headX + 2, headY);
        ctx.lineTo(headX + 6, headY + 2);
        ctx.moveTo(headX + 34, headY);
        ctx.lineTo(headX + 30, headY + 2);
        ctx.stroke();
      }

      // Pupils looking down-right towards the phone
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(headX + 11, headY + 4, 4.5, 0, Math.PI * 2);
      ctx.arc(headX + 31, headY + 3, 4.5, 0, Math.PI * 2);
      ctx.fill();
      // Glint from screen
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.arc(headX + 12, headY + 3, 1.5, 0, Math.PI * 2);
      ctx.arc(headX + 32, headY + 2, 1.5, 0, Math.PI * 2);
      ctx.fill();

      // Mouth neutral / hypnotized
      ctx.strokeStyle = '#6b4334';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(headX + 12, headY + 20);
      ctx.lineTo(headX + 24, headY + 20);
      ctx.stroke();
    }

    // Cozy Blanket / Duvet
    ctx.fillStyle = COLOURS.blanket;
    ctx.beginPath();
    ctx.moveTo(380, 360);
    ctx.quadraticCurveTo(520, 340 + breath, 720, 380);
    ctx.lineTo(820, 540);
    ctx.lineTo(360, 540);
    ctx.closePath();
    ctx.fill();

    // Fold in duvet
    ctx.fillStyle = COLOURS.blanketFold;
    ctx.beginPath();
    ctx.ellipse(540, 390 + breath * 0.5, 160, 28, 0.05, 0, Math.PI * 2);
    ctx.fill();

    // 4. Smartphone & Harsh Conical Light Glow
    const phoneX = 545;
    const phoneY = 325 + (crashed ? 40 : 0);

    if (cashedOut) {
      // Phone is placed face-down on bedside table
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.roundRect(190, 385, 34, 58, 4);
      ctx.fill();
      ctx.fillStyle = COLOURS.cashedOut;
      ctx.fillRect(202, 388, 10, 3);
    } else {
      // Glow Cone emanating from phone screen
      const phoneAngle = -0.4;
      const glowGrad = ctx.createRadialGradient(phoneX, phoneY, 10, phoneX - 60, phoneY - 60, 160);
      glowGrad.addColorStop(0, 'rgba(147, 210, 255, 0.85)');
      glowGrad.addColorStop(0.4, 'rgba(56, 189, 248, 0.4)');
      glowGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = glowGrad;
      ctx.beginPath();
      ctx.moveTo(phoneX, phoneY);
      ctx.arc(phoneX, phoneY, 180, Math.PI * 0.9, Math.PI * 1.6);
      ctx.closePath();
      ctx.fill();

      // Hand holding the phone
      ctx.fillStyle = '#fed7aa';
      ctx.beginPath();
      ctx.ellipse(phoneX + 5, phoneY + 12, 14, 18, 0.4, 0, Math.PI * 2);
      ctx.fill();

      // Phone body
      ctx.save();
      ctx.translate(phoneX, phoneY);
      ctx.rotate(phoneAngle);
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.roundRect(-16, -30, 32, 60, 5);
      ctx.fill();

      // Scrolling Feed Screen
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(-13, -26, 26, 52);
      // Video blocks moving fast
      const feedOffset = (view.elapsed * 0.25) % 36;
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(-10, -22 + feedOffset, 20, 14);
      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(-8, 0 + feedOffset, 16, 12);
      ctx.restore();
    }

    // 5. HUD & Multiplier Presentation
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Game Title & Tagline
    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 16px ui-monospace, monospace';
    ctx.letterSpacing = '3px';
    ctx.fillText('SLEEP DEBT RUN', 480, 32);

    // Big Multiplier
    const multColor = cashedOut ? COLOURS.cashedOut : crashed ? COLOURS.crashed : COLOURS.text;
    ctx.fillStyle = multColor;
    const pulse = running ? 1 + 0.05 * Math.sin(view.elapsed / 90) * tension : 1;
    ctx.font = `800 ${Math.floor(72 * pulse)}px ui-monospace, monospace`;
    ctx.fillText(formatX(view.currentX100), 480, 105);

    // Current Milestone / Status Banner
    const activeMilestone = running ? MILESTONES[milestone - 1] : undefined;
    const statusText = crashed
      ? '⏰ BEEP BEEP BEEP! 7:00 AM WAKE UP CALL! ⏰'
      : cashedOut
      ? '💤 Deep REM Sleep achieved · Sweet dreams 💤'
      : activeMilestone?.[1] ?? 'Just one more video... I swear...';

    ctx.font = '600 21px system-ui, sans-serif';
    ctx.fillStyle = crashed ? COLOURS.crashed : cashedOut ? COLOURS.cashedOut : COLOURS.muted;
    ctx.fillText(statusText, 480, 160, 840);

    // Stake / Result Line
    const [line, colour] = stakeLine(view);
    ctx.fillStyle = colour;
    ctx.font = '700 24px system-ui, sans-serif';
    ctx.fillText(line, 480, 495, 840);

    ctx.restore();
  }

  return { draw };
}
