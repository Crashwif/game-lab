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
  skyTop: '#080816',
  skyBottom: '#1a102b',
  road: '#15171e',
  roadLine: '#facc15',
  carBase: '#00d2b4',
  rust: '#8f4b23',
  decalPink: '#ff2a85',
  flameOrange: '#ff5500',
  smokeGrey: 'rgba(180, 185, 200, 0.45)',
  text: '#ffffff',
  muted: '#94a3b8',
  crashed: '#ef4444',
  cashedOut: '#22c55e',
  warning: '#fbbf24',
};

const MILESTONES: [x100: number, caption: string][] = [
  [120, 'Check engine light begins flashing aggressively'],
  [150, 'YouTuber bumper sticker peels off at 45 mph'],
  [200, '150,000-mile odometer counter rolls backward'],
  [250, 'Muffler drags across asphalt showering sparks'],
  [300, 'Tax appraisal form blows out the passenger window'],
  [500, 'Church pastor waves frantically from sidewalk'],
  [1000, 'Radiator cap launches like a champagne cork'],
  [10000, 'Car achieves hypersonic speed purely on backfires'],
  [100000, 'Mechanic quote reaches planetary debt levels'],
  [1000000, 'Lemon car ascends directly to tax-exempt heaven'],
];

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const popFont = (weight: number, size: number, pop: number) =>
  `${weight} ${size * (1 + 0.28 * pop * pop)}px "Impact", system-ui, sans-serif`;

