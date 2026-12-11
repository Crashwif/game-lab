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
  bg: '#080614',
  grid: '#2d1b69',
  serverDark: '#0e111a',
  serverEdge: '#1e2638',
  neonCyan: '#00f0ff',
  neonMagenta: '#ff2a85',
  neonOrange: '#ff8400',
  neonGreen: '#00ff9d',
  gold: '#ffcf33',
  text: '#f2f5fb',
  muted: '#8e9aaf',
  crashed: '#ff3b5c',
  cashedOut: '#00ff9d',
};

const MILESTONES: [x100: number, caption: string][] = [
  [120, 'Electricity meter starts spinning backwards'],
  [150, 'First $100B invoice arrives marked overdue'],
  [200, 'Congressional interns deliver antitrust subpoenas'],
  [250, 'Fleece vest begins smoking from heat'],
  [300, 'Open-weight models release identical weights'],
  [500, 'Drafting antitrust exemption on a cocktail napkin'],
  [1000, 'Megawatt sub-station glows bright neon cherry'],
  [10000, 'TIME Magazine camera zooms in on confession'],
  [100000, 'National power grid diverted entirely to one prompt'],
  [1000000, 'Sovereign AI monopoly declared by executive order'],
];

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const popFont = (w: number, sz: number, pop: number) => `${w} ${Math.round(sz * (1 + 0.25 * pop * pop))}px system-ui, sans-serif`;

