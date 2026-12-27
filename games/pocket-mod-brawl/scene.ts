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
  bgDark: '#0e111a',
  discordBlurple: '#5865F2',
  discordGreen: '#57F287',
  discordYellow: '#FEE75C',
  discordRed: '#ED4245',
  cardBg: '#1e212f',
  text: '#ffffff',
  muted: '#949ba4',
  glitchCyan: '#00ffee',
  glitchPink: '#ff007f',
};

const MILESTONES: [x100: number, caption: string][] = [
  [120, 'Mod enters tall grass waving VIP role badge'],
  [150, 'Lopunny strikes a confused polygonal pose'],
  [200, 'Mod throws an ultra-orb packed with slop'],
  [250, 'AI prompt glitches add extra bunny ears'],
  [300, 'Mod flexes glowing custom clicky keyboard'],
  [500, 'Frame rate spikes into hyper-surreal 3D slop'],
  [1000, 'Mod enters rage mode, tips fedora furiously'],
  [10000, 'Server room dissolves into an AI void'],
  [100000, 'Lopunny initiates ultimate mega-evolution'],
  [1000000, 'Mod transcends into eternal server godhood'],
];

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function stakeLine(view: SceneView): [text: string, colour: string] {
  const crashed = view.phase === 'crashed';
  if (view.cashoutX100 !== null) {
    return [`BANNED TO SAFETY at ${formatX(view.cashoutX100)} · Tactical Discord Teleport!`, COLOURS.discordGreen];
  }
  if (view.stake === null) {
    return [crashed ? 'Wild Lopunny wiped the server · Spectating' : 'Lurking in General Chat · No credits in battle', COLOURS.muted];
  }
  if (crashed) return [`Catapulted through server rack! Lost ${credits(view.stake)}`, COLOURS.discordRed];
  return [`Moderating with ${credits(view.stake)} riding on the capture!`, COLOURS.discordYellow];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'chiptune', crash: 'slam' });

  let prevPhase: SceneView['phase'] | null = null;
  let prevCashout: number | null = null;
  let prevMilestone = 0;
  let orbThrows = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const cashed = view.cashoutX100 !== null;

    const tension = clamp01(1 - 100 / Math.max(100, view.currentX100));
    const depth = clamp01(Math.log10(Math.max(100, view.currentX100) / 100) / 3);

    audio.update(view.phase, tension);

    const milestoneIndex = MILESTONES.filter(([x]) => view.currentX100 >= x).length;
    if (running && prevPhase === 'running' && milestoneIndex > prevMilestone) {
      audio.milestone(milestoneIndex);
      audio.fx('zap', 0.8);
    }
    if (prevPhase !== null && running && cashed && prevCashout === null) {
      audio.cashout();
      audio.fx('kaching', 0.9);
      audio.fx('door', 0.7);
    }
    if (crashed && prevPhase !== 'crashed') {
      audio.crash('slam', prevPhase === null || view.crashAge > 1200);
      audio.fx('punch', 1.0);
    }

    const currentThrows = Math.floor(view.elapsed / 1100);
    if (running && currentThrows > orbThrows) {
      orbThrows = currentThrows;
      audio.fx('whoosh', 0.5 + 0.4 * tension);
    }

    prevPhase = view.phase;
    prevCashout = view.cashoutX100;
    prevMilestone = milestoneIndex;

    const crashSec = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 18 * clamp01(1 - crashSec / 0.7) ** 2 : (running ? Math.sin(now * 0.03) * (tension * 2.5) : 0);
    const glitchAmount = running ? tension * 12 : 0;

    ctx.save();
    ctx.translate(shake ? (Math.random() - 0.5) * shake : 0, shake ? (Math.random() - 0.5) * shake : 0);

    // Background: Server rack + AI Glitch arena
    const grad = ctx.createLinearGradient(0, 0, 960, 540);
    grad.addColorStop(0, '#0a0d14');
    grad.addColorStop(0.5, '#121829');
    grad.addColorStop(1, '#1b1226');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 960, 540);

    // Server rack lights / tall grass matrix
    ctx.save();
    for (let c = 0; c < 8; c++) {
      const rackX = 40 + c * 125;
      ctx.fillStyle = '#0b0f1a';
      ctx.fillRect(rackX, 80, 70, 320);
      for (let r = 0; r < 7; r++) {
        const ry = 95 + r * 42;
        ctx.fillStyle = '#172033';
        ctx.fillRect(rackX + 6, ry, 58, 28);
        const blink = Math.sin(now * 0.005 + c * 1.5 + r) > 0.1;
        ctx.fillStyle = blink ? (r % 2 === 0 ? COLOURS.glitchCyan : COLOURS.discordGreen) : '#22304d';
        ctx.fillRect(rackX + 12, ry + 10, 8, 8);
        ctx.fillStyle = blink ? COLOURS.discordYellow : '#33202b';
        ctx.fillRect(rackX + 26, ry + 10, 6, 8);
      }
    }
    ctx.restore();

    // AI Prompt hallucinations floating
    if (tension > 0.1) {
      ctx.fillStyle = `rgba(0, 255, 238, ${0.15 + 0.25 * tension})`;
      ctx.font = '600 13px ui-monospace, monospace';
      const promptText = `(masterpiece:1.4), (hyper-detailed lopunny:1.3), glitchy bunny ears, fedora mod, bad_prompt, extra_limbs: ${view.currentX100}`;
      ctx.fillText(promptText, 480 + Math.sin(now * 0.002) * 30, 75);
    }

    // Floor Battle Ring
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(480, 420, 390, 85, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(88, 101, 242, 0.22)';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = crashed ? COLOURS.discordRed : (cashed ? COLOURS.discordGreen : COLOURS.discordBlurple);
    ctx.stroke();

    // Floor grid
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    for (let i = -4; i <= 4; i++) {
      ctx.beginPath();
      ctx.moveTo(480 + i * 85, 340);
      ctx.lineTo(480 + i * 115, 500);
      ctx.stroke();
    }
    ctx.restore();

    // Animated Characters: Protagonist (Mod) on Left, Creature (Glitch Lopunny) on Right
    const modFlight = crashed ? Math.min(260, crashSec * 450) : 0;
    const modAngle = crashed ? crashSec * 8 : (running ? Math.sin(now * 0.007) * 0.08 : 0);
    const modX = (cashed ? 190 : 250) - modFlight;
    const modY = (cashed ? 370 : 360) - (crashed ? Math.sin(Math.min(Math.PI, crashSec * 4)) * 140 : 0);

    // DRAW DISCORD MOD PROTAGONIST
    ctx.save();
    ctx.translate(modX, modY);
    ctx.rotate(modAngle);

    // Mod shadow
    if (!crashed || crashSec > 0.8) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.beginPath();
      ctx.ellipse(0, 38, 55, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Body (stout Discord mod in dark hoodie)
    ctx.fillStyle = '#202225';
    ctx.beginPath();
    ctx.ellipse(0, 5, 42, 46, 0, 0, Math.PI * 2);
    ctx.fill();

    // VIP badge on chest
    ctx.fillStyle = COLOURS.discordYellow;
    ctx.beginPath();
    ctx.arc(-8, -4, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#000';
    ctx.font = 'bold 9px system-ui';
    ctx.fillText('MOD', -17, -1);

    // Head / Beard / Glasses
    ctx.fillStyle = '#f6d3b3';
    ctx.beginPath();
    ctx.arc(0, -38, 24, 0, Math.PI * 2);
    ctx.fill();

    // Neckbeard
    ctx.fillStyle = '#3a2e28';
    ctx.beginPath();
    ctx.arc(0, -32, 25, 0.2, Math.PI - 0.2);
    ctx.fill();

    // Glasses
    ctx.fillStyle = '#111';
    ctx.fillRect(-16, -42, 12, 8);
    ctx.fillRect(4, -42, 12, 8);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1;
    ctx.strokeRect(-16, -42, 12, 8);
    ctx.strokeRect(4, -42, 12, 8);

    // Fedora
    ctx.fillStyle = '#1e1f22';
    ctx.beginPath();
    ctx.ellipse(0, -52, 38, 8, -0.05, 0, Math.PI * 2); // Brim
    ctx.fill();
    ctx.beginPath();
    ctx.rect(-20, -74, 40, 24); // Crown
    ctx.fill();
    ctx.fillStyle = COLOURS.glitchPink; // Fedora band
    ctx.fillRect(-20, -56, 40, 5);

    // Hand throwing Orb or Ban Hammer
    if (cashed) {
      // Wielding Ban Hammer
      ctx.fillStyle = '#cfd3da';
      ctx.fillRect(25, -50, 10, 55); // handle
      ctx.fillStyle = COLOURS.discordRed;
      ctx.fillRect(15, -70, 30, 24); // mallet head
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 11px system-ui';
      ctx.fillText('BAN', 18, -54);
    } else {
      // Glowing Custom Capture Orb
      const orbBob = Math.sin(now * 0.01) * 6;
      ctx.fillStyle = COLOURS.discordBlurple;
      ctx.beginPath();
      ctx.arc(42, -10 + orbBob, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(42, -10 + orbBob, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // DRAW CREATURE (GLITCH LOPUNNY / ANIME ARTIFACT MONSTER)
    const monsterX = 670;
    const monsterY = 330;
    const bounce = Math.sin(now * 0.008) * (8 + tension * 16);
    const kickPose = crashed && crashSec < 0.6;

    ctx.save();
    ctx.translate(monsterX, monsterY + bounce);

    // Creature shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 75 - bounce, 50, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    // Extra AI Prompt ears glitching
    const earCount = 2 + (tension > 0.4 ? 2 : 0) + (depth > 0.6 ? 2 : 0);
    ctx.fillStyle = '#b38258';
    for (let e = 0; e < earCount; e++) {
      const angle = -0.5 + (e / Math.max(1, earCount - 1)) * 1.0 + (e % 2 === 0 ? Math.sin(now * 0.01 + e) * 0.2 : 0);
      ctx.save();
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.ellipse(-15 + e * 7, -90, 14, 52, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffecb3'; // Fluffy ear fluff
      ctx.beginPath();
      ctx.arc(-15 + e * 7, -130, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Creature Body
    ctx.fillStyle = '#9e6a3d';
    ctx.beginPath();
    ctx.ellipse(0, 10, 32, 48, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cream fluff collar & hips
    ctx.fillStyle = '#ffecb3';
    ctx.beginPath();
    ctx.arc(0, -25, 20, 0, Math.PI * 2);
    ctx.arc(-22, 35, 22, 0, Math.PI * 2);
    ctx.arc(22, 35, 22, 0, Math.PI * 2);
    ctx.fill();

    // Head
    ctx.fillStyle = '#9e6a3d';
    ctx.beginPath();
    ctx.arc(0, -42, 22, 0, Math.PI * 2);
    ctx.fill();

    // Polygonal AI glitch eyes
    ctx.fillStyle = tension > 0.5 ? COLOURS.glitchPink : '#ff3366';
    ctx.beginPath();
    ctx.arc(-8, -45, 6 + (tension * 2), 0, Math.PI * 2);
    ctx.arc(8, -45, 6 + (tension * 2), 0, Math.PI * 2);
    ctx.fill();

    // Legs / Mega Glitch Kick
    ctx.fillStyle = '#7a4e28';
    if (kickPose) {
      // High wild high-kick towards the left!
      ctx.save();
      ctx.rotate(-0.85);
      ctx.fillRect(-150, 0, 130, 28);
      ctx.fillStyle = COLOURS.glitchCyan;
      ctx.beginPath();
      ctx.arc(-150, 14, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else {
      // Normal cute / confused pose
      ctx.fillRect(-22, 45, 14, 38);
      ctx.fillRect(8, 45, 14, 38);
    }

    // Slop Artifact / Glitch overlay
    if (glitchAmount > 2) {
      ctx.fillStyle = 'rgba(255, 0, 127, 0.4)';
      ctx.fillRect(-45, -20, 90, 8);
      ctx.fillStyle = 'rgba(0, 255, 238, 0.4)';
      ctx.fillRect(-35, 15, 80, 7);
    }
    ctx.restore();

    // Flying Orbs during round
    if (running && !cashed) {
      const orbT = (view.elapsed % 1100) / 1100;
      const flyX = 290 + (monsterX - 290) * orbT;
      const flyY = 320 - Math.sin(orbT * Math.PI) * 110;
      ctx.fillStyle = COLOURS.glitchPink;
      ctx.beginPath();
      ctx.arc(flyX, flyY, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(flyX, flyY, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // TOP BANNER / HUD
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Title & Tagline
    ctx.fillStyle = COLOURS.discordBlurple;
    ctx.font = '900 24px system-ui, sans-serif';
    ctx.fillText('POCKET MOD BRAWL', 480, 28);

    // Multiplier Display
    const multColor = crashed ? COLOURS.discordRed : (cashed ? COLOURS.discordGreen : COLOURS.text);
    ctx.fillStyle = multColor;
    ctx.font = '900 78px ui-monospace, monospace';
    ctx.fillText(formatX(view.currentX100), 480, 130);

    // Status / Milestone
    const passedCaption = running ? (MILESTONES[milestoneIndex - 1]?.[1] ?? 'Searching tall grass...') : undefined;
    const statusText = crashed
      ? 'CRASHED! MOD YEETED THROUGH SERVER RACK'
      : (cashed
        ? 'SAFELY TELEPORTED TO #CHILL-VOICE-CHANNEL'
        : (passedCaption ?? (view.phase === 'betting' ? 'Equip Custom Orbs & Fedora' : 'Waiting for encounter...')));

    ctx.font = '700 21px system-ui, sans-serif';
    ctx.fillStyle = crashed ? COLOURS.discordRed : (cashed ? COLOURS.discordGreen : COLOURS.glitchCyan);
    ctx.fillText(statusText, 480, 185);

    // Bottom Stake Info Line
    const [line, colour] = stakeLine(view);
    ctx.fillStyle = '#161922';
    ctx.fillRect(160, 475, 640, 48);
    ctx.strokeStyle = colour;
    ctx.lineWidth = 2;
    ctx.strokeRect(160, 475, 640, 48);

    ctx.fillStyle = colour;
    ctx.font = '700 18px system-ui, sans-serif';
    ctx.fillText(line, 480, 499);

    // Crash or Cashout Special Overlays
    if (crashed) {
      // Crack lines on screen
      ctx.strokeStyle = 'rgba(237, 66, 69, 0.7)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(300, 200);
      ctx.lineTo(440, 280);
      ctx.lineTo(390, 390);
      ctx.moveTo(440, 280);
      ctx.lineTo(590, 310);
      ctx.stroke();
    } else if (cashed) {
      // Green voice portal aura
      ctx.strokeStyle = 'rgba(87, 242, 135, 0.4)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(190, 360, 85 + Math.sin(now * 0.01) * 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = COLOURS.discordGreen;
      ctx.font = 'bold 15px system-ui';
      ctx.fillText('🔊 VC: Mod Sanctuary (Safe)', 190, 255);
    }

    ctx.restore();
  }

  return { draw };
}
