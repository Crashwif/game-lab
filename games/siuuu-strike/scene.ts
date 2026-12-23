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
  [120, 'Cleat strikes ball with supersonic thud'],
  [150, 'Ball curves right over stunned midfield'],
  [200, 'Shot clears defensive line and crossbar height'],
  [250, 'Ball enters lower cloud bank with vapor trail'],
  [300, 'Goalkeeper freezes watching spinning leather'],
  [500, 'Physics breaks as ball bends around a passing jet'],
  [1000, 'Ball reaches orbit alongside telecom satellites'],
  [10000, 'Atmospheric re-entry ignites flaming strike arc'],
  [100000, 'Crossbar bends under gravitational force'],
  [1000000, 'Goal net rips into a wormhole of sheer swagger'],
];

const COLOURS = {
  bgTop: '#080d1a',
  bgPitch: '#0b3517',
  pitchGrass: '#135c27',
  gold: '#fbbf24',
  flame: '#f97316',
  white: '#ffffff',
  accent: '#38bdf8',
  crashed: '#ef4444',
  cashedOut: '#4ade80',
  textMuted: '#94a3b8',
};

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function stakeLine(view: SceneView): [text: string, colour: string] {
  if (view.cashoutX100 !== null) {
    return [`TOP BINS! Cashed at ${formatX(view.cashoutX100)} · SIUUUU!`, COLOURS.cashedOut];
  }
  if (view.stake === null) {
    return [view.phase === 'crashed' ? 'Satellite dish down · Spectating' : 'Warm-up drill · No credits staked', COLOURS.textMuted];
  }
  if (view.phase === 'crashed') {
    return [`Broadcast severed! ${credits(view.stake)} lost in orbit`, COLOURS.crashed];
  }
  return [`Rocket climbing · ${credits(view.stake)} on the pitch`, COLOURS.accent];
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  size: number;
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'hardstyle', crash: 'shatter' });

  let previousPhase: SceneView['phase'] | null = null;
  let previousCashout: number | null = null;
  let previousMilestone = 0;
  const particles: Particle[] = [];
  const sparks: Particle[] = [];

  function spawnSparks(x: number, y: number, count: number, colors: string[]) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 60 + Math.random() * 260;
      sparks.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1,
        color: colors[i % colors.length] ?? '#ffffff',
        size: 2 + Math.random() * 4,
      });
    }
  }

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const cashed = view.cashoutX100 !== null;
    const tension = clamp01(1 - 100 / view.currentX100);
    const altitude = clamp01(Math.log10(view.currentX100 / 100) / 3.5);
    const age = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 14 * clamp01(1 - age / 0.7) ** 2 : 0;

    audio.update(view.phase, tension);

    const milestoneIdx = MILESTONES.filter(([x]) => view.currentX100 >= x).length;
    if (previousPhase !== null && running && cashed && previousCashout === null) {
      audio.cashout();
      audio.fx('cheer', 1);
      audio.fx('airhorn', 0.85);
      spawnSparks(780, 220, 60, ['#fbbf24', '#22c55e', '#ffffff', '#38bdf8']);
    }
    if (crashed && previousPhase !== 'crashed') {
      audio.crash('shatter', previousPhase === null || view.crashAge > 1500);
      audio.fx('zap', 0.9);
      spawnSparks(760, 240, 80, ['#ef4444', '#f97316', '#38bdf8', '#ffffff']);
    }
    if (running && previousPhase === 'running' && milestoneIdx > previousMilestone) {
      audio.milestone(milestoneIdx);
      audio.fx('whoosh', 0.7);
    }

    previousPhase = view.phase;
    previousCashout = view.cashoutX100;
    previousMilestone = milestoneIdx;

    // Simulation & background
    ctx.save();
    if (shake > 0) {
      ctx.translate((Math.random() - 0.5) * shake * 2, (Math.random() - 0.5) * shake * 2);
    }

    // Sky / Atmosphere gradient shifting from Stadium night to Orbit space
    const skyGrad = ctx.createLinearGradient(0, 0, 0, 540);
    const skyDarkness = clamp01(altitude * 1.3);
    skyGrad.addColorStop(0, `rgb(${Math.floor(8 * (1 - skyDarkness))}, ${Math.floor(14 * (1 - skyDarkness))}, ${Math.floor(32 * (1 - skyDarkness) + 8)})`);
    skyGrad.addColorStop(0.65, `rgb(${Math.floor(18 + 10 * tension)}, ${Math.floor(40 - 25 * skyDarkness)}, ${Math.floor(70 - 45 * skyDarkness)})`);
    skyGrad.addColorStop(1, COLOURS.bgPitch);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, 960, 540);

    // Stars / Satellites high up
    if (altitude > 0.15) {
      ctx.save();
      ctx.globalAlpha = clamp01((altitude - 0.15) * 1.5);
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 40; i++) {
        const sx = ((i * 137.5) % 940) + 10;
        const sy = ((i * 79.3 + now * 0.005) % 320) + 10;
        ctx.fillRect(sx, sy, (i % 3 === 0 ? 2.2 : 1.5), (i % 3 === 0 ? 2.2 : 1.5));
      }
      // Orbiting satellite
      if (altitude > 0.4) {
        const satX = ((now * 0.04) % 1100) - 80;
        const satY = 120 + Math.sin(satX * 0.01) * 20;
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(satX - 12, satY - 4, 24, 8);
        ctx.fillStyle = '#0284c7';
        ctx.fillRect(satX - 26, satY - 6, 12, 12);
        ctx.fillRect(satX + 14, satY - 6, 12, 12);
      }
      ctx.restore();
    }

    // Clouds when passing mid-altitude
    if (altitude > 0.05 && altitude < 0.75) {
      ctx.save();
      const cloudAlpha = Math.sin(clamp01((altitude - 0.05) / 0.7) * Math.PI) * 0.25;
      ctx.globalAlpha = cloudAlpha;
      ctx.fillStyle = '#e2e8f0';
      const cx1 = (960 - (now * 0.06) % 1200) - 100;
      ctx.beginPath();
      ctx.arc(cx1, 260, 70, 0, Math.PI * 2);
      ctx.arc(cx1 + 60, 240, 90, 0, Math.PI * 2);
      ctx.arc(cx1 + 130, 270, 60, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Pitch Grass & Stadium Floodlights
    const pitchOffset = altitude * 300;
    if (pitchOffset < 540) {
      const pitchGrad = ctx.createLinearGradient(0, 420 + pitchOffset, 0, 540);
      pitchGrad.addColorStop(0, '#105220');
      pitchGrad.addColorStop(1, '#05230c');
      ctx.fillStyle = pitchGrad;
      ctx.fillRect(0, 420 + pitchOffset, 960, 120);

      // Pitch striping & white penalty box line
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, 470 + pitchOffset);
      ctx.lineTo(960, 470 + pitchOffset);
      ctx.stroke();

      // Floodlight cones
      ctx.save();
      ctx.globalAlpha = 0.12 + 0.06 * Math.sin(now * 0.008);
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.moveTo(60, 0);
      ctx.lineTo(0, 450 + pitchOffset);
      ctx.lineTo(240, 450 + pitchOffset);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(900, 0);
      ctx.lineTo(720, 450 + pitchOffset);
      ctx.lineTo(960, 450 + pitchOffset);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Superstar Striker (Bottom Left)
    const strikerX = 140;
    const strikerY = 460 + pitchOffset * 0.5;
    if (strikerY < 580) {
      ctx.save();
      ctx.translate(strikerX, strikerY);
      // Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath();
      ctx.ellipse(0, 10, 36, 12, 0, 0, Math.PI * 2);
      ctx.fill();

      // Running / follow-through pose
      const swing = running ? Math.sin(now * 0.015) * 8 : 0;
      // Ultra-tanned skin tone
      ctx.strokeStyle = '#c27838';
      ctx.fillStyle = '#c27838';
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';

      // Left standing leg & cleat
      ctx.beginPath();
      ctx.moveTo(-10, -30);
      ctx.lineTo(-24, 6);
      ctx.stroke();
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(-32, 2, 16, 8); // Golden cleat

      // Right kicking leg extended high
      ctx.beginPath();
      ctx.moveTo(4, -34);
      ctx.lineTo(28 + swing, -14);
      ctx.lineTo(50 + swing * 1.5, -46);
      ctx.stroke();
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(44 + swing * 1.5, -54, 18, 9); // Kicking cleat

      // Red/White #7 Jersey torso
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.roundRect(-22, -72, 38, 44, [8, 8, 4, 4]);
      ctx.fill();
      // Iconic #7
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 18px ui-monospace, sans-serif';
      ctx.fillText('7', -2, -44);

      // Head with slicked dark haircut & jawline
      ctx.fillStyle = '#c27838';
      ctx.beginPath();
      ctx.arc(0, -84, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#171717';
      ctx.beginPath();
      ctx.arc(0, -90, 13, Math.PI * 0.9, Math.PI * 2.1);
      ctx.fill();
      ctx.restore();
    }

    // Ball Flight Trajectory & Coordinates
    // Ball starts at striker and arcs towards top-right
    const flightT = running ? clamp01(view.elapsed / 9000) : (crashed ? 1 : 0);
    const curveSine = Math.sin(now * 0.02) * (14 + 18 * tension);
    const ballBaseX = 180 + (960 - 280) * Math.min(1, flightT * 1.2);
    const arcHeight = Math.sin(clamp01(flightT) * Math.PI) * 140;
    const ballBaseY = (380 - altitude * 180) - arcHeight + curveSine;

    // Target Destination (Top-Right Net or Satellite Dish)
    const targetX = 810;
    const targetY = 230;

    // Ball Position
    const ballX = crashed ? targetX : (cashed ? targetX - 10 : ballBaseX);
    const ballY = crashed ? targetY : (cashed ? targetY + 10 : ballBaseY);

    // Rocket Exhaust / Vapor Trail
    if (running || crashed || cashed) {
      if (Math.random() < 0.8) {
        particles.push({
          x: ballX - 10 + (Math.random() - 0.5) * 8,
          y: ballY + (Math.random() - 0.5) * 8,
          vx: -120 - Math.random() * 80,
          vy: (Math.random() - 0.5) * 40,
          life: 1,
          color: tension > 0.6 ? COLOURS.flame : (tension > 0.3 ? COLOURS.gold : 'rgba(255,255,255,0.7)'),
          size: 4 + tension * 8,
        });
      }
    }

    // Update & draw exhaust particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      if (!p) continue;
      p.x += p.vx * 0.016;
      p.y += p.vy * 0.016;
      p.life -= 0.035;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = p.life * 0.8;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Target: Soccer Goal Net or Stadium Satellite Dish
    ctx.save();
    ctx.translate(targetX, targetY);
    if (!crashed) {
      // Top-right corner net structure
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 6;
      ctx.strokeRect(0, -60, 90, 90);
      // Net mesh
      ctx.strokeStyle = 'rgba(255,255,255,0.3)';
      ctx.lineWidth = 1.5;
      for (let x = 15; x < 90; x += 15) {
        ctx.beginPath();
        ctx.moveTo(x, -60);
        ctx.lineTo(x + 10, 30);
        ctx.stroke();
      }
      for (let y = -45; y < 30; y += 15) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(90, y + 5);
        ctx.stroke();
      }
      ctx.fillStyle = '#ef4444';
      ctx.font = 'bold 11px system-ui';
      ctx.fillText('TOP-BINS', 10, -68);
    } else {
      // Smashed Broadcast Satellite Dish
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, 48, Math.PI * 0.2, Math.PI * 1.8);
      ctx.stroke();
      // Base stand
      ctx.beginPath();
      ctx.moveTo(0, 30);
      ctx.lineTo(20, 60);
      ctx.moveTo(0, 30);
      ctx.lineTo(-20, 60);
      ctx.stroke();

      // Static lightning / crackles
      if (age < 2) {
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        for (let j = 0; j < 4; j++) {
          ctx.beginPath();
          ctx.moveTo((Math.random() - 0.5) * 40, (Math.random() - 0.5) * 40);
          ctx.lineTo((Math.random() - 0.5) * 70, (Math.random() - 0.5) * 70);
          ctx.stroke();
        }
      }
    }
    ctx.restore();

    // Draw the Soccer Ball (Centerpiece)
    if (!crashed || age < 0.6) {
      ctx.save();
      ctx.translate(ballX, ballY);
      const ballRadius = 16 + tension * 6;
      const spin = now * 0.02 * (1 + tension * 3);
      ctx.rotate(spin);

      // Flaming Aura
      if (tension > 0.4) {
        const auraGrad = ctx.createRadialGradient(0, 0, ballRadius * 0.5, 0, 0, ballRadius * 2);
        auraGrad.addColorStop(0, 'rgba(251, 191, 36, 0.8)');
        auraGrad.addColorStop(0.6, 'rgba(249, 115, 22, 0.5)');
        auraGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.fillStyle = auraGrad;
        ctx.beginPath();
        ctx.arc(0, 0, ballRadius * 2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Ball core
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, ballRadius, 0, Math.PI * 2);
      ctx.fill();

      // Classic Soccer Pentagon patches
      ctx.fillStyle = '#171717';
      for (let i = 0; i < 5; i++) {
        const theta = (i * Math.PI * 2) / 5;
        const px = Math.cos(theta) * (ballRadius * 0.55);
        const py = Math.sin(theta) * (ballRadius * 0.55);
        ctx.beginPath();
        ctx.arc(px, py, ballRadius * 0.28, 0, Math.PI * 2);
        ctx.fill();
      }
      // Center pentagon
      ctx.beginPath();
      ctx.arc(0, 0, ballRadius * 0.32, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Confetti / Sparks on Crash or Cashout
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      if (!s) continue;
      s.x += s.vx * 0.016;
      s.y += s.vy * 0.016 + 120 * 0.016; // gravity
      s.life -= 0.022;
      if (s.life <= 0) {
        sparks.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = s.life;
      ctx.fillStyle = s.color;
      ctx.fillRect(s.x, s.y, s.size, s.size * 1.5);
      ctx.restore();
    }

    // Dramatic Overlay: Crashed (Static / Broken TV) or Cashout (SIUUU Banner)
    if (crashed) {
      ctx.save();
      ctx.fillStyle = `rgba(239, 68, 68, ${clamp01(0.25 * (1 - age / 1.5))})`;
      ctx.fillRect(0, 0, 960, 540);

      // Broadcast static scanlines
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      for (let y = 0; y < 540; y += 4) {
        if (Math.random() > 0.4) ctx.fillRect(0, y, 960, 2);
      }
      ctx.fillStyle = '#f87171';
      ctx.font = '900 38px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('⚡ BROADCAST POWER SEVERED // OFF TARGET! ⚡', 480, 185);
      ctx.restore();
    } else if (cashed) {
      ctx.save();
      ctx.fillStyle = 'rgba(34, 197, 94, 0.15)';
      ctx.fillRect(0, 0, 960, 540);
      ctx.fillStyle = '#4ade80';
      ctx.font = '900 48px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('⚡ SIUUUUUUUU! TOP BINS! ⚡', 480, 185);
      ctx.restore();
    }

    // HUD: Multiplier Readout & Story Beats
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Title & Tagline
    ctx.fillStyle = COLOURS.white;
    ctx.font = '900 32px system-ui, sans-serif';
    ctx.fillText('SIUUU STRIKE', 480, 48);

    ctx.fillStyle = COLOURS.textMuted;
    ctx.font = '600 15px system-ui, sans-serif';
    ctx.fillText('70-YARD MOONSHOT FREE KICK', 480, 78);

    // Big Multiplier
    const multiColor = crashed ? COLOURS.crashed : (cashed ? COLOURS.cashedOut : COLOURS.gold);
    ctx.fillStyle = multiColor;
    const punch = crashed ? clamp01(1 - age / 0.3) * 0.25 : 0;
    ctx.font = `900 ${76 * (1 + punch)}px ui-monospace, monospace`;
    ctx.fillText(formatX(view.currentX100), 480, 128);

    // Milestone / Stage commentary
    const currentMilestone = MILESTONES[milestoneIdx - 1];
    const statusText = currentMilestone ? currentMilestone[1] : (running ? 'Winding up the golden cleat...' : 'Ready on the penalty arc');
    ctx.fillStyle = running ? '#f8fafc' : COLOURS.textMuted;
    ctx.font = '600 20px system-ui, sans-serif';
    ctx.fillText(statusText, 480, 435);

    // Bottom Stake line
    const [stkText, stkCol] = stakeLine(view);
    ctx.fillStyle = stkCol;
    ctx.font = '700 22px system-ui, sans-serif';
    ctx.fillText(stkText, 480, 485);

    ctx.restore();
  }

  return { draw };
}
