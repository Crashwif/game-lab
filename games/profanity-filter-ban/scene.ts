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
  [120, 'Achievement unlocked pop-up appears on screen'],
  [150, 'Automated text parser misinterprets subtitle'],
  [200, 'Safety AI flags account for extreme foul language'],
  [250, 'Warning ping shakes gamer party voice chat'],
  [300, 'Moderation bot scans gamertag cloud saves'],
  [500, 'Red compliance laser targets console power brick'],
  [1000, 'Support ticket queue timer hits 842 hours'],
  [10000, 'Automated ban appeal bot insta-rejects case'],
  [100000, 'Parental locks clamp onto the entire living room'],
  [1000000, 'Xbox Live servers issue global gamer excommunication'],
];

const COLOURS = {
  bg: '#0c0f1d',
  neonCyan: '#00f3ff',
  neonMagenta: '#ff007f',
  neonYellow: '#ffe600',
  alertRed: '#ff2a4b',
  offlineGreen: '#2bf784',
  text: '#f1f5f9',
  muted: '#8493a8',
  chair: '#181b2e',
};

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

export function createScene(): Scene {
  const audio = pageAudio({ style: 'chiptune', crash: 'siren' });

  let previousPhase: SceneView['phase'] | null = null;
  let previousCashout: number | null = null;
  let previousMilestone = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const cashedOut = view.cashoutX100 !== null;
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(view.currentX100 / 100) / 3);
    const milestoneIdx = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;

    audio.update(view.phase, tension);

    if (previousPhase !== null && running && cashedOut && previousCashout === null) {
      audio.cashout();
      audio.fx('whoosh', 0.8);
    }
    if (crashed && previousPhase !== 'crashed') {
      audio.crash('siren', previousPhase === null || view.crashAge > 1500);
    }
    if (running && previousPhase === 'running' && milestoneIdx > previousMilestone) {
      audio.milestone(milestoneIdx);
      audio.fx('zap', 0.6);
    }

    previousPhase = view.phase;
    previousCashout = view.cashoutX100;
    previousMilestone = milestoneIdx;

    const crashSec = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 14 * clamp01(1 - crashSec / 0.8) ** 2 : running ? Math.sin(now * 0.03) * (tension * 2.5) : 0;

    ctx.save();
    ctx.translate(shake * Math.sin(crashSec * 60 + now * 0.05), shake * Math.cos(crashSec * 45 + now * 0.04));

    // Room background with neon ambient lighting
    ctx.fillStyle = COLOURS.bg;
    ctx.fillRect(0, 0, 960, 540);

    // Wall LED strips
    const ledHue = (now * 0.06) % 360;
    const ledColor = cashedOut ? COLOURS.offlineGreen : crashed ? COLOURS.alertRed : `hsl(${ledHue}, 100%, 55%)`;
    ctx.shadowColor = ledColor;
    ctx.shadowBlur = 18;
    ctx.fillStyle = ledColor;
    ctx.fillRect(40, 20, 880, 5);
    ctx.fillRect(40, 480, 880, 4);
    ctx.shadowBlur = 0;

    // Gaming TV Screen on the left/center background
    const tvX = 140;
    const tvY = 120;
    const tvW = 420;
    const tvH = 240;
    ctx.fillStyle = '#05070e';
    ctx.fillRect(tvX - 8, tvY - 8, tvW + 16, tvH + 16);
    ctx.strokeStyle = '#2b344d';
    ctx.lineWidth = 4;
    ctx.strokeRect(tvX - 8, tvY - 8, tvW + 16, tvH + 16);

    // TV Content: RPG scene with glitch or blue static on crash
    if (crashed) {
      // Blue screen of death / static
      ctx.fillStyle = '#0a2e7a';
      ctx.fillRect(tvX, tvY, tvW, tvH);
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 18px monospace';
      ctx.fillText(':( CRITICAL POLICY VIOLATION', tvX + 24, tvY + 50);
      ctx.font = '13px monospace';
      ctx.fillText('CODE: 0x8007-AUTO-BAN-PROFANITY-EXCESS', tvX + 24, tvY + 80);
      ctx.fillText('STATUS: PERMABAN STAMP APPLIED', tvX + 24, tvY + 104);
      // Scanlines
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      for (let s = tvY; s < tvY + tvH; s += 6) ctx.fillRect(tvX, s, tvW, 2);
    } else {
      // Game Cutscene
      const grad = ctx.createLinearGradient(tvX, tvY, tvX, tvY + tvH);
      grad.addColorStop(0, '#192238');
      grad.addColorStop(1, '#0e121e');
      ctx.fillStyle = grad;
      ctx.fillRect(tvX, tvY, tvW, tvH);

      // Cute boss dragon in TV
      const dragonBob = Math.sin(now * 0.005) * 6;
      ctx.fillStyle = '#ff3366';
      ctx.beginPath();
      ctx.arc(tvX + 290, tvY + 110 + dragonBob, 46, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffe600';
      ctx.beginPath();
      ctx.arc(tvX + 275, tvY + 105 + dragonBob, 7, 0, Math.PI * 2);
      ctx.arc(tvX + 305, tvY + 105 + dragonBob, 7, 0, Math.PI * 2);
      ctx.fill();

      // Boss health bar
      ctx.fillStyle = '#440d18';
      ctx.fillRect(tvX + 20, tvY + 22, 260, 14);
      ctx.fillStyle = '#ff1144';
      ctx.fillRect(tvX + 22, tvY + 24, Math.max(20, 256 * (1 - tension * 0.7)), 10);
      ctx.fillStyle = '#ffffff';
      ctx.font = '11px sans-serif';
      ctx.fillText('CHAPTER 2: ARCH-DEMON CYBORG', tvX + 20, tvY + 16);

      // Subtitles with profanity filter censoring
      ctx.fillStyle = '#00000088';
      ctx.fillRect(tvX + 20, tvY + 185, tvW - 40, 36);
      ctx.fillStyle = '#fff';
      ctx.font = '14px monospace';
      const censorText = tension > 0.4 ? 'Hero: "DEFEAT THIS ****ING BEAST!"' : 'Hero: "Taste my sacred light blade!"';
      ctx.fillText(censorText, tvX + 30, tvY + 208);
    }

    // Ethernet Cable on floor
    const cordPulled = cashedOut;
    ctx.strokeStyle = cordPulled ? '#2bf784' : '#334466';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(tvX + 180, tvY + tvH + 20);
    if (cordPulled) {
      ctx.quadraticCurveTo(tvX + 260, 440, tvX + 310, 420);
    } else {
      ctx.quadraticCurveTo(tvX + 280, 460, 680, 420);
    }
    ctx.stroke();

    // Disconnected cord sparks if cashed out
    if (cordPulled) {
      ctx.fillStyle = '#2bf784';
      ctx.beginPath();
      ctx.arc(tvX + 310, 420, 6 + Math.sin(now * 0.02) * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = '700 13px system-ui';
      ctx.fillText('⚡ LAN / OFFLINE DISCONNECT', tvX + 325, 424);
    }

    // Gaming Chair & Gamer Protagonist on the right
    const gamerX = 680;
    const gamerY = 270;
    const mashRate = running ? Math.sin(now * 0.04) * 5 : 0;

    // Chair Back
    ctx.fillStyle = COLOURS.chair;
    ctx.beginPath();
    ctx.roundRect(gamerX - 45, gamerY - 110, 90, 160, 24);
    ctx.fill();
    ctx.strokeStyle = cashedOut ? COLOURS.offlineGreen : COLOURS.neonCyan;
    ctx.lineWidth = 4;
    ctx.stroke();

    // Pajama Gamer Body
    ctx.fillStyle = '#4c5fa8'; // Star Pajamas
    ctx.beginPath();
    ctx.ellipse(gamerX, gamerY + 40, 38, 48, 0, 0, Math.PI * 2);
    ctx.fill();
    // Star prints on pajamas
    ctx.fillStyle = '#ffe600';
    ctx.fillRect(gamerX - 18, gamerY + 30, 6, 6);
    ctx.fillRect(gamerX + 12, gamerY + 46, 6, 6);
    ctx.fillRect(gamerX - 6, gamerY + 54, 5, 5);

    // Gamer Head & Face
    const headY = gamerY - 45 + (running ? Math.sin(now * 0.015) * 3 : 0);
    ctx.fillStyle = '#fed7aa';
    ctx.beginPath();
    ctx.arc(gamerX, headY, 28, 0, Math.PI * 2);
    ctx.fill();

    // Messy hair
    ctx.fillStyle = '#452618';
    ctx.beginPath();
    ctx.arc(gamerX, headY - 8, 29, Math.PI, Math.PI * 2);
    ctx.fill();

    // Headset
    ctx.strokeStyle = '#222';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(gamerX, headY - 4, 30, Math.PI * 0.9, Math.PI * 2.1);
    ctx.stroke();
    ctx.fillStyle = '#00f3ff';
    ctx.fillRect(gamerX - 35, headY - 10, 12, 22);
    ctx.fillRect(gamerX + 23, headY - 10, 12, 22);

    // Face expression
    ctx.fillStyle = '#1e293b';
    if (crashed) {
      // X eyes
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#1e293b';
      ctx.strokeText('x   x', gamerX - 16, headY + 4);
      // Open shocked mouth
      ctx.beginPath();
      ctx.arc(gamerX, headY + 14, 7, 0, Math.PI * 2);
      ctx.fill();
    } else if (cashedOut) {
      // Happy smug face
      ctx.beginPath();
      ctx.arc(gamerX - 8, headY + 2, 4, 0, Math.PI);
      ctx.arc(gamerX + 8, headY + 2, 4, 0, Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(gamerX, headY + 8, 8, 0, Math.PI);
      ctx.stroke();
    } else {
      // Sweating / focused eyes
      ctx.beginPath();
      ctx.arc(gamerX - 8, headY + 2, 3.5, 0, Math.PI * 2);
      ctx.arc(gamerX + 8, headY + 2, 3.5, 0, Math.PI * 2);
      ctx.fill();
      // Mouth grit
      ctx.fillRect(gamerX - 7, headY + 11, 14, 3);
      // Sweat drop if high tension
      if (tension > 0.3) {
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(gamerX + 22, headY - 2 + (now * 0.02 % 14), 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Controller & Arms
    const ctrlX = gamerX - 16;
    const ctrlY = gamerY + 28 + mashRate;
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.roundRect(ctrlX - 22, ctrlY, 44, 24, 7);
    ctx.fill();
    // Buttons
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.arc(ctrlX + 11, ctrlY + 10, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(ctrlX + 11, ctrlY + 16, 3, 0, Math.PI * 2);
    ctx.fill();

    // Floating Robotic Moderation Drone
    const droneX = 490 + Math.sin(now * 0.003) * 35;
    const droneY = 90 + Math.cos(now * 0.004) * 12;
    // Drone chassis
    ctx.fillStyle = '#1b2233';
    ctx.beginPath();
    ctx.ellipse(droneX, droneY, 34, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = crashed ? COLOURS.alertRed : '#475569';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Drone red optical eye / lens
    ctx.fillStyle = crashed ? '#ff0000' : `rgba(255, 30, 60, ${0.4 + tension * 0.6})`;
    ctx.beginPath();
    ctx.arc(droneX, droneY, 10 + tension * 3, 0, Math.PI * 2);
    ctx.fill();

    // Drone scanning laser cone
    if (!cashedOut) {
      const laserAlpha = crashed ? 0.7 : 0.15 + tension * 0.35;
      ctx.fillStyle = `rgba(255, 20, 50, ${laserAlpha})`;
      ctx.beginPath();
      ctx.moveTo(droneX, droneY);
      ctx.lineTo(gamerX - 90, 380);
      ctx.lineTo(gamerX + 80, 380);
      ctx.closePath();
      ctx.fill();

      // Laser reticle on console/power brick
      ctx.strokeStyle = COLOURS.alertRed;
      ctx.lineWidth = 2;
      ctx.strokeRect(tvX + 80, 380, 60, 24);
      ctx.strokeText('TARGET: CONSOLE ID #909', tvX + 80, 420);
    }

    // Infraction Counter / Ban Bot HUD box
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fillRect(40, 35, 240, 68);
    ctx.strokeStyle = tension > 0.5 ? COLOURS.alertRed : '#334155';
    ctx.lineWidth = 2;
    ctx.strokeRect(40, 35, 240, 68);

    ctx.fillStyle = COLOURS.muted;
    ctx.font = '600 11px system-ui';
    ctx.fillText('MODERATION BOT STATUS', 50, 52);
    ctx.fillStyle = tension > 0.5 ? COLOURS.alertRed : COLOURS.neonYellow;
    ctx.font = '700 15px monospace';
    const flagCount = Math.min(10, Math.floor(tension * 10));
    ctx.fillText(`FALSE FLAGS: ${flagCount}/10 [${(tension * 100).toFixed(0)}%]`, 50, 72);
    ctx.fillStyle = cashedOut ? COLOURS.offlineGreen : running ? '#38bdf8' : COLOURS.muted;
    ctx.font = '12px system-ui';
    ctx.fillText(cashedOut ? 'LAN AIR-GAP SECURE' : crashed ? 'VIOLATION DETECTED' : 'SCANNING SUBTITLES...', 50, 92);

    // Crash Event: Giant PERMABAN Hammer
    if (crashed) {
      const slamProgress = clamp01(crashSec / 0.25);
      const hammerY = -120 + slamProgress * (tvY + 120);
      ctx.save();
      ctx.translate(tvX + tvW / 2, hammerY);
      // Hammer head
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(-110, -50, 220, 100);
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 6;
      ctx.strokeRect(-110, -50, 220, 100);
      // Hammer text
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 32px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('PERMABAN', 0, 12);
      ctx.restore();

      // Big red stamp banner across screen
      if (crashSec > 0.3) {
        ctx.save();
        ctx.translate(480, 250);
        ctx.rotate(-0.08);
        ctx.fillStyle = 'rgba(220, 38, 38, 0.9)';
        ctx.fillRect(-340, -45, 680, 90);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 4;
        ctx.strokeRect(-340, -45, 680, 90);
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 38px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('UNAPPEALABLE PERMABAN', 0, 12);
        ctx.restore();
      }
    }

    // Cashout safe banner celebration overlay
    if (cashedOut && !crashed) {
      ctx.save();
      ctx.fillStyle = 'rgba(43, 247, 132, 0.15)';
      ctx.fillRect(0, 0, 960, 540);
      ctx.fillStyle = 'rgba(8, 28, 18, 0.92)';
      ctx.fillRect(260, 20, 440, 56);
      ctx.strokeStyle = COLOURS.offlineGreen;
      ctx.lineWidth = 3;
      ctx.strokeRect(260, 20, 440, 56);
      ctx.fillStyle = COLOURS.offlineGreen;
      ctx.textAlign = 'center';
      ctx.font = '700 20px system-ui';
      ctx.fillText('✓ OFFLINE LAN MODE: GAMERTAG PRESERVED', 480, 55);
      ctx.restore();
    }

    // Main HUD Center: Multiplier & Milestone info
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Game Title & Tagline
    ctx.fillStyle = COLOURS.text;
    ctx.font = '700 24px system-ui, sans-serif';
    ctx.fillText('PROFANITY FILTER BAN', 480, 140);
    ctx.font = '500 13px system-ui, sans-serif';
    ctx.fillStyle = COLOURS.muted;
    ctx.fillText('SPEEDRUN CHAPTER 2 BEFORE AUTO-NUKE', 480, 164);

    // Multiplier Callout
    const multColor = crashed ? COLOURS.alertRed : cashedOut ? COLOURS.offlineGreen : COLOURS.neonCyan;
    ctx.fillStyle = multColor;
    const pulse = 1 + (running ? Math.sin(now * 0.008) * (0.04 + 0.08 * tension) : 0);
    ctx.font = `900 ${Math.floor(76 * pulse)}px ui-monospace, monospace`;
    ctx.shadowColor = multColor;
    ctx.shadowBlur = 15;
    ctx.fillText(formatX(view.currentX100), 480, 240);
    ctx.shadowBlur = 0;

    // Milestone / Stage Caption
    const currentMilestone = MILESTONES[milestoneIdx - 1];
    const captionText = running
      ? (currentMilestone?.[1] ?? 'Cutscene Dialogue Streaming...')
      : crashed
      ? 'Console Bricked · Automated Ban Hammer Applied'
      : view.phase === 'betting'
      ? 'Insert Controller to Queue Speedrun'
      : 'Waiting for Server Sync';

    ctx.fillStyle = '#ffffff';
    ctx.font = '600 18px system-ui, sans-serif';
    ctx.fillText(captionText, 480, 442, 860);

    // Stake line
    let stakeText = 'Watching campaign run · no credits riding';
    let stakeColor = COLOURS.muted;
    if (view.cashoutX100 !== null) {
      stakeText = `Pulled Ethernet at ${formatX(view.cashoutX100)} · Escaped Safety AI!`;
      stakeColor = COLOURS.offlineGreen;
    } else if (view.stake !== null) {
      if (crashed) {
        stakeText = `Safety bot vaporized ${credits(view.stake)}`;
        stakeColor = COLOURS.alertRed;
      } else {
        stakeText = `Gamertag on the line · ${credits(view.stake)} riding`;
        stakeColor = COLOURS.neonCyan;
      }
    }
    ctx.fillStyle = stakeColor;
    ctx.font = '700 19px system-ui, sans-serif';
    ctx.fillText(stakeText, 480, 482, 860);

    ctx.restore();
  }

  return { draw };
}
