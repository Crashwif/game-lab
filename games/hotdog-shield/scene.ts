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
  floor: '#1b222d',
  rackBeam: '#d9531e',
  rackPost: '#1e4d8c',
  concrete: '#263242',
  yellowStripe: '#f5c518',
  text: '#ffffff',
  muted: '#94a3b8',
  gold: '#ffd13b',
  danger: '#ff3b56',
  safe: '#4ade80',
  steakRed: '#b91c1c',
  steakFat: '#fed7aa',
  tpWhite: '#f8fafc',
  neonCart: '#00f5d4',
};

const MILESTONES: [x100: number, caption: string][] = [
  [120, 'Scoop twin-packs of discounted ribeyes'],
  [150, 'Free sample lady gives double taquito portions'],
  [200, 'Tower of toilet paper bundles secured on cart'],
  [250, 'Forklift honks as you draft behind pallet convoy'],
  [300, 'Executive membership cashback bar starts glowing'],
  [500, 'Bulk coffee barrels stacked three stories high'],
  [1000, 'The $1.50 hot dog shines with divine golden halo'],
  [10000, 'Entire store aisle clears out for your sprint'],
  [100000, 'Founder personally guards the combo price board'],
  [1000000, 'Ultimate wholesale transcendence unlocked'],
];

const formatX = (x100: number) => `${(x100 / 100).toFixed(2)}×`;
const credits = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'credit' : 'credits'}`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function stakeLine(view: SceneView): [string, string] {
  if (view.cashoutX100 !== null) {
    const note = view.phase === 'crashed' ? 'safely past receipt check' : 'cart wheeled to parking lot';
    return [`Secured haul at ${formatX(view.cashoutX100)} · ${note}`, COLOURS.safe];
  }
  if (view.stake === null) {
    return [view.phase === 'crashed' ? 'Price hike observed · no haul lost' : 'Browsing wholesale club aisle', COLOURS.muted];
  }
  if (view.phase === 'crashed') {
    return [`Cart decimated · lost ${credits(view.stake)} to $15 combo`, COLOURS.danger];
  }
  return [`Haul in play · ${credits(view.stake)} stacked on flatbed`, COLOURS.gold];
}

export function createScene(): Scene {
  const audio = pageAudio({ style: 'eurodance', crash: 'shatter' });

  let prevPhase: SceneView['phase'] | null = null;
  let prevCashout: number | null = null;
  let prevMilestone = 0;
  let squeakTimer = 0;

  function draw(ctx: CanvasRenderingContext2D, view: SceneView, now: number): void {
    const running = view.phase === 'running';
    const crashed = view.phase === 'crashed';
    const cashed = view.cashoutX100 !== null;

    const tension = clamp01(1 - 100 / Math.max(100, view.currentX100));
    const depth = clamp01(Math.log10(Math.max(1, view.currentX100 / 100)) / 3);
    const speed = running ? 1 + tension * 4.5 + depth * 3 : crashed ? 0.05 : 0.6;
    const scroll = (view.elapsed * 0.8 * speed) % 120;

    audio.update(view.phase, tension);

    const milestoneIndex = MILESTONES.filter(([x100]) => view.currentX100 >= x100).length;
    if (prevPhase !== null && running && cashed && prevCashout === null) {
      audio.cashout();
      audio.fx('kaching', 0.85);
    }
    if (crashed && prevPhase !== 'crashed') {
      audio.crash('shatter', prevPhase === null || view.crashAge > 1500);
      audio.fx('scream', 0.7);
    }
    if (running && prevPhase === 'running') {
      if (milestoneIndex > prevMilestone) {
        audio.milestone(milestoneIndex);
        audio.fx('ding', 0.7);
      }
      squeakTimer += 16.6 * speed;
      if (squeakTimer > 320) {
        squeakTimer = 0;
        audio.fx('squeak', 0.25 + 0.35 * tension);
      }
    }

    prevPhase = view.phase;
    prevCashout = view.cashoutX100;
    prevMilestone = milestoneIndex;

    const crashAgeSec = crashed ? Math.max(0, view.crashAge / 1000) : 0;
    const shake = crashed ? 14 * clamp01(1 - crashAgeSec / 0.6) ** 2 : 0;
    const sx = shake * Math.sin(crashAgeSec * 80);
    const sy = shake * Math.cos(crashAgeSec * 63);

    ctx.save();
    ctx.translate(sx, sy);

    // Wholesale Warehouse Background
    ctx.fillStyle = COLOURS.floor;
    ctx.fillRect(0, 0, 960, 540);

    // Ceiling high-bay lights
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 960, 140);
    for (let lx = -60 + ((now * 0.15 * speed) % 160); lx < 1020; lx += 160) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.beginPath();
      ctx.moveTo(lx, 10);
      ctx.lineTo(lx - 40, 160);
      ctx.lineTo(lx + 40, 160);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(lx - 24, 8, 48, 6);
    }

    // Industrial Storage Racks (Costco Aisle 4)
    ctx.strokeStyle = COLOURS.rackBeam;
    ctx.lineWidth = 10;
    ctx.strokeRect(0, 70, 960, 12);
    ctx.strokeRect(0, 150, 960, 14);

    for (let rx = -scroll * 2; rx < 1000; rx += 140) {
      ctx.fillStyle = COLOURS.rackPost;
      ctx.fillRect(rx, 60, 16, 170);
      // Bulk boxes on high shelves
      ctx.fillStyle = (Math.floor(rx) % 3 === 0) ? '#ea580c' : '#0284c7';
      ctx.fillRect(rx + 22, 90, 80, 55);
      ctx.fillStyle = '#f8fafc';
      ctx.font = '900 10px monospace';
      ctx.fillText('BULK', rx + 62, 120);
    }

    // Concrete Floor & Forklift Safety Lanes
    ctx.fillStyle = COLOURS.concrete;
    ctx.fillRect(0, 230, 960, 310);

    ctx.fillStyle = COLOURS.yellowStripe;
    for (let bx = -scroll * 3; bx < 1000; bx += 90) {
      ctx.fillRect(bx, 280, 48, 8);
      ctx.fillRect(bx + 15, 470, 50, 8);
    }

    // The Sacred Hot Dog Combo Price Board
    const boardX = 740;
    const boardY = 22;
    ctx.fillStyle = '#050b14';
    ctx.strokeStyle = crashed ? COLOURS.danger : COLOURS.gold;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(boardX - 100, boardY, 200, 60, 8);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.font = '900 13px system-ui, sans-serif';
    ctx.fillStyle = crashed ? COLOURS.danger : COLOURS.gold;
    ctx.fillText(crashed ? '⚠️ INFLATION RIOT ⚠️' : '★ SACRED FOOD COURT ★', boardX, boardY + 18);

    ctx.font = '900 24px monospace';
    ctx.fillStyle = crashed ? '#ff4d4d' : '#22c55e';
    ctx.fillText(crashed ? '$15.00 COMBO' : '$1.50 COMBO', boardX, boardY + 44);

    // Divine Hot Dog Aura if high multiplier
    if (view.currentX100 >= 1000 && !crashed) {
      ctx.strokeStyle = 'rgba(255, 215, 0, 0.4)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(boardX, boardY + 30, 48 + 4 * Math.sin(now * 0.01), 0, Math.PI * 2);
      ctx.stroke();
    }

    // Protagonist & Flatbed Cart Assembly
    const cartX = 320;
    const bob = running ? Math.sin(now * 0.02 * speed) * 3 : 0;
    const cartY = 360 + bob;
    const stackHeight = 2 + Math.min(10, Math.floor(tension * 11));

    if (!crashed) {
      // Free Sample Lady Tent in Background passing by
      const sampleX = 850 - ((view.elapsed * 0.45 * speed) % 1100);
      if (sampleX > -100 && sampleX < 960) {
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(sampleX - 40, 200, 80, 20);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(sampleX - 35, 220, 70, 45);
        ctx.fillStyle = '#1e293b';
        ctx.font = '700 10px sans-serif';
        ctx.fillText('TAQUITOS', sampleX, 235);
      }

      // Flatbed Wholesale Cart Body
      ctx.fillStyle = '#ea580c';
      ctx.beginPath();
      ctx.roundRect(cartX - 90, cartY + 30, 190, 16, 4);
      ctx.fill();

      // Steel Tubular Handle
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(cartX - 85, cartY + 30);
      ctx.lineTo(cartX - 105, cartY - 20);
      ctx.lineTo(cartX - 95, cartY - 20);
      ctx.stroke();

      // Glowing Neon Caster Wheels
      ctx.fillStyle = COLOURS.neonCart;
      ctx.beginPath();
      ctx.arc(cartX - 60, cartY + 52, 12, 0, Math.PI * 2);
      ctx.arc(cartX + 70, cartY + 52, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(cartX - 60, cartY + 52, 4, 0, Math.PI * 2);
      ctx.arc(cartX + 70, cartY + 52, 4, 0, Math.PI * 2);
      ctx.fill();

      // Towering Stacked Cargo: Ribeyes, Toilet Paper, Coffee Bags
      for (let s = 0; s < stackHeight; s++) {
        const itemY = cartY + 22 - s * 18;
        const wobble = Math.sin(now * 0.015 * speed + s * 0.6) * (s * 1.5 * tension);

        if (s % 3 === 0) {
          // Twin-pack marbled ribeyes
          ctx.fillStyle = COLOURS.steakRed;
          ctx.fillRect(cartX - 70 + wobble, itemY - 14, 130, 14);
          ctx.fillStyle = COLOURS.steakFat;
          ctx.fillRect(cartX - 50 + wobble, itemY - 11, 40, 4);
          ctx.fillRect(cartX + 10 + wobble, itemY - 11, 35, 4);
          ctx.fillStyle = COLOURS.gold;
          ctx.font = '800 8px sans-serif';
          ctx.fillText('DISCOUNT MEAT', cartX - 5 + wobble, itemY - 4);
        } else if (s % 3 === 1) {
          // Industrial 30-roll Toilet Paper bundle
          ctx.fillStyle = COLOURS.tpWhite;
          ctx.beginPath();
          ctx.roundRect(cartX - 75 + wobble, itemY - 15, 140, 15, 3);
          ctx.fill();
          ctx.fillStyle = '#38bdf8';
          ctx.font = '800 9px monospace';
          ctx.fillText('30 ROLL PACK · ULTRA SOFT', cartX - 5 + wobble, itemY - 4);
        } else {
          // Giant wholesale coffee drum
          ctx.fillStyle = '#78350f';
          ctx.fillRect(cartX - 60 + wobble, itemY - 16, 110, 16);
          ctx.fillStyle = COLOURS.gold;
          ctx.font = '700 8px sans-serif';
          ctx.fillText('10LB ARABICA BEANS', cartX - 5 + wobble, itemY - 5);
        }
      }

      // Suburban Dad Character
      const dadX = cartX - 120;
      const dadY = cartY + 8;

      // Legs / Khaki Shorts & White New Balance Sneakers
      ctx.fillStyle = '#d4b996';
      ctx.fillRect(dadX + 4, dadY - 10, 14, 24);
      ctx.fillRect(dadX - 10, dadY - 10, 14, 24);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(dadX + 2, dadY + 14, 20, 10);
      ctx.fillRect(dadX - 12, dadY + 14, 20, 10);
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(dadX + 4, dadY + 20, 16, 3);

      // Striped Polo Shirt Body
      ctx.fillStyle = '#1e3a8a';
      ctx.beginPath();
      ctx.roundRect(dadX - 12, dadY - 45, 30, 36, 6);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(dadX - 12, dadY - 32, 30, 4);

      // Dad Head, Sunglasses & Mustache
      ctx.fillStyle = '#fbcfe8';
      ctx.beginPath();
      ctx.arc(dadX + 4, dadY - 60, 13, 0, Math.PI * 2);
      ctx.fill();
      // Sunglasses
      ctx.fillStyle = '#090d16';
      ctx.fillRect(dadX + 3, dadY - 63, 13, 6);
      // Mustache
      ctx.fillStyle = '#78350f';
      ctx.fillRect(dadX + 8, dadY - 54, 8, 4);

      // Arms gripping cart / flashing card
      ctx.strokeStyle = '#fbcfe8';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(dadX + 10, dadY - 36);
      if (cashed) {
        // Holding up Gold Executive Card triumphantly
        ctx.lineTo(dadX + 24, dadY - 55);
        ctx.stroke();
        ctx.fillStyle = COLOURS.gold;
        ctx.fillRect(dadX + 24, dadY - 68, 18, 12);
        ctx.fillStyle = '#000000';
        ctx.font = '900 6px sans-serif';
        ctx.fillText('EXEC', dadX + 33, dadY - 60);
      } else {
        ctx.lineTo(cartX - 95, cartY - 20);
        ctx.stroke();
      }
    } else {
      // CRASH EXPLOSION SCENE: Catapulted ribeyes, TP rolls, destroyed cart
      const blast = Math.min(1.5, crashAgeSec * 3);
      ctx.save();
      // Forklift fork that caused the crash
      ctx.fillStyle = '#eab308';
      ctx.fillRect(cartX + 40, cartY + 10, 120, 24);
      ctx.fillStyle = '#475569';
      ctx.fillRect(cartX - 30, cartY + 28, 90, 8); // steel prongs

      // Catapulted cargo
      for (let p = 0; p < 9; p++) {
        const px = cartX + Math.cos(p * 0.7) * blast * 180;
        const py = cartY - Math.sin(p * 0.7 + 0.3) * blast * 220 + (crashAgeSec * 220);
        const rot = crashAgeSec * (p + 2);
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(rot);
        if (p % 2 === 0) {
          ctx.fillStyle = COLOURS.steakRed;
          ctx.fillRect(-25, -10, 50, 20);
          ctx.fillStyle = COLOURS.steakFat;
          ctx.fillRect(-15, -4, 20, 6);
        } else {
          ctx.fillStyle = COLOURS.tpWhite;
          ctx.beginPath();
          ctx.roundRect(-22, -12, 44, 24, 4);
          ctx.fill();
        }
        ctx.restore();
      }

      // Knocked over Dad flying backwards
      ctx.save();
      ctx.translate(cartX - 80 - blast * 70, cartY - 30 - blast * 30);
      ctx.rotate(-blast * 1.5);
      ctx.fillStyle = '#1e3a8a';
      ctx.fillRect(-12, -20, 24, 30);
      ctx.fillStyle = '#fbcfe8';
      ctx.beginPath();
      ctx.arc(0, -32, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.restore();
    }

    // Cash-out Escaped Overlay
    if (cashed) {
      ctx.fillStyle = 'rgba(74, 222, 128, 0.18)';
      ctx.fillRect(0, 0, 960, 540);
      ctx.strokeStyle = COLOURS.safe;
      ctx.lineWidth = 6;
      ctx.strokeRect(10, 10, 940, 520);

      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.roundRect(240, 120, 480, 54, 27);
      ctx.fill();
      ctx.strokeStyle = COLOURS.safe;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.font = '900 20px system-ui, sans-serif';
      ctx.fillStyle = COLOURS.safe;
      ctx.fillText('RECEIPT CHECKER NODDED · HAUL SECURED!', 480, 154);
    }

    // MAIN HUD DISPLAY
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Game Title & Wholesale Tag
    ctx.font = '900 28px system-ui, sans-serif';
    ctx.fillStyle = COLOURS.gold;
    ctx.fillText('HOTDOG SHIELD', 240, 42);

    ctx.font = '700 13px monospace';
    ctx.fillStyle = COLOURS.muted;
    ctx.fillText('DEFEND THE SACRED $1.50 WHOLESALE PRICE', 240, 68);

    // Giant Dynamic Multiplier Readout
    const multColor = crashed ? COLOURS.danger : cashed ? COLOURS.safe : COLOURS.gold;
    ctx.font = '900 90px monospace';
    ctx.fillStyle = multColor;
    ctx.fillText(formatX(view.currentX100), 480, 240);

    // Milestone / Stage Caption Banner
    const activeMilestone = running ? MILESTONES[milestoneIndex - 1] : undefined;
    const bannerText = activeMilestone ? activeMilestone[1] : (crashed ? 'CRASH! FOOD COURT PRICE SKYROCKETS TO $15.00' : 'SPEED DOWN AISLE 4 · PRESERVE THE COMBO');

    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.beginPath();
    ctx.roundRect(140, 420, 680, 44, 8);
    ctx.fill();
    ctx.strokeStyle = crashed ? COLOURS.danger : 'rgba(255, 255, 255, 0.15)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.font = '700 17px system-ui, sans-serif';
    ctx.fillStyle = crashed ? COLOURS.danger : COLOURS.text;
    ctx.fillText(bannerText, 480, 442, 650);

    // Stake / Status Line
    const [statusText, statusColor] = stakeLine(view);
    ctx.font = '700 18px system-ui, sans-serif';
    ctx.fillStyle = statusColor;
    ctx.fillText(statusText, 480, 498, 860);

    ctx.restore();
  }

  return { draw };
}
