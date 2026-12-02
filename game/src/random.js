// PRISM RUSH — deterministic random numbers. mulberry32, small and fast, so a
// seed always replays the same spawns: screenshots are reproducible frames.
export class RNG {
  constructor(seed = 1) {
    this.setSeed(seed);
  }

  setSeed(seed) {
    this.state = (seed >>> 0) || 1;
  }

  /** Next float in [0, 1). */
  next() {
    let t = (this.state += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /** Float in [min, max). */
  range(min, max) {
    return min + this.next() * (max - min);
  }

  /** Integer in [min, max] inclusive. */
  int(min, max) {
    return Math.floor(this.range(min, max + 1));
  }

  /** One element of an array. */
  pick(list) {
    return list[Math.floor(this.next() * list.length)];
  }

  /** Angle in radians, uniform over the circle. */
  angle() {
    return this.next() * Math.PI * 2;
  }

  /** Point uniformly inside a disc of radius r. */
  disc(r) {
    const a = this.angle();
    const d = Math.sqrt(this.next()) * r;
    return { x: Math.cos(a) * d, z: Math.sin(a) * d };
  }
}
