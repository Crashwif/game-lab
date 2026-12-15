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
  bg: '#0c0d14',
  streamFrame: '#171a29',
  border: '#2c324d',
  accentPurple: '#a855f7',
  accentCyan: '#06b6d4',
  hypeYellow: '#facc15',
  alertRed: '#ef4444',
  safeGreen: '#22c55e',
  text: '#f8fafc',
  muted: '#94a3b8',
  skin: '#fbcfe8',
  hair: '#312e81',
  camGamer: '#1e1b4b',
  camInterpreter: '#0f172a',
};

const MILESTONES: [x100: number, caption: string][] = [
  [120, 'Warm-up finger stretches on stream'],
  [150, 'Fluent tactical callouts flying'],
  [200, 'Hands blur into speed-trail silhouettes'],
  [250, 'Dual-wielding hand signs at 180 BPM'],
  [300, 'Chat spamming signing hype emotes'],
  [500, 'Sign translation breaks sound barrier'],
  [1000, 'Sonic boom ripples off fingers'],
  [10000, 'Multiverse gestures bending reality'],
  [100000, 'Hands glowing with pure sign wattage'],
  [1000000, 'Transcendental telepathic stream mastery'],
];

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function stakeLine(view: SceneView): [text: string, colour: string] {
  const crashed = view.phase === 'crashed';
  if (view.cashoutX100 !== null) {
    return [`CLUTCH PLAY! Cashed out at ${formatX(view.cashoutX100)} · Stream raided!`, COLOURS.safeGreen];
  }
  if (view.stake === null) {
    return [crashed ? 'Wrist cramp wiped out chat · Spectating' : 'Watching the hypersonic interpreter', COLOURS.muted];
  }
  if (crashed) return [`Dual-wrist tendon cramp locked your ${credits(view.stake)}!`, COLOURS.alertRed];
  return [`Live on stream · ${credits(view.stake)} riding the hype`, COLOURS.hypeYellow];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'chiptune', crash: 'scratch' });

  let previousPhase: SceneView['phase'] | null = null;
  let previousCashout: number | null = null;
  let previousMilestone = 0;
  let lastWhooshTime = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const cashed = view.cashoutX100 !== null;
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(Math.max(1, view.currentX100) / 100) / 3);
    const milestoneIndex = MILESTONES.filter(([x]) => view.currentX100 >= x).length;

    audio.update(view.phase, tension);

    if (previousPhase !== null && running && cashed && previousCashout === null) {
      audio.cashout();
      audio.fx('cheer', 0.8);
      audio.fx('airhorn', 0.9);
    }
    if (crashed && previousPhase !== 'crashed') {
      audio.crash('scratch', previousPhase === null || view.crashAge > 1500);
      audio.fx('squeak', 0.7);
    }
    if (running && previousPhase === 'running') {
      if (milestoneIndex > previousMilestone) {
        audio.milestone(milestoneIndex);
        audio.fx('zap', 0.5 + 0.4 * tension);
      }
      if (now - lastWhooshTime > Math.max(140, 600 - tension * 450)) {
        lastWhooshTime = now;
        audio.fx('whoosh', 0.25 + 0.5 * tension);
      }
    }

    previousPhase = view.phase;
    previousCashout = view.cashoutX100;
    previousMilestone = milestoneIndex;

    const crashAgeSec = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 14 * clamp01(1 - crashAgeSec / 0.6) ** 2 : (running ? Math.sin(now * 0.03) * tension * 2.5 : 0);

    ctx.save();
    ctx.fillStyle = COLOURS.bg;
    ctx.fillRect(0, 0, 960, 540);
    ctx.translate(shake * Math.sin(now * 0.05), shake * Math.cos(now * 0.04));

    // Stream HUD Header bar
    ctx.fillStyle = COLOURS.streamFrame;
    ctx.fillRect(16, 12, 928, 44);
    ctx.strokeStyle = COLOURS.border;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(16, 12, 928, 44);

    // Live indicator & Stream Info
    ctx.fillStyle = running ? (Math.floor(now / 400) % 2 === 0 ? '#ef4444' : '#b91c1c') : '#64748b';
    ctx.beginPath();
    ctx.arc(36, 34, 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = '700 13px system-ui, sans-serif';
    ctx.fillStyle = running ? '#f87171' : COLOURS.muted;
    ctx.textAlign = 'left';
    ctx.fillText(running ? 'LIVE' : 'OFFLINE', 50, 38);

    ctx.fillStyle = COLOURS.text;
    ctx.font = '600 14px system-ui, sans-serif';
    ctx.fillText('ASL HYPERSIGN FINALS // TACTICAL CALLOUT SPEEDRUN', 110, 38);

    const viewerCount = Math.floor(45000 + tension * 820000 + (crashed ? 120000 : 0));
    ctx.fillStyle = COLOURS.accentCyan;
    ctx.textAlign = 'right';
    ctx.fillText(`👁 ${viewerCount.toLocaleString()} HYPE VIEWERS`, 924, 38);

    // DUAL WEBCAM FRAMES
    const leftCam = { x: 28, y: 70, w: 380, h: 290 };
    const rightCam = { x: 428, y: 70, w: 504, h: 290 };

    // --- LEFT WEBCAM: SWEATING GAMER ---
    ctx.fillStyle = COLOURS.camGamer;
    ctx.fillRect(leftCam.x, leftCam.y, leftCam.w, leftCam.h);
    ctx.strokeStyle = COLOURS.accentPurple;
    ctx.lineWidth = 2;
    ctx.strokeRect(leftCam.x, leftCam.y, leftCam.w, leftCam.h);

    // Gamer neon ambient backlight
    const glowGrad = ctx.createRadialGradient(leftCam.x + 190, leftCam.y + 140, 20, leftCam.x + 190, leftCam.y + 140, 180);
    glowGrad.addColorStop(0, 'rgba(168, 85, 247, 0.45)');
    glowGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = glowGrad;
    ctx.fillRect(leftCam.x, leftCam.y, leftCam.w, leftCam.h);

    // Gamer Body
    const gamerHeadShake = running ? Math.sin(now * 0.02) * (1 + tension * 5) : 0;
    const gamerY = leftCam.y + 150 + gamerHeadShake;
    // Chair
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(leftCam.x + 115, gamerY - 60, 150, 170, 24);
    ctx.fill();

    // Shoulders
    ctx.fillStyle = '#4338ca';
    ctx.beginPath();
    ctx.ellipse(leftCam.x + 190, gamerY + 95, 75, 45, 0, 0, Math.PI * 2);
    ctx.fill();

    // Head
    ctx.fillStyle = '#fed7aa';
    ctx.beginPath();
    ctx.arc(leftCam.x + 190, gamerY, 44, 0, Math.PI * 2);
    ctx.fill();

    // Headset
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(leftCam.x + 190, gamerY - 6, 48, Math.PI, 0);
    ctx.stroke();
    // Ear cups
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(leftCam.x + 140, gamerY - 18, 12, 34);
    ctx.fillRect(leftCam.x + 228, gamerY - 18, 12, 34);

    // Gamer Face details
    ctx.fillStyle = '#1e293b';
    if (cashed) {
      // Victorious grin & winking
      ctx.beginPath();
      ctx.arc(leftCam.x + 175, gamerY - 2, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(leftCam.x + 200, gamerY - 4, 12, 3);
      ctx.beginPath();
      ctx.arc(leftCam.x + 190, gamerY + 14, 15, 0, Math.PI);
      ctx.fill();
      // Clutch sticker
      ctx.fillStyle = COLOURS.safeGreen;
      ctx.font = '800 18px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('🎯 CLUTCH HEADSHOT', leftCam.x + 190, leftCam.y + 36);
    } else if (crashed) {
      // Deadpan/Shock face
      ctx.font = '700 20px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('x   x', leftCam.x + 190, gamerY);
      ctx.beginPath();
      ctx.arc(leftCam.x + 190, gamerY + 18, 10, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Focus / Sweat eyes
      ctx.beginPath();
      ctx.arc(leftCam.x + 175, gamerY - 2, 4, 0, Math.PI * 2);
      ctx.arc(leftCam.x + 205, gamerY - 2, 4, 0, Math.PI * 2);
      ctx.fill();
      // Concentrated mouth
      ctx.fillRect(leftCam.x + 182, gamerY + 16, 16, 4);

      // Flying sweat drops
      if (tension > 0.15) {
        ctx.fillStyle = '#67e8f9';
        const sweatRate = 1 + tension * 4;
        for (let s = 0; s < 3; s++) {
          const sy = gamerY - 20 + ((now * 0.15 * sweatRate + s * 30) % 70);
          ctx.beginPath();
          ctx.arc(leftCam.x + 235 + s * 6, sy, 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Cam label left
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(leftCam.x + 8, leftCam.y + leftCam.h - 26, 120, 20);
    ctx.fillStyle = COLOURS.muted;
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('CAM 1 · APEX_PRO', leftCam.x + 14, leftCam.y + leftCam.h - 12);

    // --- RIGHT WEBCAM: HYPED ASL INTERPRETER ---
    ctx.fillStyle = COLOURS.camInterpreter;
    ctx.fillRect(rightCam.x, rightCam.y, rightCam.w, rightCam.h);
    ctx.strokeStyle = COLOURS.accentCyan;
    ctx.lineWidth = 2;
    ctx.strokeRect(rightCam.x, rightCam.y, rightCam.w, rightCam.h);

    // High energy backdrop lighting
    const rightGlow = ctx.createRadialGradient(rightCam.x + 252, rightCam.y + 145, 10, rightCam.x + 252, rightCam.y + 145, 230);
    rightGlow.addColorStop(0, crashed ? 'rgba(239, 68, 68, 0.4)' : cashed ? 'rgba(34, 197, 94, 0.4)' : `rgba(6, 182, 212, ${0.2 + tension * 0.5})`);
    rightGlow.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = rightGlow;
    ctx.fillRect(rightCam.x, rightCam.y, rightCam.w, rightCam.h);

    const interpX = rightCam.x + 252;
    const interpY = rightCam.y + 160;

    // Interpreter Body
    ctx.fillStyle = '#0f766e';
    ctx.beginPath();
    ctx.ellipse(interpX, interpY + 90, 80, 50, 0, 0, Math.PI * 2);
    ctx.fill();

    // Interpreter Head
    const bob = running ? Math.sin(now * (0.015 + tension * 0.03)) * 6 : 0;
    ctx.fillStyle = '#fbcfe8';
    ctx.beginPath();
    ctx.arc(interpX, interpY + bob - 15, 42, 0, Math.PI * 2);
    ctx.fill();

    // Stylish Interpreter Hair
    ctx.fillStyle = '#1e1b4b';
    ctx.beginPath();
    ctx.arc(interpX, interpY + bob - 28, 44, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(interpX - 44, interpY + bob - 28, 14, 30);
    ctx.fillRect(interpX + 30, interpY + bob - 28, 14, 30);

    // Expressive ASL facial expressions (vital in ASL!)
    ctx.fillStyle = '#1e293b';
    if (cashed) {
      // Double thumbs up, chill smile
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(interpX - 14, interpY + bob - 18, 6, Math.PI, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(interpX + 14, interpY + bob - 18, 6, Math.PI, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(interpX, interpY + bob - 2, 12, 0, Math.PI);
      ctx.stroke();
    } else if (crashed) {
      // Locked mouth, painful cramp grimace
      ctx.font = '800 24px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('> <', interpX, interpY + bob - 14);
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(interpX, interpY + bob + 4, 12, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Focused tactical mouth shape + animated eyebrows
      const browOffset = Math.sin(now * 0.02) * (2 + tension * 4);
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#312e81';
      ctx.beginPath();
      ctx.moveTo(interpX - 24, interpY + bob - 28 + browOffset);
      ctx.lineTo(interpX - 8, interpY + bob - 24);
      ctx.moveTo(interpX + 24, interpY + bob - 28 + browOffset);
      ctx.lineTo(interpX + 8, interpY + bob - 24);
      ctx.stroke();

      // Wide focused eyes
      ctx.beginPath();
      ctx.arc(interpX - 14, interpY + bob - 16, 5, 0, Math.PI * 2);
      ctx.arc(interpX + 14, interpY + bob - 16, 5, 0, Math.PI * 2);
      ctx.fill();

      // O mouth calling out signs
      ctx.beginPath();
      ctx.arc(interpX, interpY + bob - 2, 7 + tension * 5, 0, Math.PI * 2);
      ctx.stroke();
    }

    // --- INTERPRETER HANDS & SPEED TRAILS ---
    const speed = 0.015 + tension * 0.08 + depth * 0.04;
    if (cashed) {
      // Victory pose: effortless double thumbs up
      const handY = interpY + 10;
      ctx.font = '36px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('👍', interpX - 60, handY);
      ctx.fillText('👍', interpX + 60, handY);
      // Dropped mic falling
      ctx.fillText('🎙️', interpX, handY + 65);
    } else if (crashed) {
      // Tendon cramp aftermath: hands twisted with lightning & ice packs
      ctx.font = '32px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('✊💥', interpX - 45, interpY + 20);
      ctx.fillText('💥✊', interpX + 45, interpY + 20);

      // Comical Ice packs slapped on wrists & camera
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.roundRect(interpX - 85, interpY - 10, 50, 35, 10);
      ctx.roundRect(interpX + 35, interpY - 10, 50, 35, 10);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 12px sans-serif';
      ctx.fillText('ICE', interpX - 60, interpY + 12);
      ctx.fillText('ICE', interpX + 60, interpY + 12);

      // Splat on lens
      if (crashAgeSec < 1.2) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.beginPath();
        ctx.arc(rightCam.x + 220, rightCam.y + 110, 45, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = '36px sans-serif';
        ctx.fillText('🧊', rightCam.x + 220, rightCam.y + 120);
      }
    } else {
      // RUNNING: hypersonic signing gestures, blur trails & shockwaves!
      const trailCount = Math.floor(2 + tension * 8);
      for (let t = trailCount; t >= 0; t--) {
        const trailTime = now - t * 24;
        const angleL = trailTime * speed * 1.8 + Math.sin(trailTime * 0.01) * 2;
        const angleR = -trailTime * speed * 2.1 + Math.cos(trailTime * 0.012) * 2;
        const armLen = 65 + tension * 25;

        const lx = interpX - 35 + Math.cos(angleL) * armLen;
        const ly = interpY + 30 + Math.sin(angleL) * (armLen * 0.65);
        const rx = interpX + 35 + Math.cos(angleR) * armLen;
        const ry = interpY + 30 + Math.sin(angleR) * (armLen * 0.65);

        const alpha = t === 0 ? 1 : (1 - t / trailCount) * (0.3 + tension * 0.5);
        ctx.globalAlpha = alpha;

        // Arm bones
        ctx.strokeStyle = t === 0 ? '#14b8a6' : COLOURS.accentCyan;
        ctx.lineWidth = t === 0 ? 8 : 4;
        ctx.beginPath();
        ctx.moveTo(interpX - 35, interpY + 40);
        ctx.lineTo(lx, ly);
        ctx.moveTo(interpX + 35, interpY + 40);
        ctx.lineTo(rx, ry);
        ctx.stroke();

        // Hands (tactical ASL signs)
        const signEmoji = ['🤟', '✌️', '🖐️', '👌', '⚡'][Math.abs(Math.floor(trailTime * 0.008)) % 5] ?? '🤟';
        ctx.font = `${28 + tension * 10}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(signEmoji, lx, ly + 10);
        ctx.fillText(signEmoji, rx, ry + 10);
      }
      ctx.globalAlpha = 1;

      // Sonic ripple rings at high tension
      if (tension > 0.45) {
        const ringPhase = (now * 0.006) % 1;
        ctx.strokeStyle = `rgba(250, 204, 21, ${1 - ringPhase})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(interpX, interpY + 30, 40 + ringPhase * 160, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Cam label right
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(rightCam.x + 8, rightCam.y + rightCam.h - 26, 175, 20);
    ctx.fillStyle = COLOURS.muted;
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('CAM 2 · TURBO_ASL_LIVE', rightCam.x + 14, rightCam.y + rightCam.h - 12);

    // Twitch Chat Float Overlay (Bottom right corner of Interpreter cam)
    const chatEmojis = ['🤟', '🔥', '⚡', 'OMEGALUL', 'SHEESH', 'HYPER', 'GG', 'F'];
    const activeChatIndex = Math.floor(now / 500) % chatEmojis.length;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.beginPath();
    ctx.roundRect(rightCam.x + rightCam.w - 180, rightCam.y + 12, 168, 62, 8);
    ctx.fill();
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.fillStyle = COLOURS.accentPurple;
    ctx.fillText('ChatSpamBot: ', rightCam.x + rightCam.w - 172, rightCam.y + 30);
    ctx.fillStyle = COLOURS.text;
    ctx.font = '700 14px system-ui, sans-serif';
    ctx.fillText(`${chatEmojis[activeChatIndex]} SPEED: ${(100 + tension * 260).toFixed(0)} WPM`, rightCam.x + rightCam.w - 172, rightCam.y + 54);

    // --- LOWER HUD: MULTIPLIER, MILESTONE & STAKE LINE ---
    const hudY = 380;
    ctx.fillStyle = COLOURS.streamFrame;
    ctx.fillRect(16, hudY, 928, 146);
    ctx.strokeStyle = COLOURS.border;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(16, hudY, 928, 146);

    // Multiplier Display
    const multColor = crashed ? COLOURS.alertRed : cashed ? COLOURS.safeGreen : tension > 0.6 ? COLOURS.hypeYellow : COLOURS.accentCyan;
    ctx.fillStyle = multColor;
    ctx.font = `800 ${64 + tension * 8}px ui-monospace, monospace`;
    ctx.textAlign = 'center';
    ctx.fillText(formatX(view.currentX100), 480, hudY + 54);

    // Milestone Caption / Current Phase
    const currentMilestone = MILESTONES[milestoneIndex - 1];
    const captionText = running
      ? (currentMilestone ? `⚡ ${currentMilestone[1]} ⚡` : 'Interpreter warming up finger joints...')
      : (crashed ? 'DUAL-WRIST TENDON CRAMP! STREAM INTERRUPTED' : cashed ? 'CLEAN CLUTCH CASH-OUT CONFIRMED!' : 'WAITING FOR NEXT CALLOUT ROUND');

    ctx.fillStyle = crashed ? COLOURS.alertRed : COLOURS.text;
    ctx.font = '600 18px system-ui, sans-serif';
    ctx.fillText(captionText, 480, hudY + 92);

    // Stake Line
    const [stkText, stkCol] = stakeLine(view);
    ctx.fillStyle = stkCol;
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.fillText(stkText, 480, hudY + 122);

    ctx.restore();
  }

  return { draw };
}
