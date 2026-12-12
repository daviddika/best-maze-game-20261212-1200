// Lanterndeep simulation: movement, guardians, traps, collectibles,
// keys and doors, lantern oil, scoring, drafts and the boss gate.

import { Rng, clamp } from './rng.js';
import {
  DIRS, generateMaze, distanceField, solvePath, farthestCell, deadEnds,
  neighbors, hasWall, hasLineOfSight, idx,
} from './maze.js';
import {
  REALMS, MODES, DIFFICULTIES, RELICS, UPGRADES, INSCRIPTIONS,
  guardianKind, realmByIndex, GRADE_BANDS, ACHIEVEMENTS,
} from './data.js';

export function formatTime(seconds) {
  const s = Math.max(0, seconds);
  const m = Math.floor(s / 60);
  const rest = s - m * 60;
  return `${String(m).padStart(2, '0')}:${rest.toFixed(1).padStart(4, '0')}`;
}

export function modeById(id) { return MODES.find((m) => m.id === id) || MODES[0]; }
export function difficultyById(id) { return DIFFICULTIES.find((d) => d.id === id) || DIFFICULTIES[1]; }

export function computeStats(state) {
  const has = (id) => state.relics.includes(id);
  const up = (id) => state.upgrades[id] || 0;
  const stats = {
    radius: 4.6, speed: 5.1, explore: 2, oilMax: 100, oilDrainMul: 1,
    guardianSight: 0, guardianSpeedMul: 1, dashCooldown: 1.15,
    emberBonusEvery: 0, scoreMul: state.difficulty.scoreMul,
    trapGrace: up('trap-kit') * 2 + (has('wax-seal') ? 1 : 0),
    hitGrace: up('stone-skin') > 0 ? 1 : 0,
    shopMul: has('deep-pockets') ? 0.75 : 1,
    sigilsNeeded: has('gatekeepers-mercy') ? 2 : 3,
    parMul: up('par-runner') ? 0.9 : 1,
  };
  if (has('wick-of-dawn')) stats.radius *= 1.12;
  if (has('storm-lantern')) { stats.radius *= 1.25; stats.oilDrainMul *= 0.85; }
  if (has('sun-shard')) stats.radius = 99;
  if (has('lantern-of-first-light')) { stats.radius *= 1.4; stats.speed *= 1.1; }
  if (has('quickwick')) stats.speed *= 1.08;
  if (has('winds-of-the-choir')) stats.speed *= 1.18;
  if (has('glass-eye')) stats.explore += 1;
  if (has('moth-cloak')) stats.guardianSight -= 1;
  if (has('second-flint')) stats.dashCooldown *= 0.65;
  if (has('ember-purse')) stats.emberBonusEvery = 5;
  if (has('ninefold-sigil')) stats.scoreMul *= 1.25;
  if (has('golden-thread')) stats.thread = true;
  if (has('copper-compass') || up('compass-rose')) stats.compass = true;
  if (has('crown-of-maps') || up('deep-map')) stats.revealAll = true;
  if (has('iron-shod-boots')) stats.spikeProof = true;
  if (has('mire-waders')) stats.mireProof = true;
  if (has('bell-muffler')) stats.bellProof = true;
  if (has('undying-flame')) stats.oilFloor = 20;
  stats.oilMax += up('oil-tank') * 25;
  stats.radius *= 1 + up('bright-wick') * 0.06;
  stats.speed *= 1 + up('swift-boots') * 0.04 + up('golden-boots') * 0.08;
  stats.dashCooldown *= Math.pow(0.8, up('dash-coil'));
  stats.guardianSight -= up('quiet-soles');
  stats.guardianSpeedMul *= Math.pow(0.9, up('guardian-lure'));
  stats.oilDrainMul *= Math.pow(0.88, up('lantern-cage'));
  stats.explore += up('wide-eyes');
  if (up('ember-sack') && !stats.emberBonusEvery) stats.emberBonusEvery = 4;
  if (up('lucky-ember')) stats.scoreMul *= 1.1;
  if (up('golden-boots')) stats.scoreMul *= 1.05;
  return stats;
}

export function createRun({ mode = 'campaign', difficulty = 'lantern', seed = 1 } = {}) {
  const diff = difficultyById(difficulty);
  const state = {
    mode, modeDef: modeById(mode), difficulty: diff, seed: String(seed),
    rng: new Rng(`run:${seed}:${mode}`),
    realmIndex: 0, depth: 0, realmsCleared: 0,
    health: diff.health, maxHealth: diff.health,
    embers: 0, emberPickups: 0, keys: 0, sigils: 0,
    relics: [], upgrades: {}, score: 0,
    totalTime: 0, totalMoves: 0, totalDamage: 0,
    revives: 0, freeShopUsed: false,
    over: false, victory: false, lastResult: null, achievements: [],
    realm: null, events: [], message: '', messageTimer: 0,
    inscription: '', startedAtRealm: 0,
  };
  return state;
}

