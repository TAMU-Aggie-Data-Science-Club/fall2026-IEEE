import { power } from '../simulation/engine'
import type { State } from '../simulation/types'
import { Icon } from './Icon'
import { thresholdText } from './ThermalChart'

export function RecommendationPanel({ state, onApply }: { state: State; onApply: () => void }) {
  const pending = state.pending
  const action = state.interventions.at(-1)
  const rail = state.rails.find(rail => rail.id === (pending?.railId ?? action?.railId))
  const countdown = pending?.due != null ? Math.ceil((pending.due - state.at) / state.speed) : null
  const hot = rail && rail.temperature >= rail.warning
  const critical = rail && rail.temperature >= rail.critical
  const liveForecast = rail && state.forecasts[rail.id]
  const tone = critical ? 'danger' : pending || hot ? 'warning' : action ? 'success' : 'normal'

  return <section className={`panel recommendation tone-${tone}`} aria-labelledby="recommendation-title">
    <div className="panel-heading">
      <div className="heading-main">
        <span className="heading-icon"><Icon name={pending ? 'warning' : 'shield'} size={19}/></span>
        <div><h2 id="recommendation-title">{pending ? 'Intervention recommended' : action ? 'Intervention applied' : 'Protection monitoring'}</h2>
          <p>{pending ? `Rail ${pending.railId} · ${hot ? 'Above thermal limit' : 'Thermal risk forecast'}` :
            action ? `Rail ${action.railId} · ${action.mode} load cap` : 'All rails within forecast limits'}</p></div>
      </div>
    </div>
    {pending && rail ? <>
      <p className="recommendation-copy">At {rail.effective.toFixed(1)} A, Rail {rail.id} is forecast to peak at <strong>{pending.before.peak.toFixed(1)} °C</strong>. Cap it at <strong>{pending.cap.toFixed(1)} A</strong>{hot && pending.after.recovery !== null
        ? ` to cool below ${rail.warning} °C in about ${Math.ceil(pending.after.recovery)} simulated seconds.`
        : ` to keep the forecast below ${rail.warning} °C.`}</p>
      <div className="recommendation-action">
        <div className="countdown">
          {countdown !== null && <Icon name="clock" size={16}/>}
          <span>{countdown !== null ? `Auto in ${countdown} s` : 'Manual mode'}<small>Limit {thresholdText(pending.before.crossing).toLowerCase()}{pending.before.crossing ? ' simulated' : ''}</small></span>
        </div>
        <button className="apply-button" onClick={onApply}>Apply intervention</button>
      </div>
    </> : action && rail && liveForecast ? <>
      <p className="recommendation-copy">{hot
        ? `Rail ${rail.id} is still above ${rail.warning} °C. ${liveForecast.recovery !== null ? `Cooling below the limit in about ${Math.ceil(liveForecast.recovery)} simulated seconds.` : 'The live forecast stays above the limit.'}`
        : `Rail ${rail.id}’s cap remains active. Its live forecast is below ${rail.warning} °C.`}</p>
      <div className="action-metrics">
        <div><span>Rail current</span><strong>{action.beforeCurrent.toFixed(1)} → {action.afterCurrent.toFixed(1)} A</strong></div>
        <div><span>Power reduced</span><strong>{power(action.beforeCurrent - action.afterCurrent).toFixed(0)} W</strong></div>
        <div><span>Peak reduced</span><strong>{(action.before.peak - action.after.peak).toFixed(1)} °C</strong></div>
      </div>
    </> : <p className="recommendation-copy">Tap <strong>Inject overload</strong> to see ENTROPY in action.</p>}
  </section>
}
