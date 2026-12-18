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
  [120, 'Rest duffel edge on corner of metal scale'],
  [150, 'Slip sneaker toe under platform lip'],
  [200, 'Shave 1.5 kilos with subtle upward calf lift'],
  [250, 'Calf muscle begins visible violent spasm'],
  [300, 'Agent peers over monitor with magnifying stare'],
  [500, 'Pretend to search for passport while straining'],
  [1000, 'Lift entire 30kg suitcase with one big toe'],
  [10000, 'Scale registers negative four kilograms'],
  [100000, 'Physics defies gravity inside terminal three'],
  [1000000, 'Suitcase floats directly into cargo hold'],
];

const COLOURS = {
  bgTop: '#1b2338',
  bgBottom: '#0e121d',
  terminalCyan: '#38ef7d',
  ledGreen: '#39ff14',
  ledRed: '#ff2a5f',
  deskMetal: '#475569',
  scalePlate: '#94a3b8',
  duffel: '#e05638',
  duffelTape: '#cbd5e1',
  travelerCoat1: '#3b82f6',
  travelerCoat2: '#1d4ed8',
  travelerCoat3: '#0284c7',
  skin: '#fbcfe8',
  sneaker: '#fbbf24',
  sneakerSole: '#f8fafc',
  agentSuit: '#1e293b',
  agentHair: '#64748b',
  text: '#f8fafc',
  muted: '#94a3b8',
  accent: '#38bdf8',
  crashed: '#f43f5e',
  cashedOut: '#4ade80',
};

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function stakeLine(view: SceneView): [text: string, colour: string] {
  const crashed = view.phase === 'crashed';
  if (view.cashoutX100 !== null) {
    return [`WAIVER APPROVED · Cashed out at ${formatX(view.cashoutX100)}`, COLOURS.cashedOut];
  }
  if (view.stake === null) {
    return [crashed ? 'Busted luggage · spectator mode' : 'Observing scale · place stake next flight', COLOURS.muted];
  }
  if (crashed) return [`Busted! Bag popped, ${credits(view.stake)} lost in baggage fines`, COLOURS.crashed];
  return [`Balancing toe: ${credits(view.stake)} on the line`, COLOURS.accent];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'casino', crash: 'siren' });

  let prevPhase: SceneView['phase'] | null = null;
  let prevCashout: number | null = null;
  let prevMilestone = 0;
  let nextSweatTime = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const cashed = view.cashoutX100 !== null;

    const tension = clamp01(1 - 100 / view.currentX100);
    const depth = clamp01(Math.log10(Math.max(1, view.currentX100 / 100)) / 3);
    audio.update(view.phase, tension);

    const milestoneIndex = MILESTONES.filter(([x]) => view.currentX100 >= x).length;

    if (prevPhase !== null && running && cashed && prevCashout === null) {
      audio.cashout();
      audio.fx('kaching', 0.9);
    }
    if (crashed && prevPhase !== 'crashed') {
      audio.crash('siren', prevPhase === null || view.crashAge > 1500);
      audio.fx('boom', 0.8);
      audio.fx('buzz', 0.9);
    }
    if (running && prevPhase === 'running' && milestoneIndex > prevMilestone) {
      audio.milestone(milestoneIndex);
      audio.fx('ding', 0.7);
    }
    if (running && now > nextSweatTime) {
      nextSweatTime = now + Math.max(80, 500 - tension * 420);
      audio.fx('squeak', 0.15 + tension * 0.25);
    }

    prevPhase = view.phase;
    prevCashout = view.cashoutX100;
    prevMilestone = milestoneIndex;

    const crashSec = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 18 * Math.exp(-crashSec * 4) : tension * (Math.sin(view.elapsed * 0.05) > 0.4 ? 2.2 : 0);

    ctx.save();
    if (shake > 0) {
      ctx.translate((Math.random() - 0.5) * shake * 2, (Math.random() - 0.5) * shake * 2);
    }

    // 1. Airport Terminal Background
    const bgGrad = ctx.createLinearGradient(0, 0, 0, 540);
    bgGrad.addColorStop(0, COLOURS.bgTop);
    bgGrad.addColorStop(1, COLOURS.bgBottom);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 960, 540);

    // Terminal departure screens & signs
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(80, 20, 240, 50);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.strokeRect(80, 20, 240, 50);
    ctx.fillStyle = '#38bdf8';
    ctx.font = '700 13px ui-monospace, monospace';
    ctx.textAlign = 'left';
    ctx.fillText('TERMINAL 3 · GATE B12', 92, 42);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '500 11px system-ui, sans-serif';
    ctx.fillText('FLIGHT 777 TO PARADISE', 92, 58);

    // Queue silhouette in the background
    ctx.fillStyle = '#161e2e';
    for (let i = 0; i < 4; i++) {
      const qx = 60 + i * 48;
      ctx.beginPath();
      ctx.arc(qx, 280, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(qx - 16, 296, 32, 90);
    }

    // Conveyor belt behind desk
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(200, 380, 560, 45);
    ctx.fillStyle = '#1e293b';
    for (let r = 210; r < 760; r += 26) {
      const beltOffset = cashed ? (view.elapsed * 0.15) % 26 : 0;
      ctx.fillRect(r + beltOffset, 384, 14, 37);
    }

    // Check-in desk
    ctx.fillStyle = COLOURS.deskMetal;
    ctx.beginPath();
    ctx.roundRect(520, 270, 220, 160, 8);
    ctx.fill();
    ctx.fillStyle = '#334155';
    ctx.fillRect(520, 270, 220, 16);

    // Clerk computer monitor & Agent
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(550, 220, 70, 50);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(575, 270, 20, 14);

    // Gate Agent Head & Eyes peering over monitor
    const agentSuspicion = Math.min(1, tension * 1.5);
    const agentY = 195 + (agentSuspicion > 0.5 ? Math.sin(view.elapsed * 0.005) * 3 : 0);
    ctx.fillStyle = COLOURS.agentHair;
    ctx.beginPath();
    ctx.arc(600, agentY - 8, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLOURS.skin;
    ctx.beginPath();
    ctx.arc(600, agentY + 2, 17, 0, Math.PI * 2);
    ctx.fill();

    // Glasses peering down suspiciously
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3;
    const glassesY = agentY + (agentSuspicion * 6);
    ctx.strokeRect(588, glassesY, 10, 8);
    ctx.strokeRect(602, glassesY, 10, 8);
    ctx.beginPath();
    ctx.moveTo(598, glassesY + 4);
    ctx.lineTo(602, glassesY + 4);
    ctx.stroke();

    // Clerk eyes
    ctx.fillStyle = crashed ? '#ef4444' : '#0f172a';
    ctx.beginPath();
    ctx.arc(593, glassesY + 4, crashed ? 3.5 : 2, 0, Math.PI * 2);
    ctx.arc(607, glassesY + 4, crashed ? 3.5 : 2, 0, Math.PI * 2);
    ctx.fill();

    // 2. The Airport Luggage Scale Platform
    const scaleX = 330;
    const scaleY = 370;
    const scaleW = 160;
    const scaleH = 40;

    // Scale base & glowing LED bezel
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(scaleX - 6, scaleY + 10, scaleW + 12, scaleH);
    ctx.fillStyle = COLOURS.scalePlate;
    ctx.fillRect(scaleX, scaleY, scaleW, 14);

    // Dynamic LED Display mounted on front of scale
    ctx.fillStyle = '#050505';
    ctx.fillRect(scaleX + 22, scaleY + 16, scaleW - 44, 28);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.strokeRect(scaleX + 22, scaleY + 16, scaleW - 44, 28);

    // Fake fake weight drop simulation: normal bag 26.5kg drops down
    let displayWeight = Math.max(-4.0, 26.5 - (view.currentX100 - 100) * 0.04);
    if (crashed) displayWeight = 48.9;
    const ledColor = crashed ? COLOURS.ledRed : (displayWeight <= 20.0 ? COLOURS.ledGreen : '#facc15');

    ctx.fillStyle = ledColor;
    ctx.font = '700 16px ui-monospace, monospace';
    ctx.textAlign = 'center';
    if (crashed) {
      const flash = Math.floor(crashSec * 8) % 2 === 0;
      ctx.fillText(flash ? '48.9 kg' : 'OVERLOAD', scaleX + scaleW / 2, scaleY + 36);
    } else {
      ctx.fillText(`${displayWeight.toFixed(1)} kg`, scaleX + scaleW / 2, scaleY + 36);
    }

    // 3. Protagonist: Multi-coated traveler balancing on one leg
    const strainJitter = running ? Math.sin(view.elapsed * 0.08) * (2 + tension * 8) : 0;
    const travX = 260;
    const travY = 220;

    // Standing leg (quivering left leg)
    ctx.strokeStyle = '#1e3a8a';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(travX - 10, travY + 100);
    ctx.lineTo(travX - 14 + strainJitter * 0.3, travY + 175);
    ctx.stroke();

    // Standing Shoe flat on ground
    ctx.fillStyle = '#3b82f6';
    ctx.fillRect(travX - 26, travY + 170, 28, 14);

    // Toe wedge leg (stretched out right calf lifting underneath scale lip!)
    ctx.strokeStyle = '#1d4ed8';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(travX + 10, travY + 95);
    const kneeX = travX + 35 + strainJitter * 0.4;
    const kneeY = travY + 130 + strainJitter * 0.2;
    ctx.lineTo(kneeX, kneeY);

    // Calf spasm effect (milestone 250)
    let toeTargetX = scaleX + 8;
    let toeTargetY = scaleY + 8;
    if (crashed) {
      // Slip out dramatically
      toeTargetX = scaleX - 30;
      toeTargetY = scaleY + 35;
    }
    ctx.lineTo(toeTargetX, toeTargetY);
    ctx.stroke();

    // Sneaker with toe hooked under metal platform
    ctx.save();
    ctx.translate(toeTargetX, toeTargetY);
    ctx.fillStyle = COLOURS.sneaker;
    ctx.beginPath();
    ctx.roundRect(-12, -7, 24, 12, 4);
    ctx.fill();
    ctx.fillStyle = COLOURS.sneakerSole;
    ctx.fillRect(-12, 3, 24, 4);
    ctx.restore();

    // 5 layers of bloated coats
    ctx.fillStyle = COLOURS.travelerCoat3;
    ctx.beginPath();
    ctx.ellipse(travX, travY + 55, 46, 56, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = COLOURS.travelerCoat2;
    ctx.beginPath();
    ctx.ellipse(travX, travY + 50, 40, 50, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = COLOURS.travelerCoat1;
    ctx.beginPath();
    ctx.ellipse(travX, travY + 45, 34, 44, 0, 0, Math.PI * 2);
    ctx.fill();

    // Protagonist Head & Face straining
    ctx.fillStyle = COLOURS.skin;
    ctx.beginPath();
    ctx.arc(travX + strainJitter * 0.5, travY - 5, 20, 0, Math.PI * 2);
    ctx.fill();

    // Expression: nervous sweating, popping eyes
    const faceX = travX + 6 + strainJitter * 0.5;
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(faceX, travY - 8, crashed ? 4.5 : 2.5 + tension * 1.5, 0, Math.PI * 2);
    ctx.fill();

    // Teeth clutched in intense effort
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(faceX - 6, travY + 5);
    ctx.lineTo(faceX + 6, travY + 5);
    ctx.stroke();

    // Sweat drops flying under tension
    if (running && tension > 0.15) {
      const sweatCycle = (view.elapsed * 0.008) % 1;
      ctx.fillStyle = '#67e8f9';
      ctx.beginPath();
      ctx.arc(faceX + 16 + sweatCycle * 18, travY - 14 + sweatCycle * 28, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. The Duffel Bag on the Scale
    let duffelX = scaleX + 35;
    let duffelY = scaleY - 55;
    if (cashed) {
      // Bag glides smoothly down conveyor belt to safety!
      duffelX += Math.min(240, view.elapsed * 0.1);
      duffelY = 325;
    }

    if (crashed) {
      // Bag bursting open!
      const burstProgress = Math.min(1, crashSec * 3);
      ctx.fillStyle = COLOURS.duffel;
      ctx.beginPath();
      ctx.roundRect(duffelX - 25 * burstProgress, duffelY + 15, 90 + 30 * burstProgress, 50, 8);
      ctx.fill();

      // Clothes / socks popping out
      ctx.fillStyle = '#f472b6';
      ctx.beginPath();
      ctx.arc(duffelX + 20, duffelY - burstProgress * 40, 14, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(duffelX + 65, duffelY - burstProgress * 30 + 10, 12, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(duffelX + 80, duffelY + 20, 24, 18);
    } else {
      // Intact bulging duffel with taped seams
      ctx.fillStyle = COLOURS.duffel;
      ctx.beginPath();
      ctx.roundRect(duffelX, duffelY, 86, 55, 12);
      ctx.fill();

      // Silver duct tape cross
      ctx.fillStyle = COLOURS.duffelTape;
      ctx.fillRect(duffelX + 28, duffelY, 14, 55);
      ctx.fillRect(duffelX + 5, duffelY + 22, 76, 12);

      // Straining zipper glow
      if (tension > 0.4) {
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 2 + tension * 2;
        ctx.strokeRect(duffelX + 5, duffelY + 22, 76, 12);
      }

      // Cashout ribbon / Green Priority Tag
      if (cashed) {
        ctx.fillStyle = '#22c55e';
        ctx.beginPath();
        ctx.roundRect(duffelX + 50, duffelY - 14, 28, 20, 3);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = '700 9px sans-serif';
        ctx.fillText('PASS', duffelX + 64, duffelY - 1);
      }
    }

    // 5. Heads Up Display (HUD) & Multiplier
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Game Title
    ctx.fillStyle = COLOURS.text;
    ctx.font = '800 34px system-ui, sans-serif';
    ctx.fillText('LUGGAGE SCALE SCAM', 480, 52);

    // Multiplier readout
    const multColor = crashed ? COLOURS.crashed : (cashed ? COLOURS.cashedOut : COLOURS.accent);
    const popScale = 1 + (crashed ? Math.max(0, 0.2 - crashSec) : 0);
    ctx.fillStyle = multColor;
    ctx.font = `800 ${Math.floor(74 * popScale)}px ui-monospace, monospace`;
    ctx.fillText(formatX(view.currentX100), 480, 118);

    // Current Milestone / Tension description banner
    const currentMs = MILESTONES[milestoneIndex - 1];
    const bannerText = currentMs ? currentMs[1] : (running ? 'Wedge sneaker toe under scale lip...' : (crashed ? 'HEAVYWEIGHT PENALTY APPLIED' : 'Ready for flight check-in'));
    ctx.fillStyle = crashed ? '#fda4af' : (cashed ? '#86efac' : COLOURS.muted);
    ctx.font = '600 20px system-ui, sans-serif';
    ctx.fillText(bannerText, 480, 170);

    // Escalation warning indicator bar
    if (running && tension > 0.05) {
      const barW = 280;
      const barH = 6;
      ctx.fillStyle = '#334155';
      ctx.fillRect(480 - barW / 2, 190, barW, barH);
      const fillW = barW * tension;
      ctx.fillStyle = tension > 0.7 ? '#f43f5e' : (tension > 0.4 ? '#f59e0b' : '#38bdf8');
      ctx.fillRect(480 - barW / 2, 190, fillW, barH);
    }

    // Bottom Stake Status Line
    const [line, colour] = stakeLine(view);
    ctx.fillStyle = colour;
    ctx.font = '700 22px system-ui, sans-serif';
    ctx.fillText(line, 480, 495);

    // Cashed out celebration overlay
    if (cashed && !crashed) {
      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 3;
      ctx.strokeRect(30, 20, 900, 500);
      ctx.fillStyle = '#22c55e';
      ctx.font = '900 18px system-ui, sans-serif';
      ctx.fillText('✓ ZONE 1 PRIORITY BOARDING ISSUED · BAG FLIES FREE', 480, 460);
    }

    ctx.restore();
  }

  return { draw };
}