function realmSpecFor(state) {
  if (state.mode === 'timetrial') return { ...REALMS[5], name: 'Time Trial: The Umbral Market', width: 29, height: 19 };
  if (state.mode === 'endless') {
    const base = REALMS[state.depth % REALMS.length];
    const cycle = Math.floor(state.depth / REALMS.length);
    return {
      ...base,
      name: `${base.name} +${cycle + 1}`,
      width: Math.min(37, base.width + cycle * 2),
      height: Math.min(23, base.height + cycle),
      guardians: base.guardians + cycle,
      traps: base.traps + cycle * 2,
      fog: base.fog ? Math.max(3.6, base.fog - cycle * 0.2) : (cycle > 0 ? 5 : 0),
      darkness: Math.min(0.85, base.darkness + cycle * 0.04),
    };
  }
  if (state.mode === 'daily') return REALMS[[1, 4, 7][Math.min(2, state.realmIndex)]];
  return realmByIndex(state.realmIndex);
}

function pickCells(rng, candidates, count, taken) {
  const out = [];
  for (const cell of rng.shuffle(candidates)) {
    const key = `${cell.x},${cell.y}`;
    if (taken.has(key)) continue;
    taken.add(key);
    out.push(cell);
    if (out.length >= count) break;
  }
  return out;
}

