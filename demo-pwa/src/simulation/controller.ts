import { config } from './config.ts'
import { forecast } from './forecast.ts'
import type { Recommendation, State } from './types.ts'

export function recommend(state: State): Recommendation | null {
  const candidates: Recommendation[] = []
  for (const rail of state.rails) {
    const cap = rail.candidateCap
    const before = state.forecasts[rail.id]
    if (!rail.enabled || rail.priority !== 'Deferrable' || rail.cap !== null ||
        cap === null || cap >= rail.effective || before.crossing === null) continue

    const after = forecast(rail, state.ambient, cap)
    const adequatelyMitigated = rail.temperature >= rail.warning
      ? after.recovery !== null
      : after.crossing === null
    if (!adequatelyMitigated) continue

    const due = state.auto
      ? (state.pending?.railId === rail.id ? state.pending.due : null) ?? state.at + config.autoDelay
      : null
    candidates.push({ railId: rail.id, cap, before, after, due })
  }

  candidates.sort((a, b) => (a.before.crossing ?? Infinity) - (b.before.crossing ?? Infinity) ||
    a.railId.localeCompare(b.railId))
  return candidates[0] ?? null
}
