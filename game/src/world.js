// GARDEN BLOOM — the garden itself: beds, crops, water, seasons, days and
// coins. The world holds no drawing and no sound; it only changes state and
// reports what happened, so the rules can be stepped forward deterministically
// for a screenshot exactly as a player would play them.

import {
  CROPS,
  DAY_SECONDS,
  FIELD,
  GRID,
  MOISTURE_SECONDS,
  PLAYER,
  READY_STAGE,
  SEASONS,
  SEASON_DAYS,
  SEASON_FAST,
  SEASON_SLOW,
  STAGES,
  START,
} from './config.js';

export const EVENT_DAY_END = 1;

/** The soil plot at `index` (row-major over the grid), as a rectangle. */
export function bedRect(index) {
  const row = Math.floor(index / GRID.cols);
  const col = index % GRID.cols;
  return {
    x: GRID.originX + col * (GRID.bedWidth + GRID.gap),
    y: GRID.originY + row * (GRID.bedHeight + GRID.gap),
    w: GRID.bedWidth,
    h: GRID.bedHeight,
  };
}

/** The bed index under a point, or -1 when the point is not on a bed. */
export function bedIndexAt(x, y) {
  for (let index = 0; index < GRID.rows * GRID.cols; index += 1) {
    const r = bedRect(index);
    if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return index;
  }
  return -1;
}

/** Growth stage (0 seed .. 4 ready) for a crop's progress (0..1). */
export function stageOf(progress) {
  let stage = 0;
  for (let s = 0; s < STAGES.length; s += 1) {
    if (progress >= STAGES[s]) stage = s;
  }
  return stage;
}

/** How fast `cropKey` grows this season: fast, slow or normal. */
export function seasonMultiplier(cropKey, seasonIndex) {
  const season = SEASONS[seasonIndex];
  if (season.boost === cropKey) return SEASON_FAST;
  if (season.weaken === cropKey) return SEASON_SLOW;
  return 1;
}

