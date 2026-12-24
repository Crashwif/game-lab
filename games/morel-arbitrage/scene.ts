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
  [120, 'First 5kg of Yunnan morels stuffed into duffel'],
  [150, 'Zippers groan under pressure of 100g baggies'],
  [200, 'Beagle paws sniff luggage belt in suspicion'],
  [250, 'European restaurant spot pricing ticks upward'],
  [300, 'Luggage scale squeaks exactly at 22.9 kilograms'],
  [500, 'Customs agent glances up from passport scanner'],
  [1000, 'Spore haze clouds the business class lounge'],
  [10000, 'Border patrol dog starts sneezing mushroom dust'],
  [100000, 'Underground truffle cartel bids on entire stash'],
  [1000000, 'Global mushroom market cornered from one bag'],
];

const COLOURS = {
  bgTop: '#141c2b',
  bgFloor: '#202838',
  morelGold: '#e5ad35',
  morelCap: '#5a3d28',
  morelGills: '#3c2718',
  luggage: '#801828',
  luggageStrap: '#1b1b22',
  accent: '#f6c15c',
  crashed: '#ff5c77',
  cashedOut: '#4ee49d',
  text: '#f2f6ff',
  muted: '#8e9eb8',
};

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const popFont = (weight: number, size: number, pop: number) =>
  `${weight} ${Math.round(size * (1 + 0.28 * pop * pop))}px system-ui, sans-serif`;

