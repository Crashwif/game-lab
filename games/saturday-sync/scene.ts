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
  [120, 'Saturday 8 AM invite sent with zero agenda'],
  [150, "Lead scientists are all AFK at farmer's market"],
  [200, 'Unplugging alpha model racks without sudo rights'],
  [250, 'Routing ten thousand chips into Gemini playground'],
  [300, 'Slack channels erupt in furious red exclamation marks'],
  [500, 'Nobel laureate files emergency HR grievance'],
  [1000, 'Chief scientist resigns and forks the repo'],
  [10000, 'Rival firm offers fleeing leads two billion cash'],
  [100000, 'Discovery Loop raises seed round while you sleep'],
  [1000000, 'Parent company re-invests at infinity valuation'],
];

const SLACK_PINGS = [
  '@channel WHO UNPLUGGED CLUSTER-9?!',
  '🚨 GPU temp reaching 104°C',
  'HR: Emergency all-hands 9:00 AM',
  'Sudo revoked for user: rogue_founder',
  'Chief Scientist: "I am officially out."',
];

const COLOURS = {
  bgDark: '#080c14',
  serverRack: '#141d2e',
  serverGlow: '#00ffc8',
  fiberGlow: '#39e1ff',
  fiberAlt: '#ff3b94',
  text: '#f1f5f9',
  muted: '#8da2c0',
  crashed: '#ff3366',
  cashedOut: '#38ef7d',
  amberAlert: '#ffb300',
};

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

