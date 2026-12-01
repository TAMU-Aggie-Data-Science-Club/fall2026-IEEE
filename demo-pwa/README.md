# ENTROPY — Thermal Management

ENTROPY is an interactive poster demonstration from Texas A&M University’s IEEE × Aggie Data Science Club. A simulated 12 V source feeds three parallel rails. You can overload Rail B, see when the thermal model projects a limit crossing, and watch the controller cap its current. Each session runs independently in the browser.

Every temperature, current, threshold, forecast, and intervention in this demo is synthetic and illustrative. The dashboard uses a first-order browser model. It has no connection to an ESP32, serial port, Python service, trained model, telemetry source, or physical actuator.

## Run locally

Use Node.js 22.13 or later and npm. From the repository root:

```sh
cd demo-pwa
npm ci
npm run dev
```

Open `http://localhost:5173/`. For a phone on the same Wi-Fi network, run `npm run dev -- --host 0.0.0.0` and open the Network URL Vite displays. Plain HTTP on a LAN can show the interface. Use public HTTPS to check installation and offline caching on the phone.

## Build and verify production

From `demo-pwa/`:

```sh
npm ci
npm run typecheck
npm test
npm run build
npm run preview -- --host 127.0.0.1 --strictPort
```

Open `http://127.0.0.1:4173/`. The build creates `dist/` with the HTML, hashed JS/CSS, manifest, icons, and generated `sw.js`. The service worker is registered only in the production build. Loopback preview is suitable for checking it locally.

## Publish to a public HTTPS URL

