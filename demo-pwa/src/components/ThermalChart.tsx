import { config } from '../simulation/config'
import type { Rail, State } from '../simulation/types'
import { Icon } from './Icon'

export function thresholdText(crossing: number | null) {
  if (crossing === null) return 'Not within 5 min'
  if (crossing === 0) return 'At or above limit'
  return `In ${Math.ceil(crossing)} s`
}

export function elapsedText(seconds: number) {
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
}

export function ThermalChart({ state, rail }: { state: State; rail: Rail }) {
  const decision = state.interventions.filter(action => action.railId === rail.id).at(-1)
  const pending = state.pending?.railId === rail.id ? state.pending : null
  const baseline = decision?.before ?? state.forecasts[rail.id]
  const mitigation = decision?.after ?? pending?.after
  const at = decision?.at ?? state.at
  const trend = decision?.history ?? state.history.filter(point => point.at >= at - config.chartHistory)
  const temperatures = [rail.warning, ...trend.map(point => point.temperatures[rail.id]),
    ...baseline.points.map(point => point.temperature), ...(mitigation?.points.map(point => point.temperature) ?? [])]
  const observedMinimum = Math.min(...temperatures)
  const minimum = observedMinimum >= 25 ? 25 : Math.floor(observedMinimum / 10) * 10
  const maximum = Math.max(90, Math.ceil(Math.max(...temperatures) / 10) * 10)
  const bottom = 140
  const top = 18
  const left = 30
  const now = 103
  const right = 326
  const y = (temperature: number) => bottom - (temperature - minimum) / (maximum - minimum) * (bottom - top)
  const x = (seconds: number) => seconds < 0
    ? now + seconds / config.chartHistory * (now - left)
    : now + seconds / config.horizon * (right - now)
  const historyPath = trend.map((point, i) => `${i === 0 ? 'M' : 'L'}${x(point.at - at)},${y(point.temperatures[rail.id])}`).join(' ')
  const line = (forecast: typeof baseline) => forecast.points
    .map((point, index) => `${index ? 'L' : 'M'}${x(point.seconds)},${y(point.temperature)}`).join(' ')
  const live = state.forecasts[rail.id]
  const warning = baseline.crossing !== null
  const peakLabel = decision ? 'Decision peak' : 'Forecast peak'
  const peak = mitigation ? `${baseline.peak.toFixed(1)} → ${mitigation.peak.toFixed(1)} °C` : `${baseline.peak.toFixed(1)} °C`
  const yTicks = [maximum, 70, 50, minimum]

  return <section className="panel forecast" aria-labelledby="forecast-title">
    <div className="panel-heading">
      <div className="heading-main">
        <span className="heading-icon"><Icon name="activity" size={19}/></span>
        <div><h2 id="forecast-title">Thermal forecast</h2><p>Rail {rail.id} · Illustrative model</p></div>
      </div>
      <span className="horizon">5 MIN</span>
    </div>
    {decision && <p className="chart-context">Decision at {elapsedText(decision.at)} · Live now {rail.temperature.toFixed(1)} °C</p>}
    <svg className="thermal-chart" role="img" aria-label={`Rail ${rail.id} ${decision ? 'decision-time' : 'live'} thermal forecast. Peak ${peak}. Warning limit ${rail.warning} degrees Celsius.`}
      viewBox="0 0 340 165">
      <text x="2" y="12">°C</text>
      {yTicks.map(value => <g key={value}><path className="chart-grid" d={`M${left} ${y(value)} H${right}`}/><text x="2" y={y(value) + 4}>{value}°</text></g>)}
      <line className="chart-limit" x1={left} x2={right} y1={y(rail.warning)} y2={y(rail.warning)}/>
      <text className="limit-label" x={right - 2} y={y(rail.warning) - 5} textAnchor="end">{rail.warning}° LIMIT</text>
      <line className="chart-now" x1={now} x2={now} y1={top} y2={bottom}/>
      <path className="chart-line chart-history" d={historyPath}/>
      <path className={`chart-line chart-projection ${warning ? 'chart-risk' : decision || rail.cap !== null ? 'chart-mitigated' : 'chart-normal'}`} d={line(baseline)}/>
      {mitigation && <path className="chart-line chart-projection chart-mitigated" d={line(mitigation)}/>}
      <circle cx={now} cy={y(baseline.points[0].temperature)} r="4" className="chart-marker"/>
      <text x={left} y="159">−{config.chartHistory} s</text>
      <text x={now} y="159" textAnchor="middle">{decision ? 'Decision' : 'Now'}</text>
      <text x={right} y="159" textAnchor="end">+5 min</text>
    </svg>
    <div className="chart-legend">
      <span><i className="legend-line history-key"/>History</span>
      <span><i className={`legend-line forecast-key ${warning ? 'risk-key' : ''}`}/>{mitigation ? 'Without cap' : rail.cap !== null ? 'Protected forecast' : 'Hold load'}</span>
      {mitigation && <span><i className="legend-line cap-key"/>With cap</span>}
    </div>
    <div className="forecast-stats">
      <div><span>{peakLabel}</span><strong>{peak}</strong></div>
      <div><span>Live limit ETA</span><strong>{thresholdText(live.crossing)}</strong></div>
    </div>
  </section>
}
