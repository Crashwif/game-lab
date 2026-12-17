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
  bgTop: '#070b19',
  bgBottom: '#18223c',
  asphalt: '#1e2430',
  roadMark: '#fbbf24',
  neonTaxi: '#facc15',
  neonCyan: '#38bdf8',
  carBody: '#e2e8f0',
  carTrim: '#475569',
  crashed: '#ef4444',
  cashedOut: '#34d399',
  gold: '#f59e0b',
  text: '#f8fafc',
  muted: '#94a3b8',
};

const MILESTONES: [x100: number, caption: string][] = [
  [120, 'First terminal passenger picked up'],
  [150, 'Roof rack loaded with golf clubs'],
  [200, 'Odometer taped over with receipt paper'],
  [250, 'Rideshare light stuck to windshield'],
  [300, 'Double-parking in the VIP lane'],
  [500, 'Toll booth barrier completely dodged'],
  [1000, 'Airport security squad begins pursuit'],
  [10000, 'Full tarmac drift past Boeing 777'],
  [100000, 'International arrivals terminal drive-thru'],
  [1000000, 'Escaped to Mexico with zero miles logged'],
];

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function stakeLine(view: SceneView): [string, string] {
  const crashed = view.phase === 'crashed';
  if (view.cashoutX100 !== null) {
    return [`Parked neat in Bay 42 @ ${formatX(view.cashoutX100)} · Client has zero clue!`, COLOURS.cashedOut];
  }
  if (view.stake === null) {
    return [crashed ? 'Sedan totaled on live dashcam · Spectating' : 'Watching the valet hustle · No credits staged', COLOURS.muted];
  }
  if (crashed) return [`Dashcam sent to owner · Lost ${credits(view.stake)}`, COLOURS.crashed];
  return [`Ferrying flyers · ${credits(view.stake)} riding on the meter`, COLOURS.neonTaxi];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'eurodance', crash: 'siren' });

  let previousPhase: SceneView['phase'] | null = null;
  let previousCashout: number | null = null;
  let previousMilestone = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, _now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const cashed = view.cashoutX100 !== null;
    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(view.currentX100 / 100) / 3);

    audio.update(view.phase, tension);
    const milestoneIdx = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;

    if (previousPhase !== null && running && cashed && previousCashout === null) {
      audio.cashout();
      audio.fx('kaching', 0.9);
      audio.fx('spray', 0.8);
    }
    if (crashed && previousPhase !== 'crashed') {
      audio.crash('siren', previousPhase === null || view.crashAge > 1500);
      audio.fx('camera', 0.7);
    }
    if (running && previousPhase === 'running' && milestoneIdx > previousMilestone) {
      audio.milestone(milestoneIdx);
      audio.fx('squeak', 0.6);
    }
    previousPhase = view.phase;
    previousCashout = view.cashoutX100;
    previousMilestone = milestoneIdx;

    const crashAgeS = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 14 * clamp01(1 - crashAgeS / 0.5) ** 2 : running ? Math.sin(view.elapsed * 0.035) * (1 + 2 * tension) : 0;

    ctx.save();
    ctx.translate(shake * Math.sin(crashAgeS * 80), shake * Math.cos(crashAgeS * 60));

    // Sky & Terminal background
    const bgGrad = ctx.createLinearGradient(0, 0, 0, 360);
    bgGrad.addColorStop(0, COLOURS.bgTop);
    bgGrad.addColorStop(1, COLOURS.bgBottom);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 960, 540);

    // Terminal architecture & control tower silhouette
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(40, 90, 880, 150);
    ctx.fillStyle = '#1e293b';
    for (let i = 0; i < 9; i++) {
      ctx.fillRect(70 + i * 95, 120, 70, 110);
      ctx.fillStyle = (i + Math.floor(view.elapsed / 250)) % 3 === 0 ? '#38bdf844' : '#fbbf2433';
      ctx.fillRect(75 + i * 95, 125, 60, 100);
      ctx.fillStyle = '#1e293b';
    }

    // Runway / loop asphalt
    ctx.fillStyle = COLOURS.asphalt;
    ctx.beginPath();
    ctx.moveTo(0, 310);
    ctx.lineTo(960, 310);
    ctx.lineTo(960, 540);
    ctx.lineTo(0, 540);
    ctx.fill();

    // Road dashed lines speed effect
    const speed = running ? 25 + tension * 45 : cashed ? 0 : 4;
    const roadOffset = (view.elapsed * speed * 0.08) % 120;
    ctx.fillStyle = COLOURS.roadMark;
    for (let rx = -120 + roadOffset; rx < 1000; rx += 90) {
      ctx.fillRect(rx, 410, 50, 8);
    }

    // Airport loop overhead sign
    ctx.fillStyle = '#065f46';
    ctx.fillRect(320, 28, 320, 48);
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 3;
    ctx.strokeRect(320, 28, 320, 48);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('TERMINAL 4 · BAY 42 VALET CAB LOOP', 480, 48);
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.fillStyle = '#a7f3d0';
    ctx.fillText('RETURN VEHICLE UNNOTICED OR BUST', 480, 65);

    // Sedan car drawing
    const carY = 320 + (running ? Math.sin(view.elapsed * 0.02) * 2.5 : 0);
    const carX = cashed ? 480 : 460 + Math.sin(view.elapsed * 0.008) * 15;

    ctx.save();
    ctx.translate(carX, carY);

    // Police pursuit sirens behind if high tension / crashed
    if (tension > 0.6 || crashed) {
      const flash = Math.sin(view.elapsed * 0.04) > 0;
      ctx.fillStyle = flash ? 'rgba(239, 68, 68, 0.35)' : 'rgba(59, 130, 246, 0.35)';
      ctx.beginPath();
      ctx.arc(-220, 10, 80, 0, Math.PI * 2);
      ctx.fill();

      // Police grill lights
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-260, 15, 60, 30);
      ctx.fillStyle = flash ? '#ef4444' : '#3b82f6';
      ctx.fillRect(-235, 10, 16, 8);
    }

    // Sedan Body
    ctx.fillStyle = COLOURS.carBody;
    ctx.beginPath();
    ctx.roundRect(-140, 20, 280, 50, [10, 16, 4, 4]);
    ctx.fill();

    // Sedan Cabin / Roof
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.moveTo(-90, 20);
    ctx.lineTo(-50, -18);
    ctx.lineTo(80, -18);
    ctx.lineTo(110, 20);
    ctx.closePath();
    ctx.fill();

    // Windows
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(-82, 17);
    ctx.lineTo(-46, -14);
    ctx.lineTo(5, -14);
    ctx.lineTo(5, 17);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(12, 17);
    ctx.lineTo(12, -14);
    ctx.lineTo(76, -14);
    ctx.lineTo(102, 17);
    ctx.closePath();
    ctx.fill();

    // Valet Driver with cheap shades
    ctx.fillStyle = '#fbcfe8';
    ctx.beginPath();
    ctx.arc(38, 2, 9, 0, Math.PI * 2);
    ctx.fill();
    // Red valet cap
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(29, -8, 18, 5);
    // Cheap sunglasses
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(36, 0, 12, 5);
    // Smug grin
    ctx.strokeStyle = '#b91c1c';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(43, 7, 3, 0, Math.PI);
    ctx.stroke();

    // Luggage pile on roof rack (escalates with tension)
    const luggageCount = Math.min(5, Math.floor(tension * 5) + 1);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(-45, -22, 90, 4); // Roof rack
    for (let li = 0; li < luggageCount; li++) {
      const colours = ['#9333ea', '#ea580c', '#0284c7', '#16a34a', '#e11d48'];
      ctx.fillStyle = colours[li % colours.length] ?? '#475569';
      const lw = 40 - li * 4;
      const lh = 12;
      const lx = -20 + (li % 2) * 5;
      const ly = -24 - (li + 1) * 11;
      ctx.fillRect(lx, ly, lw, lh);
      // Luggage strap
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(lx + 8, ly, 6, lh);
    }

    // Glowing Neon Taxi Topper
    const topperPulse = 0.8 + 0.2 * Math.sin(view.elapsed * 0.02);
    ctx.fillStyle = COLOURS.neonTaxi;
    ctx.shadowColor = '#facc15';
    ctx.shadowBlur = 10 * topperPulse;
    ctx.fillRect(-15, -40 - luggageCount * 6, 40, 16);
    ctx.fillStyle = '#000000';
    ctx.font = '900 9px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('TAXI', 5, -28 - luggageCount * 6);
    ctx.shadowBlur = 0;

    // Wheels
    const wheelAngle = view.elapsed * 0.03 * (running ? 1 + tension * 2 : 0.2);
    const drawWheel = (wx: number) => {
      ctx.save();
      ctx.translate(wx, 70);
      ctx.rotate(wheelAngle);
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(0, 0, 19, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = cashed ? '#34d399' : '#94a3b8';
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-10, 0);
      ctx.lineTo(10, 0);
      ctx.moveTo(0, -10);
      ctx.lineTo(0, 10);
      ctx.stroke();
      ctx.restore();
    };
    drawWheel(-85);
    drawWheel(95);

    // Exhaust smoke drift
    if (running) {
      const smokeCount = 4 + Math.floor(tension * 6);
      for (let s = 0; s < smokeCount; s++) {
        const off = (view.elapsed * 0.15 + s * 30) % 180;
        ctx.fillStyle = `rgba(148, 163, 184, ${0.4 * (1 - off / 180)})`;
        ctx.beginPath();
        ctx.arc(-145 - off, 65 - Math.sin(off * 0.04) * 12, 8 + off * 0.14, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();

    // Speedometer / Odometer receipt HUD in bottom-left
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.roundRect(40, 395, 210, 85, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 11px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('ODOMETER RIG (TAPED)', 52, 415);

    const fakeMiles = Math.floor(view.currentX100 * 3.42 + view.elapsed * 0.06);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 24px ui-monospace, monospace';
    ctx.fillText(`${fakeMiles.toString().padStart(6, '0')} mi`, 52, 444);

    ctx.fillStyle = tension > 0.5 ? '#ef4444' : '#38bdf8';
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.fillText(`FARES LOGGED: ${milestoneIdx} · SPEED ${(55 + tension * 75).toFixed(0)} MPH`, 52, 467);

    // HUD: Main multiplier & game hook
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = cashed ? COLOURS.cashedOut : crashed ? COLOURS.crashed : COLOURS.neonTaxi;
    const punch = crashed ? 1 + 0.3 * (1 - clamp01((crashAgeS - 0.1) / 0.25)) ** 2 : 1;
    ctx.font = `800 ${84 * punch}px ui-monospace, monospace`;
    ctx.shadowColor = cashed ? '#34d399' : crashed ? '#ef4444' : '#facc15';
    ctx.shadowBlur = 12;
    ctx.fillText(formatX(view.currentX100), 480, 142);
    ctx.shadowBlur = 0;

    // Milestone ticker / current beat
    const passed = MILESTONES[milestoneIdx - 1];
    ctx.fillStyle = COLOURS.text;
    ctx.font = '700 22px system-ui, sans-serif';
    const caption = running ? (passed?.[1] ?? 'Cruising curbside looking for desperate flyers...') : crashed ? 'OWNER OPENED DASHCAM APP AT BAGGAGE CLAIM!' : cashed ? 'SEDAN PARKED IN BAY 42 · TIRE SHINE APPLIED!' : 'Ready at the Valet Kiosk';
    ctx.fillText(caption, 480, 204, 880);

    // Dynamic flight landing warning ticker
    const flightTimer = Math.max(0, 100 - tension * 100);
    ctx.fillStyle = tension > 0.7 ? '#f87171' : COLOURS.muted;
    ctx.font = '600 14px system-ui, sans-serif';
    ctx.fillText(`CLIENT FLIGHT DL-884 STATUS: ${tension > 0.85 ? 'TOUCHDOWN ON TARMAC!' : `LANDING IN ${(flightTimer).toFixed(0)} SEC`}`, 480, 235);

    // Stake line / footer
    const [stkText, stkColor] = stakeLine(view);
    ctx.fillStyle = stkColor;
    ctx.font = '700 18px system-ui, sans-serif';
    ctx.fillText(stkText, 480, 508, 860);

    // Crashed smartphone dashcam feed overlay
    if (crashed) {
      ctx.fillStyle = 'rgba(239, 68, 68, 0.25)';
      ctx.fillRect(0, 0, 960, 540);

      // Dashcam HUD corners
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 3;
      ctx.strokeRect(30, 30, 900, 480);

      ctx.fillStyle = '#ef4444';
      ctx.font = '800 16px ui-monospace, monospace';
      ctx.textAlign = 'left';
      ctx.fillText('🔴 LIVE DASHCAM FEED · BAGGAGE CLAIM MONITOR', 50, 60);
      ctx.textAlign = 'right';
      ctx.fillText('GPS: TERMINAL 4 CURB IMPACT', 910, 60);

      // Shatter crack lines
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(480, 270);
      ctx.lineTo(390, 140);
      ctx.moveTo(480, 270);
      ctx.lineTo(580, 190);
      ctx.moveTo(480, 270);
      ctx.lineTo(440, 390);
      ctx.moveTo(480, 270);
      ctx.lineTo(620, 350);
      ctx.stroke();
    }

    // Cashout safe celebration badge
    if (cashed && !crashed) {
      ctx.fillStyle = 'rgba(16, 185, 129, 0.2)';
      ctx.fillRect(0, 0, 960, 540);

      ctx.fillStyle = '#34d399';
      ctx.font = '800 24px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('✨ CLEAN GETAWAY: KEYS RETURNED ON HOOK ✨', 480, 274);
    }

    ctx.restore();
  }

  return { draw };
}
