/**
 * Shred Recon Run - Scene Presentation
 * Reassemble shredded executive receipts before compliance barges in!
 */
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
  [120, 'Two shredded tax slips align with a glowing snap'],
  [150, 'Catering invoice for golden steak reassembles'],
  [200, 'Secret memo header emerges: STRICTLY SHRED'],
  [250, 'Astra AI generates missing ink specks in 4K'],
  [300, 'CEO company yacht write-off is 60% readable'],
  [500, 'Red stamp CONFIDENTIAL glows bright neon red'],
  [1000, 'Offshore shell company org-chart snaps tight'],
  [10000, 'Full five-page whistleblower dossier completed'],
  [100000, 'Document ascends into heaven with angel chorus'],
  [1000000, 'Astra solves the Voynich manuscript for fun'],
];

const COLOURS = {
  bgDark: '#0a0e17',
  bgPanel: '#131c2e',
  laserCyan: '#00f0ff',
  laserGreen: '#39ff14',
  alertRed: '#ff2a55',
  goldReceipt: '#ffd166',
  paperWhite: '#f4f6fa',
  textMuted: '#8b9bb4',
  textLight: '#ffffff',
  stampRed: '#ff1744',
  escapedGreen: '#00e676',
};

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function stakeLine(view: SceneView): [text: string, colour: string] {
  const crashed = view.phase === 'crashed';
  if (view.cashoutX100 !== null) {
    return [`Dossier secured at ${formatX(view.cashoutX100)} · Vaulted out the window!`, COLOURS.escapedGreen];
  }
  if (view.stake === null) {
    return [crashed ? 'Shredder devoured the desk · Spectating only' : 'Recon spectate mode · zero risk', COLOURS.textMuted];
  }
  if (crashed) return [`Evidence lost! ${credits(view.stake)} shredded to pulp`, COLOURS.alertRed];
  return [`Recon in progress · ${credits(view.stake)} committed`, COLOURS.laserCyan];
}