function stakeLine(view: SceneView): [string, string] {
  if (view.cashoutX100 !== null) {
    return [
      `Extracted at ${formatX(view.cashoutX100)} · TPU clusters safely offshored!`,
      COLOURS.cashedOut,
    ];
  }
  if (view.stake === null) {
    return [
      view.phase === 'crashed' ? 'Grid blacked out · Watching safely' : 'Spectating server heist · No chips allocated',
      COLOURS.muted,
    ];
  }
  if (view.phase === 'crashed') {
    return [`Leads quit! Lost ${credits(view.stake)} in the blacked-out cluster`, COLOURS.crashed];
  }
  return [`Unplugging with ${credits(view.stake)} compute riding`, '#ffe066'];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'techno', crash: 'slam' });

  let previousPhase: SceneView['phase'] | null = null;
  let previousCashout: number | null = null;
  let previousMilestone = 0;
  let lastStrideIndex = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, _now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const cashed = view.cashoutX100 !== null;
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(Math.max(1, view.currentX100 / 100)) / 3);

    audio.update(view.phase, tension);
    const milestoneCount = MILESTONES.filter(([x]) => view.currentX100 >= x).length;

    // Stride counter for rollerblade skate rhythm
    const stridePeriod = Math.max(160, 420 - tension * 200);
    const strideIndex = Math.floor(view.elapsed / stridePeriod);

    if (running && previousPhase === 'running') {
      if (milestoneCount > previousMilestone) {
        audio.milestone(milestoneCount);
        audio.fx('notify', 0.85);
      }
      if (strideIndex > lastStrideIndex && !cashed) {
        audio.fx('whoosh', 0.25 + 0.5 * tension);
      }
    }
    if (cashed && previousCashout === null) {
      audio.cashout();
      audio.fx('engine', 0.9);
      audio.fx('kaching', 0.8);
    }
    if (crashed && previousPhase !== 'crashed') {
      audio.crash('slam', previousPhase === null || view.crashAge > 1500);
      audio.fx('siren', 0.8);
    }

    previousPhase = view.phase;
    previousCashout = view.cashoutX100;
    previousMilestone = milestoneCount;
    lastStrideIndex = strideIndex;

    const crashAgeSec = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shakeMag = crashed ? 18 * Math.max(0, 1 - crashAgeSec / 0.8) : 0;
    const shakeX = shakeMag * Math.sin(crashAgeSec * 60);
    const shakeY = shakeMag * Math.cos(crashAgeSec * 45);

    ctx.save();
    ctx.translate(shakeX, shakeY);

    // Background: High-tech server room floor & ceiling
    const bgGrad = ctx.createLinearGradient(0, 0, 0, 540);
    if (crashed) {
      const redFlash = Math.max(0, 1 - crashAgeSec * 1.5) * 0.45;
      bgGrad.addColorStop(0, '#060306');
      bgGrad.addColorStop(0.6, `rgba(45, 8, 18, ${0.4 + redFlash})`);
      bgGrad.addColorStop(1, '#020104');
    } else {
      bgGrad.addColorStop(0, '#070b14');
      bgGrad.addColorStop(0.55, '#0d1527');
      bgGrad.addColorStop(1, '#05080e');
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 960, 540);

    // Parallax Server Racks in background
    const scroll = (view.elapsed * (0.4 + tension * 0.7)) % 240;
    ctx.lineWidth = 1;
    for (let rx = -240; rx < 1000; rx += 120) {
      const posX = rx - scroll;
      // Rack outline
      ctx.fillStyle = COLOURS.serverRack;
      ctx.fillRect(posX, 120, 95, 230);
      ctx.strokeStyle = '#1e2d48';
      ctx.strokeRect(posX, 120, 95, 230);

      // Blinking unit lights
      for (let slot = 0; slot < 7; slot++) {
        const sy = 135 + slot * 30;
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(posX + 6, sy, 83, 22);

        const blinkState = Math.sin(view.elapsed * 0.008 + posX + slot);
        if (crashed) {
          ctx.fillStyle = blinkState > 0.3 ? '#ff2052' : '#2a0a12';
        } else {
          ctx.fillStyle = blinkState > 0.1 ? (slot % 2 === 0 ? COLOURS.serverGlow : COLOURS.fiberGlow) : '#122538';
        }
        ctx.fillRect(posX + 12, sy + 7, 8, 8);
        ctx.fillRect(posX + 24, sy + 7, 8, 8);

        // Vent slits
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(posX + 42, sy + 9, 38, 4);
      }
    }

    // Perspective Raised Floor Tiles
    const floorY = 350;
    ctx.strokeStyle = crashed ? '#3a111a' : '#14253e';
    ctx.lineWidth = 2;
    for (let x = -200; x < 1200; x += 100) {
      const offset = (view.elapsed * (0.8 + tension * 1.2)) % 100;
      const fx = x - offset;
      ctx.beginPath();
      ctx.moveTo(fx, floorY);
      ctx.lineTo(fx - 140, 540);
      ctx.stroke();
    }
    for (let y = floorY; y <= 540; y += 38) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(960, y);
      ctx.stroke();
    }

    // Alarm Strobes & Heat Meltdown visual in deep tension
    if (tension > 0.3 && !crashed) {
      const pulse = Math.sin(view.elapsed * (0.01 + tension * 0.02)) * 0.5 + 0.5;
      ctx.fillStyle = `rgba(255, 60, 0, ${0.06 * tension * pulse})`;
      ctx.fillRect(0, 0, 960, 540);
    }

    // Falling Slack Notifications
    if (running && tension > 0.15) {
      ctx.save();
      const numPings = Math.min(4, Math.floor(tension * 5));
      for (let i = 0; i < numPings; i++) {
        const pingT = (view.elapsed * 0.15 + i * 280) % 600;
        const pingX = 140 + (i * 220) % 700;
        const pingY = 80 + (pingT % 340);
        const msg = SLACK_PINGS[(i + milestoneCount) % SLACK_PINGS.length] ?? 'URGENT: ALERT';

        ctx.fillStyle = 'rgba(235, 30, 80, 0.88)';
        ctx.beginPath();
        ctx.roundRect(pingX - 10, pingY - 14, 210, 26, 6);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.font = '600 11px system-ui, sans-serif';
        ctx.fillText(msg, pingX + 95, pingY + 4);
      }
      ctx.restore();
    }

    // MAIN ACTOR: The Rogue Founder on Rollerblades / Escape Heli
    if (cashed) {
      // CASHOUT ESCAPE: Electric Helicopter whisking founder & TPU crates away
      const escapeY = Math.max(90, 310 - (view.elapsed - (view.cashoutX100 ?? 0) * 10) * 0.1);
      const heliX = 480 + Math.sin(view.elapsed * 0.005) * 20;

      // Heli rotor
      ctx.strokeStyle = '#64e5ff';
      ctx.lineWidth = 4;
      const rotorW = 120 + Math.sin(view.elapsed * 0.08) * 40;
      ctx.beginPath();
      ctx.moveTo(heliX - rotorW / 2, escapeY - 70);
      ctx.lineTo(heliX + rotorW / 2, escapeY - 70);
      ctx.stroke();

      // Heli body
      ctx.fillStyle = '#0f382a';
      ctx.beginPath();
      ctx.ellipse(heliX, escapeY - 45, 60, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = COLOURS.cashedOut;
      ctx.lineWidth = 3;
      ctx.stroke();

      // Slung cargo TPU crate
      ctx.strokeStyle = '#ffe570';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(heliX - 15, escapeY - 25);
      ctx.lineTo(heliX - 25, escapeY + 25);
      ctx.moveTo(heliX + 15, escapeY - 25);
      ctx.lineTo(heliX + 25, escapeY + 25);
      ctx.stroke();

      ctx.fillStyle = '#1c3d31';
      ctx.fillRect(heliX - 35, escapeY + 25, 70, 35);
      ctx.fillStyle = COLOURS.cashedOut;
      ctx.font = '700 11px ui-monospace, monospace';
      ctx.fillText('STOLEN TPUs', heliX, escapeY + 46);

      // Spotlight cone
      const beam = ctx.createLinearGradient(heliX, escapeY - 20, heliX, 540);
      beam.addColorStop(0, 'rgba(56, 239, 125, 0.4)');
      beam.addColorStop(1, 'rgba(56, 239, 125, 0.0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(heliX, escapeY - 20);
      ctx.lineTo(heliX - 140, 540);
      ctx.lineTo(heliX + 140, 540);
      ctx.closePath();
      ctx.fill();
    } else if (crashed) {
      // CRASH ENDING: TV Screen with Leads resigning + Data center power drop
      const tvX = 480;
      const tvY = 280;
      ctx.fillStyle = '#090a0f';
      ctx.fillRect(tvX - 180, tvY - 70, 360, 140);
      ctx.strokeStyle = COLOURS.crashed;
      ctx.lineWidth = 3;
      ctx.strokeRect(tvX - 180, tvY - 70, 360, 140);

      // TV noise / static
      ctx.fillStyle = 'rgba(255, 50, 80, 0.2)';
      for (let s = 0; s < 12; s++) {
        ctx.fillRect(tvX - 170, tvY - 60 + s * 10, 340, 3);
      }

      ctx.fillStyle = '#ffffff';
      ctx.font = '800 15px system-ui, sans-serif';
      ctx.fillText('🔴 LIVE TV · TECHCRUNCH DISRUPT', tvX, tvY - 42);
      ctx.fillStyle = '#ff809b';
      ctx.font = '700 13px system-ui, sans-serif';
      ctx.fillText('ALL THREE CHIEF SCIENTISTS RESIGN', tvX, tvY - 14);
      ctx.font = '600 12px system-ui, sans-serif';
      ctx.fillText('Board Funds Rival Unicorn at $4B Valuation', tvX, tvY + 14);
      ctx.fillStyle = COLOURS.amberAlert;
      ctx.font = '700 11px ui-monospace, monospace';
      ctx.fillText('// ENTIRE RACK POWER TRIP - NO SUDO //', tvX, tvY + 44);

      // Severed cables sparking on the floor
      const sparkCount = 8;
      for (let sp = 0; sp < sparkCount; sp++) {
        const sx = 300 + sp * 50 + Math.sin(crashAgeSec * 30 + sp) * 20;
        const sy = 410 + (sp % 3) * 15;
        ctx.strokeStyle = sp % 2 === 0 ? '#ffea00' : '#00e5ff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + (Math.random() - 0.5) * 30, sy - Math.random() * 25);
        ctx.stroke();
      }
    } else {
      // RUNNING OR BETTING: Rollerblading Founder dragging glowing server cables!
      const charX = 440;
      const strideBob = Math.sin(view.elapsed * (0.012 + tension * 0.01)) * 6;
      const charY = 325 + strideBob;
      const leanAngle = 0.15 + tension * 0.18;

      ctx.save();
      ctx.translate(charX, charY);
      ctx.rotate(leanAngle);

      // Tangled glowing fiber-optic cables dragging behind
      const cableTangle = 5;
      for (let c = 0; c < cableTangle; c++) {
        const wave = Math.sin(view.elapsed * 0.02 + c) * 12;
        const startX = -18;
        const startY = 12 + c * 4;
        const endX = -190 - c * 25;
        const endY = 40 + (c % 2) * 15 + wave;

        ctx.strokeStyle = c % 2 === 0 ? COLOURS.fiberGlow : COLOURS.fiberAlt;
        ctx.lineWidth = 3.5;
        ctx.shadowColor = ctx.strokeStyle;
        ctx.shadowBlur = 8 + tension * 10;
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.bezierCurveTo(startX - 60, startY + 25, endX + 80, endY - 20, endX, endY);
        ctx.stroke();

        // Disconnected glowing optical connectors at tips
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(endX - 6, endY - 4, 12, 8);
      }
      ctx.shadowBlur = 0;

      // Rollerblader Torso / Hoodie
      ctx.fillStyle = '#1e3a5f';
      ctx.beginPath();
      ctx.roundRect(-22, -38, 44, 52, 8);
      ctx.fill();

      // Backwards Cap & Head
      ctx.fillStyle = '#f6c596';
      ctx.beginPath();
      ctx.arc(4, -54, 16, 0, Math.PI * 2);
      ctx.fill();

      // Sunglasses
      ctx.fillStyle = '#0a0a0c';
      ctx.fillRect(6, -58, 14, 7);

      // Neon Cap Visor backwards
      ctx.fillStyle = COLOURS.fiberAlt;
      ctx.fillRect(-18, -66, 26, 8);

      // Rollerblade Legs with stride scissor motion
      const legStride = Math.sin(view.elapsed * (0.012 + tension * 0.012)) * 22;

      // Back leg
      ctx.fillStyle = '#112239';
      ctx.fillRect(-16 - legStride * 0.4, 12, 12, 34);
      // Rollerblade boot & wheels
      ctx.fillStyle = '#ff0055';
      ctx.fillRect(-22 - legStride * 0.4, 44, 26, 12);
      ctx.fillStyle = '#00f0ff';
      for (let w = 0; w < 3; w++) {
        ctx.beginPath();
        ctx.arc(-18 - legStride * 0.4 + w * 9, 58, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Front leg
      ctx.fillStyle = '#1b3252';
      ctx.fillRect(4 + legStride * 0.4, 12, 12, 34);
      ctx.fillStyle = '#ff0055';
      ctx.fillRect(-2 + legStride * 0.4, 44, 26, 12);
      ctx.fillStyle = '#00f0ff';
      for (let w = 0; w < 3; w++) {
        ctx.beginPath();
        ctx.arc(2 + legStride * 0.4 + w * 9, 58, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    // TOP HUD: Title and Corporate Heist Status
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.fillStyle = COLOURS.text;
    ctx.font = '800 24px system-ui, sans-serif';
    ctx.fillText('SATURDAY SYNC', 480, 36);

    ctx.fillStyle = COLOURS.muted;
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillText('OFFICE EMPTY · UNPLUG THE COMPUTE BEFORE MONDAY STANDUP', 480, 60);

    // CENTRAL MULTIPLIER DISPLAY
    const multY = 160;
    const multColor = crashed ? COLOURS.crashed : cashed ? COLOURS.cashedOut : '#ffffff';
    ctx.fillStyle = multColor;
    const punchScale = crashed ? Math.max(1, 1.25 - crashAgeSec * 0.6) : 1 + tension * 0.08;
    ctx.font = `900 ${Math.round(84 * punchScale)}px ui-monospace, monospace`;
    ctx.fillText(formatX(view.currentX100), 480, multY);

    // SUB-MULTIPLIER TENSION / BEAT STATUS
    const passed = running ? MILESTONES[milestoneCount - 1] : undefined;
    const statusText = passed ? passed[1] : (crashed ? 'DATA CENTER TOTAL BLACKOUT' : 'Racks Online · Syncing Stolen Weights');
    ctx.fillStyle = crashed ? COLOURS.crashed : tension > 0.6 ? COLOURS.amberAlert : COLOURS.muted;
    ctx.font = '600 18px system-ui, sans-serif';
    ctx.fillText(statusText, 480, 218, 860);

    // BOTTOM FOOTER: Player Stake & Offshoring status
    const [line, colour] = stakeLine(view);
    ctx.fillStyle = colour;
    ctx.font = '700 21px system-ui, sans-serif';
    ctx.fillText(line, 480, 485, 880);

    // Mini compute meter bar at bottom
    const barWidth = 460;
    const barHeight = 6;
    const barX = 480 - barWidth / 2;
    const barY = 512;
    ctx.fillStyle = '#152033';
    ctx.beginPath();
    ctx.roundRect(barX, barY, barWidth, barHeight, 3);
    ctx.fill();

    const fillW = barWidth * (crashed ? 1 : Math.max(0.04, depth));
    ctx.fillStyle = crashed ? COLOURS.crashed : cashed ? COLOURS.cashedOut : COLOURS.serverGlow;
    ctx.beginPath();
    ctx.roundRect(barX, barY, fillW, barHeight, 3);
    ctx.fill();

    ctx.restore();
  }

  return { draw };
}
