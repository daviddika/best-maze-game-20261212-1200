// Lanterndeep app flow: title -> mode select -> play -> results ->
// relic draft -> ember shop -> deeper. Fixed-timestep simulation with
// requestAnimationFrame rendering.

import { Input, pointInRect } from './input.js';
import { LanternAudio } from './audio.js';
import { drawApp } from './render.js';
import {
  createRun, startRealm, updateRealm, draftOptions, applyRelic,
  shopOptions, buyUpgrade, upgradeCost, advanceRun,
} from './engine.js';
import { MODES, DIFFICULTIES, relicById } from './data.js';
import { dailySeed } from './rng.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = new Input(canvas);
const audio = new LanternAudio();

const params = new URLSearchParams(window.location.search);
const seedParam = params.get('seed');
const shotParam = params.get('shot');

function loadBest() {
  try {
    return JSON.parse(window.localStorage.getItem('lanterndeep-best') || '{}');
  } catch {
    return {};
  }
}
function saveBest(best) {
  try {
    window.localStorage.setItem('lanterndeep-best', JSON.stringify(best));
  } catch { /* private mode etc. */ }
}

const app = {
  screen: 'title',
  run: null,
  titleRealm: null,
  selectedMode: 'campaign',
  difficultyIdx: 1,
  draft: null,
  shop: null,
  paused: false,
  help: false,
  muted: false,
  runOver: false,
  best: loadBest(),
  hitRects: [],
  mouse: input.mouse,
  relicNames: [],
  seed: seedParam ?? String(Math.floor(Math.random() * 1000000000)),
  shot: shotParam,
};

function refreshRelicNames() {
  app.relicNames = app.run
    ? app.run.relics.map((id) => relicById(id)?.name).filter(Boolean)
    : [];
}

// Decorative title backdrop: a real generated realm, posed.
{
  const titleRun = createRun({ mode: 'campaign', difficulty: 'lantern', seed: app.seed });
  titleRun.realmIndex = 5;
  startRealm(titleRun);
  const at = Math.floor(titleRun.realm.solution.length * 0.4);
  const cell = titleRun.realm.solution[at];
  titleRun.realm.player.cx = cell.x;
  titleRun.realm.player.cy = cell.y;
  titleRun.realm.player.px = cell.x + 0.5;
  titleRun.realm.player.py = cell.y + 0.5;
  app.titleRealm = titleRun.realm;
  app.titleRun = titleRun;
}

function startRun() {
  const seed = app.selectedMode === 'daily' && !seedParam ? dailySeed() : app.seed;
  app.run = createRun({
    mode: app.selectedMode,
    difficulty: DIFFICULTIES[app.difficultyIdx].id,
    seed,
  });
  app.runOver = false;
  app.paused = false;
  app.help = false;
  startRealm(app.run);
  refreshRelicNames();
  app.screen = 'play';
  audio.ensure();
  audio.startAmbient(app.run.realmIndex);
}

function recordBest() {
  const run = app.run;
  if (!run || !run.lastResult) return;
  const entry = {
    score: run.score,
    time: Math.round(run.totalTime),
    grade: run.lastResult.grade,
    realms: run.realmsCleared,
  };
  const previous = app.best[run.mode];
  if (!previous || entry.score > previous.score) {
    app.best[run.mode] = entry;
    saveBest(app.best);
  }
}

function afterRealmWon() {
  // results -> (draft -> shop -> next realm) or run end
  const outcome = advanceRun(app.run);
  if (outcome === 'next') {
    app.draft = draftOptions(app.run, 3);
    app.screen = 'draft';
  } else {
    app.runOver = true;
    recordBest();
    audio.stopAmbient();
    app.screen = 'results';
  }
}

function chooseDraft(index) {
  const relic = app.draft?.[index];
  if (!relic) return;
  applyRelic(app.run, relic);
  audio.relic();
  refreshRelicNames();
  app.shop = shopOptions(app.run).map((upgrade) => ({
    upgrade,
    cost: upgradeCost(app.run, upgrade),
    bought: false,
  }));
  app.screen = 'shop';
}

function buyFromShop(index) {
  const entry = app.shop?.[index];
  if (!entry || entry.bought) return;
  const result = buyUpgrade(app.run, entry.upgrade);
  if (result.ok) {
    entry.bought = true;
    audio.buy();
    app.run.message = `Bought ${entry.upgrade.name}.`;
    app.run.messageTimer = 3;
    // Refresh costs (ember-sun free purchase etc.).
    for (const e of app.shop) if (!e.bought) e.cost = upgradeCost(app.run, e.upgrade);
  } else {
    audio.locked();
    app.run.message = result.reason;
    app.run.messageTimer = 3;
  }
}

function descendFromShop() {
  audio.click();
  startRealm(app.run);
  refreshRelicNames();
  app.screen = 'play';
  audio.startAmbient(app.run.realmIndex);
}

