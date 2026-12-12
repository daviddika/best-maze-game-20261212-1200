// Procedural maze generation and analysis for Lanterndeep.
// Cells store wall bitmasks: N=1, E=2, S=4, W=8.

import { Rng } from './rng.js';

export const DIRS = [
  { name: 'north', dx: 0, dy: -1, bit: 1, opposite: 4 },
  { name: 'east', dx: 1, dy: 0, bit: 2, opposite: 8 },
  { name: 'south', dx: 0, dy: 1, bit: 4, opposite: 1 },
  { name: 'west', dx: -1, dy: 0, bit: 8, opposite: 2 },
];

export function idx(maze, x, y) { return y * maze.width + x; }
export function inBounds(maze, x, y) { return x >= 0 && y >= 0 && x < maze.width && y < maze.height; }
export function hasWall(maze, x, y, dir) {
  if (!inBounds(maze, x, y)) return true;
  return (maze.walls[idx(maze, x, y)] & dir.bit) !== 0;
}
export function neighbors(maze, x, y, openOnly = true) {
  const out = [];
  for (const dir of DIRS) {
    const nx = x + dir.dx;
    const ny = y + dir.dy;
    if (!inBounds(maze, nx, ny)) continue;
    if (openOnly && hasWall(maze, x, y, dir)) continue;
    out.push({ x: nx, y: ny, dir });
  }
  return out;
}

function blankMaze(width, height, algorithm, seed) {
  return {
    width, height, algorithm, seed: String(seed),
    walls: new Uint8Array(width * height).fill(15),
    rooms: [],
  };
}

function carve(maze, x, y, dir) {
  const nx = x + dir.dx;
  const ny = y + dir.dy;
  if (!inBounds(maze, nx, ny)) return false;
  maze.walls[idx(maze, x, y)] &= ~dir.bit;
  maze.walls[idx(maze, nx, ny)] &= ~dir.opposite;
  return true;
}

function generateBacktracker(maze, rng) {
  const visited = new Uint8Array(maze.width * maze.height);
  const stack = [{ x: 0, y: 0 }];
  visited[0] = 1;
  while (stack.length) {
    const cur = stack[stack.length - 1];
    const options = DIRS.filter((d) => {
      const nx = cur.x + d.dx; const ny = cur.y + d.dy;
      return inBounds(maze, nx, ny) && !visited[idx(maze, nx, ny)];
    });
    if (!options.length) { stack.pop(); continue; }
    const dir = rng.pick(options);
    carve(maze, cur.x, cur.y, dir);
    const next = { x: cur.x + dir.dx, y: cur.y + dir.dy };
    visited[idx(maze, next.x, next.y)] = 1;
    stack.push(next);
  }
}

function generatePrim(maze, rng) {
  const inMaze = new Uint8Array(maze.width * maze.height);
  const frontier = [];
  const start = { x: rng.range(maze.width), y: rng.range(maze.height) };
  inMaze[idx(maze, start.x, start.y)] = 1;
  const addFrontier = (x, y) => {
    for (const d of DIRS) {
      const nx = x + d.dx; const ny = y + d.dy;
      if (inBounds(maze, nx, ny) && !inMaze[idx(maze, nx, ny)]) frontier.push({ x: nx, y: ny });
    }
  };
  addFrontier(start.x, start.y);
  while (frontier.length) {
    const pickAt = rng.range(frontier.length);
    const cell = frontier[pickAt];
    frontier.splice(pickAt, 1);
    if (inMaze[idx(maze, cell.x, cell.y)]) continue;
    const links = DIRS.filter((d) => {
      const nx = cell.x + d.dx; const ny = cell.y + d.dy;
      return inBounds(maze, nx, ny) && inMaze[idx(maze, nx, ny)];
    });
    if (!links.length) continue;
    carve(maze, cell.x, cell.y, rng.pick(links));
    inMaze[idx(maze, cell.x, cell.y)] = 1;
    addFrontier(cell.x, cell.y);
  }
}

function generateKruskal(maze, rng) {
  const parent = Array.from({ length: maze.width * maze.height }, (_, i) => i);
  const find = (a) => {
    let root = a;
    while (parent[root] !== root) root = parent[root];
    while (parent[a] !== root) { const next = parent[a]; parent[a] = root; a = next; }
    return root;
  };
  const edges = [];
  for (let y = 0; y < maze.height; y++) {
    for (let x = 0; x < maze.width; x++) {
      if (x + 1 < maze.width) edges.push({ x, y, dir: DIRS[1] });
      if (y + 1 < maze.height) edges.push({ x, y, dir: DIRS[2] });
    }
  }
  for (const edge of rng.shuffle(edges)) {
    const a = idx(maze, edge.x, edge.y);
    const b = idx(maze, edge.x + edge.dir.dx, edge.y + edge.dir.dy);
    if (find(a) !== find(b)) {
      parent[find(a)] = find(b);
      carve(maze, edge.x, edge.y, edge.dir);
    }
  }
}