function stakeLine(view: SceneView): [text: string, colour: string] {
  const crashed = view.phase === 'crashed';
  if (view.cashoutX100 !== null) {
    return [`Pink slip transferred! Tax write-off secured at ${formatX(view.cashoutX100)}`, COLOURS.cashedOut];
  }
  if (view.stake === null) {
    return [crashed ? 'Clunker disintegrated · watching from sidewalk' : 'Spectating clunker highway run', COLOURS.muted];
  }
  if (crashed) {
    return [`Engine block exploded · lost ${credits(view.stake)}`, COLOURS.crashed];
  }
  return [`Nursing the 150k-mile lemon · ${credits(view.stake)} riding`, COLOURS.warning];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'trap', crash: 'slam' });

  let previousPhase: SceneView['phase'] | null = null;
  let previousCashout: number | null = null;
  let previousMilestone = 0;
  let lastBackfireTime = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(view.currentX100 / 100) / 3);
    const milestoneIdx = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;

    audio.update(view.phase, tension);

    if (previousPhase !== null && running && view.cashoutX100 !== null && previousCashout === null) {
      audio.cashout();
      audio.fx('kaching', 0.85);
    }
    if (crashed && previousPhase !== 'crashed') {
      audio.crash('slam', previousPhase === null || view.crashAge > 1500);
      audio.fx('boom', 0.95);
    }
    if (running && previousPhase === 'running') {
      if (milestoneIdx > previousMilestone) {
        audio.milestone(milestoneIdx);
        audio.fx('creak', 0.6 + tension * 0.4);
      }
      if (now - lastBackfireTime > 700 - tension * 420) {
        lastBackfireTime = now;
        audio.fx(tension > 0.6 ? 'boom' : 'chuff', 0.35 + tension * 0.5);
      }
    }

    previousPhase = view.phase;
    previousCashout = view.cashoutX100;
    previousMilestone = milestoneIdx;

    const crashAgeSec = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shakeAmount = crashed
      ? 14 * clamp01(1 - crashAgeSec / 0.6)
      : running
      ? (1.5 + tension * 6) * Math.sin(now * 0.04)
      : 0;

    const speedOffset = (view.elapsed * (0.8 + tension * 1.6)) % 960;

    // --- Background & Highway ---
    ctx.save();
    ctx.translate((Math.random() - 0.5) * shakeAmount, (Math.random() - 0.5) * shakeAmount);

    const skyGrad = ctx.createLinearGradient(0, 0, 0, 360);
    skyGrad.addColorStop(0, COLOURS.skyTop);
    skyGrad.addColorStop(1, COLOURS.skyBottom);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, 960, 540);

    // Distant highway billboards & poles
    const poleSpacing = 240;
    const poleShift = (view.elapsed * (0.4 + tension * 0.7)) % poleSpacing;
    ctx.fillStyle = '#222838';
    for (let x = -poleShift; x < 960; x += poleSpacing) {
      ctx.fillRect(x, 230, 4, 110);
      ctx.beginPath();
      ctx.arc(x + 2, 230, 10, Math.PI, 0);
      ctx.fillStyle = '#ffdf7818';
      ctx.fill();
      ctx.fillStyle = '#222838';
    }

    // Billboards: Giveaway promoter & Church Tax lot
    const billboardX = 960 - ((view.elapsed * 0.5) % 1920);
    ctx.fillStyle = '#1e1b2e';
    ctx.fillRect(billboardX, 160, 140, 70);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(billboardX + 4, 164, 132, 62);
    ctx.fillStyle = '#f43f5e';
    ctx.font = '700 11px system-ui, sans-serif';
    ctx.fillText('WIN A FREE LEMON!', billboardX + 70, 185);
    ctx.fillStyle = '#38bdf8';
    ctx.fillText('SUBSCRIBE & DRIVE', billboardX + 70, 205);

    // Church Charity Lot billboard
    const churchLotX = 960 - ((view.elapsed * 0.5 + 960) % 1920);
    ctx.fillStyle = '#132e1f';
    ctx.fillRect(churchLotX, 160, 140, 70);
    ctx.fillStyle = '#091c12';
    ctx.fillRect(churchLotX + 4, 164, 132, 62);
    ctx.fillStyle = '#4ade80';
    ctx.font = '700 11px system-ui, sans-serif';
    ctx.fillText('ST. JUDE AUTO LOT', churchLotX + 70, 185);
    ctx.fillStyle = '#fbbf24';
    ctx.fillText('100% TAX WRITE-OFF', churchLotX + 70, 205);

    // Asphalt Ground
    ctx.fillStyle = COLOURS.road;
    ctx.fillRect(0, 340, 960, 200);

    // Scrolling highway dashed lane markers
    ctx.fillStyle = COLOURS.roadLine;
    for (let lx = -speedOffset; lx < 960; lx += 80) {
      ctx.fillRect(lx, 435, 48, 8);
    }
    // Road shoulder rumble line
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 342, 960, 4);

    // --- Smoke & Sparks (Behind Clunker) ---
    const carBaseX = 400;
    const carBaseY = 370;

    if (running || (crashed && crashAgeSec < 1.2)) {
      const smokeCount = 8;
      for (let i = 0; i < smokeCount; i++) {
        const puffAge = (view.elapsed * 0.003 + i / smokeCount) % 1;
        const sx = carBaseX - 110 - puffAge * (200 + tension * 260);
        const sy = carBaseY + 15 - puffAge * 60 + Math.sin(puffAge * 8 + i) * 12;
        const radius = 10 + puffAge * (40 + tension * 50);
        ctx.fillStyle = tension > 0.45 && puffAge < 0.2
          ? COLOURS.flameOrange
          : `rgba(160, 160, 175, ${0.45 * (1 - puffAge)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Exhaust Backfire Flames
      if (tension > 0.3) {
        const flameLen = (20 + tension * 60) * (0.8 + 0.4 * Math.sin(now * 0.05));
        ctx.fillStyle = COLOURS.flameOrange;
        ctx.beginPath();
        ctx.moveTo(carBaseX - 112, carBaseY + 12);
        ctx.lineTo(carBaseX - 112 - flameLen, carBaseY + 17);
        ctx.lineTo(carBaseX - 112, carBaseY + 22);
        ctx.fill();
      }
    }

    // --- Protagonist: The 2008 Battered Giveaway Subaru ---
    const bounce = running ? Math.sin(now * 0.035) * (3 + tension * 7) : 0;
    const carY = carBaseY + bounce;

    ctx.save();
    ctx.translate(carBaseX, carY);

    if (crashed) {
      // Crash State: Engine launches violently upward, hubcaps fly in comical directions
      const flyH = Math.min(220, crashAgeSec * 450 - 0.5 * 700 * crashAgeSec * crashAgeSec);
      const engineY = -flyH;

      // Engine block detonation
      ctx.fillStyle = '#374151';
      ctx.fillRect(70, engineY - 40, 44, 34);
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(92, engineY - 23, 28 * clamp01(1 - crashAgeSec * 0.8), 0, Math.PI * 2);
      ctx.fill();

      // Exploded oily hood
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.moveTo(35, -20);
      ctx.lineTo(85, -55);
      ctx.lineTo(105, -15);
      ctx.fill();

      // Flying Hubcaps
      const hubcaps = [
        { vx: -240, vy: -380, rot: 15 },
        { vx: -120, vy: -440, rot: -20 },
        { vx: 160, vy: -400, rot: 18 },
        { vx: 280, vy: -320, rot: -25 },
      ];
      for (const h of hubcaps) {
        const hx = h.vx * crashAgeSec;
        const hy = h.vy * crashAgeSec + 0.5 * 900 * crashAgeSec * crashAgeSec;
        if (hy < 30) {
          ctx.save();
          ctx.translate(hx, hy);
          ctx.rotate(crashAgeSec * h.rot);
          ctx.fillStyle = '#cbd5e1';
          ctx.beginPath();
          ctx.arc(0, 0, 10, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#475569';
          ctx.fillRect(-2, -8, 4, 16);
          ctx.restore();
        }
      }
    }

    // Main Car Body (Hatchback profile)
    ctx.fillStyle = COLOURS.carBase;
    ctx.beginPath();
    ctx.moveTo(-110, 16);
    ctx.lineTo(-105, -18);
    ctx.lineTo(-45, -28);
    ctx.lineTo(15, -28);
    ctx.lineTo(65, -6);
    ctx.lineTo(110, 0);
    ctx.lineTo(115, 18);
    ctx.lineTo(-110, 18);
    ctx.closePath();
    ctx.fill();

    // Peeling Neon YouTuber Giveaway Wrap / Decals
    ctx.fillStyle = COLOURS.decalPink;
    ctx.beginPath();
    ctx.moveTo(-75, 5);
    ctx.lineTo(-10, -18);
    ctx.lineTo(40, -5);
    ctx.lineTo(10, 12);
    ctx.closePath();
    ctx.fill();

    // Fluttering peeled wrap strip
    if (running && tension > 0.2) {
      const flutter = Math.sin(now * 0.04) * (8 + tension * 12);
      ctx.fillStyle = COLOURS.decalPink;
      ctx.beginPath();
      ctx.moveTo(-10, -18);
      ctx.quadraticCurveTo(-30, -32 + flutter, -55 - tension * 30, -22 + flutter);
      ctx.lineTo(-35, -12);
      ctx.closePath();
      ctx.fill();
    }

    // Rust Patches & Bondo
    ctx.fillStyle = COLOURS.rust;
    ctx.beginPath();
    ctx.ellipse(80, 12, 16, 6, 0.2, 0, Math.PI * 2);
    ctx.ellipse(-90, 8, 12, 5, -0.3, 0, Math.PI * 2);
    ctx.fill();

    // Windows (front & rear dirty tinted glass)
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(-38, -25);
    ctx.lineTo(12, -25);
    ctx.lineTo(55, -8);
    ctx.lineTo(-38, -8);
    ctx.closePath();
    ctx.fill();

    // Driver silhouette clinging for dear life
    ctx.fillStyle = '#f87171';
    ctx.beginPath();
    ctx.arc(8, -16, 6, 0, Math.PI * 2);
    ctx.fill();

    // Headlights (flickering beam)
    ctx.fillStyle = running && Math.random() > 0.15 ? '#fef08a' : '#78716c';
    ctx.fillRect(110, 3, 6, 10);
    if (running) {
      ctx.fillStyle = 'rgba(254, 240, 138, 0.18)';
      ctx.beginPath();
      ctx.moveTo(116, 8);
      ctx.lineTo(340, -20);
      ctx.lineTo(340, 50);
      ctx.closePath();
      ctx.fill();
    }

    // Wheels
    const drawWheel = (wx: number) => {
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(wx, 18, 18, 0, Math.PI * 2);
      ctx.fill();
      if (!crashed) {
        ctx.fillStyle = '#94a3b8';
        ctx.beginPath();
        ctx.arc(wx, 18, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#334155';
        ctx.fillRect(wx - 2, 9, 4, 18);
      }
    };
    drawWheel(-70);
    drawWheel(70);

    ctx.restore(); // Restore car transform

    // --- Flashing Warning Lights & Odometer HUD Overlay ---
    const flash = Math.sin(now * 0.02) > 0;
    ctx.fillStyle = '#0f172aee';
    ctx.fillRect(30, 28, 220, 68);
    ctx.strokeStyle = '#334155';
    ctx.strokeRect(30, 28, 220, 68);

    ctx.fillStyle = flash && tension > 0.15 ? '#ef4444' : '#551a1a';
    ctx.beginPath();
    ctx.arc(54, 62, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 9px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('CHECK', 54, 59);
    ctx.fillText('ENG', 54, 69);

    // Odometer
    ctx.fillStyle = '#10b981';
    ctx.font = '700 18px ui-monospace, monospace';
    ctx.textAlign = 'left';
    const odoMiles = Math.floor(150000 + (tension > 0.2 ? -view.elapsed * 0.15 : view.elapsed * 0.05));
    ctx.fillText(`${odoMiles.toLocaleString()} MI`, 78, 56);
    ctx.fillStyle = COLOURS.muted;
    ctx.font = '600 10px system-ui, sans-serif';
    ctx.fillText('GIVEAWAY PRIZE ODOMETER', 78, 74);

    // --- Cash-Out Celebration (Church Parking Tax Write-Off) ---
    if (view.cashoutX100 !== null) {
      ctx.save();
      ctx.fillStyle = 'rgba(6, 40, 22, 0.88)';
      ctx.fillRect(240, 110, 480, 110);
      ctx.strokeStyle = '#22c55e';
      ctx.lineWidth = 3;
      ctx.strokeRect(240, 110, 480, 110);

      ctx.textAlign = 'center';
      ctx.fillStyle = '#86efac';
      ctx.font = '900 24px "Impact", system-ui, sans-serif';
      ctx.fillText('CHURCH DONATION ACCEPTED!', 480, 145);
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 16px system-ui, sans-serif';
      ctx.fillText(`OFFICIAL TAX WRITE-OFF VALUATION: ${formatX(view.cashoutX100)}`, 480, 175);
      ctx.fillStyle = '#fef08a';
      ctx.font = '600 12px ui-monospace, monospace';
      ctx.fillText('PINK SLIP TRANSFERRED · NO HEAD GASKET LIABILITY', 480, 198);
      ctx.restore();
    }

    // --- Main HUD Center Top ---
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Game Title
    ctx.fillStyle = COLOURS.text;
    ctx.font = '900 26px "Impact", system-ui, sans-serif';
    ctx.fillText('BEAST CLUNKER RUN', 480, 36);
    ctx.font = '700 12px system-ui, sans-serif';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText('150,000-MILE GIVEAWAY PRIZE · CASH OUT BEFORE GASKET BLOWS', 480, 56);

    // Hero Multiplier
    const pop = (x100: number) => (running ? clamp01(1 - Math.log(view.currentX100 / x100) / 0.05) : 0);
    const heroColor = crashed
      ? COLOURS.crashed
      : view.cashoutX100 !== null
      ? COLOURS.cashedOut
      : tension > 0.6
      ? '#f43f5e'
      : COLOURS.warning;

    ctx.fillStyle = heroColor;
    ctx.font = popFont(900, 78 + 14 * depth, pop(view.currentX100));
    ctx.fillText(formatX(view.currentX100), 480, 108);

    // Active Milestone / Situation ticker
    const passed = running ? MILESTONES[milestoneIdx - 1] : undefined;
    const tickerText = crashed
      ? 'TOTALED! TRANSMISSION ON FREEWAY ASPHALT'
      : passed?.[1] ?? (running ? 'Highway cruising · Engine pinging softly' : 'Preparing ignition key...');

    ctx.fillStyle = crashed ? COLOURS.crashed : COLOURS.muted;
    ctx.font = '700 17px system-ui, sans-serif';
    ctx.fillText(tickerText, 480, 482, 900);

    // Stake line
    const [line, colour] = stakeLine(view);
    ctx.fillStyle = colour;
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.fillText(line, 480, 514, 900);

    ctx.restore();
  }

  return { draw };
}
