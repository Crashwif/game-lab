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
  [120, 'First pint ordered, mall map tossed in bin'],
  [150, 'Second round arrives with a bag of pork scratchings'],
  [200, 'Third pint down, claiming socks are a great gift'],
  [250, 'Fourth pint clinks, shopping mall deemed a scam'],
  [300, 'Fifth pint arrives with the pub dog befriending you'],
  [500, 'Sixth pint downed while singing classic pub anthems'],
  [1000, 'Seventh pint balanced atop a wobbly coaster tower'],
  [10000, 'Landlord pulls reserve tap as entire pub toasts you'],
  [100000, 'Immortalised on the brass plaque of the barstool'],
  [1000000, 'Bought the pub freehold instead of buying family gifts'],
];

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function stakeLine(view: SceneView): [string, string] {
  if (view.cashoutX100 !== null) {
    return [`Cashed out at ${formatX(view.cashoutX100)} · Escaped into a taxi with a kebab!`, '#6ee7b7'];
  }
  if (view.stake === null) {
    return [view.phase === 'crashed' ? 'Watched the tower tip · zero credits lost' : 'Watching the pints stack · no stake', '#cbd5e1'];
  }
  if (view.phase === 'crashed') {
    return [`Tower smashed! Lost your ${credits(view.stake)} & banned till Boxing Day`, '#fca5a5'];
  }
  return [`Downing lagers · ${credits(view.stake)} riding`, '#fde047'];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'lofi', crash: 'shatter' });

  let previousPhase: SceneView['phase'] | null = null;
  let previousCashout: number | null = null;
  let previousMilestone = 0;
  let bubbleSeed = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, _now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const cashedOut = view.cashoutX100 !== null;
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(view.currentX100 / 100) / 3);

    audio.update(view.phase, tension);
    const milestoneIndex = MILESTONES.filter(([x]) => view.currentX100 >= x).length;

    if (previousPhase !== null && running && cashedOut && previousCashout === null) {
      audio.cashout();
      audio.fx('cheer', 0.85);
    }
    if (crashed && previousPhase !== 'crashed') {
      audio.crash('shatter', previousPhase === null || view.crashAge > 1500);
      audio.fx('bell', 0.9);
    }
    if (running && previousPhase === 'running') {
      if (milestoneIndex > previousMilestone) {
        audio.milestone(milestoneIndex);
        audio.fx('glug', 0.7);
      }
      if (Math.floor(view.elapsed / 900) > bubbleSeed) {
        bubbleSeed = Math.floor(view.elapsed / 900);
        if (!cashedOut) audio.fx('bubble', 0.35 + 0.3 * tension);
      }
    }

    previousPhase = view.phase;
    previousCashout = view.cashoutX100;
    previousMilestone = milestoneIndex;

    const age = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 14 * clamp01(1 - age / 0.5) ** 2 : 0;

    ctx.save();
    ctx.translate(shake * Math.sin(age * 60), shake * Math.cos(age * 45));

    // 1. Cozy Tavern Background
    const bgGrad = ctx.createLinearGradient(0, 0, 0, 540);
    bgGrad.addColorStop(0, '#1c100b');
    bgGrad.addColorStop(0.7, '#2f1a10');
    bgGrad.addColorStop(1, '#170c07');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 960, 540);

    // Warm tavern panel lines & wall shelving
    ctx.strokeStyle = 'rgba(78, 42, 24, 0.45)';
    ctx.lineWidth = 2;
    for (let x = 40; x < 960; x += 110) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 380);
      ctx.stroke();
    }

    // Top shelf with glowing spirits & festive tinsel
    ctx.fillStyle = '#1e0e07';
    ctx.fillRect(40, 72, 880, 14);
    const bottleCols = ['#22c55e', '#ef4444', '#f59e0b', '#3b82f6', '#ec4899', '#eab308'];
    for (let b = 0; b < 16; b++) {
      const bx = 70 + b * 52;
      ctx.fillStyle = bottleCols[b % bottleCols.length] ?? '#f59e0b';
      ctx.globalAlpha = 0.65;
      ctx.fillRect(bx, 42, 14, 30);
      ctx.fillRect(bx + 4, 34, 6, 8);
    }
    ctx.globalAlpha = 1;

    // Hanging festive fairy lights & garland
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#14532d';
    ctx.beginPath();
    ctx.moveTo(30, 20);
    for (let i = 1; i <= 6; i++) {
      ctx.quadraticCurveTo(i * 150 - 75, 45, i * 150, 20);
    }
    ctx.stroke();
    for (let i = 0; i < 18; i++) {
      const lx = 50 + i * 50;
      const ly = 22 + Math.sin(i * 1.1) * 8;
      const glow = Math.sin((view.elapsed + i * 300) / 250) > 0;
      ctx.fillStyle = glow ? (i % 2 === 0 ? '#ef4444' : '#fbbf24') : '#475569';
      ctx.beginPath();
      ctx.arc(lx, ly, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Brass Landlord Bell in top right
    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    ctx.arc(890, 80, 16, Math.PI, 0);
    ctx.lineTo(910, 96);
    ctx.lineTo(870, 96);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#b45309';
    ctx.fillRect(887, 60, 6, 16);
    if (crashed && age < 1.0) {
      // Bell clapper swinging furiously
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 3;
      ctx.strokeRect(860, 50, 60, 56);
    }

    // 2. Polished Mahogany Counter Bar
    const barGrad = ctx.createLinearGradient(0, 380, 0, 540);
    barGrad.addColorStop(0, '#582813');
    barGrad.addColorStop(0.12, '#873d1c');
    barGrad.addColorStop(0.25, '#4a1e0b');
    barGrad.addColorStop(1, '#250d04');
    ctx.fillStyle = barGrad;
    ctx.fillRect(0, 380, 960, 160);

    // Brass footrail / bar trim
    ctx.fillStyle = '#ca8a04';
    ctx.fillRect(0, 380, 960, 6);
    ctx.fillStyle = '#eab308';
    ctx.fillRect(0, 382, 960, 2);

    // 3. Stressed / Merry Protagonist (Stool at x: 210, y: 340)
    const tipsyBob = Math.sin(view.elapsed / 300) * (4 + 6 * tension);
    const px = 200;
    const py = 330 + (running ? tipsyBob : 0);

    // Stool
    ctx.fillStyle = '#78350f';
    ctx.fillRect(px - 6, py + 80, 12, 110);
    ctx.fillRect(px - 32, py + 70, 64, 12);

    // Body / crumpled office shirt
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.ellipse(px, py + 30, 28, 38, -0.05, 0, Math.PI * 2);
    ctx.fill();

    // Loosened crooked tie
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.moveTo(px - 4, py + 5);
    ctx.lineTo(px + 6, py + 5);
    ctx.lineTo(px + 12 + Math.sin(view.elapsed / 400) * 4, py + 48);
    ctx.lineTo(px - 2, py + 36);
    ctx.closePath();
    ctx.fill();

    // Head
    const flushAlpha = clamp01(tension * 0.85);
    ctx.fillStyle = '#fbcfe8';
    ctx.beginPath();
    ctx.arc(px, py - 18, 24, 0, Math.PI * 2);
    ctx.fill();

    // Flushed tipsy cheeks
    ctx.fillStyle = `rgba(239, 68, 68, ${0.2 + flushAlpha * 0.7})`;
    ctx.beginPath();
    ctx.arc(px - 14, py - 14, 7, 0, Math.PI * 2);
    ctx.arc(px + 14, py - 14, 7, 0, Math.PI * 2);
    ctx.fill();

    // Messy holiday paper crown / disheveled hair
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.moveTo(px - 24, py - 30);
    ctx.lineTo(px - 16, py - 46);
    ctx.lineTo(px - 8, py - 34);
    ctx.lineTo(px, py - 48);
    ctx.lineTo(px + 8, py - 34);
    ctx.lineTo(px + 16, py - 46);
    ctx.lineTo(px + 24, py - 30);
    ctx.closePath();
    ctx.fill();

    // Eyes & Smile
    ctx.fillStyle = '#1e293b';
    if (crashed) {
      // Shocked X eyes
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#ef4444';
      ctx.strokeText('✕ ✕', px - 18, py - 18);
    } else if (tension > 0.4) {
      // Tipsy happy arcs
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(px - 9, py - 20, 5, Math.PI, 0);
      ctx.arc(px + 9, py - 20, 5, Math.PI, 0);
      ctx.stroke();
      // Goofy singing grin
      ctx.beginPath();
      ctx.arc(px, py - 10, 8, 0, Math.PI);
      ctx.stroke();
    } else {
      // Stressed office worker dots
      ctx.beginPath();
      ctx.arc(px - 8, py - 18, 2.5, 0, Math.PI * 2);
      ctx.arc(px + 8, py - 18, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Abandoned shopping bag on the floor
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(px - 80, 430, 48, 54);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(px - 72, 416, 32, 14);
    ctx.fillStyle = '#ef4444';
    ctx.font = '700 9px monospace';
    ctx.fillText('MALL -50%', px - 78, 455);

    // Pub dog appears at >= 300 milestone!
    if (milestoneIndex >= 5) {
      ctx.fillStyle = '#b45309';
      ctx.beginPath();
      ctx.ellipse(px + 55, 410, 20, 26, 0.2, 0, Math.PI * 2);
      ctx.fill();
      // floppy ears & wet nose
      ctx.fillStyle = '#78350f';
      ctx.beginPath();
      ctx.ellipse(px + 42, 400, 6, 14, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(px + 62, 408, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. Pint Stacking Tower
    const pintCount = Math.min(10, 1 + Math.floor(milestoneIndex * 0.9) + Math.floor(tension * 3));
    const stackBaseX = 530;
    const baseY = 380;
    const pintH = 34;
    const pintW = 32;

    if (!crashed) {
      // Wobble amplitude rises with tension & elapsed
      const stackWobble = Math.sin(view.elapsed / 160) * (tension * 16 + depth * 10);

      // Stacked cardboard coasters
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(stackBaseX - 28, baseY - 6, 56, 6);

      for (let p = 0; p < pintCount; p++) {
        const lean = (p / pintCount) * stackWobble;
        const curY = baseY - 8 - p * (pintH + 6);
        const curX = stackBaseX + lean;

        // Mug glass body
        ctx.fillStyle = 'rgba(254, 240, 138, 0.22)';
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(curX - pintW / 2, curY - pintH, pintW, pintH, [2, 2, 6, 6]);
        ctx.fill();
        ctx.stroke();

        // Golden lager liquid
        const lagerGrad = ctx.createLinearGradient(0, curY - pintH + 6, 0, curY);
        lagerGrad.addColorStop(0, '#fef08a');
        lagerGrad.addColorStop(0.3, '#f59e0b');
        lagerGrad.addColorStop(1, '#b45309');
        ctx.fillStyle = lagerGrad;
        ctx.beginPath();
        ctx.roundRect(curX - pintW / 2 + 3, curY - pintH + 8, pintW - 6, pintH - 10, [1, 1, 4, 4]);
        ctx.fill();

        // Creamy frothy foam head
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.roundRect(curX - pintW / 2 + 1, curY - pintH - 2, pintW - 2, 9, 4);
        ctx.fill();

        // Glass handle
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(curX + pintW / 2 + 4, curY - pintH / 2, 7, -Math.PI / 2, Math.PI / 2);
        ctx.stroke();

        // Tiny bubbles
        ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        ctx.beginPath();
        ctx.arc(curX - 4 + ((p * 7) % 10), curY - 12 - ((p * 5) % 12), 1.5, 0, Math.PI * 2);
        ctx.arc(curX + 2, curY - 6, 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // CRASH EFFECT: Shattered glass tower toppling
      const collapseProgress = clamp01(age / 0.8);
      ctx.fillStyle = 'rgba(245, 158, 11, 0.6)';
      // Golden lager spill puddle on mahogany
      ctx.beginPath();
      ctx.ellipse(stackBaseX + 30, baseY + 6, 120 * collapseProgress, 18, 0, 0, Math.PI * 2);
      ctx.fill();

      // Splintered glass shards and foam splashes
      for (let s = 0; s < 18; s++) {
        const sx = stackBaseX + Math.cos(s * 1.3) * (60 + s * 14 * collapseProgress);
        const sy = baseY - 40 + Math.sin(s * 1.5) * (30 + s * 8) + collapseProgress * 70;
        ctx.fillStyle = s % 2 === 0 ? 'rgba(255, 255, 255, 0.85)' : '#fbbf24';
        ctx.fillRect(sx, Math.min(baseY + 12, sy), 5 + (s % 4), 6 + (s % 3));
      }

      // "BARRED TILL BOXING DAY" Landlord banner overlay
      ctx.fillStyle = 'rgba(153, 27, 27, 0.9)';
      ctx.fillRect(260, 220, 440, 50);
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 3;
      ctx.strokeRect(260, 220, 440, 50);
      ctx.fillStyle = '#fef08a';
      ctx.font = '800 22px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🔔 LAST ORDERS CALLED · BANNED TILL BOXING DAY!', 480, 252);
    }

    // 5. Cashout Celebration Overlay (Escaped into Taxi)
    if (cashedOut && !crashed) {
      ctx.fillStyle = 'rgba(6, 78, 59, 0.85)';
      ctx.fillRect(220, 210, 520, 66);
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 3;
      ctx.strokeRect(220, 210, 520, 66);

      ctx.fillStyle = '#6ee7b7';
      ctx.font = '800 24px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🚖 TAXI ESCAPE! VOUCHER & KEBAB SECURED 🥙', 480, 244);
      ctx.font = '600 16px system-ui, sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(`Mall survived · Dodged the chaos at ${formatX(view.cashoutX100 ?? 100)}`, 480, 266);
    }

    // 6. Primary HUD: Title, Multiplier, Milestone
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Header Title
    ctx.font = '800 32px system-ui, sans-serif';
    ctx.fillStyle = '#fde68a';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.7)';
    ctx.shadowBlur = 8;
    ctx.fillText('SEVEN PINTS RUN', 480, 42);

    ctx.font = '600 15px system-ui, sans-serif';
    ctx.fillStyle = '#fef08a';
    ctx.fillText('TAVERN STOOL SPRINT · SKIP THE MALL QUEUES', 480, 68);
    ctx.shadowBlur = 0;

    // Multiplier Display
    const multColor = crashed ? '#f87171' : cashedOut ? '#34d399' : '#fbbf24';
    ctx.fillStyle = multColor;
    ctx.font = `900 ${76 + (running ? Math.sin(view.elapsed / 120) * 4 : 0)}px ui-monospace, monospace`;
    ctx.shadowColor = multColor;
    ctx.shadowBlur = 12;
    ctx.fillText(formatX(view.currentX100), 480, 142);
    ctx.shadowBlur = 0;

    // Milestone Caption Banner
    const currentBeat = MILESTONES[milestoneIndex - 1];
    const beatText = running
      ? (currentBeat ? `🍺 ${currentBeat[1]}` : 'Waiting on the first draft pour...')
      : crashed
        ? '💥 The glasses collapsed! Landlord rang the bell.'
        : cashedOut
          ? '🎉 Slipped out the back door in glory!'
          : 'Pull up a barstool · place your bets!';

    ctx.fillStyle = '#ffffff';
    ctx.font = '600 19px system-ui, sans-serif';
    ctx.fillText(beatText, 480, 190);

    // Stake / Player Status Bar at bottom
    const [statusText, statusColour] = stakeLine(view);
    ctx.fillStyle = 'rgba(15, 7, 3, 0.85)';
    ctx.fillRect(80, 488, 800, 36);
    ctx.fillStyle = statusColour;
    ctx.font = '700 17px system-ui, sans-serif';
    ctx.fillText(statusText, 480, 506);

    ctx.restore();
  }

  return { draw };
}
