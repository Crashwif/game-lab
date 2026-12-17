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
  modernBg1: '#121624',
  modernBg2: '#1f293d',
  retroSky1: '#58a5f8',
  retroSky2: '#ff9ecb',
  woodBrown: '#c68642',
  woodDark: '#8b5a2b',
  woodLight: '#e4b574',
  chugBlue: '#00e5ff',
  shieldBlue: '#2aa9ff',
  healthGreen: '#32e06c',
  accent: '#ffe144',
  text: '#ffffff',
  muted: '#a8bcd6',
  crashed: '#ff4d6d',
  cashedOut: '#4bf49f',
  launcherBg: '#1e212b',
};

const PHASE_LABELS: Record<SceneView['phase'], string> = {
  waiting: 'Connecting to 2020 Fan Server...',
  betting: 'Lobby ready · Place bet to drop',
  running: 'Downgrading shaders · Cranking 90s',
  crashed: 'ADMIN OVERRIDE DETECTED',
};

const MILESTONES: [x100: number, caption: string][] = [
  [120, 'Tactical sprint disabled; basic jog restored'],
  [150, 'Ray-traced puddles revert to flat pastel blue tiles'],
  [200, 'Original Chapter 2 pump shotgun sound reverberates'],
  [250, 'Fan server population surges past official lobbies'],
  [300, 'Mantle animations deleted for pure jumping chaos'],
  [500, 'Old school loot chest glow warms the pixelated map'],
  [1000, 'Pro streamers publicly uninstall modern retail client'],
  [10000, 'Every 4K texture converted to glorious 720p crust'],
  [100000, 'Time machine lobby locks infinite 2020 quarantine loop'],
  [1000000, 'The entire internet runs on a single legacy game map'],
];

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const popFont = (weight: number, size: number, pop: number) =>
  `${weight} ${Math.round(size * (1 + 0.3 * pop * pop))}px system-ui, sans-serif`;

