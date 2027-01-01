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

const TITLE = 'DOOMSCROLL SPRINT';
const SUBTITLE = 'ONE MORE SHORT BEFORE 4:00 AM';

const COLOURS = {
  bg: '#080a14',
  bed: '#131b2e',
  duvet: '#1f2d4d',
  duvetFold: '#293b66',
  skin: '#e8cbb8',
  skinDark: '#91726a',
  eyeBag: '#46385a',
  glowCyan: '#38f8d4',
  glowMagenta: '#ff2e93',
  phoneBody: '#1e2029',
  phoneBezel: '#2c3140',
  crashed: '#ff4d6d',
  cashedOut: '#4efa90',
  text: '#f1f5f9',
  muted: '#8696b0',
};

const MILESTONES: [x100: number, caption: string][] = [
  [120, 'Just checking quick notifications'],
  [150, 'Algorithm feeds soap cutting clips'],
  [200, 'Bedtime was sixty minutes ago'],
  [250, 'Deep dive into ancient grain recipes'],
  [300, 'Battery warning hits 10 percent'],
  [500, 'Sudden conspiracy theories about birds'],
  [1000, 'Thumb operates on purely autonomous reflex'],
  [10000, 'Morning birds begin chirping outside'],
  [100000, 'Total transcendent insomnia state'],
  [1000000, 'Reaching the absolute end of the web'],
];

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function stakeLine(view: SceneView): [string, string] {
  const crashed = view.phase === 'crashed';
  if (view.cashoutX100 !== null) {
    return [`Set phone down at ${formatX(view.cashoutX100)} · 2 hrs sleep secured!`, COLOURS.cashedOut];
  }
  if (view.stake === null) {
    return [crashed ? 'Device dropped · no credits lost' : 'Watching the endless feed', COLOURS.muted];
  }
  if (crashed) return [`Titanium phone crushed your nose · lost ${credits(view.stake)}`, COLOURS.crashed];
  return [`Addicted · ${credits(view.stake)} at risk`, '#ffbf47'];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'synthwave', crash: 'thud' });
  let previousPhase: SceneView['phase'] | null = null;
  let previousCashout: number | null = null;
  let previousMilestone = 0;
  let previousFlick = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const cashedOut = view.cashoutX100 !== null;
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(view.currentX100 / 100) / 3);

    audio.update(view.phase, tension);
    const milestoneIdx = MILESTONES.filter(([x]) => view.currentX100 >= x).length;

    // Audio cues
    if (previousPhase !== null && running && cashedOut && previousCashout === null) {
      audio.cashout();
      audio.fx('click', 0.8);
    }
    if (crashed && previousPhase !== 'crashed') {
      audio.crash('thud', previousPhase === null || view.crashAge > 1500);
    }
    if (running && previousPhase === 'running' && milestoneIdx > previousMilestone) {
      audio.milestone(milestoneIdx);
      audio.fx('notify', 0.6);
    }

    // Thumb flick audio tick
    const flickCycle = Math.floor((view.elapsed * (2 + 4 * tension)) / 400);
    if (running && flickCycle > previousFlick && !cashedOut) {
      audio.fx('whoosh', 0.2 + 0.3 * tension);
      previousFlick = flickCycle;
    }

    previousPhase = view.phase;
    previousCashout = view.cashoutX100;
    previousMilestone = milestoneIdx;

    // Shake & Impact on crash
    const crashAgeSec = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 18 * clamp01(1 - crashAgeSec / 0.5) ** 2 : 0;
    const hitProgress = crashed ? clamp01(crashAgeSec / 0.18) : 0;

    ctx.save();
    ctx.fillStyle = COLOURS.bg;
    ctx.fillRect(0, 0, 960, 540);

    if (shake > 0) {
      ctx.translate((Math.random() - 0.5) * shake * 2, (Math.random() - 0.5) * shake * 2);
    }

    // 1. Bedroom Background & Bed Details
    ctx.save();
    // Night window / wall ambient
    const winGlow = ctx.createLinearGradient(0, 0, 960, 540);
    winGlow.addColorStop(0, '#0a0d1a');
    winGlow.addColorStop(1, '#05060b');
    ctx.fillStyle = winGlow;
    ctx.fillRect(0, 0, 960, 540);

    // Digital alarm clock on nightstand (left side)
    ctx.fillStyle = '#111522';
    ctx.fillRect(40, 200, 110, 60);
    ctx.fillStyle = '#1a2035';
    ctx.fillRect(44, 204, 102, 52);

    // Clock digits escalate from 02:45 to 04:30
    const totalMinutes = Math.floor(165 + tension * 105 + depth * 30);
    const clockHours = Math.floor(totalMinutes / 60) % 24;
    const clockMins = totalMinutes % 60;
    const clockStr = `0${clockHours}:${clockMins < 10 ? '0' : ''}${clockMins}`;
    ctx.fillStyle = tension > 0.7 ? '#ff3b3b' : '#39ff14';
    ctx.font = '700 20px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(clockStr, 95, 236);

    // Pillow and bed base
    ctx.fillStyle = COLOURS.bed;
    ctx.beginPath();
    ctx.roundRect(190, 260, 580, 240, 24);
    ctx.fill();

    // Soft Pillow
    ctx.fillStyle = '#25304a';
    ctx.beginPath();
    ctx.ellipse(480, 310, 160, 65, 0, 0, Math.PI * 2);
    ctx.fill();

    // 2. Protagonist Face
    const faceY = cashedOut ? 320 : 300 + (crashed ? hitProgress * 25 : Math.sin(view.elapsed * 0.003) * 3);
    const headAngle = cashedOut ? 0.08 : crashed ? Math.sin(crashAgeSec * 30) * 0.05 : 0;

    ctx.save();
    ctx.translate(480, faceY);
    ctx.rotate(headAngle);

    // Head base
    ctx.fillStyle = COLOURS.skin;
    ctx.beginPath();
    ctx.ellipse(0, 0, 95, 110, 0, 0, Math.PI * 2);
    ctx.fill();

    // Bed Head Hair
    ctx.fillStyle = '#2c1e19';
    ctx.beginPath();
    ctx.arc(-20, -95, 45, 0, Math.PI * 2);
    ctx.arc(35, -90, 50, 0, Math.PI * 2);
    ctx.arc(-60, -60, 38, 0, Math.PI * 2);
    ctx.arc(65, -55, 38, 0, Math.PI * 2);
    ctx.fill();

    // Eye sockets & deepening dark fatigue circles
    const fatigueAlpha = clamp01(0.25 + 0.65 * tension);
    ctx.fillStyle = `rgba(70, 56, 90, ${fatigueAlpha})`;
    ctx.beginPath();
    ctx.ellipse(-38, -10, 30, 20 + 8 * tension, 0, 0, Math.PI * 2);
    ctx.ellipse(38, -10, 30, 20 + 8 * tension, 0, 0, Math.PI * 2);
    ctx.fill();

    // Eyes
    if (cashedOut) {
      // Peaceful sleeping eyes: curved closed slits
      ctx.strokeStyle = '#3d2b27';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(-38, -10, 14, 0.1 * Math.PI, 0.9 * Math.PI, false);
      ctx.arc(38, -10, 14, 0.1 * Math.PI, 0.9 * Math.PI, false);
      ctx.stroke();

      // Gentle smile
      ctx.beginPath();
      ctx.arc(0, 35, 18, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    } else if (crashed) {
      // Knocked out / nose smashed
      ctx.strokeStyle = COLOURS.crashed;
      ctx.lineWidth = 4;
      // 'X' eyes
      const drawX = (cx: number, cy: number) => {
        ctx.beginPath();
        ctx.moveTo(cx - 10, cy - 10);
        ctx.lineTo(cx + 10, cy + 10);
        ctx.moveTo(cx + 10, cy - 10);
        ctx.lineTo(cx - 10, cy + 10);
        ctx.stroke();
      };
      drawX(-38, -10);
      drawX(38, -10);

      // Crushed nose / impact flash
      ctx.fillStyle = '#ff2a4b';
      ctx.beginPath();
      ctx.ellipse(0, 10, 24, 16, 0, 0, Math.PI * 2);
      ctx.fill();

      // Open grimacing mouth
      ctx.fillStyle = '#3a0814';
      ctx.beginPath();
      ctx.ellipse(0, 48, 22, 14, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Wide bloodshot zombie eyes fixed on screen
      ctx.fillStyle = '#fff9f5';
      ctx.beginPath();
      ctx.ellipse(-38, -10, 22, 16, 0, 0, Math.PI * 2);
      ctx.ellipse(38, -10, 22, 16, 0, 0, Math.PI * 2);
      ctx.fill();

      // Red bloodshot veins when tension climbs
      if (tension > 0.3) {
        ctx.strokeStyle = `rgba(235, 50, 50, ${clamp01((tension - 0.3) * 1.5)})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-56, -10);
        ctx.lineTo(-44, -10);
        ctx.moveTo(56, -10);
        ctx.lineTo(44, -10);
        ctx.stroke();
      }

      // Pupils locked forward, shrinking under glare
      const pupilR = 8 - 3 * tension;
      ctx.fillStyle = '#1b1b22';
      ctx.beginPath();
      ctx.arc(-36, -10, pupilR, 0, Math.PI * 2);
      ctx.arc(36, -10, pupilR, 0, Math.PI * 2);
      ctx.fill();

      // Screen reflection highlight inside pupils
      ctx.fillStyle = COLOURS.glowCyan;
      ctx.fillRect(-38, -13, 3, 3);
      ctx.fillRect(34, -13, 3, 3);

      // Droopy slack-jawed open mouth
      ctx.fillStyle = '#3b2222';
      ctx.beginPath();
      ctx.ellipse(0, 42, 14, 8 + 6 * tension, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore(); // face done

    // 3. Duvet covering up to chest
    ctx.fillStyle = COLOURS.duvet;
    ctx.beginPath();
    ctx.ellipse(480, 460, 290, 110, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = COLOURS.duvetFold;
    ctx.lineWidth = 4;
    ctx.stroke();

    // 4. Smartphone, Glare & Swiping Thumb
    if (cashedOut) {
      // Screen face-down on mattress, glowing edges off
      ctx.save();
      ctx.translate(620, 390);
      ctx.rotate(0.3);
      ctx.fillStyle = COLOURS.phoneBody;
      ctx.beginPath();
      ctx.roundRect(-45, -80, 90, 160, 16);
      ctx.fill();
      ctx.strokeStyle = '#41485c';
      ctx.lineWidth = 3;
      ctx.stroke();
      // Sleep Zzz particles floating up
      const zAge = (now * 0.002) % 3;
      ctx.fillStyle = COLOURS.cashedOut;
      ctx.font = '700 24px system-ui, sans-serif';
      ctx.fillText('Z', -180 - zAge * 15, -120 - zAge * 20);
      ctx.font = '700 32px system-ui, sans-serif';
      ctx.fillText('Z', -160 - zAge * 20, -150 - zAge * 25);
      ctx.restore();
    } else if (crashed) {
      // Massive phone fallen smack onto bridge of nose!
      const fallT = Math.min(1, crashAgeSec / 0.16);
      const phoneY = 190 + fallT * 110;
      const phoneRot = (1 - fallT) * 0.4 + Math.sin(crashAgeSec * 25) * 0.08;

      ctx.save();
      ctx.translate(480, phoneY);
      ctx.rotate(phoneRot);

      // Titanium phone back & camera bump
      ctx.fillStyle = '#222530';
      ctx.beginPath();
      ctx.roundRect(-65, -115, 130, 230, 20);
      ctx.fill();
      ctx.strokeStyle = '#ff3d5a';
      ctx.lineWidth = 4;
      ctx.stroke();

      // Camera lens bump
      ctx.fillStyle = '#15171f';
      ctx.beginPath();
      ctx.roundRect(-55, -105, 45, 50, 10);
      ctx.fill();
      ctx.fillStyle = '#090a0f';
      ctx.beginPath();
      ctx.arc(-32, -80, 12, 0, Math.PI * 2);
      ctx.fill();

      // Impact stars / shock sparks
      if (crashAgeSec < 0.6) {
        ctx.strokeStyle = '#ffe600';
        ctx.lineWidth = 3;
        for (let i = 0; i < 6; i++) {
          const angle = (i * Math.PI) / 3 + crashAgeSec * 8;
          const r1 = 60 + crashAgeSec * 60;
          const r2 = r1 + 22;
          ctx.beginPath();
          ctx.moveTo(Math.cos(angle) * r1, Math.sin(angle) * r1);
          ctx.lineTo(Math.cos(angle) * r2, Math.sin(angle) * r2);
          ctx.stroke();
        }
      }
      ctx.restore();
    } else {
      // Active doomscrolling: phone held up high, projecting radiant screen light
      const phoneX = 480;
      const phoneY = 255 + Math.sin(view.elapsed * 0.006) * 4;
      const phoneW = 120;
      const phoneH = 210;

      // Glow cone illuminating protagonist face
      const screenGrad = ctx.createRadialGradient(phoneX, phoneY - 20, 30, phoneX, phoneY - 20, 220);
      const glowCol = tension > 0.5 ? 'rgba(255, 46, 147, 0.35)' : 'rgba(56, 248, 212, 0.35)';
      screenGrad.addColorStop(0, glowCol);
      screenGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = screenGrad;
      ctx.beginPath();
      ctx.arc(phoneX, phoneY - 20, 220, 0, Math.PI * 2);
      ctx.fill();

      // Phone Chassis
      ctx.save();
      ctx.translate(phoneX, phoneY);

      // Chassis outline
      ctx.fillStyle = COLOURS.phoneBody;
      ctx.beginPath();
      ctx.roundRect(-phoneW / 2, -phoneH / 2, phoneW, phoneH, 18);
      ctx.fill();
      ctx.strokeStyle = '#47516d';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Active screen display
      const screenX = -phoneW / 2 + 5;
      const screenY = -phoneH / 2 + 6;
      const screenWidth = phoneW - 10;
      const screenHeight = phoneH - 12;

      ctx.save();
      ctx.beginPath();
      ctx.roundRect(screenX, screenY, screenWidth, screenHeight, 14);
      ctx.clip();

      // Animated scrolling feed clips inside the phone
      const feedSpeed = (view.elapsed * (1.2 + 2.5 * tension)) % 140;
      const bgHue = (view.elapsed * 0.05 + tension * 180) % 360;
      ctx.fillStyle = `hsl(${bgHue}, 60%, 20%)`;
      ctx.fillRect(screenX, screenY, screenWidth, screenHeight);

      // Moving video cards
      for (let i = -1; i < 3; i++) {
        const cardY = screenY + i * 110 - feedSpeed;
        ctx.fillStyle = `hsla(${(bgHue + i * 60) % 360}, 75%, 45%, 0.9)`;
        ctx.beginPath();
        ctx.roundRect(screenX + 8, cardY + 6, screenWidth - 16, 95, 8);
        ctx.fill();

        // Mini video UI: mock captions and like counter
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.fillRect(screenX + 16, cardY + 70, 48, 6);
        ctx.fillRect(screenX + 16, cardY + 82, 32, 4);

        // Heart icon
        ctx.fillStyle = '#ff2b56';
        ctx.beginPath();
        ctx.arc(screenX + screenWidth - 18, cardY + 45, 6, 0, Math.PI * 2);
        ctx.fill();
      }

      // Fast upward swipe motion streaks
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.lineWidth = 2;
      const streakY = screenY + screenHeight - ((view.elapsed * 0.4) % screenHeight);
      ctx.beginPath();
      ctx.moveTo(0, streakY);
      ctx.lineTo(0, streakY - 24);
      ctx.stroke();

      ctx.restore(); // Screen clipped

      // Hands holding phone
      // Left fingers grasping bezel
      ctx.fillStyle = COLOURS.skin;
      ctx.beginPath();
      ctx.ellipse(-phoneW / 2 + 2, -15, 8, 26, 0, 0, Math.PI * 2);
      ctx.ellipse(-phoneW / 2 + 2, 35, 8, 26, 0, 0, Math.PI * 2);
      ctx.fill();

      // Right thumb flicking rapidly up and down
      const flickPhase = Math.sin((view.elapsed * (4 + 6 * tension)) / 100);
      const thumbY = 35 + flickPhase * 28;
      ctx.beginPath();
      ctx.ellipse(phoneW / 2 - 12, thumbY, 14, 28, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#b89480';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.restore(); // Phone done
    }

    ctx.restore(); // Bedroom done

    // 5. HUD & Multiplier Overlay
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Game Title & Tagline
    ctx.fillStyle = COLOURS.text;
    ctx.font = '800 34px system-ui, sans-serif';
    ctx.fillText(TITLE, 480, 52);
    ctx.font = '600 14px system-ui, sans-serif';
    ctx.fillStyle = COLOURS.muted;
    ctx.fillText(SUBTITLE, 480, 84);

    // Multiplier Display
    const multColor = crashed ? COLOURS.crashed : cashedOut ? COLOURS.cashedOut : tension > 0.5 ? COLOURS.glowMagenta : COLOURS.glowCyan;
    const punch = crashed ? (1 - clamp01((crashAgeSec - 0.12) / 0.25)) ** 2 : 0;
    ctx.fillStyle = multColor;
    ctx.font = `800 ${68 * (1 + 0.2 * punch)}px ui-monospace, monospace`;
    ctx.fillText(formatX(view.currentX100), 480, 142);

    // Current Milestone / Status Caption
    const milestone = MILESTONES[milestoneIdx - 1];
    const captionText = crashed
      ? 'NOSE IMPACT! THE PHONE SLIPPED'
      : cashedOut
        ? 'PHONE LOCKED · CATCHING TWO HOURS OF SLEEP'
        : running
          ? milestone?.[1] ?? 'Doomscrolling deep into the night...'
          : 'Ready to scroll? Tap when ready.';

    ctx.fillStyle = crashed ? COLOURS.crashed : cashedOut ? COLOURS.cashedOut : '#e2e8f0';
    ctx.font = '600 20px system-ui, sans-serif';
    ctx.fillText(captionText, 480, 485, 880);

    // Stake line
    const [line, colour] = stakeLine(view);
    ctx.fillStyle = colour;
    ctx.font = '700 16px system-ui, sans-serif';
    ctx.fillText(line, 480, 516, 880);

    ctx.restore();
  }

  return { draw };
}
