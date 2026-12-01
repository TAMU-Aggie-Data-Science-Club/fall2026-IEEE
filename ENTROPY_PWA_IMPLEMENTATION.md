# ENTROPY — Interactive Mobile Digital Twin

**Implementation specification for Codex**  
Project: Predictive Thermal Monitoring and Intelligent Load Management  
Texas A&M University | IEEE × Aggie Data Science Club

## 1. Objective and non-negotiable constraints

Build a polished, interactive, iPhone-first progressive web app (PWA) for the ENTROPY poster/demo. A visitor scans a QR code, opens a public HTTPS URL, and immediately interacts with a simulated 12 V electrical distribution rig. The demo communicates the complete ENTROPY concept: telemetry → predictive thermal forecasting → intelligent load management → actuation → feedback.

The hardware prototype is not a dependency. All simulation, forecasting, controls, animations, and data generation must execute locally in the visitor's browser. No ESP32 connection, ESP-NOW, serial port, Python server, API key, account, cloud inference, or external data service may be required. Multiple visitors can use the app independently. The first successful online visit should cache everything needed for subsequent offline use, subject to browser storage availability.

This is a **simulated digital twin, not a live hardware demonstration or validated thermal model**. Keep a subtle but visible `SIMULATION` indicator on the main screen. In an About panel, state that all electrical telemetry, thermal predictions, thresholds, and interventions are generated in software using illustrative parameters. Do not claim that the original trained model is running, that synthetic results were experimentally measured, or that physical hardware is controlled. The experience should nevertheless look and behave like a credible engineering dashboard, not a mockup with disconnected buttons. Implement a real lightweight predictor using the equations below instead of randomly inventing forecast values.

## 2. Repository and technical approach

- Inspect the currently opened repository and active branch before editing. The previously used repository is `TAMU-Aggie-Data-Science-Club/fall2026-IEEE` (branch `darsh`); do not assume it is currently checked out.
- Prefer a self-contained `demo-pwa/` directory. If an existing compatible web frontend is clearly intended for this use, reuse its patterns only if this avoids complexity and does not alter its existing behavior. Do not overwrite firmware, physical-model code, training data, documentation, or existing services. Never switch branches, push, or deploy without explicit authorization.
- Preferred stack: React + TypeScript + Vite, CSS variables and ordinary CSS, responsive SVG for the electrical topology and charts. Reuse the repository's compatible package manager and tooling when appropriate. Use a maintained PWA build integration such as `vite-plugin-pwa` or an equivalent generated precache service worker. Avoid version pin guesses; resolve compatible dependencies and commit a lockfile to the implementation's working changes.
- No backend, database, routing library, component framework, large chart library, WebGL, or external font/CDN requirement. A small chart library is acceptable only if already available and it materially simplifies the implementation; SVG is preferred.
- Use the same underlying simulation state for all UI elements. Keep domain model, forecast, controller, and presentation separate. Do not use independent random values for chart lines, rail cards, power totals or status. Use seeded randomness only for optional bounded sensor noise; deterministic behavior is preferred for the poster demo.

Suggested layout (adapt to existing conventions):

```text
demo-pwa/
  package.json
  index.html
  vite.config.ts
  public/
    icons/
  src/
    App.tsx
    main.tsx
    styles.css
    components/
      PowerTopology.tsx
      ThermalChart.tsx
      RecommendationPanel.tsx
      RailDetails.tsx
      DemoControls.tsx
      EventLog.tsx
    simulation/
      types.ts
      config.ts
      engine.ts
      forecast.ts
      controller.ts
      scenarios.ts
      engine.test.ts
  README.md
```

## 3. Audience experience: a 45-second demonstration

The app opens directly to the main dashboard; no splash gate, sign-in, intro carousel, or required install. A short inline hint reads `Tap Inject overload to see ENTROPY in action.`

