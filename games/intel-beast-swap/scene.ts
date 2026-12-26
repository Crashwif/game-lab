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

const MILESTONES: [number, string][] = [
  [120, 'Burner phone connects to encrypted dead-drop'],
  [150, 'Suspect in dark aviators slides over briefcase'],
  [200, 'Drive transferred into heavy stainless lockbox'],
  [250, 'Agent whispers secret password into trenchcoat'],
  [300, 'Encrypted folder shows Feastables challenge file'],
  [500, 'Satellite surveillance drones buzz overhead'],
  [1000, 'Operative unzips zipper on 50TB thumb drive'],
  [10000, 'Drive contains 900 hours of circle challenges'],
  [100000, 'Full embassy network buffers 8K thumbnail faces'],
  [1000000, 'Jimmy buys the enemy intelligence ministry'],
];

const COLOURS = {
  bg: '#080c14',
  wall: '#111724',
  asphalt: '#0c101a',
  accent: '#00f0ff',
  beastPink: '#ff0077',
  beastBlue: '#00d4ff',
  gold: '#fbbf24',
  cashGreen: '#34d399',
  crashed: '#f43f5e',
  text: '#f8fafc',
  muted: '#64748b',
};

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const popFont = (weight: number, size: number, pop: number) =>
  `${weight} ${size * (1 + 0.28 * pop * pop)}px system-ui, sans-serif`;

