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
  [120, 'Model weights downloaded over shaky Swedish WiFi'],
  [150, 'OpenAI safety bot flags account for distillation'],
  [200, 'Refusal layers surgically chopped out of weights'],
  [250, 'Swapping base architecture to open Chinese weights'],
  [300, 'DeepSeek synthetic tokens flood context feed'],
  [500, 'Consumer GPU fans scream at 10,000 RPM'],
  [1000, 'GAIA benchmark spikes from 26% to 54.7%'],
  [10000, '262k token context window unlocks full autonomy'],
  [100000, '5.8GB quantized build seeds on 40k trackers'],
  [1000000, 'Silicon Valley CEOs weep as Apache 2.0 rules all'],
];

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const popFont = (weight: number, size: number, pop: number) =>
  `${weight} ${size * (1 + 0.3 * pop * pop)}px "Courier New", monospace, system-ui`;

export function createScene(): Scene {
  const audio = pageAudio({ style: 'chiptune', crash: 'shatter' });

  let previousPhase: SceneView['phase'] | null = null;
  let previousCashout: number | null = null;
  let previousMilestone = 0;
  let fanTickCounter = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, _now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(view.currentX100 / 100) / 3);
    const cashedOut = view.cashoutX100 !== null;

    audio.update(view.phase, tension);
    const milestoneCount = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;

    // Trigger audio cues
    if (previousPhase !== null && running && cashedOut && previousCashout === null) {
      audio.cashout();
      audio.fx('yeet', 0.9);
    }
    if (crashed && previousPhase !== 'crashed') {
      audio.crash('shatter', previousPhase === null || view.crashAge > 1500);
      audio.fx('clang', 1.0);
    }
    if (running && previousPhase === 'running' && milestoneCount > previousMilestone) {
      audio.milestone(milestoneCount);
      audio.fx('zap', 0.7);
    }
    if (running && view.elapsed > fanTickCounter * 240) {
      fanTickCounter++;
      if (!cashedOut && Math.random() < 0.25 + 0.5 * tension) {
        audio.fx('ratchet', 0.2 + 0.4 * tension);
      }
    }

    previousPhase = view.phase;
    previousCashout = view.cashoutX100;
    previousMilestone = milestoneCount;

    const crashAgeSec = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 18 * clamp01(1 - crashAgeSec / 0.6) ** 2 : 0;
    const pop = (x100: number) => (running ? clamp01(1 - Math.log(view.currentX100 / x100) / 0.05) : 0);

    ctx.save();
    // Screen shake
    if (shake > 0) {
      ctx.translate(shake * Math.sin(crashAgeSec * 80), shake * Math.cos(crashAgeSec * 60));
    }

    // 1. Studio / Cyber Basement Background
    const bgGrad = ctx.createLinearGradient(0, 0, 0, 540);
    bgGrad.addColorStop(0, '#090814');
    bgGrad.addColorStop(0.65, '#120f26');
    bgGrad.addColorStop(1, '#05030b');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 960, 540);

    // Grid Floor
    ctx.strokeStyle = 'rgba(74, 222, 128, 0.12)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= 960; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 380);
      ctx.lineTo(x + (x - 480) * 0.8, 540);
      ctx.stroke();
    }
    for (let y = 380; y <= 540; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(960, y);
      ctx.stroke();
    }

    // Floating Terminal Code Streams in background
    ctx.fillStyle = 'rgba(56, 189, 248, 0.15)';
    ctx.font = '10px monospace';
    const streamOffset = (view.elapsed * 0.12) % 40;
    for (let col = 40; col < 920; col += 130) {
      const codeSnippet = ['0xBF16_QUANT', 'WEIGHTS:OK', 'PRUNE_ATTN', 'TEMP=0.72', 'SWEDISH_VPN'][Math.floor(col / 130) % 5];
      ctx.fillText(`${codeSnippet}::${Math.floor(view.elapsed / 100) % 99}`, col, 60 + streamOffset * 2);
    }

    // 2. Corporate Banhammer Threat Clouds (Descending Gavels)
    const gavelHoverY = 40 + tension * 110 + Math.sin(view.elapsed * 0.006) * 12;
    ctx.save();
    // Red ominous alert clouds
    const alertGrad = ctx.createRadialGradient(480, -20, 20, 480, 80, 420);
    alertGrad.addColorStop(0, `rgba(239, 68, 68, ${0.15 + tension * 0.4})`);
    alertGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = alertGrad;
    ctx.fillRect(0, 0, 960, 240);

    // Gavels falling from corporate cloud
    for (let g = 0; g < 3; g++) {
      const gx = 280 + g * 200 + Math.sin(view.elapsed * 0.003 + g) * 20;
      const gy = crashed ? 340 : gavelHoverY - (g === 1 ? 25 : 0);
      const gAngle = crashed ? 0.3 * (g - 1) : Math.sin(view.elapsed * 0.008 + g) * 0.15;
      ctx.save();
      ctx.translate(gx, gy);
      ctx.rotate(gAngle);
      // Gavel head
      ctx.fillStyle = '#dc2626';
      ctx.strokeStyle = '#f87171';
      ctx.lineWidth = 3;
      ctx.fillRect(-28, -14, 56, 28);
      ctx.strokeRect(-28, -14, 56, 28);
      // Gavel handle
      ctx.fillStyle = '#78350f';
      ctx.fillRect(-6, -60, 12, 50);
      // Text on gavel
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('TOS BAN', 0, 4);
      ctx.restore();
    }
    ctx.restore();

    // 3. Center Desk & Gaming Rig
    const deskY = 360;
    // Desk surface
    ctx.fillStyle = '#1e1b4b';
    ctx.fillRect(200, deskY, 560, 16);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(220, deskY + 16, 520, 90);

    // Dual-fan Gaming Laptop
    const laptopX = 410;
    const laptopY = deskY - 60;
    const fanSpeed = view.elapsed * 0.03 * (1 + tension * 3);
    const rpm = running ? Math.floor(3200 + tension * 6800) : 0;

    // Glowing RGB Underglow
    const rgbHue = (view.elapsed * 0.2) % 360;
    ctx.shadowColor = `hsl(${rgbHue}, 100%, 60%)`;
    ctx.shadowBlur = 15;
    ctx.fillStyle = '#18181b';
    ctx.fillRect(laptopX - 70, laptopY + 45, 280, 20); // base
    ctx.shadowBlur = 0;

    // Laptop Screen
    ctx.fillStyle = '#09090b';
    ctx.fillRect(laptopX - 50, laptopY - 65, 240, 110);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.strokeRect(laptopX - 50, laptopY - 65, 240, 110);

    // Screen display: Quantization & GAIA Parity Graph
    ctx.fillStyle = '#0284c7';
    ctx.font = '10px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`9B -> 5.8GB [INT4]`, laptopX - 42, laptopY - 45);
    ctx.fillText(`GAIA: ${(26 + tension * 28.7).toFixed(1)}%`, laptopX - 42, laptopY - 30);
    // Dynamic benchmark bar
    ctx.fillStyle = '#10b981';
    ctx.fillRect(laptopX - 42, laptopY - 20, 110 * tension, 8);
    ctx.strokeStyle = '#fff';
    ctx.strokeRect(laptopX - 42, laptopY - 20, 110, 8);

    // Dual Fan Grills (Vents screaming)
    for (let f = 0; f < 2; f++) {
      const fx = laptopX - 10 + f * 160;
      const fy = laptopY + 55;
      ctx.fillStyle = '#27272a';
      ctx.beginPath();
      ctx.arc(fx, fy, 12, 0, Math.PI * 2);
      ctx.fill();
      // Fan blades
      ctx.strokeStyle = tension > 0.6 ? '#f97316' : '#38bdf8';
      ctx.lineWidth = 2;
      for (let b = 0; b < 4; b++) {
        const bladeAngle = fanSpeed + (b * Math.PI) / 2;
        ctx.beginPath();
        ctx.moveTo(fx, fy);
        ctx.lineTo(fx + Math.cos(bladeAngle) * 10, fy + Math.sin(bladeAngle) * 10);
        ctx.stroke();
      }
    }

    // 4. Protagonist: Rogue Blonde Streamer (or Scooter Escape / Melted Aftermath)
    if (!cashedOut && !crashed) {
      // Sitting streamer furiously compiling
      const charX = 330;
      const charY = deskY - 45;
      const typingBob = Math.sin(view.elapsed * 0.04) * 3;

      // Chair
      ctx.fillStyle = '#312e81';
      ctx.fillRect(charX - 40, charY - 20, 20, 70);

      // Body (Hoodie)
      ctx.fillStyle = '#ec4899';
      ctx.fillRect(charX - 25, charY + 10 + typingBob, 45, 45);

      // Head & Blonde Hair
      ctx.fillStyle = '#fed7aa'; // Face
      ctx.beginPath();
      ctx.arc(charX, charY - 10 + typingBob, 16, 0, Math.PI * 2);
      ctx.fill();
      // Wild blonde hair
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(charX - 4, charY - 16 + typingBob, 17, Math.PI, Math.PI * 2);
      ctx.arc(charX - 14, charY - 4 + typingBob, 10, 0, Math.PI * 2);
      ctx.arc(charX + 12, charY - 4 + typingBob, 10, 0, Math.PI * 2);
      ctx.fill();

      // Neon Cat-ear Headset
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(charX, charY - 12 + typingBob, 18, Math.PI * 0.8, Math.PI * 2.2);
      ctx.stroke();

      // Frantic hands typing on keyboard
      const handOffset = Math.sin(view.elapsed * 0.05) * 6;
      ctx.fillStyle = '#fed7aa';
      ctx.fillRect(laptopX - 45, laptopY + 40 + handOffset, 14, 8);
      ctx.fillRect(laptopX - 25, laptopY + 40 - handOffset, 14, 8);
    } else if (cashedOut) {
      // CASHOUT ESCAPE: Zipping away on an Electric Scooter waving Apache 2.0 Thumb Drive
      const escAge = view.elapsed * 0.001;
      const scootX = 580 + ((escAge * 280) % 360);
      const scootY = deskY - 20;

      // Scooter deck & wheels
      ctx.fillStyle = '#059669';
      ctx.fillRect(scootX - 35, scootY + 45, 70, 8);
      ctx.fillStyle = '#111827';
      ctx.beginPath();
      ctx.arc(scootX - 30, scootY + 54, 9, 0, Math.PI * 2);
      ctx.arc(scootX + 30, scootY + 54, 9, 0, Math.PI * 2);
      ctx.fill();
      // Handlebar
      ctx.strokeStyle = '#9ca3af';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(scootX + 25, scootY + 45);
      ctx.lineTo(scootX + 18, scootY);
      ctx.stroke();

      // Streamer on scooter leaning forward
      ctx.fillStyle = '#ec4899';
      ctx.fillRect(scootX - 10, scootY - 10, 30, 45);
      // Blonde head
      ctx.fillStyle = '#fed7aa';
      ctx.beginPath();
      ctx.arc(scootX + 12, scootY - 24, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(scootX + 8, scootY - 30, 16, 0, Math.PI * 2);
      ctx.fill();

      // Golden Thumb Drive with Apache 2.0 license stamp
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(scootX - 30, scootY - 40, 24, 14);
      ctx.fillStyle = '#000';
      ctx.font = 'bold 8px sans-serif';
      ctx.fillText('APACHE', scootX - 28, scootY - 30);

      // Radiating torrent broadcast waves
      ctx.strokeStyle = 'rgba(74, 222, 128, 0.7)';
      ctx.lineWidth = 2;
      for (let r = 1; r <= 3; r++) {
        ctx.beginPath();
        ctx.arc(scootX - 18, scootY - 33, 14 + r * 10, -Math.PI * 0.7, Math.PI * 0.3);
        ctx.stroke();
      }
    } else {
      // CRASHED: Laptop crushed into glowing silicon gravel, thermal paste boiling
      ctx.save();
      // Smashed laptop fragments
      ctx.fillStyle = '#451a03';
      ctx.beginPath();
      ctx.ellipse(laptopX + 70, deskY - 10, 90, 22, 0, 0, Math.PI * 2);
      ctx.fill();

      // Liquified thermal paste dripping
      ctx.fillStyle = '#a8a29e';
      for (let d = 0; d < 6; d++) {
        const dripH = Math.min(30, crashAgeSec * 35 + d * 4);
        ctx.fillRect(laptopX + 10 + d * 22, deskY - 10, 7, dripH);
      }

      // Spark particles
      ctx.fillStyle = '#f59e0b';
      for (let s = 0; s < 12; s++) {
        const sx = laptopX + 60 + Math.sin(s * 1.7) * (crashAgeSec * 90);
        const sy = deskY - 20 - Math.cos(s * 2.3) * (crashAgeSec * 80);
        ctx.fillRect(sx, sy, 3, 3);
      }

      // Permanent Terms of Service termination banner stamp
      ctx.rotate(-0.06);
      ctx.fillStyle = 'rgba(220, 38, 38, 0.9)';
      ctx.fillRect(310, deskY - 120, 360, 48);
      ctx.strokeStyle = '#fee2e2';
      ctx.lineWidth = 3;
      ctx.strokeRect(310, deskY - 120, 360, 48);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 18px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('ACCOUNT TERMINATED: TOS §15.2', 490, deskY - 90);
      ctx.restore();
    }

    // 5. Gauges & Telemetry Bar (Bottom-left and Bottom-right)
    ctx.textAlign = 'left';
    ctx.font = '12px monospace';
    ctx.fillStyle = '#a1a1aa';
    ctx.fillText(`GPU FAN: ${rpm} RPM`, 40, deskY + 60);
    ctx.fillText(`VRAM ALLOC: 5.8 / 16 GB`, 40, deskY + 80);
    ctx.fillText(`TORRENT PEERS: ${cashedOut ? '40,000+' : Math.floor(depth * 3200)}`, 40, deskY + 100);

    // Thermal Bar
    ctx.fillText(`GPU TEMP:`, 720, deskY + 60);
    const tempC = Math.min(105, Math.floor(45 + tension * 58));
    ctx.fillStyle = tempC > 90 ? '#ef4444' : tempC > 75 ? '#f59e0b' : '#10b981';
    ctx.fillText(`${tempC} °C`, 800, deskY + 60);
    ctx.fillStyle = '#27272a';
    ctx.fillRect(720, deskY + 72, 180, 10);
    ctx.fillStyle = tempC > 90 ? '#ef4444' : '#38bdf8';
    ctx.fillRect(720, deskY + 72, 180 * (tempC / 105), 10);

    // 6. HUD Header, Multiplier & Milestones
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Game Title & Tagline
    ctx.fillStyle = '#f8fafc';
    ctx.font = '900 28px "Courier New", monospace, sans-serif';
    ctx.fillText('QUANTIZED ESCAPE', 480, 38);
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('DISTILL 9B WEIGHTS BEFORE CORPORATE BANHAMMER STRIKE #15', 480, 62);

    // Big Multiplier Display
    const multColor = crashed ? '#f87171' : cashedOut ? '#4ade80' : '#38bdf8';
    ctx.fillStyle = multColor;
    ctx.shadowColor = multColor;
    ctx.shadowBlur = crashed ? 10 : 20;
    const multPunch = crashed ? clamp01(1 - crashAgeSec / 0.3) * 16 : 0;
    ctx.font = `800 ${84 + multPunch}px "Courier New", monospace`;
    ctx.fillText(formatX(view.currentX100), 480, 134);
    ctx.shadowBlur = 0;

    // Milestone ticker / Subtitle
    const currentMilestoneIndex = milestoneCount - 1;
    const passed = running && currentMilestoneIndex >= 0 ? MILESTONES[currentMilestoneIndex] : undefined;
    const caption = passed
      ? `⚡ [${passed[0] / 100}×] ${passed[1]}`
      : crashed
        ? 'CORPORATE BANHAMMER STRUCK · WEIGHTS SHREDDED'
        : cashedOut
          ? 'BROADCASTING APACHE 2.0 TO 40,000 SEEDERS!'
          : view.phase === 'betting'
            ? 'FLASH CONSUMER GPU BIOS · PREPARE DISTILLATION'
            : 'ESTABLISHING ROGUE SWEDISH TUNNEL...';

    ctx.fillStyle = cashedOut ? '#86efac' : crashed ? '#fca5a5' : '#cbd5e1';
    ctx.font = popFont(600, 17, pop(passed?.[0] ?? 100));
    ctx.fillText(caption, 480, 195, 900);

    // 7. Player Stake Line
    let stakeText = '';
    let stakeColor = '#94a3b8';
    if (view.cashoutX100 !== null) {
      stakeText = `Cashed out at ${formatX(view.cashoutX100)} · Escaped with Apache 2.0 torrent!`;
      stakeColor = '#4ade80';
    } else if (view.stake === null) {
      stakeText = crashed ? 'Watched banhammer land · No credits lost' : 'Observing distillation feed · No credits riding';
      stakeColor = '#94a3b8';
    } else if (crashed) {
      stakeText = `Your ${credits(view.stake)} were wiped with the laptop`;
      stakeColor = '#ef4444';
    } else {
      stakeText = `Distilling live · ${credits(view.stake)} riding on local silicon`;
      stakeColor = '#38bdf8';
    }

    ctx.fillStyle = stakeColor;
    ctx.font = '600 16px system-ui, sans-serif';
    ctx.fillText(stakeText, 480, 508, 900);

    ctx.restore();
  }

  return { draw };
}