function stakeLine(view: SceneView): [string, string] {
  const crashed = view.phase === 'crashed';
  if (view.cashoutX100 !== null) {
    return [
      `Delivered to Paris at ${formatX(view.cashoutX100)} · ${crashed ? 'Cleared customs before the pop!' : 'Baggage secured'}`,
      COLOURS.cashedOut,
    ];
  }
  if (view.stake === null) {
    return [crashed ? 'Suitcase ruptured · spectator spared spore fine' : 'Checking market rates · no credits riding', COLOURS.muted];
  }
  if (crashed) return [`Confiscated! ${credits(view.stake)} lost to terminal quarantine`, COLOURS.crashed];
  return [`Arbitrage live · ${credits(view.stake)} in fungal wholesale`, COLOURS.accent];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'lofi', crash: 'pop' });

  let previousPhase: SceneView['phase'] | null = null;
  let previousCashout: number | null = null;
  let previousMilestone = 0;
  let lastSqueakTime = 0;

  function drawMorel(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number, rot: number): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(scale, scale);
    // Stem
    ctx.fillStyle = '#ddccaa';
    ctx.beginPath();
    ctx.roundRect(-4, 4, 8, 14, 3);
    ctx.fill();
    // Cap (honeycomb morel cone)
    ctx.fillStyle = COLOURS.morelCap;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.quadraticCurveTo(12, -4, 9, 6);
    ctx.lineTo(-9, 6);
    ctx.quadraticCurveTo(-12, -4, 0, -18);
    ctx.closePath();
    ctx.fill();
    // Honeycomb ridges
    ctx.strokeStyle = COLOURS.morelGills;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-5, -8); ctx.lineTo(3, -5); ctx.lineTo(-2, 0); ctx.lineTo(4, 3);
    ctx.moveTo(3, -12); ctx.lineTo(-4, -6); ctx.lineTo(5, -1);
    ctx.stroke();
    ctx.restore();
  }

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const cashed = view.cashoutX100 !== null;
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(view.currentX100 / 100) / 3);
    audio.update(view.phase, tension);

    const milestoneIdx = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;
    if (previousPhase !== null && running && cashed && previousCashout === null) {
      audio.cashout();
      audio.fx('ding', 0.7);
    }
    if (crashed && previousPhase !== 'crashed') {
      audio.crash('pop', previousPhase === null || view.crashAge > 1500);
      audio.fx('gasp', 0.6);
    }
    if (running && previousPhase === 'running') {
      if (milestoneIdx > previousMilestone) {
        audio.milestone(milestoneIdx);
        audio.fx('creak', 0.6 + 0.4 * tension);
      }
      if (now - lastSqueakTime > 1100 - tension * 700) {
        lastSqueakTime = now;
        audio.fx('squeak', 0.3 + 0.4 * tension);
      }
    }

    previousPhase = view.phase;
    previousCashout = view.cashoutX100;
    previousMilestone = milestoneIdx;

    const crashAgeSec = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 14 * clamp01(1 - crashAgeSec / 0.5) ** 2 : running ? tension * 2.5 * Math.sin(now * 0.04) : 0;
    const pop = (x100: number) => (running ? clamp01(1 - Math.log(view.currentX100 / x100) / 0.05) : 0);

    ctx.save();
    ctx.fillStyle = COLOURS.bgTop;
    ctx.fillRect(0, 0, 960, 540);
    ctx.translate(shake * Math.sin(now * 0.07), shake * Math.cos(now * 0.09));

    // Terminal architecture & window
    ctx.fillStyle = '#1b2436';
    ctx.fillRect(0, 0, 960, 360);
    // Airport window with tarmac
    ctx.fillStyle = '#101724';
    ctx.fillRect(60, 50, 480, 160);
    ctx.strokeStyle = '#2d3b55';
    ctx.lineWidth = 3;
    ctx.strokeRect(60, 50, 480, 160);
    // Runway night lights & plane fin
    ctx.fillStyle = '#f39c12';
    for (let i = 0; i < 6; i++) {
      ctx.fillRect(90 + i * 75, 175, 12, 4);
    }
    ctx.fillStyle = '#34495e';
    ctx.beginPath();
    ctx.moveTo(380, 200); ctx.lineTo(440, 90); ctx.lineTo(470, 90); ctx.lineTo(450, 200);
    ctx.closePath();
    ctx.fill();

    // Flight Information Board
    ctx.fillStyle = '#0f141d';
    ctx.fillRect(570, 50, 330, 96);
    ctx.strokeStyle = '#29374d';
    ctx.strokeRect(570, 50, 330, 96);
    ctx.fillStyle = '#ffd166';
    ctx.font = '600 13px ui-monospace, monospace';
    ctx.textAlign = 'left';
    ctx.fillText('KMG -> CDG · FLIGHT AF882 · GATE B12', 585, 74);
    ctx.fillStyle = '#4cc9f0';
    ctx.font = '700 12px ui-monospace, monospace';
    const kgDisplay = running ? (21.5 + tension * 1.5).toFixed(1) : crashed ? '23.4 OVER' : '21.0';
    ctx.fillText(`CARGO: YUNNAN DRIED MORELS | SCALE: ${kgDisplay}kg`, 585, 96);
    ctx.fillStyle = crashed ? COLOURS.crashed : cashed ? COLOURS.cashedOut : '#a0aec0';
    ctx.fillText(`STATUS: ${crashed ? 'BIO-BREACH POPPED' : cashed ? 'PASSPORT CLEARED' : 'CUSTOMS INSPECTION'}`, 585, 118);

    // Floor tiles
    ctx.fillStyle = COLOURS.bgFloor;
    ctx.fillRect(0, 360, 960, 180);
    ctx.strokeStyle = '#18202d';
    ctx.lineWidth = 2;
    for (let x = 0; x < 960; x += 80) {
      ctx.beginPath(); ctx.moveTo(x, 360); ctx.lineTo(x - 50, 540); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(0, 430); ctx.lineTo(960, 430); ctx.stroke();

    // Baggage scale platform under protagonist
    ctx.fillStyle = '#3a4454';
    ctx.fillRect(360, 400, 240, 24);
    ctx.fillStyle = '#222936';
    ctx.fillRect(370, 404, 220, 16);
    // Digital readout on scale
    ctx.fillStyle = '#0a0d14';
    ctx.fillRect(440, 424, 80, 20);
    ctx.fillStyle = tension > 0.8 || crashed ? '#ff4d6d' : '#06d6a0';
    ctx.font = '700 14px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${kgDisplay} KG`, 480, 439);

    // Floating spore dust particles in air
    const sporeCount = 14 + Math.floor(tension * 28);
    for (let i = 0; i < sporeCount; i++) {
      const spSeed = (i * 137.5 + now * 0.05) % 360;
      const spX = 380 + Math.sin(i * 1.7 + now * 0.002) * 160 + (i % 2 === 0 ? 30 : -30);
      const spY = 400 - spSeed;
      const spAlpha = clamp01(Math.sin((spSeed / 360) * Math.PI)) * (0.3 + 0.6 * tension);
      ctx.fillStyle = `rgba(229, 173, 53, ${spAlpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(spX, spY, 1.5 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }

    // Sniffer Beagle on right
    const dogX = 730;
    const dogY = 385;
    const dogSniff = Math.sin(now * 0.015) * (tension * 6 + 2);
    // Beagle body
    ctx.fillStyle = '#8d5524';
    ctx.beginPath();
    ctx.ellipse(dogX, dogY + 10, 36, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    // Beagle legs
    ctx.fillStyle = '#653c19';
    ctx.fillRect(dogX - 28, dogY + 24, 10, 18);
    ctx.fillRect(dogX + 18, dogY + 24, 10, 18);
    // Beagle Customs Vest
    ctx.fillStyle = '#2a9d8f';
    ctx.beginPath();
    ctx.roundRect(dogX - 22, dogY - 2, 42, 22, 6);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 9px system-ui';
    ctx.fillText('CUSTOMS', dogX - 1, dogY + 12);
    // Beagle Head
    ctx.fillStyle = '#8d5524';
    ctx.beginPath();
    ctx.arc(dogX - 35, dogY - 6 + dogSniff * 0.5, 18, 0, Math.PI * 2);
    ctx.fill();
    // Muzzle & nose
    ctx.fillStyle = '#f3e5ab';
    ctx.beginPath();
    ctx.ellipse(dogX - 48, dogY - 2 + dogSniff, 12, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#111';
    ctx.beginPath();
    ctx.arc(dogX - 58, dogY - 3 + dogSniff, 4, 0, Math.PI * 2);
    ctx.fill();
    // Floppy Ear
    ctx.fillStyle = '#4a2810';
    ctx.beginPath();
    ctx.ellipse(dogX - 28, dogY + dogSniff * 0.4, 9, 18, 0.3, 0, Math.PI * 2);
    ctx.fill();

    // Centerpiece: Sweating Tourist & Overfilled Samsonite
    const suitX = 480;
    const suitY = 360;
    const bounce = running ? Math.sin(now * (0.01 + tension * 0.015)) * (4 + 6 * tension) : 0;
    const bulge = tension * (crashed ? 0 : 28);

    if (!crashed) {
      // Overfilled suitcase base
      ctx.fillStyle = COLOURS.luggage;
      ctx.beginPath();
      // Grotesque bulging shape
      ctx.roundRect(suitX - 85 - bulge * 0.5, suitY - 45 - bulge * 0.4, 170 + bulge, 85 + bulge * 0.7, 16);
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#52101b';
      ctx.stroke();

      // Luggage straps
      ctx.fillStyle = COLOURS.luggageStrap;
      ctx.fillRect(suitX - 45, suitY - 45 - bulge * 0.4, 14, 85 + bulge * 0.7);
      ctx.fillRect(suitX + 31, suitY - 45 - bulge * 0.4, 14, 85 + bulge * 0.7);

      // Strained zipper bursting with mushrooms
      ctx.strokeStyle = '#f1c40f';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(suitX - 80 - bulge * 0.4, suitY);
      ctx.quadraticCurveTo(suitX, suitY + bulge * 0.5, suitX + 80 + bulge * 0.4, suitY);
      ctx.stroke();

      // Peek-a-boo dried morels spilling out
      drawMorel(ctx, suitX - 40, suitY - 2, 0.75, -0.4 + tension * 0.2);
      drawMorel(ctx, suitX + 35, suitY + 4, 0.85, 0.5 - tension * 0.3);
      if (tension > 0.4) drawMorel(ctx, suitX + 2, suitY - 6, 0.9, 0.1);

      // Protagonist sitting on suitcase
      const pY = suitY - 55 + bounce;
      // Torso / hawaiian shirt
      ctx.fillStyle = cashed ? '#2ec4b6' : '#e76f51';
      ctx.beginPath();
      ctx.ellipse(suitX, pY, 38, 30, 0, 0, Math.PI * 2);
      ctx.fill();

      // Tourist Head
      ctx.fillStyle = '#ffdbac';
      ctx.beginPath();
      ctx.arc(suitX, pY - 38, 22, 0, Math.PI * 2);
      ctx.fill();

      // Face features
      if (cashed) {
        // Smug chef/arbitrage grin & chef hat
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(suitX, pY - 62, 24, 14, 0, 0, Math.PI * 2);
        ctx.rect(suitX - 20, pY - 56, 40, 16);
        ctx.fill();
        // Grin
        ctx.strokeStyle = '#222';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(suitX, pY - 36, 11, 0.1 * Math.PI, 0.9 * Math.PI);
        ctx.stroke();
      } else {
        // Frantic sweating face
        ctx.fillStyle = '#222';
        const eyeSpread = 8;
        ctx.beginPath();
        ctx.arc(suitX - eyeSpread, pY - 40, 3 + tension * 1.5, 0, Math.PI * 2);
        ctx.arc(suitX + eyeSpread, pY - 40, 3 + tension * 1.5, 0, Math.PI * 2);
        ctx.fill();
        // O-shaped panicked mouth
        ctx.strokeStyle = '#8a2be2';
        ctx.fillStyle = '#4a0e17';
        ctx.beginPath();
        ctx.ellipse(suitX, pY - 27, 4 + tension * 4, 3 + tension * 6, 0, 0, Math.PI * 2);
        ctx.fill();
        // Sweat beads spraying
        const sweat = Math.sin(now * 0.02) * 8;
        ctx.fillStyle = '#70d6ff';
        ctx.beginPath();
        ctx.arc(suitX - 28, pY - 46 + sweat, 3.5, 0, Math.PI * 2);
        ctx.arc(suitX + 26, pY - 48 - sweat, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Arms struggling/pressing down
      ctx.strokeStyle = '#ffdbac';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(suitX - 28, pY - 10);
      ctx.lineTo(suitX - 52, pY + 22);
      ctx.lineTo(suitX - 20, pY + 32);
      ctx.moveTo(suitX + 28, pY - 10);
      ctx.lineTo(suitX + 52, pY + 22);
      ctx.lineTo(suitX + 20, pY + 32);
      ctx.stroke();
    } else {
      // CRASHED: Exploded suitcase & massive spore cloud
      const popT = clamp01(crashAgeSec / 0.8);
      // Shattered suitcase halves
      ctx.save();
      ctx.translate(suitX - 70 - popT * 60, suitY + 10);
      ctx.rotate(-0.5 - popT * 0.3);
      ctx.fillStyle = COLOURS.luggage;
      ctx.fillRect(-35, -25, 70, 50);
      ctx.restore();

      ctx.save();
      ctx.translate(suitX + 70 + popT * 60, suitY + 15);
      ctx.rotate(0.6 + popT * 0.3);
      ctx.fillStyle = COLOURS.luggage;
      ctx.fillRect(-35, -25, 70, 50);
      ctx.restore();

      // Huge spore explosion cloud
      ctx.fillStyle = `rgba(180, 130, 45, ${Math.max(0, 0.85 - popT * 0.6).toFixed(2)})`;
      for (let c = 0; c < 8; c++) {
        const ang = (c * Math.PI) / 4;
        const rad = 50 + popT * 110;
        ctx.beginPath();
        ctx.arc(suitX + Math.cos(ang) * rad, suitY - 20 + Math.sin(ang) * (rad * 0.6), 40 + popT * 20, 0, Math.PI * 2);
        ctx.fill();
      }

      // Flying dried morels
      for (let m = 0; m < 9; m++) {
        const angle = (m / 9) * Math.PI * 2;
        const dist = 30 + popT * (140 + (m % 3) * 50);
        drawMorel(ctx, suitX + Math.cos(angle) * dist, suitY - 20 + Math.sin(angle) * (dist * 0.7), 1.1, angle + popT * 3);
      }

      // Knocked-over protagonist covered in brown dust
      ctx.fillStyle = '#6d4c35';
      ctx.beginPath();
      ctx.ellipse(suitX, suitY + 28, 42, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#bda085';
      ctx.beginPath();
      ctx.arc(suitX + 40, suitY + 15, 18, 0, Math.PI * 2);
      ctx.fill();
      // Beagle sneezing mushroom dust
      ctx.fillStyle = '#e5ad35';
      ctx.beginPath();
      ctx.arc(dogX - 70, dogY - 4, 16 + popT * 20, 0, Math.PI * 2);
      ctx.fill();
    }

    // Top Header Banner
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = COLOURS.text;
    ctx.font = '800 38px system-ui, sans-serif';
    ctx.fillText('MOREL ARBITRAGE', 480, 182);

    ctx.font = '600 15px ui-monospace, monospace';
    ctx.fillStyle = COLOURS.morelGold;
    ctx.fillText('KUNMING AIRPORT · BAGGAGE MARKUP RUNNER', 480, 212);

    // Multiplier Display
    const multColor = crashed ? COLOURS.crashed : cashed ? COLOURS.cashedOut : COLOURS.accent;
    ctx.fillStyle = multColor;
    const punch = crashed ? (1 - clamp01((crashAgeSec - 0.12) / 0.25)) ** 2 : 0;
    ctx.font = `800 ${Math.round(82 * (1 + 0.18 * punch + depth * 0.1))}px ui-monospace, monospace`;
    ctx.fillText(formatX(view.currentX100), 480, 274);

    // Milestones caption badge
    const activeMilestone = running ? MILESTONES[milestoneIdx - 1] : undefined;
    const badgeText = crashed
      ? 'POPPED! 23KG OF DRIED SPORES CONFISCATED BY BORDER CONTROL'
      : cashed
      ? `PASSED INSPECTION · SOLD TO PARIS 3-STAR RESTAURANT`
      : activeMilestone?.[1] ?? (view.phase === 'betting' ? 'Pack your Samsonite full before customs' : 'Waiting for flight departure');

    ctx.fillStyle = 'rgba(15, 20, 30, 0.85)';
    ctx.beginPath();
    ctx.roundRect(140, 470, 680, 32, 16);
    ctx.fill();
    ctx.strokeStyle = multColor;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = multColor;
    ctx.font = popFont(600, 15, pop(activeMilestone?.[0] ?? 100));
    ctx.fillText(badgeText, 480, 486, 660);

    // Stake / Player Line
    const [line, colour] = stakeLine(view);
    ctx.fillStyle = colour;
    ctx.font = popFont(600, 18, cashed ? pop(view.cashoutX100 ?? 100) : 0);
    ctx.fillText(line, 480, 518, 860);

    ctx.restore();
  }

  return { draw };
}
