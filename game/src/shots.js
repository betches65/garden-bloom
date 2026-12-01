// GARDEN BLOOM — the screenshot scenes behind ?shot=start|play|harvest|
// season. Each one sets a fresh world to a fixed, named moment — a title
// over a living garden, a mid-day with crops at every stage, a harvest
// landing, a season turning — so the same seed always gives the same frame.

import { CROPS, CROP_KEYS, FIELD, SEASONS } from './config.js';
import { stageOf } from './world.js';
import { SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Put a crop in a bed at a chosen progress and moisture, by hand. */
function setBed(world, index, cropKey, progress, moisture) {
  const bed = world.beds[index];
  bed.crop = cropKey;
  bed.progress = progress;
  bed.stage = stageOf(progress);
  bed.moisture = moisture;
  bed.pop = 0;
}

/** A garden with something at every stage, for the title and play scenes. */
function fillGarden(world) {
  // Row 0: radishes climbing the stages.
  setBed(world, 0, 'radish', 0.05, 0.2);
  setBed(world, 1, 'radish', 0.28, 0.8);
  setBed(world, 2, 'radish', 0.5, 1);
  setBed(world, 3, 'radish', 0.75, 0.6);
  setBed(world, 4, 'radish', 0.96, 0.4);
  // Row 1: carrots climbing the stages.
  setBed(world, 6, 'carrot', 0.1, 0.9);
  setBed(world, 7, 'carrot', 0.3, 0.3);
  setBed(world, 8, 'carrot', 0.55, 1);
  setBed(world, 9, 'carrot', 0.8, 0.5);
  setBed(world, 10, 'carrot', 0.97, 0.7);
  // Row 2: pumpkins, slow and grand.
  setBed(world, 12, 'pumpkin', 0.08, 0.6);
  setBed(world, 13, 'pumpkin', 0.45, 1);
  setBed(world, 14, 'pumpkin', 0.72, 0.4);
  setBed(world, 15, 'pumpkin', 0.95, 0.85);
  // Row 3: a mixed row, one bed left open for the next seed.
  setBed(world, 18, 'radish', 0.6, 0.9);
  setBed(world, 19, 'carrot', 0.35, 0.2);
  setBed(world, 20, 'pumpkin', 0.25, 0.7);
  setBed(world, 22, 'radish', 0.92, 1);
  setBed(world, 23, 'carrot', 0.68, 0.5);
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * start is the title over a living garden; play is mid-day; harvest is a
 * pumpkin coming up; season is the first day of Autumn. Any other name is
 * the title.
 */
export function stageShot(name, world) {
  world.reset();
  const player = world.player;

  if (name === 'play') {
    fillGarden(world);
    world.day = 3;
    world.dayInSeason = 3;
    world.dayTime = 30;
    world.coins = 84;
    world.seeds = { radish: 3, carrot: 2, pumpkin: 1 };
    world.harvested = { radish: 4, carrot: 2, pumpkin: 1 };
    world.selected = 'carrot';
    player.x = 300;
    player.y = 344;
    player.facing = 1;
    return { screen: SCREEN_PLAY };
  }

  if (name === 'harvest') {
    fillGarden(world);
    world.day = 4;
    world.dayInSeason = 4;
    world.dayTime = 42;
    world.coins = 65;
    world.seeds = { radish: 2, carrot: 3, pumpkin: 0 };
    world.harvested = { radish: 5, carrot: 3, pumpkin: 0 };
    world.selected = 'pumpkin';
    // The moment itself: a ripe pumpkin comes up, sparkles and +55 in the
    // air, while a ripe radish still waits beside it.
    player.x = 660;
    player.y = 480;
    player.facing = -1;
    world.harvest(15);
    return { screen: SCREEN_PLAY };
  }

  if (name === 'season') {
    fillGarden(world);
    // The first day of Autumn: carrots are the season's star.
    world.day = 11;
    world.seasonIndex = 2;
    world.dayInSeason = 1;
    world.dayTime = 12;
    world.coins = 96;
    world.seeds = { radish: 4, carrot: 5, pumpkin: 1 };
    world.harvested = { radish: 6, carrot: 4, pumpkin: 2 };
    world.selected = 'carrot';
    const s = SEASONS[2];
    // life 3 of 4: past the fade-in, so the banner reads at full strength.
    world.banner = {
      title: `${s.name} has arrived!`,
      sub: `${CROPS[s.boost].name} grows fast · ${CROPS[s.weaken].name} grows slow`,
      life: 3,
      maxLife: 4,
    };
    player.x = 480;
    player.y = 344;
    player.facing = 1;
    return { screen: SCREEN_PLAY };
  }

  // start: the title over a living garden.
  fillGarden(world);
  world.day = 1;
  world.dayInSeason = 1;
  world.dayTime = 8;
  world.coins = 50;
  world.seeds = { radish: 5, carrot: 3, pumpkin: 1 };
  world.harvested = { radish: 2, carrot: 1, pumpkin: 0 };
  world.selected = 'radish';
  player.x = FIELD.width / 2;
  player.y = 344;
  player.facing = 1;
  return { screen: SCREEN_TITLE };
}

export { CROP_KEYS };
