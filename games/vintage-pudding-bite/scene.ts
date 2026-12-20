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
  [120, 'Dusty cellophane wrapper peeled back'],
  [150, 'Uncle sniffs the 52-year-old brandy crust'],
  [200, 'Silver dessert fork bends against the cake'],
  [250, 'First bite chewed slowly in dead silence'],
  [300, 'Cousin claims it tastes like old library books'],
  [500, "Grandma's recipe ghost appears in the steam"],
  [1000, 'Four generations sweat through their sweaters'],
  [10000, 'Digestive rumblings register on seismic scales'],
  [100000, 'Antique sugar crystals glow radioactive green'],
  [1000000, 'Immune system achieves timeless immortality'],
];

const COLOURS = {
  bgTop: '#1e140d',
  bgBottom: '#2d1808',
  wallpaperPinstripe: '#3e2410',
  wood: '#44220d',
  tablecloth: '#ede4d3',
  puddingBase: '#2a1708',
  puddingGlaze: '#5a2e0a',
  brandyFlame: '#56c8ff',
  radioMold: '#44e044',
  silver: '#d6dfe8',
  text: '#fff6e5',
  muted: '#c7b299',
  accent: '#ffbf42',
  crashed: '#ff4c58',
  cashedOut: '#6beaa3',
};

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function stakeLine(view: SceneView): [text: string, colour: string] {
  const crashed = view.phase === 'crashed';
  if (view.cashoutX100 !== null) {
    return [`Discreetly spat into napkin at ${formatX(view.cashoutX100)} · Sip fresh tea!`, COLOURS.cashedOut];
  }
  if (view.stake === null) {
    return [crashed ? 'Pudding detonated · You skipped the bite' : 'Waiting for a forkful · No credits staked', COLOURS.muted];
  }
  if (crashed) {
    return [`Grandma's 1974 recipe claimed your ${credits(view.stake)}`, COLOURS.crashed];
  }
  return [`Digging in with ${credits(view.stake)} at risk`, COLOURS.accent];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'chiptune', crash: 'shatter' });
  let prevPhase: SceneView['phase'] | null = null;
  let prevCashout: number | null = null;
  let prevMilestone = 0;
  let forkClangTimer = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, _now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(view.currentX100 / 100) / 3);

    audio.update(view.phase, tension);

    const milestoneIndex = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;
    if (prevPhase !== null && running && view.cashoutX100 !== null && prevCashout === null) {
      audio.cashout();
      audio.fx('glug', 0.8);
    }
    if (crashed && prevPhase !== 'crashed') {
      audio.crash('shatter', prevPhase === null || view.crashAge > 1500);
      audio.fx('scream', 0.9);
    }
    if (running && prevPhase === 'running') {
      if (milestoneIndex > prevMilestone) {
        audio.milestone(milestoneIndex);
        audio.fx(milestoneIndex >= 3 ? 'clang' : 'creak', 0.7);
      }
      forkClangTimer += 16;
      if (forkClangTimer > 900 - tension * 500 && view.cashoutX100 === null) {
        forkClangTimer = 0;
        audio.fx(tension > 0.5 ? 'clang' : 'tick', 0.3 + 0.4 * tension);
      }
    }

    prevPhase = view.phase;
    prevCashout = view.cashoutX100;
    prevMilestone = milestoneIndex;

    const crashSec = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 18 * clamp01(1 - crashSec / 0.7) : running ? (tension * 3.5 + depth * 2) * Math.sin(view.elapsed * 0.035) : 0;

    ctx.save();
    ctx.translate(shake * Math.sin(crashSec * 60 + view.elapsed * 0.05), shake * Math.cos(crashSec * 45 + view.elapsed * 0.04));

    // 1970s retro dining room background
    const bgGrad = ctx.createLinearGradient(0, 0, 0, 540);
    bgGrad.addColorStop(0, COLOURS.bgTop);
    bgGrad.addColorStop(1, COLOURS.bgBottom);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 960, 540);

    // Wallpaper stripes
    ctx.fillStyle = COLOURS.wallpaperPinstripe;
    for (let x = 0; x < 960; x += 48) {
      ctx.fillRect(x, 0, 18, 380);
    }

    // Vintage portrait frame on the left (Grandma 1974)
    ctx.fillStyle = '#6e4718';
    ctx.fillRect(52, 60, 96, 126);
    ctx.fillStyle = '#e8d4a7';
    ctx.fillRect(58, 66, 84, 114);
    ctx.fillStyle = '#614126';
    ctx.beginPath();
    ctx.arc(100, 108, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(82, 134, 36, 32);
    ctx.fillStyle = '#9b2226';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('RECIPE 1974', 100, 172);

    // "RESTROOM" hallway door sign on the right
    ctx.fillStyle = '#3a2012';
    ctx.fillRect(810, 80, 110, 200);
    ctx.fillStyle = crashed ? '#ff4c58' : '#e29b3a';
    ctx.fillRect(825, 96, 80, 28);
    ctx.fillStyle = '#1e140d';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BATHROOM ▶', 865, 114);

    // Dining table with tablecloth
    ctx.fillStyle = COLOURS.wood;
    ctx.fillRect(60, 360, 840, 180);
    ctx.fillStyle = COLOURS.tablecloth;
    ctx.beginPath();
    ctx.ellipse(480, 370, 360, 80, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d8cbaf';
    ctx.beginPath();
    ctx.ellipse(480, 370, 330, 68, 0, 0, Math.PI * 2);
    ctx.fill();

    // Silver dessert pedestal platter
    ctx.fillStyle = '#7a8591';
    ctx.fillRect(450, 345, 60, 35);
    ctx.fillStyle = COLOURS.silver;
    ctx.beginPath();
    ctx.ellipse(480, 346, 140, 24, 0, 0, Math.PI * 2);
    ctx.fill();

    // The Petrified 1974 Christmas Pudding
    const pudY = 328;
    const vibration = running ? Math.sin(view.elapsed * 0.05) * (tension * 2.5) : 0;
    const cakeRadius = 78;

    if (!crashed || crashSec < 0.25) {
      ctx.save();
      ctx.translate(480 + vibration, pudY);

      // Shadow
      ctx.fillStyle = 'rgba(20, 10, 5, 0.45)';
      ctx.beginPath();
      ctx.ellipse(0, 14, cakeRadius + 8, 18, 0, 0, Math.PI * 2);
      ctx.fill();

      // Rock-hard pudding dome
      const pudGrad = ctx.createRadialGradient(-20, -30, 10, 0, 0, cakeRadius);
      pudGrad.addColorStop(0, COLOURS.puddingGlaze);
      pudGrad.addColorStop(1, COLOURS.puddingBase);
      ctx.fillStyle = pudGrad;
      ctx.beginPath();
      ctx.arc(0, 0, cakeRadius, Math.PI, 0, false);
      ctx.lineTo(cakeRadius, 10);
      ctx.quadraticCurveTo(0, 24, -cakeRadius, 10);
      ctx.closePath();
      ctx.fill();

      // Fossilized brandy crust & fruit bits
      ctx.fillStyle = '#150903';
      for (let i = -50; i <= 50; i += 22) {
        ctx.beginPath();
        ctx.arc(i + Math.sin(i * 3) * 6, -10 + Math.cos(i * 5) * 20, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Iridescent mold crystals / radioactive sugar
      const moldAlpha = Math.min(1, tension * 1.4);
      if (moldAlpha > 0.05) {
        ctx.fillStyle = COLOURS.radioMold;
        ctx.shadowColor = '#00ff66';
        ctx.shadowBlur = 12 * tension;
        for (let j = 0; j < 7; j++) {
          const mx = Math.cos(j * 1.1) * 45;
          const my = -20 + Math.sin(j * 1.5) * 35;
          ctx.beginPath();
          ctx.arc(mx, my, 3 + tension * 2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.shadowBlur = 0;
      }

      // Hard white icing & wilting holly berries
      ctx.fillStyle = '#fff4db';
      ctx.beginPath();
      ctx.ellipse(0, -cakeRadius + 6, 26, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#9e1920';
      ctx.beginPath();
      ctx.arc(-5, -cakeRadius + 2, 5, 0, Math.PI * 2);
      ctx.arc(4, -cakeRadius + 4, 5, 0, Math.PI * 2);
      ctx.fill();

      // Steam hissing from petrified crust
      if (running) {
        const steamT = (view.elapsed * 0.003) % 1;
        ctx.strokeStyle = tension > 0.6 ? 'rgba(80, 240, 100, 0.45)' : 'rgba(230, 220, 200, 0.4)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(10, -cakeRadius);
        ctx.quadraticCurveTo(24 + Math.sin(view.elapsed * 0.01) * 14, -cakeRadius - 30 * steamT, 12, -cakeRadius - 60);
        ctx.stroke();
      }

      ctx.restore();

      // Bending silver fork wedged into the pudding
      ctx.save();
      ctx.translate(415, 290);
      const bend = Math.min(35, tension * 32);
      ctx.rotate((-28 + bend * 0.5) * (Math.PI / 180));
      ctx.fillStyle = COLOURS.silver;
      ctx.fillRect(0, 0, 9, 72);
      // Prongs bent
      ctx.fillRect(-6, -14, 5, 18);
      ctx.fillRect(2, -16, 5, 20);
      ctx.fillRect(10, -14, 5, 18);
      ctx.restore();
    }

    // Uncle sweating nervously at table (Bottom Left)
    ctx.save();
    ctx.translate(220, 390);
    // Sweater
    ctx.fillStyle = '#8f3319';
    ctx.beginPath();
    ctx.ellipse(0, 45, 52, 40, 0, 0, Math.PI * 2);
    ctx.fill();
    // Head
    ctx.fillStyle = '#f2be9b';
    ctx.beginPath();
    ctx.arc(0, 0, 30, 0, Math.PI * 2);
    ctx.fill();
    // Balding hair
    ctx.fillStyle = '#655043';
    ctx.beginPath();
    ctx.arc(-26, -4, 10, 0, Math.PI * 2);
    ctx.arc(26, -4, 10, 0, Math.PI * 2);
    ctx.fill();
    // Wide panicked eyes
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(-10, -2, 7, 0, Math.PI * 2);
    ctx.arc(10, -2, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#111';
    ctx.beginPath();
    ctx.arc(-10 + (tension > 0.4 ? Math.sin(view.elapsed * 0.03) * 2 : 0), -2, 3, 0, Math.PI * 2);
    ctx.arc(10 + (tension > 0.4 ? Math.sin(view.elapsed * 0.03) * 2 : 0), -2, 3, 0, Math.PI * 2);
    ctx.fill();
    // Mouth grimacing
    ctx.strokeStyle = '#612a1f';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    if (crashed) {
      ctx.arc(0, 14, 9, 0, Math.PI);
    } else {
      ctx.moveTo(-12, 12 + Math.sin(view.elapsed * 0.04) * tension * 2);
      ctx.lineTo(12, 12 - Math.sin(view.elapsed * 0.04) * tension * 2);
    }
    ctx.stroke();
    // Sweat drops
    if (running && tension > 0.2) {
      ctx.fillStyle = '#62c2f4';
      const sweatDropY = -12 + ((view.elapsed * 0.05) % 25);
      ctx.beginPath();
      ctx.arc(24, sweatDropY, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Comical Digestive Rumbling Seismic Gauge (Top Right)
    ctx.save();
    ctx.translate(680, 50);
    ctx.fillStyle = 'rgba(30, 20, 10, 0.85)';
    ctx.strokeStyle = '#5a3b22';
    ctx.lineWidth = 2;
    ctx.fillRect(0, 0, 240, 52);
    ctx.strokeRect(0, 0, 240, 52);

    ctx.fillStyle = '#ffcca0';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('DIGESTIVE SEISMOGRAPH', 10, 16);

    // Rumbling meter bar
    ctx.fillStyle = '#221106';
    ctx.fillRect(10, 24, 220, 18);
    const meterFill = crashed ? 1 : tension;
    const barGrad = ctx.createLinearGradient(10, 0, 230, 0);
    barGrad.addColorStop(0, '#56b849');
    barGrad.addColorStop(0.6, '#f3b328');
    barGrad.addColorStop(1, '#ff3542');
    ctx.fillStyle = barGrad;
    ctx.fillRect(10, 24, 220 * meterFill, 18);
    ctx.restore();

    // CRASHED STATE: Explosion of vintage mold, noxious gas, sprinting relatives
    if (crashed) {
      const burstAge = clamp01(crashSec / 1.2);
      ctx.save();
      // Noxious green gas cloud overlay
      ctx.fillStyle = `rgba(74, 180, 40, ${0.45 * (1 - burstAge * 0.7)})`;
      ctx.beginPath();
      ctx.arc(480, pudY, 120 + burstAge * 280, 0, Math.PI * 2);
      ctx.fill();

      // Splattering petrified chunks
      for (let k = 0; k < 18; k++) {
        const angle = (k / 18) * Math.PI * 2;
        const dist = 70 + crashSec * 420 * (0.6 + (k % 4) * 0.2);
        const px = 480 + Math.cos(angle) * dist;
        const py = pudY + Math.sin(angle) * dist * 0.7 + (crashSec * crashSec * 160);
        ctx.fillStyle = k % 2 === 0 ? COLOURS.puddingBase : '#358c22';
        ctx.beginPath();
        ctx.arc(px, py, 6 + (k % 5), 0, Math.PI * 2);
        ctx.fill();
      }

      // Sprinting relatives silhouette towards bathroom
      ctx.fillStyle = '#1c0f08';
      const runnerX = 760 + Math.min(60, crashSec * 150);
      ctx.beginPath();
      ctx.arc(runnerX, 230, 14, 0, Math.PI * 2);
      ctx.fillRect(runnerX - 8, 244, 16, 32);
      ctx.fill();

      // Crash headline banner
      ctx.fillStyle = 'rgba(180, 20, 20, 0.88)';
      ctx.fillRect(180, 200, 600, 52);
      ctx.strokeStyle = '#ff9999';
      ctx.lineWidth = 2;
      ctx.strokeRect(180, 200, 600, 52);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 22px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('PORCELAIN DESTRUCTION! NOXIOUS GREEN FUMES!', 480, 234);
      ctx.restore();
    }

    // CASHOUT STATE: Napkin & Tea Celebration Overlay
    if (view.cashoutX100 !== null) {
      ctx.save();
      ctx.fillStyle = 'rgba(15, 35, 20, 0.75)';
      ctx.fillRect(200, 186, 560, 56);
      ctx.strokeStyle = COLOURS.cashedOut;
      ctx.lineWidth = 2;
      ctx.strokeRect(200, 186, 560, 56);

      // Embroidered napkin graphic
      ctx.fillStyle = '#f8f4ec';
      ctx.beginPath();
      ctx.moveTo(220, 200);
      ctx.lineTo(250, 195);
      ctx.lineTo(245, 228);
      ctx.lineTo(215, 222);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#aa3333';
      ctx.font = 'italic bold 12px serif';
      ctx.fillText('1974', 228, 216);

      ctx.fillStyle = COLOURS.cashedOut;
      ctx.font = 'bold 20px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SPAT SAFELY INTO EMBROIDERED NAPKIN! CUP OF TEA SECURED!', 500, 221);
      ctx.restore();
    }

    // HUD & Multipliers
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Game Title & Subtitle
    ctx.fillStyle = COLOURS.text;
    ctx.font = '900 36px system-ui, sans-serif';
    ctx.shadowColor = 'rgba(0,0,0,0.8)';
    ctx.shadowBlur = 6;
    ctx.fillText('VINTAGE PUDDING BITE', 480, 36);
    ctx.shadowBlur = 0;

    // Huge multiplier readout
    const multiplierColor = crashed ? COLOURS.crashed : view.cashoutX100 !== null ? COLOURS.cashedOut : COLOURS.accent;
    ctx.fillStyle = multiplierColor;
    ctx.font = `900 ${running ? 76 + tension * 8 : 72}px monospace`;
    ctx.fillText(formatX(view.currentX100), 480, 114);

    // Current milestone caption
    const currentMilestone = MILESTONES.slice().reverse().find(([x]) => view.currentX100 >= x);
    const captionText = running
      ? (currentMilestone ? currentMilestone[1] : 'Fork hovering... smelling the 1974 glaze')
      : crashed
      ? 'Antique food poisoning strikes all generations'
      : 'Grandma’s 52-year-old centerpiece awaits';

    ctx.fillStyle = crashed ? '#ff9999' : COLOURS.muted;
    ctx.font = '600 20px system-ui, sans-serif';
    ctx.fillText(captionText, 480, 158);

    // Stake line
    const [line, colour] = stakeLine(view);
    ctx.fillStyle = colour;
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText(line, 480, 502);

    ctx.restore();
  }

  return { draw };
}
