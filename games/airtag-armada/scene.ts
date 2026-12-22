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
  bgDark: '#080d1a',
  seaDark: '#051329',
  seaGlow: '#0a3258',
  hullGrey: '#1e293b',
  hullPlate: '#334155',
  neonLime: '#39ff14',
  neonOrange: '#ff6700',
  stealthCyan: '#00f0ff',
  alertRed: '#ff2a55',
  gold: '#ffd166',
  white: '#f8fafc',
  muted: '#94a3b8',
};

const MILESTONES: [x100: number, caption: string][] = [
  [120, 'Sneak past port security in high-vis vests'],
  [150, 'Slap sticky tape on the gangway hull'],
  [200, 'Stick puck under the deck helicopter skid'],
  [250, "Find My notification flashes 'Nearby'"],
  [300, 'Admirals do tea rounds oblivious to ping'],
  [500, 'Livestream view count spikes to six figures'],
  [1000, 'Tracker pings across three international oceans'],
  [10000, 'Buyer in Beijing wires millions for the link'],
  [100000, 'Navy radar officer mistakes ping for UFO'],
  [1000000, 'Tracked to secret dock and declared internet king'],
];

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function stakeLine(view: SceneView): [string, string] {
  if (view.cashoutX100 !== null) {
    return [`PING FENCED AT ${formatX(view.cashoutX100)} · SPEEDING OFF IN JET DINGHY!`, COLOURS.neonLime];
  }
  if (view.phase === 'crashed') {
    return [view.stake !== null ? `AIRTAG CHIRPED! ${credits(view.stake)} TACKLED INTO HARBOR!` : 'BUZZED! Streamer tackled into dock waters', COLOURS.alertRed];
  }
  if (view.stake === null) return ['WATCHING LIVESTREAM · NO CREDITS AT STAKE', COLOURS.muted];
  return [`STEALTH INVASION ACTIVE · ${credits(view.stake)} ON THE LINE`, COLOURS.stealthCyan];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'synthwave', crash: 'siren' });

  let previousPhase: SceneView['phase'] | null = null;
  let previousCashout: number | null = null;
  let previousMilestone = 0;
  let lastPingBeep = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const cashed = view.cashoutX100 !== null;
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(Math.max(1, view.currentX100 / 100)) / 3);

    audio.update(view.phase, tension);
    const milestoneIdx = MILESTONES.filter(([x]) => view.currentX100 >= x).length;

    if (previousPhase !== null && running && cashed && previousCashout === null) {
      audio.cashout();
      audio.fx('cheer', 0.8);
      audio.fx('camera', 0.7);
    }
    if (crashed && previousPhase !== 'crashed') {
      audio.crash('siren', previousPhase === null || view.crashAge > 1500);
      audio.fx('splash', 0.9);
      audio.fx('whistle', 0.7);
    }
    if (running && previousPhase === 'running') {
      if (milestoneIdx > previousMilestone) {
        audio.milestone(milestoneIdx);
        audio.fx('notify', 0.7);
      }
      if (view.elapsed - lastPingBeep > Math.max(300, 1100 - tension * 800)) {
        lastPingBeep = view.elapsed;
        audio.fx('beep', 0.3 + 0.5 * tension);
      }
    }

    previousPhase = view.phase;
    previousCashout = view.cashoutX100;
    previousMilestone = milestoneIdx;

    const crashAgeSec = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 14 * clamp01(1 - crashAgeSec / 0.6) ** 2 : 0;
    const shakeX = shake * Math.sin(crashAgeSec * 65);
    const shakeY = shake * Math.cos(crashAgeSec * 48);

    ctx.save();
    ctx.translate(shakeX, shakeY);

    // Sky & Harbor Backdrop
    const skyGrad = ctx.createLinearGradient(0, 0, 0, 360);
    skyGrad.addColorStop(0, '#040711');
    skyGrad.addColorStop(0.6, '#0b162c');
    skyGrad.addColorStop(1, '#112240');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, 960, 540);

    // Dockyard searchlights
    const lightAngle1 = Math.sin(now * 0.0012) * 0.55;
    const lightAngle2 = Math.cos(now * 0.0009 + 2) * 0.45;
    ctx.save();
    ctx.globalAlpha = 0.08 + (crashed ? 0.2 : tension * 0.08);
    ctx.fillStyle = crashed ? COLOURS.alertRed : COLOURS.stealthCyan;
    // Searchlight 1
    ctx.beginPath();
    ctx.moveTo(150, 40);
    ctx.lineTo(150 + Math.tan(lightAngle1 - 0.2) * 450, 480);
    ctx.lineTo(150 + Math.tan(lightAngle1 + 0.2) * 450, 480);
    ctx.closePath();
    ctx.fill();
    // Searchlight 2
    ctx.beginPath();
    ctx.moveTo(820, 50);
    ctx.lineTo(820 + Math.tan(lightAngle2 - 0.25) * 450, 480);
    ctx.lineTo(820 + Math.tan(lightAngle2 + 0.25) * 450, 480);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Ocean & water reflections
    const seaGrad = ctx.createLinearGradient(0, 360, 0, 540);
    seaGrad.addColorStop(0, COLOURS.seaGlow);
    seaGrad.addColorStop(0.3, COLOURS.seaDark);
    seaGrad.addColorStop(1, '#020712');
    ctx.fillStyle = seaGrad;
    ctx.fillRect(0, 360, 960, 180);

    // Ocean ripples
    ctx.strokeStyle = crashed ? 'rgba(255, 42, 85, 0.2)' : 'rgba(0, 240, 255, 0.25)';
    ctx.lineWidth = 1.5;
    for (let r = 0; r < 5; r++) {
      const yRow = 380 + r * 28;
      const xOffset = ((now * 0.04 * (r + 1)) % 80) - 40;
      ctx.beginPath();
      for (let px = -40; px < 1000; px += 60) {
        ctx.moveTo(px + xOffset, yRow);
        ctx.lineTo(px + 30 + xOffset, yRow + Math.sin(now * 0.003 + r) * 3);
      }
      ctx.stroke();
    }

    // Stealth Warship Silhouette & Hull
    ctx.fillStyle = COLOURS.hullGrey;
    ctx.beginPath();
    ctx.moveTo(-20, 365);
    ctx.lineTo(180, 365);
    ctx.lineTo(260, 290);
    ctx.lineTo(680, 275);
    ctx.lineTo(860, 220); // Gun deck
    ctx.lineTo(920, 220);
    ctx.lineTo(980, 370);
    ctx.lineTo(-20, 370);
    ctx.closePath();
    ctx.fill();

    // Hull armor plates & camo lines
    ctx.strokeStyle = COLOURS.hullPlate;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(260, 290); ctx.lineTo(340, 365);
    ctx.moveTo(450, 280); ctx.lineTo(510, 365);
    ctx.moveTo(680, 275); ctx.lineTo(760, 365);
    ctx.stroke();

    // Superstructure & Radar Tower
    ctx.fillStyle = '#172033';
    ctx.fillRect(360, 180, 190, 98);
    ctx.fillRect(410, 120, 80, 60);
    // Radar mast
    ctx.strokeStyle = COLOURS.white;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(450, 120); ctx.lineTo(450, 75);
    ctx.moveTo(435, 95); ctx.lineTo(465, 95);
    ctx.stroke();

    // Spinning Radar Antenna
    const radarSpin = (now * 0.005) % (Math.PI * 2);
    ctx.save();
    ctx.translate(450, 75);
    ctx.scale(Math.cos(radarSpin), 1);
    ctx.fillStyle = COLOURS.stealthCyan;
    ctx.beginPath();
    ctx.ellipse(0, 0, 26, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Red warning strobe on warship mast
    const strobe = Math.sin(now * 0.015) > 0.3 || (crashed && Math.sin(now * 0.04) > -0.2);
    if (strobe) {
      ctx.fillStyle = COLOURS.alertRed;
      ctx.beginPath();
      ctx.arc(450, 70, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.25;
      ctx.beginPath();
      ctx.arc(450, 70, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // Swarming Admiral & Guards Patrol
    const guardWalk = Math.sin(now * 0.004) * 45;
    // Deck Guard 1 with Teapot
    ctx.save();
    ctx.translate(560 + guardWalk, 255);
    // Body & hat
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-8, -26, 16, 26);
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.arc(0, -32, 7, 0, Math.PI * 2);
    ctx.fill();
    // Admiral bicorne cap
    ctx.fillStyle = '#1e3a8a';
    ctx.fillRect(-11, -42, 22, 7);
    // Teapot
    ctx.fillStyle = COLOURS.gold;
    ctx.beginPath();
    ctx.arc(10, -18, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = COLOURS.gold;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(14, -18); ctx.lineTo(19, -23); // Spout
    ctx.stroke();
    // Steam
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.beginPath();
    ctx.moveTo(19, -25);
    ctx.lineTo(21 + Math.sin(now * 0.01) * 3, -33);
    ctx.stroke();
    ctx.restore();

    // Placed AirTags with pulsating bluetooth signals
    const tagCount = Math.min(6, 1 + Math.floor(view.currentX100 / 180));
    const tagLocs = [
      { x: 285, y: 310 }, { x: 380, y: 345 }, { x: 620, y: 295 },
      { x: 490, y: 240 }, { x: 740, y: 310 }, { x: 840, y: 245 },
    ];
    for (let i = 0; i < tagCount; i++) {
      const loc = tagLocs[i] ?? { x: 300, y: 300 };
      // AirTag puck
      ctx.fillStyle = COLOURS.white;
      ctx.beginPath();
      ctx.arc(loc.x, loc.y, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.arc(loc.x, loc.y, 4, 0, Math.PI * 2);
      ctx.fill();
      // Double sided tape strip
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.fillRect(loc.x - 8, loc.y - 2, 16, 4);

      // Bluetooth ping concentric rings
      const pingPhase = ((now * 0.002 + i * 0.35) % 1);
      ctx.strokeStyle = crashed ? COLOURS.alertRed : (cashed ? COLOURS.neonLime : COLOURS.stealthCyan);
      ctx.globalAlpha = (1 - pingPhase) * 0.8;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(loc.x, loc.y, 5 + pingPhase * 32, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Protagonist & Escapade States
    if (cashed) {
      // Streamer in Neon Jet-Dinghy speeding to safe international waters
      const boatX = 660 + ((now * 0.25) % 400);
      const boatY = 430 + Math.sin(now * 0.01) * 5;
      // Water wake spray
      ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
      for (let s = 0; s < 6; s++) {
        ctx.beginPath();
        ctx.arc(boatX - 35 - s * 14, boatY + 8 + (s % 2) * 4, 4 + s * 2, 0, Math.PI * 2);
        ctx.fill();
      }
      // Dinghy body
      ctx.fillStyle = COLOURS.neonOrange;
      ctx.beginPath();
      ctx.ellipse(boatX, boatY, 44, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      // Streamer in neon yellow gear
      ctx.fillStyle = COLOURS.neonLime;
      ctx.fillRect(boatX - 12, boatY - 26, 18, 22);
      // Head + phone streaming
      ctx.fillStyle = '#fed7aa';
      ctx.beginPath();
      ctx.arc(boatX - 2, boatY - 32, 8, 0, Math.PI * 2);
      ctx.fill();
      // Holding phone aloft
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(boatX + 10, boatY - 45, 10, 16);
      ctx.fillStyle = COLOURS.neonLime;
      ctx.fillRect(boatX + 11, boatY - 43, 8, 12);
      ctx.font = '700 9px monospace';
      ctx.fillStyle = COLOURS.neonLime;
      ctx.fillText('LIVE', boatX + 15, boatY - 50);
    } else if (crashed) {
      // Crash State: Find My chirp alert triggered! Palace guards & Admirals swarming & tackle!
      const tackleProgress = clamp01(crashAgeSec / 0.5);
      const splashProgress = clamp01((crashAgeSec - 0.2) / 0.8);
      // Giant Loud Speaker Alert
      ctx.save();
      ctx.font = '900 24px system-ui, sans-serif';
      ctx.fillStyle = COLOURS.alertRed;
      ctx.textAlign = 'center';
      const chirpWobble = Math.sin(crashAgeSec * 35) * 6;
      ctx.fillText('🚨 FIND MY BATTERY CHIRP DETECTED! 🚨', 480 + chirpWobble, 165);
      ctx.restore();

      // Streamer getting tackled off gangway into harbor
      const streamX = 220 + tackleProgress * 80;
      const streamY = 320 + tackleProgress * tackleProgress * 110;
      ctx.save();
      ctx.translate(streamX, streamY);
      ctx.rotate(tackleProgress * 2.8);
      // Neon gear flying
      ctx.fillStyle = COLOURS.neonLime;
      ctx.fillRect(-15, -15, 30, 24);
      // Tape roll flying off
      ctx.strokeStyle = COLOURS.neonOrange;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(28, -20, 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Guard tackling
      ctx.save();
      ctx.translate(streamX - 25 * (1 - tackleProgress), streamY - 10);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-12, -20, 24, 28);
      ctx.fillStyle = COLOURS.gold; // Spilled tea splash
      ctx.beginPath();
      ctx.arc(20, -10, 6 + tackleProgress * 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Splash rings in harbor
      if (splashProgress > 0) {
        ctx.strokeStyle = 'rgba(255, 255, 255, ' + (1 - splashProgress) + ')';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(300, 435, splashProgress * 65, splashProgress * 18, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else {
      // Protagonist: Nervous streamer crouched sneaking along the warship catwalk
      const sneakBob = Math.sin(now * 0.008) * 3;
      const sneakX = 230 + Math.sin(view.elapsed * 0.001) * 20;
      const sneakY = 325 + sneakBob;

      // Streamer body (neon waterproof cargo suit)
      ctx.save();
      ctx.translate(sneakX, sneakY);
      // Cargo pants
      ctx.fillStyle = '#064e3b';
      ctx.fillRect(-10, 5, 20, 18);
      // Neon jacket
      ctx.fillStyle = COLOURS.neonLime;
      ctx.fillRect(-12, -16, 24, 22);
      // Head & Go-Pro mount
      ctx.fillStyle = '#fed7aa';
      ctx.beginPath();
      ctx.arc(0, -23, 8, 0, Math.PI * 2);
      ctx.fill();
      // Go-Pro red light
      ctx.fillStyle = COLOURS.alertRed;
      ctx.fillRect(-2, -33, 4, 4);
      // Double sided sticky tape roll in hand
      ctx.strokeStyle = COLOURS.neonOrange;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(15, -4, 7, 0, Math.PI * 2);
      ctx.stroke();
      // Selfie stick with streaming phone
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-6, -10); ctx.lineTo(-24, -30);
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-32, -42, 16, 22);
      ctx.fillStyle = COLOURS.stealthCyan;
      ctx.fillRect(-30, -40, 12, 18);
      // Live viewer bubble
      ctx.fillStyle = COLOURS.alertRed;
      ctx.beginPath();
      ctx.arc(-24, -46, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Top Header & Cyber HUD
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Title badge
    ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
    ctx.beginPath();
    ctx.roundRect(280, 14, 400, 38, 8);
    ctx.fill();
    ctx.strokeStyle = COLOURS.stealthCyan;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.font = '900 20px system-ui, sans-serif';
    ctx.fillStyle = COLOURS.stealthCyan;
    ctx.fillText('📡 AIRTAG ARMADA · BATTLESHIP INVASION', 480, 33);

    // Huge Multiplier Display
    const multColor = crashed ? COLOURS.alertRed : (cashed ? COLOURS.neonLime : COLOURS.white);
    const bounce = running ? (1 + 0.05 * Math.sin(now * 0.008)) : 1;
    ctx.font = `900 ${72 * bounce}px ui-monospace, monospace`;
    ctx.fillStyle = multColor;
    ctx.fillText(formatX(view.currentX100), 480, 110);

    // Live Milestones or Mission Status Pill
    const activeMilestone = running ? MILESTONES[milestoneIdx - 1] : undefined;
    const missionText = activeMilestone ? activeMilestone[1] : (crashed ? 'CRASHED: DETECTED BY FLEET SECURITY' : (running ? 'PLANTING PUCK ON HULL...' : 'WARPING INTO ADMIRALTY PORT...'));

    ctx.fillStyle = 'rgba(2, 6, 23, 0.85)';
    ctx.beginPath();
    ctx.roundRect(140, 446, 680, 36, 18);
    ctx.fill();
    ctx.strokeStyle = crashed ? COLOURS.alertRed : (cashed ? COLOURS.neonLime : 'rgba(0, 240, 255, 0.4)');
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.font = '600 16px system-ui, sans-serif';
    ctx.fillStyle = COLOURS.white;
    ctx.fillText(missionText, 480, 464);

    // Bottom Stake Status
    const [lineText, lineCol] = stakeLine(view);
    ctx.font = '700 18px system-ui, sans-serif';
    ctx.fillStyle = lineCol;
    ctx.fillText(lineText, 480, 506);

    // Live Viewer Counter Widget on Top Right
    const viewers = Math.floor(12500 * Math.pow(Math.max(1, view.currentX100 / 100), 1.8) + (now % 892));
    ctx.fillStyle = 'rgba(15, 23, 42, 0.7)';
    ctx.beginPath();
    ctx.roundRect(750, 14, 190, 32, 6);
    ctx.fill();
    ctx.fillStyle = COLOURS.alertRed;
    ctx.beginPath();
    ctx.arc(766, 30, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.fillStyle = COLOURS.white;
    ctx.textAlign = 'left';
    ctx.fillText(`REC · ${viewers.toLocaleString('en-US')} VIEWERS`, 778, 31);

    ctx.restore();
  }

  return { draw };
}
