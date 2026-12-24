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
  bgDark: '#0b071a',
  wallDark: '#1a103c',
  neonPink: '#ff2d8d',
  neonCyan: '#00f0ff',
  neonYellow: '#ffe600',
  text: '#ffffff',
  muted: '#c7bfe6',
  gold: '#ffc83b',
  crashed: '#ff3b69',
  cashedOut: '#00ffc2',
};

const PHASE_LABELS = {
  waiting: 'Backstage doors opening...',
  betting: 'Squad stretching in the wings',
  running: 'Sprint through hallway blitz!',
  crashed: 'Squashed under mammoth fan banner!',
};

const MILESTONES: [x100: number, caption: string][] = [
  [120, 'Spotted sign: Marry me or refund my album'],
  [150, 'Glitter-covered banner obscures dressing room'],
  [200, 'Idol giggles at unflattering meme cutout'],
  [250, 'Stage manager drops clipboard in total panic'],
  [300, 'Confetti cannon fires accidentally in hallway'],
  [500, 'Floor covered in squeaking lightstick batteries'],
  [1000, 'Ten-foot poster of band member eating ramen'],
  [10000, 'Security cordon overrun by plushie mascots'],
  [100000, 'Arena hallway transforms into stadium light show'],
  [1000000, 'Worldwide fandom beam levitates idol into arena'],
];