1. **0–5 seconds:** The visitor sees a 12 V source feeding three parallel load rails, animated current paths, normal temperatures and power consumption. The control is labeled `Inject overload`.
2. **5–10 seconds:** The visitor taps that control. Rail B's load rises from 1.8 A to 5.2 A; its path becomes thicker and faster, its card changes to amber and its temperature starts rising. The other rails remain powered.
3. **10–15 seconds:** The model projects Rail B's next five minutes. A dashed orange curve crosses the illustrative 65°C limit even though the actual simulated temperature has not yet reached it. The recommendation card explains the predicted problem, time to threshold, and proposed action.
4. **15–20 seconds:** By default, Auto Protect applies the recommendation after a short visible countdown. If disabled, the user presses `Apply intervention`. Rail B drops to 2.2 A; its animated current path changes immediately. Show a green mitigated forecast and a clear action confirmation.
5. **20–40 seconds:** The temperature gradually recovers (never jumps), the forecast remains under the threshold, and the event log confirms the completed closed loop. Display the decrease in power and peak forecast temperature for the selected rail. Reset is always available for the next visitor.

Keep these timings approximate, driven by actual model/controller state, not disconnected staged animations. The interaction must be repeatable and work without internet after the application has been cached.

## 4. Main-screen design

### Visual identity

Design for a technical university poster audience. Dark navy/near-black engineering dashboard; clean native-iOS-like typography and spacing. Suggested palette:

| Purpose | Color |
|---|---|
| Background | `#090F19` |
| Surface | `#131D2B` |
| Border | `#293548` |
| Primary text | `#F1F5F9` |
| Secondary text | `#94A3B8` |
| Normal current/telemetry | `#22D3EE` |
| Warning | `#FB923C` |
| Critical | `#F87171` |
| Mitigated/healthy | `#34D399` |

Use `-apple-system`, `BlinkMacSystemFont`, `system-ui`, with tabular numbers for readings. Avoid excessive gradients, decorative glow, generic SaaS widgets, tiny type, excessive borders, dense cards, and unnecessary nav tabs. One strong focal point: animated electrical distribution topology. Use local icons or inline SVG. Brand as ENTROPY with the small text `IEEE × Aggie Data Science Club`; no need to fabricate official logos.

### Screen hierarchy

1. Compact ENTROPY wordmark, subtitle `Predictive Thermal Management`, a subtle `SIMULATION` chip, and a small About icon. A live dot indicates simulation running, not hardware connected.
2. Three compact readouts: bus voltage, total load power, system state (`Normal`, `Risk detected`, `Mitigating`, `Protected`, `Critical`). Total current can appear with total power or near the source.
3. Large, interactive electrical schematic (dominant hero element).
4. Compact thermal forecast graph for selected rail, default Rail B, with five-minute horizon.
5. One context-sensitive recommendation card. In normal mode, show monitoring status; on risk, show action, reason, threshold ETA, and countdown; after actuation, show before/after and recovery state. Do not fake confidence percentages.
6. Bottom action tray: prominent `Inject overload`, `Auto Protect` toggle (default ON), and `Reset`. Add optional pause/resume and scenario picker in a compact secondary sheet if implemented. Keep the primary action reachable with a thumb; never hide important content under the tray.
7. Optional collapsible event log and About/installation guide. No separate dashboard navigation required.

### Electrical schematic

Use an SVG `viewBox`, responsive width, and a consistent aspect ratio. Show a 12 V DC source, trunk, distribution junction, three parallel branch paths and rail/load tiles. A return path may be simplified and explicitly labeled `0 V return` in schematic detail; do not imply an open electrical circuit is physically complete. The diagram is a simplified one-line representation, not wiring instructions.

- Flow particles or moving dashes represent **conventional current**, not electron motion. On the positive bus they move from source toward loads; a depicted return path moves toward the source. Trunk current equals the sum of active branches.
- Stroke thickness and particle velocity scale monotonically with simulated amperage within visual bounds. Keep rail path geometry fixed; changing width/speed/color communicates the state. An off branch is dim and stationary.
- Normal paths are cyan. A thermally risky path transitions to amber; a truly critical path is red. A protected path may use green as a state accent. Pair colors with readable text and icons for accessibility.
- Rail tiles show name, current, temperature, and concise state. Tapping a rail selects the thermal forecast and opens details on demand: priority, current, requested load, temperature, power, threshold, forecast peak, and intervention state. The automatic controller always monitors all rails, independent of selection.
- During an intervention, briefly highlight the affected path and animate its current-flow reduction. Rail A and Rail C stay energized in the default scenario. No invented transfer of electrical current from one rail to another: default mitigation is load throttling/shedding.

