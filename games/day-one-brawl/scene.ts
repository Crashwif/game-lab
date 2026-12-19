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
  [120, 'First microscopic paw slap lands on the nose'],
  [150, 'Wobbly legs shake as stance switches to southpaw'],
  [200, 'Spit bubble pops from a furious counter-punch'],
  [250, 'Tiny mouse referee starts counting ten seconds'],
  [300, 'Flurry of baby jabs shakes the incubator glass'],
  [500, 'Corner man arrives with warm milk hydration sip'],
  [1000, 'Both newborns trade synchronized flying hooks'],
  [10000, 'Golden championship pacifier drops into the ring'],
  [100000, 'Arena flashbulbs blind the nursery attendants'],
  [1000000, 'Instant hall of fame induction before eyes open'],
];

const COLOURS = {
  bgTop: '#101726',
  bgBottom: '#070b14',
  glassEdge: '#38bdf8',
  glassFill: 'rgba(56, 189, 248, 0.06)',
  tray: '#1e293b',
  ringRopeRed: '#f43f5e',
  ringRopeBlue: '#0ea5e9',
  champBlue: '#38bdf8',
  champRed: '#fb7185',
  mitt: '#ec4899',
  text: '#f8fafc',
  gold: '#fbbf24',
  muted: '#94a3b8',
  crashed: '#f87171',
  cashedOut: '#4ade80',
};

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function stakeLine(view: SceneView): [string, string] {
  const crashed = view.phase === 'crashed';
  if (view.cashoutX100 !== null) {
    return [`Swaddled safely at ${formatX(view.cashoutX100)} · Flannel burrito secured!`, COLOURS.cashedOut];
  }
  if (view.stake === null) {
    return [crashed ? 'Nap time enforced · No credits lost' : 'Ringside scout · Watching tiny jabs', COLOURS.muted];
  }
  if (crashed) {
    return [`Mom called lights out · ${credits(view.stake)} lost to timeout`, COLOURS.crashed];
  }
  return [`Brawler sponsored · ${credits(view.stake)} riding on the champ`, COLOURS.gold];
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'chiptune', crash: 'thud' });

  let prevPhase: SceneView['phase'] | null = null;
  let prevCashout: number | null = null;
  let prevMilestone = 0;
  let prevPunchCount = 0;
  const sparks: Spark[] = [];

  function drawCritter(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    dir: number,
    color: string,
    wobble: number,
    punchReach: number,
    isHurt: boolean
  ): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dir, 1);
    ctx.rotate(wobble * 0.15);

    // Jelly legs
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#fbcfe8';
    ctx.beginPath();
    ctx.moveTo(-10, 24);
    ctx.quadraticCurveTo(-15 + Math.sin(wobble * 3) * 6, 36, -8, 44);
    ctx.moveTo(10, 24);
    ctx.quadraticCurveTo(8 - Math.sin(wobble * 3) * 6, 36, 12, 44);
    ctx.stroke();

    // Body (chubby belly)
    const bodyGrad = ctx.createRadialGradient(-4, 4, 4, 0, 8, 30);
    bodyGrad.addColorStop(0, '#fce7f3');
    bodyGrad.addColorStop(1, '#f472b6');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.ellipse(0, 10, 24, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    // Diaper with color belt
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 16, 21, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = color;
    ctx.fillRect(-18, 12, 36, 6);

    // Head
    const headGrad = ctx.createRadialGradient(-4, -18, 6, 0, -14, 26);
    headGrad.addColorStop(0, '#fdf2f8');
    headGrad.addColorStop(1, '#f472b6');
    ctx.fillStyle = headGrad;
    ctx.beginPath();
    ctx.arc(0, -14, 24, 0, Math.PI * 2);
    ctx.fill();

    // Ears
    ctx.fillStyle = '#fda4af';
    ctx.beginPath();
    ctx.arc(-18, -32, 10, 0, Math.PI * 2);
    ctx.arc(14, -32, 10, 0, Math.PI * 2);
    ctx.fill();

    // Cute face / eyes
    ctx.fillStyle = '#0f172a';
    if (isHurt) {
      // Squinting > <
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#0f172a';
      ctx.beginPath();
      ctx.moveTo(4, -18);
      ctx.lineTo(12, -14);
      ctx.lineTo(4, -10);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(8, -14, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(9, -16, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Rosy cheek & button nose
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.arc(2, -10, 3, 0, Math.PI * 2);
    ctx.fill();

    // Oversized taped boxing paw (front)
    const fistX = 14 + punchReach * 42;
    const fistY = -4 + Math.sin(wobble * 2) * 8;
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(fistX, fistY, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Tape wraps across paw
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(fistX - 10, fistY - 3);
    ctx.lineTo(fistX + 10, fistY - 3);
    ctx.moveTo(fistX - 9, fistY + 4);
    ctx.lineTo(fistX + 9, fistY + 4);
    ctx.stroke();

    // Rear paw
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.arc(-6 - punchReach * 10, 0, 10, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, _now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(view.currentX100 / 100) / 3);
    audio.update(view.phase, tension);

    const milestoneIdx = MILESTONES.filter(([x]) => view.currentX100 >= x).length;

    // Punch rhythm frequency escalates with tension
    const punchFreq = 3 + tension * 9;
    const punchCycle = (view.elapsed / 1000) * punchFreq;
    const punchCount = Math.floor(punchCycle);

    if (running && punchCount > prevPunchCount) {
      if (view.cashoutX100 === null) {
        audio.fx('punch', 0.25 + 0.5 * tension);
      }
      // Add collision sparks in the middle
      const sparkX = 480 + (Math.random() - 0.5) * 40;
      const sparkY = 320 + (Math.random() - 0.5) * 30;
      for (let s = 0; s < 4; s++) {
        sparks.push({
          x: sparkX,
          y: sparkY,
          vx: (Math.random() - 0.5) * 160,
          vy: -60 - Math.random() * 80,
          life: 1,
          color: Math.random() > 0.5 ? '#facc15' : '#38bdf8',
        });
      }
    }
    prevPunchCount = punchCount;

    if (prevPhase !== null && running && view.cashoutX100 !== null && prevCashout === null) {
      audio.cashout();
      audio.fx('cheer', 0.8);
    }
    if (crashed && prevPhase !== 'crashed') {
      audio.crash('thud', prevPhase === null || view.crashAge > 1500);
      audio.fx('scream', 0.4);
    }
    if (running && prevPhase === 'running' && milestoneIdx > prevMilestone) {
      audio.milestone(milestoneIdx);
      if (milestoneIdx >= 4) audio.fx('bell', 0.6);
    }
    prevPhase = view.phase;
    prevCashout = view.cashoutX100;
    prevMilestone = milestoneIdx;

    const crashAgeSec = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 18 * clamp01(1 - crashAgeSec / 0.5) ** 2 : (tension * 2 * Math.sin(view.elapsed * 0.05));

    ctx.save();
    // Ambient background
    const bgGrad = ctx.createLinearGradient(0, 0, 0, 540);
    bgGrad.addColorStop(0, COLOURS.bgTop);
    bgGrad.addColorStop(1, COLOURS.bgBottom);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 960, 540);

    ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);

    // Warm heat lamp glow from ceiling
    const lampPulse = 0.7 + 0.3 * Math.sin(view.elapsed * 0.004);
    const lampGrad = ctx.createRadialGradient(480, -20, 20, 480, 200, 360);
    lampGrad.addColorStop(0, `rgba(251, 191, 36, ${0.28 * lampPulse})`);
    lampGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = lampGrad;
    ctx.fillRect(0, 0, 960, 460);

    // Incubator Glass Box
    ctx.save();
    ctx.fillStyle = COLOURS.glassFill;
    ctx.strokeStyle = COLOURS.glassEdge;
    ctx.lineWidth = 3;
    ctx.shadowColor = '#0ea5e9';
    ctx.shadowBlur = 12 + 10 * tension;
    ctx.beginPath();
    ctx.roundRect(140, 180, 680, 240, 24);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Incubator tray & base stand
    ctx.fillStyle = COLOURS.tray;
    ctx.beginPath();
    ctx.roundRect(120, 410, 720, 24, 8);
    ctx.fill();

    // Tiny Boxing Ropes inside incubator
    ctx.lineWidth = 4;
    ctx.strokeStyle = COLOURS.ringRopeBlue;
    ctx.beginPath();
    ctx.moveTo(170, 280);
    ctx.lineTo(790, 280);
    ctx.stroke();

    ctx.strokeStyle = COLOURS.ringRopeRed;
    ctx.beginPath();
    ctx.moveTo(170, 340);
    ctx.lineTo(790, 340);
    ctx.stroke();

    // Corner posts (baby bottles / suction cups)
    for (const postX of [170, 790]) {
      ctx.fillStyle = '#64748b';
      ctx.fillRect(postX - 6, 260, 12, 140);
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(postX, 260, 9, 0, Math.PI * 2);
      ctx.fill();
    }

    // Spit bucket & towel corner (left: bottle cap with milk droplet)
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(195, 385, 20, 16);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(205, 385, 8, Math.PI, 0);
    ctx.fill();
    // Tiny towel on right rope
    ctx.fillStyle = '#f43f5e';
    ctx.fillRect(755, 300, 18, 28);

    // Update & draw hit sparks
    for (let i = sparks.length - 1; i >= 0; i--) {
      const sp = sparks[i]!;
      sp.x += sp.vx * 0.016;
      sp.y += sp.vy * 0.016;
      sp.life -= 0.05;
      if (sp.life <= 0) {
        sparks.splice(i, 1);
        continue;
      }
      ctx.fillStyle = sp.color;
      ctx.globalAlpha = sp.life;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 4 * sp.life, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // Critters motion & punching math
    const pPhase = punchCycle * Math.PI;
    const jabL = Math.max(0, Math.sin(pPhase));
    const jabR = Math.max(0, Math.sin(pPhase + Math.PI * 0.8));
    const wobbleL = Math.sin(view.elapsed * 0.008);
    const wobbleR = Math.cos(view.elapsed * 0.009);

    const critterY = 330;
    const critterLX = 410 + (running ? Math.sin(view.elapsed * 0.003) * 15 : 0);
    const critterRX = 550 - (running ? Math.sin(view.elapsed * 0.003) * 15 : 0);

    // If crashed, mom's giant furry paw claps down
    if (crashed) {
      const pawDrop = clamp01(crashAgeSec / 0.25);
      const pawY = -120 + pawDrop * 360;

      // Squashed/dragged critters
      drawCritter(ctx, critterLX - 10, critterY + 25, 1, COLOURS.champBlue, 1.2, 0, true);
      drawCritter(ctx, critterRX + 10, critterY + 25, -1, COLOURS.champRed, -1.2, 0, true);

      // Giant furry mama cat paw
      ctx.save();
      ctx.translate(480, pawY);
      ctx.fillStyle = '#78350f';
      ctx.beginPath();
      ctx.roundRect(-70, -300, 140, 340, 40);
      ctx.fill();
      // Toe beans (pink pads)
      ctx.fillStyle = '#f472b6';
      ctx.beginPath();
      ctx.ellipse(0, 20, 36, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      for (const tox of [-40, -14, 14, 40]) {
        ctx.beginPath();
        ctx.arc(tox, -14, 12, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Milk nap Zzz particles
      ctx.fillStyle = '#93c5fd';
      ctx.font = '700 28px monospace';
      ctx.fillText('Zzz...', 480 + Math.sin(crashAgeSec * 3) * 30, critterY - 40 - crashAgeSec * 30);
    } else if (view.cashoutX100 !== null) {
      // Cashed out: Oven mitt drops in & scoops champion into a warm swaddle burrito
      const mittProgress = clamp01(view.elapsed * 0.002);
      const mittY = 120 + mittProgress * 170;

      // Left champ wrapped in swaddle burrito
      ctx.save();
      ctx.translate(critterLX, mittY + 30);
      // Flannel burrito
      ctx.fillStyle = '#fdba74';
      ctx.beginPath();
      ctx.ellipse(0, 0, 36, 48, 0.2, 0, Math.PI * 2);
      ctx.fill();
      // Golden pacifier
      ctx.fillStyle = COLOURS.gold;
      ctx.beginPath();
      ctx.arc(10, -15, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Velvet oven mitt holding them
      ctx.fillStyle = COLOURS.mitt;
      ctx.beginPath();
      ctx.roundRect(critterLX - 45, mittY - 60, 90, 110, 24);
      ctx.fill();

      // Right critter looks confused
      drawCritter(ctx, critterRX + 20, critterY, -1, COLOURS.champRed, wobbleR, 0, false);
    } else {
      // Normal fight mode
      drawCritter(ctx, critterLX, critterY, 1, COLOURS.champBlue, wobbleL, jabL, jabR > 0.7);
      drawCritter(ctx, critterRX, critterY, -1, COLOURS.champRed, wobbleR, jabR, jabL > 0.7);
    }

    // Glass reflection glare line
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(180, 195);
    ctx.lineTo(340, 195);
    ctx.stroke();

    // Arena Flashbulbs on high multiplier
    if (depth > 0.5 && Math.random() < 0.15) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.fillRect(0, 0, 960, 540);
    }

    // HUD Header & Info
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.font = '800 28px system-ui, sans-serif';
    ctx.fillStyle = COLOURS.gold;
    ctx.shadowColor = 'rgba(251, 191, 36, 0.6)';
    ctx.shadowBlur = 10;
    ctx.fillText('DAY ONE BRAWL', 480, 36);
    ctx.shadowBlur = 0;

    ctx.font = '600 14px monospace';
    ctx.fillStyle = COLOURS.muted;
    ctx.fillText('NEONATAL TITLE BOUT · GLOVED UP AT BIRTH', 480, 64);

    // Multiplier read-out
    const multColor = crashed ? COLOURS.crashed : view.cashoutX100 !== null ? COLOURS.cashedOut : '#38bdf8';
    ctx.fillStyle = multColor;
    ctx.font = `900 ${72 + tension * 16}px ui-monospace, monospace`;
    ctx.shadowColor = multColor;
    ctx.shadowBlur = 16;
    ctx.fillText(formatX(view.currentX100), 480, 130);
    ctx.shadowBlur = 0;

    // Milestone Caption Box
    const currentMilestone = MILESTONES[milestoneIdx - 1];
    const statusText = crashed
      ? 'CRASHED · PARENTAL TIMEOUT ENFORCED'
      : running
      ? (currentMilestone ? currentMilestone[1] : 'Fighters touching taped paws...')
      : 'BRAWLERS IN THE INCUBATOR WARMING UP';

    ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
    ctx.beginPath();
    ctx.roundRect(140, 452, 680, 36, 18);
    ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
    ctx.stroke();

    ctx.fillStyle = COLOURS.text;
    ctx.font = '600 16px system-ui, sans-serif';
    ctx.fillText(statusText, 480, 470);

    // Stake / Cashout line
    const [lineText, lineColor] = stakeLine(view);
    ctx.fillStyle = lineColor;
    ctx.font = '700 17px system-ui, sans-serif';
    ctx.fillText(lineText, 480, 510);

    ctx.restore();
  }

  return { draw };
}