const BANNER_SLOGANS = [
  'OPPA LOOK HERE! ❤️',
  'MARRY ME OR REFUND!',
  'BEST DANCER 4EVER ✨',
  'STREAM THE COMEBACK!',
  'MY BIAS IS EATING RAMEN',
  'SECURITY CANT STOP LOVE',
  'NOTICE MY LIGHTSTICK!!',
];

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function stakeLine(view: SceneView): [text: string, colour: string] {
  const crashed = view.phase === 'crashed';
  if (view.cashoutX100 !== null) {
    return [`Ducked into VIP Sprinter Cart at ${formatX(view.cashoutX100)} · Iced boba secured!`, COLOURS.cashedOut];
  }
  if (view.stake === null) {
    return [crashed ? 'Idol tackled by sequin posters · Spectating only' : 'Watching backstage chaos · No credits at stake', COLOURS.muted];
  }
  if (crashed) return [`Lost in the fan stampede · ${credits(view.stake)} swept away`, COLOURS.crashed];
  return [`Squad sprinting live · ${credits(view.stake)} riding the blitz`, COLOURS.neonCyan];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'eurodance', crash: 'crowd' });

  let previousPhase: SceneView['phase'] | null = null;
  let previousCashout: number | null = null;
  let previousMilestone = 0;
  let nextFlashTime = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const cashed = view.cashoutX100 !== null;
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(view.currentX100 / 100) / 3);

    audio.update(view.phase, tension);

    const milestoneIndex = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;

    if (previousPhase !== null && running && cashed && previousCashout === null) {
      audio.cashout();
      audio.fx('cheer', 0.9);
      audio.fx('door', 0.8);
    }
    if (crashed && previousPhase !== 'crashed') {
      audio.crash('crowd', previousPhase === null || view.crashAge > 1500);
      audio.fx('spray', 0.85);
      audio.fx('shatter', 0.7);
    }
    if (running && previousPhase === 'running') {
      if (milestoneIndex > previousMilestone) {
        audio.milestone(milestoneIndex);
        audio.fx('camera', 0.75);
      }
      if (now > nextFlashTime) {
        audio.fx('camera', 0.35 + 0.3 * tension);
        nextFlashTime = now + 900 - tension * 500 + Math.random() * 400;
      }
    }

    previousPhase = view.phase;
    previousCashout = view.cashoutX100;
    previousMilestone = milestoneIndex;

    const crashAgeS = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 14 * clamp01(1 - crashAgeS / 0.5) ** 2 : 0;
    const speed = running ? (350 + tension * 600 + depth * 300) : 60;
    const scroll = (view.elapsed * 0.001 * speed) % 960;

    ctx.save();
    ctx.translate(shake * Math.sin(crashAgeS * 80), shake * Math.cos(crashAgeS * 65));

    // Backstage Arena Corridor Background
    const bgGrad = ctx.createLinearGradient(0, 0, 0, 540);
    bgGrad.addColorStop(0, '#090514');
    bgGrad.addColorStop(0.65, COLOURS.wallDark);
    bgGrad.addColorStop(1, '#05020a');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 960, 540);

    // Overhead truss & spotlights
    ctx.fillStyle = '#2b1b4d';
    ctx.fillRect(0, 30, 960, 16);
    ctx.strokeStyle = '#3e2970';
    ctx.lineWidth = 3;
    for (let x = -scroll % 60; x < 960; x += 60) {
      ctx.beginPath();
      ctx.moveTo(x, 30);
      ctx.lineTo(x + 30, 46);
      ctx.lineTo(x + 60, 30);
      ctx.stroke();
    }

    // Spotlights shining down
    const beat = Math.sin(view.elapsed * 0.008);
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < 4; i++) {
      const beamX = ((i * 280 - scroll * 0.7) % 1120 + 1120) % 1120 - 80;
      const beamGrad = ctx.createLinearGradient(beamX, 46, beamX + (i % 2 === 0 ? 100 : -100) * beat, 420);
      const col = i % 2 === 0 ? 'rgba(255, 45, 141,' : 'rgba(0, 240, 255,';
      beamGrad.addColorStop(0, `${col} 0.28)`);
      beamGrad.addColorStop(1, `${col} 0)`);
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(beamX - 20, 46);
      ctx.lineTo(beamX + 20, 46);
      ctx.lineTo(beamX + (i % 2 === 0 ? 180 : -140), 420);
      ctx.lineTo(beamX + (i % 2 === 0 ? 60 : -260), 420);
      ctx.fill();
    }
    ctx.restore();

    // Corridor Floor line & perspective tiles
    ctx.fillStyle = '#140c2e';
    ctx.fillRect(0, 380, 960, 160);
    ctx.strokeStyle = '#2d1858';
    ctx.lineWidth = 2;
    for (let fx = -scroll % 80; fx < 960; fx += 80) {
      ctx.beginPath();
      ctx.moveTo(fx, 380);
      ctx.lineTo(fx - 40, 540);
      ctx.stroke();
    }
    // Neon floor strip
    ctx.shadowColor = COLOURS.neonPink;
    ctx.shadowBlur = 12;
    ctx.strokeStyle = COLOURS.neonPink;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 382);
    ctx.lineTo(960, 382);
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Hanging wall banners sliding by
    for (let b = 0; b < 6; b++) {
      const bannerX = ((b * 320 - scroll * 1.1) % 1920 + 1920) % 1920 - 200;
      if (bannerX < -250 || bannerX > 980) continue;
      const slogan = BANNER_SLOGANS[b % BANNER_SLOGANS.length] ?? 'IDOL LOVE';
      const bColor = b % 2 === 0 ? COLOURS.neonPink : COLOURS.neonCyan;
      
      ctx.save();
      ctx.translate(bannerX, 130 + (b % 3) * 15);
      ctx.rotate(Math.sin((bannerX + view.elapsed) * 0.003) * 0.05);

      // Cardboard banner backing
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-110, -35, 220, 70);
      ctx.strokeStyle = bColor;
      ctx.lineWidth = 4;
      ctx.strokeRect(-110, -35, 220, 70);

      // Glitter fringe
      ctx.fillStyle = COLOURS.neonYellow;
      for (let dot = -100; dot <= 100; dot += 14) {
        ctx.beginPath();
        ctx.arc(dot, -38, 3, 0, Math.PI * 2);
        ctx.arc(dot, 38, 3, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = '#0f0524';
      ctx.font = '900 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(slogan, 0, 0);
      ctx.restore();
    }

    // Frantic Security Guard chasing in background
    if (!cashed && !crashed) {
      const guardX = 140 + Math.sin(view.elapsed * 0.01) * 30;
      const guardY = 360 + Math.abs(Math.sin(view.elapsed * 0.015)) * -14;
      // Guard suit
      ctx.fillStyle = '#101428';
      ctx.fillRect(guardX - 16, guardY - 50, 32, 45);
      // Yellow security tie
      ctx.fillStyle = COLOURS.neonYellow;
      ctx.fillRect(guardX - 3, guardY - 44, 6, 26);
      // Head with earpiece
      ctx.fillStyle = '#ffcfab';
      ctx.beginPath();
      ctx.arc(guardX, guardY - 62, 14, 0, Math.PI * 2);
      ctx.fill();
      // Guard Cap
      ctx.fillStyle = '#080a14';
      ctx.beginPath();
      ctx.ellipse(guardX + 4, guardY - 72, 16, 7, 0.2, 0, Math.PI * 2);
      ctx.fill();
      // Backstage pass waving
      ctx.fillStyle = '#ff0055';
      ctx.fillRect(guardX + 16, guardY - 70 + Math.sin(view.elapsed * 0.02) * 12, 14, 18);
    }

    // Protagonist: K-Pop Idol
    const runCycle = view.elapsed * 0.018 * (1 + tension * 0.8);
    const legSwing = Math.sin(runCycle);
    const idolX = cashed ? 440 : 420;
    const idolBaseY = 380;
    const idolBounce = running ? Math.abs(Math.sin(runCycle)) * 14 : 0;

    if (cashed) {
      // CASHOUT ESCAPE: Luxury Sprinter VIP Golf Cart
      const cartX = 420;
      const cartY = 350;

      // Cart body
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(cartX - 140, cartY - 70, 280, 95, [16, 24, 6, 6]);
      ctx.fill();
      ctx.strokeStyle = COLOURS.gold;
      ctx.lineWidth = 4;
      ctx.stroke();

      // Tinted privacy windows
      ctx.fillStyle = '#19142b';
      ctx.beginPath();
      ctx.roundRect(cartX - 125, cartY - 60, 250, 48, 8);
      ctx.fill();

      // VIP Gold Emblem & LED trim
      ctx.fillStyle = COLOURS.gold;
      ctx.font = '800 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('VIP IDOL EXPRESS ★ ICED BOBA LOUNGE', cartX, cartY + 12);

      // Idol peeking through window with iced drink and peace sign
      ctx.fillStyle = '#ffe0cb';
      ctx.beginPath();
      ctx.arc(cartX - 30, cartY - 32, 16, 0, Math.PI * 2);
      ctx.fill();
      // Pastel Pink Hair
      ctx.fillStyle = '#ff7bb8';
      ctx.beginPath();
      ctx.arc(cartX - 30, cartY - 40, 18, Math.PI, Math.PI * 2);
      ctx.fill();
      // Cool Sunglasses
      ctx.fillStyle = '#0d0d18';
      ctx.fillRect(cartX - 36, cartY - 36, 16, 6);
      // Peace sign hand ✌️
      ctx.fillStyle = '#ffe0cb';
      ctx.fillRect(cartX - 2, cartY - 42, 4, 14);
      ctx.fillRect(cartX + 5, cartY - 40, 4, 12);
      // Boba cup
      ctx.fillStyle = 'rgba(255, 230, 180, 0.9)';
      ctx.fillRect(cartX + 28, cartY - 42, 14, 20);
      ctx.fillStyle = '#3a2010';
      ctx.fillRect(cartX + 34, cartY - 50, 3, 10); // straw

      // Cart wheels
      ctx.fillStyle = '#121019';
      ctx.beginPath();
      ctx.arc(cartX - 85, cartY + 28, 20, 0, Math.PI * 2);
      ctx.arc(cartX + 85, cartY + 28, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = COLOURS.gold;
      ctx.beginPath();
      ctx.arc(cartX - 85, cartY + 28, 8, 0, Math.PI * 2);
      ctx.arc(cartX + 85, cartY + 28, 8, 0, Math.PI * 2);
      ctx.fill();

    } else if (crashed) {
      // CRASH: Mammoth glitter banner collapse + hairspray sequin cloud
      const fall = Math.min(1, crashAgeS * 3);
      // Fallen idol legs sticking out
      ctx.save();
      ctx.translate(idolX, idolBaseY - 10);
      ctx.rotate(0.3);
      ctx.fillStyle = '#111';
      ctx.fillRect(-20, -10, 14, 30);
      ctx.fillRect(5, -12, 14, 28);
      // Designer glitter boots
      ctx.fillStyle = COLOURS.neonCyan;
      ctx.fillRect(-22, 15, 18, 14);
      ctx.fillRect(3, 13, 18, 14);
      ctx.restore();

      // Giant collapsed 40-foot cardboard cutout slamming down
      ctx.save();
      ctx.translate(idolX + 15, idolBaseY - 35);
      ctx.rotate(-0.15 + (1 - fall) * -0.6);
      ctx.fillStyle = '#ff2a70';
      ctx.fillRect(-170, -60, 340, 110);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 6;
      ctx.strokeRect(-170, -60, 340, 110);
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 24px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('★ SQUAD CAUGHT BY ULTIMATE GLITTER BANNER ★', 0, -10);
      ctx.font = '700 15px system-ui, sans-serif';
      ctx.fillStyle = COLOURS.neonYellow;
      ctx.fillText('HAIRSPRAY OVERLOAD · TOTAL STAMPEDE', 0, 20);
      ctx.restore();

      // Sparkling cloud / hairspray aerosol burst
      const burstR = Math.min(180, crashAgeS * 240);
      const burstAlpha = clamp01(1 - crashAgeS * 0.4);
      if (burstAlpha > 0) {
        ctx.save();
        ctx.globalAlpha = burstAlpha;
        const cloudGrad = ctx.createRadialGradient(idolX, idolBaseY - 50, 10, idolX, idolBaseY - 50, burstR);
        cloudGrad.addColorStop(0, 'rgba(255, 255, 255, 0.9)');
        cloudGrad.addColorStop(0.4, 'rgba(255, 45, 141, 0.6)');
        cloudGrad.addColorStop(0.8, 'rgba(0, 240, 255, 0.4)');
        cloudGrad.addColorStop(1, 'rgba(255, 230, 0, 0)');
        ctx.fillStyle = cloudGrad;
        ctx.beginPath();
        ctx.arc(idolX, idolBaseY - 50, burstR, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

    } else {
      // RUNNING SPRINT: Pop Idol animated character
      const idolY = idolBaseY - idolBounce;

      // Legs
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#18122c';
      // Left leg
      ctx.beginPath();
      ctx.moveTo(idolX - 4, idolY - 32);
      ctx.lineTo(idolX - 4 - legSwing * 24, idolY - 8);
      ctx.lineTo(idolX - 8 - legSwing * 26, idolY + 4);
      ctx.stroke();
      // Right leg
      ctx.beginPath();
      ctx.moveTo(idolX + 6, idolY - 32);
      ctx.lineTo(idolX + 6 + legSwing * 24, idolY - 8);
      ctx.lineTo(idolX + 10 + legSwing * 26, idolY + 4);
      ctx.stroke();

      // Metallic Holographic Crop Jacket
      ctx.fillStyle = COLOURS.neonCyan;
      ctx.beginPath();
      ctx.roundRect(idolX - 16, idolY - 65, 32, 34, 6);
      ctx.fill();
      ctx.fillStyle = COLOURS.neonPink;
      ctx.fillRect(idolX - 12, idolY - 62, 24, 10);

      // Pumping Arms
      ctx.strokeStyle = '#ffe0cb';
      ctx.lineWidth = 7;
      // Front arm
      ctx.beginPath();
      ctx.moveTo(idolX + 8, idolY - 56);
      ctx.lineTo(idolX + 22 + legSwing * 16, idolY - 45 - legSwing * 10);
      ctx.stroke();
      // Back arm
      ctx.beginPath();
      ctx.moveTo(idolX - 8, idolY - 56);
      ctx.lineTo(idolX - 20 - legSwing * 16, idolY - 45 + legSwing * 10);
      ctx.stroke();

      // Head
      ctx.fillStyle = '#ffe0cb';
      ctx.beginPath();
      ctx.arc(idolX + 2, idolY - 78, 15, 0, Math.PI * 2);
      ctx.fill();

      // Flowing Pastel K-Pop Hair (bobbing backwards)
      ctx.fillStyle = '#ff70b3';
      ctx.beginPath();
      ctx.arc(idolX, idolY - 82, 17, Math.PI * 0.7, Math.PI * 2.1);
      ctx.fill();
      // Hair ponytail flowing with sprint wind
      ctx.beginPath();
      ctx.moveTo(idolX - 12, idolY - 84);
      ctx.quadraticCurveTo(idolX - 35 - tension * 20, idolY - 80 + Math.sin(runCycle) * 8, idolX - 45 - tension * 25, idolY - 65);
      ctx.quadraticCurveTo(idolX - 25, idolY - 70, idolX - 12, idolY - 74);
      ctx.fill();

      // Mirrored Sunglasses
      ctx.fillStyle = COLOURS.neonYellow;
      ctx.fillRect(idolX + 2, idolY - 82, 15, 7);

      // Glitter trail behind idol
      for (let p = 0; p < 7; p++) {
        const px = idolX - 25 - p * 16 - (view.elapsed * 0.2) % 20;
        const py = idolY - 20 - (p * 9 + Math.sin(view.elapsed * 0.03 + p) * 16);
        ctx.fillStyle = p % 2 === 0 ? COLOURS.neonCyan : COLOURS.neonPink;
        ctx.beginPath();
        ctx.arc(px, py, 2.5 + (p % 3), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Camera flashes popping on screen
    if (running && Math.random() < 0.18 + tension * 0.3) {
      const fx = Math.random() * 960;
      const fy = 80 + Math.random() * 240;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.beginPath();
      ctx.arc(fx, fy, 16 + Math.random() * 24, 0, Math.PI * 2);
      ctx.fill();
    }

    // Confetti stream if passed 3.00x
    if (view.currentX100 >= 300) {
      for (let c = 0; c < 20; c++) {
        const cx = (c * 50 + view.elapsed * 0.5) % 960;
        const cy = (c * 37 + view.elapsed * 0.35) % 540;
        ctx.fillStyle = c % 3 === 0 ? COLOURS.neonPink : c % 3 === 1 ? COLOURS.neonCyan : COLOURS.gold;
        ctx.fillRect(cx, cy, 7, 5);
      }
    }

    // HUD OVERLAYS
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Game Title & Tagline
    ctx.fillStyle = COLOURS.text;
    ctx.font = '900 38px system-ui, sans-serif';
    ctx.shadowColor = COLOURS.neonPink;
    ctx.shadowBlur = 10;
    ctx.fillText('BANNER BLITZ', 480, 56);
    ctx.shadowBlur = 0;

    ctx.font = '700 14px system-ui, sans-serif';
    ctx.fillStyle = COLOURS.neonCyan;
    ctx.fillText('BACKSTAGE ARENA SPRINT · OUTRUN THE CARD BOARD CRUSH', 480, 88);

    // Multiplier Badge
    const punch = crashed ? (1 - clamp01((crashAgeS - 0.12) / 0.25)) ** 2 : 0;
    const multColor = crashed ? COLOURS.crashed : cashed ? COLOURS.cashedOut : COLOURS.neonPink;
    ctx.fillStyle = multColor;
    ctx.font = `900 ${76 * (1 + 0.18 * punch)}px ui-monospace, monospace`;
    ctx.shadowColor = multColor;
    ctx.shadowBlur = 16;
    ctx.fillText(formatX(view.currentX100), 480, 165);
    ctx.shadowBlur = 0;

    // Milestone / Phase notification banner
    const currentMilestone = running ? MILESTONES[milestoneIndex - 1] : undefined;
    const bannerText = currentMilestone?.[1] ?? PHASE_LABELS[view.phase];
    ctx.fillStyle = 'rgba(17, 10, 36, 0.75)';
    ctx.beginPath();
    ctx.roundRect(140, 436, 680, 38, 19);
    ctx.fill();
    ctx.strokeStyle = '#3b2569';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = COLOURS.neonYellow;
    ctx.font = '700 17px system-ui, sans-serif';
    ctx.fillText(bannerText, 480, 455);

    // Stake line
    const [lineText, lineCol] = stakeLine(view);
    ctx.fillStyle = lineCol;
    ctx.font = '700 16px system-ui, sans-serif';
    ctx.fillText(lineText, 480, 502);

    ctx.restore();
  }

  return { draw };
}