## 5. Electrical and thermal simulation

These parameters are synthetic, designed to make the demonstration legible; they are not hardware ratings or experimental results. Put all values in configuration rather than scattering magic constants throughout the code.

| Variable | Rail A | Rail B | Rail C |
|---|---:|---:|---:|
| Load description | Critical load | Variable load | Auxiliary load |
| Priority | Critical | Deferrable | Flexible |
| Normal current | 2.2 A | 1.8 A | 1.4 A |
| Initial temperature | 38°C | 39°C | 35°C |
| Effective heating coefficient k | 2.2°C/A² | 2.2°C/A² | 2.2°C/A² |
| Thermal time constant tau | 90 s | 90 s | 90 s |
| Illustrative warning limit | 65°C | 65°C | 65°C |
| Illustrative critical limit | 75°C | 75°C | 75°C |

- Bus voltage = 12.0 V (idealized regulated source).
- Ambient temperature = 25°C in the default scenario.
- Illustrative source current budget = 10 A; display budget only if it is used consistently. Default overload is thermal, not a bus-current-budget violation.
- Default overload changes Rail B requested current to 5.2 A. The controller caps its effective current at 2.2 A when the intervention is enacted. Keep requested and effective current separate, so the high-demand condition remains present until reset or explicitly cleared.
- Initial total current = 5.4 A and power = 64.8 W. After overload = 8.8 A and 105.6 W. After mitigation = 5.8 A and 69.6 W, a 36 W reduction relative to the overloaded state. Per-rail and total values must always be derived, not hardcoded display values.

### State and equations

Keep a single canonical simulation state: simulated timestamp, running/paused, speed, ambient temperature, rails, selected scenario, auto-protect setting, pending recommendation, intervention history, and bounded telemetry history. Each rail stores requested current, effective current, temperature, priority, limits, protection cap (if present), and enabled state.

For rail i:

```text
I_effective = enabled ? min(I_requested, I_protection_cap_if_any) : 0
P_i = V_bus * I_effective
I_total = sum(I_effective)
P_total = V_bus * I_total
T_equilibrium = T_ambient + k_i * I_effective^2
T_next = T_equilibrium + (T_now - T_equilibrium) * exp(-dt / tau_i)
```

The first-order thermal response is a simplified lumped thermal model with effective I² heating. It is not a claim of actual rail resistance, transformer validation, or full IEEE C57.91 compliance. The illustrative `k` absorbs the thermal conversion factors. The display's `P_i` is electrical load power, not necessarily heat dissipated by the monitored element.

Use a fixed 1 simulated-second step, 10× demo speed (1 wall second ≈ 10 simulated seconds while running), and a small UI refresh interval. The exact exponential update is stable and naturally continuous. Hold a bounded rolling history (e.g. 600 one-second samples per rail). Avoid unbounded timers or history arrays. Use monotonic timing and a fixed-step accumulator with a bounded catch-up policy; pause on hidden tabs, clear accumulated wall time on resume, and avoid large simulation jumps. Clean up all intervals and animation frames on unmount. Do not use browser background execution as part of the demo.

Do not add random noise to the thermal integration itself. Optional sensor-display noise can be tiny, seeded, and bounded; the default can be completely deterministic. Simulated history, if preseeded, must be plausible and explicitly synthetic. Prefer starting with the initial sample and growing actual simulation history.

## 6. Forecasting and intelligent load management

### Real browser-side surrogate predictor

For every active rail, predict its temperature at one-second or five-second increments for the next 300 simulated seconds, assuming the current load remains constant. Use the same first-order model and starting temperature as the engine, without mutating real simulation state.

```text
T_forecast(h) = T_equilibrium + (T_now - T_equilibrium) * exp(-h / tau)
```

Calculate the peak from the complete horizon including the current sample. Derive time to warning threshold from the first crossing (interpolation between samples is acceptable); if no crossing, return `null` and display `Not within 5 min`. A second forecast under candidate mitigation starts from the **same current temperature and timestamp**. Never use arbitrarily drawn curves or invented confidence scores. Label this `Illustrative thermal forecast` or explain the surrogate in About.

### Controller policy