function stakeLine(view: SceneView): [text: string, colour: string] {
  const crashed = view.phase === 'crashed';
  if (view.cashoutX100 !== null) {
    return [`Umbrella deployed at ${formatX(view.cashoutX100)} · 2020 Nostalgia preserved!`, COLOURS.cashedOut];
  }
  if (view.stake === null) {
    return [crashed ? 'Spectating launcher force-patch · 0 credits lost' : 'Spectating bootleg lobby · no stake', COLOURS.muted];
  }
  if (crashed) return [`Forced 120GB patch ate your ${credits(view.stake)}`, COLOURS.crashed];
  return [`In Legacy Match · ${credits(view.stake)} riding on the 90s`, COLOURS.accent];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'chiptune', crash: 'slam' });

  let prevPhase: SceneView['phase'] | null = null;
  let prevCashout: number | null = null;
  let prevMilestone = 0;
  let crankStep = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, _now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(Math.max(1, view.currentX100 / 100)) / 3);

    audio.update(view.phase, tension);
    const milestoneCount = MILESTONES.filter(([x]) => view.currentX100 >= x).length;

    // Ramping cadence (cranking 90s)
    const rampCycleTime = Math.max(220, 520 - tension * 260);
    const currentCrank = Math.floor(view.elapsed / rampCycleTime);

    if (prevPhase !== null && running && view.cashoutX100 !== null && prevCashout === null) {
      audio.cashout();
      audio.fx('whoosh', 0.8);
      audio.fx('glug', 0.9);
    }
    if (crashed && prevPhase !== 'crashed') {
      audio.crash('slam', prevPhase === null || view.crashAge > 1500);
      audio.fx('siren', 0.85);
    }
    if (running && prevPhase === 'running') {
      if (milestoneCount > prevMilestone) {
        audio.milestone(milestoneCount);
        audio.fx('cheer', 0.6);
      }
      if (currentCrank > crankStep && view.cashoutX100 === null) {
        audio.fx('thud', 0.35 + 0.3 * tension);
      }
    }

    prevPhase = view.phase;
    prevCashout = view.cashoutX100;
    prevMilestone = milestoneCount;
    crankStep = currentCrank;

    const crashSec = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 14 * clamp01(1 - crashSec / 0.5) ** 2 : 0;
    const pop = (x100: number) => (running ? clamp01(1 - Math.log(view.currentX100 / x100) / 0.05) : 0);

    ctx.save();
    ctx.translate(shake * Math.sin(crashSec * 60), shake * Math.cos(crashSec * 45));

    // 1. SKY & WORLD: Blends from gritty Modern Dark to Bright Pastel 2020 Sky
    const retroMix = clamp01(tension * 1.3);
    const skyGrad = ctx.createLinearGradient(0, 0, 0, 440);
    if (retroMix > 0.05) {
      skyGrad.addColorStop(0, retroMix > 0.6 ? COLOURS.retroSky1 : COLOURS.modernBg1);
      skyGrad.addColorStop(1, retroMix > 0.6 ? COLOURS.retroSky2 : COLOURS.modernBg2);
    } else {
      skyGrad.addColorStop(0, COLOURS.modernBg1);
      skyGrad.addColorStop(1, COLOURS.modernBg2);
    }
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, 960, 540);

    // Downgrade CRT scanlines / pixel mesh
    ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
    for (let y = 0; y < 540; y += 4) {
      ctx.fillRect(0, y, 960, 1.5);
    }

    // Distant 2020 Cartoon Hills & Pine Trees
    ctx.fillStyle = retroMix > 0.5 ? '#57bb64' : '#22382e';
    ctx.beginPath();
    ctx.moveTo(0, 480);
    ctx.bezierCurveTo(240, 390, 420, 470, 680, 400);
    ctx.bezierCurveTo(800, 360, 900, 410, 960, 430);
    ctx.lineTo(960, 540);
    ctx.lineTo(0, 540);
    ctx.fill();

    // Stylized low-poly trees
    const treeColor = retroMix > 0.5 ? '#2d7a3a' : '#14291c';
    for (let i = 0; i < 7; i++) {
      const tx = 60 + i * 140;
      const ty = 400 + Math.sin(i * 1.7) * 20;
      ctx.fillStyle = '#4a3018';
      ctx.fillRect(tx + 11, ty + 18, 6, 18);
      ctx.fillStyle = treeColor;
      ctx.beginPath();
      ctx.moveTo(tx + 14, ty - 15);
      ctx.lineTo(tx - 4, ty + 20);
      ctx.lineTo(tx + 32, ty + 20);
      ctx.closePath();
      ctx.fill();
    }

    // 2. CRANKING WOODEN 90s RAMPS
    const cycleFrac = (view.elapsed % rampCycleTime) / rampCycleTime;
    const baseRampY = 460;
    const rampX = 480;

    // Draw previous ramps stacked below
    for (let r = 0; r < 4; r++) {
      const roff = (r + 1) * 38;
      const rx = rampX - 110 + r * 14;
      const ry = baseRampY + roff - (cycleFrac * 36);
      if (ry > 530) continue;
      ctx.fillStyle = COLOURS.woodDark;
      ctx.fillRect(rx, ry, 190, 14);
      ctx.fillStyle = COLOURS.woodBrown;
      ctx.fillRect(rx + 4, ry + 2, 182, 10);
      // Crossbeams
      ctx.strokeStyle = '#5a3418';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(rx + 10, ry + 2);
      ctx.lineTo(rx + 90, ry + 12);
      ctx.lineTo(rx + 170, ry + 2);
      ctx.stroke();
    }

    // Active Wooden 90 Ramp & Wall
    const curRampY = baseRampY - cycleFrac * 36;
    ctx.save();
    ctx.translate(rampX - 100, curRampY);
    // Vertical wall behind
    ctx.fillStyle = COLOURS.woodDark;
    ctx.fillRect(-20, -50, 20, 60);
    ctx.fillStyle = COLOURS.woodBrown;
    ctx.fillRect(-18, -48, 16, 56);

    // Slanted ramp
    ctx.fillStyle = COLOURS.woodLight;
    ctx.beginPath();
    ctx.moveTo(0, 10);
    ctx.lineTo(180, -32);
    ctx.lineTo(190, -22);
    ctx.lineTo(10, 20);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = COLOURS.woodDark;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Wood grid slats
    for (let s = 25; s < 170; s += 28) {
      ctx.strokeStyle = COLOURS.woodDark;
      ctx.beginPath();
      ctx.moveTo(s, 10 - s * 0.23);
      ctx.lineTo(s + 8, 18 - s * 0.23);
      ctx.stroke();
    }
    ctx.restore();

    // 3. AVATAR (Default retro skin cranking 90s or cashed-out / crashed)
    const avatarX = 460;
    const avatarY = curRampY - 38;
    const cashed = view.cashoutX100 !== null;

    ctx.save();
    if (cashed) {
      // CASHOUT ESCAPE: Gliding on Nostalgic Umbrella with Chug Jug
      const floatY = Math.max(160, avatarY - (view.elapsed * 0.08) % 240);
      ctx.translate(avatarX, floatY);

      // Umbrella Canopy
      ctx.fillStyle = '#3a86ff';
      ctx.beginPath();
      ctx.arc(0, -60, 46, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.stroke();
      // Umbrella spokes & shaft
      ctx.strokeStyle = '#222';
      ctx.beginPath();
      ctx.moveTo(0, -60);
      ctx.lineTo(0, -20);
      ctx.stroke();

      // Avatar dangling holding umbrella
      ctx.fillStyle = '#ffcc80'; // head
      ctx.beginPath();
      ctx.arc(0, -10, 11, 0, Math.PI * 2);
      ctx.fill();
      // Body
      ctx.fillStyle = '#4361ee';
      ctx.fillRect(-8, 2, 16, 22);

      // Chug Jug in other hand
      ctx.fillStyle = COLOURS.chugBlue;
      ctx.fillRect(10, 6, 12, 16);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(12, 4, 8, 3);
      ctx.font = '700 9px sans-serif';
      ctx.fillText('+100', 32, 14);

      // Sparkles
      ctx.fillStyle = COLOURS.accent;
      ctx.font = '700 13px sans-serif';
      ctx.fillText('✨ #1 NOSTALGIA VICTORY ✨', 0, -78);
    } else if (crashed) {
      // CRASH STATE: Crushed by official launcher alert
      ctx.translate(avatarX, baseRampY - 10);
      ctx.fillStyle = '#e63946';
      // Fallen avatar
      ctx.fillRect(-22, -10, 44, 12);
      ctx.fillStyle = '#ffcc80';
      ctx.beginPath();
      ctx.arc(24, -4, 8, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // CRANKING ACTIVE JOG
      const bob = Math.sin(view.elapsed * 0.02) * 5;
      ctx.translate(avatarX, avatarY + bob);

      // Yellow retro helmet / bandana
      ctx.fillStyle = '#f4a261'; // skin
      ctx.beginPath();
      ctx.arc(0, -18, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e76f51'; // retro bandana
      ctx.fillRect(-12, -24, 24, 7);

      // Torso & tactical vest
      ctx.fillStyle = '#264653';
      ctx.fillRect(-10, -6, 20, 24);
      ctx.fillStyle = '#2a9d8f';
      ctx.fillRect(-7, -4, 14, 16);

      // Legs jumping
      const legSpread = Math.sin(view.elapsed * 0.025) * 10;
      ctx.fillStyle = '#1d3557';
      ctx.fillRect(-9, 18, 7, 18 + legSpread);
      ctx.fillRect(2, 18, 7, 18 - legSpread);

      // Blue pencil / Blueprint crank paper in hand
      ctx.fillStyle = '#00b4d8';
      ctx.fillRect(11, -8, 10, 14);
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1;
      ctx.strokeRect(11, -8, 10, 14);
    }
    ctx.restore();

    // 4. CRASH DIALOG: "MANDATORY 120GB MODERN UPDATE"
    if (crashed) {
      const boxW = 540;
      const boxH = 250;
      const bx = 480 - boxW / 2;
      const by = 270 - boxH / 2;

      ctx.fillStyle = 'rgba(10, 14, 23, 0.92)';
      ctx.fillRect(bx, by, boxW, boxH);
      ctx.strokeStyle = COLOURS.crashed;
      ctx.lineWidth = 3;
      ctx.strokeRect(bx, by, boxW, boxH);

      // Header bar
      ctx.fillStyle = COLOURS.crashed;
      ctx.fillRect(bx, by, boxW, 36);
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 16px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('⚠️ OFFICIAL CLIENT OVERRIDE: MANDATORY UPDATE', bx + 16, by + 23);

      // Content
      ctx.fillStyle = '#ffffff';
      ctx.font = '600 18px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('120 GB Ray-Tracing HD Shaders Enforcing...', 480, by + 82);

      ctx.font = '400 14px monospace';
      ctx.fillStyle = COLOURS.muted;
      ctx.fillText('Server admins terminated bootleg legacy lobby. Deleting 2020 build.', 480, by + 112);

      // Progress bar at 0.4%
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(bx + 40, by + 140, boxW - 80, 26);
      ctx.fillStyle = COLOURS.crashed;
      const fakeProg = clamp01(crashSec * 0.05);
      ctx.fillRect(bx + 42, by + 142, (boxW - 84) * (0.01 + fakeProg), 22);

      ctx.fillStyle = '#ffffff';
      ctx.font = '700 12px monospace';
      ctx.fillText(`0.8% (Estimated time: 48 Hours 12 Mins)`, 480, by + 158);

      ctx.fillStyle = '#ff8fa3';
      ctx.font = '600 14px sans-serif';
      ctx.fillText('Status: Tactical Sprint and Bloom Physics Reinstalled.', 480, by + 208);
    }

    // 5. HUD & TOP DISPLAY
    ctx.textAlign = 'center';

    // Title & Downgrade stats
    ctx.fillStyle = COLOURS.text;
    ctx.font = '700 24px system-ui, sans-serif';
    ctx.fillText('NOSTALGIA PATCH', 480, 36);

    ctx.fillStyle = retroMix > 0.4 ? '#103554' : COLOURS.muted;
    ctx.font = '600 13px monospace';
    const lobbyPlayers = Math.min(999999, Math.floor(84 + tension * 999120));
    ctx.fillText(`BUILD: v2020.12.0 · BOOTLEG PLAYERS: ${lobbyPlayers.toLocaleString()} · RTX: OFF`, 480, 58);

    // Multiplier Display
    const multY = 130;
    const multColour = crashed ? COLOURS.crashed : cashed ? COLOURS.cashedOut : COLOURS.accent;
    const punch = crashed ? (1 - clamp01((crashSec - 0.12) / 0.25)) ** 2 : 0;
    ctx.fillStyle = multColour;
    ctx.font = `800 ${Math.round(84 * (1 + 0.22 * punch))}px ui-monospace, monospace`;
    ctx.fillText(formatX(view.currentX100), 480, multY);

    // Retro Health & Shield Bars (Bottom Left)
    const hudX = 36;
    const hudY = 470;
    // Shield
    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.fillRect(hudX, hudY, 160, 16);
    ctx.fillStyle = COLOURS.shieldBlue;
    ctx.fillRect(hudX + 2, hudY + 2, 156 * clamp01(0.3 + 0.7 * tension), 12);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 11px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('SHIELD 100', hudX + 6, hudY + 12);

    // Health
    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.fillRect(hudX, hudY + 22, 160, 16);
    ctx.fillStyle = COLOURS.healthGreen;
    ctx.fillRect(hudX + 2, hudY + 24, 156 * (crashed ? 0 : 1), 12);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(crashed ? 'HP 0' : 'HP 100', hudX + 6, hudY + 34);

    // Graphic crust indicator (Bottom Right)
    ctx.textAlign = 'right';
    ctx.fillStyle = COLOURS.muted;
    ctx.font = '600 12px monospace';
    const crust = depth > 0.5 ? 'CRUST: 720p 4:3 STRETCH' : 'RESOLUTION: 1080p LEGACY';
    ctx.fillText(crust, 924, 492);
    ctx.fillText(`OLD-SCHOOL PHYSICS: ACTIVE`, 924, 510);

    // Milestone Caption or Phase banner
    ctx.textAlign = 'center';
    const activeMilestone = running ? MILESTONES[milestoneCount - 1] : undefined;
    const captionText = activeMilestone ? activeMilestone[1] : PHASE_LABELS[view.phase];
    const popVal = activeMilestone ? pop(activeMilestone[0]) : 0;
    ctx.fillStyle = retroMix > 0.6 && !crashed ? '#0d324d' : '#e6efff';
    ctx.font = popFont(600, 22, popVal);
    ctx.fillText(captionText, 480, 186);

    // Stake line
    const [line, colour] = stakeLine(view);
    ctx.fillStyle = colour;
    ctx.font = popFont(600, 20, view.cashoutX100 !== null ? pop(view.cashoutX100) : 0);
    ctx.fillText(line, 480, 218);

    ctx.restore();
  }

  return { draw };
}
