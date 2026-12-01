import { useEffect, useState } from 'react'
import { config } from './config.ts'
import { createState, tick } from './engine.ts'

export function useSimulation() {
  const [state, setState] = useState(createState)

  useEffect(() => {
    let previous = performance.now()
    let accumulator = 0
    const clearTime = () => {
      previous = performance.now()
      accumulator = 0
    }
    const timer = window.setInterval(() => {
      if (document.hidden || !state.running) return
      const now = performance.now()
      accumulator += Math.min(now - previous, config.maxCatchUpMs) * state.speed / 1000
      previous = now
      const steps = Math.floor(accumulator / config.step)
      if (steps === 0) return
      accumulator -= steps * config.step
      setState(current => {
        let next = current
        for (let step = 0; step < steps; step++) next = tick(next)
        return next
      })
    }, config.refreshMs)

    document.addEventListener('visibilitychange', clearTime)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', clearTime)
    }
  }, [state.running, state.speed])

  return [state, setState] as const
}
