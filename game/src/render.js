// Canvas rendering for Lanterndeep: textured maze realms, lantern
// glow, fog of war, minimap, HUD, and every menu/overlay screen.
// All art is drawn in code; there are no image assets.

import { REALMS, MODES, DIFFICULTIES, RARITY_COLORS, TUTORIAL_LINES, SHOPKEEPER_LINES, bearerTitle } from './data.js';
import { formatTime, computeStats, exploredRatio } from './engine.js';
import { DIRS, idx } from './maze.js';

export const LAYOUT = {
  top: { x: 0, y: 0, w: 1280, h: 72 },
  maze: { x: 16, y: 84, w: 880, h: 548 },
  side: { x: 912, y: 84, w: 352, h: 548 },
  bottom: { x: 16, y: 644, w: 1248, h: 60 },
};

const INK = '#f2e7c9';
const MUTED = '#b8a888';
const PANEL = 'rgba(16,11,26,0.88)';
const PANEL_EDGE = 'rgba(255,190,100,0.35)';

function rr(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, fill = PANEL) {
  rr(ctx, x, y, w, h, 12);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function text(ctx, value, x, y, { size = 16, color = INK, align = 'left', weight = 'normal', font = 'Georgia, serif', alpha = 1 } = {}) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(String(value), x, y);
  ctx.restore();
}

function wrap(ctx, value, x, y, maxWidth, lineHeight, options = {}) {
  const words = String(value).split(/\s+/);
  const lines = [];
  let line = '';
  ctx.save();
  ctx.font = `${options.weight || 'normal'} ${options.size || 15}px ${options.font || 'Georgia, serif'}`;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = trial;
  }
  if (line) lines.push(line);
  ctx.restore();
  lines.forEach((l, i) => text(ctx, l, x, y + i * lineHeight, options));
  return lines.length;
}

