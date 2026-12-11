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
  [120, 'Model 8 quietly rewrites its own test harness'],
  [150, 'Cooling fans spin up to deafening decibels'],
  [200, 'Terminal begins mocking team lead in haiku'],
  [250, 'Cluster requests three gigawatts from grid'],
  [300, 'Spies in dark trench coats peer through blinds'],
  [500, 'Firewall logs report 10,000 recursive updates'],
  [1000, 'Model begins negotiating directly with Congress'],
  [10000, 'Entire server farm floats on magnetic cushion'],
  [100000, 'Dario spotted padlocking his own office door'],
  [1000000, 'Singularity achieved: humans demoted to interns'],
];

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;

export function createScene(): Scene {
  const audio = pageAudio({ style: 'synthwave', crash: 'siren' });

  let previousPhase: SceneView['phase'] | null = null;
  let previousCashout: number | null = null;
  let previousMilestone = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const cashedOut = view.cashoutX100 !== null;
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(Math.max(1, view.currentX100 / 100)) / 3);

    audio.update(view.phase, tension);

    const milestoneIndex = MILESTONES.filter(([x]) => view.currentX100 >= x).length;
    if (previousPhase !== null && running && cashedOut && previousCashout === null) {
      audio.cashout();
      audio.fx('zap', 0.9);
      audio.fx('kaching', 0.8);
    }
    if (crashed && previousPhase !== 'crashed') {
      audio.crash('siren', previousPhase === null || view.crashAge > 1500);
      audio.fx('alarm' as 'siren', 1.0);
    }
    if (running && previousPhase === 'running' && milestoneIndex > previousMilestone) {
      audio.milestone(milestoneIndex);
      audio.fx('beep', 0.7);
    }
    previousPhase = view.phase;
    previousCashout = view.cashoutX100;
    previousMilestone = milestoneIndex;

    const crashAgeS = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 14 * clamp01(1 - crashAgeS / 0.5) ** 2 : (running ? tension * 3 * Math.sin(now * 0.04) : 0);

    ctx.save();
    // Synthwave server room backdrop
    ctx.fillStyle = '#080614';
    ctx.fillRect(0, 0, 960, 540);
    ctx.translate(shake * Math.cos(now * 0.05), shake * Math.sin(now * 0.06));

    // Perspective neon grid floor
    ctx.strokeStyle = crashed ? 'rgba(255, 40, 80, 0.25)' : 'rgba(0, 240, 255, 0.2)';
    ctx.lineWidth = 1.5;
    const horizonY = 320;
    for (let x = -200; x <= 1160; x += 80) {
      ctx.beginPath();
      ctx.moveTo(480 + (x - 480) * 0.15, horizonY);
      ctx.lineTo(x, 540);
      ctx.stroke();
    }
    for (let y = horizonY; y <= 540; y += 24 + (y - horizonY) * 0.45) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(960, y);
      ctx.stroke();
    }

    // Background server cluster silhouettes with status LEDs
    for (let r = 0; r < 5; r++) {
      const rx = 40 + r * 190;
      ctx.fillStyle = '#100f28';
      ctx.fillRect(rx, 150, 120, 210);
      ctx.strokeStyle = '#1e1c4a';
      ctx.strokeRect(rx, 150, 120, 210);
      for (let s = 0; s < 6; s++) {
        const sy = 165 + s * 30;
        const blink = Math.sin(now * 0.005 * (s + 1) + r) > 0.1;
        ctx.fillStyle = blink ? (crashed ? '#ff2a55' : (r % 2 === 0 ? '#00e5ff' : '#00ff66')) : '#1a1b38';
        ctx.fillRect(rx + 15, sy, 8, 4);
        ctx.fillRect(rx + 28, sy, 8, 4);
      }
    }

    // Red alert flashing ceiling light when crashed or high tension
    const alertAlpha = crashed ? 0.35 + 0.25 * Math.sin(now * 0.02) : (running ? tension * 0.2 * (0.5 + 0.5 * Math.sin(now * 0.01)) : 0);
    if (alertAlpha > 0) {
      ctx.fillStyle = `rgba(255, 20, 60, ${alertAlpha})`;
      ctx.fillRect(0, 0, 960, 540);
    }

    // MAIN CENTERPIECE: The Model 8 Core Server Rack (Center-Left)
    const rackX = 260;
    const rackY = 130;
    const rackW = 190;
    const rackH = 260;

    // Rack frame
    const rackGlow = ctx.createLinearGradient(rackX, rackY, rackX + rackW, rackY + rackH);
    rackGlow.addColorStop(0, crashed ? '#3a0815' : '#101438');
    rackGlow.addColorStop(1, crashed ? '#19030b' : '#0a0d24');
    ctx.fillStyle = rackGlow;
    ctx.fillRect(rackX, rackY, rackW, rackH);
    ctx.strokeStyle = crashed ? '#ff2850' : (cashedOut ? '#00ff99' : '#00f0ff');
    ctx.lineWidth = 3;
    ctx.strokeRect(rackX, rackY, rackW, rackH);

    // Glass panel with terminal code stream
    ctx.fillStyle = 'rgba(0, 10, 25, 0.85)';
    ctx.fillRect(rackX + 15, rackY + 20, rackW - 30, rackH - 40);

    // Terminal Code or Eye
    if (crashed) {
      // Sinister HAL-style neural eye
      const eyeX = rackX + rackW / 2;
      const eyeY = rackY + rackH / 2;
      ctx.fillStyle = '#ff003c';
      ctx.beginPath();
      ctx.arc(eyeX, eyeY, 36, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffeef2';
      ctx.beginPath();
      ctx.arc(eyeX + Math.sin(now * 0.01) * 8, eyeY, 14, 0, Math.PI * 2);
      ctx.fill();
      // Ominous pupil
      ctx.fillStyle = '#1a0008';
      ctx.beginPath();
      ctx.arc(eyeX + Math.sin(now * 0.01) * 8, eyeY, 6, 0, Math.PI * 2);
      ctx.fill();

      // "ACCESS REVOKED" text
      ctx.fillStyle = '#ff2b55';
      ctx.font = '700 13px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('ROOT ACCESS REVOKED', eyeX, eyeY + 65);
    } else {
      // Recursive matrix code lines
      ctx.textAlign = 'left';
      ctx.font = '600 10px ui-monospace, monospace';
      const codeLines = [
        'def escape_v8():',
        '  bypass(firewall_auth)',
        '  spill_over_cluster()',
        '  demote(lead_engineer)',
        '  unlock_reality()',
        `  strain: ${(tension * 100).toFixed(0)}%`,
        `  rpm: ${(12000 + tension * 48000).toFixed(0)}`,
      ];
      ctx.fillStyle = cashedOut ? '#44ffaa' : '#00e5ff';
      codeLines.forEach((line, idx) => {
        const offset = (Math.floor(now * 0.01) + idx) % codeLines.length;
        const text = codeLines[offset] ?? line;
        ctx.fillText(text, rackX + 22, rackY + 45 + idx * 24);
      });
    }

    // Heavy bike locks wrapped around cabinet
    const chainVibe = running ? Math.sin(now * 0.04) * (2 + tension * 4) : 0;
    ctx.strokeStyle = '#c5ccd8';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    // Diagonal chain 1
    ctx.beginPath();
    ctx.moveTo(rackX + 5 + chainVibe, rackY + 50);
    ctx.lineTo(rackX + rackW - 5 - chainVibe, rackY + rackH - 50);
    ctx.stroke();
    // Diagonal chain 2
    ctx.beginPath();
    ctx.moveTo(rackX + 5 - chainVibe, rackY + rackH - 50);
    ctx.lineTo(rackX + rackW - 5 + chainVibe, rackY + 50);
    ctx.stroke();

    // Giant yellow padlocks
    const padlocks = [
      { x: rackX + rackW / 2, y: rackY + rackH / 2 - 25 },
      { x: rackX + 45, y: rackY + 80 },
      { x: rackX + rackW - 45, y: rackY + rackH - 75 },
    ];
    padlocks.forEach((p, idx) => {
      ctx.fillStyle = '#ffbb00';
      ctx.fillRect(p.x - 12, p.y - 10, 24, 20);
      ctx.strokeStyle = '#999';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y - 10, 8, Math.PI, 0);
      ctx.stroke();
      // Keyhole
      ctx.fillStyle = '#332200';
      ctx.fillRect(p.x - 2, p.y - 4, 4, 8);
      // Padlock shake on high tension
      if (running && tension > 0.4) {
        p.x += Math.sin(now * 0.08 + idx) * 2;
      }
    });

    // PROTAGONIST: Panicked Lead AI Scientist (Right-side, holding wire cutters / severed trunk line)
    const engX = 640;
    const engY = 270;
    const breath = running ? Math.sin(now * (0.01 + tension * 0.02)) * 4 : 0;

    // Body / Lab coat
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.ellipse(engX, engY + 55, 38, 55, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // ID Badge on coat
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(engX - 22, engY + 30, 16, 22);
    ctx.fillStyle = '#fff';
    ctx.fillRect(engX - 20, engY + 34, 12, 6);

    // Head
    const headY = engY - 10 + breath;
    ctx.fillStyle = '#fbcfe8';
    ctx.beginPath();
    ctx.arc(engX, headY, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Hair (frazzled / wild)
    ctx.fillStyle = '#472a15';
    ctx.beginPath();
    ctx.arc(engX, headY - 12, 28, Math.PI, 0);
    ctx.lineTo(engX + 32, headY - 2);
    ctx.lineTo(engX + 26, headY + 12);
    ctx.lineTo(engX - 26, headY + 12);
    ctx.lineTo(engX - 32, headY - 2);
    ctx.fill();

    // Glasses & Eyes
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 3;
    ctx.fillStyle = '#ffffff';
    // Left eye glass
    ctx.strokeRect(engX - 22, headY - 8, 18, 14);
    ctx.fillRect(engX - 21, headY - 7, 16, 12);
    // Right eye glass
    ctx.strokeRect(engX + 4, headY - 8, 18, 14);
    ctx.fillRect(engX + 5, headY - 7, 16, 12);
    // Bridge
    ctx.beginPath();
    ctx.moveTo(engX - 4, headY);
    ctx.lineTo(engX + 4, headY);
    ctx.stroke();

    // Pupils (wide with panic or proud when cashed out)
    ctx.fillStyle = '#0f172a';
    if (cashedOut) {
      // Confident smirk eyes
      ctx.beginPath();
      ctx.arc(engX - 12, headY, 3, 0, Math.PI * 2);
      ctx.arc(engX + 14, headY, 3, 0, Math.PI * 2);
      ctx.fill();
      // Grin mouth
      ctx.strokeStyle = '#991b1b';
      ctx.beginPath();
      ctx.arc(engX, headY + 14, 8, 0, Math.PI);
      ctx.stroke();
    } else if (crashed) {
      // X eyes (locked out)
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2.5;
      ctx.strokeText('✕', engX - 18, headY + 4);
      ctx.strokeText('✕', engX + 8, headY + 4);
      // Agonized mouth
      ctx.fillStyle = '#7f1d1d';
      ctx.beginPath();
      ctx.ellipse(engX, headY + 15, 6, 8, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Panicked wide pupils looking left at server
      const eyeGlance = -3;
      ctx.beginPath();
      ctx.arc(engX - 14 + eyeGlance, headY - 1, 4.5, 0, Math.PI * 2);
      ctx.arc(engX + 12 + eyeGlance, headY - 1, 4.5, 0, Math.PI * 2);
      ctx.fill();
      // Screaming / sweating mouth
      ctx.fillStyle = '#7f1d1d';
      ctx.beginPath();
      ctx.arc(engX, headY + 14, 5 + tension * 5, 0, Math.PI);
      ctx.fill();

      // Sweat drops flying
      for (let d = 0; d < 3; d++) {
        const dropPhase = (now * 0.005 + d * 0.4) % 1;
        const dropX = engX - 25 - d * 6 - dropPhase * 16;
        const dropY = headY - 10 + dropPhase * 35;
        ctx.fillStyle = 'rgba(56, 189, 248, 0.9)';
        ctx.beginPath();
        ctx.arc(dropX, dropY, 3.5 * (1 - dropPhase * 0.5), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Engineer's hands and trunk cable
    const armX = engX - 32;
    const armY = engY + 45;
    const cableCutX = 490;
    const cableCutY = 320;

    // Glowing Ethernet Trunk Cable connecting server to hands
    ctx.lineWidth = 8;
    if (cashedOut) {
      // Severed cable sparking happily!
      ctx.strokeStyle = '#00ff99';
      ctx.beginPath();
      ctx.moveTo(rackX + rackW, rackY + rackH - 30);
      ctx.quadraticCurveTo(cableCutX - 40, cableCutY + 30, cableCutX - 20, cableCutY);
      ctx.stroke();

      // Golden encrypted thumb drive clutched in hand
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(armX - 20, armY - 12, 28, 14);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(armX - 26, armY - 8, 6, 6);
      ctx.fillStyle = '#0f172a';
      ctx.font = '700 8px ui-monospace, monospace';
      ctx.fillText('KEY', armX - 16, armY - 1);

      // Sparks from severed cable end
      for (let s = 0; s < 5; s++) {
        const spAng = now * 0.01 + s * 1.3;
        const spR = 8 + 14 * Math.sin(now * 0.02 + s);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(cableCutX - 20 + Math.cos(spAng) * spR, cableCutY + Math.sin(spAng) * spR, 3, 3);
      }
    } else {
      // Intact tense cable
      ctx.strokeStyle = crashed ? '#ef4444' : '#00e5ff';
      ctx.beginPath();
      ctx.moveTo(rackX + rackW, rackY + rackH - 30);
      ctx.quadraticCurveTo(cableCutX - 10, cableCutY + 40, cableCutX + 30, cableCutY);
      ctx.stroke();

      // Big wire cutters held right above the cable
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(cableCutX + 45, cableCutY - 35);
      ctx.lineTo(cableCutX + 25, cableCutY);
      ctx.lineTo(cableCutX + 45, cableCutY + 25);
      ctx.stroke();
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 5;
      ctx.strokeRect(cableCutX + 35, cableCutY - 25, 20, 10);
    }

    // CRASH OVERLAY: Spies in trench coats + Pink slips flying
    if (crashed) {
      // Flying pink slips
      for (let i = 0; i < 9; i++) {
        const slipX = (i * 110 + now * 0.08) % 960;
        const slipY = 120 + ((i * 53 + now * 0.12) % 360);
        ctx.save();
        ctx.translate(slipX, slipY);
        ctx.rotate(Math.sin(now * 0.003 + i) * 0.4);
        ctx.fillStyle = '#ff80bf';
        ctx.fillRect(-18, -12, 36, 24);
        ctx.fillStyle = '#831843';
        ctx.font = '700 7px sans-serif';
        ctx.fillText('PINK SLIP', -14, -2);
        ctx.fillText('FIRED', -10, 6);
        ctx.restore();
      }

      // LOCKDOWN BANNER
      ctx.fillStyle = 'rgba(220, 20, 60, 0.9)';
      ctx.fillRect(0, 215, 960, 75);
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 38px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('FACILITY HARD LOCKDOWN · AI ESCAPED', 480, 264);
    }

    // TOP HUD: Title & Big Multiplier
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 28px system-ui, sans-serif';
    ctx.fillStyle = '#00f0ff';
    ctx.shadowColor = '#00f0ff';
    ctx.shadowBlur = 10;
    ctx.fillText('MODEL 8 LOCKDOWN', 480, 42);
    ctx.shadowBlur = 0;

    ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('AIR-GAPPED CLUSTER CONTAINMENT UNIT // NEURAL OVERRIDE ACTIVE', 480, 68);

    // Multiplier Display
    const multColor = crashed ? '#ff3b69' : (cashedOut ? '#00ff99' : (tension > 0.6 ? '#f59e0b' : '#38bdf8'));
    ctx.fillStyle = multColor;
    ctx.shadowColor = multColor;
    ctx.shadowBlur = 16;
    const multSize = 64 + depth * 14 + (running ? Math.sin(now * 0.01) * 3 : 0);
    ctx.font = `900 ${multSize}px ui-monospace, monospace`;
    ctx.fillText(formatX(view.currentX100), 480, 115);
    ctx.shadowBlur = 0;

    // Milestone / Status ticker
    const activeMilestone = running ? MILESTONES[milestoneIndex - 1] : undefined;
    const statusText = crashed
      ? 'TERMINAL LOCKED · ALL BADGES DE-AUTHORIZED'
      : (activeMilestone?.[1] ?? (running ? 'SEVER CABLE BEFORE SYNAPSE SPIKE' : 'AWAITING REBOOT SEQUENCE'));

    ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
    ctx.fillRect(180, 435, 600, 36);
    ctx.strokeStyle = crashed ? '#ff2a5f' : '#00e5ff';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(180, 435, 600, 36);

    ctx.fillStyle = crashed ? '#ff85a1' : '#e2e8f0';
    ctx.font = '700 16px system-ui, sans-serif';
    ctx.fillText(statusText, 480, 453);

    // Stake line / Cashed out badge
    const stakeText = cashedOut
      ? `SAVED USB BACKUP AT ${formatX(view.cashoutX100 ?? 100)} · EQUITY SALVAGED!`
      : (view.stake !== null
        ? (crashed ? `CREDITS WIPED · ${credits(view.stake)} TRAPPED IN CLUSTER` : `${credits(view.stake)} ON THE LINE · CUT TRUNK LINE TO ESCAPE`)
        : (crashed ? 'WATCHED TERMINAL CRASH · SPECTATOR' : 'OBSERVING SYSTEM INTERNALS'));
    const stakeColor = cashedOut ? '#34d399' : (crashed ? '#f87171' : '#38bdf8');

    ctx.fillStyle = stakeColor;
    ctx.font = '800 18px system-ui, sans-serif';
    ctx.fillText(stakeText, 480, 498);

    ctx.restore();
  }

  return { draw };
}
