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
  [120, 'Director knocks politely on the trailer'],
  [150, 'Catering crew starts eating stunt doubles lunch'],
  [200, 'Assistant director uses a bullhorn outside'],
  [250, 'Studio executive phones ring frantically'],
  [300, 'Actor ignores five missed calls from agent'],
  [500, 'Entire soundstage waits in complete silence'],
  [1000, 'Six-star wanted level on trailer TV screen'],
  [10000, 'Budget burns fifty thousand dollars a minute'],
  [100000, 'Film crew starts playing co-op through window'],
  [1000000, 'Hardy wins the storyline and wins best actor'],
];

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;

export function createScene(): Scene {
  const audio = pageAudio({ style: 'synthwave', crash: 'slam' });

  let previousPhase: SceneView['phase'] | null = null;
  let previousCashout: number | null = null;
  let previousMilestone = 0;
  let lastDoorFx = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, _now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const cashed = view.cashoutX100 !== null;
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(Math.max(1, view.currentX100 / 100)) / 3);
    const milestoneIdx = MILESTONES.filter(([x]) => view.currentX100 >= x).length;

    audio.update(view.phase, tension);

    if (previousPhase !== null && running && cashed && previousCashout === null) {
      audio.cashout();
      audio.fx('camera', 0.8);
      audio.fx('cheer', 0.7);
    }
    if (crashed && previousPhase !== 'crashed') {
      audio.crash('slam', previousPhase === null || view.crashAge > 1500);
      audio.fx('zap', 0.9);
    }
    if (running && previousPhase === 'running') {
      if (milestoneIdx > previousMilestone) {
        audio.milestone(milestoneIdx);
        if (milestoneIdx === 3) audio.fx('siren', 0.7);
        if (milestoneIdx === 4) audio.fx('phone', 0.8);
      }
      if (tension > 0.25 && view.elapsed - lastDoorFx > 1400 - tension * 800) {
        lastDoorFx = view.elapsed;
        audio.fx('thud', 0.4 + tension * 0.5);
      }
    }

    previousPhase = view.phase;
    previousCashout = view.cashoutX100;
    previousMilestone = milestoneIdx;

    const crashAgeSec = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shakeMag = crashed ? 18 * clamp01(1 - crashAgeSec / 0.6) ** 2 : (running ? tension * 3.5 : 0);
    const shakeX = (Math.sin(view.elapsed * 0.06) + Math.cos(view.elapsed * 0.11)) * shakeMag * 0.5;
    const shakeY = (Math.cos(view.elapsed * 0.08) - Math.sin(view.elapsed * 0.05)) * shakeMag * 0.5;

    ctx.save();
    ctx.translate(shakeX, shakeY);

    // 1. Trailer Interior Background
    const bgGrad = ctx.createLinearGradient(0, 0, 0, 540);
    bgGrad.addColorStop(0, '#120b22');
    bgGrad.addColorStop(0.65, '#221538');
    bgGrad.addColorStop(1, '#0c0714');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 960, 540);

    // Overhead studio neon strip
    ctx.fillStyle = '#ff2a85';
    ctx.globalAlpha = 0.35 + 0.15 * Math.sin(view.elapsed * 0.005);
    ctx.fillRect(160, 18, 640, 8);
    ctx.globalAlpha = 1;

    // Window with flashing siren / soundstage spotlights
    const sirenCycle = (view.elapsed * 0.004) % (Math.PI * 2);
    const sirenRed = Math.max(0, Math.sin(sirenCycle));
    const sirenBlue = Math.max(0, Math.cos(sirenCycle));
    ctx.save();
    ctx.fillStyle = '#1c2238';
    ctx.fillRect(690, 80, 200, 130);
    ctx.fillStyle = `rgba(255, 30, 80, ${sirenRed * (0.15 + tension * 0.55)})`;
    ctx.fillRect(690, 80, 200, 130);
    ctx.fillStyle = `rgba(30, 160, 255, ${sirenBlue * (0.15 + tension * 0.55)})`;
    ctx.fillRect(690, 80, 200, 130);
    // Window blinds slats
    ctx.strokeStyle = '#0e0b1a';
    ctx.lineWidth = 3;
    for (let by = 92; by < 210; by += 16) {
      ctx.beginPath();
      ctx.moveTo(690, by);
      ctx.lineTo(890, by);
      ctx.stroke();
    }
    ctx.strokeRect(690, 80, 200, 130);
    ctx.restore();

    // 2. The Trailer Door (Left) with banging fists
    const doorRattle = running && tension > 0.2 ? Math.sin(view.elapsed * 0.035) * tension * 6 : 0;
    ctx.save();
    ctx.translate(70 + (crashed ? -25 : doorRattle), 120);
    if (crashed) ctx.rotate(-0.12);
    ctx.fillStyle = '#2f354a';
    ctx.fillRect(0, 0, 140, 360);
    ctx.strokeStyle = '#4a5372';
    ctx.lineWidth = 4;
    ctx.strokeRect(0, 0, 140, 360);
    // Door window
    ctx.fillStyle = '#141824';
    ctx.fillRect(35, 40, 70, 90);
    // Angry Director Silhouette outside door
    if (running && tension > 0.15) {
      ctx.fillStyle = '#ff3366';
      ctx.beginPath();
      ctx.arc(70, 75, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(48, 95, 44, 35);
      // Bang ripples on door
      const bangPulse = (view.elapsed * 0.008) % 1;
      ctx.strokeStyle = `rgba(255, 60, 100, ${1 - bangPulse})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(70, 85, 25 + bangPulse * 45, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Door handle & lock
    ctx.fillStyle = '#e6b800';
    ctx.fillRect(110, 180, 18, 30);
    ctx.restore();

    // 3. Gaming Monitor / CRT TV (Right foreground)
    ctx.save();
    ctx.fillStyle = '#0a0910';
    ctx.fillRect(660, 240, 250, 180);
    ctx.strokeStyle = '#38324f';
    ctx.lineWidth = 6;
    ctx.strokeRect(660, 240, 250, 180);
    // TV Stand
    ctx.fillStyle = '#1e1b29';
    ctx.fillRect(765, 420, 40, 40);
    ctx.fillRect(725, 460, 120, 15);
    // Screen graphics
    if (crashed) {
      // Static / No signal
      ctx.fillStyle = '#181a24';
      ctx.fillRect(666, 246, 238, 168);
      ctx.fillStyle = '#ff4444';
      ctx.font = '700 24px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('POWER CUT', 785, 330);
      ctx.font = '600 14px monospace';
      ctx.fillStyle = '#aaa';
      ctx.fillText('PRODUCER UNPLUGGED TV', 785, 360);
    } else {
      // Heist game display: synthwave skyline & wanted stars
      const tvGrad = ctx.createLinearGradient(666, 246, 666, 414);
      tvGrad.addColorStop(0, '#060a22');
      tvGrad.addColorStop(0.5, '#791866');
      tvGrad.addColorStop(1, '#ff6a00');
      ctx.fillStyle = tvGrad;
      ctx.fillRect(666, 246, 238, 168);
      // Sun
      ctx.fillStyle = '#ffee00';
      ctx.beginPath();
      ctx.arc(785, 340, 36, 0, Math.PI * 2);
      ctx.fill();
      // Grid lines on TV
      ctx.strokeStyle = '#00f6ff';
      ctx.lineWidth = 1;
      for (let gy = 350; gy < 414; gy += 14) {
        ctx.beginPath();
        ctx.moveTo(666, gy);
        ctx.lineTo(904, gy);
        ctx.stroke();
      }
      // Wanted stars
      const stars = Math.min(6, Math.floor(tension * 6.99));
      for (let s = 0; s < 6; s++) {
        ctx.fillStyle = s < stars ? '#ffd700' : '#443b57';
        ctx.font = '16px system-ui';
        ctx.fillText('★', 680 + s * 22, 275);
      }
      ctx.fillStyle = '#00ffff';
      ctx.font = '700 13px monospace';
      ctx.fillText(`HEIST LVL ${Math.min(99, Math.floor(view.currentX100 / 50))}`, 830, 275);
    }
    // Scanlines
    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    for (let sy = 246; sy < 414; sy += 4) {
      ctx.fillRect(666, sy, 238, 2);
    }
    ctx.restore();

    // 4. Power Cable along floor
    ctx.save();
    ctx.lineWidth = 6;
    ctx.strokeStyle = crashed ? '#ff3b30' : '#ffd000';
    ctx.beginPath();
    ctx.moveTo(140, 480);
    ctx.bezierCurveTo(240, 470, 360, 520, 510, 480);
    if (crashed) {
      ctx.stroke();
      // Snapped wire with sparks
      ctx.beginPath();
      ctx.strokeStyle = '#555';
      ctx.moveTo(560, 485);
      ctx.lineTo(660, 440);
      ctx.stroke();
      // Spark sparks
      ctx.fillStyle = '#00ffff';
      for (let sp = 0; sp < 7; sp++) {
        const ang = sp * 0.9 + view.elapsed * 0.02;
        ctx.fillRect(530 + Math.cos(ang) * 16, 480 + Math.sin(ang) * 16, 4, 4);
      }
    } else {
      ctx.bezierCurveTo(570, 470, 620, 460, 680, 430);
      ctx.stroke();
    }
    ctx.restore();

    // 5. Protagonist: Method Actor in Leather Couch
    const actorX = 430;
    const actorY = 320;
    const breathe = Math.sin(view.elapsed * 0.007) * (running ? 3 + tension * 4 : 2);

    // Leather trailer couch
    ctx.fillStyle = '#3a1e28';
    ctx.beginPath();
    ctx.roundRect(actorX - 140, actorY - 30, 280, 180, 24);
    ctx.fill();
    ctx.fillStyle = '#26141a';
    ctx.fillRect(actorX - 120, actorY + 110, 240, 30);

    // Actor Body
    ctx.save();
    ctx.translate(actorX, actorY + breathe);

    // Overtime Cash / Bill Stack beside actor
    ctx.fillStyle = '#2e7d32';
    const billCount = Math.min(8, Math.floor(tension * 9));
    for (let b = 0; b < billCount; b++) {
      ctx.fillRect(-150, 70 - b * 7, 36, 12);
      ctx.strokeStyle = '#1b5e20';
      ctx.strokeRect(-150, 70 - b * 7, 36, 12);
    }

    // Torso / Tank Top
    ctx.fillStyle = '#dcdde1';
    ctx.beginPath();
    ctx.roundRect(-42, 10, 84, 85, 12);
    ctx.fill();

    // Muscular Arms holding gamepad
    ctx.fillStyle = '#cca082';
    // Left arm
    ctx.beginPath();
    ctx.ellipse(-46, 50, 15, 32, -0.25, 0, Math.PI * 2);
    ctx.fill();
    // Right arm
    ctx.beginPath();
    ctx.ellipse(46, 50, 15, 32, 0.25, 0, Math.PI * 2);
    ctx.fill();

    // Head & Hair
    ctx.fillStyle = '#d8ab8c';
    ctx.beginPath();
    ctx.arc(0, -28, 32, 0, Math.PI * 2);
    ctx.fill();

    // Gruff Beard
    ctx.fillStyle = '#332722';
    ctx.beginPath();
    ctx.arc(0, -20, 32, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.fill();

    // Messy Action-Hero Hair
    ctx.fillStyle = '#221915';
    ctx.beginPath();
    ctx.arc(0, -42, 34, Math.PI, 2 * Math.PI);
    ctx.lineTo(34, -28);
    ctx.lineTo(-34, -28);
    ctx.fill();

    if (cashed) {
      // Aviator sunglasses & smirk (Nails monologue on take one!)
      ctx.fillStyle = '#0a0a0a';
      ctx.beginPath();
      ctx.roundRect(-24, -36, 20, 14, 3);
      ctx.roundRect(4, -36, 20, 14, 3);
      ctx.fill();
      // Golden shine
      ctx.strokeStyle = '#ffd700';
      ctx.lineWidth = 2;
      ctx.strokeRect(-24, -36, 20, 14);
      ctx.strokeRect(4, -36, 20, 14);
      // Smug smile
      ctx.strokeStyle = '#5a2d20';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -14, 12, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.stroke();
    } else if (crashed) {
      // Shocked expression
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-12, -32, 8, 0, Math.PI * 2);
      ctx.arc(12, -32, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#111';
      ctx.beginPath();
      ctx.arc(-12, -32, 3, 0, Math.PI * 2);
      ctx.arc(12, -32, 3, 0, Math.PI * 2);
      ctx.fill();
      // O-mouth
      ctx.fillStyle = '#331a15';
      ctx.beginPath();
      ctx.ellipse(0, -12, 8, 12, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Intense eyes locked on monitor
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-12, -32, 6, 0, Math.PI * 2);
      ctx.arc(12, -32, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#00f0ff';
      ctx.beginPath();
      ctx.arc(-10 + tension * 2, -32, 3, 0, Math.PI * 2);
      ctx.arc(14 + tension * 2, -32, 3, 0, Math.PI * 2);
      ctx.fill();
      // Sweat drops escalating with tension
      if (running && tension > 0.3) {
        ctx.fillStyle = '#66d9ff';
        const sw = (view.elapsed * 0.008) % 1;
        ctx.beginPath();
        ctx.arc(26, -38 + sw * 24, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Wireless Controller in hands
    ctx.save();
    ctx.translate(0, 62);
    ctx.fillStyle = '#1e222e';
    ctx.beginPath();
    ctx.roundRect(-30, -14, 60, 32, 10);
    ctx.fill();
    // Neon LED bar on controller
    const ctrlColor = cashed ? '#00ff88' : (crashed ? '#333333' : (running ? '#ff007f' : '#00e5ff'));
    ctx.fillStyle = ctrlColor;
    ctx.fillRect(-12, -12, 24, 4);
    // Thumbsticks vibrating
    const stickJitter = running ? Math.sin(view.elapsed * 0.05) * (1 + tension * 3) : 0;
    ctx.fillStyle = '#444c66';
    ctx.beginPath();
    ctx.arc(-15 + stickJitter, 4, 7, 0, Math.PI * 2);
    ctx.arc(15 - stickJitter, 4, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.restore(); // end actor

    // 6. UI & HUD Overlay
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Top Title Bar
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 24px system-ui, sans-serif';
    ctx.fillText('SET DELAY HEIST', 480, 42);

    ctx.fillStyle = '#ff6097';
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillText('DIRECTOR OUTSIDE · MISSION IN PROGRESS', 480, 68);

    // Multiplier Callout
    const multColor = cashed ? '#38ef7d' : (crashed ? '#ff4b4b' : '#00f6ff');
    ctx.fillStyle = multColor;
    ctx.shadowColor = multColor;
    ctx.shadowBlur = 14 + depth * 12;
    ctx.font = '900 68px ui-monospace, monospace';
    ctx.fillText(formatX(view.currentX100), 480, 126);
    ctx.shadowBlur = 0;

    // Production Overtime Burner Gauge
    const burnRate = Math.floor(1000 + (view.currentX100 / 100) * 1250);
    ctx.fillStyle = '#ffd152';
    ctx.font = '700 14px ui-monospace, monospace';
    ctx.fillText(`STUDIO OVERTIME: $${burnRate.toLocaleString('en-US')}/MIN`, 480, 168);

    // Milestone / Action Banner
    const passed = running ? MILESTONES[milestoneIdx - 1] : undefined;
    let statusText = 'LOCK IN THE TRAILER · ONE MORE MISSION';
    if (crashed) statusText = 'CRASHED! PRODUCER KICKED DOWN DOOR & CUT THE CORD';
    else if (cashed) statusText = 'SAVED! BURST ONTO SOUNDSTAGE & NAILED MONOLOGUE';
    else if (passed) statusText = passed[1];
    else if (view.phase === 'betting') statusText = 'CREW WAITING · PLACE YOUR STAKE';

    ctx.fillStyle = cashed ? '#9ee8b5' : (crashed ? '#ff8c9c' : '#c9d1d9');
    ctx.font = '600 17px system-ui, sans-serif';
    ctx.fillText(statusText, 480, 202);

    // Bottom Stake & Outcome Line
    const stakeY = 512;
    if (view.cashoutX100 !== null) {
      ctx.fillStyle = '#38ef7d';
      ctx.font = '700 21px system-ui, sans-serif';
      ctx.fillText(`Cashed out at ${formatX(view.cashoutX100)} · Take one in the can!`, 480, stakeY);
    } else if (view.stake === null) {
      ctx.fillStyle = '#8b949e';
      ctx.font = '600 19px system-ui, sans-serif';
      ctx.fillText(crashed ? 'Trailer went dark · spectator' : 'Watching trailer unfold · no credits riding', 480, stakeY);
    } else if (crashed) {
      ctx.fillStyle = '#ff6b6b';
      ctx.font = '700 20px system-ui, sans-serif';
      ctx.fillText(`Cut the cord! Your ${credits(view.stake)} went dark with the trailer`, 480, stakeY);
    } else {
      ctx.fillStyle = '#00e5ff';
      ctx.font = '700 21px system-ui, sans-serif';
      ctx.fillText(`Filming stalled · ${credits(view.stake)} riding on this heist`, 480, stakeY);
    }

    ctx.restore();
  }

  return { draw };
}
