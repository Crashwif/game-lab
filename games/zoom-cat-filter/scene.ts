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
  [120, 'Virtual kitten ears appear over suit jacket'],
  [150, 'Soft pink nose begins tracking mouth movements'],
  [200, '"I am here live, I\'m not a cat!"'],
  [250, 'Judge leans into camera squinting with confusion'],
  [300, 'Digital whiskers widen and twitch violently'],
  [500, 'Opposing counsel puts head down holding laughter'],
  [1000, 'Frantic sticky notes handed in from off-camera'],
  [10000, 'Filter upgrades to full fluffy calico face mask'],
  [100000, 'AI generates tiny matching business tie on kitten'],
  [1000000, 'Webcam goes viral worldwide on evening news']
];

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;

function stakeLine(view: SceneView): [string, string] {
  if (view.cashoutX100 !== null) {
    return [`VIDEO DISABLED AT ${formatX(view.cashoutX100)} · Professional headshot restored!`, '#4ade80'];
  }
  if (view.stake === null) {
    return [view.phase === 'crashed' ? 'Webcam locked · Watching the hearing' : 'Spectating 394th District Court', '#94a3b8'];
  }
  if (view.phase === 'crashed') {
    return [`FILTER FROZEN! Held in contempt · Lost ${credits(view.stake)}`, '#f87171'];
  }
  return [`Muted & Testifying · ${credits(view.stake)} riding on the docket`, '#38bdf8'];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'lofi', crash: 'trombone' });

  let previousPhase: SceneView['phase'] | null = null;
  let previousCashout: number | null = null;
  let previousMilestone = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, _now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const cashed = view.cashoutX100 !== null;
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(Math.max(1, view.currentX100 / 100)) / 3);

    audio.update(view.phase, tension);
    const milestoneCount = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;

    if (previousPhase !== null && running && cashed && previousCashout === null) {
      audio.cashout();
      audio.fx('click', 0.8);
    }
    if (crashed && previousPhase !== 'crashed') {
      audio.crash('trombone', previousPhase === null || view.crashAge > 1500);
      audio.fx('squeak', 0.9);
    }
    if (running && previousPhase === 'running' && milestoneCount > previousMilestone) {
      audio.milestone(milestoneCount);
      audio.fx('squeak', 0.3 + 0.4 * tension);
    }
    previousPhase = view.phase;
    previousCashout = view.cashoutX100;
    previousMilestone = milestoneCount;

    const crashSec = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 14 * clamp01(1 - crashSec / 0.7) * Math.sin(crashSec * 45) : 0;

    ctx.save();
    ctx.translate(shake, shake * 0.4);

    // Zoom UI Background
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 960, 540);

    // Top Zoom Bar
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, 960, 38);
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.arc(24, 19, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('394th Judicial District Court of Texas · Presiding: Judge Roy B. Ferguson', 40, 19);
    ctx.textAlign = 'right';
    ctx.fillText(running ? 'REC ● 00:04:18' : 'NOT RECORDING', 940, 19);

    // Split Screen: Judge Box (Left Top)
    ctx.fillStyle = '#020617';
    ctx.fillRect(40, 52, 260, 160);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.strokeRect(40, 52, 260, 160);

    // Judge Visuals
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(42, 54, 256, 156);
    // Judge body
    ctx.fillStyle = '#090d16';
    ctx.beginPath();
    ctx.arc(170, 200, 60, Math.PI, 0, false);
    ctx.fill();
    // Judge head
    ctx.fillStyle = '#d4a373';
    ctx.beginPath();
    ctx.arc(170, 120, 26, 0, Math.PI * 2);
    ctx.fill();
    // Judge Glasses & Robe Collar
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 2;
    ctx.strokeRect(153, 114, 14, 9);
    ctx.strokeRect(173, 114, 14, 9);
    ctx.beginPath();
    ctx.moveTo(167, 118);
    ctx.lineTo(173, 118);
    ctx.stroke();
    // Judge expression
    ctx.fillStyle = '#0f172a';
    ctx.font = '10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    const judgeText = tension > 0.4 ? '“Mr. Ponton, I believe you have a filter turned on.”' : 'Judge Ferguson';
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(40, 186, 260, 26);
    ctx.fillStyle = '#f1f5f9';
    ctx.fillText(judgeText, 170, 199);

    // Split Screen: Opposing Counsel (Left Bottom)
    ctx.fillStyle = '#020617';
    ctx.fillRect(40, 224, 260, 160);
    ctx.strokeRect(40, 224, 260, 160);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(42, 226, 256, 156);
    // Attorney head shaking/laughing
    const counselLaugh = running ? Math.sin(view.elapsed * 0.015) * (tension * 8) : 0;
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(170 + counselLaugh, 370, 55, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#e2b18c';
    ctx.beginPath();
    ctx.arc(170 + counselLaugh, 290, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(40, 358, 260, 26);
    ctx.fillStyle = '#f1f5f9';
    ctx.font = '10px system-ui, sans-serif';
    ctx.fillText('Jerry Phillips (Muffled snickering)', 170, 371);

    // Main Stage: Lawyer / Cat Filter Window (Right)
    const lawX = 320;
    const lawY = 52;
    const lawW = 600;
    const lawH = 332;

    ctx.fillStyle = '#000000';
    ctx.fillRect(lawX, lawY, lawW, lawH);
    ctx.strokeStyle = crashed ? '#ef4444' : cashed ? '#22c55e' : '#38bdf8';
    ctx.lineWidth = 3;
    ctx.strokeRect(lawX, lawY, lawW, lawH);

    // Office Wallpaper inside lawyer's frame
    const wallGrad = ctx.createLinearGradient(lawX, lawY, lawX, lawY + lawH);
    wallGrad.addColorStop(0, '#2b394d');
    wallGrad.addColorStop(1, '#1b2330');
    ctx.fillStyle = wallGrad;
    ctx.fillRect(lawX + 2, lawY + 2, lawW - 4, lawH - 4);

    // Law Bookshelf in background
    ctx.fillStyle = '#3a2e2b';
    ctx.fillRect(lawX + 20, lawY + 30, 100, 150);
    ctx.fillStyle = '#b45309';
    for (let b = 0; b < 5; b++) {
      ctx.fillRect(lawX + 25 + b * 18, lawY + 40, 14, 60);
    }

    // Protagonist Center: (620, 250)
    const px = 620;
    const py = 250;
    const twitch = running ? Math.sin(view.elapsed * 0.02) * (2 + tension * 4) : 0;
    const sweatY = running ? (view.elapsed * 0.05) % 30 : 0;

    if (cashed) {
      // Professional headshot when safely cashed out
      ctx.fillStyle = '#0284c7';
      ctx.beginPath();
      ctx.arc(px, py - 30, 52, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 36px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('RP', px, py - 30);

      ctx.fillStyle = '#10b981';
      ctx.beginPath();
      ctx.roundRect(px - 140, py + 40, 280, 36, 18);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 15px system-ui, sans-serif';
      ctx.fillText('✓ VIDEO MUTED · HUMAN CONFIRMED', px, py + 58);
    } else {
      // Lawyer Suit Body
      ctx.fillStyle = '#1e1b18';
      ctx.beginPath();
      ctx.moveTo(px - 120, py + 130);
      ctx.lineTo(px - 40, py + 30);
      ctx.lineTo(px + 40, py + 30);
      ctx.lineTo(px + 120, py + 130);
      ctx.closePath();
      ctx.fill();

      // White Shirt & Red Tie
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.moveTo(px - 28, py + 30);
      ctx.lineTo(px, py + 85);
      ctx.lineTo(px + 28, py + 30);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.moveTo(px - 10, py + 40);
      ctx.lineTo(px + 10, py + 40);
      ctx.lineTo(px + 14, py + 115);
      ctx.lineTo(px, py + 130);
      ctx.lineTo(px - 14, py + 115);
      ctx.closePath();
      ctx.fill();

      // Sweating human head behind filter
      ctx.fillStyle = '#f6d5b8';
      ctx.beginPath();
      ctx.ellipse(px, py - 40, 56, 72, 0, 0, Math.PI * 2);
      ctx.fill();

      // Beads of Sweat
      if (tension > 0.1 && running) {
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(px - 46, py - 60 + sweatY, 4, 0, Math.PI * 2);
        ctx.arc(px + 48, py - 50 + ((sweatY * 1.3) % 30), 4.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // CAT FILTER OVERLAY (Escalates with tension)
      const earScale = 0.5 + 0.6 * tension + depth * 0.3;
      const catFurCol = '#ffffff';
      const earInner = '#fda4af';

      // Cat Ears
      ctx.fillStyle = catFurCol;
      ctx.beginPath();
      ctx.moveTo(px - 58, py - 85);
      ctx.lineTo(px - 75 * earScale - 20, py - 140 * earScale);
      ctx.lineTo(px - 16, py - 110);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = earInner;
      ctx.beginPath();
      ctx.moveTo(px - 54, py - 88);
      ctx.lineTo(px - 70 * earScale - 16, py - 132 * earScale);
      ctx.lineTo(px - 22, py - 108);
      ctx.closePath();
      ctx.fill();

      // Right Ear (twitches)
      ctx.fillStyle = catFurCol;
      ctx.beginPath();
      ctx.moveTo(px + 16, py - 110);
      ctx.lineTo(px + 75 * earScale + 20 + twitch, py - 140 * earScale - twitch);
      ctx.lineTo(px + 58, py - 85);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = earInner;
      ctx.beginPath();
      ctx.moveTo(px + 22, py - 108);
      ctx.lineTo(px + 70 * earScale + 16 + twitch, py - 132 * earScale - twitch);
      ctx.lineTo(px + 54, py - 88);
      ctx.closePath();
      ctx.fill();

      // Huge Anime Cat Eyes
      const blink = running && Math.sin(view.elapsed * 0.006) > 0.94;
      const eyeH = blink ? 2 : 24 + 14 * tension;
      ctx.fillStyle = '#60a5fa';
      ctx.beginPath();
      ctx.ellipse(px - 26, py - 42, 18, eyeH, 0, 0, Math.PI * 2);
      ctx.ellipse(px + 26, py - 42, 18, eyeH, 0, 0, Math.PI * 2);
      ctx.fill();

      // Cat Pupils (dilate wide with tension)
      if (!blink) {
        ctx.fillStyle = '#0f172a';
        const pupilW = 4 + 12 * tension;
        ctx.beginPath();
        ctx.ellipse(px - 26, py - 42, pupilW, eyeH - 4, 0, 0, Math.PI * 2);
        ctx.ellipse(px + 26, py - 42, pupilW, eyeH - 4, 0, 0, Math.PI * 2);
        ctx.fill();
        // Eye reflections
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(px - 22, py - 48, 5, 0, Math.PI * 2);
        ctx.arc(px + 30, py - 48, 5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Pink Cat Nose
      ctx.fillStyle = '#fb7185';
      ctx.beginPath();
      ctx.moveTo(px - 9, py - 20);
      ctx.lineTo(px + 9, py - 20);
      ctx.lineTo(px, py - 11);
      ctx.closePath();
      ctx.fill();

      // Cute Cat Mouth
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(px - 8, py - 8, 8, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.arc(px + 8, py - 8, 8, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.stroke();

      // Whiskers (lengthen and twitch)
      const whiskerLen = 42 + 45 * tension;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.2;
      // Left whiskers
      ctx.beginPath();
      ctx.moveTo(px - 14, py - 14);
      ctx.lineTo(px - whiskerLen, py - 24 + twitch);
      ctx.moveTo(px - 14, py - 10);
      ctx.lineTo(px - whiskerLen - 5, py - 9 + twitch);
      ctx.moveTo(px - 14, py - 6);
      ctx.lineTo(px - whiskerLen, py + 6 + twitch);
      // Right whiskers
      ctx.moveTo(px + 14, py - 14);
      ctx.lineTo(px + whiskerLen, py - 24 - twitch);
      ctx.moveTo(px + 14, py - 10);
      ctx.lineTo(px + whiskerLen + 5, py - 9 - twitch);
      ctx.moveTo(px + 14, py - 6);
      ctx.lineTo(px + whiskerLen, py + 6 - twitch);
      ctx.stroke();

      // Sticky notes from assistant appearing at high tension
      if (tension > 0.6) {
        ctx.fillStyle = '#fde047';
        ctx.fillRect(px + 160, py + 10, 68, 54);
        ctx.fillStyle = '#000000';
        ctx.font = '700 9px sans-serif';
        ctx.fillText('FILTER IS ON!', px + 194, py + 30);
        ctx.fillText('CLICK OFF!', px + 194, py + 44);
      }
    }

    // Crashed State Overlay: Glitch Contempt of Court
    if (crashed) {
      ctx.fillStyle = 'rgba(239, 68, 68, 0.28)';
      ctx.fillRect(lawX, lawY, lawW, lawH);

      // Huge Contempt Gavel Strike
      ctx.fillStyle = '#b91c1c';
      ctx.beginPath();
      ctx.roundRect(480 - 240, 160, 480, 80, 12);
      ctx.fill();
      ctx.strokeStyle = '#fee2e2';
      ctx.lineWidth = 3;
      ctx.strokeRect(480 - 240, 160, 480, 80);

      ctx.fillStyle = '#ffffff';
      ctx.font = '900 32px ui-sans-serif, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('MEOW! CONTEMPT OF COURT', 480, 190);
      ctx.font = '600 16px ui-sans-serif, sans-serif';
      ctx.fillText('Camera software crashed into pure feline madness', 480, 220);
    }

    // Lawyer Frame Lower Subtitle Tag
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fillRect(lawX, lawY + lawH - 34, lawW, 34);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Rod Ponton, County Attorney (Presumed Feline)', lawX + 16, lawY + lawH - 17);

    // Zoom Toolbar Controls at the bottom
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 488, 960, 52);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 488);
    ctx.lineTo(960, 488);
    ctx.stroke();

    // Central Multiplier and Milestones HUD (Center Stage: y = 400 to 480)
    ctx.textAlign = 'center';
    ctx.fillStyle = crashed ? '#f87171' : cashed ? '#4ade80' : '#38bdf8';
    ctx.font = '900 48px ui-monospace, monospace';
    ctx.fillText(formatX(view.currentX100), 480, 412);

    const activeMilestone = running ? MILESTONES[milestoneCount - 1] : undefined;
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 16px system-ui, sans-serif';
    ctx.fillText(activeMilestone ? activeMilestone[1] : (crashed ? 'HEARING ADJOURNED' : 'AWAITING TESTIMONY'), 480, 444);

    // Stake Line info at footer
    const [lineText, lineCol] = stakeLine(view);
    ctx.fillStyle = lineCol;
    ctx.font = '600 14px system-ui, sans-serif';
    ctx.fillText(lineText, 480, 470);

    // Zoom buttons deco
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.roundRect(40, 498, 96, 32, 6);
    ctx.roundRect(144, 498, 120, 32, 6);
    ctx.fill();
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.fillText('🎤 Mute', 88, 514);
    ctx.fillText(cashed ? '📷 Start Video' : '🚫 Stop Video', 204, 514);

    ctx.restore();
  }

  return { draw };
}
