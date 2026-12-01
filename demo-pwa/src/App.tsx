import { useRef, useState } from 'react'
import { Icon } from './components/Icon'
import { PowerTopology, statusTone } from './components/PowerTopology'
import { RecommendationPanel } from './components/RecommendationPanel'
import { elapsedText, ThermalChart } from './components/ThermalChart'
import { config } from './simulation/config'
import { applyIntervention, createState, injectOverload, power, railStatus, setAuto, systemStatus, totalCurrent } from './simulation/engine'
import type { RailId } from './simulation/types'
import { useSimulation } from './simulation/useSimulation'

export default function App() {
  const [state, setState] = useSimulation()
  const [selected, setSelected] = useState<RailId>('B')
  const [sheet, setSheet] = useState<'about' | 'rail'>('about')
  const dialog = useRef<HTMLDialogElement>(null)
  const rail = state.rails.find(rail => rail.id === selected)!
  const current = totalCurrent(state.rails)
  const status = systemStatus(state)
  const latest = state.interventions.at(-1)
  const autoIn = state.pending?.due != null ? Math.ceil((state.pending.due - state.at) / state.speed) : null

  function openSheet(type: typeof sheet) {
    setSheet(type)
    dialog.current?.showModal()
  }

  return <>
    <div className="shell">
      <header className="brand-header">
        <div className="branding">
          <img src={`${import.meta.env.BASE_URL}icons/mark.svg`} alt="" width="48" height="48"/>
          <div><h1>ENTROPY</h1><p>Predictive Thermal Management</p></div>
        </div>
        <div className="header-tools">
          <span className="simulation-chip"><i className="state-dot"/> SIMULATION</span>
          <button className="icon-button" aria-label="About ENTROPY" onClick={() => openSheet('about')}><Icon name="info" size={21}/></button>
        </div>
      </header>
      <main>
        <section className="telemetry" aria-label="System telemetry">
          <div><span>Bus voltage</span><strong>{config.voltage.toFixed(1)} <small>V</small></strong></div>
          <div><span>Total load</span><strong>{power(current).toFixed(1)} <small>W</small></strong></div>
          <div><span>System state</span><strong className={`system-status tone-${statusTone(status)}`}><i className="state-dot"/>{status}</strong></div>
        </section>
        <div className="dashboard">
          <PowerTopology state={state} current={current} selected={selected} onSelect={setSelected} onDetails={() => openSheet('rail')}/>
          <div className="analysis-panels">
            <ThermalChart state={state} rail={rail}/>
            <RecommendationPanel state={state} onApply={() => setState(previous => applyIntervention(previous, 'Manual'))}/>
          </div>
        </div>
        <details className="event-log">
          <summary><Icon name="clock" size={17}/> Event log <span>{state.events.length} {state.events.length === 1 ? 'event' : 'events'}</span><Icon name="chevron" size={16}/></summary>
          <ol>{state.events.map((event, index) => <li key={`${event.at}-${index}`}><time>{elapsedText(event.at)}</time>{event.message}</li>)}</ol>
        </details>
      </main>
      <footer><span>IEEE × Aggie Data Science Club</span><span>Texas A&amp;M University</span></footer>
    </div>
    <div className="action-tray">
      <div className="action-inner">
        <button className="overload-button" disabled={state.scenario === 'overload'} onClick={() => {
          setSelected('B')
          setState(injectOverload)
        }}>
          <Icon name={autoIn === null ? 'bolt' : 'clock'} size={18}/>{state.scenario === 'normal' ? 'Inject overload' :
            latest ? 'Load capped' : autoIn === null ? 'Overload active' : `Auto cap in ${autoIn} s`}
        </button>
        <button className="auto-toggle" role="switch" aria-checked={state.auto} aria-label="Auto Protect" onClick={() => setState(previous => setAuto(previous, !previous.auto))}>
          <span>Auto Protect</span><span className="switch-track" aria-hidden="true"><i/></span>
        </button>
        <button className="reset-button" onClick={() => {
          setSelected('B')
          setState(createState())
        }}><Icon name="reset" size={18}/><span>Reset</span></button>
      </div>
    </div>
    <p className="sr-only" role="status">{status}.{state.pending ? ` Recommendation available for Rail ${state.pending.railId}.` :
      latest ? ` ${latest.mode} intervention applied to Rail ${latest.railId}.` : ''}</p>
    <dialog ref={dialog} className="sheet" aria-labelledby="sheet-title" onClick={event => {
      if (event.target === event.currentTarget) dialog.current?.close()
    }}>
      <div className="sheet-content">
        <div className="sheet-header">
          <h2 id="sheet-title">{sheet === 'about' ? 'About ENTROPY' : `Rail ${rail.id} details`}</h2>
          <form method="dialog"><button className="icon-button" aria-label="Close"><Icon name="close"/></button></form>
        </div>
        {sheet === 'about' ? <>
          <p>ENTROPY is a simulated digital twin from Texas A&amp;M University’s IEEE × Aggie Data Science Club. All telemetry, temperatures, thresholds, forecasts and interventions are generated in software using illustrative parameters.</p>
          <p>A first-order thermal model forecasts the effect of holding or reducing load. The demo uses a browser-based surrogate and has no connection to a trained model or physical equipment.</p>
          <h3>Install on iPhone</h3>
          <p>Open ENTROPY in Safari. In the Share menu, choose <strong>Add to Home Screen</strong> and enable <strong>Open as Web App</strong> if offered. After a successful online load and caching, the demo can run offline.</p>
        </> : <>
          <p>{rail.load} · {rail.priority} priority. The one-line schematic uses a common 0 V return.</p>
          <dl className="details-grid">
            <div><dt>Effective current</dt><dd>{rail.effective.toFixed(1)} A</dd></div>
            <div><dt>Requested current</dt><dd>{rail.requested.toFixed(1)} A</dd></div>
            <div><dt>Temperature</dt><dd>{rail.temperature.toFixed(1)} °C</dd></div>
            <div><dt>Electrical power</dt><dd>{power(rail.effective).toFixed(1)} W</dd></div>
            <div><dt>Warning / critical</dt><dd>{rail.warning} / {rail.critical} °C</dd></div>
            <div><dt>Live forecast peak</dt><dd>{state.forecasts[rail.id].peak.toFixed(1)} °C</dd></div>
            <div><dt>Rail state</dt><dd>{railStatus(rail, state.forecasts[rail.id])}</dd></div>
            <div><dt>Protection cap</dt><dd>{rail.cap !== null ? `${rail.cap.toFixed(1)} A active` : state.pending?.railId === rail.id ? 'Recommended' : 'Inactive'}</dd></div>
          </dl>
        </>}
      </div>
    </dialog>
  </>
}
