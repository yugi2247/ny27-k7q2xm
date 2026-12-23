import { Component } from 'react'

// If a 3D model or WebGL is unavailable, the illustrated version still tells the story.
export class Fallback extends Component {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch(error) { console.warn('3D character could not load, showing the drawing instead.', error) }
  render() { return this.state.failed ? this.props.spare : this.props.children }
}