function generateWilson(maze, rng) {
  const inMaze = new Uint8Array(maze.width * maze.height);
  inMaze[idx(maze, rng.range(maze.width), rng.range(maze.height))] = 1;
  let remaining = maze.width * maze.height - 1;
  while (remaining > 0) {
    let start = null;
    for (let tries = 0; tries < 200 && !start; tries++) {
      const x = rng.range(maze.width); const y = rng.range(maze.height);
      if (!inMaze[idx(maze, x, y)]) start = { x, y };
    }
    if (!start) {
      outer: for (let y = 0; y < maze.height; y++) {
        for (let x = 0; x < maze.width; x++) {
          if (!inMaze[idx(maze, x, y)]) { start = { x, y }; break outer; }
        }
      }
    }
    if (!start) break;
    // Loop-erased random walk.
    const path = [start];
    const positionInPath = new Map([[idx(maze, start.x, start.y), 0]]);
    let cur = start;
    while (!inMaze[idx(maze, cur.x, cur.y)]) {
      const options = DIRS.filter((d) => inBounds(maze, cur.x + d.dx, cur.y + d.dy));
      const dir = rng.pick(options);
      const next = { x: cur.x + dir.dx, y: cur.y + dir.dy };
      const key = idx(maze, next.x, next.y);
      if (positionInPath.has(key)) {
        const cut = positionInPath.get(key);
        for (let i = cut + 1; i < path.length; i++) positionInPath.delete(idx(maze, path[i].x, path[i].y));
        path.length = cut + 1;
      } else if (!inMaze[key]) {
        positionInPath.set(key, path.length);
        path.push(next);
      }
      cur = next;
      if (inMaze[key]) path.push(next);
    }
    for (let i = 0; i < path.length - 1; i++) {
      const a = path[i]; const b = path[i + 1];
      const dir = DIRS.find((d) => a.x + d.dx === b.x && a.y + d.dy === b.y);
      if (dir) carve(maze, a.x, a.y, dir);
      if (!inMaze[idx(maze, a.x, a.y)]) { inMaze[idx(maze, a.x, a.y)] = 1; remaining--; }
    }
  }
}

export function braidMaze(maze, rng, amount) {
  // Remove walls at dead ends to create loops; amount is 0..1.
  if (amount <= 0) return 0;
  let removed = 0;
  const deadEnds = [];
  for (let y = 0; y < maze.height; y++) {
    for (let x = 0; x < maze.width; x++) {
      const open = neighbors(maze, x, y, true).length;
      if (open === 1) deadEnds.push({ x, y });
    }
  }
  for (const cell of rng.shuffle(deadEnds)) {
    if (!rng.chance(amount)) continue;
    const closed = DIRS.filter((d) => {
      const nx = cell.x + d.dx; const ny = cell.y + d.dy;
      return inBounds(maze, nx, ny) && hasWall(maze, cell.x, cell.y, d);
    });
    if (closed.length && carve(maze, cell.x, cell.y, rng.pick(closed))) removed++;
  }
  return removed;
}

export function carveRooms(maze, rng, roomCount) {
  const rooms = [];
  for (let i = 0; i < roomCount; i++) {
    const rw = rng.int(2, 4);
    const rh = rng.int(2, 3);
    const rx = rng.int(1, Math.max(1, maze.width - rw - 1));
    const ry = rng.int(1, Math.max(1, maze.height - rh - 1));
    for (let y = ry; y < ry + rh; y++) {
      for (let x = rx; x < rx + rw; x++) {
        if (x + 1 < rx + rw) carve(maze, x, y, DIRS[1]);
        if (y + 1 < ry + rh) carve(maze, x, y, DIRS[2]);
      }
    }
    rooms.push({ x: rx, y: ry, w: rw, h: rh, cx: rx + (rw >> 1), cy: ry + (rh >> 1) });
  }
  maze.rooms = rooms;
  return rooms;
}