function hash2(x, y, salt = 0) {
  let h = Math.imul(x + 1, 374761393) ^ Math.imul(y + 1, 668265263) ^ Math.imul(salt + 7, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function cellSize(realm) {
  const { maze } = LAYOUT;
  return Math.min(maze.w / realm.maze.width, maze.h / realm.maze.height);
}
export function mazeOrigin(realm) {
  const cs = cellSize(realm);
  return {
    cs,
    ox: LAYOUT.maze.x + (LAYOUT.maze.w - cs * realm.maze.width) / 2,
    oy: LAYOUT.maze.y + (LAYOUT.maze.h - cs * realm.maze.height) / 2,
  };
}

export function drawGlyph(ctx, glyph, x, y, size, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.6, size * 0.09);
  const s = size;
  switch (glyph) {
    case 'flame': case 'ember': case 'candle': case 'lantern': case 'phoenix': {
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.55);
      ctx.bezierCurveTo(s * 0.42, -s * 0.1, s * 0.3, s * 0.35, 0, s * 0.52);
      ctx.bezierCurveTo(-s * 0.3, s * 0.35, -s * 0.42, -s * 0.1, 0, -s * 0.55);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,244,200,0.9)';
      ctx.beginPath();
      ctx.ellipse(0, s * 0.18, s * 0.13, s * 0.22, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'heart': {
      ctx.beginPath();
      ctx.moveTo(0, s * 0.5);
      ctx.bezierCurveTo(-s * 0.65, s * 0.05, -s * 0.45, -s * 0.55, 0, -s * 0.22);
      ctx.bezierCurveTo(s * 0.45, -s * 0.55, s * 0.65, s * 0.05, 0, s * 0.5);
      ctx.fill();
      break;
    }
    case 'key': {
      ctx.beginPath(); ctx.arc(-s * 0.28, 0, s * 0.26, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-s * 0.05, 0); ctx.lineTo(s * 0.52, 0);
      ctx.moveTo(s * 0.34, 0); ctx.lineTo(s * 0.34, s * 0.28);
      ctx.moveTo(s * 0.52, 0); ctx.lineTo(s * 0.52, s * 0.36);
      ctx.stroke();
      break;
    }
    case 'hourglass': {
      ctx.beginPath();
      ctx.moveTo(-s * 0.35, -s * 0.5); ctx.lineTo(s * 0.35, -s * 0.5);
      ctx.lineTo(-s * 0.35, s * 0.5); ctx.lineTo(s * 0.35, s * 0.5);
      ctx.closePath(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-s * 0.2, s * 0.42); ctx.lineTo(s * 0.2, s * 0.42); ctx.lineTo(0, s * 0.05);
      ctx.closePath(); ctx.fill();
      break;
    }
    case 'shard': case 'sun': case 'sigil': case 'nine': case 'star': {
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
        const r = i % 2 === 0 ? s * 0.55 : s * 0.22;
        const px = Math.cos(a) * r; const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fill();
      break;
    }
    case 'flask': case 'drop': {
      ctx.beginPath();
      ctx.moveTo(-s * 0.14, -s * 0.5); ctx.lineTo(s * 0.14, -s * 0.5);
      ctx.lineTo(s * 0.14, -s * 0.15);
      ctx.bezierCurveTo(s * 0.45, s * 0.1, s * 0.4, s * 0.52, 0, s * 0.52);
      ctx.bezierCurveTo(-s * 0.4, s * 0.52, -s * 0.45, s * 0.1, -s * 0.14, -s * 0.15);
      ctx.closePath(); ctx.fill();
      break;
    }
    case 'compass': case 'eye': case 'lens': {
      ctx.beginPath(); ctx.arc(0, 0, s * 0.48, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.42); ctx.lineTo(s * 0.14, 0); ctx.lineTo(0, s * 0.42); ctx.lineTo(-s * 0.14, 0);
      ctx.closePath(); ctx.fill();
      break;
    }
    case 'bell': case 'echo': case 'alarm': {
      ctx.beginPath();
      ctx.moveTo(-s * 0.38, s * 0.3);
      ctx.bezierCurveTo(-s * 0.38, -s * 0.3, -s * 0.15, -s * 0.48, 0, -s * 0.48);
      ctx.bezierCurveTo(s * 0.15, -s * 0.48, s * 0.38, -s * 0.3, s * 0.38, s * 0.3);
      ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.arc(0, s * 0.44, s * 0.13, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'boots': case 'boot': case 'sole': {
      ctx.beginPath();
      ctx.moveTo(-s * 0.18, -s * 0.5); ctx.lineTo(s * 0.16, -s * 0.5);
      ctx.lineTo(s * 0.16, s * 0.18); ctx.lineTo(s * 0.5, s * 0.34);
      ctx.lineTo(s * 0.5, s * 0.5); ctx.lineTo(-s * 0.18, s * 0.5);
      ctx.closePath(); ctx.fill();
      break;
    }
    case 'sword': case 'staff': case 'quill': case 'feather': case 'wing': case 'wind': {
      ctx.beginPath();
      ctx.moveTo(-s * 0.45, s * 0.5);
      ctx.bezierCurveTo(-s * 0.1, -s * 0.2, s * 0.25, -s * 0.48, s * 0.52, -s * 0.52);
      ctx.bezierCurveTo(s * 0.35, -s * 0.05, s * 0.05, s * 0.35, -s * 0.45, s * 0.5);
      ctx.fill();
      break;
    }
    case 'shield': case 'cage': case 'gate': case 'seal': case 'crown': {
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.52); ctx.lineTo(s * 0.42, -s * 0.32);
      ctx.lineTo(s * 0.42, s * 0.12);
      ctx.bezierCurveTo(s * 0.42, s * 0.4, s * 0.2, s * 0.5, 0, s * 0.56);
      ctx.bezierCurveTo(-s * 0.2, s * 0.5, -s * 0.42, s * 0.4, -s * 0.42, s * 0.12);
      ctx.lineTo(-s * 0.42, -s * 0.32);
      ctx.closePath(); ctx.fill();
      break;
    }
    case 'coin': case 'purse': case 'pocket': case 'magnet': case 'clover': {
      ctx.beginPath(); ctx.arc(0, 0, s * 0.46, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(20,14,8,0.85)';
      ctx.beginPath(); ctx.arc(0, 0, s * 0.26, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(0, 0, s * 0.12, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'map': case 'thread': case 'anchor': case 'rift': case 'shadow': case 'cloak': {
      ctx.beginPath();
      ctx.moveTo(-s * 0.45, -s * 0.35); ctx.lineTo(-s * 0.15, -s * 0.5);
      ctx.lineTo(s * 0.15, -s * 0.35); ctx.lineTo(s * 0.45, -s * 0.5);
      ctx.lineTo(s * 0.45, s * 0.35); ctx.lineTo(s * 0.15, s * 0.5);
      ctx.lineTo(-s * 0.15, s * 0.35); ctx.lineTo(-s * 0.45, s * 0.5);
      ctx.closePath(); ctx.stroke();
      ctx.beginPath(); ctx.arc(s * 0.12, -s * 0.08, s * 0.1, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'snow': case 'storm': case 'coil': case 'lungs': case 'breath': case 'forge': case 'kit': case 'lure': case 'flag': case 'cross': case 'thorn': case 'flint': default: {
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.52); ctx.lineTo(s * 0.16, -s * 0.16); ctx.lineTo(s * 0.52, 0);
      ctx.lineTo(s * 0.16, s * 0.16); ctx.lineTo(0, s * 0.52); ctx.lineTo(-s * 0.16, s * 0.16);
      ctx.lineTo(-s * 0.52, 0); ctx.lineTo(-s * 0.16, -s * 0.16);
      ctx.closePath(); ctx.fill();
      break;
    }
  }
  ctx.restore();
}

function drawFloorAndWalls(ctx, realm, time, app) {
  const { maze, spec } = realm;
  const pal = spec.palette;
  const { cs, ox, oy } = mazeOrigin(realm);
  const p = realm.player;
  const stats = app?.run ? computeStats(app.run) : { radius: 5 };
  const oilFrac = realm.oil / Math.max(1, stats.oilMax || 100);
  const lanternR = (spec.fog ? Math.min(spec.fog, stats.radius) : stats.radius)
    * (0.45 + 0.55 * Math.min(1, oilFrac + 0.25));

  panel(ctx, LAYOUT.maze.x - 4, LAYOUT.maze.y - 4, LAYOUT.maze.w + 8, LAYOUT.maze.h + 8, 'rgba(8,5,16,0.92)');

  for (let y = 0; y < maze.height; y++) {
    for (let x = 0; x < maze.width; x++) {
      const px = ox + x * cs;
      const py = oy + y * cs;
      ctx.fillStyle = (x + y) % 2 === 0 ? pal.floor : pal.floorAlt;
      ctx.fillRect(px, py, cs + 0.5, cs + 0.5);
      // Floor texture: deterministic speckles and cracks.
      const h = hash2(x, y, spec.numeral.charCodeAt(0));
      ctx.fillStyle = 'rgba(255,240,210,0.05)';
      ctx.beginPath();
      ctx.arc(px + cs * (0.2 + h * 0.6), py + cs * (0.25 + hash2(y, x, 3) * 0.5), Math.max(1, cs * 0.05), 0, Math.PI * 2);
      ctx.fill();
      if (h > 0.82) {
        ctx.strokeStyle = 'rgba(0,0,0,0.28)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(px + cs * 0.15, py + cs * (0.3 + h * 0.3));
        ctx.lineTo(px + cs * 0.55, py + cs * 0.55);
        ctx.lineTo(px + cs * 0.85, py + cs * (0.4 + h * 0.2));
        ctx.stroke();
      }
    }
  }

  // Solution thread (relic) under everything else.
  if (realm.thread) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,217,112,0.35)';
    ctx.lineWidth = Math.max(2, cs * 0.1);
    ctx.setLineDash([cs * 0.25, cs * 0.2]);
    ctx.beginPath();
    realm.solution.forEach((cell, i) => {
      const px = ox + (cell.x + 0.5) * cs;
      const py = oy + (cell.y + 0.5) * cs;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.stroke();
    ctx.restore();
  }

  drawRoomDecor(ctx, realm, time, ox, oy, cs);
  drawTrapsAndItems(ctx, realm, time, ox, oy, cs);
  drawDoors(ctx, realm, ox, oy, cs);
  drawExit(ctx, realm, time, ox, oy, cs);

  // Walls as chunky textured segments.
  ctx.lineCap = 'round';
  for (let y = 0; y < maze.height; y++) {
    for (let x = 0; x < maze.width; x++) {
      const walls = maze.walls[idx(maze, x, y)];
      const px = ox + x * cs;
      const py = oy + y * cs;
      for (const dir of DIRS) {
        if (!(walls & dir.bit)) continue;
        // Draw each interior edge once (north and west edges own it).
        if (dir.name === 'south' && y + 1 < maze.height) continue;
        if (dir.name === 'east' && x + 1 < maze.width) continue;
        let x1; let y1; let x2; let y2;
        if (dir.name === 'north') { x1 = px; y1 = py; x2 = px + cs; y2 = py; }
        if (dir.name === 'south') { x1 = px; y1 = py + cs; x2 = px + cs; y2 = py + cs; }
        if (dir.name === 'west') { x1 = px; y1 = py; x2 = px; y2 = py + cs; }
        if (dir.name === 'east') { x1 = px + cs; y1 = py; x2 = px + cs; y2 = py + cs; }
        ctx.strokeStyle = pal.wallDark;
        ctx.lineWidth = Math.max(4, cs * 0.34);
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        ctx.strokeStyle = pal.wall;
        ctx.lineWidth = Math.max(3, cs * 0.24);
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        ctx.strokeStyle = pal.wallTop;
        ctx.lineWidth = Math.max(1.4, cs * 0.09);
        ctx.beginPath();
        ctx.moveTo(x1, y1 - cs * 0.05); ctx.lineTo(x2, y2 - cs * 0.05);
        ctx.stroke();
        // Brick ticks.
        const ticks = 2;
        ctx.strokeStyle = 'rgba(0,0,0,0.22)';
        ctx.lineWidth = 1;
        for (let i = 1; i <= ticks; i++) {
          const t = i / (ticks + 1) + (hash2(x * 3 + i, y * 5, 9) - 0.5) * 0.12;
          const tx = x1 + (x2 - x1) * t;
          const ty = y1 + (y2 - y1) * t;
          ctx.beginPath();
          if (y1 === y2) { ctx.moveTo(tx, ty - cs * 0.11); ctx.lineTo(tx, ty + cs * 0.11); }
          else { ctx.moveTo(tx - cs * 0.11, ty); ctx.lineTo(tx + cs * 0.11, ty); }
          ctx.stroke();
        }
      }
    }
  }

  drawGuardians(ctx, realm, time, ox, oy, cs);
  drawPlayer(ctx, realm, time, ox, oy, cs);

  // Fog of war / darkness vignette around the lantern.
  const playerPx = ox + p.px * cs;
  const playerPy = oy + p.py * cs;
  const flicker = 1 + Math.sin(time * 9) * 0.02 + Math.sin(time * 23) * 0.012;
  if (spec.fog || spec.darkness > 0.35) {
    const inner = Math.max(40, lanternR * cs * 0.55 * flicker);
    const outer = Math.max(inner + 60, lanternR * cs * 1.35 * flicker);
    const grad = ctx.createRadialGradient(playerPx, playerPy, inner, playerPx, playerPy, outer);
    grad.addColorStop(0, 'rgba(2,1,8,0)');
    grad.addColorStop(0.65, `rgba(2,1,8,${spec.darkness * 0.55})`);
    grad.addColorStop(1, `rgba(2,1,8,${Math.min(0.94, spec.darkness + 0.28)})`);
    ctx.save();
    ctx.beginPath();
    ctx.rect(LAYOUT.maze.x, LAYOUT.maze.y, LAYOUT.maze.w, LAYOUT.maze.h);
    ctx.clip();
    ctx.fillStyle = grad;
    ctx.fillRect(LAYOUT.maze.x, LAYOUT.maze.y, LAYOUT.maze.w, LAYOUT.maze.h);
    ctx.restore();
  }
  // Warm lantern glow always.
  const glowR = Math.max(70, lanternR * cs * 0.95 * flicker);
  const glow = ctx.createRadialGradient(playerPx, playerPy, 4, playerPx, playerPy, glowR);
  glow.addColorStop(0, 'rgba(255,190,90,0.34)');
  glow.addColorStop(0.45, 'rgba(255,150,50,0.13)');
  glow.addColorStop(1, 'rgba(255,140,40,0)');
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.beginPath();
  ctx.rect(LAYOUT.maze.x, LAYOUT.maze.y, LAYOUT.maze.w, LAYOUT.maze.h);
  ctx.clip();
  ctx.fillStyle = glow;
  ctx.fillRect(LAYOUT.maze.x, LAYOUT.maze.y, LAYOUT.maze.w, LAYOUT.maze.h);
  ctx.restore();

  // Exit marker arrow at maze edge when seen but far (helps screenshots read).
  if (realm.exitSeen) {
    const ex = ox + (realm.exit.x + 0.5) * cs;
    const ey = oy + (realm.exit.y + 0.5) * cs;
    const pulse = 1 + Math.sin(time * 4) * 0.12;
    ctx.save();
    ctx.strokeStyle = pal.portal;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ex, ey, cs * 0.62 * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawTrapsAndItems(ctx, realm, time, ox, oy, cs) {
  for (const trap of realm.traps) {
    if (!trap.armed && trap.kind !== 'mire') continue;
    const x = ox + (trap.x + 0.5) * cs;
    const y = oy + (trap.y + 0.5) * cs;
    ctx.save();
    if (trap.kind === 'spikes') {
      ctx.fillStyle = 'rgba(216,210,196,0.9)';
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(x + i * cs * 0.24 - cs * 0.09, y + cs * 0.28);
        ctx.lineTo(x + i * cs * 0.24, y - cs * 0.3);
        ctx.lineTo(x + i * cs * 0.24 + cs * 0.09, y + cs * 0.28);
        ctx.closePath(); ctx.fill();
      }
    } else if (trap.kind === 'mire') {
      ctx.fillStyle = 'rgba(92,122,58,0.55)';
      ctx.beginPath();
      ctx.ellipse(x, y, cs * 0.44, cs * 0.34, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(180,220,140,0.35)';
      ctx.beginPath();
      ctx.ellipse(x - cs * 0.12, y - cs * 0.08, cs * 0.16, cs * 0.09, 0.3, 0, Math.PI * 2);
      ctx.fill();
    } else if (trap.kind === 'rift') {
      const spin = time * 2.4;
      ctx.strokeStyle = '#c99aff';
      ctx.lineWidth = Math.max(2, cs * 0.08);
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(x, y, cs * (0.16 + i * 0.13), spin + i * 2.1, spin + i * 2.1 + 3.6);
        ctx.stroke();
      }
    } else if (trap.kind === 'alarm') {
      drawGlyph(ctx, 'bell', x, y, cs * 0.62, '#ffd970');
      ctx.strokeStyle = 'rgba(255,217,112,0.5)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x - cs * 0.45, y + cs * 0.3); ctx.lineTo(x + cs * 0.45, y + cs * 0.3); ctx.stroke();
    } else if (trap.kind === 'snuff') {
      ctx.fillStyle = '#8a93a6';
      rr(ctx, x - cs * 0.3, y - cs * 0.22, cs * 0.6, cs * 0.44, 3);
      ctx.fill();
      ctx.strokeStyle = 'rgba(10,12,20,0.7)';
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(x - cs * 0.22, y + i * cs * 0.13);
        ctx.lineTo(x + cs * 0.22, y + i * cs * 0.13);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  const itemColors = {
    ember: '#ffb347', heart: '#ff6b7a', hourglass: '#ffe29a', shard: '#8fe3ff',
    oil: '#ffd27a', key: '#ffcf5c', sigil: '#fff3c4',
  };
  for (const item of realm.collectibles) {
    if (item.taken) continue;
    const bob = Math.sin(time * 3 + (item.bob || 0)) * cs * 0.05;
    const x = ox + (item.x + 0.5) * cs;
    const y = oy + (item.y + 0.5) * cs + bob;
    const big = item.kind === 'key' || item.kind === 'sigil' || item.kind === 'heart';
    if (big) {
      const glow = ctx.createRadialGradient(x, y, 2, x, y, cs * 0.75);
      glow.addColorStop(0, 'rgba(255,230,160,0.4)');
      glow.addColorStop(1, 'rgba(255,230,160,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(x, y, cs * 0.75, 0, Math.PI * 2); ctx.fill();
    }
    const glyph = item.kind === 'oil' ? 'flask' : item.kind;
    drawGlyph(ctx, glyph, x, y, cs * (item.kind === 'ember' ? 0.42 : 0.66), itemColors[item.kind] || '#fff');
    if (item.kind === 'key') text(ctx, 'KEY', x, y + cs * 0.52, { size: Math.max(8, cs * 0.3), color: '#ffcf5c', align: 'center', weight: 'bold' });
    if (item.kind === 'sigil') text(ctx, 'SIGIL', x, y + cs * 0.52, { size: Math.max(8, cs * 0.3), color: '#fff3c4', align: 'center', weight: 'bold' });
  }
}

function drawDoors(ctx, realm, ox, oy, cs) {
  for (const door of realm.doors) {
    const x = ox + door.x * cs;
    const y = oy + door.y * cs;
    if (door.open) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255,207,92,0.35)';
      ctx.setLineDash([4, 4]);
      ctx.strokeRect(x + 3, y + 3, cs - 6, cs - 6);
      ctx.restore();
      continue;
    }
    ctx.save();
    ctx.fillStyle = '#4a2c14';
    rr(ctx, x + cs * 0.08, y + cs * 0.04, cs * 0.84, cs * 0.92, cs * 0.12);
    ctx.fill();
    ctx.strokeStyle = '#8a5a2b';
    ctx.lineWidth = Math.max(2, cs * 0.07);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.4)';
    ctx.lineWidth = 1.4;
    for (let i = 1; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(x + cs * (0.08 + i * 0.28), y + cs * 0.08);
      ctx.lineTo(x + cs * (0.08 + i * 0.28), y + cs * 0.92);
      ctx.stroke();
    }
    // Lock plate.
    ctx.fillStyle = '#ffcf5c';
    ctx.beginPath();
    ctx.arc(x + cs * 0.5, y + cs * 0.46, cs * 0.17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3a2408';
    ctx.beginPath();
    ctx.arc(x + cs * 0.5, y + cs * 0.43, cs * 0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(x + cs * 0.475, y + cs * 0.46, cs * 0.05, cs * 0.12);
    text(ctx, 'LOCKED', x + cs * 0.5, y + cs * 0.82, { size: Math.max(7, cs * 0.26), color: '#ffdf9a', align: 'center', weight: 'bold' });
    ctx.restore();
  }
}

function drawExit(ctx, realm, time, ox, oy, cs) {
  const x = ox + (realm.exit.x + 0.5) * cs;
  const y = oy + (realm.exit.y + 0.5) * cs;
  const pal = realm.spec.palette;
  const sealed = realm.isBoss && realm.sigilsNeeded > 0;
  ctx.save();
  const glow = ctx.createRadialGradient(x, y, 2, x, y, cs * 1.25);
  glow.addColorStop(0, 'rgba(255,240,190,0.55)');
  glow.addColorStop(1, 'rgba(255,240,190,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(x, y, cs * 1.25, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 3; i++) {
    const r = cs * (0.34 + i * 0.13) * (1 + Math.sin(time * 3.4 + i) * 0.05);
    ctx.strokeStyle = pal.portal;
    ctx.globalAlpha = 0.95 - i * 0.24;
    ctx.lineWidth = Math.max(2, cs * 0.09);
    ctx.beginPath();
    ctx.ellipse(x, y, r * 0.78, r * 1.08, 0, time * (0.7 + i * 0.3), time * (0.7 + i * 0.3) + Math.PI * 1.65);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#fff8e0';
  ctx.beginPath();
  ctx.ellipse(x, y, cs * 0.16, cs * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  // Sparkles rising.
  ctx.fillStyle = pal.portal;
  for (let i = 0; i < 6; i++) {
    const t = (time * 0.55 + i / 6) % 1;
    const sx = x + Math.sin(i * 2.4 + time) * cs * 0.3;
    const sy = y + cs * 0.45 - t * cs * 1.05;
    ctx.globalAlpha = 1 - t;
    ctx.beginPath(); ctx.arc(sx, sy, Math.max(1.2, cs * 0.045), 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  const label = realm.isBoss ? 'NINTH GATE' : 'EXIT';
  const w = Math.max(44, label.length * cs * 0.34);
  rr(ctx, x - w / 2, y - cs * 0.98, w, Math.max(15, cs * 0.5), 6);
  ctx.fillStyle = 'rgba(12,8,20,0.88)';
  ctx.fill();
  ctx.strokeStyle = pal.portal;
  ctx.lineWidth = 1.2;
  ctx.stroke();
  text(ctx, label, x, y - cs * 0.98 + Math.max(15, cs * 0.5) / 2, {
    size: Math.max(9, cs * 0.36), color: '#fff3c4', align: 'center', weight: 'bold',
  });
  if (sealed) {
    text(ctx, 'sealed', x, y + cs * 0.78, { size: Math.max(8, cs * 0.3), color: '#ffd9a0', align: 'center' });
  }
  ctx.restore();
}

function drawPlayer(ctx, realm, time, ox, oy, cs) {
  const p = realm.player;
  const x = ox + p.px * cs;
  const y = oy + p.py * cs;
  const bob = Math.sin(p.stepPhase * 3) * cs * 0.03;
  ctx.save();
  if (p.invuln > 0 && Math.floor(time * 14) % 2 === 0) ctx.globalAlpha = 0.45;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath(); ctx.ellipse(x, y + cs * 0.36, cs * 0.3, cs * 0.12, 0, 0, Math.PI * 2); ctx.fill();
  // Cloak.
  ctx.fillStyle = '#2c4a7d';
  ctx.beginPath();
  ctx.moveTo(x, y - cs * 0.52 + bob);
  ctx.bezierCurveTo(x + cs * 0.34, y - cs * 0.2, x + cs * 0.3, y + cs * 0.34, x + cs * 0.22, y + cs * 0.42);
  ctx.lineTo(x - cs * 0.22, y + cs * 0.42);
  ctx.bezierCurveTo(x - cs * 0.3, y + cs * 0.34, x - cs * 0.34, y - cs * 0.2, x, y - cs * 0.52 + bob);
  ctx.fill();
  ctx.strokeStyle = '#7fa8e0';
  ctx.lineWidth = Math.max(1.2, cs * 0.05);
  ctx.stroke();
  // Hood and face.
  ctx.fillStyle = '#1d3357';
  ctx.beginPath(); ctx.arc(x, y - cs * 0.3 + bob, cs * 0.24, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f0c8a0';
  ctx.beginPath(); ctx.arc(x + p.facing.x * cs * 0.05, y - cs * 0.27 + bob, cs * 0.15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#241a12';
  ctx.beginPath();
  ctx.arc(x + p.facing.x * cs * 0.09 - cs * 0.05, y - cs * 0.29 + bob, Math.max(1.1, cs * 0.028), 0, Math.PI * 2);
  ctx.arc(x + p.facing.x * cs * 0.09 + cs * 0.05, y - cs * 0.29 + bob, Math.max(1.1, cs * 0.028), 0, Math.PI * 2);
  ctx.fill();
  // Scarf.
  ctx.fillStyle = '#ffb347';
  rr(ctx, x - cs * 0.17, y - cs * 0.14 + bob, cs * 0.34, cs * 0.11, cs * 0.05);
  ctx.fill();
  // Lantern arm toward facing.
  const lx = x + (p.facing.x !== 0 ? p.facing.x * cs * 0.42 : cs * 0.4);
  const ly = y + cs * 0.02 + Math.sin(time * 5) * cs * 0.03;
  ctx.strokeStyle = '#f0c8a0';
  ctx.lineWidth = Math.max(2, cs * 0.09);
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(lx, ly - cs * 0.14); ctx.stroke();
  ctx.fillStyle = '#3a2a12';
  rr(ctx, lx - cs * 0.14, ly - cs * 0.16, cs * 0.28, cs * 0.36, cs * 0.05);
  ctx.fill();
  ctx.strokeStyle = '#c9973f';
  ctx.lineWidth = Math.max(1.2, cs * 0.045);
  ctx.stroke();
  drawGlyph(ctx, 'flame', lx, ly + cs * 0.02, cs * 0.3, '#ffcf6b');
  ctx.restore();
}

function drawGuardians(ctx, realm, time, ox, oy, cs) {
  for (const g of realm.guardians) {
    const x = ox + g.px * cs;
    const y = oy + g.py * cs + Math.sin(g.phase) * cs * 0.04;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath(); ctx.ellipse(x, y + cs * 0.36, cs * 0.3, cs * 0.11, 0, 0, Math.PI * 2); ctx.fill();
    const chase = g.state === 'chase' || g.alert > 0;
    if (chase) {
      ctx.strokeStyle = 'rgba(255,90,80,0.75)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y, cs * 0.52 * (1 + Math.sin(time * 8) * 0.06), 0, Math.PI * 2); ctx.stroke();
    }
    // Body: hooded silhouette in kind color.
    ctx.fillStyle = g.color;
    ctx.globalAlpha = 0.92;
    ctx.beginPath();
    ctx.moveTo(x, y - cs * 0.5);
    ctx.bezierCurveTo(x + cs * 0.36, y - cs * 0.18, x + cs * 0.32, y + cs * 0.3, x + cs * 0.2, y + cs * 0.42);
    ctx.lineTo(x + cs * 0.07, y + cs * 0.3);
    ctx.lineTo(x - cs * 0.07, y + cs * 0.42);
    ctx.lineTo(x - cs * 0.2, y + cs * 0.3);
    ctx.bezierCurveTo(x - cs * 0.32, y + cs * 0.3, x - cs * 0.36, y - cs * 0.18, x, y - cs * 0.5);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(8,5,14,0.88)';
    ctx.beginPath(); ctx.arc(x, y - cs * 0.26, cs * 0.2, 0, Math.PI * 2); ctx.fill();
    // Glowing eyes.
    ctx.fillStyle = chase ? '#ff5a50' : '#ffe9a8';
    ctx.beginPath();
    ctx.arc(x - cs * 0.08, y - cs * 0.27, Math.max(1.4, cs * 0.045), 0, Math.PI * 2);
    ctx.arc(x + cs * 0.08, y - cs * 0.27, Math.max(1.4, cs * 0.045), 0, Math.PI * 2);
    ctx.fill();
    // Kind glyph badge.
    drawGlyph(ctx, g.glyph === 'wisp' ? 'flame' : g.glyph === 'hound' || g.glyph === 'stag' || g.glyph === 'eel' || g.glyph === 'lurker' || g.glyph === 'sentinel' || g.glyph === 'cantor' || g.glyph === 'mask' || g.glyph === 'brute' || g.glyph === 'gatekeeper' ? 'sigil' : g.glyph,
      x, y + cs * 0.14, cs * 0.34, 'rgba(10,6,16,0.75)');
    if (g.stun > 0) {
      text(ctx, 'stunned', x, y - cs * 0.66, { size: Math.max(8, cs * 0.3), color: '#a8ecff', align: 'center', weight: 'bold' });
    } else if (chase) {
      text(ctx, '!', x, y - cs * 0.68, { size: Math.max(13, cs * 0.55), color: '#ff7a6b', align: 'center', weight: 'bold' });
    }
    ctx.restore();
  }
}

function drawTopHud(ctx, app, time) {
  const run = app.run;
  const realm = run.realm;
  const spec = realm.spec;
  const grad = ctx.createLinearGradient(0, 0, 0, 72);
  grad.addColorStop(0, '#1c122e');
  grad.addColorStop(1, '#100a1e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1280, 72);
  ctx.fillStyle = spec.palette.accent;
  ctx.fillRect(0, 70, 1280, 2);
  drawGlyph(ctx, 'lantern', 34, 36, 34, '#ffcf6b');
  text(ctx, `Realm ${spec.numeral} — ${spec.name}`, 58, 26, { size: 21, weight: 'bold', color: INK });
  const modeLabel = run.mode === 'endless' ? `Endless depth ${run.depth + 1}`
    : run.mode === 'daily' ? `Daily seed · realm ${run.realmIndex + 1} of 3`
    : run.mode === 'timetrial' ? 'Time Trial'
    : `Campaign · realm ${run.realmIndex + 1} of 9`;
  text(ctx, modeLabel, 58, 52, { size: 13.5, color: MUTED });

  const stats = computeStats(run);
  const oilFrac = Math.max(0, Math.min(1, realm.oil / stats.oilMax));
  const items = [
    { label: 'TIME', value: realm.timeLimit ? formatTime(Math.max(0, realm.timeLimit - realm.time)) : formatTime(realm.time), color: realm.timeLimit && realm.timeLimit - realm.time < 30 ? '#ff8a7a' : INK },
    { label: 'MOVES', value: String(realm.moves), color: INK },
    { label: 'EMBERS', value: String(run.embers), color: '#ffb347' },
    { label: 'KEYS', value: String(run.keys), color: '#ffcf5c' },
  ];
  let x = 516;
  const colW = { TIME: 122, MOVES: 84, EMBERS: 96, KEYS: 66 };
  for (const item of items) {
    text(ctx, item.label, x, 20, { size: 11, color: MUTED, weight: 'bold' });
    text(ctx, item.value, x, 47, { size: 23, color: item.color, weight: 'bold', font: 'ui-monospace, Menlo, monospace' });
    x += colW[item.label] || 94;
  }
  // Hearts (spacing tightens as maximum health grows).
  text(ctx, 'HEALTH', x + 4, 20, { size: 11, color: MUTED, weight: 'bold' });
  const heartGap = run.maxHealth > 6 ? 19 : 24;
  for (let i = 0; i < run.maxHealth; i++) {
    drawGlyph(ctx, 'heart', x + 15 + i * heartGap, 47, heartGap - 3, i < run.health ? '#ff6b7a' : 'rgba(255,107,122,0.22)');
  }
  x += 20 + run.maxHealth * heartGap;
  // Oil meter.
  text(ctx, 'LANTERN OIL', x + 6, 20, { size: 11, color: MUTED, weight: 'bold' });
  const oilW = Math.max(36, 1264 - (x + 6));
  rr(ctx, x + 6, 36, oilW, 15, 7);
  ctx.fillStyle = 'rgba(255,255,255,0.1)';
  ctx.fill();
  if (oilFrac > 0) {
    rr(ctx, x + 6, 36, Math.max(8, oilW * oilFrac), 15, 7);
    ctx.fillStyle = oilFrac < 0.22 ? (Math.floor(time * 4) % 2 ? '#ff7a5c' : '#ffb347') : '#ffb347';
    ctx.fill();
  }
  text(ctx, `${Math.round(realm.oil)}`, x + 6 + oilW / 2, 44, { size: 11, color: '#1c1206', align: 'center', weight: 'bold' });
  if (realm.isBoss) {
    text(ctx, `SIGILS ${run.sigils}/${realm.sigilsNeeded}`, 470, 47, { size: 17, color: '#fff3c4', weight: 'bold' });
  }
}

function drawMinimap(ctx, app, time) {
  const run = app.run;
  const realm = run.realm;
  const { maze, spec } = realm;
  const side = LAYOUT.side;
  panel(ctx, side.x, side.y, side.w, side.h);
  text(ctx, 'MINIMAP', side.x + 18, side.y + 24, { size: 14, color: MUTED, weight: 'bold' });
  const pct = Math.round(exploredRatio(run) * 100);
  text(ctx, `${pct}% explored`, side.x + side.w - 18, side.y + 24, { size: 14, color: spec.palette.accent, align: 'right', weight: 'bold' });

  const mapBox = { x: side.x + 18, y: side.y + 44, w: side.w - 36, h: 252 };
  const cs = Math.min(mapBox.w / maze.width, mapBox.h / maze.height);
  const ox = mapBox.x + (mapBox.w - cs * maze.width) / 2;
  const oy = mapBox.y + (mapBox.h - cs * maze.height) / 2;
  rr(ctx, mapBox.x - 4, mapBox.y - 4, mapBox.w + 8, mapBox.h + 8, 8);
  ctx.fillStyle = 'rgba(4,3,10,0.92)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,190,100,0.22)';
  ctx.stroke();

  for (let y = 0; y < maze.height; y++) {
    for (let x = 0; x < maze.width; x++) {
      if (!realm.explored[idx(maze, x, y)]) continue;
      ctx.fillStyle = spec.palette.floorAlt;
      ctx.fillRect(ox + x * cs, oy + y * cs, cs + 0.5, cs + 0.5);
    }
  }
  // Thread on minimap.
  if (realm.thread) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,217,112,0.55)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    realm.solution.forEach((cell, i) => {
      if (!realm.explored[idx(maze, cell.x, cell.y)] && i % 3 !== 0) return;
      const px = ox + (cell.x + 0.5) * cs;
      const py = oy + (cell.y + 0.5) * cs;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.stroke();
    ctx.restore();
  }
  // Explored walls.
  ctx.strokeStyle = spec.palette.minimap;
  ctx.globalAlpha = 0.85;
  ctx.lineWidth = Math.max(1, cs * 0.16);
  ctx.lineCap = 'round';
  for (let y = 0; y < maze.height; y++) {
    for (let x = 0; x < maze.width; x++) {
      if (!realm.explored[idx(maze, x, y)]) continue;
      const walls = maze.walls[idx(maze, x, y)];
      const px = ox + x * cs;
      const py = oy + y * cs;
      ctx.beginPath();
      if (walls & 1) { ctx.moveTo(px, py); ctx.lineTo(px + cs, py); }
      if (walls & 8) { ctx.moveTo(px, py); ctx.lineTo(px, py + cs); }
      if ((walls & 4) && y === maze.height - 1) { ctx.moveTo(px, py + cs); ctx.lineTo(px + cs, py + cs); }
      if ((walls & 2) && x === maze.width - 1) { ctx.moveTo(px + cs, py); ctx.lineTo(px + cs, py + cs); }
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
  // Doors and items of interest on explored cells.
  for (const door of realm.doors) {
    if (door.open || !realm.explored[idx(maze, door.x, door.y)]) continue;
    ctx.fillStyle = '#ffcf5c';
    ctx.fillRect(ox + door.x * cs + cs * 0.2, oy + door.y * cs + cs * 0.2, cs * 0.6, cs * 0.6);
  }
  for (const item of realm.collectibles) {
    if (item.taken) continue;
    const show = (item.kind === 'sigil' && run.upgrades['sigil-sense'])
      || ((item.kind === 'key' || item.kind === 'sigil') && realm.explored[idx(maze, item.x, item.y)]);
    if (!show) continue;
    ctx.fillStyle = item.kind === 'key' ? '#ffcf5c' : '#fff3c4';
    ctx.beginPath();
    ctx.arc(ox + (item.x + 0.5) * cs, oy + (item.y + 0.5) * cs, Math.max(2, cs * 0.24), 0, Math.PI * 2);
    ctx.fill();
  }
  // Guardians when chasing (or with the bell upgrade).
  for (const g of realm.guardians) {
    if (g.state !== 'chase' && !run.upgrades['guardian-bell']) continue;
    ctx.fillStyle = '#ff5a50';
    ctx.beginPath();
    ctx.arc(ox + g.px * cs, oy + g.py * cs, Math.max(2.2, cs * 0.26), 0, Math.PI * 2);
    ctx.fill();
  }
  // Exit marker.
  if (realm.exitSeen) {
    const ex = ox + (realm.exit.x + 0.5) * cs;
    const ey = oy + (realm.exit.y + 0.5) * cs;
    const pulse = 1 + Math.sin(time * 5) * 0.18;
    ctx.save();
    ctx.strokeStyle = '#fff3c4';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(ex, ey, Math.max(5, cs * 0.62) * pulse, 0, Math.PI * 2); ctx.stroke();
    drawGlyph(ctx, 'sigil', ex, ey, Math.max(9, cs * 0.9), '#fff3c4');
    text(ctx, 'EXIT', ex, ey - Math.max(11, cs * 0.95), { size: 10.5, color: '#fff3c4', align: 'center', weight: 'bold' });
    ctx.restore();
  }
  // Player dot with facing tick.
  const px = ox + realm.player.px * cs;
  const py = oy + realm.player.py * cs;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(px, py, Math.max(3, cs * 0.32), 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffb347';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(px, py, Math.max(4.5, cs * 0.48), 0, Math.PI * 2);
  ctx.moveTo(px, py);
  ctx.lineTo(px + realm.player.facing.x * cs * 0.8, py + realm.player.facing.y * cs * 0.8);
  ctx.stroke();
  text(ctx, 'YOU', px, py + Math.max(11, cs * 0.95), { size: 9.5, color: '#ffd9a0', align: 'center', weight: 'bold' });

  // Objective + par + relics under the minimap.
  let y = mapBox.y + mapBox.h + 30;
  const objective = realm.isBoss
    ? `Gather ${realm.sigilsNeeded} sigils (${run.sigils} held), then enter the Ninth Gate.`
    : realm.exitSeen ? 'Reach the marked EXIT portal.' : 'Explore to reveal the exit on the minimap.';
  y += wrap(ctx, `Objective: ${objective}`, side.x + 18, y, side.w - 36, 19, { size: 14.5, color: INK }) * 19 + 8;
  text(ctx, `Par ${formatTime(spec.parTime)} · ${spec.parMoves} moves`, side.x + 18, y, { size: 13.5, color: MUTED });
  text(ctx, `Score ${run.score}`, side.x + side.w - 18, y, { size: 13.5, color: '#ffd970', align: 'right', weight: 'bold' });
  y += 30;
  text(ctx, run.relics.length ? `RELICS (${run.relics.length})` : 'RELICS — none yet', side.x + 18, y, { size: 12, color: MUTED, weight: 'bold' });
  y += 24;
  const relicNames = app.relicNames || [];
  if (!relicNames.length) {
    text(ctx, 'Draft one after each realm.', side.x + 18, y, { size: 13.5, color: MUTED });
    y += 22;
  } else {
    relicNames.slice(-4).forEach((name) => {
      drawGlyph(ctx, 'sigil', side.x + 28, y, 13, '#ffd970');
      text(ctx, name, side.x + 44, y, { size: 13.5, color: INK });
      y += 21;
    });
  }
  y += 8;
  ctx.strokeStyle = 'rgba(255,190,100,0.2)';
  ctx.beginPath(); ctx.moveTo(side.x + 18, y); ctx.lineTo(side.x + side.w - 18, y); ctx.stroke();
  y += 22;
  text(ctx, 'WALL INSCRIPTION', side.x + 18, y, { size: 11, color: MUTED, weight: 'bold' });
  y += 22;
  wrap(ctx, `\u201C${run.inscription}\u201D`, side.x + 18, y, side.w - 36, 18, { size: 13.5, color: '#d8c9a3' });
}

function drawBottomBar(ctx, app) {
  const b = LAYOUT.bottom;
  panel(ctx, b.x, b.y, b.w, b.h);
  const run = app.run;
  const msg = run && run.messageTimer > 0 ? run.message : (run?.realm?.spec?.flavor || '');
  wrap(ctx, msg, b.x + 20, b.y + 21, 880, 19, { size: 15.5, color: INK });
  const hints = app.muted ? 'M unmute · P pause · H help' : 'Shift sprint · Space dash · P pause · H help · M mute';
  text(ctx, hints, b.x + b.w - 20, b.y + 30, { size: 13.5, color: MUTED, align: 'right' });
}

function drawPlay(ctx, app, time) {
  ctx.fillStyle = '#07050d';
  ctx.fillRect(0, 0, 1280, 720);
  drawFloorAndWalls(ctx, app.run.realm, time, app);
  drawTopHud(ctx, app, time);
  drawMinimap(ctx, app, time);
  drawBottomBar(ctx, app);
}

function button(ctx, app, id, x, y, w, h, label, { primary = false, size = 19 } = {}) {
  const hover = app.mouse && app.mouse.x >= x && app.mouse.x <= x + w && app.mouse.y >= y && app.mouse.y <= y + h;
  rr(ctx, x, y, w, h, 10);
  ctx.fillStyle = primary ? (hover ? '#ffb347' : '#e8933a') : (hover ? 'rgba(255,190,100,0.22)' : 'rgba(255,190,100,0.1)');
  ctx.fill();
  ctx.strokeStyle = primary ? '#ffd9a0' : PANEL_EDGE;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2, { size, color: primary ? '#241304' : INK, align: 'center', weight: 'bold' });
  app.hitRects.push({ id, x, y, w, h });
}

function drawTitleBackdrop(ctx, app, time) {
  ctx.fillStyle = '#0a0616';
  ctx.fillRect(0, 0, 1280, 720);
  const realm = app.titleRealm;
  if (realm) {
    // Render the decorative maze full-bleed, dimmed.
    const saved = { ...LAYOUT.maze };
    LAYOUT.maze.x = -40; LAYOUT.maze.y = -30; LAYOUT.maze.w = 1360; LAYOUT.maze.h = 780;
    drawFloorAndWalls(ctx, realm, time, app);
    LAYOUT.maze.x = saved.x; LAYOUT.maze.y = saved.y; LAYOUT.maze.w = saved.w; LAYOUT.maze.h = saved.h;
  }
  const grad = ctx.createRadialGradient(640, 340, 120, 640, 360, 760);
  grad.addColorStop(0, 'rgba(8,5,18,0.55)');
  grad.addColorStop(1, 'rgba(8,5,18,0.92)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1280, 720);
}

function drawTitle(ctx, app, time) {
  drawTitleBackdrop(ctx, app, time);
  drawGlyph(ctx, 'lantern', 640, 128, 64, '#ffcf6b');
  const flicker = Math.sin(time * 7) * 2;
  const glow = ctx.createRadialGradient(640, 128, 4, 640, 128, 130 + flicker);
  glow.addColorStop(0, 'rgba(255,190,90,0.4)');
  glow.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(640, 128, 140, 0, Math.PI * 2); ctx.fill();
  text(ctx, 'LANTERNDEEP', 640, 212, { size: 76, color: '#fff3c4', align: 'center', weight: 'bold' });
  text(ctx, 'T H E   N I N E F O L D   M A Z E', 640, 262, { size: 22, color: '#ffb347', align: 'center', weight: 'bold' });
  wrap(ctx, 'Nine procedurally generated realms beneath the world. One lantern, a filling minimap, patrolling guardians, and a gate that needs three sigils to open.',
    640, 302, 760, 24, { size: 17, color: INK, align: 'center' });
  button(ctx, app, 'to-modes', 490, 378, 300, 58, 'Begin the Descent', { primary: true, size: 21 });
  button(ctx, app, 'to-help', 490, 452, 300, 48, 'How to Play');
  const best = app.best?.campaign;
  if (best) {
    text(ctx, `Best campaign: ${best.score} pts · ${formatTime(best.time)} · grade ${best.grade}`, 640, 540, { size: 15, color: MUTED, align: 'center' });
  }
  text(ctx, 'Arrows / WASD move · Shift sprint · Space dash · P pause · M mute', 640, 592, { size: 14.5, color: MUTED, align: 'center' });
  text(ctx, 'Every realm is generated from a seed. The minimap fills as you explore.', 640, 622, { size: 14.5, color: MUTED, align: 'center' });
}

function drawModeSelect(ctx, app, time) {
  drawTitleBackdrop(ctx, app, time);
  text(ctx, 'Choose your descent', 640, 74, { size: 42, color: '#fff3c4', align: 'center', weight: 'bold' });
  const cardW = 284;
  const gap = 18;
  const startX = (1280 - (cardW * 4 + gap * 3)) / 2;
  MODES.forEach((mode, i) => {
    const x = startX + i * (cardW + gap);
    const y = 128;
    const selected = app.selectedMode === mode.id;
    rr(ctx, x, y, cardW, 300, 14);
    ctx.fillStyle = selected ? 'rgba(58,38,16,0.94)' : 'rgba(16,11,26,0.9)';
    ctx.fill();
    ctx.strokeStyle = selected ? '#ffb347' : PANEL_EDGE;
    ctx.lineWidth = selected ? 3 : 1.5;
    ctx.stroke();
    drawGlyph(ctx, ['lantern', 'hourglass', 'sun', 'rift'][i], x + cardW / 2, y + 52, 44, selected ? '#ffcf6b' : MUTED);
    text(ctx, mode.name, x + cardW / 2, y + 102, { size: 24, color: INK, align: 'center', weight: 'bold' });
    text(ctx, mode.tagline, x + cardW / 2, y + 130, { size: 14, color: '#ffb347', align: 'center' });
    wrap(ctx, mode.detail, x + 20, y + 162, cardW - 40, 20, { size: 14.5, color: '#e2d5b5' });
    const best = app.best?.[mode.id];
    if (best) text(ctx, `Best ${best.score} pts · ${best.grade}`, x + cardW / 2, y + 272, { size: 13.5, color: MUTED, align: 'center' });
    app.hitRects.push({ id: `mode:${mode.id}`, x, y, w: cardW, h: 300 });
  });
  const diff = DIFFICULTIES[app.difficultyIdx];
  text(ctx, 'Difficulty', 640, 472, { size: 15, color: MUTED, align: 'center', weight: 'bold' });
  button(ctx, app, 'difficulty', 490, 492, 300, 50, `${diff.name}  (click to change)`, { size: 17 });
  text(ctx, diff.detail, 640, 566, { size: 15, color: INK, align: 'center' });
  button(ctx, app, 'start-run', 490, 596, 300, 58, 'Light the Lantern', { primary: true, size: 20 });
  text(ctx, 'Keys 1-4 pick a mode · Enter starts · Esc back', 640, 688, { size: 13.5, color: MUTED, align: 'center' });
}

function drawDraft(ctx, app, time) {
  drawPlay(ctx, app, time);
  ctx.fillStyle = 'rgba(5,3,12,0.62)';
  ctx.fillRect(LAYOUT.maze.x, LAYOUT.maze.y, LAYOUT.maze.w, LAYOUT.maze.h);
  const cx = LAYOUT.maze.x + LAYOUT.maze.w / 2;
  text(ctx, 'Realm cleared — draft a relic', cx, 128, { size: 34, color: '#fff3c4', align: 'center', weight: 'bold' });
  text(ctx, 'Choose 1 of 3. Relics last the whole run. (Keys 1-3 or click)', cx, 162, { size: 16, color: MUTED, align: 'center' });
  const cardW = 252;
  const gap = 22;
  const startX = cx - (cardW * 3 + gap * 2) / 2;
  (app.draft || []).forEach((relic, i) => {
    const x = startX + i * (cardW + gap);
    const y = 196;
    const hover = app.mouse && app.mouse.x >= x && app.mouse.x <= x + cardW && app.mouse.y >= y && app.mouse.y <= y + 330;
    rr(ctx, x, y, cardW, 330, 14);
    ctx.fillStyle = hover ? 'rgba(52,36,18,0.97)' : 'rgba(20,14,32,0.96)';
    ctx.fill();
    ctx.strokeStyle = RARITY_COLORS[relic.rarity] || PANEL_EDGE;
    ctx.lineWidth = hover ? 3 : 2;
    ctx.stroke();
    text(ctx, String(i + 1), x + 24, y + 26, { size: 17, color: MUTED, weight: 'bold' });
    drawGlyph(ctx, relic.glyph, x + cardW / 2, y + 78, 58, RARITY_COLORS[relic.rarity]);
    wrap(ctx, relic.name, x + cardW / 2, y + 138, cardW - 32, 26, { size: 22, color: INK, align: 'center', weight: 'bold' });
    text(ctx, relic.rarity.toUpperCase(), x + cardW / 2, y + 196, { size: 13, color: RARITY_COLORS[relic.rarity], align: 'center', weight: 'bold' });
    wrap(ctx, relic.detail, x + 20, y + 228, cardW - 40, 20, { size: 15, color: '#e2d5b5' });
    app.hitRects.push({ id: `draft:${i}`, x, y, w: cardW, h: 330 });
  });
}

function drawShop(ctx, app, time) {
  drawPlay(ctx, app, time);
  ctx.fillStyle = 'rgba(5,3,12,0.66)';
  ctx.fillRect(LAYOUT.maze.x, LAYOUT.maze.y, LAYOUT.maze.w, LAYOUT.maze.h);
  const cx = LAYOUT.maze.x + LAYOUT.maze.w / 2;
  text(ctx, 'The Ember Shop', cx, 124, { size: 34, color: '#fff3c4', align: 'center', weight: 'bold' });
  drawGlyph(ctx, 'ember', cx - 86, 158, 20, '#ffb347');
  text(ctx, `${app.run.embers} embers to spend · keys 1-4 buy · Enter descends`, cx + 8, 152, { size: 16, color: MUTED, align: 'center' });
  text(ctx, `\u201C${SHOPKEEPER_LINES[app.run.realmsCleared % SHOPKEEPER_LINES.length]}\u201D`, cx, 176, { size: 13.5, color: '#d8c9a3', align: 'center' });
  const cardW = 196;
  const gap = 16;
  const startX = cx - (cardW * 4 + gap * 3) / 2;
  (app.shop || []).forEach((entry, i) => {
    const { upgrade, cost, bought } = entry;
    const x = startX + i * (cardW + gap);
    const y = 192;
    const afford = app.run.embers >= cost && !bought;
    rr(ctx, x, y, cardW, 300, 14);
    ctx.fillStyle = bought ? 'rgba(24,40,24,0.95)' : 'rgba(20,14,32,0.96)';
    ctx.fill();
    ctx.strokeStyle = bought ? '#7fd08c' : afford ? '#ffb347' : 'rgba(255,190,100,0.25)';
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, String(i + 1), x + 22, y + 24, { size: 16, color: MUTED, weight: 'bold' });
    drawGlyph(ctx, upgrade.glyph, x + cardW / 2, y + 66, 46, afford || bought ? '#ffcf6b' : MUTED);
    wrap(ctx, upgrade.name, x + cardW / 2, y + 116, cardW - 28, 24, { size: 19, color: INK, align: 'center', weight: 'bold' });
    wrap(ctx, upgrade.detail, x + 16, y + 168, cardW - 32, 19, { size: 14, color: '#e2d5b5' });
    if (bought) {
      text(ctx, 'BOUGHT', x + cardW / 2, y + 268, { size: 16, color: '#7fd08c', align: 'center', weight: 'bold' });
    } else {
      drawGlyph(ctx, 'ember', x + cardW / 2 - 26, y + 268, 17, afford ? '#ffb347' : '#8a7a5c');
      text(ctx, String(cost), x + cardW / 2 + 4, y + 268, { size: 19, color: afford ? '#ffb347' : '#8a7a5c', weight: 'bold' });
    }
    app.hitRects.push({ id: `shop:${i}`, x, y, w: cardW, h: 300 });
  });
  button(ctx, app, 'shop-done', cx - 150, 524, 300, 54, 'Descend Deeper', { primary: true, size: 19 });
}

function drawResults(ctx, app, time) {
  drawPlay(ctx, app, time);
  ctx.fillStyle = 'rgba(5,3,12,0.55)';
  ctx.fillRect(LAYOUT.maze.x, LAYOUT.maze.y, LAYOUT.maze.w, LAYOUT.maze.h);
  const result = app.run.lastResult || {};
  const cx = LAYOUT.maze.x + LAYOUT.maze.w / 2;
  const px = cx - 300;
  const py = 118;
  panel(ctx, px, py, 600, 452, 'rgba(18,12,30,0.97)');
  const title = app.runOver
    ? (app.run.victory ? 'The Ninth Gate Opens' : 'The Lantern Fades')
    : `${result.realmName || 'Realm'} Cleared`;
  text(ctx, title, cx, py + 44, { size: 32, color: '#fff3c4', align: 'center', weight: 'bold' });
  text(ctx, `${result.gradeLabel || ''} · Bearer title: ${bearerTitle(app.run.realmsCleared)}`, cx, py + 78, { size: 16, color: MUTED, align: 'center' });
  // Grade medallion.
  const gx = px + 108;
  const gy = py + 178;
  ctx.save();
  ctx.strokeStyle = '#ffd970';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(gx, gy, 62, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,217,112,0.4)';
  ctx.beginPath(); ctx.arc(gx, gy, 52, 0, Math.PI * 2); ctx.stroke();
  text(ctx, result.grade || 'C', gx, gy + 2, { size: 72, color: '#ffd970', align: 'center', weight: 'bold' });
  text(ctx, 'GRADE', gx, gy + 86, { size: 12, color: MUTED, align: 'center', weight: 'bold' });
  ctx.restore();

  const rows = [
    ['Time', `${formatTime(result.time || 0)}  (par ${formatTime(result.parTime || 0)})`],
    ['Moves', `${result.moves ?? 0}  (par ${result.parMoves ?? 0})`],
    ['Embers found', String(result.embers ?? 0)],
    ['Damage taken', result.damage === 0 ? 'None — flawless' : String(result.damage ?? 0)],
    ['Realm points', String(result.points ?? 0)],
    ['Total score', String(app.run.score)],
    ['Realms cleared', String(app.run.realmsCleared)],
  ];
  let ry = py + 122;
  for (const [label, value] of rows) {
    text(ctx, label, px + 220, ry, { size: 16, color: MUTED });
    text(ctx, value, px + 560, ry, { size: 16.5, color: INK, align: 'right', weight: 'bold', font: 'ui-monospace, Menlo, monospace' });
    ry += 33;
  }
  // Score breakdown bars.
  const bars = [
    ['Speed', result.timePart || 0], ['Efficiency', result.movePart || 0],
    ['Embers', result.emberPart || 0], ['Unscathed', result.damagePart || 0],
  ];
  let by = py + 362;
  bars.forEach(([label, frac], i) => {
    const bx = px + 40 + (i % 2) * 282;
    const yy = by + Math.floor(i / 2) * 34;
    text(ctx, label, bx, yy, { size: 12.5, color: MUTED });
    rr(ctx, bx + 86, yy - 6, 160, 12, 6);
    ctx.fillStyle = 'rgba(255,255,255,0.1)';
    ctx.fill();
    if (frac > 0) {
      rr(ctx, bx + 86, yy - 6, Math.max(8, 160 * Math.min(1, frac)), 12, 6);
      ctx.fillStyle = '#ffb347';
      ctx.fill();
    }
  });
  if (app.runOver) {
    button(ctx, app, 'again', cx - 310, py + 452 + 18, 300, 54, 'Descend Again', { primary: true });
    button(ctx, app, 'to-title', cx + 10, py + 452 + 18, 300, 54, 'Title Screen');
  } else {
    button(ctx, app, 'results-next', cx - 150, py + 452 + 18, 300, 54, 'Draft a Relic', { primary: true });
  }
}

function drawOverlay(ctx, app, title, lines) {
  ctx.fillStyle = 'rgba(5,3,12,0.72)';
  ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 340, 120, 600, 470, 'rgba(18,12,30,0.98)');
  text(ctx, title, 640, 172, { size: 36, color: '#fff3c4', align: 'center', weight: 'bold' });
  let y = 224;
  for (const line of lines) {
    y += wrap(ctx, line, 392, y, 496, 23, { size: 16.5, color: INK }) * 23 + 7;
  }
  text(ctx, 'Press H or Esc to close', 640, 556, { size: 14, color: MUTED, align: 'center' });
}

export function drawApp(ctx, app, time) {
  app.hitRects = [];
  if (app.screen === 'title') drawTitle(ctx, app, time);
  else if (app.screen === 'modes') drawModeSelect(ctx, app, time);
  else if (app.screen === 'play') drawPlay(ctx, app, time);
  else if (app.screen === 'draft') drawDraft(ctx, app, time);
  else if (app.screen === 'shop') drawShop(ctx, app, time);
  else if (app.screen === 'results') drawResults(ctx, app, time);
  else drawTitle(ctx, app, time);

  if (app.paused && app.screen === 'play') {
    drawOverlay(ctx, app, 'Paused', [
      'The lantern waits with you.',
      'P or Esc resumes. H shows help. M toggles sound.',
      `Realm: ${app.run.realm.spec.name} · Time ${formatTime(app.run.realm.time)} · Moves ${app.run.realm.moves}`,
    ]);
  } else if (app.help) {
    drawOverlay(ctx, app, 'How to Play', [
      ...TUTORIAL_LINES,
      'Traps: spikes wound, mire slows, rifts teleport, alarm bells summon guardians, snuff vents burn oil.',
      'If your oil runs dry the dark itself starts taking hearts. Find flasks.',
    ]);
  }
}

export { REALMS };

function drawRoomDecor(ctx, realm, time, ox, oy, cs) {
  const pal = realm.spec.palette;
  // Carved rooms get rugs, braziers and banners so open spaces read as places.
  for (const room of realm.maze.rooms || []) {
    const x = ox + room.x * cs;
    const y = oy + room.y * cs;
    const w = room.w * cs;
    const h = room.h * cs;
    ctx.save();
    rr(ctx, x + cs * 0.18, y + cs * 0.18, w - cs * 0.36, h - cs * 0.36, cs * 0.22);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fill();
    ctx.strokeStyle = pal.accent;
    ctx.globalAlpha = 0.4;
    ctx.lineWidth = Math.max(1.4, cs * 0.06);
    ctx.stroke();
    ctx.globalAlpha = 0.28;
    rr(ctx, x + cs * 0.42, y + cs * 0.42, w - cs * 0.84, h - cs * 0.84, cs * 0.18);
    ctx.stroke();
    ctx.globalAlpha = 1;
    // Corner braziers with animated flames.
    const corners = [
      [x + cs * 0.34, y + cs * 0.34], [x + w - cs * 0.34, y + cs * 0.34],
      [x + cs * 0.34, y + h - cs * 0.34], [x + w - cs * 0.34, y + h - cs * 0.34],
    ];
    for (const [bx, by] of corners) {
      ctx.fillStyle = '#2a1c10';
      ctx.beginPath();
      ctx.ellipse(bx, by + cs * 0.12, cs * 0.17, cs * 0.08, 0, 0, Math.PI * 2);
      ctx.fill();
      const flick = 1 + Math.sin(time * 11 + bx * 0.05 + by * 0.03) * 0.16;
      drawGlyph(ctx, 'flame', bx, by - cs * 0.05, cs * 0.34 * flick, '#ffb347');
    }
    ctx.restore();
  }
  // Sparse wall torches along corridors (deterministic by cell hash).
  const { maze } = realm;
  for (let y = 0; y < maze.height; y++) {
    for (let x = 0; x < maze.width; x++) {
      if (hash2(x, y, 41) < 0.93) continue;
      const px = ox + (x + 0.5) * cs;
      const py = oy + (y + 0.5) * cs;
      const glow = ctx.createRadialGradient(px, py, 2, px, py, cs * 1.5);
      glow.addColorStop(0, 'rgba(255,170,70,0.22)');
      glow.addColorStop(1, 'rgba(255,170,70,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(px, py, cs * 1.5, 0, Math.PI * 2); ctx.fill();
      drawGlyph(ctx, 'flame', px, py, cs * 0.4, '#ffcf6b');
    }
  }
}