/** How fast a crop grows at this moisture: full when wet, a crawl when dry. */
export function moistureFactor(moisture) {
  return 0.15 + 0.85 * moisture;
}

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function createWorld(rng) {
  const beds = [];
  for (let index = 0; index < GRID.rows * GRID.cols; index += 1) {
    beds.push({ crop: null, progress: 0, moisture: 0, stage: 0, pop: 0 });
  }

  const world = {
    rng,
    day: 1,
    seasonIndex: 0,
    dayInSeason: 1,
    dayTime: 0,
    coins: START.coins,
    seeds: { radish: START.radish, carrot: START.carrot, pumpkin: START.pumpkin },
    selected: 'radish',
    harvested: { radish: 0, carrot: 0, pumpkin: 0 },
    dayHarvest: { radish: 0, carrot: 0, pumpkin: 0 },
    dayEarned: 0,
    beds,
    player: { x: FIELD.width / 2, y: 344, facing: 1, moving: false },
    particles: [],
    floats: [],
    banner: null,

    reset() {
      world.day = 1;
      world.seasonIndex = 0;
      world.dayInSeason = 1;
      world.dayTime = 0;
      world.coins = START.coins;
      world.seeds = { radish: START.radish, carrot: START.carrot, pumpkin: START.pumpkin };
      world.selected = 'radish';
      world.harvested = { radish: 0, carrot: 0, pumpkin: 0 };
      world.dayHarvest = { radish: 0, carrot: 0, pumpkin: 0 };
      world.dayEarned = 0;
      for (let index = 0; index < world.beds.length; index += 1) {
        world.beds[index] = { crop: null, progress: 0, moisture: 0, stage: 0, pop: 0 };
      }
      world.player = { x: FIELD.width / 2, y: 344, facing: 1, moving: false };
      world.particles = [];
      world.floats = [];
      world.banner = null;
    },

    season() {
      return SEASONS[world.seasonIndex];
    },

    /** Plant the selected seed in bed `index`; false when it cannot be planted. */
    plant(index) {
      const bed = world.beds[index];
      if (!bed || bed.crop !== null) return false;
      const key = world.selected;
      if (world.seeds[key] <= 0) return false;
      world.seeds[key] -= 1;
      bed.crop = key;
      bed.progress = 0;
      bed.moisture = 0.25;
      bed.stage = 0;
      bed.pop = 1;
      const r = bedRect(index);
      world.burst(r.x + r.w / 2, r.y + r.h / 2, 'soil', 10);
      return true;
    },

    /** Water the crop in bed `index`; false when there is nothing to water. */
    water(index) {
      const bed = world.beds[index];
      if (!bed || bed.crop === null || bed.moisture >= 1) return false;
      bed.moisture = 1;
      const r = bedRect(index);
      world.burst(r.x + r.w / 2, r.y + r.h / 2, 'drop', 14);
      return true;
    },

    /** Harvest a ripe crop; the crop key, or null when it is not ripe. */
    harvest(index) {
      const bed = world.beds[index];
      if (!bed || bed.crop === null || bed.stage < READY_STAGE) return null;
      const key = bed.crop;
      const price = CROPS[key].sell;
      bed.crop = null;
      bed.progress = 0;
      bed.stage = 0;
      bed.pop = 0;
      world.coins += price;
      world.harvested[key] += 1;
      world.dayHarvest[key] += 1;
      world.dayEarned += price;
      const r = bedRect(index);
      world.burst(r.x + r.w / 2, r.y + r.h / 2, 'spark', 12);
      world.floats.push({
        x: r.x + r.w / 2,
        y: r.y + 8,
        text: `+${price}`,
        life: 1.2,
        maxLife: 1.2,
        color: '#f2c94c',
      });
      return key;
    },

    /** Buy one seed of `key`; false when the gardener cannot afford it. */
    buySeed(key) {
      if (world.coins < CROPS[key].cost) return false;
      world.coins -= CROPS[key].cost;
      world.seeds[key] += 1;
      return true;
    },

    selectSeed(key) {
      world.selected = key;
    },

    /** A burst of particles at a point: soil, water drops, sparkles or leaves. */
    burst(x, y, kind, count) {
      for (let i = 0; i < count; i += 1) {
        const angle = world.rng.next() * Math.PI * 2;
        const speed = world.rng.range(30, 130);
        const color =
          kind === 'soil'
            ? world.rng.pick(['#8b5e3c', '#6f4527', '#a3744e'])
            : kind === 'drop'
              ? world.rng.pick(['#5aa8d8', '#7cc0e8', '#3d8fc4'])
              : kind === 'spark'
                ? world.rng.pick(['#ffe066', '#fff3b0', '#f2c94c'])
                : world.rng.pick(['#4f9d4d', '#7fbf6a', '#5aa843']);
        world.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - (kind === 'drop' ? 60 : 20),
          life: world.rng.range(0.4, 0.9),
          maxLife: 0.9,
          size: world.rng.range(2, 5),
          color,
          gravity: kind === 'drop' ? 260 : 120,
        });
      }
    },

    /**
     * Advance the world by `dt` seconds. `moveX`/`moveY` are the player's
     * wished direction (-1, 0, 1 each). Returns a bitmask of events.
     */
    step(dt, moveX, moveY) {
      let events = 0;

      // Walk, sliding along beds: each axis is tried on its own.
      const p = world.player;
      const halfW = PLAYER.width / 2;
      const halfH = PLAYER.height / 2;
      const blocked = (x, y) => {
        const box = { x: x - halfW, y: y - halfH, w: PLAYER.width, h: PLAYER.height };
        for (let index = 0; index < world.beds.length; index += 1) {
          if (rectsOverlap(box, bedRect(index))) return true;
        }
        return false;
      };
      const nextX = Math.max(30 + halfW, Math.min(FIELD.width - 30 - halfW, p.x + moveX * PLAYER.speed * dt));
      const nextY = Math.max(70 + halfH, Math.min(640 - halfH, p.y + moveY * PLAYER.speed * dt));
      p.moving = moveX !== 0 || moveY !== 0;
      if (moveX !== 0) p.facing = moveX > 0 ? 1 : -1;
      if (!blocked(nextX, p.y)) p.x = nextX;
      if (!blocked(p.x, nextY)) p.y = nextY;

      // The day's clock: when it runs out the day is over.
      world.dayTime += dt;
      if (world.dayTime >= DAY_SECONDS) {
        world.dayTime = DAY_SECONDS;
        events |= EVENT_DAY_END;
      }

      // Crops grow by season and water; dry soil dries the growth out.
      for (let index = 0; index < world.beds.length; index += 1) {
        const bed = world.beds[index];
        if (bed.crop === null) {
          bed.moisture = Math.max(0, bed.moisture - dt / MOISTURE_SECONDS);
          continue;
        }
        const rate = seasonMultiplier(bed.crop, world.seasonIndex) * moistureFactor(bed.moisture);
        bed.progress = Math.min(1, bed.progress + (dt * rate) / CROPS[bed.crop].grow);
        const stage = stageOf(bed.progress);
        if (stage > bed.stage) {
          bed.stage = stage;
          bed.pop = 1;
          const r = bedRect(index);
          world.burst(r.x + r.w / 2, r.y + r.h / 2 - 10, 'leaf', 4);
        }
        bed.moisture = Math.max(0, bed.moisture - dt / MOISTURE_SECONDS);
        bed.pop = Math.max(0, bed.pop - dt * 3);
      }

      // Particles, floating coin texts and the season banner fade out.
      for (let i = world.particles.length - 1; i >= 0; i -= 1) {
        const pt = world.particles[i];
        pt.life -= dt;
        pt.vy += pt.gravity * dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        if (pt.life <= 0) world.particles.splice(i, 1);
      }
      for (let i = world.floats.length - 1; i >= 0; i -= 1) {
        const f = world.floats[i];
        f.life -= dt;
        f.y -= 34 * dt;
        if (f.life <= 0) world.floats.splice(i, 1);
      }
      if (world.banner !== null) {
        world.banner.life -= dt;
        if (world.banner.life <= 0) world.banner = null;
      }
      return events;
    },

    /** Close the day and open the next; a new season brings a banner. */
    nextDay() {
      world.day += 1;
      world.dayInSeason += 1;
      world.dayTime = 0;
      world.dayHarvest = { radish: 0, carrot: 0, pumpkin: 0 };
      world.dayEarned = 0;
      if (world.dayInSeason > SEASON_DAYS) {
        world.dayInSeason = 1;
        world.seasonIndex = (world.seasonIndex + 1) % SEASONS.length;
        const s = SEASONS[world.seasonIndex];
        world.banner = {
          title: `${s.name} has arrived!`,
          sub: `${CROPS[s.boost].name} grows fast · ${CROPS[s.weaken].name} grows slow`,
          life: 4,
          maxLife: 4,
        };
      }
    },
  };

  return world;
}
