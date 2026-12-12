// Deterministic screenshot staging. Each ?shot= scene builds a real
// run through the same engine the game uses, then poses it mid-action
// so screenshots show genuine gameplay: maze, marked exit, filling
// minimap, timer and move counter.

import {
  createRun, startRealm, applyRelic, draftOptions, finishRealm,
  revealArea, revealAroundPlayer,
} from './engine.js';
import { relicById } from './data.js';
import { idx } from './maze.js';

function placePlayer(run, cell) {
  const p = run.realm.player;
  p.cx = cell.x; p.cy = cell.y;
  p.px = cell.x + 0.5; p.py = cell.y + 0.5;
  p.tx = null; p.ty = null;
  p.facing = { x: 1, y: 0 };
}

function exploreAlongSolution(run, fraction, radius = 2) {
  const realm = run.realm;
  const upto = Math.floor(realm.solution.length * fraction);
  for (let i = 0; i <= upto; i += 2) {
    const cell = realm.solution[i];
    revealArea(run, cell.x, cell.y, radius);
  }
  // A few explored side branches so the minimap looks earned.
  for (let i = 6; i < upto; i += 11) {
    const cell = realm.solution[i];
    revealArea(run, Math.min(realm.maze.width - 1, cell.x + 3), cell.y, 2);
    revealArea(run, cell.x, Math.max(0, cell.y - 3), 2);
  }
}

function stageGuardians(run, solutionIndex) {
  const realm = run.realm;
  const offsets = [7, -9, 13, -16, 19];
  realm.guardians.forEach((g, i) => {
    const at = Math.max(2, Math.min(realm.solution.length - 3, solutionIndex + offsets[i % offsets.length]));
    const cell = realm.solution[at];
    g.cx = cell.x; g.cy = cell.y;
    g.px = cell.x + 0.5; g.py = cell.y + 0.5;
    g.tx = null; g.ty = null;
    if (i === 0) { g.state = 'chase'; g.alert = 3; }
  });
}

function sprinkleEmbers(run, solutionIndex) {
  const realm = run.realm;
  [-4, -2, 3, 5, 8].forEach((offset, i) => {
    const at = Math.max(1, Math.min(realm.solution.length - 2, solutionIndex + offset));
    const cell = realm.solution[at];
    realm.collectibles.push({
      kind: i === 2 ? 'heart' : 'ember', x: cell.x, y: cell.y, taken: false, bob: i * 1.3,
    });
  });
}

function baseRun(seed, realmIndex, relicIds) {
  const run = createRun({ mode: 'campaign', difficulty: 'lantern', seed });
  run.realmIndex = realmIndex;
  run.depth = realmIndex;
  for (const id of relicIds) {
    const relic = relicById(id);
    if (relic) applyRelic(run, relic);
  }
  startRealm(run);
  return run;
}

export function stageShot(app, name, seed) {
  app.paused = false;
  app.help = false;
  app.runOver = false;
  app.draft = null;
  app.shop = null;

  if (name === 'play') {
    const run = baseRun(seed, 2, ['wick-of-dawn', 'copper-compass']);
    run.embers = 37;
    run.score = 2840;
    run.realmsCleared = 2;
    const at = Math.floor(run.realm.solution.length * 0.52);
    placePlayer(run, run.realm.solution[at]);
    exploreAlongSolution(run, 0.62, 2);
    revealAroundPlayer(run);
    run.realm.exitSeen = true;
    run.realm.time = 74.3;
    run.realm.moves = 86;
    run.realm.embersFound = 14;
    run.health = 3;
    run.keys = 1;
    stageGuardians(run, at);
    sprinkleEmbers(run, at);
    run.message = 'The Verdant Labyrinth rustles. A guardian has your scent — the exit is marked.';
    run.messageTimer = 99;
    app.run = run;
    app.screen = 'play';
  } else if (name === 'fog') {
    const run = baseRun(seed, 5, ['storm-lantern', 'glass-eye']);
    run.embers = 52;
    run.score = 6110;
    run.realmsCleared = 5;
    const realm = run.realm;
    const at = Math.floor(realm.solution.length * 0.46);
    placePlayer(run, realm.solution[at]);
    exploreAlongSolution(run, 0.5, 2);
    revealAroundPlayer(run);
    // Pose a brass key and a locked door inside the lantern radius.
    const keyCell = realm.solution[Math.max(1, at - 2)];
    realm.collectibles = realm.collectibles.filter((c) => c.kind !== 'key');
    realm.collectibles.push({ kind: 'key', x: keyCell.x, y: keyCell.y, taken: false, bob: 1 });
    const doorCell = realm.solution[Math.min(realm.solution.length - 2, at + 3)];
    realm.doors = [{ x: doorCell.x, y: doorCell.y, open: false, id: 0 }];
    revealArea(run, doorCell.x, doorCell.y, 2);
    revealArea(run, keyCell.x, keyCell.y, 2);
    realm.exitSeen = true;
    realm.time = 118.6;
    realm.moves = 129;
    realm.embersFound = 19;
    realm.oil = 64;
    run.keys = 0;
    stageGuardians(run, at);
    sprinkleEmbers(run, at);
    run.message = 'Fog swallows the Umbral Market. A brass key glints — a locked door waits ahead.';
    run.messageTimer = 99;
    app.run = run;
    app.screen = 'play';
  } else if (name === 'draft') {
    const run = baseRun(seed, 2, ['wick-of-dawn']);
    run.embers = 44;
    run.score = 3260;
    run.realmsCleared = 3;
    const at = Math.floor(run.realm.solution.length * 0.58);
    placePlayer(run, run.realm.solution[at]);
    exploreAlongSolution(run, 0.7, 2);
    revealAroundPlayer(run);
    run.realm.exitSeen = true;
    run.realm.time = 96.2;
    run.realm.moves = 104;
    run.realm.embersFound = 17;
    stageGuardians(run, at);
    run.message = 'Realm cleared. The deep offers three relics; choose one.';
    run.messageTimer = 99;
    app.run = run;
    app.draft = draftOptions(run, 3);
    // Guarantee a visually varied draft: common, rare, epic.
    const wanted = ['ember-magnet', 'golden-thread', 'tallow-heart']
      .map((id) => relicById(id)).filter(Boolean);
    if (wanted.length === 3) app.draft = wanted;
    app.screen = 'draft';
  } else if (name === 'results') {
    const run = baseRun(seed, 2, ['wick-of-dawn', 'copper-compass', 'ember-purse']);
    run.embers = 61;
    run.score = 2980;
    run.realmsCleared = 2;
    const realm = run.realm;
    placePlayer(run, realm.exit);
    realm.explored.fill(1);
    realm.exitSeen = true;
    realm.time = 88.4;
    realm.moves = 121;
    realm.embersFound = 23;
    realm.damageTaken = 0;
    run.keys = 1;
    finishRealm(run, true);
    run.message = 'The portal closes behind you. The minimap is complete.';
    run.messageTimer = 99;
    app.run = run;
    app.screen = 'results';
    app.runOver = false;
  } else {
    return false;
  }

  app.relicNames = app.run.relics
    .map((id) => relicById(id)?.name)
    .filter(Boolean);
  // Keep explored cells consistent for the minimap percentage.
  void idx;
  return true;
}
