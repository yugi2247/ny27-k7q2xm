// The kiss after the yes. Mixamo's two kiss clips are a pair: Kiss_1 for him, Kiss for her.
export const KISS_YAW = 1.4 // each turns this far towards the other (radians)
export const KISS_START = { him: 2200, her: 2200 } // ms after the scene begins, once they have moved together and turned
export const KISS_X = { him: '32%', her: '-17%' } // how close they stand, as a share of an actor's width

// The kiss runs on one shared clock (ms since the celebrate scene began) so both of them hit every beat together.
export const KISS_T = {
  clip: 2200, // after they have moved together and turned, the recorded lean-in starts
  armsFrom: 3000, armsTo: 5200, // her arms round his neck, his round her waist
  kissFrom: 5000, kissTo: 6200, // faces meet, heads tilted in opposite directions
  partFrom: 9600, partTo: 10800, // gentle separation (the embrace stays)
}
let started = null
export const setKissStart = (v) => { started = v }
export function kissTime() {
  if (import.meta.env.DEV && window.__kt != null) return window.__kt
  return started == null ? -1 : performance.now() - started
}
export const smooth = (t, a, b) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x) }