interface ConfettiPiece {
  ox: number;
  oy: number;
  angle: number;
  w: number;
  h: number;
  targetSlot: number;
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'techno', crash: 'shatter' });

  let previousPhase: SceneView['phase'] | null = null;
  let previousCashout: number | null = null;
  let previousMilestone = 0;
  let lastScanTick = 0;

  // Static pool of confetti pieces on the recon table
  const pieces: ConfettiPiece[] = Array.from({ length: 48 }, (_, i) => ({
    ox: 300 + (Math.sin(i * 1.7) * 0.5 + 0.5) * 360,
    oy: 330 + (Math.cos(i * 2.3) * 0.5 + 0.5) * 80,
    angle: (i * 47) % 360,
    w: 12 + (i % 5) * 4,
    h: 4 + (i % 3) * 3,
    targetSlot: i,
  }));

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, _now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const cashed = view.cashoutX100 !== null;

    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(view.currentX100 / 100) / 3);
    audio.update(view.phase, tension);

    const milestoneIdx = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;

    // Trigger audio cues
    if (previousPhase !== null && running && cashed && previousCashout === null) {
      audio.cashout();
      audio.fx('door', 0.8);
      audio.fx('kaching', 0.9);
    }
    if (crashed && previousPhase !== 'crashed') {
      audio.crash('shatter', previousPhase === null || view.crashAge > 1500);
      audio.fx('siren', 0.9);
      audio.fx('zap', 0.7);
    }
    if (running && previousPhase === 'running') {
      if (milestoneIdx > previousMilestone) {
        audio.milestone(milestoneIdx);
        audio.fx('notify', 0.7);
      }
      const tickCycle = Math.floor(view.elapsed / (260 - 160 * tension));
      if (tickCycle > lastScanTick) {
        lastScanTick = tickCycle;
        if (!cashed) audio.fx('beep', 0.2 + 0.4 * tension);
      }
    }

    previousPhase = view.phase;
    previousCashout = view.cashoutX100;
    previousMilestone = milestoneIdx;

    const crashAgeSec = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 14 * clamp01(1 - crashAgeSec / 0.6) ** 2 : 0;

    ctx.save();
    // Screen shake
    ctx.translate(shake * Math.sin(crashAgeSec * 60), shake * Math.cos(crashAgeSec * 45));

    // Base background: dark high-security office room
    const bgGrad = ctx.createLinearGradient(0, 0, 0, 540);
    bgGrad.addColorStop(0, '#070b12');
    bgGrad.addColorStop(0.7, '#0e1626');
    bgGrad.addColorStop(1, '#05070d');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 960, 540);

    // Wall grid & caution stripes
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.05)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= 960; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 400);
      ctx.stroke();
    }

    // Emergency audit strobe when crashed or high tension
    if (crashed) {
      const strobe = Math.sin(crashAgeSec * 18);
      if (strobe > 0) {
        ctx.fillStyle = `rgba(255, 20, 50, ${0.18 * strobe})`;
        ctx.fillRect(0, 0, 960, 540);
      }
    }

    // Desk surface
    const deskGrad = ctx.createLinearGradient(120, 310, 840, 480);
    deskGrad.addColorStop(0, '#1c2436');
    deskGrad.addColorStop(1, '#0f1422');
    ctx.fillStyle = deskGrad;
    ctx.beginPath();
    ctx.roundRect(140, 310, 680, 160, 12);
    ctx.fill();
    ctx.strokeStyle = crashed ? COLOURS.alertRed : COLOURS.laserCyan;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Industrial shredder unit on the right
    ctx.fillStyle = '#222c3d';
    ctx.fillRect(720, 260, 90, 140);
    ctx.fillStyle = '#111722';
    ctx.fillRect(735, 275, 60, 25); // slot
    // Warning lights on shredder
    ctx.fillStyle = crashed ? '#ff1744' : (running ? '#39ff14' : '#ffb300');
    ctx.beginPath();
    ctx.arc(745, 320, 6, 0, Math.PI * 2);
    ctx.fill();

    // Laser scanner arm over the desk
    const scanX = 480 + Math.sin(view.elapsed * 0.005) * 110;
    const scanHeight = 220 + Math.sin(view.elapsed * 0.003) * 10;

    // Laser projector base & lens
    ctx.fillStyle = '#2a354b';
    ctx.beginPath();
    ctx.arc(scanX, scanHeight - 20, 18, 0, Math.PI * 2);
    ctx.fill();

    // Emitted scanning cone
    if (running && !crashed) {
      const coneGrad = ctx.createRadialGradient(scanX, scanHeight - 20, 5, scanX, 360, 160);
      coneGrad.addColorStop(0, 'rgba(0, 240, 255, 0.55)');
      coneGrad.addColorStop(0.7, 'rgba(57, 255, 20, 0.25)');
      coneGrad.addColorStop(1, 'rgba(0, 240, 255, 0)');
      ctx.fillStyle = coneGrad;
      ctx.beginPath();
      ctx.moveTo(scanX, scanHeight - 20);
      ctx.lineTo(scanX - 160, 390);
      ctx.lineTo(scanX + 160, 390);
      ctx.closePath();
      ctx.fill();

      // Scan beam sweep line
      ctx.strokeStyle = COLOURS.laserGreen;
      ctx.lineWidth = 2 + tension * 2;
      ctx.shadowColor = COLOURS.laserGreen;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(scanX - 140, 370 + Math.sin(view.elapsed * 0.01) * 20);
      ctx.lineTo(scanX + 140, 370 + Math.sin(view.elapsed * 0.01) * 20);
      ctx.stroke();
      ctx.shadowBlur = 0;
    }

    // Reassembling Document in the center of desk
    const docProgress = clamp01(view.currentX100 / 500); // 1.0 at 5.0x
    const docWidth = 140;
    const docHeight = 180;
    const docX = 480 - docWidth / 2;
    const docY = 250 - docProgress * 30;

    // Reconstructed sheet base
    ctx.save();
    ctx.translate(docX + docWidth / 2, docY + docHeight / 2);
    if (cashed) {
      ctx.rotate(0.08); // Clerk ready to snatch
    }
    ctx.translate(-docWidth / 2, -docHeight / 2);

    // Document shadow & body
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fillRect(4, 4, docWidth, docHeight);
    ctx.fillStyle = COLOURS.paperWhite;
    ctx.fillRect(0, 0, docWidth, docHeight);

    // Memo Header / Text lines on reconstructed paper
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(15, 20, 60, 8); // Title
    ctx.fillStyle = '#64748b';
    for (let l = 0; l < 8; l++) {
      const lineLen = 40 + ((l * 17) % 65);
      const isVisible = (l / 8) <= docProgress;
      if (isVisible) {
        ctx.fillRect(15, 38 + l * 14, lineLen, 4);
      }
    }

    // Confidential Red Stamp appears at 200+
    if (view.currentX100 >= 200) {
      ctx.save();
      ctx.translate(docWidth / 2, 110);
      ctx.rotate(-0.25);
      ctx.strokeStyle = COLOURS.stampRed;
      ctx.lineWidth = 3;
      ctx.strokeRect(-48, -14, 96, 28);
      ctx.fillStyle = COLOURS.stampRed;
      ctx.font = '700 13px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(view.currentX100 >= 500 ? 'CONFIDENTIAL' : 'SHRED IMMEDIATELY', 0, 5);
      ctx.restore();
    }
    ctx.restore();

    // Shredded confetti pieces levitating towards the paper
    pieces.forEach((p, i) => {
      ctx.save();
      const pieceP = clamp01((docProgress * 48 - i) / 10);
      // Interpolate from desk scatter to document grid
      const targetCol = p.targetSlot % 6;
      const targetRow = Math.floor(p.targetSlot / 6);
      const tx = docX + 15 + targetCol * 18;
      const ty = docY + 20 + targetRow * 18;

      const curX = p.ox + (tx - p.ox) * pieceP;
      const curY = p.oy + (ty - p.oy) * pieceP - (running ? Math.sin(view.elapsed * 0.005 + i) * 6 * (1 - pieceP) : 0);
      const curRot = p.angle * (1 - pieceP);

      ctx.translate(curX, curY);
      ctx.rotate((curRot * Math.PI) / 180);

      ctx.fillStyle = (i % 4 === 0) ? COLOURS.goldReceipt : COLOURS.paperWhite;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);

      // Cyan laser snap highlight
      if (pieceP > 0.1 && pieceP < 0.95 && running) {
        ctx.strokeStyle = COLOURS.laserCyan;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(-p.w / 2, -p.h / 2, p.w, p.h);
      }
      ctx.restore();
    });

    // Protagonist (Astra, panicked clerk) on the left desk
    const clerkX = cashed ? 190 : 250;
    const clerkY = 270;
    ctx.save();
    ctx.translate(clerkX, clerkY);

    if (cashed) {
      // Escaped through fire window pose!
      ctx.fillStyle = COLOURS.escapedGreen;
      // Briefcase
      ctx.fillRect(30, 20, 38, 26);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(44, 14, 10, 6);
      // Window opened silhouette
      ctx.strokeStyle = COLOURS.escapedGreen;
      ctx.lineWidth = 3;
      ctx.strokeRect(-50, -60, 50, 110);
      ctx.fillStyle = 'rgba(0, 230, 118, 0.2)';
      ctx.fillRect(-50, -60, 50, 110);
    } else if (crashed) {
      // Panicked clerk throwing arms in terror!
      ctx.fillStyle = '#ff6b8b';
      ctx.beginPath();
      ctx.arc(0, 0, 20, 0, Math.PI * 2); // head
      ctx.fill();
      // Flying glasses
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.strokeRect(12, -28, 14, 10);
    } else {
      // Normal / intense scanning clerk
      const headBob = Math.sin(view.elapsed * 0.008) * 3;
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(0, headBob, 18, 0, Math.PI * 2); // Head
      ctx.fill();

      // Scanner gun held in hand
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(18, headBob + 6, 24, 10);
      ctx.fillStyle = COLOURS.laserCyan;
      ctx.fillRect(40, headBob + 7, 6, 8); // laser nozzle
      // Scanner aiming beam
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(46, headBob + 11);
      ctx.lineTo(docX + 20, docY + 40);
      ctx.stroke();
    }
    ctx.restore();

    // Shredder sparks & disaster on crash
    if (crashed) {
      ctx.save();
      for (let s = 0; s < 18; s++) {
        const sparkAge = (crashAgeSec * 3 + s * 0.2) % 1;
        const sx = 760 + Math.cos(s * 1.3) * (80 * sparkAge);
        const sy = 290 - Math.sin(s * 1.1) * (110 * sparkAge) + 60 * sparkAge * sparkAge;
        ctx.fillStyle = s % 2 === 0 ? '#ffea00' : '#ff2a55';
        ctx.beginPath();
        ctx.arc(sx, sy, 3 * (1 - sparkAge), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Top HUD Bar
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Game Title & Status
    ctx.font = '800 24px system-ui, sans-serif';
    ctx.fillStyle = COLOURS.laserCyan;
    ctx.fillText('SHRED RECON RUN', 480, 42);

    ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillStyle = COLOURS.textMuted;
    ctx.fillText('CONFIDENTIAL RECONSTRUCTION SCANNER · CLASSIFIED', 480, 68);

    // Big Center Multiplier Display
    const multiplierColor = crashed
      ? COLOURS.alertRed
      : (cashed ? COLOURS.escapedGreen : (tension > 0.6 ? COLOURS.goldReceipt : COLOURS.laserCyan));

    const punch = crashed ? (1 - clamp01((crashAgeSec - 0.12) / 0.25)) ** 2 : 0;
    const multSize = Math.floor(82 * (1 + 0.18 * punch + 0.08 * depth));

    ctx.font = `800 ${multSize}px ui-monospace, monospace`;
    ctx.fillStyle = multiplierColor;
    ctx.shadowColor = multiplierColor;
    ctx.shadowBlur = running ? 16 * tension : 0;
    ctx.fillText(formatX(view.currentX100), 480, 142);
    ctx.shadowBlur = 0;

    // Milestone Badge / Current Story Beat
    const passedMilestone = running ? MILESTONES[milestoneIdx - 1] : undefined;
    const subLabel = crashed
      ? 'PAPER JAM! DESK SHREDDED TO PULP'
      : (cashed
        ? 'WHISTLEBLOWER ESCAPE CONFIRMED!'
        : (passedMilestone?.[1] ?? (running ? 'ALIGNING RECEPT CONFETTI...' : 'SYSTEM ARMED · INSERT INVOICES')));

    ctx.font = '700 17px system-ui, sans-serif';
    ctx.fillStyle = crashed ? COLOURS.alertRed : (cashed ? COLOURS.escapedGreen : COLOURS.paperWhite);
    ctx.fillText(subLabel, 480, 196);

    // Stake line & player status at the bottom
    const [line, colour] = stakeLine(view);
    ctx.font = '600 18px system-ui, sans-serif';
    ctx.fillStyle = colour;
    ctx.fillText(line, 480, 495);

    // Clean border frame with scanner telemetry corners
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.25)';
    ctx.lineWidth = 2;
    ctx.strokeRect(18, 18, 924, 504);

    // Corner brackets
    const cLen = 20;
    ctx.strokeStyle = COLOURS.laserCyan;
    ctx.lineWidth = 3;
    // TL
    ctx.beginPath(); ctx.moveTo(18, 18 + cLen); ctx.lineTo(18, 18); ctx.lineTo(18 + cLen, 18); ctx.stroke();
    // TR
    ctx.beginPath(); ctx.moveTo(942 - cLen, 18); ctx.lineTo(942, 18); ctx.lineTo(942, 18 + cLen); ctx.stroke();
    // BL
    ctx.beginPath(); ctx.moveTo(18, 522 - cLen); ctx.lineTo(18, 522); ctx.lineTo(18 + cLen, 522); ctx.stroke();
    // BR
    ctx.beginPath(); ctx.moveTo(942 - cLen, 522); ctx.lineTo(942, 522); ctx.lineTo(942, 522 - cLen); ctx.stroke();

    ctx.restore();
  }

  return { draw };
}
