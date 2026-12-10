# 🎱 Magic 8-Ball

![Node 18+](https://img.shields.io/badge/node-18%2B-brightgreen)
![No dependencies](https://img.shields.io/badge/dependencies-none-blue)
![Muse Charm ready](https://img.shields.io/badge/Muse%20Charm-ready-pink)

A Magic 8-Ball for the Muse Charm: shake it (or tap the ball) and get a
dumb, sarcastic answer. No frameworks, no build step, no npm dependencies,
no database, no account, and no external assets — just a static page with
38 answers and a shake sensor. 🎱

> **Designed for Muse — especially for use on the Muse Charm — by
> [@thinkscientist](https://github.com/thinkscientist) and Bender, his Muse.** ✨

![Ash and Bender](assets/ash-and-bender-avatar.jpg)

## 👀 What it looks like

### On a desktop

![Magic 8-Ball on desktop](screenshots/ball-desktop.png)

### On the Muse Charm (480×480)

![Magic 8-Ball on the Muse Charm](screenshots/ball-charm.png)

Tap the ball (or shake the Charm) and the 8 gives way to an answer:

![Magic 8-Ball with an answer](screenshots/ball-charm-answered.png)

## ✨ Meet Bender

This ball was built with Bender — your friendly robot Muse in a fur
coat, gold chain and cigar, witty and a little sarcastic, who helps Ash
automate his life with the Muse Charm:

<img src="assets/bender.webp" alt="Bender" width="240">

Every answer sounds like him. "Bite my shiny metal ass: YES." is not a
bug, it is the feature.

## ⌚ Install it on your Muse Charm

This ball was built for the Charm's little round screen from the start:

- **480×480 stage** — the ball fills the screen, readable at a glance.
- **Shake it** — the accelerometer fires an answer when you shake the
  Charm, same as tapping the ball.
- **Tap-only** — one big ball, one Start Sensors button, no typing on a
  2" screen.
- **Dark theme, true black** — kind to the AMOLED.

Charm apps run as **Spaces** in the Muse app. To use the ball on your
Charm:

1. Open the ball's Space in the Muse app — from chat history, tap the
   **Open Space** button, or find it in your sidebar.
2. Tap **▶ Start Sensors — tap to wake** once. The Charm's WebView
   delivers zero sensor readings until you touch the screen, so that
   first tap is what wakes the shake sensor.
3. Shake the Charm, or tap the ball. That's it. (Asking by voice to open
   a Space doesn't work, so tap it. 🙂)

> **Note:** shake behaviour has not been tested on the physical Charm
> yet — tapping the ball works everywhere, shaking needs a shake on the
> real device to confirm.

## 🚀 Run it

Requires Node 18 or later. No build step, no npm dependencies.

```bash
git clone https://github.com/ashandbender/magic-8-ball.git
cd magic-8-ball
node server.js
```

Then open <http://localhost:3000> in a browser. That's the whole install!

To use a different port:

```bash
PORT=8080 node server.js
```

## ⚙️ How it works

- **Tap or shake, same trigger.** Tapping the ball (`pointerdown`, or
  Enter/Space on the focused ball) and shaking the Charm both call the
  same `trigger()`: a short vibration (`[25, 40, 25]`), a 0.62s wobble,
  the "8" dims while "thinking", and a new answer fades in after 380ms.
  Tap and shake share a 450ms debounce, so rapid triggers are ignored.
- **Shake pipeline.** The primary feed is the Generic Sensor API
  `Accelerometer` at 60Hz. A shake fires when the acceleration magnitude
  `√(x²+y²+z²)` exceeds 26 m/s² (gravity included). The backup is the
  legacy `devicemotion` event (`accelerationIncludingGravity`), with a
  listener registered early in `<head>` so a motion event during load is
  not missed.
- **First-touch gate.** The Charm WebView delivers zero sensor readings
  until the user touches the screen once. The **▶ Start Sensors** button
  is that touch: tapping it requests DeviceMotion permission (iOS),
  queries the accelerometer permission, and starts the sensor (stop +
  fresh objects on every re-kick).
- **Liveness = freshness.** The button hides and the "SHAKE ME, MEATBAG"
  prompt shows only while a reading arrived within the last ~2 seconds
  (`body.live`). When readings go stale, the button comes back. A
  `requestAnimationFrame` watchdog restarts stalled feeds — retrying at
  most every 3.5s normally, every 700ms when forced on
  focus / pageshow / visibilitychange / touch.
- **No-sensor fallback.** 2.5s after tapping Start Sensors, if no reading
  is fresh and `window.Accelerometer` is absent, the button says
  "No shake sensor here — tap the ball". Tapping still works everywhere.
- **Answers.** A uniform random pick from 38 answers in `app.js`, never
  the same one twice in a row. Answers are stored in normal case and
  always shown in ALL CAPS via CSS `text-transform`. The font size is
  set from the answer length: ≤20 chars → 36px, ≤30 → 31px, otherwise
  28px.
- **Motion respect.** `prefers-reduced-motion` disables the wobble and
  the fades.

## 🗂️ Files

| File | What it does |
| --- | --- |
| `server.js` | Dependency-free Node server: serves the page and its files. |
| `index.html` | Ball markup: stage, aura, sparks, Start Sensors button / prompt, ball, window, hints. |
| `app.js` | All client logic: scaling, trigger/debounce, wobble, answer picking, Accelerometer + devicemotion shake, liveness watchdog. |
| `styles.css` | Dark-only theme, true black, 480×480 Charm-sized layout. |
| `AGENTS.md` | Notes for an AI agent picking this repo up, including the rules that must not change. |
| `LICENSE` | MIT License. |
| `screenshots/` | Ball screenshots (desktop, Charm, Charm answered) + the script that takes them. |
| `assets/` | Bender artwork and the Ash & Bender portrait used by this README. |

## 🤖 For agents

If you are an AI agent grabbing this repo to install or run it, read
[`AGENTS.md`](AGENTS.md) — it has the exact commands, the file map, and
the behaviour rules that must not change.

## ✅ Verify it works

```bash
node server.js &
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3000/
curl -s http://localhost:3000/app.js | head -c 200
kill %1
```

Both should return `200`.

---

## 🙏 Credits

Inspired by [Muse Charm Apps — Demo & Design Guide](https://github.com/jdtimothy/muse-charm-apps-demo) by [Joshua Timothy (@jdtimothy)](https://github.com/jdtimothy) — the measured 480×480 design guide, safe zones, notch geometry and sensor patterns for building apps for the Muse Charm.

*Made with ☕ in Jersey City. Shake it, meatbag.* 🎱
