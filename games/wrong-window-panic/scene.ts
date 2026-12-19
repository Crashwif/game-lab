/**
 * Wrong Window Panic
 * Close bizarre shopping tabs before the entire board meeting reads your cart!
 */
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
  bg: '#181a20',
  windowBg: '#232730',
  browserBar: '#2f3440',
  tabActive: '#3b4252',
  tabText: '#e5e9f0',
  duckYellow: '#ffd13b',
  duckOrange: '#ff8800',
  redAlert: '#ff3b56',
  greenSafe: '#2ed573',
  textMuted: '#94a3b8',
  textLight: '#f8fafc',
  camTileBg: '#1e232d',
};

const MILESTONES: [number, string][] = [
  [120, 'Red border reveals screen share has gone wide'],
  [150, "Tab titled 'How to fake confidence' sits open"],
  [200, "Colleague posts a discreet DM: 'Hey check share'"],
  [250, 'VP un-mutes microphone with a loud throat clear'],
  [300, 'Frantic mouse cursor circles wrong control bar'],
  [500, 'Webcam gallery shows coworkers covering smirks'],
  [1000, 'Online shopping cart with oversized beanbag shines'],
  [10000, 'Cursor misclicks and full-screens the meme tab'],
  [100000, 'Bandwidth spike mirrors heart rate spiking to 180'],
  [1000000, 'The CEO takes a screenshot for company archives'],
];

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;