export function startRealm(state) {
  const spec = realmSpecFor(state);
  const stats = computeStats(state);
  const seedLabel = `${state.seed}:${state.mode}:realm:${state.realmIndex}:depth:${state.depth}`;
  const rng = new Rng(seedLabel);
  const maze = generateMaze({
    width: spec.width, height: spec.height, algorithm: spec.algorithm,
    braid: spec.braid, rooms: spec.rooms, seed: seedLabel,
  });
  const start = { x: 0, y: maze.height - 1 };
  const far = farthestCell(maze, start.x, start.y);
  const exit = { x: far.x, y: far.y };
  const solution = solvePath(maze, start.x, start.y, exit.x, exit.y) || [start, exit];
  const taken = new Set([`${start.x},${start.y}`, `${exit.x},${exit.y}`]);

  // Locked doors sit on the solution path; each key is placed in the
  // region reachable before its door (earlier doors assumed open).
  const doors = [];
  const keyItems = [];
  const doorCount = spec.keys;
  for (let i = 0; i < doorCount; i++) {
    const at = Math.floor(solution.length * (0.38 + 0.2 * i));
    const cell = solution[Math.min(solution.length - 2, Math.max(2, at))];
    if (taken.has(`${cell.x},${cell.y}`)) continue;
    taken.add(`${cell.x},${cell.y}`);
    doors.push({ x: cell.x, y: cell.y, open: false, id: i });
  }
  doors.forEach((door, i) => {
    const blocked = new Set(doors.slice(i).map((d) => idx(maze, d.x, d.y)));
    const dist = distanceField(maze, start.x, start.y, blocked);
    const candidates = [];
    for (let y = 0; y < maze.height; y++) {
      for (let x = 0; x < maze.width; x++) {
        const d = dist[idx(maze, x, y)];
        if (d >= 4 && !taken.has(`${x},${y}`)) candidates.push({ x, y, d });
      }
    }
    candidates.sort((a, b) => b.d - a.d);
    const pool = candidates.slice(0, Math.max(6, candidates.length >> 2));
    const chosen = pickCells(rng, pool, 1, taken)[0];
    if (chosen) keyItems.push({ kind: 'key', x: chosen.x, y: chosen.y, taken: false });
  });

  const distFromStart = distanceField(maze, start.x, start.y);
  const allCells = [];
  for (let y = 0; y < maze.height; y++) {
    for (let x = 0; x < maze.width; x++) {
      if (distFromStart[idx(maze, x, y)] >= 3) allCells.push({ x, y, d: distFromStart[idx(maze, x, y)] });
    }
  }
  const ends = deadEnds(maze).filter((c) => distFromStart[idx(maze, c.x, c.y)] >= 5);

  const isBoss = (state.mode === 'campaign' && state.realmIndex === 8);
  const sigilItems = [];
  if (isBoss) {
    const sorted = ends.slice().sort((a, b) => distFromStart[idx(maze, b.x, b.y)] - distFromStart[idx(maze, a.x, a.y)]);
    for (const cell of pickCells(rng, sorted.slice(0, 14), 3, taken)) {
      sigilItems.push({ kind: 'sigil', x: cell.x, y: cell.y, taken: false });
    }
    while (sigilItems.length < 3) {
      const extra = pickCells(rng, allCells, 1, taken)[0];
      if (!extra) break;
      sigilItems.push({ kind: 'sigil', x: extra.x, y: extra.y, taken: false });
    }
  }

  const trapKinds = ['spikes', 'mire', 'rift', 'alarm', 'snuff'];
  const traps = pickCells(rng, allCells.filter((c) => c.d >= 5), spec.traps, taken)
    .map((c, i) => ({ kind: trapKinds[i % trapKinds.length], x: c.x, y: c.y, armed: true, seen: false }));

  const collectibles = [...keyItems, ...sigilItems];
  const emberCells = pickCells(rng, allCells, spec.embers, taken);
  for (const c of emberCells) collectibles.push({ kind: 'ember', x: c.x, y: c.y, taken: false, bob: rng.float(0, 6.28) });
  const specials = [
    ...pickCells(rng, ends.length ? ends : allCells, 2, taken).map((c) => ({ kind: 'heart', ...c })),
    ...pickCells(rng, allCells, 2, taken).map((c) => ({ kind: 'hourglass', ...c })),
    ...pickCells(rng, ends.length ? ends : allCells, 2, taken).map((c) => ({ kind: 'shard', ...c })),
    ...pickCells(rng, allCells, 3, taken).map((c) => ({ kind: 'oil', ...c })),
  ];
  for (const s of specials) collectibles.push({ ...s, taken: false, bob: rng.float(0, 6.28) });

  const guardians = [];
  const spawnPool = allCells.filter((c) => c.d >= 9);
  const spawns = pickCells(rng, spawnPool.length ? spawnPool : allCells, spec.guardians, new Set());
  spawns.forEach((cell, i) => {
    const kindId = spec.guardianKinds[i % spec.guardianKinds.length];
    const kind = guardianKind(kindId);
    guardians.push({
      kind: kindId, name: kind.name, color: kind.color, glyph: kind.glyph,
      cx: cell.x, cy: cell.y, px: cell.x + 0.5, py: cell.y + 0.5,
      tx: null, ty: null, lastX: cell.x, lastY: cell.y,
      speed: kind.speed * state.difficulty.guardianSpeed * stats.guardianSpeedMul,
      sight: Math.max(2, kind.sight + stats.guardianSight),
      damage: kind.damage, behavior: kind.behavior,
      state: 'patrol', alert: 0, stun: 0, think: rng.float(0, 0.4),
      phase: rng.float(0, 6.28),
    });
  });

  state.keys = (state.relics.includes('gilded-keyring') ? 1 : 0) + (state.upgrades['spare-key'] ? 1 : 0);
  if (state.upgrades['spare-key']) delete state.upgrades['spare-key'];
  state.sigils = 0;
  const realm = {
    spec, maze, start, exit, solution, doors, traps, collectibles, guardians,
    explored: new Uint8Array(maze.width * maze.height),
    time: state.upgrades['hourglass-charm'] ? -15 : 0,
    moves: 0, damageTaken: 0, embersFound: 0, keysFound: 0,
    oil: stats.oilMax, exitSeen: !!stats.compass, thread: !!stats.thread,
    trapGrace: stats.trapGrace, hitGrace: stats.hitGrace,
    isBoss, sigilsNeeded: isBoss ? stats.sigilsNeeded : 0,
    timeLimit: state.mode === 'timetrial' ? state.modeDef.timeLimit : 0,
    finished: false, rng,
    player: {
      cx: start.x, cy: start.y, px: start.x + 0.5, py: start.y + 0.5,
      tx: null, ty: null, facing: { x: 1, y: 0 }, invuln: 0,
      dashCd: 0, dashTimer: 0, stepPhase: 0, slowed: false,
    },
  };
  state.realm = realm;
  state.inscription = rng.pick(INSCRIPTIONS);
  state.message = spec.flavor;
  state.messageTimer = 5;
  if (stats.revealAll) realm.explored.fill(1);
  if (state.upgrades['map-fragment']) {
    revealArea(state, exit.x, exit.y, 5);
    realm.exitSeen = true;
    delete state.upgrades['map-fragment'];
  }
  revealAroundPlayer(state);
  return realm;
}

