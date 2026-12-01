import { config, initialRails } from './config.ts'
import { recommend } from './controller.ts'
import { forecast, thermalAt } from './forecast.ts'
import type { Forecast, Rail, RailId, Sample, State } from './types.ts'

export const power = (current: number) => config.voltage * current
export const totalCurrent = (rails: Rail[]) => rails.reduce((total, rail) => total + rail.effective, 0)
export const effectiveCurrent = (rail: Rail) => rail.enabled ? Math.min(rail.requested, rail.cap ?? Infinity) : 0

function forecasts(rails: Rail[], ambient: number) {
  return Object.fromEntries(rails.map(rail => [rail.id, forecast(rail, ambient)])) as Record<RailId, Forecast>
}

function sample(at: number, rails: Rail[]): Sample {
  const temperatures = Object.fromEntries(rails.map(rail => [rail.id, rail.temperature])) as Sample['temperatures']
  return { at, temperatures }
}

function log(state: State, ...messages: string[]): State {
  const entries = messages.map(message => ({ at: state.at, message })).reverse()
  return { ...state, events: [...entries, ...state.events].slice(0, config.eventLimit) }
}

export function createState(): State {
  const rails = initialRails()
  return {
    at: 0, running: true, speed: config.speed, ambient: config.ambient, rails, scenario: 'normal',
    auto: true, forecasts: forecasts(rails, config.ambient), pending: null, interventions: [],
    history: [sample(0, rails)], events: [{ at: 0, message: 'Simulation initialized' }],
  }
}

function evaluate(state: State): State {
  const pending = recommend(state)
  if (pending && pending.railId !== state.pending?.railId) {
    return log({ ...state, pending },
      `Rail ${pending.railId} thermal limit crossing forecast`,
      `Load cap recommended: ${pending.cap.toFixed(1)} A`)
  }
  if (!pending && state.pending) return log({ ...state, pending }, 'Pending recommendation cleared')
  return { ...state, pending }
}

export function injectOverload(state: State): State {
  if (state.scenario === 'overload') return state
  const rails = state.rails.map(rail => {
    if (rail.id !== 'B') return rail
    const overloaded = { ...rail, requested: config.overloadCurrent }
    return { ...overloaded, effective: effectiveCurrent(overloaded) }
  })
  return evaluate(log({ ...state, rails, scenario: 'overload', forecasts: forecasts(rails, state.ambient) },
    `Rail B load increased to ${config.overloadCurrent.toFixed(1)} A`))
}

export function setAuto(state: State, auto: boolean): State {
  if (auto === state.auto) return state
  return evaluate(log({ ...state, auto }, `Auto Protect ${auto ? 'enabled' : 'disabled'}`))
}

export function applyIntervention(state: State, mode: 'Automatic' | 'Manual'): State {
  if (!state.pending) return state
  const currentState = { ...state, forecasts: forecasts(state.rails, state.ambient) }
  const pending = recommend(currentState)
  if (!pending || pending.railId !== state.pending.railId || pending.cap !== state.pending.cap) return evaluate(currentState)
  if (mode === 'Automatic' && (!state.auto || pending.due === null || pending.due > state.at)) return state

  const rail = state.rails.find(candidate => candidate.id === pending.railId)!
  const capped = { ...rail, cap: pending.cap }
  capped.effective = effectiveCurrent(capped)
  const rails = state.rails.map(candidate => candidate.id === rail.id ? capped : candidate)
  const action = {
    railId: rail.id, at: state.at, mode, initialTemperature: rail.temperature, ambient: state.ambient,
    beforeCurrent: rail.effective, afterCurrent: capped.effective, before: pending.before, after: pending.after,
    history: state.history.filter(point => point.at >= state.at - config.chartHistory),
  }
  return log({
    ...state, rails, forecasts: forecasts(rails, state.ambient), pending: null,
    interventions: [...state.interventions, action].slice(-config.eventLimit),
  }, `${mode} intervention applied to Rail ${rail.id}`,
  pending.after.recovery === null ? 'Forecast below limit' : 'Cooldown below the limit forecast')
}

export function tick(state: State): State {
  if (!state.running) return state
  const at = state.at + config.step
  const rails = state.rails.map(rail => ({
    ...rail,
    temperature: thermalAt(rail, state.ambient, rail.effective, config.step),
  }))
  const next = evaluate({ ...state, at, rails, forecasts: forecasts(rails, state.ambient),
    history: [...state.history, sample(at, rails)].slice(-config.historyLimit),
  })
  if (next.pending?.due != null && next.pending.due <= at) return applyIntervention(next, 'Automatic')
  return next
}

export function railStatus(rail: Rail, prediction: Forecast) {
  if (!rail.enabled || rail.effective === 0) return 'Off'
  if (rail.temperature >= rail.critical) return 'Critical'
  if (rail.temperature >= rail.warning) return 'Hot'
  if (prediction.crossing !== null) return 'At risk'
  return rail.cap === null ? 'Normal' : 'Protected'
}

export function systemStatus(state: State) {
  const statuses = state.rails.map(rail => railStatus(rail, state.forecasts[rail.id]))
  if (statuses.includes('Critical')) return 'Critical'
  if (statuses.includes('At risk') || state.rails.some((rail, index) =>
    statuses[index] === 'Hot' && (rail.cap === null || state.forecasts[rail.id].recovery === null))) return 'Risk detected'
  if (statuses.includes('Hot')) return 'Mitigating'
  return statuses.includes('Protected') ? 'Protected' : 'Normal'
}
