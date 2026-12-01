// GARDEN BLOOM — everything the eye sees, drawn with the canvas 2D API
// and no images: soil beds, crops at each growth stage, the gardener with
// the watering can always in hand, particles, and the interface. The garden
// is a fixed 1280x720 field; the renderer fits it to the window.

import {
  CROPS,
  CROP_KEYS,
  DAY_SECONDS,
  FIELD,
  FONT,
  GRID,
  PALETTE,
  SEASONS,
} from './config.js';
import { bedRect, stageOf } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_SUMMARY = 'summary';
export const SCREEN_PAUSED = 'paused';

const TOP_BAR_H = 56;
const BOTTOM_BAR_Y = 648;

/** A rounded rectangle path, filled by the caller. */
function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

/** A leaf: an ellipse rotated to `angle`, centred at (x, y). */
function leaf(ctx, x, y, len, wid, angle, colour) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, wid / 2, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** A four-point sparkle that twinkles with `time`. */
function sparkle(ctx, x, y, size, time) {
  const tw = 0.6 + 0.4 * Math.sin(time * 4 + x * 0.1);
  ctx.save();
  ctx.globalAlpha = tw;
  ctx.fillStyle = PALETTE.sparkle;
  ctx.beginPath();
  ctx.moveTo(x, y - size);
  ctx.quadraticCurveTo(x, y, x + size, y);
  ctx.quadraticCurveTo(x, y, x, y + size);
  ctx.quadraticCurveTo(x, y, x - size, y);
  ctx.quadraticCurveTo(x, y, x, y - size);
  ctx.fill();
  ctx.restore();
}

/**
 * One crop plant, drawn at (cx, baseY) — the soil line — at a growth
 * `stage` (0 seed .. 4 ready). `pop` briefly scales the plant up when a
 * stage is reached; `time` twinkles the ready sparkle.
 */
function drawCrop(ctx, cropKey, stage, cx, baseY, pop, time) {
  const crop = CROPS[cropKey];
  const s = 1 + pop * 0.25;
  ctx.save();
  ctx.translate(cx, baseY);
  ctx.scale(s, s);
  if (stage === 0) {
    // Seed: three dots resting in the soil.
    ctx.fillStyle = '#e8d5a8';
    for (const dx of [-12, 0, 12]) {
      ctx.beginPath();
      ctx.arc(dx, -3, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (stage === 1) {
    // Sprout: a short stem and two small leaves.
    ctx.strokeStyle = crop.leafDark;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -12);
    ctx.stroke();
    leaf(ctx, -6, -12, 12, 7, -0.7, crop.leaf);
    leaf(ctx, 6, -12, 12, 7, 0.7, crop.leaf);
  } else if (stage === 2) {
    // Growing: a taller stem with four leaves.
    ctx.strokeStyle = crop.leafDark;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -24);
    ctx.stroke();
    leaf(ctx, -9, -14, 16, 8, -0.8, crop.leaf);
    leaf(ctx, 9, -14, 16, 8, 0.8, crop.leaf);
    leaf(ctx, -7, -24, 14, 7, -0.5, crop.leafDark);
    leaf(ctx, 7, -24, 14, 7, 0.5, crop.leafDark);
  } else if (stage === 3) {
    // Mature: a full leafy plant, the vegetable just showing.
    ctx.strokeStyle = crop.leafDark;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -30);
    ctx.stroke();
    leaf(ctx, -13, -18, 20, 10, -0.9, crop.leaf);
    leaf(ctx, 13, -18, 20, 10, 0.9, crop.leaf);
    leaf(ctx, -10, -30, 17, 8, -0.5, crop.leafDark);
    leaf(ctx, 10, -30, 17, 8, 0.5, crop.leafDark);
    leaf(ctx, 0, -34, 16, 8, 0, crop.leaf);
    drawVegetable(ctx, cropKey, 0, -4, 0.55);
  } else {
    // Ready: the vegetable in full, leaves around it, a sparkle.
    ctx.strokeStyle = crop.leafDark;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -32);
    ctx.stroke();
    leaf(ctx, -15, -20, 22, 10, -0.9, crop.leaf);
    leaf(ctx, 15, -20, 22, 10, 0.9, crop.leaf);
    leaf(ctx, -11, -32, 18, 8, -0.5, crop.leafDark);
    leaf(ctx, 11, -32, 18, 8, 0.5, crop.leafDark);
    leaf(ctx, 0, -36, 17, 8, 0, crop.leaf);
    drawVegetable(ctx, cropKey, 0, -6, 1);
    sparkle(ctx, 20, -38, 6, time);
    sparkle(ctx, -22, -26, 5, time + 1.3);
  }
  ctx.restore();
}

