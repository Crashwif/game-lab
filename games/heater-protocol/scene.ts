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
  bgTop: '#0b1319',
  bgBottom: '#05070a',
  felt: '#0a4628',
  feltBorder: '#b8860b',
  feltInner: '#115e36',
  gold: '#ffd15c',
  goldHot: '#fff2a8',
  accent: '#2cf6b3',
  crashed: '#ff3e55',
  cashedOut: '#38ef7d',
  text: '#f8fafc',
  muted: '#94a3b8',
  phoneRed: '#ff2d55',
};

const MILESTONES: [x100: number, caption: string][] = [
  [120, 'Last call missed, doubling down anyway'],
  [150, 'Second cage run, dealer taps fresh deck'],
  [200, 'Green chips convert to shimmering blacks'],
  [250, 'Missed voicemail from manager buzzing table'],
  [300, 'Dealer tips hit five figures per hour'],
  [500, 'Cocktail servers launch a Facebook fan club'],
  [1000, 'Coach calls phone: stay on the heater'],
  [10000, 'Pit boss clears entire velvet section'],
  [100000, 'Casino treasurer sweating with handcarts'],
  [1000000, 'Walks into morning stadium with gold bags'],
];

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function stakeLine(view: SceneView): [string, string] {
  if (view.cashoutX100 !== null) {
    return [`CASHED OUT AT ${formatX(view.cashoutX100)} · SCOOPED DUFFELS TO THE CAGE`, COLOURS.cashedOut];
  }
  if (view.stake === null) {
    return [view.phase === 'crashed' ? 'Table flipped · no credits at risk' : 'Scouting the pit · no credits riding', COLOURS.muted];
  }
  if (view.phase === 'crashed') {
    return [`Caught in the pit! ${credits(view.stake)} lost to morning practice`, COLOURS.crashed];
  }
  return [`${credits(view.stake)} ON FELT · DOUBLING DOWN ON 11`, COLOURS.gold];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'casino', crash: 'slam' });

  let prevPhase: SceneView['phase'] | null = null;
  let prevCashout: number | null = null;
  let prevMilestone = 0;
  let prevChipTick = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(view.currentX100 / 100) / 3);

    audio.update(view.phase, tension);
    const milestoneIdx = MILESTONES.filter(([x]) => view.currentX100 >= x).length;

    // Chip stack sound cadence escalates with tension
    const chipTick = Math.floor(view.elapsed / Math.max(80, 420 - tension * 320));
    if (running && prevPhase === 'running') {
      if (milestoneIdx > prevMilestone) {
        audio.milestone(milestoneIdx);
        audio.fx(milestoneIdx % 2 === 0 ? 'phone' : 'kaching', 0.85);
      }
      if (chipTick > prevChipTick && view.cashoutX100 === null) {
        audio.fx('click', 0.25 + 0.35 * tension);
      }
    }
    if (prevPhase !== null && running && view.cashoutX100 !== null && prevCashout === null) {
      audio.cashout();
      audio.fx('cheer', 0.9);
      audio.fx('kaching', 1.0);
    }
    if (crashed && prevPhase !== 'crashed') {
      audio.crash('slam', prevPhase === null || view.crashAge > 1500);
      audio.fx('whistle', 0.8);
    }

    prevPhase = view.phase;
    prevCashout = view.cashoutX100;
    prevMilestone = milestoneIdx;
    prevChipTick = chipTick;

    const crashAgeSec = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? Math.max(0, 18 * (1 - crashAgeSec / 0.65) ** 2) : 0;

    ctx.save();
    if (shake > 0) {
      ctx.translate((Math.random() - 0.5) * shake * 2, (Math.random() - 0.5) * shake * 2);
    }

    // 1. Casino Ambience Background
    const bgGrad = ctx.createRadialGradient(480, 260, 40, 480, 260, 560);
    bgGrad.addColorStop(0, '#10222a');
    bgGrad.addColorStop(0.5, COLOURS.bgTop);
    bgGrad.addColorStop(1, COLOURS.bgBottom);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 960, 540);

    // Warm casino chandeliers & overhead velvet rim
    const ceilingGrad = ctx.createLinearGradient(0, 0, 0, 110);
    ceilingGrad.addColorStop(0, 'rgba(255, 180, 50, 0.15)');
    ceilingGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = ceilingGrad;
    ctx.fillRect(0, 0, 960, 110);

    // Ambient floating gold dust/sparks
    const t = now * 0.001;
    ctx.fillStyle = 'rgba(255, 215, 0, 0.25)';
    for (let i = 0; i < 18; i++) {
      const px = (i * 57 + t * 25) % 960;
      const py = (80 + Math.sin(t + i) * 60 + i * 22) % 500;
      ctx.fillRect(px, py, 2, 2);
    }

    // 2. Blackjack Table Felt (Semi-elliptical velvet table)
    ctx.save();
    const tableTilt = crashed ? Math.min(1, crashAgeSec * 3) * -0.12 : 0;
    ctx.translate(480, 460);
    ctx.rotate(tableTilt);

    // Table rail (wood / leather padding)
    ctx.beginPath();
    ctx.ellipse(0, 0, 440, 210, 0, Math.PI, 0);
    ctx.lineWidth = 36;
    ctx.strokeStyle = '#321c10';
    ctx.stroke();

    ctx.lineWidth = 8;
    ctx.strokeStyle = COLOURS.feltBorder;
    ctx.stroke();

    // Green Felt surface
    const feltGrad = ctx.createRadialGradient(0, -40, 50, 0, -40, 420);
    feltGrad.addColorStop(0, crashed ? '#5a1d1d' : COLOURS.feltInner);
    feltGrad.addColorStop(1, crashed ? '#2e0a0a' : COLOURS.felt);
    ctx.fillStyle = feltGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, 420, 190, 0, Math.PI, 0);
    ctx.fill();

    // Felt markings: Betting spots & Insurance banner
    ctx.strokeStyle = 'rgba(255, 215, 92, 0.4)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, -20, 310, 120, 0, Math.PI * 0.9, Math.PI * 0.1, true);
    ctx.stroke();

    ctx.font = '700 13px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255, 215, 92, 0.55)';
    ctx.textAlign = 'center';
    ctx.fillText('BLACKJACK PAYS 3 TO 2 · DEALER MUST DRAW TO 16 AND STAND ON ALL 17s', 0, -50);

    // Cards dealt on felt
    const cards = [
      { x: -50, y: -90, rot: -0.08, val: 'A♠' },
      { x: 0, y: -95, rot: 0.05, val: 'K♦' },
      { x: 55, y: -88, rot: 0.16, val: '10♣' },
    ];
    for (const card of cards) {
      ctx.save();
      ctx.translate(card.x, card.y);
      ctx.rotate(card.rot);
      ctx.fillStyle = '#f8fafc';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.4)';
      ctx.shadowBlur = 8;
      ctx.fillRect(-22, -32, 44, 64);
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-22, -32, 44, 64);
      ctx.fillStyle = card.val.includes('♦') ? '#dc2626' : '#1e293b';
      ctx.font = 'bold 15px monospace';
      ctx.fillText(card.val, 0, 5);
      ctx.restore();
    }

    // 3. Skyrocketing Chip Towers
    const chipCount = Math.min(28, Math.floor(4 + tension * 20 + depth * 8));
    const stackX = [-140, 130, -210, 200];
    for (let s = 0; s < stackX.length; s++) {
      const sx = stackX[s] ?? 0;
      const count = Math.max(2, chipCount - s * 4);
      for (let c = 0; c < count; c++) {
        const cy = -30 - c * 7 - Math.sin(t * 8 + c) * (running ? tension * 3 : 0);
        const isGold = c > 12;
        const isBlack = c > 6;
        ctx.fillStyle = isGold ? '#f59e0b' : isBlack ? '#1e293b' : s % 2 === 0 ? '#dc2626' : '#16a34a';
        ctx.beginPath();
        ctx.ellipse(sx, cy, 26, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    // 4. Protagonist: Burly Star in untucked baseball jersey (#27)
    ctx.save();
    const slamOffset = running ? Math.abs(Math.sin(t * 12)) * 14 * tension : 0;
    ctx.translate(0, 40 - slamOffset);

    // Broad shoulders / Jersey (#27 pinstripes)
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.ellipse(0, 30, 95, 65, 0, 0, Math.PI);
    ctx.fill();

    // Pinstripes
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    for (let px = -70; px <= 70; px += 20) {
      ctx.beginPath();
      ctx.moveTo(px, 10);
      ctx.lineTo(px * 1.1, 70);
      ctx.stroke();
    }

    // Gold rope chain
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, -10, 32, 0.2, Math.PI - 0.2);
    ctx.stroke();

    // Neck & Head with backwards cap
    ctx.fillStyle = '#d97706';
    ctx.fillRect(-18, -25, 36, 30);
    // Head
    ctx.beginPath();
    ctx.arc(0, -42, 34, 0, Math.PI * 2);
    ctx.fill();
    // Backwards baseball cap
    ctx.fillStyle = '#1d4ed8';
    ctx.beginPath();
    ctx.arc(0, -48, 35, Math.PI, 0, false);
    ctx.fill();
    // Cap brim pointing backward
    ctx.fillRect(-48, -48, 20, 8);

    // Confident grin or crash shock
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    if (crashed) {
      ctx.arc(0, -32, 8, 0, Math.PI * 2); // open mouth gasp
    } else {
      ctx.arc(0, -36, 12, 0.1, Math.PI - 0.1); // grinning
    }
    ctx.stroke();

    // Arms slamming table
    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    ctx.ellipse(-75, -5, 20, 14, -0.4, 0, Math.PI * 2);
    ctx.ellipse(75, -5, 20, 14, 0.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore(); // end protagonist
    ctx.restore(); // end table transform

    // 5. Flip Phone Buzzer overlay (PR alerts & Manager missed calls)
    const phoneVibe = Math.sin(t * 30) * (running && tension > 0.3 ? 5 : 0);
    const phoneX = 810 + phoneVibe;
    const phoneY = 370;
    ctx.save();
    ctx.translate(phoneX, phoneY);
    ctx.fillStyle = '#18181b';
    ctx.strokeStyle = '#3f3f46';
    ctx.lineWidth = 3;
    ctx.roundRect(-55, -75, 110, 150, 14);
    ctx.fill();
    ctx.stroke();

    // Phone screen
    ctx.fillStyle = '#09090b';
    ctx.roundRect(-46, -66, 92, 100, 8);
    ctx.fill();

    ctx.fillStyle = COLOURS.phoneRed;
    ctx.font = '700 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('99+ MISSED CALLS', 0, -46);
    ctx.fillStyle = '#e4e4e7';
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.fillText('TEAM PR REP:', 0, -28);
    ctx.font = '500 10px system-ui, sans-serif';
    ctx.fillStyle = '#a1a1aa';
    ctx.fillText('WHERE ARE YOU?!', 0, -12);
    ctx.fillText('FANFEST GATES', 0, 2);
    ctx.fillText('OPEN IN 10 MIN', 0, 16);

    // Antenna & glowing alert LED
    ctx.fillStyle = '#27272a';
    ctx.fillRect(32, -88, 8, 15);
    ctx.fillStyle = Math.sin(t * 15) > 0 ? '#ef4444' : '#7f1d1d';
    ctx.beginPath();
    ctx.arc(0, -60, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 6. Cocktail Neon Trays / VIP Waitress floating banner on Left
    ctx.save();
    ctx.translate(110, 340);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.strokeStyle = 'rgba(236, 72, 153, 0.6)';
    ctx.lineWidth = 2;
    ctx.roundRect(-75, -55, 150, 110, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f472b6';
    ctx.font = '800 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('VIP PIT SERVICE', 0, -32);
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.fillText('🍸 HIGH ROLLER', 0, -12);
    ctx.fillStyle = COLOURS.gold;
    ctx.font = '700 14px system-ui, sans-serif';
    ctx.fillText(`TIP: ${formatX(Math.max(100, view.currentX100 * 0.85))}`, 0, 12);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 10px system-ui, sans-serif';
    ctx.fillText('TABLE IS SCORCHING', 0, 32);
    ctx.restore();

    // 7. Crash Aftermath (Coach storming the pit & flipped table)
    if (crashed) {
      const redFlash = Math.max(0, 1 - crashAgeSec / 0.5) * 0.45;
      ctx.fillStyle = `rgba(220, 38, 38, ${redFlash})`;
      ctx.fillRect(0, 0, 960, 540);

      // Warning Stamp
      ctx.save();
      ctx.translate(480, 210);
      ctx.rotate(-0.06);
      ctx.fillStyle = 'rgba(239, 68, 68, 0.95)';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4;
      ctx.roundRect(-240, -45, 480, 90, 12);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '900 32px system-ui, sans-serif';
      ctx.fillText('COACH IN THE PIT!', 0, -10);
      ctx.font = '700 16px system-ui, sans-serif';
      ctx.fillStyle = '#fef08a';
      ctx.fillText('DRAGGED TO MORNING BATTING PRACTICE', 0, 20);
      ctx.restore();
    }

    // 8. Cashout Celebration Overlay (Sunrise exit with duffels)
    if (view.cashoutX100 !== null) {
      ctx.save();
      ctx.fillStyle = 'rgba(16, 185, 129, 0.18)';
      ctx.fillRect(0, 0, 960, 540);

      ctx.translate(480, 200);
      ctx.fillStyle = 'rgba(6, 78, 59, 0.9)';
      ctx.strokeStyle = COLOURS.cashedOut;
      ctx.lineWidth = 3;
      ctx.roundRect(-230, -42, 460, 84, 14);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = COLOURS.cashedOut;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '900 30px system-ui, sans-serif';
      ctx.fillText(`SCOOPED AT ${formatX(view.cashoutX100)}`, 0, -12);
      ctx.font = '700 15px system-ui, sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText('DUFFEL BAGS PACKED · SUNRISE LEGEND ESCAPE', 0, 18);
      ctx.restore();
    }

    // 9. Main HUD & Multiplier Readout
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Game Title & Tagline Header
    ctx.fillStyle = COLOURS.text;
    ctx.font = '900 28px system-ui, sans-serif';
    ctx.fillText('HEATER PROTOCOL', 480, 36);

    ctx.fillStyle = COLOURS.muted;
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillText('FANFEST CAN WAIT · DOUBLE DOWN ON THE HEATER', 480, 60);

    // Huge Multiplier Readout
    const numY = 126;
    ctx.fillStyle = crashed ? COLOURS.crashed : view.cashoutX100 !== null ? COLOURS.cashedOut : COLOURS.goldHot;
    ctx.font = '900 80px monospace, sans-serif';
    ctx.shadowColor = crashed ? 'rgba(255, 62, 85, 0.6)' : 'rgba(255, 209, 92, 0.5)';
    ctx.shadowBlur = 18;
    ctx.fillText(formatX(view.currentX100), 480, numY);
    ctx.shadowBlur = 0;

    // Milestone ticker / Subtitle
    const currentMilestone = MILESTONES[milestoneIdx - 1];
    const bannerText = currentMilestone?.[1] ?? (running ? 'DEALER DISHING UNREAL RUNS' : 'WAITING FOR NEXT SHOE');
    ctx.fillStyle = COLOURS.text;
    ctx.font = '700 17px system-ui, sans-serif';
    ctx.fillText(bannerText, 480, 178);

    // Bottom Stake Status
    const [lineText, lineCol] = stakeLine(view);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
    ctx.roundRect(160, 498, 640, 32, 8);
    ctx.fill();

    ctx.fillStyle = lineCol;
    ctx.font = '700 14px system-ui, sans-serif';
    ctx.fillText(lineText, 480, 514);

    ctx.restore();
  }

  return { draw };
}
