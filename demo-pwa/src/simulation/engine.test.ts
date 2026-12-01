import assert from 'node:assert/strict'
import test from 'node:test'
import { config } from './config.ts'
import { applyIntervention, createState, effectiveCurrent, injectOverload, power, railStatus, setAuto, systemStatus, tick, totalCurrent } from './engine.ts'
import { forecast, thermalAt } from './forecast.ts'
import type { RailId, State } from './types.ts'

function close(actual: number, expected: number, tolerance = 1e-8) {
  assert.ok(Math.abs(actual - expected) < tolerance, `${actual} ≠ ${expected}`)
}

function rail(state: State, id: RailId = 'B') {
  return state.rails.find(rail => rail.id === id)!
}

function advance(state: State, seconds: number): State {
  for (let second = 0; second < seconds; second++) state = tick(state)
  return state
}

test('electrical totals reconcile from normal through overload and intervention', () => {
  const initial = createState()
  close(totalCurrent(initial.rails), 5.4)
  close(power(totalCurrent(initial.rails)), 64.8)
  const stressed = injectOverload(initial)
  close(rail(stressed).effective, 5.2)
  close(totalCurrent(stressed.rails), 8.8)
  close(power(totalCurrent(stressed.rails)), 105.6)
  const protectedState = applyIntervention(stressed, 'Manual')
  close(rail(protectedState).requested, 5.2)
  close(rail(protectedState).effective, 2.2)
  close(totalCurrent(protectedState.rails), 5.8)
  close(power(totalCurrent(protectedState.rails)), 69.6)
  close(power(totalCurrent(stressed.rails) - totalCurrent(protectedState.rails)), 36)
  for (const id of ['A', 'C'] as const) assert.deepEqual(rail(protectedState, id), rail(initial, id))
})

test('both forecasts share the decision temperature and resolve the overload crossing', () => {
  const state = injectOverload(createState())
  const before = state.pending!.before
  const after = state.pending!.after
  assert.equal(before.points[0].temperature, 39)
  assert.deepEqual(before.points[0], after.points[0])
  close(before.peak, 83, 0.2)
  assert.ok(before.crossing! > 0 && before.crossing! < config.horizon)
  assert.equal(after.crossing, null)
  assert.equal(after.peak, 39)
  assert.equal(state.forecasts.B, before)
  const original = structuredClone(state)
  forecast(rail(state), state.ambient)
  assert.deepEqual(state, original)
})

test('temperature evolves continuously and an off rail cools toward ambient', () => {
  const state = injectOverload(createState())
  const warming = tick(state)
  assert.ok(rail(warming).temperature > rail(state).temperature)
  const applied = applyIntervention(warming, 'Manual')
  assert.equal(rail(applied).temperature, rail(warming).temperature)
  const cooling = tick(applied)
  close(rail(cooling).temperature, thermalAt(rail(applied), state.ambient, 2.2, 1))
  assert.ok(rail(cooling).temperature < rail(applied).temperature)
  const off = { ...rail(state), enabled: false }
  assert.equal(effectiveCurrent(off), 0)
  const offTemperature = thermalAt(off, state.ambient, 0, 1000)
  assert.ok(state.ambient < offTemperature && offTemperature < state.ambient + .01)
})

test('Auto Protect applies exactly once while the sensed temperature is below the limit', () => {
  const state = injectOverload(createState())
  assert.equal(systemStatus(state), 'Risk detected')
  assert.ok(rail(state).temperature < rail(state).warning)
  assert.equal(injectOverload(state), state)
  const pending = advance(state, config.autoDelay - 1)
  assert.equal(pending.interventions.length, 0)
  assert.equal(applyIntervention(pending, 'Automatic'), pending)
  const applied = tick(pending)
  assert.equal(applied.interventions.length, 1)
  assert.equal(applied.interventions[0].mode, 'Automatic')
  assert.equal(applied.interventions[0].at, config.autoDelay)
  assert.equal(applied.interventions[0].initialTemperature, rail(applied).temperature)
  assert.equal(applied.pending, null)
  assert.equal(systemStatus(applied), 'Protected')
  assert.equal(applyIntervention(applied, 'Manual'), applied)
  const later = advance(applied, 650)
  assert.equal(later.interventions.length, 1)
  assert.equal(later.history.length, config.historyLimit)
  assert.deepEqual(later.interventions[0], applied.interventions[0])
  assert.equal(rail(later).cap, 2.2)
})

test('disabling Auto Protect cancels the scheduled action and re-enabling starts a fresh countdown', () => {
  const pending = advance(injectOverload(createState()), 10)
  const waiting = advance(setAuto(pending, false), 35)
  assert.equal(waiting.interventions.length, 0)
  assert.equal(waiting.pending?.due, null)
  const scheduled = setAuto(waiting, true)
  assert.equal(scheduled.pending?.due, waiting.at + config.autoDelay)
  assert.equal(advance(scheduled, config.autoDelay - 1).interventions.length, 0)
  assert.equal(advance(scheduled, config.autoDelay).interventions.length, 1)
})

test('a late manual intervention reports measured heat and estimates cooldown', () => {
  const hot = advance(injectOverload(setAuto(createState(), false)), 170)
  assert.equal(systemStatus(hot), 'Critical')
  assert.equal(railStatus(rail(hot), hot.forecasts.B), 'Critical')
  assert.ok(hot.pending!.after.recovery! > 0)
  const capped = applyIntervention(hot, 'Manual')
  assert.equal(systemStatus(capped), 'Critical')
  assert.equal(capped.interventions[0].after.peak, rail(hot).temperature)
  assert.equal(capped.interventions[0].after.crossing, 0)
  assert.equal(systemStatus(advance(capped, 200)), 'Protected')
})

test('actuation revalidates a stale recommendation and never throttles a critical rail', () => {
  const stressed = injectOverload(createState())
  const changed = { ...stressed, rails: stressed.rails.map(rail => rail.id === 'B' ? { ...rail, enabled: false } : rail) }
  const result = applyIntervention(changed, 'Manual')
  assert.equal(result.interventions.length, 0)
  assert.equal(result.pending, null)
  const critical = { ...stressed, rails: stressed.rails.map(rail => rail.id === 'B' ? { ...rail, priority: 'Critical' as const } : rail) }
  assert.equal(applyIntervention(critical, 'Manual').interventions.length, 0)
})

test('reset is deterministic, pause stops ticks, and events are bounded', () => {
  const original = createState()
  const waiting = injectOverload(original)
  assert.equal(advance({ ...waiting, running: false }, 100).at, waiting.at)
  const reset = createState()
  assert.deepEqual(reset, original)
  assert.equal(advance(reset, config.autoDelay).interventions.length, 0)
  let state = reset
  for (let index = 0; index < 40; index++) state = setAuto(state, !state.auto)
  assert.equal(state.events.length, config.eventLimit)
})