export function revealArea(state, cx, cy, radius) {
  const realm = state.realm;
  if (!realm) return;
  for (let y = Math.max(0, cy - radius); y <= Math.min(realm.maze.height - 1, cy + radius); y++) {
    for (let x = Math.max(0, cx - radius); x <= Math.min(realm.maze.width - 1, cx + radius); x++) {
      if (Math.hypot(x - cx, y - cy) <= radius + 0.4) realm.explored[idx(realm.maze, x, y)] = 1;
    }
  }
}

export function revealAroundPlayer(state) {
  const realm = state.realm;
  const stats = computeStats(state);
  revealArea(state, realm.player.cx, realm.player.cy, stats.explore);
  if (Math.hypot(realm.exit.x - realm.player.cx, realm.exit.y - realm.player.cy) <= stats.explore + 1) {
    realm.exitSeen = true;
  }
}

function emit(state, type, data = {}) {
  state.events.push({ type, ...data });
}

export function unlockAchievement(state, id) {
  if (state.achievements.includes(id)) return false;
  const def = ACHIEVEMENTS.find((a) => a.id === id);
  if (!def) return false;
  state.achievements.push(id);
  emit(state, 'achievement', { name: def.name });
  say(state, `Achievement: ${def.name} — ${def.detail}`, 4);
  return true;
}
function say(state, text, seconds = 3.2) {
  state.message = text;
  state.messageTimer = seconds;
}

export function doorAt(realm, x, y) {
  return realm.doors.find((d) => d.x === x && d.y === y && !d.open) || null;
}

function tryStep(state, dx, dy) {
  const realm = state.realm;
  const p = realm.player;
  const dir = DIRS.find((d) => d.dx === dx && d.dy === dy);
  if (!dir) return false;
  p.facing = { x: dx, y: dy };
  if (hasWall(realm.maze, p.cx, p.cy, dir)) {
    emit(state, 'bump');
    return false;
  }
  const nx = p.cx + dx;
  const ny = p.cy + dy;
  const door = doorAt(realm, nx, ny);
  if (door) {
    if (state.keys > 0) {
      state.keys--;
      door.open = true;
      emit(state, 'door', { x: nx, y: ny });
      say(state, 'The brass key turns. The door sighs open.');
    } else {
      emit(state, 'locked', { x: nx, y: ny });
      say(state, 'Locked. A brass key would persuade it.');
      return false;
    }
  }
  p.tx = nx; p.ty = ny;
  realm.moves++;
  state.totalMoves++;
  return true;
}

export function damagePlayer(state, amount, source = 'guardian') {
  const realm = state.realm;
  const p = realm.player;
  if (state.over || p.invuln > 0) return false;
  if (realm.hitGrace > 0) {
    realm.hitGrace--;
    p.invuln = 1.2;
    emit(state, 'shield');
    say(state, 'Stone skin turns the blow aside.');
    return false;
  }
  let dealt = amount;
  if (state.relics.includes('heart-of-nine')) dealt = Math.max(1, Math.floor(amount / 2));
  state.health -= dealt;
  realm.damageTaken += dealt;
  state.totalDamage += dealt;
  p.invuln = state.relics.includes('thornmail') ? 2.4 : 1.2;
  emit(state, 'hurt', { source, amount: dealt });
  if (state.relics.includes('frost-ward')) realm.oil = Math.min(computeStats(state).oilMax, realm.oil + 6);
  if (state.health <= 0) {
    const canRevive = state.revives > 0 || state.relics.includes('phoenix-down');
    if (canRevive && !state.usedRevive) {
      state.usedRevive = true;
      state.health = 1;
      p.invuln = 3;
      emit(state, 'revive');
      say(state, 'The flame refuses to go out. One heart remains.', 4);
      return true;
    }
    state.health = 0;
    state.over = true;
    state.victory = false;
    emit(state, 'lose');
  }
  return true;
}