- Evaluate all active rails every simulated second. If a deferrable rail is forecast to exceed its warning limit within five simulated minutes, generate a recommendation. Prioritize more urgent risks; ties may be deterministic by rail ID. If the current temperature is already above a limit, show actual warning/critical state rather than `predicted` only.
- Default recommendation for Rail B: cap it at 2.2 A (from 5.2 A). Evaluate the candidate forecast and verify that it remains below the warning threshold when starting below that threshold. If starting above threshold, report whether the candidate cools it and estimate recovery; do not claim immediate safety.
- Keep critical Rail A energized and leave unaffected rails unchanged. Do not fabricate or imply actual transfer of current across loads. In general scenarios, use configurable priority-aware caps and, if appropriate, isolation of an explicitly deferrable rail. Never blindly claim that throttling resolves every possible risk.
- Auto Protect ON: show the pending recommendation and a visible ~3 wall-second countdown (30 simulated seconds at default speed), then apply exactly once. Recompute/validate at actuation; cancel stale recommendations. Pause freezes the countdown. OFF: leave recommendation visible until the visitor taps `Apply intervention` or conditions change. The manual apply action may be available even with Auto Protect ON to skip the countdown.
- Do not automatically remove the protection cap immediately after a forecast becomes safe. Keep the cap latched for the scenario, preventing repetitive switching. Reset restores original currents, temperatures, protection flags, chart history, scenario and defaults. If a future scenario supports releasing a cap, require a safe forecast or explicit user action and explain the resulting risk.
- After actuation, record action once, update effective current and power immediately, continue the physical simulation smoothly, and show a protected forecast. `Protected` means the mitigation is active and forecast safe; a currently hot rail still shows its measured/simulated warning status until it cools.

### Forecast chart

Use a compact chart optimized for 320–430 CSS-pixel screens. Plot a short simulated history (solid cyan), now marker, no-intervention prediction (dashed amber), recommended prediction (dashed green), and 65°C warning limit (thin red dashed horizontal line). Use a responsive y-axis with stable useful bounds (default ~25–90°C); avoid axis jumping and clipped values in other scenarios. Show units, readable labels, and `+5 min` horizon. Include textual peak and threshold ETA for users who do not inspect the chart.

Before intervention, both scenario curves share the present temperature. When the action is applied, store the actual decision-time baseline and mitigation forecast, including timestamps and input values. Either show a clearly labeled frozen before/after decision comparison in a compact view, or continue a correctly time-aligned counterfactual forecast from that snapshot. Do not plot an old peak as if it were a fresh live prediction. Keep live temperature and actual current displayed separately. Make legend labels clear about whether a curve is current or decision-time.

## 7. Controls and scenarios

### Mandatory

- `Inject overload`: idempotently starts the default Rail B overload; disabled while that overload is active unless reset. Show visible state change immediately.
- `Auto Protect`: toggle automatic intervention on/off; if toggled off during countdown, cancel auto actuation but keep the manual recommendation. If enabled with a valid pending recommendation, schedule a fresh countdown.
- `Apply intervention`: actionable when a valid pending recommendation exists, no double application.
- `Reset`: cancel pending timers and restore the deterministic normal state; no reload necessary.
- Tap Rail A/B/C to inspect and select the chart. No interaction may require hover.

### Optional, only after the core experience is complete

- `Pause / Resume` (recommended if easy), and a scenario sheet containing `Normal operation`, `Rail B overload`, and `Elevated ambient temperature`. For the optional ambient scenario use an illustrative 42°C ambient with Rail B current raised to 3.8 A; verify candidate mitigation with the actual model. If scenarios cannot be implemented coherently, omit them instead of shipping dead controls.
- An advanced manual load slider for Rail B with bounded values, or a speed control. Keep off the default screen; they are not required. If an optional slider exists, its values must feed the canonical state and controller, not just a UI number.
- Avoid a large settings dashboard, authentication, real hardware pairing, chatbots, or other features that dilute the 45-second narrative.

### Event log

Optional compact sheet or expandable list, newest first, with simulated timestamps and readable entries: `Simulation initialized`, `Rail B load increased to 5.2 A`, `Thermal limit crossing forecast`, `Load cap recommended: 2.2 A`, `Intervention applied`, `Forecast below limit`. Emit on state transitions only, not every tick. Bound the log and clear it on reset.

