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

const MILESTONES: [number, string][] = [
  [120, 'Friendly reminder: 5 minutes a day keeps Spanish alive'],
  [150, 'The owl appears in the app push bar looking sad'],
  [200, "Passive-aggressive notification: 'These reminders don't work'"],
  [250, 'Shadow with distinct feathered ears passes the window'],
  [300, 'Pecking noises echo against the living room glass'],
  [500, 'Owl silhouette taps wristwatch under streetlamp'],
  [1000, 'Doorknob jiggles rhythmically to French vocabulary'],
  [10000, 'Front porch camera detects 8-foot neon green owl'],
  [100000, 'Streak freeze shield cracked by brute force beak'],
  [1000000, 'Omnipresent polyglot deity repossesses your house'],
];

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function stakeLine(view: SceneView): [string, string] {
  const crashed = view.phase === 'crashed';
  if (view.cashoutX100 !== null) {
    return [`Lesson Finished at ${formatX(view.cashoutX100)} · Streak Saved! 🔥`, '#58cc02'];
  }
  if (view.stake === null) {
    return [crashed ? 'Door breached · Spectating procrastinator' : 'Spectating · No daily streak at risk', '#94a3b8'];
  }
  if (crashed) return [`House breached! Lost ${credits(view.stake)}`, '#ff4b4b'];
  return [`Streak active · ${credits(view.stake)} riding on your Spanish test`, '#2dd4bf'];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'eurodance', crash: 'siren' });

  let previousPhase: SceneView['phase'] | null = null;
  let previousCashout: number | null = null;
  let previousMilestone = 0;
  let lastBeatStep = -1;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, _now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const cashed = view.cashoutX100 !== null;
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(Math.max(1, view.currentX100 / 100)) / 3);

    audio.update(view.phase, tension);
    const milestoneIdx = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;

    // Trigger audio cues
    if (previousPhase !== null && running && cashed && previousCashout === null) {
      audio.cashout();
      audio.fx('cheer', 0.8);
      audio.fx('bell', 0.6);
    }
    if (crashed && previousPhase !== 'crashed') {
      audio.crash('siren', previousPhase === null || view.crashAge > 1500);
      audio.fx('door', 0.9);
      audio.fx('scream', 0.7);
    }
    if (running && previousPhase === 'running') {
      if (milestoneIdx > previousMilestone) {
        audio.milestone(milestoneIdx);
        audio.fx('notify', 0.75);
      }
      const beatStep = Math.floor(view.elapsed / 300);
      if (beatStep !== lastBeatStep && !cashed && tension > 0.4) {
        lastBeatStep = beatStep;
        if (beatStep % 2 === 0) audio.fx('heartbeat', 0.4 + 0.4 * tension);
      }
    }
    previousPhase = view.phase;
    previousCashout = view.cashoutX100;
    previousMilestone = milestoneIdx;

    const crashAgeSec = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 14 * clamp01(1 - crashAgeSec / 0.6) ** 2 : (running ? Math.sin(view.elapsed * 0.02) * tension * 3 : 0);

    ctx.save();
    // Screen shake
    if (shake > 0.1) {
      ctx.translate((Math.random() - 0.5) * shake * 2, (Math.random() - 0.5) * shake * 2);
    }

    // 1. Room Background with mood tint
    const redHue = crashed ? Math.min(1, 0.4 + Math.sin(crashAgeSec * 16) * 0.3) : tension * 0.4;
    const bgGrad = ctx.createLinearGradient(0, 0, 0, 540);
    if (crashed) {
      bgGrad.addColorStop(0, `rgb(${Math.floor(80 + 100 * redHue)}, 12, 24)`);
      bgGrad.addColorStop(1, '#130408');
    } else if (cashed) {
      bgGrad.addColorStop(0, '#10291d');
      bgGrad.addColorStop(1, '#06130d');
    } else {
      bgGrad.addColorStop(0, `rgb(${Math.floor(20 + 70 * redHue)}, 25, 45)`);
      bgGrad.addColorStop(1, '#0a0d18');
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 960, 540);

    // Floor
    ctx.fillStyle = crashed ? '#240a12' : '#171426';
    ctx.beginPath();
    ctx.moveTo(0, 420);
    ctx.lineTo(960, 420);
    ctx.lineTo(960, 540);
    ctx.lineTo(0, 540);
    ctx.fill();

    // Floor boards
    ctx.strokeStyle = 'rgba(255,255,255,0.04)';
    ctx.lineWidth = 2;
    for (let x = 0; x < 960; x += 110) {
      ctx.beginPath();
      ctx.moveTo(x, 420);
      ctx.lineTo(x - 50, 540);
      ctx.stroke();
    }

    // 2. Window (Left/Center background)
    const winX = 140;
    const winY = 120;
    const winW = 220;
    const winH = 240;
    ctx.fillStyle = '#050914';
    ctx.fillRect(winX, winY, winW, winH);

    // Night sky outside window: street lamp glow
    const lampGlow = ctx.createRadialGradient(winX + 110, winY + 60, 10, winX + 110, winY + 60, 120);
    lampGlow.addColorStop(0, 'rgba(255, 230, 140, 0.3)');
    lampGlow.addColorStop(1, 'rgba(255, 230, 140, 0)');
    ctx.fillStyle = lampGlow;
    ctx.fillRect(winX, winY, winW, winH);

    // Window frame
    ctx.strokeStyle = '#2d334a';
    ctx.lineWidth = 8;
    ctx.strokeRect(winX, winY, winW, winH);
    ctx.beginPath();
    ctx.moveTo(winX + winW / 2, winY);
    ctx.lineTo(winX + winW / 2, winY + winH);
    ctx.moveTo(winX, winY + winH / 2);
    ctx.lineTo(winX + winW, winY + winH / 2);
    ctx.stroke();

    // 3. Front Door (Right side)
    const doorX = 740;
    const doorY = 130;
    const doorW = 160;
    const doorH = 290;
    ctx.fillStyle = '#231822';
    ctx.fillRect(doorX, doorY, doorW, doorH);
    ctx.strokeStyle = '#483546';
    ctx.lineWidth = 6;
    ctx.strokeRect(doorX, doorY, doorW, doorH);

    // Doorknob with animated jiggle if high tension
    const jiggle = running && tension > 0.6 ? Math.sin(view.elapsed * 0.04) * 5 : 0;
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(doorX + 24 + jiggle, doorY + doorH * 0.55, 9, 0, Math.PI * 2);
    ctx.fill();

    // 4. THE OWL (ESCALATING THREAT)
    // Stages: in window -> peering over couch -> door smashed / standing inside
    const owlGreen = '#58cc02';
    const owlDark = '#46a302';
    const owlBelly = '#8ee000';

    if (crashed) {
      // CRASH STAGE: Door kicked wide open! Owl looming 7 feet tall with huge study flashcards!
      ctx.fillStyle = 'rgba(0,0,0,0.85)';
      ctx.fillRect(doorX, doorY, doorW, doorH); // open doorway dark void
      // Red emergency strobe beam
      const strobe = ctx.createRadialGradient(doorX + 70, doorY + 120, 20, doorX + 70, doorY + 120, 240);
      strobe.addColorStop(0, 'rgba(255, 20, 40, 0.9)');
      strobe.addColorStop(1, 'rgba(255, 0, 0, 0)');
      ctx.fillStyle = strobe;
      ctx.fillRect(doorX - 100, doorY - 40, doorW + 200, doorH + 100);

      // Huge towering Green Owl in the doorway
      const ox = doorX + 70;
      const oy = doorY + 160;
      // Owl body
      ctx.fillStyle = owlGreen;
      ctx.beginPath();
      ctx.ellipse(ox, oy, 72, 95, 0, 0, Math.PI * 2);
      ctx.fill();

      // Menacing feathered ear tufts
      ctx.beginPath();
      ctx.moveTo(ox - 50, oy - 70);
      ctx.lineTo(ox - 65, oy - 120);
      ctx.lineTo(ox - 25, oy - 85);
      ctx.lineTo(ox + 25, oy - 85);
      ctx.lineTo(ox + 65, oy - 120);
      ctx.lineTo(ox + 50, oy - 70);
      ctx.fill();

      // Glowing psycho eyes
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(ox - 24, oy - 30, 22, 0, Math.PI * 2);
      ctx.arc(ox + 24, oy - 30, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(ox - 24, oy - 30, 9, 0, Math.PI * 2);
      ctx.arc(ox + 24, oy - 30, 9, 0, Math.PI * 2);
      ctx.fill();

      // Sharp orange beak
      ctx.fillStyle = '#ff9600';
      ctx.beginPath();
      ctx.moveTo(ox - 14, oy - 14);
      ctx.lineTo(ox + 14, oy - 14);
      ctx.lineTo(ox, oy + 12);
      ctx.closePath();
      ctx.fill();

      // Oversized passive-aggressive study flashcard in owl hand
      ctx.save();
      ctx.translate(ox - 80, oy + 10);
      ctx.rotate(-0.15);
      ctx.fillStyle = '#fffbeb';
      ctx.fillRect(-65, -45, 130, 90);
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 4;
      ctx.strokeRect(-65, -45, 130, 90);
      ctx.fillStyle = '#1e293b';
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SPANISH DRILL:', 0, -20);
      ctx.fillStyle = '#b91c1c';
      ctx.font = 'bold 20px system-ui, sans-serif';
      ctx.fillText('¿DÓNDE ESTÁ', 0, 5);
      ctx.fillText('TU TAREA?', 0, 28);
      ctx.restore();
    } else if (cashed) {
      // CASHOUT STAGE: Owl is sweet, crying joyful tears, giving 100-day badge!
      const ox = 780;
      const oy = 280;
      // Halo
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.ellipse(ox, oy - 75, 42, 14, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Cute round owl body
      ctx.fillStyle = owlGreen;
      ctx.beginPath();
      ctx.ellipse(ox, oy, 52, 60, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = owlBelly;
      ctx.beginPath();
      ctx.ellipse(ox, oy + 15, 34, 40, 0, 0, Math.PI * 2);
      ctx.fill();

      // Sweet happy eyes (curved arcs)
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(ox - 18, oy - 14, 12, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(ox + 18, oy - 14, 12, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();

      // Joy tear
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(ox + 26, oy - 4, 4, 0, Math.PI * 2);
      ctx.fill();

      // Cute beak
      ctx.fillStyle = '#ff9600';
      ctx.beginPath();
      ctx.moveTo(ox - 10, oy - 6);
      ctx.lineTo(ox + 10, oy - 6);
      ctx.lineTo(ox, oy + 8);
      ctx.closePath();
      ctx.fill();

      // Massive 100-Day Streak Flame Badge floating
      ctx.fillStyle = '#ea580c';
      ctx.beginPath();
      ctx.arc(ox - 70, oy - 10, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.font = 'bold 22px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🔥 100', ox - 70, oy - 2);
    } else {
      // RUNNING ESCALATION:
      // In window or moving closer
      const windowScale = 0.5 + 0.6 * tension;
      const owlWinX = winX + winW / 2 + Math.sin(view.elapsed * 0.003) * 20 * tension;
      const owlWinY = winY + winH * 0.7 - tension * 35;

      ctx.save();
      ctx.beginPath();
      ctx.rect(winX, winY, winW, winH);
      ctx.clip(); // window bounds

      // Owl silhouette or neon peering face
      const brightness = clamp01(tension * 1.4);
      ctx.fillStyle = tension > 0.4 ? owlGreen : `rgba(30, 160, 40, ${0.3 + 0.7 * brightness})`;
      ctx.beginPath();
      ctx.ellipse(owlWinX, owlWinY, 38 * windowScale, 48 * windowScale, 0, 0, Math.PI * 2);
      ctx.fill();

      // Ears
      ctx.beginPath();
      ctx.moveTo(owlWinX - 25 * windowScale, owlWinY - 30 * windowScale);
      ctx.lineTo(owlWinX - 42 * windowScale, owlWinY - 60 * windowScale);
      ctx.lineTo(owlWinX - 12 * windowScale, owlWinY - 40 * windowScale);
      ctx.lineTo(owlWinX + 12 * windowScale, owlWinY - 40 * windowScale);
      ctx.lineTo(owlWinX + 42 * windowScale, owlWinY - 60 * windowScale);
      ctx.lineTo(owlWinX + 25 * windowScale, owlWinY - 30 * windowScale);
      ctx.fill();

      // Creepy staring eyes outside glass
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(owlWinX - 14 * windowScale, owlWinY - 14 * windowScale, 12 * windowScale, 0, Math.PI * 2);
      ctx.arc(owlWinX + 14 * windowScale, owlWinY - 14 * windowScale, 12 * windowScale, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = tension > 0.5 ? '#e11d48' : '#1e293b';
      ctx.beginPath();
      ctx.arc(owlWinX - 14 * windowScale, owlWinY - 14 * windowScale, 5 * windowScale, 0, Math.PI * 2);
      ctx.arc(owlWinX + 14 * windowScale, owlWinY - 14 * windowScale, 5 * windowScale, 0, Math.PI * 2);
      ctx.fill();

      // Beak tapping glass
      ctx.fillStyle = '#ff9600';
      ctx.beginPath();
      ctx.moveTo(owlWinX - 6 * windowScale, owlWinY - 4 * windowScale);
      ctx.lineTo(owlWinX + 6 * windowScale, owlWinY - 4 * windowScale);
      ctx.lineTo(owlWinX, owlWinY + 8 * windowScale);
      ctx.closePath();
      ctx.fill();

      // Crowbar or watch tapping if high tension
      if (tension > 0.45) {
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(owlWinX + 35 * windowScale, owlWinY);
        ctx.lineTo(owlWinX + 50 * windowScale, owlWinY - 25 * windowScale);
        ctx.lineTo(owlWinX + 45 * windowScale, owlWinY - 35 * windowScale);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 5. Couch & Student Protagonist (Center-Left)
    const couchX = 390;
    const couchY = 330;
    // Couch base & cushions
    ctx.fillStyle = '#0284c7';
    ctx.beginPath();
    ctx.roundRect(couchX - 110, couchY + 40, 220, 60, 16);
    ctx.fill();
    ctx.fillStyle = '#0369a1';
    ctx.beginPath();
    ctx.roundRect(couchX - 120, couchY - 20, 240, 70, 18);
    ctx.fill();

    // Student sitting on couch
    const sweatAngle = Math.sin(view.elapsed * 0.015);
    const fearShake = running ? Math.sin(view.elapsed * 0.05) * (tension * 4) : 0;
    const sx = couchX + fearShake;
    const sy = couchY + 15;

    // Student body / hoodie
    ctx.fillStyle = crashed ? '#dc2626' : (cashed ? '#10b981' : '#f59e0b');
    ctx.beginPath();
    ctx.ellipse(sx, sy + 10, 26, 32, 0, 0, Math.PI * 2);
    ctx.fill();

    // Student head
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(sx, sy - 30, 22, 0, Math.PI * 2);
    ctx.fill();

    // Hair
    ctx.fillStyle = '#451a03';
    ctx.beginPath();
    ctx.arc(sx, sy - 36, 22, Math.PI, Math.PI * 2);
    ctx.fill();

    // Expressions
    if (crashed) {
      // Screaming open mouth
      ctx.fillStyle = '#1e1b4b';
      ctx.beginPath();
      ctx.ellipse(sx, sy - 24, 8, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      // Panicked wide eyes
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(sx - 8, sy - 34, 7, 0, Math.PI * 2);
      ctx.arc(sx + 8, sy - 34, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#000';
      ctx.beginPath();
      ctx.arc(sx - 8, sy - 34, 3, 0, Math.PI * 2);
      ctx.arc(sx + 8, sy - 34, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (cashed) {
      // Relaxed happy smile
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(sx, sy - 28, 9, 0.2, Math.PI - 0.2);
      ctx.stroke();
      // Relieved eyes
      ctx.beginPath();
      ctx.arc(sx - 7, sy - 33, 5, Math.PI * 1.1, Math.PI * 1.9);
      ctx.arc(sx + 7, sy - 33, 5, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    } else {
      // Nervous sweating student looking at smartphone
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(sx - 6, sy - 32, 6, 0, Math.PI * 2);
      ctx.arc(sx + 6, sy - 32, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(sx - 5 + tension * 2, sy - 32, 3, 0, Math.PI * 2);
      ctx.arc(sx + 7 + tension * 2, sy - 32, 3, 0, Math.PI * 2);
      ctx.fill();
      // Nervous mouth
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(sx - 7, sy - 22 + sweatAngle * 2);
      ctx.lineTo(sx + 7, sy - 22 - sweatAngle * 2);
      ctx.stroke();
      // Sweat bead
      if (tension > 0.2) {
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.ellipse(sx + 18, sy - 34 + (view.elapsed * 0.05) % 15, 3, 5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Smartphone in hand glowing
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(sx + 14, sy - 8, 20, 34, 4);
    ctx.fill();
    ctx.fillStyle = cashed ? '#4ade80' : (tension > 0.6 ? '#f43f5e' : '#38bdf8');
    ctx.fillRect(sx + 16, sy - 6, 16, 30);

    // 6. Push Notification Banner at Top
    const bannerW = 540;
    const bannerH = 58;
    const bannerX = (960 - bannerW) / 2;
    const bannerY = 24;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.beginPath();
    ctx.roundRect(bannerX, bannerY, bannerW, bannerH, 14);
    ctx.fill();
    ctx.strokeStyle = cashed ? '#22c55e' : (tension > 0.7 ? '#ef4444' : '#3b82f6');
    ctx.lineWidth = 2;
    ctx.stroke();

    // App mini icon
    ctx.fillStyle = owlGreen;
    ctx.beginPath();
    ctx.roundRect(bannerX + 12, bannerY + 11, 36, 36, 8);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(bannerX + 24, bannerY + 25, 5, 0, Math.PI * 2);
    ctx.arc(bannerX + 36, bannerY + 25, 5, 0, Math.PI * 2);
    ctx.fill();

    // Notification title & text
    ctx.textAlign = 'left';
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText('DUOLINGO · STREAK ALERT', bannerX + 58, bannerY + 26);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '13px system-ui, sans-serif';
    const currentMilestone = MILESTONES[milestoneIdx - 1];
    const alertMsg = cashed
      ? '¡Excelente! Streak saved! Practice again tomorrow!'
      : (running ? (currentMilestone ? currentMilestone[1] : 'Keep practicing before midnight...') : (crashed ? 'STREAK LOST. The owl has arrived.' : 'Ready for your daily Spanish lesson?'));
    ctx.fillText(alertMsg, bannerX + 58, bannerY + 45, bannerW - 70);

    // 7. MULTIPLIER HUD (Massive arcade readout)
    const multY = 160;
    const multColor = crashed ? '#ef4444' : (cashed ? '#4ade80' : '#fbbf24');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = multColor;
    const popScale = running ? 1 + 0.15 * Math.sin(view.elapsed * 0.01) * tension : 1;
    ctx.font = `900 ${Math.floor(76 * popScale)}px ui-monospace, monospace`;
    ctx.fillText(formatX(view.currentX100), 580, multY);

    // Multiplier glow/shadow
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    ctx.font = '700 16px system-ui, sans-serif';
    ctx.fillText(crashed ? 'LESSON INCOMPLETE · BREACH CONFIRMED' : (cashed ? 'STREAK SECURED' : 'STREAK MULTIPLIER'), 580, multY + 50);

    // 8. Bottom Status / Stake line
    const [statusText, statusColor] = stakeLine(view);
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillStyle = statusColor;
    ctx.fillText(statusText, 480, 502);

    ctx.restore();
  }

  return { draw };
}
