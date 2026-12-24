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
  [120, 'First sedan crosses double yellow lines'],
  [150, 'Aggressive sports sedan tailgates headlights'],
  [200, 'Delivery van brakes with zero brake lights'],
  [250, 'Sunset strip turns into four-way gridlock'],
  [300, 'Tour bus attempts sudden three-point U-turn'],
  [500, 'Police cruiser joins the chaotic drift wave'],
  [1000, 'Ocean bridge bottleneck threaded at top speed'],
  [10000, 'Gridlocked expressway cleared by sheer swerves'],
  [100000, 'NPC pathfinding breaks and clears the asphalt'],
  [1000000, 'Open coastal straightaway achieved forever'],
];

const COLOURS = {
  skyTop: '#0c0721',
  skyBottom: '#ff2a85',
  sunTop: '#ffe156',
  sunBottom: '#ff0055',
  ocean: '#0a1638',
  road: '#121224',
  neonPink: '#ff2e93',
  neonCyan: '#00f3ff',
  neonYellow: '#ffea00',
  crashed: '#ff3366',
  cashedOut: '#00ffc8',
  text: '#ffffff',
  muted: '#b8c7e0',
};

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function stakeLine(view: SceneView): [string, string] {
  const crashed = view.phase === 'crashed';
  if (view.cashoutX100 !== null) {
    return [`Coastal ramp clear at ${formatX(view.cashoutX100)} · clean drift exit!`, COLOURS.cashedOut];
  }
  if (view.stake === null) {
    return [crashed ? 'Minivan totaled the lane · no credits lost' : 'Spectating traffic · no credits riding', COLOURS.muted];
  }
  if (crashed) return [`T-boned! Your ${credits(view.stake)} vanished in the pileup`, COLOURS.crashed];
  return [`Thread the needle · ${credits(view.stake)} in play`, COLOURS.neonCyan];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'synthwave', crash: 'shatter' });

  let previousPhase: SceneView['phase'] | null = null;
  let previousCashout: number | null = null;
  let previousMilestone = 0;
  let lastSwerveBeat = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, _now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const tension = clamp01(1 - 100 / view.currentX100);
    const speed = running ? 1 + tension * 2.5 : crashed ? 0.1 : 0.4;
    const roadTime = view.elapsed * 0.001 * speed;
    const milestoneIdx = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;

    audio.update(view.phase, tension);

    if (previousPhase !== null && running && view.cashoutX100 !== null && previousCashout === null) {
      audio.cashout();
      audio.fx('kaching', 0.8);
    }
    if (crashed && previousPhase !== 'crashed') {
      audio.crash('shatter', previousPhase === null || view.crashAge > 1500);
      audio.fx('boom', 0.9);
      audio.fx('splash', 0.7);
    }
    if (running && previousPhase === 'running') {
      if (milestoneIdx > previousMilestone) {
        audio.milestone(milestoneIdx);
        if (milestoneIdx >= 5) audio.fx('siren', 0.7);
        else audio.fx('whoosh', 0.6);
      }
      const swerveBeat = Math.floor(roadTime * 1.8);
      if (swerveBeat > lastSwerveBeat && view.cashoutX100 === null) {
        audio.fx('whoosh', 0.25 + 0.35 * tension);
      }
      lastSwerveBeat = swerveBeat;
    }

    previousPhase = view.phase;
    previousCashout = view.cashoutX100;
    previousMilestone = milestoneIdx;

    const crashAgeSec = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 14 * clamp01(1 - crashAgeSec / 0.5) ** 2 : 0;
    const shakeX = shake * Math.sin(crashAgeSec * 65);
    const shakeY = shake * Math.cos(crashAgeSec * 48);

    ctx.save();
    ctx.translate(shakeX, shakeY);

    // Sky gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, 300);
    skyGrad.addColorStop(0, COLOURS.skyTop);
    skyGrad.addColorStop(0.7, '#380c44');
    skyGrad.addColorStop(1, COLOURS.skyBottom);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, 960, 300);

    // Synthwave Sun
    const sunY = 190;
    const sunR = 82;
    const sunGrad = ctx.createLinearGradient(0, sunY - sunR, 0, sunY + sunR);
    sunGrad.addColorStop(0, COLOURS.sunTop);
    sunGrad.addColorStop(1, COLOURS.sunBottom);
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(480, sunY, sunR, 0, Math.PI * 2);
    ctx.fill();

    // Sun horizontal scanlines
    ctx.fillStyle = COLOURS.skyTop;
    for (let i = 0; i < 7; i++) {
      const sliceY = sunY - 10 + i * 14;
      ctx.fillRect(480 - sunR, sliceY, sunR * 2, 2.5 + i * 1.2);
    }

    // Distant ocean / skyline
    const oceanGrad = ctx.createLinearGradient(0, 240, 0, 280);
    oceanGrad.addColorStop(0, '#ff4785');
    oceanGrad.addColorStop(0.4, COLOURS.ocean);
    oceanGrad.addColorStop(1, '#050a1c');
    ctx.fillStyle = oceanGrad;
    ctx.fillRect(0, 240, 960, 45);

    // Palm tree silhouettes along ocean horizon
    ctx.fillStyle = '#0a081e';
    for (let px = 30; px < 960; px += 115) {
      const ph = 265;
      ctx.beginPath();
      ctx.moveTo(px, ph);
      ctx.quadraticCurveTo(px + 4, ph - 25, px + 10, ph - 42);
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#080518';
      ctx.stroke();
      // Fronds
      for (const [dx, dy] of [[-18, -10], [18, -12], [-12, -2], [14, -2], [0, -18]]) {
        ctx.beginPath();
        ctx.moveTo(px + 10, ph - 42);
        ctx.quadraticCurveTo(px + 10 + dx * 0.5, ph - 42 + dy - 4, px + 10 + dx, ph - 42 + dy);
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }

    // Road bridge perspective
    const roadTopY = 270;
    const roadBotY = 540;
    ctx.fillStyle = COLOURS.road;
    ctx.beginPath();
    ctx.moveTo(370, roadTopY);
    ctx.lineTo(590, roadTopY);
    ctx.lineTo(960, roadBotY);
    ctx.lineTo(0, roadBotY);
    ctx.closePath();
    ctx.fill();

    // Road glowing side rails (neon cyan/pink)
    ctx.lineWidth = 5;
    ctx.strokeStyle = COLOURS.neonCyan;
    ctx.beginPath();
    ctx.moveTo(370, roadTopY);
    ctx.lineTo(0, roadBotY);
    ctx.stroke();

    ctx.strokeStyle = COLOURS.neonPink;
    ctx.beginPath();
    ctx.moveTo(590, roadTopY);
    ctx.lineTo(960, roadBotY);
    ctx.stroke();

    // Perspective highway lane dashes (4 lanes)
    const laneDivs = [-0.5, 0, 0.5];
    ctx.lineWidth = 3;
    ctx.strokeStyle = COLOURS.neonYellow;
    ctx.setLineDash([20, 24]);
    ctx.lineDashOffset = -roadTime * 180;
    for (const lane of laneDivs) {
      const topX = 480 + lane * 110;
      const botX = 480 + lane * 480;
      ctx.beginPath();
      ctx.moveTo(topX, roadTopY);
      ctx.lineTo(botX, roadBotY);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Swerving NPC traffic
    const npcs = [
      { id: 1, baseLane: -0.65, color: '#f5b000', label: 'TAXI', speedOff: 0.8 },
      { id: 2, baseLane: 0.35, color: '#00e1ff', label: 'VAN', speedOff: 1.1 },
      { id: 3, baseLane: -0.15, color: '#39ff14', label: 'MOPED', speedOff: 0.6 },
    ];

    for (let i = 0; i < npcs.length; i++) {
      const npc = npcs[i]!;
      const t = (roadTime * npc.speedOff + i * 0.37) % 1;
      const npcY = roadTopY + t * 190;
      const scale = 0.3 + t * 0.7;
      const erraticSwerve = Math.sin(roadTime * 4 + i * 2.1) * (30 + 80 * tension);
      const laneSpread = 110 + t * 370;
      const npcX = 480 + npc.baseLane * laneSpread + erraticSwerve;

      // Draw NPC car
      ctx.save();
      ctx.translate(npcX, npcY);
      ctx.scale(scale, scale);
      ctx.fillStyle = npc.color;
      ctx.beginPath();
      ctx.roundRect(-24, -14, 48, 28, 6);
      ctx.fill();
      // NPC tail lights
      ctx.fillStyle = '#ff1133';
      ctx.fillRect(-22, 6, 12, 6);
      ctx.fillRect(10, 6, 12, 6);
      // Windshield
      ctx.fillStyle = '#112233';
      ctx.fillRect(-18, -10, 36, 10);
      ctx.restore();
    }

    // Protagonist sports coupe position and swerving
    const playerSwerve = Math.sin(view.elapsed * 0.007) * (38 + 50 * tension);
    const escaped = view.cashoutX100 !== null;
    const coupeTargetX = escaped ? 760 : crashed ? 500 : 480 + playerSwerve;
    const coupeY = 440;

    // Protagonist Coupe Body
    ctx.save();
    ctx.translate(coupeTargetX, coupeY);

    if (escaped) {
      // Golden / cyan exit glow
      ctx.shadowColor = COLOURS.cashedOut;
      ctx.shadowBlur = 35;
    }

    // Exhaust boost flames
    if (running && !escaped) {
      const flameLen = 14 + 28 * tension + Math.sin(view.elapsed * 0.05) * 8;
      ctx.fillStyle = '#00ffff';
      ctx.beginPath();
      ctx.moveTo(-24, 28);
      ctx.lineTo(-18, 28 + flameLen);
      ctx.lineTo(-12, 28);
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(12, 28);
      ctx.lineTo(18, 28 + flameLen);
      ctx.lineTo(24, 28);
      ctx.fill();
    }

    // Underglow
    ctx.fillStyle = escaped ? 'rgba(0, 255, 200, 0.45)' : 'rgba(255, 46, 147, 0.5)';
    ctx.beginPath();
    ctx.ellipse(0, 24, 60, 16, 0, 0, Math.PI * 2);
    ctx.fill();

    // Main Coupe Body (Neon Purple Wedge)
    ctx.fillStyle = '#2a0845';
    ctx.beginPath();
    ctx.roundRect(-46, -16, 92, 44, 8);
    ctx.fill();

    // Magenta top highlights
    const coupeGrad = ctx.createLinearGradient(0, -32, 0, 24);
    coupeGrad.addColorStop(0, '#c71585');
    coupeGrad.addColorStop(0.5, '#7b1fa2');
    coupeGrad.addColorStop(1, '#4a148c');
    ctx.fillStyle = coupeGrad;
    ctx.beginPath();
    ctx.moveTo(-36, 20);
    ctx.lineTo(-44, 4);
    ctx.lineTo(-30, -32);
    ctx.lineTo(30, -32);
    ctx.lineTo(44, 4);
    ctx.lineTo(36, 20);
    ctx.closePath();
    ctx.fill();

    // Rear windshield tinted glass
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(-26, -6);
    ctx.lineTo(-20, -28);
    ctx.lineTo(20, -28);
    ctx.lineTo(26, -6);
    ctx.closePath();
    ctx.fill();

    // Neon Cyber Taillight Strip
    ctx.fillStyle = escaped ? COLOURS.cashedOut : COLOURS.neonPink;
    ctx.fillRect(-38, 12, 76, 8);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-32, 14, 64, 4);

    // GT Wing Spoiler
    ctx.fillStyle = '#110022';
    ctx.fillRect(-48, -2, 96, 5);
    ctx.fillRect(-36, -2, 6, 10);
    ctx.fillRect(30, -2, 6, 10);

    ctx.restore();

    // Crash Event: Beat-up grocery wagon sideways T-bone & Fire hydrant burst
    if (crashed) {
      const burstAge = clamp01(crashAgeSec / 1.5);
      // Minivan hooked hard 90 degrees
      ctx.save();
      ctx.translate(500, 420);
      ctx.rotate(-0.85);
      ctx.fillStyle = '#5c6b73';
      ctx.beginPath();
      ctx.roundRect(-50, -26, 100, 52, 6);
      ctx.fill();
      ctx.fillStyle = '#ffe066'; // taxi/grocery wagon decal
      ctx.fillRect(-45, -6, 90, 10);
      ctx.restore();

      // Fire Hydrant blast
      ctx.fillStyle = 'rgba(120, 220, 255, 0.85)';
      for (let p = 0; p < 12; p++) {
        const spread = (p - 6) * 16;
        const h = 80 + (p % 4) * 35;
        ctx.beginPath();
        ctx.arc(coupeTargetX - 60 + spread, coupeY - 30 - h * burstAge, 10 + burstAge * 14, 0, Math.PI * 2);
        ctx.fill();
      }

      // Shatter screen overlay
      ctx.strokeStyle = 'rgba(255, 255, 255, ' + (1 - burstAge) + ')';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(coupeTargetX, coupeY);
      ctx.lineTo(coupeTargetX - 180, coupeY - 220);
      ctx.moveTo(coupeTargetX, coupeY);
      ctx.lineTo(coupeTargetX + 210, coupeY - 170);
      ctx.moveTo(coupeTargetX, coupeY);
      ctx.lineTo(coupeTargetX - 90, coupeY + 80);
      ctx.moveTo(coupeTargetX, coupeY);
      ctx.lineTo(coupeTargetX + 130, coupeY + 60);
      ctx.stroke();

      ctx.fillStyle = 'rgba(255, 30, 80, ' + 0.3 * (1 - burstAge) + ')';
      ctx.fillRect(0, 0, 960, 540);
    }

    // Cashout escape toll / bypass sign
    if (escaped) {
      ctx.fillStyle = 'rgba(0, 255, 200, 0.2)';
      ctx.fillRect(660, 310, 280, 140);
      ctx.strokeStyle = COLOURS.cashedOut;
      ctx.lineWidth = 3;
      ctx.strokeRect(660, 310, 280, 140);

      ctx.fillStyle = COLOURS.cashedOut;
      ctx.font = '700 24px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('COASTAL BYPASS EXIT', 800, 355);
      ctx.font = '600 16px system-ui, sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText('TOLL CLEARED · TRANQUIL OCEAN', 800, 395);
    }

    // HUD & Multiplier Readout
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Game Title
    ctx.fillStyle = COLOURS.neonPink;
    ctx.font = '900 26px system-ui, sans-serif';
    ctx.letterSpacing = '3px';
    ctx.fillText('VICE LANE CUTTER', 480, 36);

    ctx.fillStyle = COLOURS.muted;
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillText('SUNSET HIGHWAY GRIDLOCK SURVIVOR', 480, 64);

    // Multiplier Callout
    const numColor = crashed ? COLOURS.crashed : escaped ? COLOURS.cashedOut : COLOURS.text;
    ctx.fillStyle = numColor;
    ctx.shadowColor = numColor;
    ctx.shadowBlur = 24;
    ctx.font = '900 86px ui-monospace, monospace';
    ctx.fillText(formatX(view.currentX100), 480, 128);
    ctx.shadowBlur = 0;

    // Milestone / Phase notification ribbon
    const milestoneEntry = running ? MILESTONES[milestoneIdx - 1] : undefined;
    const bannerText = milestoneEntry
      ? milestoneEntry[1]
      : view.phase === 'crashed'
      ? '90° MINIVAN CUTOFF · WATER HYDRANT IMPACT'
      : view.phase === 'betting'
      ? 'READY AT THE TOLL BOOTH'
      : 'PACING COASTAL EXPRESSWAY';

    ctx.fillStyle = 'rgba(10, 8, 30, 0.75)';
    ctx.fillRect(160, 180, 640, 34);
    ctx.strokeStyle = crashed ? COLOURS.crashed : COLOURS.neonCyan;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(160, 180, 640, 34);

    ctx.fillStyle = crashed ? COLOURS.crashed : COLOURS.neonYellow;
    ctx.font = '700 16px system-ui, sans-serif';
    ctx.fillText(bannerText, 480, 197);

    // Stake line
    const [line, color] = stakeLine(view);
    ctx.fillStyle = color;
    ctx.font = '700 21px system-ui, sans-serif';
    ctx.fillText(line, 480, 508);

    ctx.restore();
  }

  return { draw };
}
