// The song, played so it still works where the page is restricted (some in-app previews block audio from data: links or media elements).
// 1) a normal <audio> element on a blob: link; 2) if it hasn't started moving after a moment, decode the file and play it through Web Audio instead.
function bytesOf(url) {
  if (url.startsWith('data:')) {
    const b = atob(url.slice(url.indexOf(',') + 1)), u = new Uint8Array(b.length)
    for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i)
    return Promise.resolve(u.buffer)
  }
  return fetch(url).then((r) => r.arrayBuffer())
}

export function createSong(url) {
  let vol = 0, wantPlay = false, mode = 'element', el = null, ctx = null, gain = null, src = null, buf = null, decoding = false, watch = null, starting = null

  const makeElement = async () => {
    let link = url
    try { const ab = await bytesOf(url); link = URL.createObjectURL(new Blob([ab], { type: 'audio/mpeg' })) } catch { /* fall back to the plain link */ }
    el = new Audio(link); el.loop = true; el.volume = vol
    return el
  }

  const startWebAudio = async () => {
    if (mode === 'webaudio' || decoding) return
    mode = 'webaudio'; decoding = true
    try {
      el?.pause()
      ctx ??= new (window.AudioContext || window.webkitAudioContext)()
      gain ??= ctx.createGain(); gain.gain.value = vol; gain.connect(ctx.destination)
      if (!buf) buf = await ctx.decodeAudioData(await bytesOf(url))
      decoding = false
      if (wantPlay) playBuffer()
    } catch { decoding = false }
  }
  const playBuffer = () => {
    if (!buf || src) return
    ctx.resume?.()
    src = ctx.createBufferSource(); src.buffer = buf; src.loop = true; src.connect(gain); src.start()
  }

  return {
    play() {
      wantPlay = true
      return (starting ??= this.begin().finally(() => { starting = null }))
    },
    async begin() {
      if (mode === 'webaudio') { ctx?.resume?.(); playBuffer(); return }
      try {
        if (!el) await makeElement()
        await el.play()
      } catch { startWebAudio(); return }
      clearTimeout(watch)
      // if it claims to play but the clock never moves, the browser is blocking it
      watch = setTimeout(() => { if (wantPlay && mode === 'element' && (!el || el.paused || el.currentTime < 0.2)) startWebAudio() }, 2500)
    },
    pause() {
      wantPlay = false; clearTimeout(watch)
      el?.pause()
      if (src) { try { src.stop() } catch { /* already stopped */ } src.disconnect(); src = null }
    },
    setVolume(v) { vol = v; if (el) el.volume = v; if (gain) gain.gain.value = v },
    get paused() { return mode === 'webaudio' ? !src : !el || el.paused },
    dispose() { this.pause(); ctx?.close?.() },
  }
}
