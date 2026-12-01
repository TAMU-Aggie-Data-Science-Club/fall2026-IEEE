import type { CSSProperties } from 'react'
import { config } from '../simulation/config'
import { railStatus } from '../simulation/engine'
import type { RailId, State } from '../simulation/types'
import { Icon } from './Icon'

const loadIcons = { A: 'chip', B: 'wave', C: 'fan' } as const
const positions = [60, 180, 300]

export function statusTone(status: string) {
  if (status === 'Critical') return 'danger'
  if (['Risk detected', 'Hot', 'At risk', 'Mitigating'].includes(status)) return 'warning'
  if (status === 'Protected') return 'success'
  if (status === 'Off') return 'muted'
  return 'normal'
}

function Flow({ path, current, tone = 'normal' }: { path: string; current: number; tone?: string }) {
  const width = 1.5 + Math.min(current, 12) * 0.43
  const timing = { '--flow-duration': `${1 / (0.42 + Math.min(current, 12) * 0.23)}s` } as CSSProperties
  return <g className={`flow tone-${current === 0 ? 'muted' : tone}`} style={timing}>
    <path d={path} className="wire" strokeWidth={width} />
    {current > 0 && <path d={path} className="flow-dashes" strokeWidth={Math.min(width, 3)} />}
  </g>
}

export function PowerTopology({ state, current, selected, onSelect, onDetails }: {
  state: State
  current: number
  selected: RailId
  onSelect: (id: RailId) => void
  onDetails: () => void
}) {
  return <section className="panel topology" aria-labelledby="topology-title">
    <div className="panel-heading">
      <div className="heading-main">
        <span className="heading-icon"><Icon name="network" size={19}/></span>
        <div><h2 id="topology-title">Power distribution</h2><p>{config.voltage} V DC · Three parallel rails</p></div>
      </div>
      <button className="text-button" onClick={onDetails}>Rail details <Icon name="chevron" size={14}/></button>
    </div>
    <div className="schematic">
      <div className="source-row">
        <div className="source-note"><span>AMBIENT</span><strong>{state.ambient} °C</strong></div>
        <div className="source">
          <Icon name="bolt" size={19}/><div><strong>{config.voltage.toFixed(1)} V</strong><span>DC source</span></div>
        </div>
        <div className="source-note source-note-right"><span>BUS CURRENT</span><strong>{current.toFixed(1)} A</strong></div>
      </div>
      <svg className="feed" viewBox="0 0 360 70" preserveAspectRatio="none" aria-hidden="true">
        <Flow path="M180 0 V32" current={current}/>
        {state.rails.map((rail, index) => {
          const x = positions[index]
          const status = railStatus(rail, state.forecasts[rail.id])
          return <Flow key={rail.id} path={x === 180 ? 'M180 32 V70' : `M180 32 H${x === 60 ? 68 : 292} Q${x} 32 ${x} 40 V70`}
            current={rail.effective} tone={statusTone(status)}/>
        })}
        <circle className="junction-halo" cx="180" cy="32" r="8"/>
        <circle className="junction" cx="180" cy="32" r="4"/>
      </svg>
      <div className="rail-grid" aria-label="Select a rail to view its forecast">
        {state.rails.map(rail => {
          const status = railStatus(rail, state.forecasts[rail.id])
          const action = state.interventions.at(-1)
          const actuating = action?.railId === rail.id && state.at - action.at < 13
          return <button key={rail.id} className={`rail tone-${statusTone(status)}${actuating ? ' actuating' : ''}`}
            aria-pressed={selected === rail.id} aria-label={`Rail ${rail.id}, ${rail.load}`} onClick={() => onSelect(rail.id)}>
            <span className="rail-name"><Icon name={loadIcons[rail.id]} size={17}/> Rail {rail.id}</span>
            <span className="rail-load">{rail.load}</span>
            <span className="rail-current">{rail.effective.toFixed(1)} <small>A</small></span>
            <span className="rail-temp"><Icon name="thermometer" size={13}/>{rail.temperature.toFixed(1)} °C</span>
            <span className="rail-state"><i className="state-dot"/>{status}</span>
          </button>
        })}
      </div>
      <svg className="return-path" viewBox="0 0 360 39" preserveAspectRatio="none" aria-hidden="true">
        {state.rails.map((rail, index) => {
          const x = positions[index]
          return <Flow key={rail.id} path={x === 180 ? 'M180 0 V17' : `M${x} 0 V9 Q${x} 17 ${x === 60 ? 68 : 292} 17 H180`}
            current={rail.effective}/>
        })}
        <Flow path="M180 17 V39" current={current}/>
        <circle cx="180" cy="17" r="3"/>
      </svg>
      <div className="return-label"><Icon name="return" size={16}/> 0 V return</div>
    </div>
    <div className="topology-key"><span><i className="current-key"/> Conventional current</span><span>One-line schematic</span></div>
  </section>
}
