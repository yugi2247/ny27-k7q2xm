import { useState } from 'react'

export function MusicControl({ music }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="music">
      <div className="music-row">
        <button onClick={music.toggle} aria-pressed={music.on}>{music.on ? '♫ Sound on' : '♫ Sound off'}</button>
        {music.on && <button className="mix" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label="Sound mixer">🎚</button>}
      </div>
      {music.on && open && (
        <div className="mixer">
          <label>Song <input type="range" min="0" max="1" step="0.05" value={music.songVolume} aria-label="Song volume" onChange={(e) => music.setSongVolume(+e.target.value)} /></label>
          <label>Around us <input type="range" min="0" max="1" step="0.05" value={music.volume} aria-label="Surrounding sounds volume" onChange={(e) => music.setVolume(+e.target.value)} /></label>
        </div>
      )}
    </div>
  )
}

export function Nav({ step, total, onBack, onNext, nextLabel }) {
  return (
    <nav className="nav">
      <button onClick={onBack} className="quiet">Back</button>
      <div className="dots" aria-label={`Part ${step} of ${total}`}>
        {Array.from({ length: total }, (_, i) => <i key={i} className={i < step ? 'on' : ''} />)}
      </div>
      {onNext ? <button onClick={onNext}>{nextLabel}</button> : <span className="spacer" />}
    </nav>
  )
}
