// An original music-box waltz, synthesised live with the Web Audio API (no audio files, no licences).
const BEAT = 0.62
// Each bar: [bass, chord tones...] and three melody notes (MIDI numbers, 0 = rest).
const BARS = [
  [[48, 60, 64, 67], [76, 79, 84]], [[45, 60, 64, 69], [83, 81, 76]],
  [[41, 60, 65, 69], [77, 81, 84]], [[43, 59, 62, 67], [83, 0, 79]],
  [[40, 59, 64, 67], [79, 83, 88]], [[45, 60, 64, 69], [86, 84, 81]],
  [[38, 57, 62, 65], [77, 81, 86]], [[43, 59, 65, 67], [83, 79, 74]],
]
const freq = (n) => 440 * 2 ** ((n - 69) / 12)

export function createMusic() {
  const ctx = new (window.AudioContext || window.webkitAudioContext)()
  const master = ctx.createGain()
  master.gain.value = 0
  master.connect(ctx.destination)
  const echo = ctx.createDelay(1)
  const feedback = ctx.createGain()
  echo.delayTime.value = BEAT * 0.75
  feedback.gain.value = 0.28
  echo.connect(feedback).connect(echo)
  echo.connect(master)

  function note(n, at, length, level, type = 'sine') {
    const osc = ctx.createOscillator()
    const env = ctx.createGain()
    osc.type = type
    osc.frequency.value = freq(n)
    env.gain.setValueAtTime(0, at)
    env.gain.linearRampToValueAtTime(level, at + 0.02)
    env.gain.exponentialRampToValueAtTime(0.0001, at + length)
    osc.connect(env)
    env.connect(master)
    env.connect(echo)
    osc.start(at)
    osc.stop(at + length + 0.05)
  }

  let bar = 0
  let next = 0
  function schedule() {
    if (next < ctx.currentTime) next = ctx.currentTime + 0.1
    while (next < ctx.currentTime + 1.5) {
      const [[bass, ...chord], melody] = BARS[bar % BARS.length]
      note(bass, next, BEAT * 3, 0.16, 'triangle')
      chord.forEach((n, i) => note(n, next + BEAT * (0.5 + i * 0.5), BEAT * 2.2, 0.05, 'triangle'))
      melody.forEach((n, i) => {
        if (!n) return
        note(n, next + BEAT * i, BEAT * 2.4, 0.11)
        note(n + 12, next + BEAT * i, BEAT * 0.9, 0.022) // bell shimmer
      })
      next += BEAT * 3
      bar += 1
    }
  }
  const timer = null // the synthesised waltz is replaced by the song file (see useMusic.js)

  // ---------- ambience and sound effects (all synthesised, nothing downloaded) ----------
  const amb = ctx.createGain()
  amb.gain.value = 1
  amb.connect(master)
  const sr = ctx.sampleRate
  const noise = (brown) => {
    const buf = ctx.createBuffer(1, sr * 3, sr)
    const d = buf.getChannelData(0)
    let last = 0
    for (let i = 0; i < d.length; i++) {
      const white = Math.random() * 2 - 1
      if (brown) { last = (last + 0.02 * white) / 1.02; d[i] = last * 3.4 } else d[i] = white
    }
    return buf
  }
  const whiteBuf = noise(false)
  const brownBuf = noise(true)
  const src = (buf) => { const n = ctx.createBufferSource(); n.buffer = buf; n.loop = true; n.start(); return n }
  const filt = (type, f, q = 0.7) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b }
  const lfo = (rate, depth, target) => { const o = ctx.createOscillator(); const g = ctx.createGain(); o.frequency.value = rate; g.gain.value = depth; o.connect(g).connect(target); o.start(); return o }

  function layer(build) {
    const out = ctx.createGain()
    out.gain.value = 0
    out.connect(amb)
    const stops = build(out) || []
    out.gain.setTargetAtTime(1, ctx.currentTime, 1.2)
    return () => {
      out.gain.setTargetAtTime(0, ctx.currentTime, 0.6)
      setTimeout(() => { stops.forEach((n) => { try { n.stop?.() } catch { /* already stopped */ } }); out.disconnect() }, 3500)
    }
  }
  const wind = () => layer((out) => {
    const n = src(whiteBuf); const f = filt('bandpass', 480, 0.5); const g = ctx.createGain(); g.gain.value = 0.2
    const h = src(brownBuf); const hf = filt('lowpass', 260); const hg = ctx.createGain(); hg.gain.value = 0.22
    n.connect(f).connect(g).connect(out); h.connect(hf).connect(hg).connect(out)
    return [n, h, lfo(0.13, 0.13, g.gain), lfo(0.08, 260, f.frequency), lfo(0.09, 0.14, hg.gain)]
  })
  const traffic = () => layer((out) => {
    const n = src(brownBuf); const f = filt('lowpass', 240); const g = ctx.createGain(); g.gain.value = 0.34
    const t = src(whiteBuf); const tf = filt('bandpass', 1800, 0.6); const tg = ctx.createGain(); tg.gain.value = 0.03
    n.connect(f).connect(g).connect(out); t.connect(tf).connect(tg).connect(out)
    return [n, t, lfo(0.2, 0.08, g.gain), lfo(0.31, 0.012, tg.gain)]
  })
  const jet = () => layer((out) => {
    const n = src(brownBuf); const f = filt('lowpass', 520); const g = ctx.createGain(); g.gain.value = 0.34
    const hiss = src(whiteBuf); const hf = filt('highpass', 3500); const hg = ctx.createGain(); hg.gain.value = 0.012
    const hum = ctx.createOscillator(); hum.type = 'sawtooth'; hum.frequency.value = 92
    const humF = filt('lowpass', 240); const humG = ctx.createGain(); humG.gain.value = 0.025
    n.connect(f).connect(g).connect(out); hiss.connect(hf).connect(hg).connect(out); hum.connect(humF).connect(humG).connect(out); hum.start()
    return [n, hiss, hum, lfo(0.09, 0.03, g.gain)]
  })
  const crowd = (level = 0.07) => layer((out) => {
    const n = src(whiteBuf); const f = filt('bandpass', 650, 0.8); const g = ctx.createGain(); g.gain.value = level
    const n2 = src(brownBuf); const f2 = filt('lowpass', 300); const g2 = ctx.createGain(); g2.gain.value = level * 1.6
    n.connect(f).connect(g).connect(out); n2.connect(f2).connect(g2).connect(out)
    return [n, n2, lfo(0.35, level * 0.5, g.gain), lfo(1.7, 120, f.frequency)]
  })
  const crickets = () => layer((out) => {
    const stops = []
    for (const [hz, rate, level] of [[4300, 27, 0.011], [4700, 31, 0.008], [3900, 24, 0.007]]) {
      const o = ctx.createOscillator(); o.frequency.value = hz
      const g = ctx.createGain(); g.gain.value = level / 2
      o.connect(g).connect(out); o.start()
      const chirp = ctx.createOscillator(); chirp.frequency.value = rate
      const cg = ctx.createGain(); cg.gain.value = level / 2
      chirp.connect(cg).connect(g.gain); chirp.start()
      stops.push(o, chirp, lfo(1.9 + hz / 9000, level / 2, g.gain))
    }
    return stops
  })

  function env(node, at, attack, hold, level) {
    node.gain.setValueAtTime(0.0001, at)
    node.gain.exponentialRampToValueAtTime(level, at + attack)
    node.gain.exponentialRampToValueAtTime(0.0001, at + attack + hold)
  }
  function burst(at, hold, level, type, f0, f1, q = 0.7, buf = whiteBuf) {
    const n = ctx.createBufferSource(); n.buffer = buf
    const f = filt(type, f0, q); const g = ctx.createGain()
    f.frequency.setValueAtTime(f0, at); f.frequency.exponentialRampToValueAtTime(f1, at + hold)
    env(g, at, 0.012, hold, level)
    n.connect(f).connect(g).connect(master)
    n.start(at, Math.random() * 2); n.stop(at + hold + 0.1)
  }
  function tone(hz, at, hold, level, type = 'sine', dest = master) {
    const o = ctx.createOscillator(); const g = ctx.createGain()
    o.type = type; o.frequency.value = hz
    env(g, at, 0.01, hold, level)
    o.connect(g).connect(dest); o.start(at); o.stop(at + hold + 0.1)
  }
  const FX = {
    tick: (t) => tone(1500, t, 0.05, 0.05),
    step: (t) => burst(t, 0.09, 0.2, 'lowpass', 420, 90, 0.7, brownBuf),
    ding: (t) => { tone(1318, t, 0.9, 0.07); tone(1318 * 2, t, 0.5, 0.02) },
    chime: (t) => { tone(659, t, 1.6, 0.1); tone(523, t + 0.6, 2.2, 0.1); tone(659 * 2, t, 0.8, 0.015) },
    bell: (t) => [0, 1.8].forEach((d) => [[110, 1], [220, 0.7], [264, 0.4], [330, 0.3]].forEach(([hz, l]) => tone(hz, t + d, 4, 0.07 * l))),
    flyby: (t) => { burst(t, 5, 0.32, 'bandpass', 250, 1700, 0.8, brownBuf); burst(t + 1.4, 4.5, 0.25, 'bandpass', 1900, 220, 0.7, whiteBuf) },
    sparkle: (t) => [84, 88, 91, 96, 100, 103].forEach((n, i) => { tone(freq(n), t + i * 0.07, 0.9, 0.035); tone(freq(n - 12), t + i * 0.07, 1.4, 0.03, 'triangle') }),
    yes: (t) => [60, 64, 67, 72, 76].forEach((n, i) => { tone(freq(n), t + i * 0.09, 3.2, 0.06, 'triangle'); tone(freq(n + 12), t + i * 0.09, 2, 0.015) }),
    car: (t) => { const d = 2.2 + Math.random() * 1.6; burst(t, d, 0.22, 'bandpass', 380, 900, 0.9, brownBuf); burst(t + d * 0.45, d, 0.2, 'bandpass', 900, 260, 0.9, brownBuf); burst(t, d * 1.6, 0.05, 'highpass', 2500, 1800) },
    horn: (t) => { const hz = [392, 330, 440][Math.floor(Math.random() * 3)]; tone(hz, t, 0.5, 0.025, 'sawtooth'); tone(hz * 1.26, t, 0.5, 0.02, 'sawtooth') },
    pop: (t) => burst(t, 0.12, 0.09, 'highpass', 1500, 700),
    boom: (t) => {
      burst(t, 1.5, 0.38, 'lowpass', 520, 45, 0.7, brownBuf)
      const o = ctx.createOscillator(); const g = ctx.createGain(); o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(34, t + 0.7)
      env(g, t, 0.01, 0.9, 0.26); o.connect(g).connect(master); o.start(t); o.stop(t + 1)
      for (let i = 0; i < 9; i++) burst(t + 0.25 + Math.random() * 0.9, 0.05, 0.07, 'highpass', 3000, 2000)
    },
  }
  const fx = (name) => { try { FX[name]?.(ctx.currentTime + 0.02) } catch { /* sound is a bonus */ } }

  // one set of layers per place, crossfaded as the story moves
  const PLACES = {
    london: [wind, traffic],
    air: [jet],
    airport: [() => crowd(0.08), () => layer((o) => { const n = src(brownBuf); const f = filt('lowpass', 140); const g = ctx.createGain(); g.gain.value = 0.12; n.connect(f).connect(g).connect(o); return [n] })],
    eye: [wind, () => crowd(0.04)],
    chennai: [crickets, () => crowd(0.03)],
  }
  let layers = []
  let current = ''
  let pops = null
  function setPlace(name) {
    if (name === current) return
    current = name
    layers.forEach((stop) => stop())
    layers = (PLACES[name] || []).map((make) => make())
    clearInterval(pops)
    if (name === 'london') {
      pops = setInterval(() => { fx('car'); if (Math.random() < 0.3) setTimeout(() => fx('horn'), 1200 + Math.random() * 1500) }, 3200)
      setTimeout(() => fx('car'), 500)
    } else if (name === 'chennai') pops = setInterval(() => { if (Math.random() < 0.6) fx('pop') }, 2600)
  }

  return {
    resume: () => ctx.resume(),
    setPlace,
    fx,
    setVolume(v) {
      master.gain.cancelScheduledValues(ctx.currentTime)
      master.gain.setTargetAtTime(v, ctx.currentTime, 0.4)
    },
    dispose() {
      clearInterval(pops)
      ctx.close()
    },
  }
}
