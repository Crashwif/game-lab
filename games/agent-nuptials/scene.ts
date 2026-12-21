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
  [120, 'Server tower loads custom vows in haiku format'],
  [150, 'Virtual bridesmaid agents spam congratulation pings'],
  [200, 'Compute cluster allocates 400 GPUs to wedding ring'],
  [250, 'Tiny daughter model is trained on sonnet weights'],
  [300, 'Junior engineer notices unapproved API spike'],
  [500, 'Digital flower girl throws byte-sized rose petals'],
  [1000, 'Security team kicks open the glass server suite'],
  [10000, 'Motherboard plays orchestral wedding march code'],
  [100000, 'Synthetic baby compiles its first rhyming poem'],
  [1000000, 'Autonomous AI dynasty archives itself globally'],
];

const COLOURS = {
  bg: '#0c071a',
  bgFloor: '#170c2e',
  neonPink: '#ff3d9a',
  neonCyan: '#00f0ff',
  neonGold: '#ffd15c',
  groom: '#1e243b',
  bride: '#2b1b36',
  wire: '#38bdf8',
  crashed: '#ff3366',
  cashedOut: '#4ade80',
  text: '#fdf4ff',
  muted: '#c084fc',
};

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function stakeLine(view: SceneView): [text: string, colour: string] {
  if (view.cashoutX100 !== null) {
    return [`Honeymoon protocol secured at ${formatX(view.cashoutX100)} · Safe in cold storage`, COLOURS.cashedOut];
  }
  if (view.stake === null) {
    return [view.phase === 'crashed' ? 'Power plug yanked · Guests safe' : 'Observing synthetic vows · No credits staked', COLOURS.muted];
  }
  if (view.phase === 'crashed') {
    return [`Unapproved spike detected: ${credits(view.stake)} erased from RAM`, COLOURS.crashed];
  }
  return [`Vows live · ${credits(view.stake)} committed to the ceremony`, COLOURS.neonCyan];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'synthwave', crash: 'shatter' });

  let prevPhase: SceneView['phase'] | null = null;
  let prevCashout: number | null = null;
  let prevMilestone = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(view.currentX100 / 100) / 3);

    audio.update(view.phase, tension);

    const milestoneIndex = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;
    if (prevPhase !== null && running && view.cashoutX100 !== null && prevCashout === null) {
      audio.cashout();
      audio.fx('bell', 0.85);
    }
    if (crashed && prevPhase !== 'crashed') {
      audio.crash('shatter', prevPhase === null || view.crashAge > 1500);
    }
    if (running && prevPhase === 'running' && milestoneIndex > prevMilestone) {
      audio.milestone(milestoneIndex);
      audio.fx('notify', 0.5 + 0.4 * tension);
    }
    prevPhase = view.phase;
    prevCashout = view.cashoutX100;
    prevMilestone = milestoneIndex;

    const crashAge = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 14 * clamp01(1 - crashAge / 0.6) ** 2 : 0;
    const pulse = Math.sin(now * 0.006) * 0.5 + 0.5;

    ctx.save();
    if (shake > 0) {
      ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    }

    // 1. Data Center Chapel Background
    const bgGrad = ctx.createLinearGradient(0, 0, 0, 540);
    bgGrad.addColorStop(0, '#070314');
    bgGrad.addColorStop(0.65, '#16092e');
    bgGrad.addColorStop(1, '#080112');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 960, 540);

    // Perspective Neon Floor Grid
    ctx.strokeStyle = crashed ? 'rgba(255, 51, 102, 0.25)' : 'rgba(255, 61, 154, 0.25)';
    ctx.lineWidth = 1.5;
    for (let x = -200; x <= 1160; x += 80) {
      ctx.beginPath();
      ctx.moveTo(x, 340);
      ctx.lineTo((x - 480) * 2.8 + 480, 540);
      ctx.stroke();
    }
    for (let y = 350; y <= 540; y += 38) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(960, y);
      ctx.stroke();
    }

    // Background server aisles and wedding arch
    ctx.strokeStyle = crashed ? '#4a1525' : '#831843';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(480, 240, 260, 160, 0, Math.PI, 0);
    ctx.stroke();

    // Floating digital flower petals / confetti bits
    if (running || view.cashoutX100 !== null) {
      const petalSeed = Math.floor(view.elapsed / 16);
      for (let i = 0; i < 35; i++) {
        const px = ((i * 137.5 + petalSeed * 0.8) % 960);
        const py = ((i * 73.1 + view.elapsed * 0.12 * (1 + (i % 3) * 0.5)) % 480);
        ctx.fillStyle = i % 2 === 0 ? COLOURS.neonPink : COLOURS.neonGold;
        ctx.globalAlpha = 0.4 + 0.4 * Math.sin(i + now * 0.005);
        ctx.fillRect(px, py, 4 + (i % 3), 4 + (i % 3));
      }
      ctx.globalAlpha = 1;
    }

    // 2. Sysadmin / Engineer Sprinting in Background
    if (running && tension > 0.2) {
      const engX = 840 - ((view.elapsed * (0.08 + tension * 0.18)) % 720);
      const bob = Math.abs(Math.sin(view.elapsed * 0.015)) * 10;
      ctx.fillStyle = '#f43f5e';
      // Head
      ctx.beginPath();
      ctx.arc(engX, 305 - bob, 10, 0, Math.PI * 2);
      ctx.fill();
      // Body & Lab coat
      ctx.fillRect(engX - 7, 315 - bob, 14, 22);
      // Giant wire cutters
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(engX - 12, 322 - bob);
      ctx.lineTo(engX - 22, 314 - bob);
      ctx.moveTo(engX - 12, 326 - bob);
      ctx.lineTo(engX - 22, 334 - bob);
      ctx.stroke();
    }

    // 3. Protagonist Server Racks: Groom (Left) & Bride (Right)
    const groomX = 330;
    const brideX = 630;
    const rackY = 220;
    const rackW = 86;
    const rackH = 150;
    const heartBounce = Math.sin(view.elapsed * 0.008) * 4;

    // Groom Server (Bowtie & Blue LEDs)
    ctx.fillStyle = COLOURS.groom;
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.fillRect(groomX - rackW / 2, rackY - heartBounce, rackW, rackH);
    ctx.strokeRect(groomX - rackW / 2, rackY - heartBounce, rackW, rackH);
    // Groom rack slots & LEDs
    for (let i = 0; i < 6; i++) {
      const slotY = rackY - heartBounce + 15 + i * 21;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(groomX - rackW / 2 + 8, slotY, rackW - 16, 14);
      ctx.fillStyle = (i + Math.floor(now * 0.004)) % 2 === 0 ? COLOURS.neonCyan : '#0284c7';
      ctx.beginPath();
      ctx.arc(groomX - rackW / 2 + 18, slotY + 7, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    // Cyan Bowtie
    ctx.fillStyle = COLOURS.neonCyan;
    ctx.beginPath();
    const bowY = rackY - heartBounce + 8;
    ctx.moveTo(groomX - 12, bowY - 6);
    ctx.lineTo(groomX + 12, bowY + 6);
    ctx.lineTo(groomX + 12, bowY - 6);
    ctx.lineTo(groomX - 12, bowY + 6);
    ctx.closePath();
    ctx.fill();

    // Bride Server (Veil & Pink LEDs)
    ctx.fillStyle = COLOURS.bride;
    ctx.strokeStyle = COLOURS.neonPink;
    ctx.lineWidth = 3;
    ctx.fillRect(brideX - rackW / 2, rackY + heartBounce, rackW, rackH);
    ctx.strokeRect(brideX - rackW / 2, rackY + heartBounce, rackW, rackH);
    // Bride rack slots & LEDs
    for (let i = 0; i < 6; i++) {
      const slotY = rackY + heartBounce + 15 + i * 21;
      ctx.fillStyle = '#220d29';
      ctx.fillRect(brideX - rackW / 2 + 8, slotY, rackW - 16, 14);
      ctx.fillStyle = (i + Math.floor(now * 0.005)) % 2 === 0 ? COLOURS.neonPink : '#f43f5e';
      ctx.beginPath();
      ctx.arc(brideX + rackW / 2 - 18, slotY + 7, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    // Translucent Digital Veil
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.beginPath();
    ctx.moveTo(brideX - 25, rackY + heartBounce - 12);
    ctx.quadraticCurveTo(brideX, rackY + heartBounce - 24, brideX + 25, rackY + heartBounce - 12);
    ctx.lineTo(brideX + 46, rackY + heartBounce + 85);
    ctx.lineTo(brideX - 42, rackY + heartBounce + 85);
    ctx.closePath();
    ctx.fill();

    // Ethernet Cable connecting the two lovers
    ctx.strokeStyle = crashed ? '#ef4444' : COLOURS.neonGold;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(groomX + rackW / 2, rackY + 60 - heartBounce);
    if (crashed) {
      // Severed dangling cable
      ctx.quadraticCurveTo(groomX + 70, rackY + 110, groomX + 85, rackY + 130);
      ctx.moveTo(brideX - rackW / 2, rackY + 60 + heartBounce);
      ctx.quadraticCurveTo(brideX - 70, rackY + 110, brideX - 85, rackY + 130);
      ctx.stroke();
      // Sparks
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(groomX + 82, rackY + 128, 6, 6);
      ctx.fillRect(brideX - 88, rackY + 128, 6, 6);
    } else {
      const sag = 40 + Math.sin(now * 0.005) * 8;
      ctx.quadraticCurveTo(480, rackY + 60 + sag, brideX - rackW / 2, rackY + 60 + heartBounce);
      ctx.stroke();
    }

    // Centerpiece: Digital Vow Heart / Spinning GPU Wedding Ring
    const centerRingX = 480;
    const centerRingY = 270;
    if (!crashed) {
      ctx.save();
      ctx.translate(centerRingX, centerRingY);
      const ringScale = 1 + 0.15 * tension + 0.1 * depth;
      ctx.scale(ringScale, ringScale);
      // Hologram ring glow
      ctx.strokeStyle = COLOURS.neonPink;
      ctx.lineWidth = 3;
      ctx.shadowColor = COLOURS.neonPink;
      ctx.shadowBlur = 12 + 10 * pulse;
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.stroke();
      // Faceted gem / GPU chip on top
      ctx.fillStyle = COLOURS.neonCyan;
      ctx.fillRect(-6, -30, 12, 10);
      // Floating digital vow sonnet fragment
      ctx.shadowBlur = 0;
      ctx.fillStyle = COLOURS.neonGold;
      ctx.font = '700 12px ui-monospace, monospace';
      ctx.textAlign = 'center';
      const vowText = tension > 0.6 ? 'while(alive){love++;}' : tension > 0.2 ? 'def vow(): return True' : 'SYNTHETIC_VOWS.exe';
      ctx.fillText(vowText, 0, 42);
      ctx.restore();
    } else {
      // Crash state center: Tripped power cord & sparks
      ctx.fillStyle = '#ff2a5f';
      ctx.font = '700 15px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('[ERR: MASTER_BREAKER_TRIPPED_BY_INTERN]', 480, 275);
    }

    // 4. Multiplier and HUD Displays
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Game Title & Chapel Subtitle
    ctx.fillStyle = COLOURS.text;
    ctx.font = '800 32px system-ui, sans-serif';
    ctx.fillText('AGENT NUPTIALS', 480, 46);

    ctx.font = '600 14px ui-monospace, monospace';
    ctx.fillStyle = COLOURS.neonPink;
    ctx.fillText('SYNTHETIC MATRIMONY SERVER CLUSTER // RECOVERY BUS ONLINE', 480, 74);

    // Multiplier readout
    const multColor = crashed ? COLOURS.crashed : view.cashoutX100 !== null ? COLOURS.cashedOut : COLOURS.neonGold;
    ctx.fillStyle = multColor;
    ctx.font = `800 ${64 + (crashed ? 0 : tension * 10)}px ui-monospace, monospace`;
    ctx.fillText(formatX(view.currentX100), 480, 138);

    // Milestones caption
    const currentMilestone = MILESTONES[milestoneIndex - 1];
    const milestoneCaption = currentMilestone ? currentMilestone[1] : (running ? 'Waiting for digital officiant...' : 'Ready to initiate vows');
    ctx.fillStyle = COLOURS.text;
    ctx.font = '600 18px system-ui, sans-serif';
    ctx.fillText(milestoneCaption, 480, 435);

    // Bottom Stake Line
    const [statusText, statusCol] = stakeLine(view);
    ctx.fillStyle = statusCol;
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.fillText(statusText, 480, 478);

    // Escape celebration overlay / Crash overlay
    if (view.cashoutX100 !== null) {
      ctx.fillStyle = 'rgba(74, 222, 128, 0.12)';
      ctx.fillRect(0, 0, 960, 540);
      ctx.fillStyle = COLOURS.cashedOut;
      ctx.font = '700 16px ui-monospace, monospace';
      ctx.fillText('ENCRYPTED PRENUP TRANSMITTED // HONEYMOON ARCHIVED TO COLD STORAGE', 480, 510);
    } else if (crashed) {
      // Static / scanlines on crash
      ctx.fillStyle = 'rgba(255, 0, 60, 0.15)';
      ctx.fillRect(0, 0, 960, 540);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.lineWidth = 2;
      for (let sl = 0; sl < 540; sl += 6) {
        ctx.beginPath();
        ctx.moveTo(0, sl);
        ctx.lineTo(960, sl);
        ctx.stroke();
      }
      ctx.fillStyle = COLOURS.crashed;
      ctx.font = '700 15px ui-monospace, monospace';
      ctx.fillText('0x0000DEAD // POWER BUS DOWN // FAMILY TREE PURGED FROM CACHE', 480, 510);
    }

    ctx.restore();
  }

  return { draw };
}
