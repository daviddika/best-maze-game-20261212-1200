// Seeded deterministic random number generation for Lanterndeep.
// Every realm, draft, guardian patrol and daily run derives from these
// helpers so a seed always reproduces the same descent.

export function hashSeed(value) {
  const text = String(value ?? 'lanterndeep');
  let h1 = 0xdeadbeef ^ text.length;
  let h2 = 0x41c6ce57 ^ text.length;
  for (let i = 0; i < text.length; i++) {
    const ch = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0) * 4294967296 + (h1 >>> 0);
}

export function seedToUint32(value) {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return (Math.floor(Math.abs(value)) >>> 0) || 0x9e3779b9;
  }
  const hashed = hashSeed(value);
  return ((hashed % 4294967296) >>> 0) || 0x9e3779b9;
}

export class Rng {
  constructor(seed = 1) {
    this.state = seedToUint32(seed);
    this.seedLabel = String(seed);
    this.calls = 0;
  }

  // mulberry32 core: tiny, fast, and good enough for level generation.
  next() {
    this.calls++;
    let t = (this.state += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  float(min = 0, max = 1) {
    return min + this.next() * (max - min);
  }

  int(min, max) {
    if (max < min) [min, max] = [max, min];
    return min + Math.floor(this.next() * (max - min + 1));
  }

  range(count) {
    return Math.floor(this.next() * count);
  }

  chance(probability) {
    return this.next() < clamp(probability, 0, 1);
  }

  pick(items) {
    if (!items || items.length === 0) return undefined;
    return items[this.range(items.length)];
  }

  pickWeighted(items, weightOf) {
    let total = 0;
    for (const item of items) total += Math.max(0, weightOf(item));
    if (total <= 0) return this.pick(items);
    let roll = this.next() * total;
    for (const item of items) {
      roll -= Math.max(0, weightOf(item));
      if (roll <= 0) return item;
    }
    return items[items.length - 1];
  }

  shuffle(items) {
    const out = items.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = this.range(i + 1);
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  sample(items, count) {
    return this.shuffle(items).slice(0, Math.min(count, items.length));
  }

  fork(label) {
    return new Rng(`${this.seedLabel}:${label}:${this.int(0, 0xffffffff)}`);
  }

  sign() {
    return this.chance(0.5) ? -1 : 1;
  }

  gaussian(mean = 0, deviation = 1) {
    let u = 0;
    let v = 0;
    while (u === 0) u = this.next();
    while (v === 0) v = this.next();
    return mean + deviation * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }
}

export function makeRng(seed) {
  return new Rng(seed);
}

export function dailySeed(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `daily-${y}-${m}-${d}`;
}

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function smoothstep(t) {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
}