export function generateMaze({ width, height, algorithm = 'backtracker', braid = 0.12, rooms = 2, seed = 1 }) {
  const rng = new Rng(seed);
  const maze = blankMaze(width, height, algorithm, seed);
  if (algorithm === 'prim') generatePrim(maze, rng);
  else if (algorithm === 'kruskal') generateKruskal(maze, rng);
  else if (algorithm === 'wilson') generateWilson(maze, rng);
  else generateBacktracker(maze, rng);
  carveRooms(maze, rng.fork('rooms'), rooms);
  braidMaze(maze, rng.fork('braid'), braid);
  return maze;
}

export function distanceField(maze, sx, sy, blocked = null) {
  const dist = new Int32Array(maze.width * maze.height).fill(-1);
  const queue = [{ x: sx, y: sy }];
  dist[idx(maze, sx, sy)] = 0;
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    for (const n of neighbors(maze, cur.x, cur.y, true)) {
      const key = idx(maze, n.x, n.y);
      if (dist[key] !== -1) continue;
      if (blocked && blocked.has(key)) continue;
      dist[key] = dist[idx(maze, cur.x, cur.y)] + 1;
      queue.push(n);
    }
  }
  return dist;
}

export function solvePath(maze, sx, sy, tx, ty, blocked = null) {
  if (sx === tx && sy === ty) return [{ x: sx, y: sy }];
  const prev = new Map();
  const seen = new Set([idx(maze, sx, sy)]);
  const queue = [{ x: sx, y: sy }];
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    for (const n of neighbors(maze, cur.x, cur.y, true)) {
      const key = idx(maze, n.x, n.y);
      if (seen.has(key)) continue;
      if (blocked && blocked.has(key) && !(n.x === tx && n.y === ty)) continue;
      seen.add(key);
      prev.set(key, cur);
      if (n.x === tx && n.y === ty) {
        const path = [{ x: tx, y: ty }];
        let at = cur;
        while (!(at.x === sx && at.y === sy)) {
          path.push({ x: at.x, y: at.y });
          at = prev.get(idx(maze, at.x, at.y));
        }
        path.push({ x: sx, y: sy });
        return path.reverse();
      }
      queue.push(n);
    }
  }
  return null;
}

export function farthestCell(maze, sx, sy) {
  const dist = distanceField(maze, sx, sy);
  let best = { x: sx, y: sy, dist: 0 };
  for (let y = 0; y < maze.height; y++) {
    for (let x = 0; x < maze.width; x++) {
      const d = dist[idx(maze, x, y)];
      if (d > best.dist) best = { x, y, dist: d };
    }
  }
  return best;
}

export function deadEnds(maze) {
  const out = [];
  for (let y = 0; y < maze.height; y++) {
    for (let x = 0; x < maze.width; x++) {
      if (neighbors(maze, x, y, true).length === 1) out.push({ x, y });
    }
  }
  return out;
}

export function hasLineOfSight(maze, ax, ay, bx, by) {
  if (Math.floor(ax) === Math.floor(bx) && Math.floor(ay) === Math.floor(by)) return true;
  // Sample along the segment; blocked if crossing a wall edge midpoint region.
  const steps = Math.max(8, Math.ceil(Math.hypot(bx - ax, by - ay) * 6));
  let px = ax; let py = ay;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const x = ax + (bx - ax) * t;
    const y = ay + (by - ay) * t;
    const cellX = Math.floor(px); const cellY = Math.floor(py);
    const nextX = Math.floor(x); const nextY = Math.floor(y);
    if (nextX !== cellX || nextY !== cellY) {
      const dx = Math.sign(nextX - cellX);
      const dy = Math.sign(nextY - cellY);
      if (dx !== 0 && dy === 0) {
        const dir = dx > 0 ? DIRS[1] : DIRS[3];
        if (hasWall(maze, cellX, cellY, dir)) return false;
      } else if (dy !== 0 && dx === 0) {
        const dir = dy > 0 ? DIRS[2] : DIRS[0];
        if (hasWall(maze, cellX, cellY, dir)) return false;
      } else if (dx !== 0 && dy !== 0) {
        const dirX = dx > 0 ? DIRS[1] : DIRS[3];
        const dirY = dy > 0 ? DIRS[2] : DIRS[0];
        if (hasWall(maze, cellX, cellY, dirX) && hasWall(maze, cellX, cellY, dirY)) return false;
      }
    }
    px = x; py = y;
  }
  return true;
}

export function mazeSignature(maze) {
  let hash = 2166136261;
  for (let i = 0; i < maze.walls.length; i++) {
    hash ^= maze.walls[i] + i;
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}