function onEnterCell(state) {
  const realm = state.realm;
  const p = realm.player;
  revealAroundPlayer(state);
  for (const item of realm.collectibles) {
    if (item.taken || item.x !== p.cx || item.y !== p.cy) continue;
    item.taken = true;
    if (item.kind === 'ember') {
      state.emberPickups++;
      let gain = state.relics.includes('ember-sun') ? 2 : 1;
      const stats = computeStats(state);
      if (stats.emberBonusEvery && state.emberPickups % stats.emberBonusEvery === 0) gain++;
      if (state.relics.includes('ninefold-sigil') && state.emberPickups % 3 === 0) gain++;
      state.embers += gain;
      realm.embersFound += gain;
      emit(state, 'ember', { x: item.x, y: item.y, gain });
    } else if (item.kind === 'heart') {
      state.health = Math.min(state.maxHealth, state.health + 1);
      if (state.relics.includes('saints-candle')) realm.oil = computeStats(state).oilMax;
      emit(state, 'heart', { x: item.x, y: item.y });
      say(state, 'A warm heart. Yours steadies.');
    } else if (item.kind === 'hourglass') {
      const back = state.relics.includes('hourglass-pendant') ? 20 : 10;
      realm.time = Math.max(0, realm.time - back);
      emit(state, 'hourglass', { x: item.x, y: item.y });
      say(state, `The hourglass turns. ${back} seconds returned.`);
    } else if (item.kind === 'shard') {
      const r = state.relics.includes('cartographers-ink') ? 9 : 5;
      revealArea(state, realm.exit.x, realm.exit.y, r);
      revealArea(state, p.cx, p.cy, r);
      realm.exitSeen = true;
      emit(state, 'shard', { x: item.x, y: item.y });
      say(state, 'Map shard: the exit is marked on your minimap.');
    } else if (item.kind === 'oil') {
      realm.oil = Math.min(computeStats(state).oilMax, realm.oil + 35);
      emit(state, 'oil', { x: item.x, y: item.y });
      say(state, 'Oil flask. The flame stands taller.');
    } else if (item.kind === 'key') {
      state.keys++;
      realm.keysFound++;
      emit(state, 'key', { x: item.x, y: item.y });
      say(state, 'Brass key acquired.');
    } else if (item.kind === 'sigil') {
      state.sigils++;
      emit(state, 'sigil', { x: item.x, y: item.y });
      say(state, `Gate sigil ${state.sigils} of ${realm.sigilsNeeded}. The gate stirs.`, 4);
    }
  }
  for (const trap of realm.traps) {
    if (!trap.armed || trap.x !== p.cx || trap.y !== p.cy) continue;
    trap.seen = true;
    if (realm.trapGrace > 0 && trap.kind !== 'mire') {
      realm.trapGrace--;
      trap.armed = false;
      emit(state, 'disarm', { x: trap.x, y: trap.y });
      say(state, 'Your trap kit clicks. Disarmed.');
      continue;
    }
    if (trap.kind === 'spikes') {
      if (p.dashTimer > 0 || state.relics.includes('iron-shod-boots')) {
        emit(state, 'spikes-safe');
      } else {
        trap.armed = false;
        say(state, 'Spike grate! One heart lost.');
        damagePlayer(state, 1, 'spikes');
      }
    } else if (trap.kind === 'alarm') {
      trap.armed = false;
      emit(state, 'alarm', { x: trap.x, y: trap.y });
      if (state.relics.includes('bell-muffler')) {
        say(state, 'The alarm bell whispers into your muffler. Nothing hears.');
      } else {
        for (const g of realm.guardians) { g.alert = 6; g.state = 'chase'; }
        say(state, 'Alarm bell! Every guardian knows where you are.');
      }
    } else if (trap.kind === 'snuff') {
      trap.armed = false;
      realm.oil = Math.max(0, realm.oil - 18);
      emit(state, 'snuff', { x: trap.x, y: trap.y });
      say(state, 'A snuff vent breathes cold. Oil lost.');
    } else if (trap.kind === 'rift') {
      trap.armed = false;
      const dist = distanceField(realm.maze, realm.exit.x, realm.exit.y);
      const cells = [];
      for (let y = 0; y < realm.maze.height; y++) {
        for (let x = 0; x < realm.maze.width; x++) {
          if (dist[idx(realm.maze, x, y)] >= 3) cells.push({ x, y, d: dist[idx(realm.maze, x, y)] });
        }
      }
      cells.sort((a, b) => a.d - b.d);
      const pool = (state.relics.includes('rift-anchor') || state.upgrades['rift-compass'])
        ? cells.slice(0, 12) : cells.slice(Math.floor(cells.length / 3));
      const dest = realm.rng.pick(pool) || { x: realm.start.x, y: realm.start.y };
      p.cx = dest.x; p.cy = dest.y; p.px = dest.x + 0.5; p.py = dest.y + 0.5;
      p.tx = null; p.ty = null;
      revealAroundPlayer(state);
      emit(state, 'rift', { x: dest.x, y: dest.y });
      say(state, 'The rift folds the corridor. You arrive elsewhere.');
    }
  }
  if (p.cx === realm.exit.x && p.cy === realm.exit.y && !realm.finished) {
    if (realm.isBoss && state.sigils < realm.sigilsNeeded) {
      say(state, `The Ninth Gate is sealed. Sigils: ${state.sigils} of ${realm.sigilsNeeded}.`, 4);
      emit(state, 'gate-sealed');
    } else {
      finishRealm(state, true);
    }
  }
}

