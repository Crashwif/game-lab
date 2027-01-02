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
  [120, 'First gentle sip hits stubborn tapioca block'],
  [150, 'Suction increases; cheeks hollow noticeably'],
  [200, 'Paper straw bends 15 degrees from heavy force'],
  [250, 'Jumbo pearl elongates like squishy bullet'],
  [300, 'Plastic drink lid bows downward under vacuum'],
  [500, 'Nearby customers pause to watch heroic suction'],
  [1000, 'Sound barrier groans inside narrow straw tube'],
  [10000, 'Negative pressure rivals deep ocean research tank'],
  [100000, 'Pearl begins quantum tunneling up the plastic'],
  [1000000, 'Straw becomes supermassive tapioca particle gun'],
];

const COLOURS = {
  bgTop: '#1b1322',
  bgBottom: '#2d1838',
  teaMilk: '#e8c99b',
  brownSugar: '#54260d',
  pearl: '#1f1311',
  pearlHighlight: '#4a332d',
  cupRim: '#ffffff',
  strawColor1: '#ff4d8d',
  strawColor2: '#ffd43f',
  skinBase: '#ffdfc4',
  skinBlush: '#ff5468',
  hair: '#36244f',
  accent: '#ffd43f',
  crashed: '#ff3d5a',
  cashedOut: '#4be3a3',
  text: '#ffffff',
  muted: '#b8a9c9',
};

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function stakeLine(view: SceneView): [string, string] {
  const crashed = view.phase === 'crashed';
  if (view.cashoutX100 !== null) {
    return [`POPPED & SIPPIN' AT ${formatX(view.cashoutX100)} · Boba saved!`, COLOURS.cashedOut];
  }
  if (view.stake === null) {
    return [crashed ? 'Cup crushed · Spectating' : 'Watching the straw hold on', COLOURS.muted];
  }
  if (crashed) {
    return [`${credits(view.stake)} covered in milk tea`, COLOURS.crashed];
  }
  return [`${credits(view.stake)} riding on the suction`, COLOURS.accent];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'eurodance', crash: 'splash' });

  let previousPhase: SceneView['phase'] | null = null;
  let previousCashout: number | null = null;
  let previousMilestone = 0;
  let lastBubbleTime = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, _now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(view.currentX100 / 100) / 4);

    audio.update(view.phase, tension);
    const milestoneIdx = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;

    if (previousPhase !== null && running && view.cashoutX100 !== null && previousCashout === null) {
      audio.cashout();
      audio.fx('pop', 0.9);
      audio.fx('glug', 0.7);
    }
    if (crashed && previousPhase !== 'crashed') {
      audio.crash('splash', previousPhase === null || view.crashAge > 1500);
      audio.fx('shatter', 0.8);
    }
    if (running && previousPhase === 'running') {
      if (milestoneIdx > previousMilestone) audio.milestone(milestoneIdx);
      if (view.elapsed - lastBubbleTime > Math.max(160, 650 - tension * 450)) {
        audio.fx('bubble', 0.3 + 0.6 * tension);
        lastBubbleTime = view.elapsed;
      }
    }

    previousPhase = view.phase;
    previousCashout = view.cashoutX100;
    previousMilestone = milestoneIdx;

    const crashAgeSec = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed
      ? 18 * clamp01(1 - crashAgeSec / 0.6) ** 2
      : running
        ? (0.8 + 3.5 * tension) * Math.sin(view.elapsed * 0.04)
        : 0;

    ctx.save();
    ctx.clearRect(0, 0, 960, 540);

    // Shake offset
    const shakeX = shake * Math.sin(view.elapsed * 0.12);
    const shakeY = shake * Math.cos(view.elapsed * 0.15);
    ctx.translate(shakeX, shakeY);

    // Background: Warm Neon Boba Shop
    const bgGrad = ctx.createLinearGradient(0, 0, 0, 540);
    bgGrad.addColorStop(0, COLOURS.bgTop);
    bgGrad.addColorStop(1, COLOURS.bgBottom);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 960, 540);

    // Café wall lights & decor
    ctx.strokeStyle = 'rgba(255, 77, 141, 0.15)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 960; i += 80) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 540);
      ctx.stroke();
    }

    // Neon Boba Sign
    ctx.fillStyle = 'rgba(255, 212, 63, 0.08)';
    ctx.beginPath();
    ctx.arc(480, 150, 180, 0, Math.PI * 2);
    ctx.fill();

    // Tabletop
    const tableGrad = ctx.createLinearGradient(0, 420, 0, 540);
    tableGrad.addColorStop(0, '#3a1f42');
    tableGrad.addColorStop(1, '#1b0e20');
    ctx.fillStyle = tableGrad;
    ctx.fillRect(0, 420, 960, 120);
    ctx.fillStyle = '#ff71a2';
    ctx.fillRect(0, 418, 960, 3);

    // Center coordinates for Boba Cup & Character
    const cupX = 390;
    const cupY = 320;
    const teenX = 640;
    const teenY = 280;

    // Cup deformation under vacuum
    const implode = crashed ? Math.min(1, crashAgeSec * 3.5) : 0;
    const suckIn = running ? tension * 26 : (view.cashoutX100 !== null ? 0 : 4);
    const cupW = 110 * (1 - implode * 0.7) - suckIn * 0.8;
    const cupH = 170 * (1 - implode * 0.6);

    // Draw Boba Cup (transparent plastic with milk tea)
    ctx.save();
    ctx.translate(cupX, cupY);

    if (!crashed || crashAgeSec < 0.8) {
      const alpha = crashed ? Math.max(0, 1 - crashAgeSec * 1.5) : 1;
      ctx.globalAlpha = alpha;

      // Tea Liquid
      ctx.fillStyle = COLOURS.teaMilk;
      ctx.beginPath();
      ctx.moveTo(-cupW * 0.42, 60);
      ctx.bezierCurveTo(-cupW * 0.45 + suckIn, 20, -cupW * 0.48 + suckIn, -40, -cupW * 0.5, -60);
      ctx.lineTo(cupW * 0.5, -60);
      ctx.bezierCurveTo(cupW * 0.48 - suckIn, -40, cupW * 0.45 - suckIn, 20, cupW * 0.42, 60);
      ctx.closePath();
      ctx.fill();

      // Brown sugar dripping syrup trails
      ctx.fillStyle = COLOURS.brownSugar;
      for (let s = -3; s <= 3; s++) {
        const sx = s * 14;
        const dripLen = 45 + Math.sin(s * 1.7 + view.elapsed * 0.003) * 15;
        ctx.beginPath();
        ctx.arc(sx, -55 + dripLen, 7, 0, Math.PI);
        ctx.lineTo(sx - 4, -60);
        ctx.lineTo(sx + 4, -60);
        ctx.closePath();
        ctx.fill();
      }

      // Bottom tapioca pearls
      for (let p = 0; p < 8; p++) {
        const px = -35 + p * 10;
        const py = 50 + (p % 2) * 8;
        ctx.fillStyle = COLOURS.pearl;
        ctx.beginPath();
        ctx.arc(px, py, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = COLOURS.pearlHighlight;
        ctx.beginPath();
        ctx.arc(px - 3, py - 3, 3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Cup Plastic Wall & Outline
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-cupW * 0.5, -cupH * 0.5);
      ctx.bezierCurveTo(-cupW * 0.45 + suckIn, -cupH * 0.2, -cupW * 0.42 + suckIn, cupH * 0.2, -cupW * 0.42, cupH * 0.5);
      ctx.lineTo(cupW * 0.42, cupH * 0.5);
      ctx.bezierCurveTo(cupW * 0.42 - suckIn, cupH * 0.2, cupW * 0.45 - suckIn, -cupH * 0.2, cupW * 0.5, -cupH * 0.5);
      ctx.closePath();
      ctx.stroke();

      // Domed Plastic Lid
      const lidSag = running ? tension * 12 : 0;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(0, -cupH * 0.5 + lidSag, cupW * 0.54, 16, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // The Paper Straw (connecting cup to teenager's mouth)
    const mouthX = teenX - 70;
    const mouthY = teenY + 22;
    const strawBend = running ? 15 + tension * 32 : 12;

    ctx.save();
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.strokeStyle = COLOURS.strawColor1;
    ctx.beginPath();
    ctx.moveTo(cupX + 8, cupY + 30);
    ctx.bezierCurveTo(cupX + 15, cupY - 70, mouthX - 35, mouthY + strawBend, mouthX, mouthY);
    ctx.stroke();

    // Straw stripes
    ctx.setLineDash([12, 12]);
    ctx.strokeStyle = COLOURS.strawColor2;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // The Clogged Mega Pearl in Straw
    if (!crashed) {
      const pearlProgress = view.cashoutX100 !== null
        ? 0.98
        : 0.25 + 0.55 * clamp01(view.currentX100 / 1000);
      const pearlX = (cupX + 12) * (1 - pearlProgress) + (mouthX - 10) * pearlProgress;
      const pearlY = (cupY - 20) * (1 - pearlProgress) + mouthY * pearlProgress;
      const stretch = 1 + tension * 1.5;

      ctx.save();
      ctx.translate(pearlX, pearlY);
      ctx.rotate(-0.4);
      ctx.fillStyle = '#0f0706';
      ctx.beginPath();
      ctx.ellipse(0, 0, 10 * stretch, 9 / stretch, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#593b32';
      ctx.beginPath();
      ctx.arc(-3 * stretch, -2, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Teenager Protagonist (Head, Eyes, Ferocious Suction Cheeks)
    ctx.save();
    ctx.translate(teenX, teenY);

    // Redness/blush from vacuum force
    const blushAmount = running ? tension : (view.cashoutX100 !== null ? 0 : 0.2);
    const skinR = Math.round(255);
    const skinG = Math.round(223 * (1 - blushAmount * 0.6) + 84 * blushAmount);
    const skinB = Math.round(196 * (1 - blushAmount * 0.6) + 104 * blushAmount);
    const currentSkin = `rgb(${skinR},${skinG},${skinB})`;

    // Torso / Stylish Hoodie
    ctx.fillStyle = '#4c2e68';
    ctx.beginPath();
    ctx.ellipse(30, 150, 75, 90, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7a4299';
    ctx.beginPath();
    ctx.ellipse(10, 140, 50, 75, 0, 0, Math.PI * 2);
    ctx.fill();

    // Neck
    ctx.fillStyle = currentSkin;
    ctx.fillRect(-22, 60, 44, 45);

    // Head Base
    ctx.beginPath();
    ctx.ellipse(0, 0, 68, 76, 0, 0, Math.PI * 2);
    ctx.fill();

    // Sucked-in cheek contour
    const cheekSuck = running ? tension * 22 : 0;
    ctx.fillStyle = 'rgba(180, 40, 60, 0.35)';
    ctx.beginPath();
    ctx.ellipse(-38 + cheekSuck, 24, 14, 18, 0.2, 0, Math.PI * 2);
    ctx.fill();

    // Hair (stylish boba fan anime fringe)
    ctx.fillStyle = COLOURS.hair;
    ctx.beginPath();
    ctx.arc(0, -15, 75, Math.PI, 2 * Math.PI);
    ctx.lineTo(76, 10);
    ctx.lineTo(55, 30);
    ctx.lineTo(25, -20);
    ctx.lineTo(0, 15);
    ctx.lineTo(-30, -15);
    ctx.lineTo(-65, 25);
    ctx.lineTo(-76, 0);
    ctx.closePath();
    ctx.fill();

    // Eyes: Bulging outwards with suction tension!
    const eyeBulge = running ? 1 + tension * 0.45 : (view.cashoutX100 !== null ? 0.9 : 1);
    const eyeY = -6;

    // Left eye (closer to straw)
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(-32, eyeY, 18 * eyeBulge, 22 * eyeBulge, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2d1838';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Right eye
    ctx.beginPath();
    ctx.ellipse(14, eyeY, 17 * eyeBulge, 21 * eyeBulge, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (view.cashoutX100 !== null) {
      // Star / happy sparkling eyes!
      ctx.fillStyle = '#ffd43f';
      ctx.font = '28px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('★', -32, eyeY + 9);
      ctx.fillText('★', 14, eyeY + 9);
    } else {
      // Dilated / spiraling pupils
      ctx.fillStyle = '#1a0b1e';
      const pupilJitter = running ? Math.sin(view.elapsed * 0.08) * 2 * tension : 0;
      ctx.beginPath();
      ctx.arc(-34 + pupilJitter, eyeY, 7 + tension * 5, 0, Math.PI * 2);
      ctx.arc(12 + pupilJitter, eyeY, 7 + tension * 5, 0, Math.PI * 2);
      ctx.fill();
      // Highlight dots
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-36, eyeY - 4, 3, 0, Math.PI * 2);
      ctx.arc(10, eyeY - 4, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Mouth / Straw Grip
    ctx.fillStyle = '#a62438';
    ctx.beginPath();
    ctx.ellipse(-65, 22, 10, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Sweat droplets if tension > 0.3
    if (running && tension > 0.3) {
      ctx.fillStyle = '#7de8ff';
      const dropCount = Math.floor(tension * 5);
      for (let d = 0; d < dropCount; d++) {
        const dx = -60 + d * 35;
        const dy = -45 - Math.sin(view.elapsed * 0.01 + d) * 10;
        ctx.beginPath();
        ctx.arc(dx, dy, 4 + d, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // Crash Explosion: Milk Tea Tidal Wave & Splashes
    if (crashed && crashAgeSec < 2.0) {
      const splashProgress = clamp01(crashAgeSec / 1.2);
      ctx.save();
      ctx.fillStyle = COLOURS.brownSugar;
      for (let b = 0; b < 24; b++) {
        const ang = (b / 24) * Math.PI * 2;
        const dist = splashProgress * (220 + (b % 5) * 80);
        const bx = cupX + Math.cos(ang) * dist;
        const by = cupY + Math.sin(ang) * dist * 0.8;
        const rad = (1 - splashProgress) * (14 + (b % 4) * 8);
        ctx.beginPath();
        ctx.arc(bx, by, Math.max(1, rad), 0, Math.PI * 2);
        ctx.fill();
      }

      // Flying Jumbo Pearls
      ctx.fillStyle = COLOURS.pearl;
      for (let p = 0; p < 6; p++) {
        const pang = p * 1.05;
        const pdist = splashProgress * 340;
        const px = cupX + Math.cos(pang) * pdist;
        const py = cupY + Math.sin(pang) * pdist * 0.6;
        ctx.beginPath();
        ctx.arc(px, py, 16 * (1 + splashProgress * 0.8), 0, Math.PI * 2);
        ctx.fill();
      }

      // Splatter text across screen
      ctx.fillStyle = COLOURS.crashed;
      ctx.font = '900 68px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('CUP IMPLODED!', 480, 260);
      ctx.restore();
    }

    // Vacuum Gauge HUD (Comical Suction Pressure Meter)
    ctx.save();
    ctx.translate(140, 310);
    ctx.fillStyle = 'rgba(20, 10, 30, 0.75)';
    ctx.strokeStyle = COLOURS.accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-80, -70, 160, 140, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = COLOURS.muted;
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('LUNG VACUUM', 0, -45);

    const vacKPa = (101.3 * (1 - 100 / Math.max(100, view.currentX100))).toFixed(1);
    ctx.fillStyle = running && tension > 0.7 ? COLOURS.crashed : COLOURS.accent;
    ctx.font = '900 24px ui-monospace, monospace';
    ctx.fillText(`-${vacKPa} kPa`, 0, -15);

    // Pressure bar
    ctx.fillStyle = '#221528';
    ctx.fillRect(-65, 12, 130, 16);
    const barWidth = 130 * tension;
    ctx.fillStyle = tension > 0.8 ? COLOURS.crashed : tension > 0.4 ? COLOURS.strawColor2 : '#4be3a3';
    ctx.fillRect(-65, 12, barWidth, 16);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.strokeRect(-65, 12, 130, 16);

    ctx.fillStyle = COLOURS.text;
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.fillText(tension > 0.8 ? 'CRITICAL FORCE' : tension > 0.4 ? 'HEAVY SUCTION' : 'NORMAL SIP', 0, 48);
    ctx.restore();

    // Top Header & Multiplier Readout
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Game Title
    ctx.fillStyle = COLOURS.accent;
    ctx.font = '800 26px system-ui, sans-serif';
    ctx.fillText('BOBA STRAW CLOG', 480, 36);

    // Giant Multiplier
    const multColor = crashed
      ? COLOURS.crashed
      : view.cashoutX100 !== null
        ? COLOURS.cashedOut
        : COLOURS.text;

    const multScale = running ? 1 + tension * 0.15 + depth * 0.1 : 1;
    ctx.fillStyle = multColor;
    ctx.font = `900 ${Math.round(82 * multScale)}px ui-monospace, monospace`;
    ctx.fillText(formatX(view.currentX100), 480, 110);

    // Milestone / Narrative ticker
    const activeMilestone = running ? MILESTONES[milestoneIdx - 1] : undefined;
    const tickerText = activeMilestone !== undefined
      ? activeMilestone[1]
      : crashed
        ? 'STRAW COLLAPSED · MILK TEA EXPLOSION'
        : view.cashoutX100 !== null
          ? 'PEARL CLEARED! CRISP DELICIOUS SLURP'
          : 'Ready your lungs... tapioca incoming';

    ctx.fillStyle = COLOURS.muted;
    ctx.font = '600 21px system-ui, sans-serif';
    ctx.fillText(tickerText, 480, 172, 860);

    // Footer Stake Line
    const [line, color] = stakeLine(view);
    ctx.fillStyle = color;
    ctx.font = '700 22px system-ui, sans-serif';
    ctx.fillText(line, 480, 495, 880);

    ctx.restore();
  }

  return { draw };
}