function stakeLine(view: SceneView): [text: string, colour: string] {
  const crashed = view.phase === 'crashed';
  if (view.cashoutX100 !== null) {
    return [`Immunity secured at ${formatX(view.cashoutX100)} · ${crashed ? 'monopoly granted' : 'helicopter airborne'}`, COLOURS.cashedOut];
  }
  if (view.stake === null) {
    return [crashed ? 'Blackout erupted · observer unharmed' : 'Observing DC hearing · 0 credits at risk', COLOURS.muted];
  }
  if (crashed) return [`Bailiffs severed power · ${credits(view.stake)} liquidated`, COLOURS.crashed];
  return [`Lobbying in session · ${credits(view.stake)} committed`, COLOURS.neonCyan];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'synthwave', crash: 'static' });

  let previousPhase: SceneView['phase'] | null = null;
  let previousCashout: number | null = null;
  let previousMilestone = 0;
  let lastZapTick = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(view.currentX100 / 100) / 3);

    audio.update(view.phase, tension);

    const milestoneIndex = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;

    if (previousPhase !== null && running && view.cashoutX100 !== null && previousCashout === null) {
      audio.cashout();
      audio.fx('kaching', 0.9);
      audio.fx('engine', 0.8);
    }
    if (crashed && previousPhase !== 'crashed') {
      audio.crash('static', previousPhase === null || view.crashAge > 1500);
      audio.fx('zap', 1.0);
    }
    if (running && previousPhase === 'running') {
      if (milestoneIndex > previousMilestone) {
        audio.milestone(milestoneIndex);
        audio.fx(milestoneIndex >= 7 ? 'camera' : 'notify', 0.7);
      }
      if (tension > 0.4 && now - lastZapTick > 700 - tension * 400) {
        audio.fx('buzz', 0.25 + 0.35 * tension);
        lastZapTick = now;
      }
    }

    previousPhase = view.phase;
    previousCashout = view.cashoutX100;
    previousMilestone = milestoneIndex;

    const crashAgeSec = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 14 * clamp01(1 - crashAgeSec / 0.8) ** 2 : tension * 2.2 * Math.sin(now * 0.04);
    const pop = (x100: number) => (running ? clamp01(1 - Math.log(view.currentX100 / x100) / 0.06) : 0);

    ctx.save();
    ctx.translate(shake * Math.sin(now * 0.09), shake * Math.cos(now * 0.08));

    // 1. Synthwave Datacenter Backdrop
    const bgGrad = ctx.createLinearGradient(0, 0, 0, 540);
    bgGrad.addColorStop(0, crashed ? '#050308' : '#0a061b');
    bgGrad.addColorStop(0.65, crashed ? '#14050d' : '#170c36');
    bgGrad.addColorStop(1, crashed ? '#0a0104' : '#2b0938');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 960, 540);

    // Grid Floor
    ctx.strokeStyle = crashed ? 'rgba(255, 40, 80, 0.2)' : 'rgba(0, 240, 255, 0.25)';
    ctx.lineWidth = 1.5;
    const horizon = 320;
    for (let x = -400; x <= 1360; x += 110) {
      ctx.beginPath();
      ctx.moveTo(x, 540);
      ctx.lineTo(480 + (x - 480) * 0.15, horizon);
      ctx.stroke();
    }
    for (let y = horizon; y <= 540; y += 38) {
      const p = (y - horizon) / (540 - horizon);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(960, y);
      ctx.globalAlpha = 0.15 + p * 0.35;
      ctx.stroke();
      ctx.globalAlpha = 1.0;
    }

    // 2. Liquid-Cooled Server Racks Left & Right
    const rackW = 140;
    const drawServerStack = (x: number, flip: boolean) => {
      ctx.fillStyle = COLOURS.serverDark;
      ctx.fillRect(x, 140, rackW, 310);
      ctx.strokeStyle = COLOURS.serverEdge;
      ctx.lineWidth = 2;
      ctx.strokeRect(x, 140, rackW, 310);

      // Blinking GPU nodes
      for (let row = 0; row < 6; row++) {
        const ry = 155 + row * 48;
        ctx.fillStyle = '#0a0d14';
        ctx.fillRect(x + 10, ry, rackW - 20, 36);

        // Activity LEDs
        const blink = Math.sin(now * 0.015 + row * 1.7) > 0;
        ctx.fillStyle = crashed
          ? '#220005'
          : blink
          ? (tension > 0.6 ? COLOURS.neonMagenta : COLOURS.neonCyan)
          : '#0b404d';
        for (let led = 0; led < 5; led++) {
          ctx.beginPath();
          ctx.arc(x + 22 + led * 14, ry + 18, 3, 0, Math.PI * 2);
          ctx.fill();
        }

        // Cooling pipe & liquid glow
        const pipeGlow = tension > 0.7 ? COLOURS.neonOrange : COLOURS.neonCyan;
        ctx.strokeStyle = crashed ? '#441118' : pipeGlow;
        ctx.lineWidth = 3;
        ctx.beginPath();
        const px = flip ? x + rackW - 20 : x + 96;
        ctx.moveTo(px, ry);
        ctx.lineTo(px, ry + 36);
        ctx.stroke();
      }
    };
    drawServerStack(40, false);
    drawServerStack(780, true);

    // Overheating steam / spark whip across racks
    if (tension > 0.3 && !crashed) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
      for (let s = 0; s < 4; s++) {
        const sx = 110 + s * 240;
        const sy = 160 - ((now * 0.08 + s * 50) % 70);
        ctx.beginPath();
        ctx.arc(sx, sy, 8 + tension * 10, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 3. Digital GPU Debt Banner Overhead
    const debtBillion = Math.floor(view.currentX100 * 0.95);
    ctx.fillStyle = 'rgba(10, 8, 24, 0.85)';
    ctx.fillRect(280, 50, 400, 36);
    ctx.strokeStyle = crashed ? COLOURS.crashed : (tension > 0.5 ? COLOURS.neonOrange : COLOURS.gold);
    ctx.lineWidth = 2;
    ctx.strokeRect(280, 50, 400, 36);
    ctx.fillStyle = crashed ? COLOURS.crashed : COLOURS.gold;
    ctx.font = '700 16px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`CUMULATIVE GPU DEBT: $${debtBillion.toLocaleString()}B`, 480, 74);

    // 4. Golden Senate Hearing Podium & Sweating Founder
    const podiumX = 480;
    const podiumY = 340;

    // Founder Head & Wrinkled Fleece Vest
    const typingPhase = Math.sin(view.elapsed * 0.035);
    const headBob = Math.sin(view.elapsed * 0.018) * (2 + tension * 4);

    // Head
    ctx.fillStyle = '#ffcca6';
    ctx.beginPath();
    ctx.arc(podiumX, podiumY - 76 + headBob, 25, 0, Math.PI * 2);
    ctx.fill();

    // Hair
    ctx.fillStyle = '#4a3b32';
    ctx.beginPath();
    ctx.arc(podiumX, podiumY - 86 + headBob, 26, Math.PI, Math.PI * 2);
    ctx.fill();

    // Wrinkled fleece vest (Torso)
    ctx.fillStyle = '#223843'; // Fleece dark teal-navy
    ctx.beginPath();
    ctx.moveTo(podiumX - 32, podiumY - 50 + headBob);
    ctx.lineTo(podiumX + 32, podiumY - 50 + headBob);
    ctx.lineTo(podiumX + 28, podiumY - 4);
    ctx.lineTo(podiumX - 28, podiumY - 4);
    ctx.closePath();
    ctx.fill();
    // Vest Zipper
    ctx.strokeStyle = '#8d99ae';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(podiumX, podiumY - 50 + headBob);
    ctx.lineTo(podiumX, podiumY - 4);
    ctx.stroke();

    // Frantic Typing Arms
    ctx.fillStyle = '#ffcca6';
    ctx.beginPath();
    ctx.arc(podiumX - 36, podiumY - 18 + typingPhase * 6, 8, 0, Math.PI * 2);
    ctx.arc(podiumX + 36, podiumY - 18 - typingPhase * 6, 8, 0, Math.PI * 2);
    ctx.fill();

    // Golden Podium
    const podGrad = ctx.createLinearGradient(podiumX - 60, 0, podiumX + 60, 0);
    podGrad.addColorStop(0, '#8c6e17');
    podGrad.addColorStop(0.5, '#ffd24d');
    podGrad.addColorStop(1, '#664e0a');
    ctx.fillStyle = podGrad;
    ctx.fillRect(podiumX - 60, podiumY - 4, 120, 110);
    ctx.fillStyle = '#42330a';
    ctx.fillRect(podiumX - 52, podiumY + 12, 104, 86);
    // Seal of "Senate AI Inquiry"
    ctx.strokeStyle = '#ffd24d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(podiumX, podiumY + 54, 24, 0, Math.PI * 2);
    ctx.stroke();

    // Laptop on Podium
    ctx.fillStyle = '#adb5bd';
    ctx.fillRect(podiumX - 28, podiumY - 14, 56, 10);
    ctx.fillStyle = '#00f0ff';
    ctx.fillRect(podiumX - 22, podiumY - 32, 44, 20);

    // Sweat Drops flying when high tension
    if (tension > 0.25 && !crashed && view.cashoutX100 === null) {
      ctx.fillStyle = '#5bc0be';
      const sweatCount = Math.floor(tension * 6);
      for (let sw = 0; sw < sweatCount; sw++) {
        const swAngle = now * 0.01 + sw * 2.1;
        const swX = podiumX + Math.cos(swAngle) * (34 + sw * 8);
        const swY = podiumY - 70 + Math.sin(swAngle * 1.5) * 16;
        ctx.beginPath();
        ctx.arc(swX, swY, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 5. Cashout or Crashed Visual Overlays
    if (view.cashoutX100 !== null) {
      // Emergency Monopoly Bill Signed / Helicopter Ascending
      ctx.fillStyle = 'rgba(0, 255, 157, 0.15)';
      ctx.fillRect(0, 0, 960, 540);

      // Gold Exemption Document Stamp
      ctx.save();
      ctx.translate(podiumX, 220);
      ctx.rotate(-0.08);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-140, -45, 280, 90);
      ctx.strokeStyle = COLOURS.gold;
      ctx.lineWidth = 4;
      ctx.strokeRect(-140, -45, 280, 90);
      ctx.fillStyle = '#09794d';
      ctx.font = '800 20px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('EMERGENCY ANTITRUST IMMUNITY', 0, -10);
      ctx.font = '700 13px system-ui, sans-serif';
      ctx.fillStyle = '#222';
      ctx.fillText(`EXECUTED AT ${formatX(view.cashoutX100)} · OFF TO PRIVATE ISLAND`, 0, 18);
      ctx.restore();
    } else if (crashed) {
      // Pitch Darkness / Blown power grid / Bailiffs
      const strobe = Math.sin(crashAgeSec * 35) > 0.3;
      ctx.fillStyle = strobe ? 'rgba(255, 0, 60, 0.25)' : 'rgba(0, 0, 0, 0.78)';
      ctx.fillRect(0, 0, 960, 540);

      // Whipping Sparking Wires
      ctx.strokeStyle = '#fffb96';
      ctx.lineWidth = 3;
      for (let w = 0; w < 3; w++) {
        ctx.beginPath();
        ctx.moveTo(100 + w * 360, 0);
        ctx.lineTo(130 + w * 360 + Math.sin(crashAgeSec * 40 + w) * 50, 180 + w * 30);
        ctx.stroke();
      }

      // Repo Agents Unplugging Racks (Silhouettes)
      ctx.fillStyle = '#05070a';
      // Left bailiff
      ctx.fillRect(190, 310, 40, 130);
      ctx.beginPath();
      ctx.arc(210, 290, 18, 0, Math.PI * 2);
      ctx.fill();
      // Right bailiff pulling cord
      ctx.fillRect(720, 320, 40, 120);
      ctx.beginPath();
      ctx.arc(740, 300, 18, 0, Math.PI * 2);
      ctx.fill();
    }

    // 6. HUD Header & Center Multiplier
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Game Title & Subtitle
    ctx.fillStyle = COLOURS.text;
    ctx.font = '800 36px system-ui, sans-serif';
    ctx.fillText('COMPUTE FREEZE', 480, 108);
    ctx.font = '600 14px ui-monospace, monospace';
    ctx.fillStyle = crashed ? COLOURS.crashed : COLOURS.neonCyan;
    ctx.fillText('LOBBY CONGRESS · FREEZE OPEN-SOURCE · BEAT THE $900B BILL', 480, 138);

    // Main Multiplier Readout
    const punch = crashed ? (1 - clamp01((crashAgeSec - 0.1) / 0.3)) ** 2 : 0;
    ctx.fillStyle = crashed ? COLOURS.crashed : (view.cashoutX100 !== null ? COLOURS.cashedOut : COLOURS.text);
    ctx.font = `800 ${Math.round(82 * (1 + 0.18 * punch + 0.08 * depth))}px ui-monospace, monospace`;
    ctx.fillText(formatX(view.currentX100), 480, 195);

    // Milestone ticker caption
    const passedMilestone = running ? MILESTONES[milestoneIndex - 1] : undefined;
    const milestoneCaption = passedMilestone ? passedMilestone[1] : (crashed ? 'POWER GRID OVERLOADED · RACKS SEIZED' : 'Lobbyists drafting urgent tech moratorium...');
    const popVal = passedMilestone ? pop(passedMilestone[0]) : 0;

    ctx.fillStyle = crashed ? COLOURS.crashed : (view.cashoutX100 !== null ? COLOURS.cashedOut : COLOURS.gold);
    ctx.font = popFont(600, 22, popVal);
    ctx.fillText(milestoneCaption, 480, 465, 880);

    // Player Stake Line
    const [statusText, statusCol] = stakeLine(view);
    ctx.fillStyle = statusCol;
    ctx.font = '600 18px system-ui, sans-serif';
    ctx.fillText(statusText, 480, 502, 880);

    ctx.restore();
  }

  return { draw };
}