function handleAction(id) {
  audio.ensure();
  if (id === 'to-modes') { audio.click(); app.screen = 'modes'; }
  else if (id === 'to-help') { audio.click(); app.help = true; }
  else if (id === 'to-title') { audio.click(); app.screen = 'title'; app.help = false; }
  else if (id === 'again') { audio.click(); app.screen = 'modes'; }
  else if (id === 'start-run') { audio.click(); startRun(); }
  else if (id === 'difficulty') {
    audio.click();
    app.difficultyIdx = (app.difficultyIdx + 1) % DIFFICULTIES.length;
  } else if (id.startsWith('mode:')) {
    audio.click();
    app.selectedMode = id.slice(5);
  } else if (id.startsWith('draft:')) {
    chooseDraft(Number(id.slice(6)));
  } else if (id.startsWith('shop:')) {
    buyFromShop(Number(id.slice(5)));
  } else if (id === 'shop-done') {
    descendFromShop();
  } else if (id === 'results-next') {
    audio.click();
    afterRealmWon();
  }
}

function handleKeys() {
  if (input.wasPressed('mute')) {
    app.muted = audio.toggleMute();
  }
  if (input.wasPressed('help')) {
    app.help = !app.help;
    audio.click();
  }
  if (app.screen === 'title') {
    if (input.wasPressed('confirm') || input.wasPressed('dash')) handleAction('to-modes');
  } else if (app.screen === 'modes') {
    for (let i = 0; i < 4; i++) {
      if (input.wasPressed(`choice${i + 1}`)) app.selectedMode = MODES[i].id;
    }
    if (input.wasPressed('confirm')) startRun();
    if (input.wasPressed('pause')) app.screen = 'title';
  } else if (app.screen === 'play') {
    if (input.wasPressed('pause')) {
      if (app.help) app.help = false;
      else app.paused = !app.paused;
      audio.click();
    }
  } else if (app.screen === 'draft') {
    for (let i = 0; i < 3; i++) {
      if (input.wasPressed(`choice${i + 1}`)) chooseDraft(i);
    }
  } else if (app.screen === 'shop') {
    for (let i = 0; i < 4; i++) {
      if (input.wasPressed(`choice${i + 1}`)) buyFromShop(i);
    }
    if (input.wasPressed('confirm')) descendFromShop();
  } else if (app.screen === 'results') {
    if (input.wasPressed('confirm') || input.wasPressed('dash')) {
      if (app.runOver) app.screen = 'modes';
      else afterRealmWon();
    }
  }
}

function handleClick() {
  const click = input.consumeClick();
  if (!click) return;
  audio.ensure();
  if (app.help) { app.help = false; return; }
  for (const rect of app.hitRects) {
    if (pointInRect(click.x, click.y, rect)) {
      handleAction(rect.id);
      return;
    }
  }
  if (app.screen === 'title') handleAction('to-modes');
}

let lastRealmFinished = false;
function stepSimulation(dt) {
  if (app.screen !== 'play' || app.paused || app.help || !app.run) return;
  updateRealm(app.run, dt, input.axis());
  for (const event of app.run.events.splice(0)) audio.playEvent(event);
  const finished = app.run.realm.finished;
  if (finished && !lastRealmFinished) {
    if (app.run.lastResult?.won) {
      const isFinalRealm = app.run.mode === 'timetrial'
        || (app.run.mode === 'campaign' && app.run.realmIndex >= 8)
        || (app.run.mode === 'daily' && app.run.realmIndex >= 2);
      if (isFinalRealm) {
        advanceRun(app.run);
        app.runOver = true;
        recordBest();
        audio.stopAmbient();
      } else {
        app.runOver = false;
      }
      app.screen = 'results';
    } else {
      app.runOver = true;
      recordBest();
      audio.stopAmbient();
      app.screen = 'results';
    }
  }
  lastRealmFinished = finished;
}

// Screenshot staging (deterministic; no simulation runs).
let shotStaged = false;
if (shotParam) {
  shotStaged = stageShot(app, shotParam, seedParam ?? '7');
  refreshRelicNames();
}

window.__game = app;
window.__shotReady = false;

const STEP = 1 / 120;
let accumulator = 0;
let lastTimestamp = performance.now();
let firstFrame = true;

function frame(now) {
  const elapsed = Math.min(0.1, (now - lastTimestamp) / 1000);
  lastTimestamp = now;
  handleKeys();
  handleClick();
  if (!shotStaged) {
    accumulator += elapsed;
    let guard = 0;
    while (accumulator >= STEP && guard < 24) {
      stepSimulation(STEP);
      accumulator -= STEP;
      guard++;
    }
    if (guard >= 24) accumulator = 0;
  }
  drawApp(ctx, app, now / 1000);
  input.endFrame();
  if (firstFrame) {
    firstFrame = false;
    if (shotStaged) window.__shotReady = true;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