Upload only the built `demo-pwa/dist/` directory to a static HTTPS host. For Netlify Drop, sign in to the intended team, build with the commands above, and drop the `dist` folder. Reuse the same project and public URL for subsequent uploads. [Netlify manual deployment](https://docs.netlify.com/deploy/create-deploys/#drag-and-drop)

For an existing Netlify project, copy its project ID from Netlify and run the following in PowerShell from `demo-pwa/`. The deploy command publishes immediately.

```powershell
npm ci
npm run build
npx --yes netlify-cli login
$netlifyProjectId = Read-Host 'Netlify project ID'
npx --yes netlify-cli deploy --site "$netlifyProjectId" --prod --no-build --dir dist
```

Git-connected static hosts can use `demo-pwa` as the base directory, `npm run build` as the build command, and `dist` as the publish directory. For a subpath host, serve the whole build under the same directory and use its trailing-slash URL, such as `/project/`. Install scope, icons, worker registration, and asset paths are relative. Serve `index.html` and `sw.js` with revalidation so visitors can pick up updates. Before generating a QR, open the final HTTPS URL in a private browser session to verify anonymous access. [Netlify CLI deploy options](https://cli.netlify.com/commands/deploy/)

## Generate a poster QR code

Enter the verified public HTTPS URL when prompted. Run this from `demo-pwa/` in PowerShell. The generator runs locally and the SVG is suitable for print.

```powershell
$entropyUrl = Read-Host 'Paste the verified public HTTPS app URL'
npx --yes --package=qrcode@1.5.4 qrcode --type svg --qzone 4 --error M --output entropy-poster-qr.svg "$entropyUrl"
```

The four-module quiet zone is part of the image. Keep it intact when laying out the poster. Print a proof at the intended size, scan it with iPhone Camera from where visitors will stand, and open the result over cellular. Confirm that it reaches the app directly with no account prompt. [Node QR Code CLI](https://github.com/soldair/node-qrcode#command-line)

## Run the 45-second demo

1. **0–5 seconds.** Point to the 12 V source and the three parallel rails. Initial demand is 5.4 A and 64.8 W. Rail B starts at 1.8 A and 39 °C.
2. **5–10 seconds.** Tap **Inject overload**. Rail B rises to 5.2 A and the bus to 8.8 A and 105.6 W. Its amber current path speeds up and thickens.
3. **10–20 seconds.** Point out the Rail B warning and current-limit recommendation. Auto Protect applies the 2.2 A cap about three wall seconds after injection. Scroll to the chart to show the orange projected crossing and green capped forecast. Both curves remain visible at the actuation timestamp, with the same starting temperature.
4. **20–40 seconds.** Show 5.8 A, 69.6 W, the 36 W reduction, and the change in projected peak. Point to the separate live temperature and expand **Event log** for the decision and result. Rails A and C stay powered.
5. **40–45 seconds.** Tap **Reset** for the next visitor. To present manually, turn off **Auto Protect** before injecting, scroll to **Intervention recommended**, and tap **Apply intervention**. This lets the audience inspect the live forecast before actuation. Watch the actual simulated temperature if you wait long enough to cross the limit.

Tap a rail to change the chart, then use **Rail details** to inspect its current, requested demand, power, limits, and protection cap. Toggling Auto Protect off cancels the countdown. Toggling back on starts a fresh countdown while a valid recommendation exists. Reset clears the cap, event history, and chart history and restores Auto Protect and Rail B selection.

## Architecture

| Area | Files | Role |
| --- | --- | --- |
| Parameters and contracts | `src/simulation/config.ts`, `types.ts` | Rail profiles, timing, limits, current caps, telemetry, and action snapshots |
| Plant and clock | `src/simulation/engine.ts`, `useSimulation.ts` | Requested versus effective current, power, fixed-step thermal integration, lifecycle, event history |
| Predictor and policy | `src/simulation/forecast.ts`, `controller.ts` | Five-minute projections, threshold ETA, candidate validation, urgency ordering |
| Presentation | `src/App.tsx`, `src/components/`, `src/styles.css` | Animated one-line diagram, SVG forecast, rail selection, action feedback, accessible controls |
| Offline | `scripts/build-sw.mjs`, `scripts/worker.js`, `public/` | Fingerprinted precache, scoped offline app shell, install metadata, and local icons |

`forecast(rail, ambient, current?)` returns sampled temperatures, peak, limit-crossing time, and cooldown crossing. It is pure and takes the same rail data the plant uses. `recommend(state)` reads the live forecasts and checks a candidate cap. The engine owns actuation and the decision snapshot. Future model comparisons can supply forecasts with those semantics at this boundary. Keep the simulation and any future actuator separate.

### Simulation assumptions

- The source is an ideal regulated 12.0 V bus. Effective current is zero when disabled, otherwise the smaller of requested current and any active cap. Electrical power is voltage × effective amperage. Bus current sums the branches.
- Ambient is 25 °C. Every rail uses a 90 s time constant, 2.2 °C/A² effective heating coefficient, 65 °C warning limit, and 75 °C critical limit. The coefficient absorbs the thermal conversion and electrical load power is reported separately from heating.
- For effective current `I` and time step `dt`, equilibrium is `T_eq = ambient + k * I²` and `T_next = T_eq + (T_now − T_eq) * exp(−dt / tau)`. The same equation projects 300 seconds at five-second intervals. Peaks include the start, and crossings are interpolated.
- The plant steps at one simulated second and nominally runs at 10×. The browser discards hidden time and bounds catch-up to 400 ms of wall time per refresh. Current changes immediately at actuation while temperature stays continuous.
- The controller checks all rails every simulated second. Only the configured deferrable rail can receive the 2.2 A cap. The actual decision compares both projections from the same starting sample. A hot rail keeps its actual warning or critical state during cooldown. The cap latches while requested demand stays at 5.2 A. The rolling history retains 600 simulated seconds, and the decision preserves its own 90-second history window.
- No additional scenarios, load sliders, or speed controls are included. The simulated overload is thermal, and no source-budget alarm is modeled.

## iPhone installation and event-day checks

Use Safari on a physical iPhone to run this checklist on the deployed URL:

- [ ] Scan the printed QR with Camera over cellular. Confirm the initial schematic, telemetry and primary button are visible and the address uses HTTPS.
- [ ] In Safari portrait, inject the overload and let Auto Protect run. Verify the bus falls from 105.6 W to 69.6 W, the chart shows the frozen comparison, and the event log records one application.
- [ ] Reset and repeat with Auto Protect disabled. Inspect each rail, apply manually, try landscape, and confirm the controls can be reached without overlap or sideways scrolling.
- [ ] In Safari’s Share menu, choose **Add to Home Screen** and enable **Open as Web App** if offered. Launch from the icon while online, confirm the display fits around the status bar and home indicator, then close it. [Apple iPhone installation guide](https://support.apple.com/guide/iphone/open-as-web-app-iphea86e5236/27/ios/27)
- [ ] After loading successfully online in Safari and from the Home Screen, turn on Airplane Mode with Wi-Fi off. Reopen the app and complete the overload flow in both launch modes.
- [ ] Turn on **Reduce Motion** and confirm the dashes stop while forecasts, readouts, and buttons still update.

### Troubleshooting

- **Offline launch shows a network error.** Load the public HTTPS app online in the same launch mode and allow the worker to finish installing. Safari may clear site storage. Dev mode and insecure LAN URLs are unsuitable for production offline checks.
- **The build has been updated.** A running demo is never reloaded by the worker. Reload online to get current HTML, then close older app tabs and reopen to allow a waiting worker to activate and replace its old cache.
- **`npm ci` reports a locked Vite binary on Windows.** Stop the dev and preview servers with Ctrl+C, then rerun `npm ci`.
- **The chart stays orange after mitigation.** The orange line is the decision-time projection without the cap. The green line is the same decision-time projection with the cap. Read **Live limit ETA** for the active trajectory.
- **The countdown or temperature stopped while another tab was open.** Hidden time is discarded. Returning to the tab resumes with the current simulation state.
- **An older test session or cached build is interfering.** Open a fresh private session for the first-visit test. If you need to retest offline, use normal browsing and its separate cache.

## Verification recorded for this implementation

- `npm ci`, `npm run dev`, `npm run typecheck`, `npm test`, `npm run build`, and `npm run preview` exercised on Node.js 22.20.0. Eight deterministic tests cover electrical totals, thermal continuity, forecast correctness, countdown cancellation, manual and automatic actuation, stale recommendations, and deterministic reset.
- Chromium production smoke tests exercised portrait widths 320, 375, 390, and 430 CSS pixels, 844 × 390 landscape, and 1440 × 900 desktop. Checked viewport containment, tap targets, rail selection, modal dismissal, manual actuation, log, reset, and console errors. Visually inspected phone and desktop screenshots.
- Chromium verified the service worker, all nine cached build files, manifest installability, PNG sizes, offline reload and offline automatic actuation at the site root and under `/poster/`. Also checked reduced motion and a simulated visibility change that froze the countdown. Initial production JavaScript is about 76 kB gzip.
- Physical iPhone Safari, iOS installed mode and cache retention, the public HTTPS host, and Camera scanning of a real poster QR remain to be verified.
