import { useCallback, useEffect, useRef, useState } from 'react'
import { createMusic } from './music'
import songUrl from '../assets/song.mp3'

const SONG_LEVEL = 0.28 // the song sits quietly under the story

export function useMusic() {
  const engine = useRef(null)
  const [on, setOn] = useState(false)
  const [volume, setVolume] = useState(0.6)
  const place = useRef('')
  const song = useRef(null)

  // Only ever called from a click, so nothing plays before she touches the page.
  const start = useCallback(() => {
    try {
      engine.current ??= createMusic()
      engine.current.resume()
      engine.current.setPlace(place.current)
      if (!song.current) { song.current = new Audio(songUrl); song.current.loop = true; song.current.volume = 0 }
      song.current.play().catch(() => {})
      setOn(true)
    } catch {
      setOn(false)
    }
  }, [])

  useEffect(() => {
    engine.current?.setVolume(on ? volume : 0)
    const a = song.current
    if (!a) return
    a.volume = on ? Math.min(1, volume * SONG_LEVEL) : 0
    if (!on) a.pause(); else if (a.paused) a.play().catch(() => {})
  }, [on, volume])
  useEffect(() => () => { engine.current?.dispose(); engine.current = null; song.current?.pause(); song.current = null }, [])

  // Ambient sound for the current place, and one-off effects. Both stay silent until the sound is on.
  const setPlace = useCallback((name) => { place.current = name; engine.current?.setPlace(name) }, [])
  const fx = useCallback((name) => engine.current?.fx(name), [])

  return { setPlace, fx, on, volume, setVolume, toggle: () => (on ? setOn(false) : start()), start }
}