## 8. iPhone UX and accessibility

- Design at 390 × 844 CSS pixels first; test 320, 375, 390 and 430 px widths and desktop. Portrait is primary; landscape must remain usable. At typical iPhone height, the schematic, primary readings and overload action must be visible without scrolling, while deeper chart/details may scroll naturally. No desktop-style left sidebar.
- Use `viewport` with `width=device-width, initial-scale=1, viewport-fit=cover`. Do not disable pinch zoom. Use responsive layout and `100dvh` with a reasonable fallback instead of rigid `100vh`. Account for `env(safe-area-inset-top)` and bottom inset, including standalone mode and the home indicator. Fixed/sticky controls must not cover content; reserve sufficient scroll padding.
- Minimum 44 × 44 CSS px tap targets for controls and rail selection. Primary text ≥14 px, key metrics ≥20 px, secondary labels comfortably readable. Form inputs at least 16 px. Do not require horizontal scrolling or hover. Use native buttons, accessible toggles, visible focus, and accessible modal/sheet dismissal.
- Add non-color state cues. Use live announcements only for important state transitions (not every telemetry tick). Provide `prefers-reduced-motion` behavior: stationary dashes and instant/short transitions while retaining numerical updates and risk indicators. Preserve meaningful contrast.
- Prefer SVG/CSS animations over CPU-intensive effects. Limit render rate to what's visually useful, cap particle counts, and avoid rerendering the entire screen for every animation frame. No network fonts. Keep bundle small (target < 500 KB initial compressed JavaScript; document actual result if available).
- Keep the interface stable when numbers change. No clipped charts, disappearing buttons, overlapping browser toolbars, or scroll traps. Verify the app in normal Safari and installed standalone mode on a physical iPhone if available; otherwise report that real-device verification is still needed.

## 9. PWA, offline and installation

- Public HTTPS deployment is required for the intended production service-worker/installation workflow. A QR code must point to the deployed app URL, not a localhost/LAN URL or private repository.
- Build a valid web manifest with `name: ENTROPY — Thermal Management`, `short_name: ENTROPY`, `display: standalone`, appropriate theme/background colors, scoped `start_url` and `scope`, and real 192×192 and 512×512 PNG icons plus a maskable icon. Supply a 180×180 Apple touch icon. Use an original, simple ENTROPY-inspired branching-circuit mark; no missing placeholder icons.
- Add theme-color and Apple mobile web app metadata as appropriate. Normal browser mode must be fully functional; installing is optional. iOS Safari does not expose the standard `beforeinstallprompt` event. Do not rely on an automatic install banner. Show optional help: open in Safari, use Share/menu → Add to Home Screen, and enable Open as Web App if offered. Do not gate the demo on installation.
- Precache versioned build assets, app shell, manifest/icons, local styles and code. Provide an offline navigation fallback for the app scope. Use a build-generated asset list or equivalent; avoid a fragile handwritten list of hashed filenames. Never cache arbitrary third-party URLs. First-ever offline access is not guaranteed; first visit must successfully load and complete caching. Provide a small offline-ready indicator only when verified, if practical.
- Service worker updates should not unexpectedly reload or interrupt a running demo. Ensure the next online reload can obtain the newest version. Test with a production preview/deployed build (not only Vite dev mode), and verify load with network disabled after a successful first visit. Respect correct subpath/base configuration if deploying to GitHub Pages; do not hardcode root paths that break on a project URL. Do not promise long-term offline availability if browser storage is evicted.
- Document deployment using a static HTTPS provider (e.g., Vercel, Netlify, or GitHub Pages). Prefer the easiest already-supported option in the repository. Build command `npm run build`, output `dist` relative to the demo directory, with appropriate public base path. Do not actually deploy or publish repository content without explicit approval. Do not require visitors to authenticate.
- Provide QR generation instructions for the final public URL; optionally add a small local script that creates a high-contrast PNG/SVG from a user-supplied URL using an existing or small QR package. QR must have a quiet zone and be tested with iPhone Camera. Never invent a live deployment URL or QR destination. Do not print an unverified QR on the poster.

Platform references for implementation:
- Apple: https://support.apple.com/en-us/guide/iphone/iphea86e5236/ios (Safari web app installation)
- MDN: https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable
- MDN: https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Installing

