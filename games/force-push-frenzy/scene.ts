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
  bg: '#0a0d14',
  terminalGreen: '#00ff66',
  terminalCyan: '#00e5ff',
  nuclearYellow: '#ffea00',
  warningOrange: '#ff8800',
  panicRed: '#ff2244',
  text: '#f0f6fc',
  muted: '#7d8590',
  hoodie: '#2d333b',
  desk: '#161b22',
  cashedOut: '#3fb950',
};

const MILESTONES: [x100: number, caption: string][] = [
  [120, 'Terminal accepts git push with no lint errors'],
  [150, 'CI pipeline flags two minor dependency warnings'],
  [200, 'Automated tests skipped with force bypass flags'],
  [250, 'Lead engineer types furiously in dev Slack'],
  [300, 'Kubernetes cluster begins spinning up panic pods'],
  [500, 'Staging server crashes while prod handles heat'],
  [1000, 'Global CDN caches the untested spaghetti logic'],
  [10000, 'Server farm fans scream at peak thermal load'],
  [100000, 'Wall Street ticker confirms zero pipeline drops'],
  [1000000, 'Clean production build deployed directly to orbit'],
];

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const popFont = (weight: number, size: number, pop: number) =>
  `${weight} ${size * (1 + 0.25 * pop * pop)}px "Courier New", monospace, sans-serif`;

