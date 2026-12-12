// Seeded random number generator: every run is reproducible from its seed,
// and the screenshot states use fixed seeds so they render identically.
export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  function nextFloat() {
    state ^= state << 13; state >>>= 0;
    state ^= state >> 17;
    state ^= state << 5; state >>>= 0;
    return state / 4294967296;
  }
  return {
    float: nextFloat,
    int(min, max) { return min + Math.floor(nextFloat() * (max - min + 1)); },
    pick(list) { return list[Math.floor(nextFloat() * list.length)]; },
    chance(p) { return nextFloat() < p; },
    shuffle(list) {
      const out = list.slice();
      for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(nextFloat() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
      }
      return out;
    },
    sample(list, count) { return this.shuffle(list).slice(0, count); },
  };
}

export function seedFromText(text) {
  let hash = 2166136261;
  for (const ch of String(text)) {
    hash ^= ch.codePointAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}