export function createScene(): Scene {
  const audio = pageAudio({ style: 'techno', crash: 'scratch' });

  let previousPhase: SceneView['phase'] | null = null;
  let previousCashout: number | null = null;
  let previousMilestone = 0;
  let lastHeartbeatSec = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const cashed = view.cashoutX100 !== null;
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(view.currentX100 / 100) / 3);

    audio.update(view.phase, tension);
    const milestoneIdx = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;

    // SFX triggers
    if (previousPhase !== null && running && cashed && previousCashout === null) {
      audio.cashout();
      audio.fx('click', 1.0);
      audio.fx('cheer', 0.7);
    }
    if (crashed && previousPhase !== 'crashed') {
      audio.crash('scratch', previousPhase === null || view.crashAge > 1500);
      audio.fx('gasp', 1.0);
    }
    if (running && previousPhase === 'running') {
      if (milestoneIdx > previousMilestone) {
        audio.milestone(milestoneIdx);
        audio.fx('notify', 0.85);
      }
      // Pulsing heartbeat sound increases in pace
      const hbInterval = Math.max(0.28, 0.9 - tension * 0.55);
      const sec = view.elapsed / 1000;
      if (sec - lastHeartbeatSec > hbInterval && !cashed) {
        lastHeartbeatSec = sec;
        audio.fx('heartbeat', 0.35 + 0.65 * tension);
      }
    }

    previousPhase = view.phase;
    previousCashout = view.cashoutX100;
    previousMilestone = milestoneIdx;

    // Shake & Crash zoom
    const crashAgeSec = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 14 * clamp01(1 - crashAgeSec / 0.6) : (running ? Math.sin(now * 0.02) * tension * 2.5 : 0);
    const zoom = crashed ? 1 + clamp01(crashAgeSec / 0.4) * 0.35 : 1;

    ctx.save();
    ctx.fillStyle = COLOURS.bg;
    ctx.fillRect(0, 0, 960, 540);

    ctx.translate(480, 270);
    ctx.scale(zoom, zoom);
    ctx.translate(-480 + shake * Math.sin(now * 0.05), -270 + shake * Math.cos(now * 0.06));

    // Monitor screen frame
    const monX = 30;
    const monY = 32;
    const monW = 900;
    const monH = 410;

    // Glowing screen sharing border
    const pulseBorder = 0.5 + 0.5 * Math.sin(now * 0.008 + tension * 10);
    const borderColor = crashed
      ? COLOURS.redAlert
      : (cashed ? COLOURS.greenSafe : `rgba(255, 60, 80, ${0.4 + 0.6 * tension * pulseBorder})`);
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = crashed ? 9 : (cashed ? 6 : 4 + tension * 4);
    ctx.strokeRect(monX - 4, monY - 4, monW + 8, monH + 8);

    // Desktop background
    ctx.fillStyle = cashed ? '#1a2e22' : COLOURS.windowBg;
    ctx.fillRect(monX, monY, monW, monH);

    // Browser Chrome Window
    const bX = monX + 16;
    const bY = monY + 36;
    const bW = monW - 200;
    const bH = monH - 50;

    ctx.fillStyle = COLOURS.browserBar;
    ctx.fillRect(bX, bY, bW, 36);

    // Tabs
    const tabs = [
      { title: 'Q3 Deck.pptx', active: cashed },
      { title: 'QuackMart (50 Ducks)', active: !cashed && !crashed },
      { title: 'Confidence WikiHow', active: false },
    ];
    let tabOffX = bX + 8;
    for (const t of tabs) {
      ctx.fillStyle = t.active ? (cashed ? '#254b32' : COLOURS.tabActive) : '#222630';
      ctx.fillRect(tabOffX, bY + 6, 175, 30);
      ctx.fillStyle = t.active ? COLOURS.duckYellow : COLOURS.textMuted;
      ctx.font = '600 11px system-ui, sans-serif';
      ctx.fillText(t.title, tabOffX + 12, bY + 24);
      tabOffX += 180;
    }

    // Browser Content Area
    ctx.fillStyle = cashed ? '#0d1f14' : '#1e222b';
    ctx.fillRect(bX, bY + 36, bW, bH - 36);

    if (cashed) {
      // Safe state: Slide deck shown
      ctx.fillStyle = '#10b981';
      ctx.font = '700 24px system-ui, sans-serif';
      ctx.fillText('✓ SCREEN SHARE STOPPED — "Sorry, technical glitch!"', bX + 30, bY + 80);
      ctx.fillStyle = COLOURS.textLight;
      ctx.font = '600 18px system-ui, sans-serif';
      ctx.fillText('Project Synergy 2025: Strategic Deliverables', bX + 30, bY + 120);

      // Deck graphic
      ctx.fillStyle = '#234e38';
      ctx.fillRect(bX + 30, bY + 140, 420, 150);
      ctx.fillStyle = '#34d399';
      ctx.fillRect(bX + 50, bY + 220, 50, 50);
      ctx.fillRect(bX + 120, bY + 190, 50, 80);
      ctx.fillRect(bX + 190, bY + 160, 50, 110);
      ctx.fillRect(bX + 260, bY + 145, 50, 125);
    } else {
      // Panic state: Shopping Cart with Ducks
      ctx.fillStyle = COLOURS.textLight;
      ctx.font = '700 17px system-ui, sans-serif';
      ctx.fillText('QuackMart Online Checkout — Cart Summary (50 Items)', bX + 24, bY + 68);

      // Embarrassing Duck Graphic
      const duckX = bX + 80;
      const duckY = bY + 170;
      const duckSquish = Math.sin(now * 0.012) * (crashed ? 12 : 4);
      ctx.fillStyle = COLOURS.duckYellow;
      ctx.beginPath();
      ctx.arc(duckX, duckY, 44 + duckSquish, 0, Math.PI * 2);
      ctx.fill();
      // Duck Head
      ctx.beginPath();
      ctx.arc(duckX + 32, duckY - 32, 26, 0, Math.PI * 2);
      ctx.fill();
      // Duck Beak
      ctx.fillStyle = COLOURS.duckOrange;
      ctx.beginPath();
      ctx.moveTo(duckX + 48, duckY - 34);
      ctx.lineTo(duckX + 74, duckY - 26);
      ctx.lineTo(duckX + 48, duckY - 18);
      ctx.fill();
      // Duck Eye
      ctx.fillStyle = '#000';
      ctx.beginPath();
      ctx.arc(duckX + 40, duckY - 36, 4, 0, Math.PI * 2);
      ctx.fill();

      // Duck Details & Cart Total
      ctx.fillStyle = COLOURS.textLight;
      ctx.font = '600 15px system-ui, sans-serif';
      ctx.fillText('Bulk 4-Foot Inflatable Rubber Ducks', bX + 180, bY + 130);
      ctx.fillStyle = '#f87171';
      ctx.font = '700 20px ui-monospace, monospace';
      ctx.fillText('Qty: 50 | Total: $1,499.00 USD', bX + 180, bY + 160);
      ctx.fillStyle = COLOURS.textMuted;
      ctx.font = '500 13px system-ui, sans-serif';
      ctx.fillText('Search: "how to tell if boss knows I sleep during standup"', bX + 180, bY + 195);
      ctx.fillText('Payment: Corporate Amex (Pending Approval)', bX + 180, bY + 220);

      if (crashed) {
        ctx.fillStyle = 'rgba(255, 30, 60, 0.85)';
        ctx.fillRect(bX + 10, bY + 110, bW - 20, 80);
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 24px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('CEO UNMUTED: "KEVIN, ARE THOSE EXPENSED DUCKS?!"', bX + bW / 2, bY + 158);
        ctx.textAlign = 'left';
      }
    }

    // Top Meeting Bar: "Sharing Desktop 1" & Stop Share button
    const barW = 420;
    const barX = monX + (monW - barW) / 2;
    const barY = monY + 4;
    ctx.fillStyle = '#11141a';
    ctx.fillRect(barX, barY, barW, 26);
    ctx.strokeStyle = cashed ? COLOURS.greenSafe : COLOURS.redAlert;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(barX, barY, barW, 26);

    ctx.fillStyle = cashed ? COLOURS.greenSafe : COLOURS.redAlert;
    ctx.font = '700 11px system-ui, sans-serif';
    ctx.fillText(cashed ? '● SHARING TERMINATED' : '● YOU ARE SHARING DESKTOP 1', barX + 12, barY + 17);

    // Stop share button
    const btnX = barX + 290;
    const btnY = barY + 3;
    ctx.fillStyle = cashed ? '#059669' : '#dc2626';
    ctx.fillRect(btnX, btnY, 120, 20);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 11px system-ui, sans-serif';
    ctx.fillText(cashed ? 'STOPPED ✓' : 'STOP SHARE', btnX + 18, btnY + 14);

    // Frantic mouse cursor targeting the Stop Share button
    if (!cashed) {
      const curT = view.elapsed * 0.005;
      const panicJitter = (running ? tension * 35 : 0);
      const curX = crashed ? btnX + 50 : btnX + 60 + Math.sin(curT * 7) * panicJitter;
      const curY = crashed ? btnY + 10 : btnY + 10 + Math.cos(curT * 9) * panicJitter;

      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(curX, curY);
      ctx.lineTo(curX + 14, curY + 14);
      ctx.lineTo(curX + 6, curY + 15);
      ctx.lineTo(curX + 2, curY + 22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Right Sidebar: Webcams
    const camX = monX + monW - 170;
    const camY = monY + 36;
    const cams = [
      { name: 'VP Dave', status: crashed ? 'Clearing throat 📢' : (tension > 0.4 ? 'Squinting...' : 'Listening') },
      { name: 'Sarah (Design)', status: tension > 0.6 ? 'Muted / Smirking' : 'Attentive' },
      { name: 'CEO Miller', status: crashed ? 'TAKING SCREENSHOT' : (depth > 0.3 ? 'Leaning close' : 'Idle') },
    ];
    for (let i = 0; i < cams.length; i++) {
      const c = cams[i]!;
      const cy = camY + i * 110;
      ctx.fillStyle = COLOURS.camTileBg;
      ctx.fillRect(camX, cy, 155, 96);
      ctx.strokeStyle = '#374151';
      ctx.strokeRect(camX, cy, 155, 96);

      // Coworker avatar head
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.arc(camX + 78, cy + 38, 22, 0, Math.PI * 2);
      ctx.fill();
      // Eyes reacting
      ctx.fillStyle = '#ffffff';
      const eyeR = crashed ? 6 : (tension > 0.5 ? 4 : 3);
      ctx.beginPath();
      ctx.arc(camX + 72, cy + 34, eyeR, 0, Math.PI * 2);
      ctx.arc(camX + 84, cy + 34, eyeR, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = COLOURS.textLight;
      ctx.font = '700 11px system-ui, sans-serif';
      ctx.fillText(c.name, camX + 8, cy + 74);
      ctx.fillStyle = crashed ? COLOURS.redAlert : COLOURS.textMuted;
      ctx.font = '500 10px system-ui, sans-serif';
      ctx.fillText(c.status, camX + 8, cy + 88);
    }

    ctx.restore();

    // ─── BOTTOM HUD OVERLAY ─────────────────────────────
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Multiplier Display
    const multColor = crashed ? COLOURS.redAlert : (cashed ? COLOURS.greenSafe : COLOURS.duckYellow);
    ctx.fillStyle = multColor;
    ctx.font = '800 64px ui-monospace, monospace';
    ctx.fillText(formatX(view.currentX100), 480, 460);

    // Milestone Caption
    const currentMilestone = MILESTONES[milestoneIdx - 1];
    const caption = running
      ? (currentMilestone ? currentMilestone[1] : 'Screen sharing Desktop 1 to 24 executives...')
      : (crashed ? 'CRASHED: Fifty bulk rubber ducks broadcast in 4K' : 'Ready to share screen');

    ctx.fillStyle = COLOURS.textLight;
    ctx.font = '600 17px system-ui, sans-serif';
    ctx.fillText(caption, 480, 500, 900);

    // Stake Line / Payout
    let stakeText = 'Watching · no credits riding';
    let stakeCol = COLOURS.textMuted;
    if (view.cashoutX100 !== null) {
      stakeText = `SAVED! Closed share at ${formatX(view.cashoutX100)} · Smooth recovery`;
      stakeCol = COLOURS.greenSafe;
    } else if (view.stake !== null) {
      if (crashed) {
        stakeText = `Busted! Your ${credits(view.stake)} went down with the ducks`;
        stakeCol = COLOURS.redAlert;
      } else {
        stakeText = `Riding: ${credits(view.stake)} · Quick, slam Stop Share!`;
        stakeCol = COLOURS.duckYellow;
      }
    }
    ctx.fillStyle = stakeCol;
    ctx.font = '700 14px system-ui, sans-serif';
    ctx.fillText(stakeText, 480, 524);
  }

  return { draw };
}
