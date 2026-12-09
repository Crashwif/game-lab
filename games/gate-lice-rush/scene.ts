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

const MILESTONES: [number, string][] = [
  [120, 'Sneak past the overhead zone banner unnoticed'],
  [150, 'Blend into a family carrying matching luggage'],
  [200, 'Hover awkwardly behind priority business flyers'],
  [250, 'Side-eye the gate agent checking passport photos'],
  [300, 'Squeeze oversized wheelie bag past the sizer box'],
  [500, 'Laser barcode scanner emits a suspicious beep'],
  [1000, 'First class curtain swings open temptingly'],
  [10000, 'Slip undetected onto the jet bridge carpet'],
  [100000, 'Flight attendant hands you warm salted cashews'],
  [1000000, 'Upgraded directly into the pilot spare cockpit seat'],
];

const COLOURS = {
  bgTop: '#0b1626',
  bgFloor: '#1a2434',
  carpet: '#8a1d2e',
  carpetEdge: '#e5ad35',
  brass: '#f3c444',
  rope: '#ad1f34',
  text: '#f1f5f9',
  muted: '#8ba2be',
  accent: '#38bdf8',
  crashed: '#f43f5e',
  cashedOut: '#34d399',
  laser: '#ff2a55',
  pillow1: '#38bdf8',
  pillow2: '#f472b6',
  pillow3: '#facc15',
  bag: '#475569',
};

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function stakeLine(view: SceneView): [string, string] {
  const crashed = view.phase === 'crashed';
  if (view.cashoutX100 !== null) {
    return [`Slipped into Seat 3B at ${formatX(view.cashoutX100)} with pretzels!`, COLOURS.cashedOut];
  }
  if (view.stake === null) {
    return [crashed ? 'Gate agent waved security · watching' : 'Hovering near Zone 1 · spectator mode', COLOURS.muted];
  }
  if (crashed) return [`Rejected! Shuffled to Middle Seat Group 9 (${credits(view.stake)} lost)`, COLOURS.crashed];
  return [`Boarding Priority Lane · ${credits(view.stake)} riding`, COLOURS.brass];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'techno', crash: 'siren' });

  let previousPhase: SceneView['phase'] | null = null;
  let previousCashout: number | null = null;
  let previousMilestone = 0;

  function drawBackground(ctx: CanvasRenderingContext2D, elapsed: number, tension: number, crashed: boolean, age: number): void {
    // Terminal wall & high-tech windows
    const grad = ctx.createLinearGradient(0, 0, 0, 360);
    grad.addColorStop(0, COLOURS.bgTop);
    grad.addColorStop(1, '#151e2e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 960, 360);

    // Terminal polished floor
    const floorGrad = ctx.createLinearGradient(0, 360, 0, 540);
    floorGrad.addColorStop(0, '#131d2a');
    floorGrad.addColorStop(1, COLOURS.bgFloor);
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, 360, 960, 180);

    // Floor tile perspective lines
    ctx.strokeStyle = '#223247';
    ctx.lineWidth = 1.5;
    for (let x = -200; x <= 1160; x += 130) {
      ctx.beginPath();
      ctx.moveTo(x, 360);
      ctx.lineTo(x + (x - 480) * 0.9, 540);
      ctx.stroke();
    }

    // Departure Board / Gate Sign
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 3;
    ctx.fillRect(320, 18, 320, 64);
    ctx.strokeRect(320, 18, 320, 64);

    ctx.fillStyle = '#f59e0b';
    ctx.font = '700 13px ui-monospace, monospace';
    ctx.textAlign = 'left';
    ctx.fillText('FLIGHT WL-777 · GATE B12 · ON TIME', 334, 38);
    const blink = Math.floor(elapsed / 450) % 2 === 0;
    ctx.fillStyle = crashed ? COLOURS.crashed : (blink ? '#22c55e' : '#15803d');
    ctx.fillText(crashed ? 'ZONE 9 REJECT · STANDBY PEN' : 'NOW BOARDING: PRIORITY LICE', 334, 62);

    // Moving carpet belt underfoot (giving rush sensation)
    const carpetSpeed = (elapsed * (1.2 + tension * 1.8)) % 80;
    ctx.fillStyle = COLOURS.carpet;
    ctx.beginPath();
    ctx.moveTo(330, 360);
    ctx.lineTo(630, 360);
    ctx.lineTo(760, 540);
    ctx.lineTo(200, 540);
    ctx.closePath();
    ctx.fill();

    // Gold braided carpet edges
    ctx.strokeStyle = COLOURS.carpetEdge;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(330, 360); ctx.lineTo(200, 540);
    ctx.moveTo(630, 360); ctx.lineTo(760, 540);
    ctx.stroke();

    // Red carpet chevrons sliding backward
    ctx.strokeStyle = '#6e1523';
    ctx.lineWidth = 3;
    for (let yOffset = -80 + carpetSpeed; yOffset < 200; yOffset += 50) {
      const y = 370 + yOffset;
      if (y > 360 && y < 535) {
        const span = 160 + (y - 360) * 1.5;
        ctx.beginPath();
        ctx.moveTo(480 - span * 0.5, y);
        ctx.lineTo(480, y + 16);
        ctx.lineTo(480 + span * 0.5, y);
        ctx.stroke();
      }
    }

    // Velvet Stanchions
    const stanchions = [
      { x: 260, y: 360, h: 60 }, { x: 170, y: 470, h: 80 },
      { x: 700, y: 360, h: 60 }, { x: 790, y: 470, h: 80 },
    ];
    for (const s of stanchions) {
      ctx.fillStyle = COLOURS.brass;
      ctx.fillRect(s.x - 3, s.y - s.h, 6, s.h);
      ctx.beginPath();
      ctx.arc(s.x, s.y - s.h, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(s.x, s.y, 16, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Velvet ropes draped between stanchions
    ctx.strokeStyle = COLOURS.rope;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(260, 360 - 50);
    ctx.quadraticCurveTo(215, 360 + 15, 170, 470 - 70);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(700, 360 - 50);
    ctx.quadraticCurveTo(745, 360 + 15, 790, 470 - 70);
    ctx.stroke();

    // Scanner Arch with Laser Beams
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(400, 180, 24, 180);
    ctx.fillRect(536, 180, 24, 180);
    ctx.fillRect(390, 170, 180, 22);

    // Laser sweeps
    const laserPhase = (elapsed * 0.006) % Math.PI;
    const laserY = 210 + Math.sin(laserPhase) * 110;
    ctx.strokeStyle = crashed ? `rgba(255, 30, 60, ${0.8 + 0.2 * Math.sin(age * 30)})` : COLOURS.laser;
    ctx.shadowColor = COLOURS.laser;
    ctx.shadowBlur = 12;
    ctx.lineWidth = 3 + tension * 2;
    ctx.beginPath();
    ctx.moveTo(424, laserY);
    ctx.lineTo(536, laserY + Math.sin(elapsed * 0.01) * 8);
    ctx.stroke();
    ctx.shadowBlur = 0;
  }

  function drawProtagonist(ctx: CanvasRenderingContext2D, cx: number, cy: number, tension: number, crashed: boolean, age: number, cashed: boolean): void {
    ctx.save();
    ctx.translate(cx, cy);

    // If crashed, the gate agents tackle / drag the commuter down
    if (crashed) {
      const drop = Math.min(60, age * 120);
      const roll = Math.min(1.2, age * 2.4);
      ctx.translate(drop * 0.5, drop);
      ctx.rotate(roll);
    }

    // Waddle sway
    const waddle = crashed ? 0 : Math.sin(cy * 0.08) * (4 + tension * 8);
    ctx.rotate((waddle * Math.PI) / 180);

    // Overstuffed Duffel Bag (Left)
    ctx.fillStyle = COLOURS.bag;
    ctx.beginPath();
    ctx.roundRect(-70, -20, 34, 46, 8);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    // Luggage tags flapping
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-74, -14, 8, 14);

    // Overstuffed Duffel Bag (Right)
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.roundRect(36, -24, 36, 50, 8);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.stroke();
    // Fragile sticker
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(44, -12, 18, 10);

    // Commuter Legs / Running sneakers
    ctx.fillStyle = '#1e3a8a';
    const legOffset = Math.sin(cy * 0.15) * 8;
    ctx.fillRect(-18, 20, 11, 24 + legOffset);
    ctx.fillRect(7, 20, 11, 24 - legOffset);
    // Shoes
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(-22, 42 + legOffset, 16, 8);
    ctx.fillRect(6, 42 - legOffset, 16, 8);

    // Trenchcoat / Overstuffed Jacket
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.ellipse(0, 0, 38 + tension * 4, 32, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2;
    ctx.stroke();

    // 3 St捱ked Neck Pillows!
    const pillows = [
      { y: -16, c: COLOURS.pillow1, rx: 28, ry: 9 },
      { y: -26, c: COLOURS.pillow2, rx: 25, ry: 8 },
      { y: -35, c: COLOURS.pillow3, rx: 22, ry: 7 },
    ];
    for (const p of pillows) {
      ctx.fillStyle = p.c;
      ctx.beginPath();
      ctx.ellipse(0, p.y, p.rx, p.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // Head
    ctx.fillStyle = '#fed7aa';
    ctx.beginPath();
    ctx.arc(0, -48, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Messy hair
    ctx.fillStyle = '#5c3a21';
    ctx.beginPath();
    ctx.arc(0, -56, 14, Math.PI, 0);
    ctx.fill();

    // Nervous Eyes
    const eyeJitter = crashed ? 0 : (Math.random() - 0.5) * tension * 3;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-6 + eyeJitter, -48, 5, 0, Math.PI * 2);
    ctx.arc(6 + eyeJitter, -48, 5, 0, Math.PI * 2);
    ctx.fill();

    // Pupils looking sideways toward gate scanner
    ctx.fillStyle = crashed ? '#dc2626' : '#0f172a';
    ctx.beginPath();
    ctx.arc(-4 + eyeJitter * 1.5, -48, crashed ? 4 : 2.5, 0, Math.PI * 2);
    ctx.arc(8 + eyeJitter * 1.5, -48, crashed ? 4 : 2.5, 0, Math.PI * 2);
    ctx.fill();

    // Mouth
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (crashed) {
      // Screaming O-mouth
      ctx.fillStyle = '#7f1d1d';
      ctx.arc(0, -39, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (cashed) {
      // Relieved smile
      ctx.arc(0, -44, 7, 0.2, Math.PI - 0.2);
      ctx.stroke();
    } else {
      // Wavy terrified grimace
      ctx.moveTo(-7, -40);
      ctx.quadraticCurveTo(0, -40 - tension * 6, 7, -40);
      ctx.stroke();
    }

    // Sweat Drops flying off
    if (!crashed && tension > 0.2) {
      ctx.fillStyle = '#67e8f9';
      const sweatCount = Math.floor(tension * 4);
      for (let i = 0; i < sweatCount; i++) {
        const sx = 20 + i * 8 + Math.sin(cy * 0.2 + i) * 6;
        const sy = -52 - i * 6;
        ctx.beginPath();
        ctx.arc(sx, sy, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Mini ginger ale can in hand when cashed out!
    if (cashed) {
      ctx.fillStyle = '#16a34a';
      ctx.fillRect(26, -10, 12, 20);
      ctx.fillStyle = '#fef08a';
      ctx.font = '600 7px sans-serif';
      ctx.fillText('ALE', 27, 4);
    }

    ctx.restore();
  }

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, _now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const cashed = view.cashoutX100 !== null;
    const tension = clamp01(1 - 100 / view.currentX100);

    audio.update(view.phase, tension);
    const milestone = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;

    // Audio cue transitions
    if (previousPhase !== null && running && cashed && previousCashout === null) {
      audio.cashout();
      audio.fx('kaching', 0.8);
    }
    if (crashed && previousPhase !== 'crashed') {
      audio.crash('siren', previousPhase === null || view.crashAge > 1500);
      audio.fx('alarm' in {} ? 'bell' : 'siren', 1.0);
    }
    if (running && previousPhase === 'running' && milestone > previousMilestone) {
      audio.milestone(milestone);
      audio.fx('beep', 0.6 + 0.4 * tension);
    }

    previousPhase = view.phase;
    previousCashout = view.cashoutX100;
    previousMilestone = milestone;

    const age = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 14 * clamp01(1 - age / 0.6) ** 2 : 0;

    ctx.save();
    ctx.translate(shake * Math.sin(age * 55), shake * Math.sin(age * 41));

    // Airport boarding background
    drawBackground(ctx, view.elapsed, tension, crashed, age);

    // Waddling protagonist in the priority lane
    const bob = running ? Math.sin(view.elapsed * 0.015) * 6 : 0;
    const px = 480;
    const py = 410 + bob;
    drawProtagonist(ctx, px, py, tension, crashed, age, cashed);

    // Crash Red Alarm Overlays
    if (crashed) {
      const redFlash = Math.sin(age * 18);
      if (redFlash > 0) {
        ctx.fillStyle = `rgba(220, 38, 38, ${0.28 * redFlash * clamp01(2 - age)})`;
        ctx.fillRect(0, 0, 960, 540);
      }
      ctx.fillStyle = COLOURS.crashed;
      ctx.font = '900 28px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('🚨 BARCODE REJECTED! STANDBY PEN GROUP 9! 🚨', 480, 160);
    }

    // Cashed out celebration aura
    if (cashed && !crashed) {
      ctx.fillStyle = 'rgba(52, 211, 153, 0.15)';
      ctx.fillRect(0, 0, 960, 540);
      ctx.fillStyle = COLOURS.cashedOut;
      ctx.font = '800 24px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('✨ PAST THE VELVET ROPE · FIRST CLASS PRETZELS UNLOCKED ✨', 480, 160);
    }

    // Multiplier Header HUD
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = COLOURS.text;
    ctx.font = '800 32px system-ui, sans-serif';
    ctx.fillText('GATE LICE RUSH', 480, 102);

    const punch = crashed ? (1 - clamp01((age - 0.12) / 0.25)) ** 2 : 0;
    const tint = crashed ? COLOURS.crashed : (cashed ? COLOURS.cashedOut : COLOURS.accent);
    ctx.fillStyle = tint;
    ctx.font = `800 ${68 * (1 + 0.18 * punch)}px ui-monospace, monospace`;
    ctx.fillText(formatX(view.currentX100), 480, 240);

    // Milestone text banner
    const passed = running ? MILESTONES[milestone - 1] : undefined;
    const caption = passed?.[1] ?? (crashed ? 'Boarding denied at the sizer box' : 'Zone 1 Boarding in Progress...');
    ctx.fillStyle = COLOURS.muted;
    ctx.font = '600 20px system-ui, sans-serif';
    ctx.fillText(caption, 480, 310, 840);

    // Stake line
    const [line, colour] = stakeLine(view);
    ctx.fillStyle = colour;
    ctx.font = '700 22px system-ui, sans-serif';
    ctx.fillText(line, 480, 510, 880);

    ctx.restore();
  }

  return { draw };
}
