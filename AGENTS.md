# AGENTS.md — notes for an AI agent picking up this repo

## What this repo is

A portable, standalone copy of a Magic 8-Ball for the Muse Charm. Shake
the Charm (or tap the ball) and it shows one of 38 dumb, sarcastic
answers. Plain HTML/CSS/JS plus a tiny Node server. No framework, no
build step, no npm dependencies, no database, no external assets or
fonts.

**Shake behaviour is untested on the physical Charm.** Tapping the ball
works everywhere; shaking needs a shake on the real device to confirm.
Do not claim the shake path is verified until someone has shaken the
Charm and watched an answer appear.

## Clone and run

```bash
git clone https://github.com/ashandbender/magic-8-ball.git
cd magic-8-ball
node server.js
```

- Requires **Node 18+** (`node --version` to check). No `npm install` — there
  are no dependencies.
- The server listens on port **3000** by default. Override with
  `PORT=8080 node server.js`.
- Open **http://localhost:3000** in a browser. That is the whole install.

## How the shake works

- **Primary feed:** Generic Sensor API `Accelerometer` at 60Hz.
  A shake fires when the acceleration magnitude `√(x²+y²+z²)` exceeds
  **26 m/s²** (gravity included).
- **Backup feed:** legacy `devicemotion` (`accelerationIncludingGravity`),
  with a listener registered early in `<head>` so a motion event during
  load is not missed. The latest event is buffered in
  `window.__motionBuf` and drained on start; live events arrive through
  `window.__onDeviceMotion`.
- **First-touch gate (critical):** the Charm WebView delivers zero sensor
  readings until the user touches the screen once. The **▶ Start Sensors
  — tap to wake** button is that touch. Tapping it requests
  DeviceMotion permission (iOS), queries the accelerometer permission,
  and starts the sensor — stop + fresh objects on every (re)kick.
- **Liveness = freshness:** live only while a reading arrived within
  **~2 seconds**. While live, `body` gets class `live`: the button hides
  and the "SHAKE ME, MEATBAG" prompt shows. When readings go stale, the
  button returns. There is no other sensor-status text, reading, or
  indicator on screen.
- **Watchdog:** `requestAnimationFrame`-driven (timers are throttled).
  Restarts stalled feeds, retrying at most every **3500ms** normally and
  **700ms** when forced on focus / pageshow / visibilitychange / touch.
- **No-sensor fallback:** 2.5s after tapping Start Sensors, if no reading
  is fresh and `window.Accelerometer` is absent, the button text changes
  to "No shake sensor here — tap the ball". Tapping the ball still works.

## File map

| File | What it does |
| --- | --- |
| `server.js` | Dependency-free Node server (built-in `http` + `fs`). Serves static files only. |
| `index.html` | Ball markup: 480×480 stage, aura, sparks, top slot (Start Sensors button / prompt), ball, window, die triangle, "8", answer, bottom hints. Includes the early `<head>` devicemotion listener. |
| `app.js` | All client logic: stage scaling, trigger/debounce, wobble, answer picking, Accelerometer + devicemotion shake, liveness watchdog. Holds the 38 answers. |
| `styles.css` | Dark-only theme, true black, 480×480 Charm-sized layout, wobble + answer-in keyframes, reduced-motion rules. |
| `README.md` | Human-facing docs: how to run, how it works, Charm install notes. |
| `LICENSE` | MIT License. |
| `screenshots/` | Ball screenshots (desktop, Charm, Charm answered) + `shoot.py`, the Playwright script that retakes them against a running server. |
| `assets/` | Images used by the README: Bender artwork, the Ash & Bender portrait. |
| `.gitignore` | `node_modules`, `.DS_Store`. |

## Ball rules — do not change these

These behaviours are deliberate and mirror the Space v1. Do not
"improve" them without being asked.

1. **The 38 answers are verbatim.** Stored in normal case in `app.js`,
   always shown in ALL CAPS via CSS `text-transform: uppercase`. Do not
   reword, add, or remove answers. Answer #29 keeps the single-character
   ellipsis: "Signs point to… a sandwich."
2. **Uniform random, no repeats in a row.** Pick with a do-while loop
   that prevents the same index twice in a row. No weighting, no
   history, no categories.
3. **Tap and shake are the same trigger.** Same 450ms shared debounce,
   same vibration `[25, 40, 25]`, same 0.62s wobble, same 380ms reveal.
   Never give one path a different answer flow.
4. **Font size from answer length:** ≤20 chars → 36px, ≤30 → 31px,
   otherwise 28px (CSS default 30px).
5. **"8" states:** visible at rest, dims to opacity .25 while
   "thinking", fades out (opacity 0, .25s) when an answer shows.
6. **Shake threshold is 26 m/s²**, gravity included. Do not lower it to
   make desktop testing easier — a low threshold fires on every tilt.
7. **First-touch gate stays.** Never auto-start the sensor on load and
   never remove the Start Sensors button. The Charm delivers zero
   readings before the first touch.
8. **Liveness is freshness (~2s), nothing else.** No sensor-status text,
   reading, or indicator beyond the button/prompt swap.
9. **Reduced motion is respected.** `prefers-reduced-motion` disables
   the wobble and the fades.
10. **Charm-first layout.** Fixed 480×480 `#stage`, centred with
    `translate(-50%, -50%)` and scaled by
    `min(viewport width, viewport height) / 480`, rescaling on resize.
    True black `#000` background, overflow hidden, no scrolling,
    context menu suppressed. Do not add text-entry forms or extra UI.
11. **The window does not clip the answer text.** With the spec's font
    sizes and 30px padding, the longest words of some answers are wider
    than the window's chord near its top and bottom, so `.window` is
    `overflow: visible` and a long line may spill a little onto the
    near-black ball — still fully readable. Do not "fix" this by adding
    `overflow: hidden`: that cuts letters off (verified: "COWARD." lost
    its ending). The die triangle *is* clipped to the circle, via the
    separate `.window-clip` wrapper. The "8" is absolutely positioned
    over the window so it never squeezes the answer sideways (both were
    flex items in a row before, which shrank the answer to 148px).

## How to verify it works

```bash
node server.js &
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3000/
curl -s http://localhost:3000/app.js | head -c 200
kill %1
```

- Both `curl` commands must return `200`.
- Open http://localhost:3000 in a browser and confirm: the ball renders
  centred with the "8" in the window, the Start Sensors button shows
  first, tapping the ball wobbles it and reveals an answer in ALL CAPS
  after a beat, tapping again gives a different answer, and the layout
  fits a 480×480 viewport with no scrolling.
- On the physical Charm (still untested): tap Start Sensors, confirm the
  "SHAKE ME, MEATBAG" prompt replaces the button, shake the Charm, and
  confirm an answer appears. If the shake does not fire, check the
  sensor rules above before changing the threshold.
- `screenshots/shoot.py` retakes the desktop, Charm, and Charm-answered
  screenshots against a running server.