## 10. Verification and acceptance criteria

Use the existing test runner or add a lightweight TypeScript-compatible unit runner (e.g. Vitest). If a browser testing framework is already available, use it; otherwise perform a documented smoke test and avoid adding a huge testing dependency solely for screenshots. Run all applicable checks and report actual outcomes.

Engine/controller acceptance:

- Initial currents sum to 5.4 A, power to 64.8 W. Overload sets Rail B to 5.2 A, total 8.8 A/105.6 W. Intervention sets B effective current to 2.2 A, total 5.8 A/69.6 W, with 36 W reduction. Requested B current stays 5.2 A until scenario reset/clear.
- With a 39°C Rail B starting temperature, 25°C ambient and 5.2 A, forecast crosses 65°C before 300 s and peaks around 83°C at 300 s. With 2.2 A at the same decision point, peak includes the initial temperature and remains below 65°C if starting below it. Use floating point tolerances and avoid hardcoding exact displayed forecasts.
- Temperature rises continuously with overload and transitions continuously to the mitigated response. No artificial jumps or negative currents. A rail with zero current asymptotically approaches ambient. Source totals match branch values at all times.
- Risk is detected before current temperature crosses the warning threshold in the default auto demo. Auto countdown expires and applies exactly once, manual mode waits, reset cancels pending action, and toggling auto off cancels the scheduled actuation. Repeated clicks cannot corrupt state. Critical/unaffected rails remain unchanged in the default scenario.
- Chart and recommendation data are derived from the same state and forecast functions. No-intervention and intervention predictions share a valid decision-time initial condition. Forecast never mutates the running engine.
- Pause/resume, if included, does not advance simulated time or auto countdown while paused. Hidden-tab behavior does not jump simulation forward. History/logs remain bounded. Reset is deterministic.

Application acceptance:

- `npm install`, `npm run dev`, `npm run build`, `npm run preview`, and `npm test` (or repository package-manager equivalents) work from the documented directory. Typecheck/lint if configured. No unresolved TypeScript errors or console exceptions.
- At 320/375/390/430 px widths, no horizontal scroll, cut-off rail labels, inaccessible controls or overlapping bottom tray. Test portrait and desktop. Reduced-motion mode retains all interactions. Provide a real-iPhone smoke-test checklist.
- Every visible control works; no placeholder buttons, hardcoded metric curves, fabricated model outputs, or broken icon requests. App works without hardware/backend/credentials.
- Production manifest and icons valid; production service worker registered; app remains usable offline after caching. Normal Safari launch and optional installed launch supported. If you cannot verify a platform-specific requirement, report it as unverified rather than passed.
- Deliver a clear README explaining architecture, commands, model assumptions, simulation timing, deployment steps, QR steps, troubleshooting and 45-second demo script. Record any deviations from this spec and why.

## 11. Priority and scope control

P0: working deterministic closed loop, animated topology, coherent forecast, manual/auto actuation, reset, mobile layout, production build, truthful simulation labeling.  
P1: offline PWA, icons/install guidance, polished visual states, event log, deployment/QR documentation and unit tests (all required for final handoff; implement after P0).  
P2: extra scenarios, pause/speed controls, richer rail details, local QR script. Only implement if the core demo is complete and verified.

No need for a backend or real model integration. Leave a clearly documented forecast/controller interface for future connection to existing ENTROPY models/hardware, without creating unused network code. Do not modify the real rig or original firmware.

## 12. Codex execution prompt

Use this document as the implementation contract. Inspect the current workspace, implement the standalone demo end to end, and verify it. Do not stop after generating a plan or scaffold. Use the smallest reliable architecture compatible with the repository. Preserve the existing hardware/model code. Prioritize the default overload-to-protection narrative, the responsive iPhone layout, and production/offline functionality. Keep every displayed value connected to the actual browser-side simulation. Do not present synthetic data as real measurements. Run build, type checks, and unit tests; fix failures you can reproduce. Create the README with exact commands, hosting/QR instructions, and any remaining real-device or deployment verification. Report what changed, exact tests run/results, how to launch it, and any limitations. Do not commit, push, or deploy unless explicitly instructed. Make reasonable choices for incidental details without stopping for approval; ask only if a genuine blocker prevents safe implementation.