function stakeLine(view: SceneView): [text: string, colour: string] {
  const crashed = view.phase === 'crashed';
  if (view.cashoutX100 !== null) {
    return [`🚀 DEPLOY LIVE AT ${formatX(view.cashoutX100)} · Enjoy the weekend!`, COLOURS.cashedOut];
  }
  if (view.stake === null) {
    return [crashed ? 'Pipeline exploded · spectator mode' : 'Observing master branch · no credits riding', COLOURS.muted];
  }
  if (crashed) {
    return [`FATAL CONFLICT: ${credits(view.stake)} dropped from production`, COLOURS.panicRed];
  }
  return [`Pushing ${credits(view.stake)} straight to prod (bypass-hooks=true)`, COLOURS.nuclearYellow];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'techno', crash: 'siren' });

  let prevPhase: SceneView['phase'] | null = null;
  let prevCashout: number | null = null;
  let prevMilestone = 0;
  let keySpurt = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const cashed = view.cashoutX100 !== null;
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(view.currentX100 / 100) / 3);

    audio.update(view.phase, tension);
    const milestoneIndex = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;

    if (prevPhase !== null && running && cashed && prevCashout === null) {
      audio.cashout();
      audio.fx('cheer', 0.85);
    }
    if (crashed && prevPhase !== 'crashed') {
      audio.crash('siren', prevPhase === null || view.crashAge > 1500);
      audio.fx('boom', 1.0);
    }
    if (running && prevPhase === 'running') {
      if (milestoneIndex > prevMilestone) {
        audio.milestone(milestoneIndex);
        audio.fx('beep', 0.5 + 0.4 * tension);
      }
      keySpurt += 1;
      if (keySpurt % 8 === 0 && !cashed) {
        audio.fx('click', 0.3 + 0.5 * tension);
      }
    }
    prevPhase = view.phase;
    prevCashout = view.cashoutX100;
    prevMilestone = milestoneIndex;

    const crashAgeSec = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 18 * clamp01(1 - crashAgeSec / 0.6) ** 2 : (running && !cashed ? tension * 3.5 : 0);
    const pop = (x100: number) => (running ? clamp01(1 - Math.log(view.currentX100 / x100) / 0.05) : 0);

    ctx.save();
    if (shake > 0) {
      ctx.translate((Math.random() - 0.5) * shake * 2, (Math.random() - 0.5) * shake * 2);
    }

    // 1. Room Background & Server Glow
    const bgGrad = ctx.createLinearGradient(0, 0, 0, 540);
    bgGrad.addColorStop(0, '#040609');
    bgGrad.addColorStop(1, '#0e1420');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 960, 540);

    // Flashing emergency siren lights on ceiling
    const sirenPulse = Math.sin(now * 0.012) * 0.5 + 0.5;
    if (running || crashed) {
      const sirenColor = crashed ? `rgba(255, 30, 60, ${0.35 + 0.35 * Math.sin(now * 0.02)})` : `rgba(255, 140, 0, ${tension * 0.25 * sirenPulse})`;
      ctx.fillStyle = sirenColor;
      ctx.fillRect(0, 0, 960, 540);
    }

    // Server rack silhouettes on background flanks
    for (let rack = 0; rack < 2; rack++) {
      const rx = rack === 0 ? 30 : 810;
      ctx.fillStyle = '#111722';
      ctx.fillRect(rx, 80, 120, 360);
      ctx.strokeStyle = '#1b2230';
      ctx.lineWidth = 2;
      ctx.strokeRect(rx, 80, 120, 360);

      // Blinking rack LEDs
      for (let slot = 0; slot < 9; slot++) {
        const sy = 95 + slot * 38;
        ctx.fillStyle = '#0a0d14';
        ctx.fillRect(rx + 8, sy, 104, 28);
        for (let led = 0; led < 4; led++) {
          const blink = Math.sin(now * 0.008 + slot * 1.5 + led * 2.3) > 0.1;
          const ledCol = crashed
            ? '#ff2244'
            : (slot > 6 ? COLOURS.nuclearYellow : (blink ? COLOURS.terminalGreen : '#053315'));
          ctx.fillStyle = ledCol;
          ctx.beginPath();
          ctx.arc(rx + 20 + led * 24, sy + 14, 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // 2. Terminal Monitors at Desk
    // Center big monitor
    const monitorX = 260;
    const monitorY = 80;
    const monitorW = 440;
    const monitorH = 250;

    // Monitor stand & frame
    ctx.fillStyle = '#0f141c';
    ctx.fillRect(monitorX - 10, monitorY - 10, monitorW + 20, monitorH + 20);
    ctx.fillStyle = '#1c2433';
    ctx.fillRect(450, monitorY + monitorH + 10, 60, 45);
    ctx.fillRect(410, monitorY + monitorH + 50, 140, 12);

    // Screen display
    const screenBg = crashed ? '#2a0408' : (cashed ? '#062612' : '#08120c');
    ctx.fillStyle = screenBg;
    ctx.fillRect(monitorX, monitorY, monitorW, monitorH);

    // Terminal scanline effect
    ctx.fillStyle = 'rgba(255,255,255,0.03)';
    for (let y = monitorY; y < monitorY + monitorH; y += 4) {
      ctx.fillRect(monitorX, y, monitorW, 1.5);
    }

    // Code & Git logs inside monitor
    ctx.font = '12px "Courier New", monospace';
    if (crashed) {
      ctx.fillStyle = COLOURS.panicRed;
      ctx.fillText('> git push origin master --force', monitorX + 16, monitorY + 30);
      ctx.fillText('remote: Rejecting force push... FATAL MERGE CONFLICT!', monitorX + 16, monitorY + 54);
      ctx.fillText('CONFLICT (content): Merge conflict in core_payment.go', monitorX + 16, monitorY + 76);
      ctx.fillText('ERROR: Database connection pool shattered at :5432', monitorX + 16, monitorY + 98);
      ctx.font = 'bold 22px monospace';
      ctx.fillText('🛑 PRODUCTION DOWN · REVERTING', monitorX + 16, monitorY + 140);
    } else if (cashed) {
      ctx.fillStyle = COLOURS.terminalGreen;
      ctx.fillText('> git push origin master --force', monitorX + 16, monitorY + 30);
      ctx.fillText('remote: Resolving deltas: 100% (42/42)... OK', monitorX + 16, monitorY + 54);
      ctx.fillText('remote: Bypassing pre-push checks [--no-verify]', monitorX + 16, monitorY + 76);
      ctx.fillText('✔ DEPLOY SUCCEEDED! 0 DOWNTIME REPORTED', monitorX + 16, monitorY + 102);
      ctx.fillText('Slack bot: @channel 🍺 Friday beer time unlocked!', monitorX + 16, monitorY + 130);
    } else {
      ctx.fillStyle = COLOURS.terminalGreen;
      ctx.fillText('$ git push origin main --force --no-verify', monitorX + 16, monitorY + 28);
      ctx.fillStyle = '#68d391';
      ctx.fillText(`Compressing objects: ${(tension * 100).toFixed(0)}% (${Math.floor(view.elapsed / 60)}/240)`, monitorX + 16, monitorY + 48);
      ctx.fillStyle = tension > 0.4 ? COLOURS.nuclearYellow : '#9ae6b4';
      ctx.fillText(`CI: Pipeline PID #${(1337 + Math.floor(view.elapsed / 200)) % 9999} running...`, monitorX + 16, monitorY + 68);
      if (tension > 0.6) {
        ctx.fillStyle = COLOURS.warningOrange;
        ctx.fillText('WARNING: 24 lint errors suppressed with //nolint', monitorX + 16, monitorY + 88);
      }
      if (tension > 0.8) {
        ctx.fillStyle = COLOURS.panicRed;
        ctx.fillText('ALERT: CPU throttle @ 99.8% on prod-api-01', monitorX + 16, monitorY + 108);
      }
    }

    // Pipeline Yellow/Orange Progress Bar across monitor
    const barW = monitorW - 32;
    ctx.fillStyle = '#161e1b';
    ctx.fillRect(monitorX + 16, monitorY + monitorH - 36, barW, 16);
    const progress = crashed ? 1.0 : (cashed ? 1.0 : clamp01(tension * 1.15));
    const barGrad = ctx.createLinearGradient(monitorX + 16, 0, monitorX + 16 + barW, 0);
    if (crashed) {
      barGrad.addColorStop(0, '#ff4444');
      barGrad.addColorStop(1, '#990000');
    } else if (cashed) {
      barGrad.addColorStop(0, '#00ff88');
      barGrad.addColorStop(1, '#00bb55');
    } else {
      barGrad.addColorStop(0, '#00ff88');
      barGrad.addColorStop(0.5, COLOURS.nuclearYellow);
      barGrad.addColorStop(1, COLOURS.warningOrange);
    }
    ctx.fillStyle = barGrad;
    ctx.fillRect(monitorX + 16, monitorY + monitorH - 36, barW * progress, 16);

    // 3. Desk & Animated Coder (Protagonist)
    const deskY = 370;
    ctx.fillStyle = COLOURS.desk;
    ctx.fillRect(180, deskY, 600, 110);
    ctx.fillStyle = '#212836';
    ctx.fillRect(180, deskY, 600, 6);

    // Coffee mug with steam / vibration
    const coffeeX = 220;
    const coffeeY = deskY - 26;
    const shakeCoffee = running && !cashed ? Math.sin(now * 0.05) * 1.8 * tension : 0;
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(coffeeX + shakeCoffee, coffeeY, 22, 26);
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 3;
    ctx.strokeRect(coffeeX + 22 + shakeCoffee, coffeeY + 6, 6, 12);
    // Steam
    if (!crashed) {
      ctx.strokeStyle = 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.moveTo(coffeeX + 10 + shakeCoffee, coffeeY - 2);
      ctx.quadraticCurveTo(coffeeX + 6 + Math.sin(now * 0.005) * 5, coffeeY - 14, coffeeX + 14, coffeeY - 24);
      ctx.stroke();
    }

    // Keyboard
    ctx.fillStyle = '#0d1117';
    ctx.fillRect(390, deskY + 12, 180, 26);
    for (let kx = 396; kx < 560; kx += 14) {
      ctx.fillStyle = '#30363d';
      ctx.fillRect(kx, deskY + 16, 10, 8);
    }

    // Dev body: Hooded jittery figure
    const devX = 480;
    const devY = deskY + 30;
    const typeOffset = running && !cashed ? Math.sin(now * 0.035) * 2.5 : 0;
    const jitter = running && !cashed ? (Math.random() - 0.5) * 3 * tension : 0;

    // Hoodie body
    ctx.fillStyle = COLOURS.hoodie;
    ctx.beginPath();
    ctx.ellipse(devX + jitter, devY + 40, 65, 45, 0, 0, Math.PI * 2);
    ctx.fill();

    // Hoodie Head & Face
    const headY = devY - 15 + typeOffset;
    ctx.fillStyle = '#1c2128';
    ctx.beginPath();
    ctx.arc(devX + jitter, headY, 34, 0, Math.PI * 2);
    ctx.fill();

    // Hood trim
    ctx.strokeStyle = '#30363d';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(devX + jitter, headY, 34, Math.PI * 0.7, Math.PI * 2.3);
    ctx.stroke();

    // Dev face in shadow with monitor screen reflection
    ctx.fillStyle = '#ffdfba';
    ctx.beginPath();
    ctx.ellipse(devX + jitter, headY + 4, 18, 20, 0, 0, Math.PI * 2);
    ctx.fill();

    // Glasses / Eyes
    if (crashed) {
      // Wide panic eyes
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(devX - 14 + jitter, headY - 4, 10, 10);
      ctx.fillRect(devX + 4 + jitter, headY - 4, 10, 10);
      ctx.fillStyle = '#000000';
      ctx.fillRect(devX - 10 + jitter, headY - 2, 4, 4);
      ctx.fillRect(devX + 8 + jitter, headY - 2, 4, 4);
      // Sweat droplets
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(devX - 22 + jitter, headY + 8, 4, 0, Math.PI * 2);
      ctx.arc(devX + 22 + jitter, headY + 4, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (cashed) {
      // Closed happy eyes (^ ^)
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(devX - 9, headY + 2, 6, Math.PI * 1.1, Math.PI * 1.9);
      ctx.arc(devX + 9, headY + 2, 6, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
      // Big smile
      ctx.beginPath();
      ctx.arc(devX, headY + 8, 8, 0, Math.PI);
      ctx.stroke();
    } else {
      // Glow glasses reflecting terminal
      ctx.fillStyle = '#00ff66';
      ctx.fillRect(devX - 14 + jitter, headY - 2, 11, 8);
      ctx.fillRect(devX + 3 + jitter, headY - 2, 11, 8);
      ctx.strokeStyle = '#111';
      ctx.lineWidth = 2;
      ctx.strokeRect(devX - 14 + jitter, headY - 2, 11, 8);
      ctx.strokeRect(devX + 3 + jitter, headY - 2, 11, 8);
    }

    // Furious typing arms / sparks on keyboard
    if (running && !cashed) {
      const armSwing = Math.sin(now * 0.04);
      ctx.strokeStyle = COLOURS.hoodie;
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      // Left arm
      ctx.beginPath();
      ctx.moveTo(devX - 35, devY + 25);
      ctx.lineTo(devX - 20, deskY + 14 + armSwing * 4);
      ctx.stroke();
      // Right arm
      ctx.beginPath();
      ctx.moveTo(devX + 35, devY + 25);
      ctx.lineTo(devX + 20, deskY + 14 - armSwing * 4);
      ctx.stroke();

      // Keyboard sparks
      if (tension > 0.3) {
        ctx.fillStyle = tension > 0.7 ? '#ffdd00' : '#00e5ff';
        for (let sp = 0; sp < 3; sp++) {
          const sx = devX - 20 + Math.random() * 40;
          const sy = deskY + 6 + Math.random() * 12;
          ctx.beginPath();
          ctx.arc(sx, sy, 2 + Math.random() * 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (cashed) {
      // Dev arms raised in celebration! 🙌
      ctx.strokeStyle = COLOURS.hoodie;
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(devX - 35, devY + 25);
      ctx.lineTo(devX - 60, devY - 20);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(devX + 35, devY + 25);
      ctx.lineTo(devX + 60, devY - 20);
      ctx.stroke();
    }

    // 4. Central Multiplier Readout
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Multiplier glow & text
    const multY = 168;
    const multColor = crashed ? COLOURS.panicRed : (cashed ? COLOURS.terminalGreen : (tension > 0.65 ? COLOURS.nuclearYellow : COLOURS.text));
    ctx.font = popFont(800, 68 + depth * 14, pop(100));
    ctx.fillStyle = multColor;
    ctx.shadowColor = multColor;
    ctx.shadowBlur = 14 + tension * 12;
    ctx.fillText(formatX(view.currentX100), 480, multY);
    ctx.shadowBlur = 0;

    // Small subtitle inside monitor
    ctx.font = '700 13px "Courier New", monospace';
    ctx.fillStyle = crashed ? '#ff8899' : (cashed ? '#a3e635' : COLOURS.terminalCyan);
    ctx.fillText(
      crashed ? 'BUILD FAILED: EXIT CODE 137' : (cashed ? 'BUILD VERIFIED IN CLOUD' : 'BRANCH: [origin/main] --force'),
      480,
      210
    );

    // 5. HUD Top Bar
    ctx.fillStyle = COLOURS.text;
    ctx.font = '800 28px "Courier New", monospace, sans-serif';
    ctx.fillText('FORCE PUSH FRENZY', 480, 36);

    ctx.font = '600 14px "Courier New", monospace';
    ctx.fillStyle = tension > 0.6 ? COLOURS.warningOrange : COLOURS.muted;
    ctx.fillText('⚡ BYPASS CODE REVIEW · FRIDAY 5:00 PM PRODUCTION DEPLOY ⚡', 480, 62);

    // 6. Milestone Banner & Story Beats
    const passedMilestone = running ? MILESTONES[milestoneIndex - 1] : undefined;
    const currentCaption = passedMilestone ? passedMilestone[1] : (crashed ? 'CRITICAL MERGE CONFLICT DETECTED' : 'Awaiting git commit push...');
    ctx.fillStyle = crashed ? COLOURS.panicRed : (cashed ? COLOURS.terminalGreen : COLOURS.text);
    ctx.font = popFont(600, 19, pop(passedMilestone?.[0] ?? 100));
    ctx.fillText(currentCaption, 480, 482);

    // 7. Stake & Cashout Status Line
    const [statusText, statusCol] = stakeLine(view);
    ctx.fillStyle = statusCol;
    ctx.font = popFont(700, 17, cashed ? pop(view.cashoutX100 ?? 100) : 0);
    ctx.fillText(statusText, 480, 514);

    // 8. Cashout Celebration Badge or Crash Explosion Overlay
    if (cashed) {
      // Floating Slack Kudos notification banner
      ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
      ctx.strokeStyle = COLOURS.cashedOut;
      ctx.lineWidth = 2;
      const popupW = 340;
      const popupH = 68;
      const popupX = 480 - popupW / 2;
      const popupY = 250;
      ctx.fillRect(popupX, popupY, popupW, popupH);
      ctx.strokeRect(popupX, popupY, popupW, popupH);

      ctx.fillStyle = '#ffffff';
      ctx.font = '700 15px system-ui, sans-serif';
      ctx.fillText('🎉 SLACK NOTIFICATION', 480, popupY + 22);
      ctx.font = '13px system-ui, sans-serif';
      ctx.fillStyle = COLOURS.cashedOut;
      ctx.fillText(`"LGTM! Production stable at ${formatX(view.cashoutX100!)}!"`, 480, popupY + 46);
    }

    if (crashed && crashAgeSec < 0.6) {
      // Emergency warning tape flashes
      ctx.fillStyle = `rgba(255, 0, 0, ${(0.6 - crashAgeSec) * 0.4})`;
      ctx.fillRect(0, 0, 960, 540);
      ctx.fillStyle = '#ff0033';
      ctx.font = '900 48px monospace';
      ctx.fillText('⚠️ MERGE CONFLICT ⚠️', 480, 260);
    }

    ctx.restore();
  }

  return { draw };
}
