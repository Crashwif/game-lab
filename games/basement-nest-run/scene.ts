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
  [120, 'Mom delivers a lukewarm plate of pizza bagels'],
  [150, 'Upgrading from twin bed to plush memory foam'],
  [200, 'Rigging second monitor onto an old ironing board'],
  [250, 'Dad knocks to ask how to cast Netflix again'],
  [300, 'Hiding five takeout bags inside a laundry hamper'],
  [500, 'Negotiating zero rent in exchange for mowing lawn'],
  [1000, 'Setting up a dual PC streaming hub in the closet'],
  [10000, 'Installing a mini fridge and bidet downstairs'],
  [100000, 'Mom knocks asking for business angel investment'],
  [1000000, 'Buying childhood home outright while staying inside'],
];

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;

export function createScene(): Scene {
  const audio = pageAudio({ style: 'lofi', crash: 'slam' });

  let previousPhase: SceneView['phase'] | null = null;
  let previousCashout: number | null = null;
  let previousMilestone = 0;
  let lastCreak = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, _now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const cashedOut = view.cashoutX100 !== null;
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(view.currentX100 / 100) / 3);

    audio.update(view.phase, tension);
    const milestone = MILESTONES.filter(([x]) => view.currentX100 >= x).length;

    if (previousPhase !== null && running && cashedOut && previousCashout === null) {
      audio.cashout();
      audio.fx('door', 0.7);
    }
    if (crashed && previousPhase !== 'crashed') {
      audio.crash('slam', previousPhase === null || view.crashAge > 1200);
      audio.fx('stomp', 0.9);
    }
    if (running && previousPhase === 'running') {
      if (milestone > previousMilestone) audio.milestone(milestone);
      if (view.elapsed - lastCreak > Math.max(800, 3200 - tension * 2200)) {
        lastCreak = view.elapsed;
        audio.fx('creak', 0.3 + 0.5 * tension);
      }
    }

    previousPhase = view.phase;
    previousCashout = view.cashoutX100;
    previousMilestone = milestone;

    const crashAgeSec = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 14 * clamp01(1 - crashAgeSec / 0.6) ** 2 : running ? tension * 1.8 * Math.sin(view.elapsed * 0.02) : 0;

    ctx.save();
    if (shake !== 0) {
      ctx.translate((Math.random() - 0.5) * shake * 2, (Math.random() - 0.5) * shake * 2);
    }

    // 1. Basement walls & wood paneling
    ctx.fillStyle = '#221510';
    ctx.fillRect(0, 0, 960, 540);
    for (let x = 0; x < 960; x += 38) {
      ctx.fillStyle = (x / 38) % 2 === 0 ? '#341d13' : '#3c2217';
      ctx.fillRect(x, 0, 36, 420);
      ctx.fillStyle = '#1a0d08';
      ctx.fillRect(x + 36, 0, 2, 420);
    }

    // Overhead ceiling floorboards & joists
    ctx.fillStyle = '#160b06';
    ctx.fillRect(0, 0, 960, 48);
    for (let j = 0; j < 960; j += 110) {
      ctx.fillStyle = '#2c160c';
      ctx.fillRect(j, 0, 14, 52);
    }

    // Basement carpet floor
    const carpetGrad = ctx.createLinearGradient(0, 420, 0, 540);
    carpetGrad.addColorStop(0, '#1c1b22');
    carpetGrad.addColorStop(1, '#0e0d13');
    ctx.fillStyle = carpetGrad;
    ctx.fillRect(0, 420, 960, 120);
    ctx.fillStyle = '#2f2d3a';
    ctx.fillRect(0, 418, 960, 3);

    // Upstairs staircase on top right
    ctx.fillStyle = '#190e09';
    ctx.beginPath();
    ctx.moveTo(800, 48);
    ctx.lineTo(960, 48);
    ctx.lineTo(960, 260);
    ctx.lineTo(800, 360);
    ctx.closePath();
    ctx.fill();

    for (let step = 0; step < 7; step++) {
      const sx = 810 + step * 20;
      const sy = 120 + step * 34;
      ctx.fillStyle = '#4a2818';
      ctx.fillRect(sx, sy, 38, 8);
      ctx.fillStyle = '#2f180e';
      ctx.fillRect(sx, sy + 8, 38, 26);
    }

    // Footstep vibrations overhead from parents
    if (running || crashed) {
      const creakCycle = (view.elapsed * 0.006) % Math.PI;
      const footX = 460 + Math.sin(view.elapsed * 0.002) * 220;
      ctx.strokeStyle = `rgba(255, 210, 120, ${clamp01(0.2 + tension * 0.6) * Math.sin(creakCycle)})`;
      ctx.lineWidth = 2 + tension * 3;
      ctx.beginPath();
      ctx.arc(footX, 50, 20 + tension * 26, 0, Math.PI);
      ctx.stroke();

      // Dust motes falling from ceiling
      const dustCount = Math.floor(6 + tension * 18);
      ctx.fillStyle = 'rgba(230, 215, 190, 0.45)';
      for (let d = 0; d < dustCount; d++) {
        const dx = (footX + Math.sin(d * 99 + view.elapsed * 0.003) * 140) % 960;
        const dy = (52 + ((view.elapsed * 0.08 + d * 45) % 360));
        ctx.beginPath();
        ctx.arc(dx, dy, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Junk piles: empty cans, Amazon boxes, laundry hamper
    // Amazon boxes
    ctx.fillStyle = '#9b6b3e';
    ctx.fillRect(110, 380, 56, 42);
    ctx.fillRect(145, 345, 46, 38);
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(122, 396, 32, 6);
    // Pizza box stack
    const pizzaStacks = Math.min(8, 2 + Math.floor(depth * 7));
    for (let p = 0; p < pizzaStacks; p++) {
      ctx.fillStyle = p % 2 === 0 ? '#ded4c3' : '#cebeaa';
      ctx.fillRect(210, 412 - p * 10, 68, 9);
      ctx.fillStyle = '#b72828';
      ctx.fillRect(236, 414 - p * 10, 16, 5);
    }
    // Cold brew cans
    ctx.fillStyle = '#b0845a';
    ctx.fillRect(290, 412, 11, 18);
    ctx.fillRect(304, 414, 11, 16);
    ctx.fillStyle = '#e8a946';
    ctx.fillRect(290, 416, 11, 6);

    // Battlestation desk with monitors & cords
    ctx.fillStyle = '#1a1920';
    ctx.fillRect(520, 320, 160, 12);
    ctx.fillRect(540, 332, 10, 96);
    ctx.fillRect(650, 332, 10, 96);

    // Glowing main monitor
    const glowColor = cashedOut ? '#44f1a6' : crashed ? '#ff4968' : '#00e1ff';
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(544, 218, 112, 88);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 4;
    ctx.strokeRect(544, 218, 112, 88);
    ctx.fillStyle = glowColor;
    ctx.globalAlpha = 0.22 + 0.15 * Math.sin(view.elapsed * 0.008);
    ctx.fillRect(548, 222, 104, 80);
    ctx.globalAlpha = 1;

    // Second monitor rigged on ironing board if past 2.0x
    if (view.currentX100 >= 200) {
      // Ironing board legs
      ctx.strokeStyle = '#71717a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(685, 330);
      ctx.lineTo(745, 428);
      ctx.moveTo(745, 330);
      ctx.lineTo(685, 428);
      ctx.stroke();
      ctx.fillStyle = '#a1a1aa';
      ctx.fillRect(675, 326, 85, 6);
      // Rigged monitor
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(690, 240, 78, 82);
      ctx.strokeStyle = '#e11d48';
      ctx.strokeRect(690, 240, 78, 82);
      ctx.fillStyle = '#e11d48';
      ctx.globalAlpha = 0.25;
      ctx.fillRect(693, 243, 72, 76);
      ctx.globalAlpha = 1;
    }

    // 2. Protagonist on beanbag
    const bob = Math.sin(view.elapsed * 0.004) * (running ? 3 + tension * 4 : 2);
    const px = 410;
    const py = 390 + (crashed ? 18 : bob);

    // Giant squishy beanbag
    const beanbagGrad = ctx.createRadialGradient(px - 15, py + 10, 10, px, py + 10, 85);
    beanbagGrad.addColorStop(0, '#f87171');
    beanbagGrad.addColorStop(1, '#991b1b');
    ctx.fillStyle = beanbagGrad;
    ctx.beginPath();
    ctx.ellipse(px, py + 22, 92, 54, -0.06, 0, Math.PI * 2);
    ctx.fill();

    // Protagonist body in cozy fleece pajamas (light blue with pattern)
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.ellipse(px + 8, py - 6, 44, 30, 0.25, 0, Math.PI * 2);
    ctx.fill();
    // Fleece polka dots
    ctx.fillStyle = '#bae6fd';
    for (let dot = -2; dot <= 2; dot++) {
      ctx.beginPath();
      ctx.arc(px + 8 + dot * 14, py - 8 + (dot % 2) * 8, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Head & messy hair
    const headX = px - 24;
    const headY = py - 32;
    ctx.fillStyle = '#fbcfe8';
    ctx.beginPath();
    ctx.arc(headX, headY, 20, 0, Math.PI * 2);
    ctx.fill();
    // Messy bedhead hair
    ctx.fillStyle = '#451a03';
    ctx.beginPath();
    ctx.arc(headX - 4, headY - 8, 20, Math.PI, Math.PI * 2);
    ctx.arc(headX + 2, headY - 14, 12, 0, Math.PI);
    ctx.fill();

    // Expression / features
    if (crashed) {
      // Panicked eyes
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(headX + 4, headY - 4);
      ctx.lineTo(headX + 14, headY + 2);
      ctx.moveTo(headX + 4, headY + 2);
      ctx.lineTo(headX + 14, headY - 4);
      ctx.stroke();
      // Screaming mouth
      ctx.fillStyle = '#7f1d1d';
      ctx.beginPath();
      ctx.ellipse(headX + 8, headY + 9, 7, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (cashedOut) {
      // Peaceful closed eyes & chill smile
      ctx.strokeStyle = '#047857';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(headX + 8, headY - 2, 5, 0.1, Math.PI - 0.1);
      ctx.stroke();
      // Comfy smile
      ctx.beginPath();
      ctx.arc(headX + 6, headY + 6, 6, 0.2, Math.PI - 0.2);
      ctx.stroke();
    } else {
      // Normal gaming eyes staring right at screen
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(headX + 9, headY - 2, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(headX + 7, headY + 6, 4, 0.1, Math.PI - 0.1);
      ctx.stroke();
    }

    // Wireless controller in hands
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.roundRect(px + 36, py - 4, 26, 16, 6);
    ctx.fill();
    ctx.fillStyle = glowColor;
    ctx.beginPath();
    ctx.arc(px + 49, py + 4, 3, 0, Math.PI * 2);
    ctx.fill();

    // Cashout overlay: noise canceling isolation & locked latch
    if (cashedOut) {
      // Noise canceling headphones on head
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(headX, headY - 6, 22, Math.PI, 0);
      ctx.stroke();
      ctx.fillStyle = '#059669';
      ctx.fillRect(headX - 22, headY - 8, 8, 16);
      ctx.fillRect(headX + 14, headY - 8, 8, 16);

      // Safe bubble aura
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.45)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(px + 10, py, 115, 80, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Top latch badge
      ctx.fillStyle = 'rgba(6, 78, 59, 0.88)';
      ctx.beginPath();
      ctx.roundRect(40, 68, 260, 48, 10);
      ctx.fill();
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#a7f3d0';
      ctx.font = '700 16px ui-monospace, monospace';
      ctx.fillText('🔒 BASEMENT LATCH SECURED', 56, 98);
    }

    // 3. Crash scene: Mom kicking door open with vacuum & eviction notice
    if (crashed) {
      // Red alarm lighting
      ctx.fillStyle = `rgba(239, 68, 68, ${0.28 * clamp01(1 - crashAgeSec * 0.4)})`;
      ctx.fillRect(0, 0, 960, 540);

      const momX = 810 - Math.min(60, crashAgeSec * 90);
      const momY = 160 + Math.min(50, crashAgeSec * 60);

      // Mom figure bursting down
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.ellipse(momX, momY, 26, 42, -0.3, 0, Math.PI * 2);
      ctx.fill();
      // Mom head with hair curlers
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(momX - 12, momY - 42, 17, 0, Math.PI * 2);
      ctx.fill();
      // Curlers
      ctx.fillStyle = '#ec4899';
      ctx.beginPath();
      ctx.arc(momX - 22, momY - 48, 5, 0, Math.PI * 2);
      ctx.arc(momX - 12, momY - 60, 5, 0, Math.PI * 2);
      ctx.arc(momX - 2, momY - 48, 5, 0, Math.PI * 2);
      ctx.fill();

      // Eviction Notice Clipboard
      ctx.save();
      ctx.translate(momX - 36, momY - 14);
      ctx.rotate(-0.35 + Math.sin(crashAgeSec * 20) * 0.1);
      ctx.fillStyle = '#78350f';
      ctx.fillRect(0, 0, 36, 46);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(3, 4, 30, 38);
      ctx.fillStyle = '#dc2626';
      ctx.font = '700 8px ui-monospace, monospace';
      ctx.fillText('RENT DUE!', 5, 16);
      ctx.restore();

      // Vacuum cleaner / leaf blower nozzle blasting air
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(momX + 10, momY + 10);
      ctx.lineTo(momX - 60, momY + 45);
      ctx.stroke();

      // Flying chore papers and wind gusts
      for (let w = 0; w < 7; w++) {
        const wx = momX - 70 - ((crashAgeSec * 620 + w * 85) % 520);
        const wy = momY + 40 + Math.sin(w * 13 + crashAgeSec * 14) * 60;
        ctx.fillStyle = 'rgba(254, 240, 138, 0.85)';
        ctx.fillRect(wx, wy, 16, 20);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(wx + 25, wy + 10);
        ctx.lineTo(wx - 25, wy + 10);
        ctx.stroke();
      }
    }

    // 4. Multiplier and HUD Displays
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';

    // Game Title & tag
    ctx.fillStyle = '#fef08a';
    ctx.font = '800 24px system-ui, sans-serif';
    ctx.fillText('BASEMENT NEST RUN', 42, 42);
    ctx.fillStyle = '#a8a29e';
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillText('DODGE CHORES & PARENTAL RENT DEMANDS', 300, 39);

    // Huge Multiplier Display
    const multColor = cashedOut ? '#34d399' : crashed ? '#f87171' : '#38bdf8';
    ctx.textAlign = 'center';
    ctx.fillStyle = multColor;
    const multPulse = running ? 1 + tension * 0.12 * Math.sin(view.elapsed * 0.01) : 1;
    ctx.font = `900 ${Math.round(84 * multPulse)}px ui-monospace, monospace`;
    ctx.fillText(formatX(view.currentX100), 480, 154);

    // Current Milestone or Status banner
    const activeMilestone = running ? MILESTONES[milestone - 1] : undefined;
    const bannerText = crashed
      ? '💥 MOM KICKED THE DOOR OPEN WITH VACUUM & EVICTION LEASE!'
      : cashedOut
      ? '🎧 SWEET SILENCE: UNDETECTED IN GUEST BATHROOM WITH LEFTOVERS'
      : (activeMilestone?.[1] ?? (running ? 'Fortifying the battlestation...' : 'Lounging on childhood beanbag'));

    ctx.font = '600 20px system-ui, sans-serif';
    ctx.fillStyle = cashedOut ? '#a7f3d0' : crashed ? '#fca5a5' : '#fde047';
    ctx.fillText(bannerText, 480, 196, 880);

    // Stake line
    const [lineText, lineCol] = (() => {
      if (cashedOut) return [`Cashed out at ${formatX(view.cashoutX100!)} · Isolated in peace`, '#34d399'];
      if (view.stake === null) return [crashed ? 'Lease arrived · Watched round collapse' : 'Watching cozy basement chill', '#94a3b8'];
      if (crashed) return [`Busted! Mom caught your ${credits(view.stake)} stake`, '#ef4444'];
      return [`Defending beanbag · ${credits(view.stake)} riding`, '#38bdf8'];
    })();

    ctx.font = '600 17px system-ui, sans-serif';
    ctx.fillStyle = lineCol;
    ctx.fillText(lineText, 480, 508, 860);

    ctx.restore();
  }

  return { draw };
}
