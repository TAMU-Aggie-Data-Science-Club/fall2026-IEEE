import type { Rail } from './types.ts'

export const config = {
  voltage: 12,
  ambient: 25,
  speed: 10,
  step: 1,
  horizon: 300,
  forecastStep: 5,
  autoDelay: 30,
  overloadCurrent: 5.2,
  historyLimit: 600,
  eventLimit: 24,
  refreshMs: 100,
  maxCatchUpMs: 400,
  chartHistory: 90,
} as const

const thermal = { k: 2.2, tau: 90, warning: 65, critical: 75 }
const defaults = { ...thermal, enabled: true, cap: null }

export function initialRails(): Rail[] {
  return [
    { ...defaults, id: 'A', load: 'Critical load', priority: 'Critical', requested: 2.2, effective: 2.2, temperature: 38, candidateCap: null },
    { ...defaults, id: 'B', load: 'Variable load', priority: 'Deferrable', requested: 1.8, effective: 1.8, temperature: 39, candidateCap: 2.2 },
    { ...defaults, id: 'C', load: 'Auxiliary load', priority: 'Flexible', requested: 1.4, effective: 1.4, temperature: 35, candidateCap: null },
  ]
}
