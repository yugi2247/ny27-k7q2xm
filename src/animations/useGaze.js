import { useEffect, useState } from 'react'

// Alternates between looking at each other and looking out, for natural eye contact.
export function useGaze() {
  const [together, setTogether] = useState(true)
  useEffect(() => {
    const t = setTimeout(() => setTogether((v) => !v), together ? 3400 : 2200)
    return () => clearTimeout(t)
  }, [together])
  return together
}