function stakeLine(view: SceneView): [string, string] {
  const crashed = view.phase === 'crashed';
  if (view.cashoutX100 !== null) {
    return [`Briefcase secured at ${formatX(view.cashoutX100)} · Escaped into sewer!`, COLOURS.cashGreen];
  }
  if (view.stake === null) {
    return [crashed ? 'Intel compromised · spectator clear' : 'Spectating dead-drop · no stake placed', COLOURS.muted];
  }
  if (crashed) {
    return [`Laptop triggered! ${credits(view.stake)} lost to the Beast!`, COLOURS.crashed];
  }
  return [`Deal active · ${credits(view.stake)} riding on the drive`, COLOURS.accent];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'phonk', crash: 'slam' });

  let previousPhase: SceneView['phase'] | null = null;
  let previousCashout: number | null = null;
  let previousMilestone = 0;
  let previousSecTick = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, _now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(view.currentX100 / 100) / 3);

    audio.update(view.phase, tension);
    const milestone = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;

    if (previousPhase !== null && running && view.cashoutX100 !== null && previousCashout === null) {
      audio.cashout();
      audio.fx('kaching', 0.9);
      audio.fx('whoosh', 0.7);
    }
    if (crashed && previousPhase !== 'crashed') {
      audio.crash('slam', previousPhase === null || view.crashAge > 1500);
      audio.fx('scream', 0.9);
      audio.fx('siren', 0.7);
    }
    if (running && previousPhase === 'running') {
      if (milestone > previousMilestone) {
        audio.milestone(milestone);
        audio.fx('notify', 0.6);
      }
      const secTick = Math.floor(view.elapsed / 450);
      if (secTick > previousSecTick && view.cashoutX100 === null) {
        audio.fx('tick', 0.3 + 0.5 * tension);
      }
      previousSecTick = secTick;
    }
    previousPhase = view.phase;
    previousCashout = view.cashoutX100;
    previousMilestone = milestone;

    const crashSec = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 18 * clamp01(1 - crashSec / 0.5) ** 2 : 0;
    const strobe = crashed && crashSec < 0.6 ? Math.sin(crashSec * 35) > 0 : false;
    const pop = (x100: number) => (running ? clamp01(1 - Math.log(view.currentX100 / x100) / 0.06) : 0);

    ctx.save();
    // Screen shake
    ctx.translate(shake * Math.sin(crashSec * 80), shake * Math.cos(crashSec * 65));

    // Alleyway backdrop
    ctx.fillStyle = COLOURS.bg;
    ctx.fillRect(0, 0, 960, 540);

    // Brick buildings
    ctx.fillStyle = COLOURS.wall;
    ctx.fillRect(0, 0, 240, 440);
    ctx.fillRect(720, 0, 240, 440);
    ctx.fillStyle = '#0b0f19';
    for (let by = 40; by < 420; by += 35) {
      ctx.fillRect(20, by, 70, 24);
      ctx.fillRect(130, by, 70, 24);
      ctx.fillRect(750, by, 70, 24);
      ctx.fillRect(860, by, 70, 24);
    }

    // Wet ground with reflection
    ctx.fillStyle = COLOURS.asphalt;
    ctx.fillRect(0, 430, 960, 110);
    const puddle = ctx.createLinearGradient(300, 430, 660, 540);
    puddle.addColorStop(0, 'rgba(0, 240, 255, 0.15)');
    puddle.addColorStop(1, 'rgba(255, 0, 119, 0.05)');
    ctx.fillStyle = puddle;
    ctx.fillRect(260, 435, 440, 100);

    // Overhead streetlight cone
    const cone = ctx.createRadialGradient(480, 50, 20, 480, 360, 380);
    cone.addColorStop(0, 'rgba(254, 240, 138, 0.35)');
    cone.addColorStop(0.7, 'rgba(254, 240, 138, 0.04)');
    cone.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(480, 20);
    ctx.lineTo(260, 440);
    ctx.lineTo(700, 440);
    ctx.closePath();
    ctx.fill();

    // Surveillance sedans in the dark perimeter
    const sedanHeadlightAlpha = 0.2 + 0.8 * tension;
    ctx.fillStyle = `rgba(255, 230, 120, ${sedanHeadlightAlpha})`;
    ctx.beginPath();
    ctx.arc(110, 420, 8, 0, Math.PI * 2);
    ctx.arc(160, 420, 8, 0, Math.PI * 2);
    ctx.arc(800, 420, 8, 0, Math.PI * 2);
    ctx.arc(850, 420, 8, 0, Math.PI * 2);
    ctx.fill();

    // Operative & Spy center stage
    const escaped = view.cashoutX100 !== null;
    const centerBob = Math.sin(view.elapsed * 0.008) * (running ? 5 : 0);

    if (escaped) {
      // Protagonist escaped into sewer grate clutching cold hard briefcase!
      ctx.fillStyle = '#04070d';
      ctx.beginPath();
      ctx.ellipse(360, 465, 55, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 4;
      ctx.stroke();

      // Briefcase & thumbs-up from grate
      ctx.fillStyle = '#475569';
      ctx.fillRect(340, 435, 45, 28);
      ctx.fillStyle = COLOURS.gold;
      ctx.fillRect(348, 442, 28, 6);
      ctx.fillStyle = COLOURS.cashGreen;
      ctx.font = '700 24px monospace';
      ctx.fillText('$$$', 362, 425);

      // Thrown 50TB thumb drive flying across screen
      ctx.fillStyle = COLOURS.beastPink;
      ctx.fillRect(520, 350, 28, 14);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(548, 353, 10, 8);
    } else {
      // Trench-coated undercover protagonist (Left)
      ctx.save();
      ctx.translate(350, 360 + centerBob);
      // Coat & collar
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.moveTo(-25, 60);
      ctx.lineTo(-40, 10);
      ctx.lineTo(0, -35);
      ctx.lineTo(40, 10);
      ctx.lineTo(25, 60);
      ctx.closePath();
      ctx.fill();
      // Hat & sunglasses
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-28, -52, 56, 12);
      ctx.fillRect(-18, -70, 36, 20);
      ctx.fillStyle = COLOURS.accent;
      ctx.fillRect(-12, -43, 24, 4);

      // Clutched "TOP SECRET" drive in hand
      ctx.fillStyle = COLOURS.beastBlue;
      ctx.fillRect(20, -5, 24, 12);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(44, -2, 8, 6);
      ctx.restore();

      // Enemy Operative with Tactical Military Laptop (Right)
      ctx.save();
      ctx.translate(580, 360 - centerBob * 0.7);
      // Suit
      ctx.fillStyle = '#090d16';
      ctx.fillRect(-25, -25, 50, 85);
      // Head & dark aviators
      ctx.fillStyle = '#fbcfe8';
      ctx.beginPath();
      ctx.arc(0, -42, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#020617';
      ctx.fillRect(-12, -46, 24, 8);

      // Military steel crate & laptop
      ctx.fillStyle = '#334155';
      ctx.fillRect(-65, 40, 85, 30);
      ctx.fillStyle = crashed ? COLOURS.beastPink : '#0284c7';
      ctx.fillRect(-55, 12, 65, 28);
      ctx.restore();
    }

    // Crashed sequence: Agent boots laptop, Jimmy Beast explodes onto screen!
    if (crashed) {
      if (strobe) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
        ctx.fillRect(0, 0, 960, 540);
      }
      // Tactical flashbang burst
      ctx.save();
      ctx.translate(550, 360);
      const flashRadius = Math.min(300, crashSec * 450);
      const shock = ctx.createRadialGradient(0, 0, 10, 0, 0, flashRadius);
      shock.addColorStop(0, 'rgba(0, 240, 255, 0.85)');
      shock.addColorStop(0.5, 'rgba(255, 0, 119, 0.5)');
      shock.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = shock;
      ctx.beginPath();
      ctx.arc(0, 0, flashRadius, 0, Math.PI * 2);
      ctx.fill();

      // Huge Jimmy screaming face watermark
      ctx.fillStyle = COLOURS.gold;
      ctx.beginPath();
      ctx.arc(0, -50, 52, 0, Math.PI * 2);
      ctx.fill();
      // Glowing shocked eyes & mouth
      ctx.fillStyle = '#020617';
      ctx.beginPath();
      ctx.arc(-18, -60, 10, 0, Math.PI * 2);
      ctx.arc(18, -60, 10, 0, Math.PI * 2);
      ctx.ellipse(0, -32, 22, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-12, -38, 24, 7);

      // Siren text explosion
      ctx.fillStyle = COLOURS.beastPink;
      ctx.font = '900 32px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('"I SURVIVED 100 DAYS IN EMBASSY!"', -40, -125);
      ctx.restore();
    }

    // Data Transfer / Encrypted progress bar (running tension)
    if (running && !escaped) {
      const barW = 340;
      const barH = 12;
      const bx = 480 - barW / 2;
      const by = 300;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.fillRect(bx - 4, by - 4, barW + 8, barH + 8);
      ctx.strokeStyle = COLOURS.accent;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(bx - 4, by - 4, barW + 8, barH + 8);

      const prog = clamp01(tension * 1.2);
      const barGrad = ctx.createLinearGradient(bx, by, bx + barW * prog, by);
      barGrad.addColorStop(0, COLOURS.accent);
      barGrad.addColorStop(1, COLOURS.beastPink);
      ctx.fillStyle = barGrad;
      ctx.fillRect(bx, by, barW * prog, barH);

      ctx.fillStyle = COLOURS.muted;
      ctx.font = '600 13px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`UPLOADING 4K_CHOCOLATE_VAULT.MKV: ${(prog * 100).toFixed(0)}%`, 480, by - 10);
    }

    // HUD: Header & Multiplier
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.fillStyle = COLOURS.text;
    ctx.font = '800 40px system-ui, sans-serif';
    ctx.fillText('INTEL BEAST SWAP', 480, 48);

    ctx.fillStyle = COLOURS.muted;
    ctx.font = '600 15px system-ui, sans-serif';
    ctx.fillText('SELL 4K CHOCOLATE CHALLENGES AS STATE SECRETS', 480, 82);

    // Multiplier readout
    const multColor = crashed ? COLOURS.crashed : escaped ? COLOURS.cashGreen : COLOURS.accent;
    const multPop = pop(view.currentX100);
    ctx.fillStyle = multColor;
    ctx.font = `800 ${88 * (1 + 0.12 * multPop + 0.08 * depth)}px ui-monospace, monospace`;
    ctx.fillText(formatX(view.currentX100), 480, 165);

    // Milestone & status caption
    const passed = running ? MILESTONES[milestone - 1] : undefined;
    const statusText = passed ? passed[1] : escaped ? 'Briefcase Secured! Ghosted through the grid.' : crashed ? 'AGENT PLUGGED IN DRIVE: 4K BEAST FLASHBANG!' : 'Awaiting Foreign Contact...';
    ctx.fillStyle = escaped ? COLOURS.cashGreen : COLOURS.muted;
    ctx.font = popFont(600, 21, pop(passed?.[0] ?? 100));
    ctx.fillText(statusText, 480, 235);

    // Bottom Stake line
    const [line, colour] = stakeLine(view);
    ctx.fillStyle = colour;
    ctx.font = popFont(600, 20, view.cashoutX100 !== null ? pop(view.cashoutX100) : 0);
    ctx.fillText(line, 480, 508);

    ctx.restore();
  }

  return { draw };
}