/** The vegetable itself: a radish bulb, a carrot shoulder, a pumpkin. */
function drawVegetable(ctx, cropKey, x, y, scale) {
  const crop = CROPS[cropKey];
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  if (cropKey === 'radish') {
    ctx.fillStyle = crop.root;
    ctx.beginPath();
    ctx.arc(0, -8, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crop.rootDark;
    ctx.beginPath();
    ctx.arc(-4, -4, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = crop.leafDark;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.lineTo(0, -26);
    ctx.stroke();
  } else if (cropKey === 'carrot') {
    ctx.fillStyle = crop.root;
    ctx.beginPath();
    ctx.moveTo(-11, -14);
    ctx.lineTo(11, -14);
    ctx.lineTo(0, 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = crop.rootDark;
    ctx.beginPath();
    ctx.arc(-4, -8, 2.5, 0, Math.PI * 2);
    ctx.arc(4, -4, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = crop.leafDark;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-5, -14);
    ctx.lineTo(-8, -24);
    ctx.moveTo(0, -14);
    ctx.lineTo(0, -26);
    ctx.moveTo(5, -14);
    ctx.lineTo(8, -24);
    ctx.stroke();
  } else {
    // Pumpkin: a ribbed round fruit on the soil.
    ctx.fillStyle = crop.root;
    ctx.beginPath();
    ctx.ellipse(0, -10, 20, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = crop.rootDark;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, -10, 12, 15, 0, -0.5, 0.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, -10, 12, 15, 0, Math.PI - 0.5, Math.PI + 0.5);
    ctx.stroke();
    ctx.strokeStyle = crop.leafDark;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.quadraticCurveTo(4, -30, 8, -28);
    ctx.stroke();
  }
  ctx.restore();
}

/** A small crop icon for the HUD: the vegetable at a fixed size. */
function drawCropIcon(ctx, cropKey, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  const s = size / 44;
  ctx.scale(s, s);
  drawVegetable(ctx, cropKey, 0, 0, 1);
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let view = { scale: 1, ox: 0, oy: 0, dpr: 1 };

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = canvas.clientWidth || FIELD.width;
    const ch = canvas.clientHeight || FIELD.height;
    if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) {
      canvas.width = Math.round(cw * dpr);
      canvas.height = Math.round(ch * dpr);
    }
    const scale = Math.min(cw / FIELD.width, ch / FIELD.height);
    view = {
      scale,
      ox: (cw - FIELD.width * scale) / 2,
      oy: (ch - FIELD.height * scale) / 2,
      dpr,
    };
  }

  function drawGrass(time) {
    ctx.fillStyle = PALETTE.grass;
    ctx.fillRect(0, TOP_BAR_H, FIELD.width, BOTTOM_BAR_Y - TOP_BAR_H);
    // Soft patches so the grass is not a flat sheet.
    ctx.fillStyle = PALETTE.grassLight;
    for (let i = 0; i < 26; i += 1) {
      const x = ((i * 173) % 1200) + 40;
      const y = 80 + ((i * 97) % 520);
      ctx.beginPath();
      ctx.ellipse(x, y, 26 + (i % 3) * 8, 12 + (i % 2) * 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.grassDark;
    for (let i = 0; i < 18; i += 1) {
      const x = ((i * 251) % 1180) + 60;
      const y = 96 + ((i * 131) % 500);
      ctx.beginPath();
      ctx.ellipse(x, y, 18 + (i % 3) * 6, 9 + (i % 2) * 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Walk paths: a border and two crossings between the beds.
    ctx.fillStyle = PALETTE.path;
    ctx.fillRect(0, TOP_BAR_H, FIELD.width, 28);
    ctx.fillRect(0, BOTTOM_BAR_Y - 28, FIELD.width, 28);
    ctx.fillRect(0, TOP_BAR_H, 120, BOTTOM_BAR_Y - TOP_BAR_H);
    ctx.fillRect(FIELD.width - 120, TOP_BAR_H, 120, BOTTOM_BAR_Y - TOP_BAR_H);
    void time;
  }

  function drawBeds(world, time) {
    for (let index = 0; index < world.beds.length; index += 1) {
      const bed = world.beds[index];
      const r = bedRect(index);
      // Soil: darker when wet, so water shows at a glance.
      const wet = bed.moisture;
      ctx.fillStyle = wet > 0.55 ? PALETTE.soilWet : wet > 0.15 ? PALETTE.soil : PALETTE.soilLight;
      roundRect(ctx, r.x, r.y, r.w, r.h, 12);
      ctx.fill();
      ctx.strokeStyle = PALETTE.soilDark;
      ctx.lineWidth = 3;
      ctx.stroke();
      // Furrows.
      ctx.strokeStyle = PALETTE.furrow;
      ctx.lineWidth = 2;
      ctx.globalAlpha = 0.55;
      for (let fy = r.y + 24; fy < r.y + r.h - 10; fy += 22) {
        ctx.beginPath();
        ctx.moveTo(r.x + 12, fy);
        ctx.lineTo(r.x + r.w - 12, fy);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      // The crop, if one is planted.
      if (bed.crop !== null) {
        drawCrop(ctx, bed.crop, bed.stage, r.x + r.w / 2, r.y + r.h - 14, bed.pop, time);
      }
      // A thin water bar under the bed: blue while there is moisture to spend.
      if (bed.crop !== null && bed.moisture > 0.02) {
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        roundRect(ctx, r.x + 14, r.y + r.h - 10, r.w - 28, 5, 2.5);
        ctx.fill();
        ctx.fillStyle = PALETTE.water;
        roundRect(ctx, r.x + 14, r.y + r.h - 10, (r.w - 28) * bed.moisture, 5, 2.5);
        ctx.fill();
      }
      // A ripe bed glows gently so the eye finds it.
      if (bed.crop !== null && bed.stage >= 4) {
        ctx.save();
        ctx.globalAlpha = 0.25 + 0.1 * Math.sin(time * 3 + index);
        ctx.strokeStyle = PALETTE.gold;
        ctx.lineWidth = 4;
        roundRect(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 14);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  function drawPlayer(world, time) {
    const p = world.player;
    const bob = p.moving ? Math.sin(time * 12) * 2 : 0;
    const x = p.x;
    const y = p.y + bob;
    const dir = p.facing;
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath();
    ctx.ellipse(x, p.y + 22, 18, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    // Legs and overalls.
    ctx.fillStyle = '#3f6fb5';
    roundRect(ctx, x - 11, y - 2, 22, 20, 6);
    ctx.fill();
    ctx.fillStyle = '#2f5a94';
    ctx.fillRect(x - 11, y + 12, 9, 8);
    ctx.fillRect(x + 2, y + 12, 9, 8);
    // Shirt and arms.
    ctx.fillStyle = '#5aa843';
    roundRect(ctx, x - 12, y - 18, 24, 18, 7);
    ctx.fill();
    // Head and straw hat.
    ctx.fillStyle = '#f2c79b';
    ctx.beginPath();
    ctx.arc(x, y - 26, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8c96a';
    ctx.beginPath();
    ctx.ellipse(x, y - 32, 17, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y - 34, 9, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#c98f2e';
    ctx.fillRect(x - 9, y - 36, 18, 3);
    // The watering can, always in hand: a teal can with a spout.
    const canX = x + dir * 16;
    ctx.fillStyle = '#3d8fc4';
    roundRect(ctx, canX - 8, y - 12, 16, 12, 3);
    ctx.fill();
    ctx.fillStyle = '#2f6ea3';
    ctx.fillRect(canX - 8, y - 2, 16, 3);
    ctx.strokeStyle = '#2f6ea3';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(canX + dir * 7, y - 8);
    ctx.lineTo(canX + dir * 15, y - 14);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(canX - dir * 8, y - 10);
    ctx.quadraticCurveTo(canX - dir * 13, y - 8, canX - dir * 12, y - 2);
    ctx.stroke();
    // A drop at the spout tip when the can is tipped (after watering, the world bursts drops).
    void time;
  }

  function drawParticles(world) {
    for (const pt of world.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawFloats(world) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `bold 20px ${FONT}`;
    for (const f of world.floats) {
      ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(74,50,32,0.85)';
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }

  function drawTopBar(world) {
    ctx.fillStyle = PALETTE.topbar;
    roundRect(ctx, 0, 0, FIELD.width, TOP_BAR_H, 0);
    ctx.fill();
    ctx.fillStyle = PALETTE.panelDark;
    ctx.fillRect(0, TOP_BAR_H - 4, FIELD.width, 4);

    // Season calendar: four chips, the current one filled with its colour.
    const season = world.season();
    let cx = 16;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < SEASONS.length; i += 1) {
      const s = SEASONS[i];
      const current = i === world.seasonIndex;
      roundRect(ctx, cx, 10, 58, 36, 9);
      if (current) {
        ctx.fillStyle = s.colour;
        ctx.fill();
        ctx.fillStyle = '#fff';
      } else {
        ctx.fillStyle = PALETTE.panel;
        ctx.fill();
        ctx.strokeStyle = PALETTE.muted;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = PALETTE.muted;
      }
      ctx.font = `bold 15px ${FONT}`;
      ctx.fillText(s.short, cx + 29, 29);
      cx += 64;
    }
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `bold 16px ${FONT}`;
    ctx.fillText(season.name, 284, 22);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `13px ${FONT}`;
    const boost = CROPS[season.boost];
    const weaken = CROPS[season.weaken];
    ctx.fillText(`Day ${world.dayInSeason} of 5 · ${boost.name} fast · ${weaken.name} slow`, 284, 42);

    // Day and the day's remaining time.
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillText(`Day ${world.day}`, FIELD.width / 2, 18);
    const frac = 1 - world.dayTime / DAY_SECONDS;
    ctx.fillStyle = 'rgba(74,50,32,0.18)';
    roundRect(ctx, FIELD.width / 2 - 90, 32, 180, 10, 5);
    ctx.fill();
    ctx.fillStyle = PALETTE.accent;
    roundRect(ctx, FIELD.width / 2 - 90, 32, 180 * Math.max(0, frac), 10, 5);
    ctx.fill();

    // Coins.
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.arc(FIELD.width - 92, 28, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c9a227';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#8a6d1a';
    ctx.font = `bold 15px ${FONT}`;
    ctx.fillText('¢', FIELD.width - 92, 29);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `bold 22px ${FONT}`;
    ctx.fillText(String(world.coins), FIELD.width - 70, 29);
  }

  function drawBottomBar(world, hover) {
    ctx.fillStyle = PALETTE.bottombar;
    ctx.fillRect(0, BOTTOM_BAR_Y, FIELD.width, FIELD.height - BOTTOM_BAR_Y);
    ctx.fillStyle = PALETTE.panelDark;
    ctx.fillRect(0, BOTTOM_BAR_Y, FIELD.width, 4);

    // Seed inventory: three slots; click one to buy a seed, 1/2/3 to pick it.
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `bold 12px ${FONT}`;
    ctx.fillText('SEEDS — click to buy · 1/2/3 to pick', 16, BOTTOM_BAR_Y + 16);
    for (let i = 0; i < CROP_KEYS.length; i += 1) {
      const key = CROP_KEYS[i];
      const crop = CROPS[key];
      const x = 16 + i * 168;
      const y = BOTTOM_BAR_Y + 24;
      const selected = world.selected === key;
      const affordable = world.coins >= crop.cost;
      roundRect(ctx, x, y, 156, 40, 9);
      ctx.fillStyle = selected ? '#ffe9c2' : PALETTE.panel;
      ctx.fill();
      ctx.strokeStyle = selected ? PALETTE.accent : PALETTE.panelDark;
      ctx.lineWidth = selected ? 3 : 1.5;
      ctx.stroke();
      drawCropIcon(ctx, key, x + 22, y + 20, 30);
      ctx.fillStyle = PALETTE.ink;
      ctx.font = `bold 14px ${FONT}`;
      ctx.fillText(crop.name, x + 42, y + 15);
      ctx.fillStyle = affordable ? PALETTE.muted : '#c0392b';
      ctx.font = `12px ${FONT}`;
      ctx.fillText(`${crop.cost}¢ · own ${world.seeds[key]}`, x + 42, y + 32);
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `bold 12px ${FONT}`;
      ctx.textAlign = 'right';
      ctx.fillText(`[${i + 1}]`, x + 148, y + 15);
      ctx.textAlign = 'left';
    }

    // Harvest inventory: what the season has paid out so far.
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `bold 12px ${FONT}`;
    ctx.fillText('HARVEST', FIELD.width - 16, BOTTOM_BAR_Y + 16);
    let hx = FIELD.width - 16;
    for (let i = CROP_KEYS.length - 1; i >= 0; i -= 1) {
      const key = CROP_KEYS[i];
      drawCropIcon(ctx, key, hx - 44, BOTTOM_BAR_Y + 42, 26);
      ctx.fillStyle = PALETTE.ink;
      ctx.font = `bold 16px ${FONT}`;
      ctx.textAlign = 'left';
      ctx.fillText(`×${world.harvested[key]}`, hx - 28, BOTTOM_BAR_Y + 43);
      hx -= 96;
    }

    // The hint, centred between the two inventories.
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `12px ${FONT}`;
    ctx.fillText('Click a bed: plant · water · harvest', FIELD.width / 2, BOTTOM_BAR_Y + 58);
    void hover;
  }

  function drawBanner(world) {
    const b = world.banner;
    if (!b) return;
    const alpha = Math.min(1, b.life / 1) * Math.min(1, (b.maxLife - b.life) / 0.4 + 0.2);
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.textAlign = 'center';
    ctx.font = `bold 22px ${FONT}`;
    const w = Math.max(ctx.measureText(b.title).width, ctx.measureText(b.sub).width) + 56;
    const x = FIELD.width / 2 - w / 2;
    roundRect(ctx, x, 66, w, 58, 12);
    ctx.fillStyle = PALETTE.panel;
    ctx.fill();
    ctx.strokeStyle = PALETTE.accent;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = PALETTE.ink;
    ctx.fillText(b.title, FIELD.width / 2, 86);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `14px ${FONT}`;
    ctx.fillText(b.sub, FIELD.width / 2, 108);
    ctx.restore();
  }

  function drawTitle(world, best) {
    ctx.save();
    ctx.fillStyle = 'rgba(30,40,20,0.45)';
    ctx.fillRect(0, TOP_BAR_H, FIELD.width, BOTTOM_BAR_Y - TOP_BAR_H);
    const w = 600;
    const h = 330;
    const x = FIELD.width / 2 - w / 2;
    const y = 96;
    roundRect(ctx, x, y, w, h, 18);
    ctx.fillStyle = PALETTE.panel;
    ctx.fill();
    ctx.strokeStyle = PALETTE.accent;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.leaf;
    ctx.font = `bold 50px ${FONT}`;
    ctx.fillText('GARDEN BLOOM', FIELD.width / 2, y + 60);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `17px ${FONT}`;
    ctx.fillText('A tiny garden that grows while you play', FIELD.width / 2, y + 92);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `16px ${FONT}`;
    const lines = [
      'Plant seeds in the beds, water them, harvest when ripe.',
      'Radish is fast, Carrot is steady, Pumpkin pays best —',
      'and each season makes one crop grow fast and one grow slow.',
      'Water carries between days: a wet bed keeps growing overnight.',
    ];
    for (let i = 0; i < lines.length; i += 1) {
      ctx.fillText(lines[i], FIELD.width / 2, y + 132 + i * 25);
    }
    ctx.fillStyle = PALETTE.accent;
    ctx.font = `bold 19px ${FONT}`;
    ctx.fillText('Click or press Space to start', FIELD.width / 2, y + 258);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `13px ${FONT}`;
    ctx.fillText('WASD / arrows to walk · Click a bed to plant, water, harvest · 1 / 2 / 3 to pick a seed', FIELD.width / 2, y + 288);
    if (best > 0) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `13px ${FONT}`;
      ctx.fillText(`Best harvest yet: ${best} crops`, FIELD.width / 2, y + 312);
    }
    ctx.restore();
  }

  function drawSummary(world, summary) {
    ctx.save();
    ctx.fillStyle = 'rgba(30,40,20,0.5)';
    ctx.fillRect(0, TOP_BAR_H, FIELD.width, BOTTOM_BAR_Y - TOP_BAR_H);
    const w = 560;
    const h = 340;
    const x = FIELD.width / 2 - w / 2;
    const y = 150;
    roundRect(ctx, x, y, w, h, 18);
    ctx.fillStyle = PALETTE.panel;
    ctx.fill();
    ctx.strokeStyle = PALETTE.accent;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `bold 34px ${FONT}`;
    ctx.fillText(`Day ${summary.day} complete!`, FIELD.width / 2, y + 58);
    ctx.font = `16px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    const parts = CROP_KEYS.filter((k) => summary.harvested[k] > 0).map(
      (k) => `${CROPS[k].name} ×${summary.harvested[k]}`,
    );
    ctx.fillText(
      parts.length > 0 ? `Harvested today: ${parts.join(' · ')}` : 'Nothing harvested today — the beds are still growing.',
      FIELD.width / 2,
      y + 104,
    );
    ctx.fillStyle = PALETTE.ink;
    ctx.fillText(`Coins earned today: +${summary.earned}¢`, FIELD.width / 2, y + 138);
    ctx.fillText(`Crops still growing: ${summary.growing}`, FIELD.width / 2, y + 172);
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(
      `${summary.seasonName} · Day ${summary.dayInSeason} of 5 — ${summary.seasonNote}`,
      FIELD.width / 2,
      y + 206,
    );
    ctx.fillStyle = PALETTE.accent;
    ctx.font = `bold 19px ${FONT}`;
    ctx.fillText(`Click or press Space for Day ${summary.day + 1}`, FIELD.width / 2, y + 262);
    ctx.restore();
  }

  function drawPaused() {
    ctx.save();
    ctx.fillStyle = 'rgba(30,40,20,0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.font = `bold 40px ${FONT}`;
    ctx.fillText('Paused', FIELD.width / 2, FIELD.height / 2 - 8);
    ctx.font = `17px ${FONT}`;
    ctx.fillText('Press P to keep gardening', FIELD.width / 2, FIELD.height / 2 + 28);
    ctx.restore();
  }

  return {
    /** Paint the world on `screen` (title / play / summary / paused). */
    draw(world, screen, ui, time) {
      resize();
      const { scale, ox, oy, dpr } = view;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#2c3a24';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * ox, dpr * oy);
      drawGrass(time);
      drawBeds(world, time);
      drawPlayer(world, time);
      drawParticles(world);
      drawFloats(world);
      drawTopBar(world);
      drawBottomBar(world, ui?.hover);
      drawBanner(world);
      if (screen === SCREEN_TITLE) drawTitle(world, ui?.best ?? 0);
      else if (screen === SCREEN_SUMMARY && ui?.summary) drawSummary(world, ui.summary);
      else if (screen === SCREEN_PAUSED) drawPaused();
    },
  };
}
