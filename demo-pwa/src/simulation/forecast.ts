import { config } from './config.ts'
import type { Forecast, Rail } from './types.ts'

export function thermalAt(rail: Rail, ambient: number, current: number, elapsed: number) {
  const equilibrium = ambient + rail.k * current ** 2
  return equilibrium + (rail.temperature - equilibrium) * Math.exp(-elapsed / rail.tau)
}

export function forecast(rail: Rail, ambient: number, current = rail.effective): Forecast {
  const points = Array.from({ length: config.horizon / config.forecastStep + 1 }, (_, index) => {
    const seconds = index * config.forecastStep
    return { seconds, temperature: seconds === 0 ? rail.temperature : thermalAt(rail, ambient, current, seconds) }
  })
  const first = points[0]
  let crossing: number | null = first.temperature >= rail.warning ? 0 : null
  let recovery: number | null = null

  for (let index = 1; index < points.length; index++) {
    const previous = points[index - 1]
    const next = points[index]
    if (crossing === null && next.temperature >= rail.warning) {
      crossing = previous.seconds + config.forecastStep * (rail.warning - previous.temperature) / (next.temperature - previous.temperature)
    }
    if (recovery === null && previous.temperature >= rail.warning && next.temperature < rail.warning) {
      recovery = previous.seconds + config.forecastStep * (rail.warning - previous.temperature) / (next.temperature - previous.temperature)
    }
  }
  return { points, peak: Math.max(...points.map(point => point.temperature)), crossing, recovery }
}
