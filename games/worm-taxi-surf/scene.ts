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
  [120, 'Driver honks horn while you plant both sandals'],
  [150, 'Pounding Ocean Drive past pink art deco hotels'],
  [200, 'Maker hooks latch firmly into the yellow roof'],
  [250, 'Neon purple sandstorm whips across South Beach'],
  [300, 'Bystanders toss craft beers up in reverence'],
  [500, 'Miami PD patrol cruiser joins as honored escort'],
  [1000, 'Spicy glow fills your eyes as cab hits 100mph'],
  [10000, 'Entire causeway parts like the Red Sea for cab'],
  [100000, 'Cab ascends atop a swirling tidal wave of sand'],
  [1000000, 'Ascend into neon stratosphere on golden roof'],
];

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const popFont = (w: number, sz: number, p: number) => `${w} ${sz * (1 + 0.28 * p * p)}px "Trebuchet MS", system-ui, sans-serif`;

interface SandParticle { x: number; y: number; s: number; speed: number; c: string; }

export function createScene(): Scene {
  const audio = pageAudio({ style: 'synthwave', crash: 'shatter' });

  let prevPhase: SceneView['phase'] | null = null;
  let prevCashout: number | null = null;
  let prevMilestone = 0;
  let hornTimer = 0;

  const sands: SandParticle[] = Array.from({ length: 42 }, (_, i) => ({
    x: (i * 24) % 960,
    y: 330 + (i * 19) % 190,
    s: 2 + (i % 4),
    speed: 350 + (i % 6) * 120,
    c: i % 2 === 0 ? '#ff71ce' : '#01cdfe',
  }));

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const cashed = view.cashoutX100 !== null;
    const tension = clamp01(1 - 100 / view.currentX100);
    const speedScale = running ? 1 + tension * 2.8 : crashed ? 0.05 : 0.4;
    const milestone = MILESTONES.filter(([x]) => view.currentX100 >= x).length;

    audio.update(view.phase, tension);
    if (prevPhase !== null && running && cashed && prevCashout === null) {
      audio.cashout();
      audio.fx('kaching', 0.85);
      audio.fx('cheer', 0.7);
    }
    if (crashed && prevPhase !== 'crashed') {
      audio.crash('shatter', prevPhase === null || view.crashAge > 1500);
      audio.fx('scream', 0.8);
    }
    if (running && prevPhase === 'running' && milestone > prevMilestone) {
      audio.milestone(milestone);
      if (milestone >= 6) audio.fx('siren', 0.6);
      else audio.fx('airhorn', 0.6);
    }
    hornTimer += 0.016;
    if (running && hornTimer > 3.2 - tension * 1.8) {
      audio.fx('yeet', 0.3 + 0.4 * tension);
      hornTimer = 0;
    }

    prevPhase = view.phase;
    prevCashout = view.cashoutX100;
    prevMilestone = milestone;

    const crashAgeSec = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 16 * clamp01(1 - crashAgeSec / 0.65) : 0;
    const roadOffset = (now * 0.9 * speedScale) % 80;

    ctx.save();
    ctx.translate(shake * Math.sin(crashAgeSec * 60), shake * Math.cos(crashAgeSec * 45));

    // Miami Synthwave Sky & Sun
    const skyGrad = ctx.createLinearGradient(0, 0, 0, 360);
    skyGrad.addColorStop(0, '#09031c');
    skyGrad.addColorStop(0.5, '#2f0f4a');
    skyGrad.addColorStop(1, '#ff3366');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, 960, 540);

    // Neon Retrosun
    ctx.save();
    ctx.fillStyle = '#ffe600';
    ctx.shadowColor = '#ff2a85';
    ctx.shadowBlur = 35;
    ctx.beginPath();
    ctx.arc(480, 240, 90, Math.PI, 0, false);
    ctx.fill();
    ctx.restore();
    for (let s = 1; s <= 6; s++) {
      ctx.fillStyle = '#2f0f4a';
      ctx.fillRect(380, 160 + s * 12, 200, 3 + s);
    }

    // Art Deco Hotel Skyline & Palm Trees whipping past
    const bldShift = (now * 0.15 * speedScale) % 320;
    for (let b = -1; b < 5; b++) {
      const bx = b * 240 - bldShift;
      ctx.fillStyle = b % 2 === 0 ? 'rgba(30,12,60,0.85)' : 'rgba(52,18,88,0.85)';
      ctx.fillRect(bx, 200 - (b % 3) * 25, 140, 160 + (b % 3) * 25);
      // Neon hotel trim
      ctx.strokeStyle = b % 2 === 0 ? '#05ffa1' : '#ff71ce';
      ctx.lineWidth = 2;
      ctx.strokeRect(bx + 10, 220 - (b % 3) * 25, 120, 130 + (b % 3) * 25);
    }

    // Palm tree silhouettes
    const palmShift = (now * 0.45 * speedScale) % 280;
    for (let p = -1; p < 5; p++) {
      const px = p * 280 - palmShift;
      ctx.strokeStyle = '#120422';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(px, 350);
      ctx.quadraticCurveTo(px + 20, 250, px + 5, 180);
      ctx.stroke();
      // Fronds
      ctx.fillStyle = '#16052b';
      for (let f = 0; f < 5; f++) {
        ctx.beginPath();
        ctx.ellipse(px + 5 + Math.cos(f * 1.3) * 35, 180 + Math.sin(f * 1.3) * 15, 26, 7, f * 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Wet Asphalt Ocean Drive with Neon Reflections
    const roadGrad = ctx.createLinearGradient(0, 340, 0, 540);
    roadGrad.addColorStop(0, '#100720');
    roadGrad.addColorStop(1, '#05020a');
    ctx.fillStyle = roadGrad;
    ctx.fillRect(0, 340, 960, 200);

    // Neon road stripes
    ctx.strokeStyle = 'rgba(255, 235, 59, 0.7)';
    ctx.lineWidth = 6;
    ctx.setLineDash([40, 40]);
    ctx.lineDashOffset = -roadOffset * 2.2;
    ctx.beginPath();
    ctx.moveTo(0, 440);
    ctx.lineTo(960, 440);
    ctx.stroke();
    ctx.setLineDash([]);

    // Swirling Spice Sand Particles
    for (const sand of sands) {
      if (running) sand.x -= (sand.speed * speedScale) / 60;
      if (sand.x < -20) { sand.x = 980; sand.y = 330 + Math.random() * 190; }
      ctx.fillStyle = sand.c;
      ctx.globalAlpha = 0.55 + 0.4 * Math.sin(now * 0.005 + sand.y);
      ctx.fillRect(sand.x, sand.y, sand.s * (1 + tension), sand.s * 0.8);
      ctx.globalAlpha = 1;
    }

    // Cab / Surfer Animation parameters
    const cabBob = running ? Math.sin(now * 0.015) * (3 + tension * 4) : 0;
    const cabX = 400;
    const cabY = 320 + cabBob;

    // Miami Police Cruiser escort if milestone >= 6
    if (milestone >= 6 && !crashed) {
      const pcX = 140 + Math.sin(now * 0.006) * 15;
      const pcY = 345 + cabBob * 0.5;
      ctx.fillStyle = '#0a1020';
      ctx.fillRect(pcX, pcY + 12, 130, 40);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(pcX + 35, pcY + 2, 60, 24);
      // Flashing strobe siren
      const redOn = Math.floor(now * 0.01) % 2 === 0;
      ctx.fillStyle = redOn ? '#ff0033' : '#0066ff';
      ctx.shadowColor = redOn ? '#ff0033' : '#00e5ff';
      ctx.shadowBlur = 20;
      ctx.fillRect(pcX + 55, pcY - 4, 20, 8);
      ctx.shadowBlur = 0;
    }

    if (!crashed || crashAgeSec < 0.1) {
      // Speed blur lines
      if (running && tension > 0.2) {
        ctx.strokeStyle = 'rgba(255, 113, 206, 0.4)';
        ctx.lineWidth = 2;
        for (let l = 0; l < 6; l++) {
          const ly = 320 + l * 28;
          ctx.beginPath();
          ctx.moveTo(cabX - 180 - l * 20, ly);
          ctx.lineTo(cabX - 40, ly);
          ctx.stroke();
        }
      }

      // Yellow Cab Body
      ctx.save();
      ctx.translate(cabX, cabY);

      // Cab shadow
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.beginPath();
      ctx.ellipse(90, 68, 110, 12, 0, 0, Math.PI * 2);
      ctx.fill();

      // Cab main yellow hull
      ctx.fillStyle = '#ffcc00';
      ctx.beginPath();
      ctx.roundRect(0, 20, 180, 42, 8);
      ctx.fill();
      // Cab cabin/windows
      ctx.fillStyle = '#1b1b24';
      ctx.beginPath();
      ctx.moveTo(35, 20);
      ctx.lineTo(55, -2);
      ctx.lineTo(135, -2);
      ctx.lineTo(155, 20);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#05ffa1';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Checkered Taxi Decal
      for (let ch = 0; ch < 12; ch++) {
        ctx.fillStyle = ch % 2 === 0 ? '#111' : '#fff';
        ctx.fillRect(10 + ch * 13, 34, 13, 8);
      }

      // "TAXI" Roof Light
      ctx.fillStyle = '#fffa65';
      ctx.shadowColor = '#fffa65';
      ctx.shadowBlur = 10;
      ctx.fillRect(80, -12, 32, 10);
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#111';
      ctx.font = 'bold 8px monospace';
      ctx.fillText('TAXI', 84, -4);

      // Wheels
      const wheelSpin = (now * 0.05 * speedScale) % Math.PI;
      for (const wx of [35, 145]) {
        ctx.fillStyle = '#151518';
        ctx.beginPath();
        ctx.arc(wx, 62, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#dcdde1';
        ctx.beginPath();
        ctx.arc(wx, 62, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#e84118';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(wx + Math.cos(wheelSpin) * 8, 62 + Math.sin(wheelSpin) * 8);
        ctx.lineTo(wx - Math.cos(wheelSpin) * 8, 62 - Math.sin(wheelSpin) * 8);
        ctx.stroke();
      }

      // Protagonist: Desert Maverick on Roof with Mop Maker-Hooks
      if (!cashed) {
        ctx.save();
        const lean = Math.sin(now * 0.02) * 0.08 - tension * 0.18;
        ctx.translate(65, -2);
        ctx.rotate(lean);

        // Flapping Stillsuit Robes
        ctx.fillStyle = '#b38f59';
        ctx.beginPath();
        ctx.moveTo(-15, -42);
        ctx.lineTo(-45 - tension * 20 + Math.sin(now * 0.04) * 8, -25);
        ctx.lineTo(-35, -5);
        ctx.lineTo(-5, -8);
        ctx.closePath();
        ctx.fill();

        // Legs surfing stance
        ctx.strokeStyle = '#533c24';
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-10, -15);
        ctx.lineTo(-20, 0); // back leg
        ctx.moveTo(5, -15);
        ctx.lineTo(22, 0); // front leg bent
        ctx.stroke();

        // Sandals gripping roof rack
        ctx.fillStyle = '#2c1e11';
        ctx.fillRect(-24, -2, 12, 4);
        ctx.fillRect(18, -2, 14, 4);

        // Torso / Suit
        ctx.fillStyle = '#8c6d3f';
        ctx.fillRect(-12, -45, 24, 32);

        // Glowing blue eyes / spice mask
        ctx.fillStyle = '#4a331c';
        ctx.beginPath();
        ctx.arc(2, -52, 9, 0, Math.PI * 2); // head
        ctx.fill();
        ctx.fillStyle = '#00f3ff';
        ctx.shadowColor = '#00f3ff';
        ctx.shadowBlur = 8;
        ctx.fillRect(4, -54, 7, 3); // visor eyes
        ctx.shadowBlur = 0;

        // Twin Maker Hooks (Dual mop handles latched into yellow roof)
        ctx.strokeStyle = '#b0bec5';
        ctx.lineWidth = 3;
        // Right hook mop
        ctx.beginPath();
        ctx.moveTo(0, -35);
        ctx.lineTo(24, -28);
        ctx.lineTo(38, 2);
        ctx.stroke();
        // Left hook mop
        ctx.beginPath();
        ctx.moveTo(-4, -33);
        ctx.lineTo(-22, -22);
        ctx.lineTo(-28, 2);
        ctx.stroke();
        // Mop heads clamped to roof
        ctx.fillStyle = '#eceff1';
        ctx.fillRect(34, -2, 8, 5);
        ctx.fillRect(-32, -2, 8, 5);
        ctx.restore();
      }

      ctx.restore();
    }

    // CASHOUT CELEBRATION: VIP Lounge Patio & Daybed
    if (cashed && !crashed) {
      const vipX = 700;
      const vipY = 360;
      // VIP Daybed
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = '#05ffa1';
      ctx.shadowBlur = 15;
      ctx.fillRect(vipX - 60, vipY + 20, 130, 24);
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#ff71ce';
      ctx.fillRect(vipX - 55, vipY + 12, 35, 12); // pillow

      // Surfer relaxing with shades & cocktail
      ctx.fillStyle = '#8c6d3f';
      ctx.fillRect(vipX - 25, vipY + 8, 45, 16);
      ctx.fillStyle = '#4a331c';
      ctx.beginPath();
      ctx.arc(vipX - 32, vipY + 12, 9, 0, Math.PI * 2);
      ctx.fill();
      // Cool neon sunglasses
      ctx.fillStyle = '#05ffa1';
      ctx.fillRect(vipX - 35, vipY + 10, 8, 4);

      // Mojito glass with umbrella
      ctx.fillStyle = 'rgba(0, 245, 212, 0.8)';
      ctx.fillRect(vipX + 50, vipY + 6, 12, 18);
      ctx.fillStyle = '#ff007f';
      ctx.beginPath();
      ctx.moveTo(vipX + 56, vipY + 6);
      ctx.lineTo(vipX + 66, vipY - 4);
      ctx.stroke();

      // Golden Trophy / Confetti
      ctx.fillStyle = '#ffe600';
      ctx.font = 'bold 22px system-ui';
      ctx.fillText('VIP DAYBED SECURED!', vipX + 5, vipY - 25);
    }

    // CRASH SEQUENCE: Runaway peacock & Shattered Mojito Billboard
    if (crashed) {
      const flyProg = clamp01(crashAgeSec / 0.5);
      // Runaway Peacock on road
      const peaX = 540;
      const peaY = 370;
      ctx.fillStyle = '#0077b6';
      ctx.beginPath();
      ctx.ellipse(peaX, peaY, 14, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      // Peacock tail fan feathers
      ctx.fillStyle = '#00f5d4';
      for (let f = 0; f < 5; f++) {
        ctx.beginPath();
        ctx.arc(peaX - 10 + Math.cos(f * 0.6 - 1.2) * 16, peaY - 8 + Math.sin(f * 0.6 - 1.2) * 16, 5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Slammed Yellow Cab smoking
      ctx.fillStyle = '#ffcc00';
      ctx.fillRect(380, 345, 120, 35);
      ctx.fillStyle = '#ff3366';
      ctx.font = 'bold 16px monospace';
      ctx.fillText('ABS LOCK!', 390, 335);

      // Giant Mojito Billboard at 720, 180
      const bbX = 660;
      const bbY = 130;
      ctx.fillStyle = '#10002b';
      ctx.strokeStyle = '#05ffa1';
      ctx.lineWidth = 4;
      ctx.fillRect(bbX, bbY, 200, 130);
      ctx.strokeRect(bbX, bbY, 200, 130);
      ctx.fillStyle = '#00f5d4';
      ctx.font = '900 18px "Trebuchet MS"';
      ctx.fillText('MEGA MOJITO SUNSCREEN', bbX + 10, bbY + 30);

      // Hero Catapulted headfirst into Billboard
      const heroX = 460 + flyProg * (bbX + 80 - 460);
      const heroY = 300 - Math.sin(flyProg * Math.PI) * 130 + flyProg * (bbY + 70 - 300);
      ctx.save();
      ctx.translate(heroX, heroY);
      ctx.rotate(flyProg * 14);
      ctx.fillStyle = '#8c6d3f';
      ctx.fillRect(-15, -10, 30, 20);
      ctx.fillStyle = '#4a331c';
      ctx.beginPath();
      ctx.arc(16, 0, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#e0e0e0';
      ctx.lineWidth = 3;
      ctx.strokeRect(-18, -16, 36, 32);
      ctx.restore();

      // Billboard Shatter glass & splash rings
      if (crashAgeSec > 0.25) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        for (let g = 0; g < 8; g++) {
          const ang = g * (Math.PI / 4);
          ctx.beginPath();
          ctx.moveTo(bbX + 90, bbY + 70);
          ctx.lineTo(bbX + 90 + Math.cos(ang) * 55, bbY + 70 + Math.sin(ang) * 45);
          ctx.stroke();
        }
        ctx.fillStyle = '#ff71ce';
        ctx.font = 'bold 28px Impact';
        ctx.fillText('CRUNCH!!', bbX + 45, bbY + 75);
      }
    }

    // HUD & MULTIPLIER DISPLAY
    const pop = (x100: number) => (running ? clamp01(1 - Math.log(view.currentX100 / x100) / 0.05) : 0);
    const tint = crashed ? '#ff4757' : cashed ? '#05ffa1' : '#ffe600';

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Game Title Badge
    ctx.fillStyle = 'rgba(10, 4, 25, 0.75)';
    ctx.beginPath();
    ctx.roundRect(330, 16, 300, 38, 12);
    ctx.fill();
    ctx.strokeStyle = '#ff71ce';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#ff71ce';
    ctx.font = '800 20px "Trebuchet MS", sans-serif';
    ctx.fillText('⚡ WORM TAXI SURF ⚡', 480, 35);

    // Multiplier Callout
    ctx.fillStyle = tint;
    ctx.shadowColor = tint;
    ctx.shadowBlur = crashed ? 20 : 12;
    ctx.font = `900 ${88 + (crashed ? 10 : 0)}px ui-monospace, monospace`;
    ctx.fillText(formatX(view.currentX100), 480, 115);
    ctx.shadowBlur = 0;

    // Milestones / Status bar
    const passed = running ? MILESTONES[milestone - 1] : undefined;
    const statusText = crashed
      ? 'BILLBOARD SLAM · RUNAWAY PEACOCK BRAKE CHECK!'
      : cashed
      ? 'EPIC COMBAT ROLL ONTO VIP BEACH CLUB DAYBED!'
      : passed?.[1] ?? (running ? 'SURF THE YELLOW CAB!' : 'READY TO RIDE OCEAN DRIVE');

    ctx.fillStyle = '#ffffff';
    ctx.font = popFont(700, 21, pop(passed?.[0] ?? 100));
    ctx.fillText(statusText, 480, 470, 860);

    // Stake line
    let stakeText = "Watching rush hour · place bet to surf";
    let stakeColor = '#a6b4ca';
    if (view.cashoutX100 !== null) {
      stakeText = `Cashed out at ${formatX(view.cashoutX100)} · VIP Lounge Secured`;
      stakeColor = '#05ffa1';
    } else if (view.stake !== null) {
      if (crashed) {
        stakeText = `${credits(view.stake)} lost in billboard crash`;
        stakeColor = '#ff4757';
      } else {
        stakeText = `${credits(view.stake)} riding on the cab roof`;
        stakeColor = '#ffeb3b';
      }
    }
    ctx.fillStyle = stakeColor;
    ctx.font = '600 18px "Trebuchet MS", sans-serif';
    ctx.fillText(stakeText, 480, 508, 860);

    ctx.restore();
  }

  return { draw };
}