export function realmScore(state) {
  const realm = state.realm;
  const spec = realm.spec;
  const stats = computeStats(state);
  const parTime = spec.parTime / stats.parMul;
  const parMoves = spec.parMoves / stats.parMul;
  const timePart = clamp(1.25 - realm.time / (parTime * 1.6), 0, 1);
  const movePart = clamp(1.25 - realm.moves / (parMoves * 1.6), 0, 1);
  const emberPart = clamp(realm.embersFound / Math.max(10, spec.embers * 0.55), 0, 1);
  const damagePart = realm.damageTaken === 0 ? 1 : clamp(1 - realm.damageTaken * 0.3, 0, 1);
  const ratio = timePart * 0.32 + movePart * 0.28 + emberPart * 0.18 + damagePart * 0.22;
  const points = Math.round((400 + ratio * 1600 + realm.embersFound * 12) * stats.scoreMul);
  const band = GRADE_BANDS.find((b) => ratio >= b.min) || GRADE_BANDS[GRADE_BANDS.length - 1];
  return { ratio, points, grade: band.grade, gradeLabel: band.label, timePart, movePart, emberPart, damagePart };
}

export function finishRealm(state, won) {
  const realm = state.realm;
  if (realm.finished) return state.lastResult;
  realm.finished = true;
  const scored = realmScore(state);
  if (won) {
    state.realmsCleared++;
    state.score += scored.points;
    unlockAchievement(state, 'first-light');
    if (realm.damageTaken === 0) unlockAchievement(state, 'flawless');
    if (realm.time <= realm.spec.parTime && realm.moves <= realm.spec.parMoves) unlockAchievement(state, 'swift');
    if (state.embers >= 100) unlockAchievement(state, 'rich');
    if (exploredRatio(state) >= 0.9) unlockAchievement(state, 'cartographer');
    if (realm.isBoss && state.sigils >= 3) unlockAchievement(state, 'sigil-bearer');
    if (realm.keysFound >= 3) unlockAchievement(state, 'keymaster');
    if (state.health === 1) unlockAchievement(state, 'survivor');
    if (state.mode === 'endless' && state.depth >= 5) unlockAchievement(state, 'deep');
    if (state.upgrades['ember-interest']) {
      state.embers += Math.floor(state.embers * 0.1);
    }
    emit(state, 'win');
  }
  state.lastResult = {
    won, realmName: realm.spec.name, numeral: realm.spec.numeral,
    time: Math.max(0, realm.time), moves: realm.moves,
    embers: realm.embersFound, damage: realm.damageTaken,
    parTime: realm.spec.parTime, parMoves: realm.spec.parMoves,
    ...scored,
    totalScore: state.score, totalTime: state.totalTime,
    depth: state.depth + 1, realmsCleared: state.realmsCleared,
  };
  return state.lastResult;
}

function guardianNextCell(state, g) {
  const realm = state.realm;
  const p = realm.player;
  const options = neighbors(realm.maze, g.cx, g.cy, true)
    .filter((n) => !doorAt(realm, n.x, n.y));
  if (!options.length) return null;
  if (g.state === 'chase' || g.alert > 0) {
    const blocked = new Set(realm.doors.filter((d) => !d.open).map((d) => idx(realm.maze, d.x, d.y)));
    const path = solvePath(realm.maze, g.cx, g.cy, p.cx, p.cy, blocked);
    if (path && path.length > 1) return path[1];
  }
  const forward = options.filter((n) => !(n.x === g.lastX && n.y === g.lastY));
  return realm.rng.pick(forward.length ? forward : options);
}

