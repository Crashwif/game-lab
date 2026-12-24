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
  terminalBg: '#0f172a',
  tileLight: '#1e293b',
  tileDark: '#0f172a',
  tweed: '#78350f',
  tweedVest: '#92400e',
  skin: '#fed7aa',
  mustache: '#f8fafc',
  kioskBody: '#334155',
  kioskScreen: '#0284c7',
  alertYellow: '#f59e0b',
  alertRed: '#ef4444',
  babyPink: '#f472b6',
  babyBlue: '#38bdf8',
  gold: '#fbbf24',
  text: '#f8fafc',
  muted: '#94a3b8',
  cashedOut: '#4ade80',
};

const MILESTONES: [x100: number, caption: string][] = [
  [120, 'Kiosk prompts for guardian signature'],
  [150, 'Boarding pass prints with duckling stamp'],
  [200, 'TSA confiscates his cane as toy bat'],
  [250, 'Gate system adds mandatory booster seat'],
  [300, 'Flight crew offers crayons and juice box'],
  [500, 'Terminal speaker pages unaccompanied baby'],
  [1000, 'Airport daycare locks boarding gate doors'],
  [10000, 'COBOL mainframe insists user is 36 months'],
  [100000, 'FAA automated lockdown for escaped toddler'],
  [1000000, 'Boarding pass prints negative century age'],
];

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function stakeLine(view: SceneView): [text: string, colour: string] {
  const crashed = view.phase === 'crashed';
  if (view.cashoutX100 !== null) {
    return [`Bypassed nursery to First Class Lounge at ${formatX(view.cashoutX100)}!`, COLOURS.cashedOut];
  }
  if (view.stake === null) {
    return [crashed ? 'Pram deployed · spectating' : 'Watching kiosk queue · no credits riding', COLOURS.muted];
  }
  if (crashed) return [`Forced into nursery stroller · lost ${credits(view.stake)}`, COLOURS.alertRed];
  return [`Boarding with ${credits(view.stake)} · Y2K bug ticking`, COLOURS.alertYellow];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'elevator', crash: 'siren' });

  let previousPhase: SceneView['phase'] | null = null;
  let previousCashout: number | null = null;
  let previousMilestone = 0;
  let kioskBeepTimer = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const cashed = view.cashoutX100 !== null;
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(view.currentX100 / 100) / 3);

    audio.update(view.phase, tension);
    const milestone = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;

    if (previousPhase !== null && running && cashed && previousCashout === null) {
      audio.cashout();
      audio.fx('kaching', 0.8);
      audio.fx('cheer', 0.6);
    }
    if (crashed && previousPhase !== 'crashed') {
      audio.crash('siren', previousPhase === null || view.crashAge > 1500);
      audio.fx('squeak', 0.9);
      audio.fx('boom', 0.5);
    }
    if (running && previousPhase === 'running') {
      if (milestone > previousMilestone) {
        audio.milestone(milestone);
        audio.fx('buzz', 0.5);
      }
      if (now - kioskBeepTimer > 800 - tension * 500) {
        kioskBeepTimer = now;
        audio.fx('beep', 0.25 + 0.4 * tension);
      }
    }

    previousPhase = view.phase;
    previousCashout = view.cashoutX100;
    previousMilestone = milestone;

    const crashAgeSec = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 8 * clamp01(1 - crashAgeSec / 0.5) ** 2 : 0;

    ctx.save();
    ctx.translate(shake * Math.sin(crashAgeSec * 60), shake * Math.cos(crashAgeSec * 45));

    // Airport Hall Background
    const bgGrad = ctx.createLinearGradient(0, 0, 0, 540);
    bgGrad.addColorStop(0, '#090d16');
    bgGrad.addColorStop(0.55, '#1e293b');
    bgGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 960, 540);

    // Floor perspective tiles
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.moveTo(0, 380);
    ctx.lineTo(960, 380);
    ctx.lineTo(960, 540);
    ctx.lineTo(0, 540);
    ctx.fill();

    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.5;
    for (let x = -200; x <= 1160; x += 120) {
      ctx.beginPath();
      ctx.moveTo(x, 380);
      ctx.lineTo(x + (x - 480) * 0.8, 540);
      ctx.stroke();
    }
    for (let y = 390; y <= 540; y += 35) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(960, y);
      ctx.stroke();
    }

    // Departure Flight Board overhead
    ctx.fillStyle = '#020617';
    ctx.fillRect(160, 16, 640, 68);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 3;
    ctx.strokeRect(160, 16, 640, 68);

    ctx.fillStyle = COLOURS.gold;
    ctx.font = '700 13px ui-monospace, monospace';
    ctx.textAlign = 'left';
    ctx.fillText('TERMINAL 4 · GATE 1923 · FLIGHT CK-103 TO LONDON VIP', 180, 36);

    const calcBirthYear = running ? 'PARSING: 1923 -> 2023 [AGE: 36 MO]' : 'SYS: READY FOR CHECK-IN';
    const alertColor = tension > 0.6 || crashed ? COLOURS.alertRed : COLOURS.babyPink;
    ctx.fillStyle = alertColor;
    ctx.font = '600 13px ui-monospace, monospace';
    ctx.fillText(crashed ? 'STATUS: TODDLER CONTAINED IN PRAM' : calcBirthYear, 180, 56);

    // Flashing airport security beacons if tension high or crashed
    if (tension > 0.4 || crashed) {
      const beaconAlpha = Math.abs(Math.sin((view.elapsed + view.crashAge) * 0.01));
      ctx.fillStyle = `rgba(239, 68, 68, ${beaconAlpha * (crashed ? 0.35 : 0.15)})`;
      ctx.fillRect(0, 0, 960, 540);
    }

    // Giant multiplier HUD
    const multY = 138;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 68px ui-monospace, monospace';
    ctx.fillStyle = crashed ? COLOURS.alertRed : cashed ? COLOURS.cashedOut : COLOURS.text;
    ctx.shadowColor = crashed ? '#dc2626' : cashed ? '#22c55e' : '#38bdf8';
    ctx.shadowBlur = 18;
    ctx.fillText(formatX(view.currentX100), 480, multY);
    ctx.shadowBlur = 0;

    // Subtitle & Story Milestone
    const passedMilestone = MILESTONES[milestone - 1];
    ctx.font = '600 18px system-ui, sans-serif';
    ctx.fillStyle = cashed ? COLOURS.cashedOut : COLOURS.gold;
    const bannerText = cashed
      ? 'PASSPORT VERIFIED: 103-YEAR-OLD GENTLEMAN CLEARED TO VIP SUITE'
      : passedMilestone ? `ALERT: ${passedMilestone[1].toUpperCase()}` : 'INSERT 1923 PASSPORT INTO OPTICAL READER';
    ctx.fillText(bannerText, 480, 185);

    // Kiosk Station (Left of center: X ~ 360)
    const kioskX = 350;
    const kioskY = 240;
    ctx.fillStyle = COLOURS.kioskBody;
    ctx.beginPath();
    ctx.roundRect(kioskX - 45, kioskY, 90, 150, [12, 12, 0, 0]);
    ctx.fill();

    // Kiosk touch screen
    const screenGlitched = tension > 0.5 && Math.sin(now * 0.02) > 0.3;
    ctx.fillStyle = screenGlitched ? '#f43f5e' : COLOURS.kioskScreen;
    ctx.fillRect(kioskX - 35, kioskY + 16, 70, 75);

    // Screen content: Baby icon or Duck
    ctx.fillStyle = '#ffffff';
    ctx.font = '22px system-ui';
    ctx.fillText(tension > 0.3 ? '🍼 🐥' : '✈️ 🧳', kioskX, kioskY + 54);

    // Kiosk Ticket Dispenser & Pedestal
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(kioskX - 25, kioskY + 105, 50, 6);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(kioskX - 55, kioskY + 150, 110, 14);

    // Dapper 103-year-old Gentleman: Sir Geoffrey (Right of center: X ~ 520)
    const geoffBob = running ? Math.sin(view.elapsed * 0.008) * 3 : 0;
    const gx = 520;
    const gy = 260 + geoffBob;

    if (!crashed) {
      // Cane
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(gx - 28, gy + 50);
      ctx.lineTo(gx - 28, gy + 140);
      ctx.stroke();
      // Cane gold handle
      ctx.fillStyle = COLOURS.gold;
      ctx.beginPath();
      ctx.arc(gx - 28, gy + 48, 6, 0, Math.PI * 2);
      ctx.fill();

      // Legs / Tweed Trousers
      ctx.fillStyle = '#451a03';
      ctx.fillRect(gx - 16, gy + 80, 12, 60);
      ctx.fillRect(gx + 4, gy + 80, 12, 60);

      // Dapper Oxford shoes with spats
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(gx - 18, gy + 132, 14, 6);
      ctx.fillRect(gx + 2, gy + 132, 14, 6);
      ctx.fillStyle = '#171717';
      ctx.fillRect(gx - 22, gy + 138, 20, 7);
      ctx.fillRect(gx + 2, gy + 138, 20, 7);

      // Tweed Suit Jacket & Torso
      ctx.fillStyle = COLOURS.tweed;
      ctx.beginPath();
      ctx.roundRect(gx - 22, gy + 20, 44, 65, [8, 8, 4, 4]);
      ctx.fill();

      // Tweed Vest & Golden Pocket Watch Chain
      ctx.fillStyle = COLOURS.tweedVest;
      ctx.fillRect(gx - 10, gy + 26, 20, 52);
      ctx.strokeStyle = COLOURS.gold;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(gx, gy + 52, 9, 0, Math.PI * 0.9);
      ctx.stroke();

      // Head
      ctx.fillStyle = COLOURS.skin;
      ctx.beginPath();
      ctx.arc(gx, gy, 18, 0, Math.PI * 2);
      ctx.fill();

      // Dapper Tweed Flat Cap / Bowler
      ctx.fillStyle = '#3f1d0b';
      ctx.beginPath();
      ctx.ellipse(gx, gy - 14, 24, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(gx, gy - 17, 15, Math.PI, 0);
      ctx.fill();

      // White Centenarian Mustache
      ctx.fillStyle = COLOURS.mustache;
      ctx.beginPath();
      ctx.ellipse(gx - 6, gy + 7, 7, 3, -0.2, 0, Math.PI * 2);
      ctx.ellipse(gx + 6, gy + 7, 7, 3, 0.2, 0, Math.PI * 2);
      ctx.fill();

      // Eyes & Monocle
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(gx - 6, gy - 2, 2, 0, Math.PI * 2);
      ctx.arc(gx + 6, gy - 2, 2, 0, Math.PI * 2);
      ctx.fill();

      // Monocle on right eye
      ctx.strokeStyle = COLOURS.gold;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(gx + 6, gy - 2, 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(gx + 11, gy - 1);
      ctx.lineTo(gx + 16, gy + 14);
      ctx.stroke();

      // Encroaching Toddler Items as tension rises
      if (tension > 0.2) {
        // High Chair creeping in from right
        const chairX = 720 - tension * 120;
        ctx.fillStyle = COLOURS.babyPink;
        ctx.fillRect(chairX, 300, 48, 100);
        ctx.fillStyle = '#fbcfe8';
        ctx.fillRect(chairX - 8, 285, 64, 15);
        ctx.font = '13px system-ui';
        ctx.fillStyle = '#831843';
        ctx.fillText('BOOSTER', chairX + 24, 296);
      }

      if (cashed) {
        // Escaped! Flaunting 1923 Golden Parchment Passport
        ctx.fillStyle = COLOURS.gold;
        ctx.fillRect(gx + 22, gy + 10, 24, 34);
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(gx + 22, gy + 10, 24, 34);
        ctx.fillStyle = '#78350f';
        ctx.font = '700 8px ui-monospace';
        ctx.fillText('1923', gx + 34, gy + 26);
        ctx.fillText('BRITISH', gx + 34, gy + 36);

        // Champagne glass in other hand
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(gx - 36, gy + 16);
        ctx.lineTo(gx - 36, gy + 32);
        ctx.stroke();
        ctx.fillStyle = COLOURS.gold;
        ctx.beginPath();
        ctx.moveTo(gx - 44, gy + 16);
        ctx.lineTo(gx - 28, gy + 16);
        ctx.lineTo(gx - 36, gy + 28);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      // CRASHED STATE: Giant Novelty Pram / Stroller encloses Sir Geoffrey!
      const pramX = 520;
      const pramY = 320;
      const squish = Math.sin(crashAgeSec * 8) * 4;

      // Stroller wheels
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.arc(pramX - 45, pramY + 65, 22, 0, Math.PI * 2);
      ctx.arc(pramX + 45, pramY + 65, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 5;
      ctx.stroke();

      // Pram giant plastic tub
      ctx.fillStyle = COLOURS.babyBlue;
      ctx.beginPath();
      ctx.roundRect(pramX - 70, pramY - 30 + squish, 140, 75, [25, 25, 10, 10]);
      ctx.fill();

      // Pram Hood
      ctx.fillStyle = COLOURS.babyPink;
      ctx.beginPath();
      ctx.arc(pramX - 10, pramY - 30 + squish, 55, Math.PI, 0);
      ctx.fill();

      // Geoffrey's flabbergasted face peering out
      ctx.fillStyle = COLOURS.skin;
      ctx.beginPath();
      ctx.arc(pramX + 5, pramY - 20 + squish, 16, 0, Math.PI * 2);
      ctx.fill();

      // Giant novelty duckling bib around his neck
      ctx.fillStyle = COLOURS.gold;
      ctx.beginPath();
      ctx.arc(pramX + 5, pramY - 4 + squish, 14, 0, Math.PI);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.font = '10px system-ui';
      ctx.fillText('🐥', pramX + 5, pramY + 3 + squish);

      // Oversized Pacifier in mouth
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(pramX + 5, pramY - 14 + squish, 6, 0, Math.PI * 2);
      ctx.fill();

      // Discarded cane on the floor
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(pramX + 75, 410);
      ctx.lineTo(pramX + 130, 425);
      ctx.stroke();

      // Applesauce pouch splattering
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.ellipse(pramX - 90, 390, 20, 8, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#84cc16';
      ctx.fillRect(pramX - 105, 375, 18, 22);
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 8px system-ui';
      ctx.fillText('APPLE', pramX - 96, 386);
    }

    // Floating chaotic baby emojis as multiplier rises
    if (running && tension > 0.1) {
      const items = ['🍼', '🧸', '🐥', '👶', '🖍️'];
      const count = Math.min(8, Math.floor(tension * 10));
      for (let i = 0; i < count; i++) {
        const itemX = (view.elapsed * 0.08 * (i + 1) * 37) % 960;
        const itemY = 180 + ((i * 43) % 220) + Math.sin(view.elapsed * 0.005 + i) * 20;
        ctx.font = `${20 + depth * 14}px system-ui`;
        const emoji = items[i % items.length] ?? '🍼';
        ctx.fillText(emoji, itemX, itemY);
      }
    }

    // Bottom Stake & Outcome Line
    const [statusText, statusColour] = stakeLine(view);
    ctx.textAlign = 'center';
    ctx.font = '700 24px system-ui, sans-serif';
    ctx.fillStyle = statusColour;
    ctx.fillText(statusText, 480, 475);

    // Footer helper note
    ctx.font = '500 14px system-ui, sans-serif';
    ctx.fillStyle = COLOURS.muted;
    ctx.fillText('Toddler Gate Bug · Centenarian Y2K Departure Desk', 480, 512);

    ctx.restore();
  }

  return { draw };
}
