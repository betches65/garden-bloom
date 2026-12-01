// GARDEN BLOOM — boot and the one loop: input is read every frame, the
// world advances in fixed 1/60 s steps, and the renderer paints what is
// there. The game moves between four screens: title, play, day summary and
// paused.
//
// ?seed=N fixes the garden's randomness. ?shot=start|play|harvest|season
// (with &seed=N) stages that scene instead of running the loop, paints it
// twice and sets window.__shotReady for a screenshot.

import { BEST_KEY, CROPS, CROP_KEYS, DAY_SECONDS, FIELD, STEP } from './config.js';
import { createRandom } from './random.js';
import { bedIndexAt, createWorld, EVENT_DAY_END } from './world.js';
import {
  ACTION_CONFIRM,
  ACTION_PAUSE,
  ACTION_SELECT_CARROT,
  ACTION_SELECT_PUMPKIN,
  ACTION_SELECT_RADISH,
  createInput,
} from './input.js';
import { createAudio } from './audio.js';
import {
  createRenderer,
  SCREEN_PAUSED,
  SCREEN_PLAY,
  SCREEN_SUMMARY,
  SCREEN_TITLE,
} from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped, not replayed. */
const MAX_FRAME = 0.25;
/** A fixed clock for screenshot frames, so a sparkle never twinkles differently. */
const SHOT_TIME = 2.5;

/** Seed slots in the bottom bar, mirroring the renderer's layout. */
const SEED_SLOT = { x: 16, y: 672, w: 156, h: 40, gap: 168 };

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts this visit only.
  }
}

function totalHarvested() {
  return CROP_KEYS.reduce((sum, key) => sum + world.harvested[key], 0);
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world, scene.screen, { best: readBest() }, SHOT_TIME);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let summary = null;
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function wakeAudio() {
    if (audio.ensure()) audio.startPad();
  }

  function startGame() {
    wakeAudio();
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    audio.click();
    announce('Playing. Plant seeds, water them, harvest when ripe.');
  }

  function openSummary() {
    let growing = 0;
    for (const bed of world.beds) if (bed.crop !== null) growing += 1;
    const season = world.season();
    summary = {
      day: world.day,
      harvested: { ...world.dayHarvest },
      earned: world.dayEarned,
      growing,
      seasonName: season.name,
      dayInSeason: world.dayInSeason,
      seasonNote: `${CROPS[season.boost].name} grows fast · ${CROPS[season.weaken].name} grows slow`,
    };
    screen = SCREEN_SUMMARY;
    audio.dayEnd();
    const total = totalHarvested();
    if (total > best) {
      best = total;
      saveBest(best);
    }
    announce(`Day ${world.day} complete. Earned ${world.dayEarned} coins.`);
  }

  function nextDay() {
    wakeAudio();
    world.nextDay();
    screen = SCREEN_PLAY;
    audio.click();
    announce(`Day ${world.day}. ${world.season().name}.`);
  }

  function handleClicks() {
    const clicks = input.takeClicks();
    for (const click of clicks) {
      wakeAudio();
      if (screen === SCREEN_TITLE) {
        startGame();
        return;
      }
      if (screen === SCREEN_SUMMARY) {
        nextDay();
        return;
      }
      if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        return;
      }
      if (screen !== SCREEN_PLAY) return;
      // A seed slot buys one seed of that kind.
      let bought = false;
      for (let i = 0; i < CROP_KEYS.length; i += 1) {
        const x = SEED_SLOT.x + i * SEED_SLOT.gap;
        if (
          click.x >= x &&
          click.x < x + SEED_SLOT.w &&
          click.y >= SEED_SLOT.y &&
          click.y < SEED_SLOT.y + SEED_SLOT.h
        ) {
          if (world.buySeed(CROP_KEYS[i])) {
            world.selectSeed(CROP_KEYS[i]);
            audio.click();
          }
          bought = true;
          break;
        }
      }
      if (bought) continue;
      // A bed plants, waters or harvests, by what is already there.
      const index = bedIndexAt(click.x, click.y);
      if (index === -1) continue;
      const bed = world.beds[index];
      if (bed.crop === null) {
        if (world.plant(index)) audio.pluck();
      } else if (bed.stage >= 4) {
        if (world.harvest(index) !== null) audio.chime();
      } else if (world.water(index)) {
        audio.splash();
      }
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_SELECT_RADISH) world.selectSeed('radish');
    if (actions & ACTION_SELECT_CARROT) world.selectSeed('carrot');
    if (actions & ACTION_SELECT_PUMPKIN) world.selectSeed('pumpkin');
    if (actions & ACTION_CONFIRM) {
      wakeAudio();
      if (screen === SCREEN_TITLE) startGame();
      else if (screen === SCREEN_SUMMARY) nextDay();
      else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
    }
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const time = now / 1000;
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleClicks();
    handleActions();
    if (screen === SCREEN_TITLE) {
      // The garden behind the title stays alive, but its day never ends here.
      while (accumulator >= STEP) {
        world.step(STEP, 0, 0);
        if (world.dayTime >= DAY_SECONDS) world.dayTime = 0;
        accumulator -= STEP;
      }
    } else if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP) {
        const dir = input.direction();
        const events = world.step(STEP, dir.x, dir.y);
        accumulator -= STEP;
        if (events & EVENT_DAY_END) {
          openSummary();
          break;
        }
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world, screen, { best, summary }, time);
  }

  // Leaving the tab pauses a running game rather than letting a day run out unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Garden Bloom. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