function updateGuardians(state, dt) {
  const realm = state.realm;
  const p = realm.player;
  const stats = computeStats(state);
  for (const g of realm.guardians) {
    g.phase += dt * 3;
    if (g.stun > 0) { g.stun -= dt; continue; }
    if (g.alert > 0) g.alert -= dt;
    g.think -= dt;
    if (g.think <= 0) {
      g.think = 0.25;
      const dist = Math.hypot(p.px - g.px, p.py - g.py);
      const sees = dist <= g.sight && hasLineOfSight(realm.maze, g.px, g.py, p.px, p.py);
      if (sees && g.state !== 'chase') {
        g.state = 'chase';
        emit(state, 'guardian-alert', { name: g.name });
        say(state, `${g.name} has seen your light!`, 2.4);
      } else if (!sees && g.alert <= 0 && dist > g.sight + 2) {
        g.state = 'patrol';
      }
    }
    if (g.tx === null) {
      const next = guardianNextCell(state, g);
      if (next) { g.lastX = g.cx; g.lastY = g.cy; g.tx = next.x; g.ty = next.y; }
    }
    if (g.tx !== null) {
      let speed = g.speed * (g.state === 'chase' ? 1.18 : 0.72);
      if (state.relics.includes('lantern-of-first-light')
        && Math.hypot(p.px - g.px, p.py - g.py) < 3.5) speed *= 0.7;
      const tx = g.tx + 0.5; const ty = g.ty + 0.5;
      const dx = tx - g.px; const dy = ty - g.py;
      const dist = Math.hypot(dx, dy);
      const step = speed * dt;
      if (dist <= step) {
        g.px = tx; g.py = ty; g.cx = g.tx; g.cy = g.ty; g.tx = null; g.ty = null;
      } else {
        g.px += (dx / dist) * step;
        g.py += (dy / dist) * step;
      }
    }
    const contact = Math.hypot(p.px - g.px, p.py - g.py);
    if (contact < 0.55 && p.invuln <= 0) {
      if (p.dashTimer > 0 && state.relics.includes('shadow-step')) {
        // pass through
      } else if (damagePlayer(state, g.damage, g.name)) {
        say(state, `${g.name} strikes! ${state.health} heart${state.health === 1 ? '' : 's'} left.`, 3);
        if (state.relics.includes('warden-bane')) g.stun = 3;
        g.state = 'patrol';
        g.alert = 0;
      }
    }
  }
  void stats;
}

export function updateRealm(state, dt, input) {
  const realm = state.realm;
  if (!realm || realm.finished || state.over) return;
  const stats = computeStats(state);
  const p = realm.player;
  realm.time += dt;
  state.totalTime += dt;
  if (state.messageTimer > 0) state.messageTimer -= dt;
  p.invuln = Math.max(0, p.invuln - dt);
  p.dashCd = Math.max(0, p.dashCd - dt);
  p.dashTimer = Math.max(0, p.dashTimer - dt);

  const inMire = realm.traps.some((t) => t.kind === 'mire' && t.x === p.cx && t.y === p.cy);
  p.slowed = inMire;
  const sprinting = input.sprint && (input.x !== 0 || input.y !== 0 || p.tx !== null);
  let drain = realm.spec.oilDrain * stats.oilDrainMul;
  if (sprinting && !state.relics.includes('winds-of-the-choir') && !state.upgrades['sprint-lungs']) drain *= 2.1;
  if (inMire) drain *= 1.6;
  realm.oil -= drain * dt;
  const floor = stats.oilFloor || 0;
  if (realm.oil < floor) realm.oil = floor;
  if (realm.oil <= 0) {
    realm.oil = 0;
    realm.darkTimer = (realm.darkTimer || 0) + dt;
    if (realm.darkTimer > 6) {
      realm.darkTimer = 0;
      say(state, 'The lantern is empty. The dark takes a heart.', 4);
      p.invuln = 0;
      damagePlayer(state, 1, 'darkness');
    }
  }

  if (input.dash && p.dashCd <= 0) {
    p.dashCd = stats.dashCooldown;
    p.dashTimer = state.relics.includes('deep-breath') ? 0.34 : 0.2;
    emit(state, 'dash');
  }

  if (p.tx === null) {
    const dirs = [];
    if (input.x !== 0) dirs.push([input.x, 0]);
    if (input.y !== 0) dirs.push([0, input.y]);
    // Prefer the most recently pressed axis; input carries that order.
    if (input.prefer === 'y') dirs.reverse();
    for (const [dx, dy] of dirs) {
      if (tryStep(state, dx, dy)) break;
    }
  }

  if (p.tx !== null) {
    let speed = stats.speed;
    if (sprinting) speed *= 1.55;
    if (p.dashTimer > 0) speed *= 2.5;
    if (inMire && !stats.mireProof) speed *= state.upgrades['mire-grease'] ? 0.7 : 0.45;
    const tx = p.tx + 0.5; const ty = p.ty + 0.5;
    const dx = tx - p.px; const dy = ty - p.py;
    const dist = Math.hypot(dx, dy);
    const step = speed * dt;
    p.stepPhase += dt * speed * 2.2;
    if (dist <= step) {
      p.px = tx; p.py = ty; p.cx = p.tx; p.cy = p.ty; p.tx = null; p.ty = null;
      emit(state, 'step');
      onEnterCell(state);
      // Chain the next step immediately for fluid held-key movement.
      if (!realm.finished && !state.over && (input.x !== 0 || input.y !== 0)) {
        const dirs = [];
        if (input.x !== 0) dirs.push([input.x, 0]);
        if (input.y !== 0) dirs.push([0, input.y]);
        if (input.prefer === 'y') dirs.reverse();
        for (const [ddx, ddy] of dirs) if (tryStep(state, ddx, ddy)) break;
      }
    } else {
      p.px += (dx / dist) * step;
      p.py += (dy / dist) * step;
    }
  }

  // Ember magnet drift.
  if (state.relics.includes('ember-magnet')) {
    for (const item of realm.collectibles) {
      if (item.kind === 'ember' && !item.taken
        && Math.abs(item.x - p.cx) + Math.abs(item.y - p.cy) <= 2
        && !(item.x === p.cx && item.y === p.cy)) {
        item.x = p.cx; item.y = p.cy;
      }
    }
  }

  updateGuardians(state, dt);

  if (realm.timeLimit > 0 && realm.time >= realm.timeLimit && !realm.finished) {
    state.over = true;
    state.victory = false;
    finishRealm(state, false);
    emit(state, 'timeout');
  }
  if (state.over && !realm.finished) finishRealm(state, false);
}

