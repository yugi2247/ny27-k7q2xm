import { useCallback, useEffect, useRef, useState } from 'react'
import { createMusic } from './music'

export function useMusic() {
  const engine = useRef(null)
  const [on, setOn] = useState(false)
  const [volume, setVolume] = useState(0.6)
  const place = useRef('')

  // Only ever called from a click, so nothing plays before she touches the page.
  const start = useCallback(() => {
    try {
      engine.current ??= createMusic()
      engine.current.resume()
      engine.current.setPlace(place.current)
      setOn(true)
    } catch {
      setOn(false)
    }
  }, [])

  useEffect(() => { engine.current?.setVolume(on ? volume : 0) }, [on, volume])
  useEffect(() => () => { engine.current?.dispose(); engine.current = null }, [])

  // Ambient sound for the current place, and one-off effects. Both stay silent until the sound is on.
  const setPlace = useCallback((name) => { place.current = name; engine.current?.setPlace(name) }, [])
  const fx = useCallback((name) => engine.current?.fx(name), [])

  return { setPlace, fx, on, volume, setVolume, toggle: () => (on ? setOn(false) : start()), start }
}
