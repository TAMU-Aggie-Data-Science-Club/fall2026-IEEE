export type RailId = 'A' | 'B' | 'C'

export interface Rail {
  id: RailId
  load: string
  priority: 'Critical' | 'Deferrable' | 'Flexible'
  requested: number
  effective: number
  temperature: number
  enabled: boolean
  k: number
  tau: number
  warning: number
  critical: number
  candidateCap: number | null
  cap: number | null
}

export interface Forecast {
  points: { seconds: number; temperature: number }[]
  peak: number
  crossing: number | null
  recovery: number | null
}

export interface Recommendation {
  railId: RailId
  cap: number
  before: Forecast
  after: Forecast
  due: number | null
}

export interface Intervention {
  railId: RailId
  at: number
  mode: 'Automatic' | 'Manual'
  initialTemperature: number
  ambient: number
  beforeCurrent: number
  afterCurrent: number
  before: Forecast
  after: Forecast
  history: Sample[]
}

export interface Sample {
  at: number
  temperatures: Record<RailId, number>
}

export interface SimulationEvent {
  at: number
  message: string
}

export interface State {
  at: number
  running: boolean
  speed: number
  ambient: number
  rails: Rail[]
  scenario: 'normal' | 'overload'
  auto: boolean
  forecasts: Record<RailId, Forecast>
  pending: Recommendation | null
  interventions: Intervention[]
  history: Sample[]
  events: SimulationEvent[]
}
