import { Component } from 'react'

// If a 3D model or WebGL is unavailable, the illustrated version stands in for a moment,
// then the 3D character is tried again (a phone often frees up graphics memory a second later).
export class Fallback extends Component {
  state = { failed: false, tries: 0 }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch(error) {
    console.warn('3D character could not load, showing the drawing instead.', error)
    if (this.state.tries < 3) this.timer = setTimeout(() => this.setState((s) => ({ failed: false, tries: s.tries + 1 })), 1800)
  }
  componentWillUnmount() { clearTimeout(this.timer) }
  render() { return this.state.failed ? this.props.spare : this.props.children }
}
