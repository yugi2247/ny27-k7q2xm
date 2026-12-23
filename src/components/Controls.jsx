export function MusicControl({ music }) {
  return (
    <div className="music">
      <button onClick={music.toggle} aria-pressed={music.on}>{music.on ? '♫ Sound on' : '♫ Sound off'}</button>
      {music.on && <input type="range" min="0" max="1" step="0.05" value={music.volume} aria-label="Volume" onChange={(e) => music.setVolume(+e.target.value)} />}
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
