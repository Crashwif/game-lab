/**
 * Chess Bot Bluff - Scene
 * Play grandmaster moves with an engine before the Chess.com banhammer slams!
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

const COLOURS = {
  bg: '#0c1017',
  card: '#161f2e',
  cardBorder: '#23324a',
  boardLight: '#eeeed2',
  boardDark: '#769656',
  engineCyan: '#00e5ff',
  dangerRed: '#ff2247',
  gold: '#ffd166',
  text: '#f1f5f9',
  muted: '#94a3b8',
  cashedOut: '#4ade80',
};

const MILESTONES: [x100: number, caption: string][] = [
  [120, 'Played standard opening book move'],
  [150, 'Covert glance at second monitor'],
  [200, 'Brilliant triple pawn sacrifice executed'],
  [250, "Opponent types 'bro are you Magnus'"],
  [300, "Streamer yells 'mad cause bad' at webcam"],
  [500, 'Chat spams 100% engine accuracy alert'],
  [1000, 'Opponent calls in Jynxzi on Discord'],
  [10000, 'Anti-cheat algorithm flags 99.9% match'],
  [100000, 'Webcam catches reflection of AI prompt'],
  [1000000, 'Grandmaster title offered by mistake'],
];

const CHAT_LOGS = [
  'viewer99: BRO HE IS NOT REAL 💀',
  'x_pawn: check his second monitor!',
  'checkmate42: 100.0% STOCKFISH ACCURACY',
  'tactics_god: bro sacrificed his queen lol',
  'gm_hunter: @Staff check this guy',
  'jynxzi_fan: NO WAY HE FOUND THAT MOVE',
  'eval_bot: Cheat detection surge: CRITICAL',
];

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function stakeLine(view: SceneView): [text: string, colour: string] {
  if (view.cashoutX100 !== null) {
    return [`KICKED ETHERNET CORD AT ${formatX(view.cashoutX100)} · 4100 ELO PRESERVED`, COLOURS.cashedOut];
  }
  if (view.stake === null) {
    return [view.phase === 'crashed' ? 'Banhammer dropped · you were just spectating' : 'Spectating the stream · no credits on the line', COLOURS.muted];
  }
  if (view.phase === 'crashed') {
    return [`Fair-play banned! Your ${credits(view.stake)} got seized`, COLOURS.dangerRed];
  }
  return [`Live on stream · ${credits(view.stake)} riding on the engine`, COLOURS.engineCyan];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'chiptune', crash: 'slam' });

  let previousPhase: SceneView['phase'] | null = null;
  let previousCashout: number | null = null;
  let previousMilestone = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, _now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const tension = clamp01(1 - 100 / view.currentX100);
    const milestoneIdx = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;

    audio.update(view.phase, tension);

    if (previousPhase !== null && running && view.cashoutX100 !== null && previousCashout === null) {
      audio.cashout();
      audio.fx('kaching', 0.85);
      audio.fx('door', 0.6);
    }
    if (crashed && previousPhase !== 'crashed') {
      audio.crash('slam', previousPhase === null || view.crashAge > 1500);
      audio.fx('scream', 0.9);
      audio.fx('shatter', 0.7);
    }
    if (running && previousPhase === 'running' && milestoneIdx > previousMilestone) {
      audio.milestone(milestoneIdx);
      audio.fx('notify', 0.6);
      if (milestoneIdx >= 5) audio.fx('siren', 0.4);
    }
    previousPhase = view.phase;
    previousCashout = view.cashoutX100;
    previousMilestone = milestoneIdx;

    const crashAgeSec = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 18 * Math.exp(-crashAgeSec * 3) : 0;
    const settle = crashed ? clamp01(crashAgeSec - 0.4) : 0;

    ctx.save();
    ctx.fillStyle = COLOURS.bg;
    ctx.fillRect(0, 0, 960, 540);

    if (shake > 0) {
      ctx.translate(
        (Math.sin(crashAgeSec * 78) + Math.cos(crashAgeSec * 95)) * shake * 0.5,
        (Math.cos(crashAgeSec * 83) + Math.sin(crashAgeSec * 61)) * shake * 0.5
      );
    }

    // Top Header & Multiplier Bar
    ctx.fillStyle = COLOURS.card;
    ctx.fillRect(20, 16, 920, 80);
    ctx.strokeStyle = COLOURS.cardBorder;
    ctx.lineWidth = 2;
    ctx.strokeRect(20, 16, 920, 80);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = '800 22px system-ui, sans-serif';
    ctx.fillStyle = COLOURS.text;
    ctx.fillText('CHESS BOT BLUFF', 40, 44);

    ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillStyle = COLOURS.muted;
    ctx.fillText('🔴 LIVE STREAM: 54,812 VIEWERS · ANTI-CHEAT ESCALATION', 40, 70);

    // Huge Multiplier Display
    ctx.textAlign = 'right';
    const multColor = crashed ? COLOURS.dangerRed : view.cashoutX100 !== null ? COLOURS.cashedOut : COLOURS.engineCyan;
    ctx.fillStyle = multColor;
    ctx.font = '900 48px ui-monospace, monospace';
    ctx.fillText(formatX(view.currentX100), 920, 56);

    // Left Panel: Dynamic Chess Board & AI Eval Engine
    ctx.save();
    ctx.translate(40, 110);
    ctx.fillStyle = COLOURS.card;
    ctx.strokeStyle = COLOURS.cardBorder;
    ctx.fillRect(0, 0, 260, 270);
    ctx.strokeRect(0, 0, 260, 270);

    // Chess Board (6x6 visual subset)
    const tileSize = 32;
    const boardStartX = 34;
    const boardStartY = 20;
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 6; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? COLOURS.boardLight : COLOURS.boardDark;
        ctx.fillRect(boardStartX + c * tileSize, boardStartY + r * tileSize, tileSize, tileSize);
      }
    }

    // Eval Bar on the left of board
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(14, boardStartY, 12, 192);
    const evalFill = clamp01(0.5 + tension * 0.48);
    const evalH = 192 * evalFill;
    ctx.fillStyle = tension > 0.7 ? COLOURS.dangerRed : COLOURS.engineCyan;
    ctx.fillRect(14, boardStartY + (192 - evalH), 12, evalH);

    // Animated Glowing Engine Arrow (Best move)
    if (running && view.cashoutX100 === null) {
      const pulse = Math.sin(view.elapsed * 0.008) * 0.3 + 0.7;
      ctx.strokeStyle = `rgba(0, 229, 255, ${pulse})`;
      ctx.lineWidth = 5;
      ctx.beginPath();
      const ax1 = boardStartX + 1.5 * tileSize;
      const ay1 = boardStartY + 4.5 * tileSize;
      const ax2 = boardStartX + 2.5 * tileSize;
      const ay2 = boardStartY + 2.5 * tileSize;
      ctx.moveTo(ax1, ay1);
      ctx.lineTo(ax2, ay2);
      ctx.stroke();

      // Arrow head
      ctx.fillStyle = COLOURS.engineCyan;
      ctx.beginPath();
      ctx.arc(ax2, ay2, 6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Board Status caption
    ctx.fillStyle = COLOURS.muted;
    ctx.font = '600 12px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(running ? 'STOCKFISH 16: DEPTH 48 (KNIGHT SACRIFICE)' : 'ENGINE IDLE', 130, 242);
    ctx.restore();

    // Middle Panel: Nervous Streamer Webcam
    ctx.save();
    ctx.translate(320, 110);
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = COLOURS.cardBorder;
    ctx.fillRect(0, 0, 320, 270);
    ctx.strokeRect(0, 0, 320, 270);

    // Webcam HUD tag
    ctx.fillStyle = '#ff2247';
    ctx.beginPath();
    ctx.arc(24, 22, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLOURS.text;
    ctx.font = '700 12px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('WEBCAM · ELO 4,120', 36, 23);

    // If Cashed Out: Show "OBS RECONNECTING / ETHERNET DISCONNECTED"
    if (view.cashoutX100 !== null) {
      ctx.fillStyle = '#000000ee';
      ctx.fillRect(0, 0, 320, 270);
      ctx.fillStyle = COLOURS.cashedOut;
      ctx.font = '800 18px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🔌 STREAM OFFLINE', 160, 110);
      ctx.font = '600 14px system-ui, sans-serif';
      ctx.fillStyle = COLOURS.text;
      ctx.fillText('OBS: Kicked Ethernet Cord', 160, 140);
      ctx.fillStyle = COLOURS.gold;
      ctx.fillText(`Dirty Rating Saved at ${formatX(view.cashoutX100)}!`, 160, 175);
    } else {
      // Draw Streamer Character
      const lookAside = Math.sin(view.elapsed * 0.005) > 0.2 ? 14 : 0;
      const sweatPulse = running ? (view.elapsed * 0.008) % 20 : 0;
      const headX = 160;
      const headY = 145;

      // Gamer chair
      ctx.fillStyle = '#1e1e2d';
      ctx.fillRect(headX - 45, headY - 50, 90, 140);
      ctx.fillStyle = '#312e81';
      ctx.fillRect(headX - 35, headY - 40, 70, 120);

      // Shoulders / Hoodie
      ctx.fillStyle = '#374151';
      ctx.beginPath();
      ctx.ellipse(headX, headY + 80, 65, 45, 0, 0, Math.PI * 2);
      ctx.fill();

      // Head
      ctx.fillStyle = '#fbcfe8';
      ctx.beginPath();
      ctx.ellipse(headX, headY, 36, 44, 0, 0, Math.PI * 2);
      ctx.fill();

      // Hair
      ctx.fillStyle = '#18181b';
      ctx.beginPath();
      ctx.arc(headX, headY - 14, 38, Math.PI, Math.PI * 2);
      ctx.fill();

      // Big gaming headphones
      ctx.strokeStyle = '#6366f1';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(headX, headY - 10, 42, Math.PI * 0.8, Math.PI * 0.2, true);
      ctx.stroke();
      ctx.fillStyle = '#4f46e5';
      ctx.fillRect(headX - 44, headY - 12, 10, 24);
      ctx.fillRect(headX + 34, headY - 12, 10, 24);

      // Glasses / Nervous Eyes looking sideways at 2nd monitor
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(headX - 26, headY - 10, 20, 12);
      ctx.fillRect(headX + 6, headY - 10, 20, 12);
      ctx.fillStyle = '#00e5ff'; // screen reflection
      ctx.fillRect(headX - 22 + (lookAside > 0 ? 6 : 0), headY - 8, 8, 8);
      ctx.fillRect(headX + 10 + (lookAside > 0 ? 6 : 0), headY - 8, 8, 8);

      // Mouth - nervous wiggle
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      const mouthWiggle = running ? Math.sin(view.elapsed * 0.02) * 3 : 0;
      ctx.moveTo(headX - 10, headY + 22 + mouthWiggle);
      ctx.lineTo(headX + 10, headY + 22 - mouthWiggle);
      ctx.stroke();

      // Sweat drops
      if (running && tension > 0.15) {
        ctx.fillStyle = '#67e8f9';
        ctx.beginPath();
        ctx.arc(headX - 30, headY - 10 + sweatPulse, 3 + tension * 3, 0, Math.PI * 2);
        ctx.arc(headX + 32, headY - 15 + sweatPulse * 0.8, 3 + tension * 2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Mic arm in corner
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(40, 250);
      ctx.lineTo(headX - 30, headY + 40);
      ctx.stroke();
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(headX - 30, headY + 40, 10, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Right Panel: Twitch Chat & Anti-Cheat Gauge
    ctx.save();
    ctx.translate(660, 110);
    ctx.fillStyle = COLOURS.card;
    ctx.strokeStyle = COLOURS.cardBorder;
    ctx.fillRect(0, 0, 260, 270);
    ctx.strokeRect(0, 0, 260, 270);

    // Anti-Cheat Gauge
    ctx.fillStyle = COLOURS.text;
    ctx.font = '700 12px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('FAIR PLAY SUSPICION METER', 16, 26);

    ctx.fillStyle = '#1e293b';
    ctx.fillRect(16, 36, 228, 16);
    const cheatFill = Math.min(228, 228 * (tension * 0.95 + 0.05));
    ctx.fillStyle = tension > 0.6 ? COLOURS.dangerRed : COLOURS.gold;
    ctx.fillRect(16, 36, cheatFill, 16);

    // Live Stream Chat Box
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(16, 66, 228, 188);
    ctx.strokeStyle = '#1e293b';
    ctx.strokeRect(16, 66, 228, 188);

    ctx.font = '600 11px system-ui, sans-serif';
    const activeChats = CHAT_LOGS.slice(0, Math.min(CHAT_LOGS.length, 3 + milestoneIdx));
    for (let i = 0; i < Math.min(6, activeChats.length); i++) {
      const msg = activeChats[activeChats.length - 1 - i];
      if (!msg) continue;
      ctx.fillStyle = i === 0 ? COLOURS.gold : COLOURS.muted;
      ctx.fillText(msg, 24, 235 - i * 26);
    }
    ctx.restore();

    // Bottom HUD: Milestone & Stake Details
    ctx.fillStyle = COLOURS.card;
    ctx.fillRect(20, 400, 920, 120);
    ctx.strokeStyle = COLOURS.cardBorder;
    ctx.strokeRect(20, 400, 920, 120);

    // Milestone announcement banner
    const currentMilestone = MILESTONES[Math.max(0, milestoneIdx - 1)];
    const milestoneCaption = running && currentMilestone ? currentMilestone[1] : 'Game in progress · Bluff the algorithm';

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 24px system-ui, sans-serif';
    ctx.fillStyle = running ? COLOURS.gold : COLOURS.text;
    ctx.fillText(milestoneCaption, 480, 436);

    const [lineText, lineCol] = stakeLine(view);
    ctx.font = '700 19px system-ui, sans-serif';
    ctx.fillStyle = lineCol;
    ctx.fillText(lineText, 480, 482);

    // Crashed State: Monolithic Red BAN HAMMER Slams Down!
    if (crashed) {
      const hammerDrop = Math.min(1, crashAgeSec / 0.18);
      const hammerAngle = -0.3 + hammerDrop * 0.3;

      ctx.save();
      ctx.translate(480, 240);
      ctx.rotate(hammerAngle);

      // Red Slam Flash
      if (crashAgeSec < 0.25) {
        ctx.fillStyle = `rgba(255, 34, 71, ${0.4 * (1 - crashAgeSec / 0.25)})`;
        ctx.fillRect(-480, -240, 960, 540);
      }

      // Massive Fair-Play Ban Stamp
      ctx.fillStyle = 'rgba(255, 34, 71, 0.95)';
      ctx.fillRect(-340, -60, 680, 120);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 6;
      ctx.strokeRect(-340, -60, 680, 120);

      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '900 46px system-ui, sans-serif';
      ctx.fillText('🔨 ACCOUNT TERMINATED', 0, -12);
      ctx.font = '700 18px system-ui, sans-serif';
      ctx.fillStyle = '#ffd166';
      ctx.fillText('FAIR PLAY VIOLATION · 100% ENGINE CONGRUENCE DETECTED', 0, 32);

      // Settle subtext
      if (settle > 0) {
        ctx.fillStyle = '#ffffff';
        ctx.font = '600 14px system-ui, sans-serif';
        ctx.fillText('Jynxzi: "HE IS LITERALLY USING CHATGPT FOR PAWN STRUCTURES"', 0, 85);
      }
      ctx.restore();
    }

    ctx.restore();
  }

  return { draw };
}
