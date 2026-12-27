import { useCallback, useEffect, useRef, useState } from 'react'
import { createMusic } from './music'
import songUrl from '../assets/song2.mp3'

export function useMusic() {
  const engine = useRef(null)
  const [on, setOn] = useState(false)
  const [volume, setVolume] = useState(0.15)      // surrounding sounds and effects (kept low so the song leads)
  const [songVolume, setSongVolume] = useState(1)   // the song, at full volume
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

  useEffect(() => { engine.current?.setVolume(on ? volume : 0) }, [on, volume])

  useEffect(() => {
    const a = song.current
    if (!a) return
    a.volume = on ? songVolume : 0
    if (!on) a.pause(); else if (a.paused) a.play().catch(() => {})
  }, [on, songVolume])

  // if the phone refused to start the song the first time, the next touch starts it
  useEffect(() => {
    if (!on) return
    const kick = () => { const a = song.current; if (a && a.paused) a.play().catch(() => {}) }
    window.addEventListener('pointerdown', kick)
    return () => window.removeEventListener('pointerdown', kick)
  }, [on])

  useEffect(() => () => { engine.current?.dispose(); engine.current = null; song.current?.pause(); song.current = null }, [])

  // Ambient sound for the current place, and one-off effects. Both stay silent until the sound is on.
  const setPlace = useCallback((name) => { place.current = name; engine.current?.setPlace(name) }, [])
  const fx = useCallback((name) => engine.current?.fx(name), [])

  return { setPlace, fx, on, volume, setVolume, songVolume, setSongVolume, toggle: () => (on ? setOn(false) : start()), start }
}