export function draftOptions(state, count = 3) {
  const pool = RELICS.filter((r) => !state.relics.includes(r.id));
  const weights = { common: 10, rare: 5, epic: 2, legendary: 1 };
  const chosen = [];
  const rng = state.rng.fork(`draft:${state.realmIndex}:${state.depth}`);
  while (chosen.length < count && pool.length) {
    const pick = rng.pickWeighted(pool, (r) => weights[r.rarity] || 1);
    chosen.push(pick);
    pool.splice(pool.indexOf(pick), 1);
  }
  return chosen;
}

export function applyRelic(state, relic) {
  if (!relic || state.relics.includes(relic.id)) return false;
  state.relics.push(relic.id);
  if (relic.id === 'tallow-heart') { state.maxHealth += 1; state.health += 1; }
  if (relic.id === 'heart-of-the-foundry') { state.maxHealth += 2; state.health = state.maxHealth; }
  if (relic.id === 'heart-of-nine') { state.maxHealth += 3; state.health = state.maxHealth; }
  if (relic.id === 'market-token') state.embers += 15;
  if (relic.id === 'phoenix-down') state.revives += 1;
  emit(state, 'relic', { name: relic.name });
  return true;
}

export function shopOptions(state) {
  const rng = state.rng.fork(`shop:${state.realmIndex}:${state.depth}:${state.realmsCleared}`);
  return rng.sample(UPGRADES, 4);
}

export function upgradeCost(state, upgrade) {
  const stats = computeStats(state);
  if (state.relics.includes('ember-sun') && !state.freeShopUsed) return 0;
  return Math.max(1, Math.round(upgrade.cost * stats.shopMul));
}

export function buyUpgrade(state, upgrade) {
  const cost = upgradeCost(state, upgrade);
  if (state.embers < cost) return { ok: false, reason: 'Not enough embers.' };
  state.embers -= cost;
  if (cost === 0) state.freeShopUsed = true;
  state.upgrades[upgrade.id] = (state.upgrades[upgrade.id] || 0) + 1;
  if (upgrade.id === 'heart-vessel') { state.maxHealth += 1; state.health = Math.min(state.maxHealth, state.health + 1); }
  if (upgrade.id === 'field-dressing') state.health = Math.min(state.maxHealth, state.health + 2);
  if (upgrade.id === 'second-wind') state.revives += 1;
  if (upgrade.id === 'oil-flask-x3' && state.realm) state.realm.oil = computeStats(state).oilMax;
  emit(state, 'buy', { name: upgrade.name });
  return { ok: true, cost };
}

export function advanceRun(state) {
  // Returns 'next', 'victory', or 'over'.
  if (state.mode === 'timetrial') {
    state.victory = state.lastResult?.won === true;
    state.over = true;
    return state.victory ? 'victory' : 'over';
  }
  if (state.mode === 'campaign') {
    if (state.realmIndex >= 8) {
      state.victory = true;
      state.over = true;
      return 'victory';
    }
    state.realmIndex++;
    state.depth++;
    return 'next';
  }
  if (state.mode === 'daily') {
    if (state.realmIndex >= 2) {
      state.victory = true;
      state.over = true;
      return 'victory';
    }
    state.realmIndex++;
    state.depth++;
    return 'next';
  }
  state.depth++;
  state.realmIndex = state.depth % REALMS.length;
  return 'next';
}

export function exploredRatio(state) {
  const realm = state.realm;
  if (!realm) return 0;
  let seen = 0;
  for (let i = 0; i < realm.explored.length; i++) seen += realm.explored[i];
  return seen / realm.explored.length;
}
