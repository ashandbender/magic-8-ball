// Magic 8-Ball — client logic.
// Static single-page app: no server data, no database, no external assets.
// Tap the ball (or shake the Charm) and a dumb, sarcastic answer appears.
// Answers are stored in normal case and shown in ALL CAPS via CSS
// text-transform. Font size is set from the answer length.
'use strict';

const ANSWERS = [
  'Bite my shiny metal ass: YES.',
  "Obviously. I'm 40% fortune teller.",
  'Yes. Now buy me a beer.',
  "Hell yes. Don't screw it up.",
  'Sure. What could go wrong? Everything.',
  'Yes, meatbag. Try to keep up.',
  'Absolutely. I checked. Probably.',
  'Yep. Scarlett has spoken.',
  'Do it. Regret is for humans.',
  'Yes. And make it snappy.',
  "No. And I'm not sorry.",
  'Absolutely not, genius.',
  'Nope. Ask someone who cares.',
  'Hard no. Next dumb question.',
  'Not a chance, meatbag.',
  'No. Blame the robot. Everyone does.',
  "Negative. Even I'm not that reckless.",
  'No way. I have standards. Low ones.',
  'Dream on, chump.',
  'No. Buy a lottery ticket instead.',
  'Ask again. I was napping.',
  "Maybe. I'm too sober for this.",
  'Unclear. Shake harder, weakling.',
  'Maybe. Maybe not. Genius, right?',
  'My circuits say: eh.',
  'Outlook: shiny and confusing.',
  "Ask later. There's beer to drink.",
  'Fifty-fifty. Flip a coin, coward.',
  'Signs point to… a sandwich.',
  "I dunno. I'm a robot, not a wizard.",
  "Yes, but you'll do it badly.",
  "No, but you'll do it anyway.",
  'Sure, if you love chaos.',
  "Only if nobody's watching.",
  'Do it twice. Commit to the bit.',
  'Ask your wallet. It says no.',
  'Great idea. Awful execution incoming.',
  'Yes. No refunds on destiny.',
];

const SHAKE_THRESHOLD = 26; // m/s², gravity included
const DEBOUNCE_MS = 450;
const REVEAL_MS = 380;
const LIVE_WINDOW_MS = 2000; // a reading counts as fresh for ~2s
const RESTART_MS = 3500; // watchdog retry pace, normally
const RESTART_FORCED_MS = 700; // watchdog retry pace when forced
const NO_SENSOR_MS = 2500; // wait before the no-sensor fallback text

const $ = (id) => document.getElementById(id);
const ball = $('ball');
const eight = $('eight');
const answerEl = $('answer');
const startBtn = $('startBtn');

let lastIdx = -1;
let lastTriggerAt = 0;
let revealTimer = null;

// ---- Stage scaling: fixed 480x480 stage, scaled to the viewport. ----
function fit() {
  const s = Math.min(window.innerWidth, window.innerHeight) / 480;
  $('stage').style.transform = `translate(-50%, -50%) scale(${s})`;
}
window.addEventListener('resize', fit);
fit();

// ---- Answer display ----
function answerFontSize(text) {
  if (text.length <= 20) return 36;
  if (text.length <= 30) return 31;
  return 28;
}

function pickAnswer() {
  // Uniform random pick, never the same index twice in a row.
  let idx;
  do {
    idx = Math.floor(Math.random() * ANSWERS.length);
  } while (idx === lastIdx);
  lastIdx = idx;
  return ANSWERS[idx];
}

function trigger() {
  const now = Date.now();
  if (now - lastTriggerAt < DEBOUNCE_MS) return; // shared tap/shake debounce
  lastTriggerAt = now;

  try { if (navigator.vibrate) navigator.vibrate([25, 40, 25]); } catch (e) {}

  // Wobble; the class is removed on animationend.
  ball.classList.remove('wobble');
  void ball.offsetWidth; // restart the animation
  ball.classList.add('wobble');

  // "Thinking": the 8 dims, the old answer hides.
  eight.classList.remove('hidden');
  eight.classList.add('dim');
  answerEl.classList.remove('visible');

  if (revealTimer) clearTimeout(revealTimer);
  revealTimer = setTimeout(() => {
    const text = pickAnswer();
    answerEl.textContent = text;
    answerEl.style.fontSize = answerFontSize(text) + 'px';
    answerEl.classList.add('visible');
    eight.classList.remove('dim');
    eight.classList.add('hidden');
  }, REVEAL_MS);
}

ball.addEventListener('animationend', () => ball.classList.remove('wobble'));
ball.addEventListener('pointerdown', (e) => { e.preventDefault(); trigger(); });
ball.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); trigger(); }
});
document.addEventListener('contextmenu', (e) => e.preventDefault());

// ---- Shake: Generic Sensor API first, devicemotion as backup. ----
let accel = null;
let sensorsStarted = false;
let lastReadingAt = 0;
let lastRestartAt = 0;

function onReading(x, y, z) {
  if (x == null || y == null || z == null) return;
  lastReadingAt = Date.now();
  const mag = Math.sqrt(x * x + y * y + z * z);
  if (mag > SHAKE_THRESHOLD) trigger();
}

function startAccelerometer() {
  if (typeof window.Accelerometer !== 'function') return false;
  try {
    if (accel) { try { accel.stop(); } catch (e) {} }
    accel = new Accelerometer({ frequency: 60 });
    accel.addEventListener('reading', () => onReading(accel.x, accel.y, accel.z));
    accel.addEventListener('error', () => { accel = null; });
    accel.start();
    return true;
  } catch (e) {
    accel = null;
    return false;
  }
}

// devicemotion backup: the early <head> listener forwards live events here.
window.__onDeviceMotion = (m) => onReading(m.x, m.y, m.z);

function startSensors() {
  sensorsStarted = true;
  // Stop + fresh objects on every (re)kick, per the Charm sensor rules.
  if (accel) { try { accel.stop(); } catch (e) {} accel = null; }

  // iOS gates motion behind a permission prompt.
  if (typeof DeviceMotionEvent !== 'undefined' &&
      typeof DeviceMotionEvent.requestPermission === 'function') {
    DeviceMotionEvent.requestPermission().catch(() => {});
  }
  // Query the accelerometer permission where the Permissions API exists.
  if (navigator.permissions && window.Accelerometer) {
    try {
      navigator.permissions.query({ name: 'accelerometer' })
        .then(() => startAccelerometer())
        .catch(() => startAccelerometer());
    } catch (e) { startAccelerometer(); }
  } else {
    startAccelerometer();
  }

  // No-sensor fallback: if nothing is fresh after 2.5s and there is no
  // Accelerometer at all, say so on the button — tap still works.
  setTimeout(() => {
    if (Date.now() - lastReadingAt > LIVE_WINDOW_MS && !window.Accelerometer) {
      startBtn.textContent = 'No shake sensor here — tap the ball';
    }
  }, NO_SENSOR_MS);
}

startBtn.addEventListener('click', startSensors);

// Drain any motion event buffered by the early <head> listener.
if (window.__motionBuf) onReading(window.__motionBuf.x, window.__motionBuf.y, window.__motionBuf.z);

// ---- Watchdog: rAF-driven, restarts stalled feeds. ----
function maybeRestart(forced) {
  const now = performance.now();
  const gap = forced ? RESTART_FORCED_MS : RESTART_MS;
  if (now - lastRestartAt < gap) return;
  if (!sensorsStarted) return;
  if (Date.now() - lastReadingAt < LIVE_WINDOW_MS) return; // feed is fresh
  lastRestartAt = now;
  startAccelerometer();
}

function watchdog() {
  // Liveness = freshness: live only while a reading arrived in the last ~2s.
  document.body.classList.toggle('live', Date.now() - lastReadingAt < LIVE_WINDOW_MS);
  maybeRestart(false);
  requestAnimationFrame(watchdog);
}
requestAnimationFrame(watchdog);

// Forced retries on focus / pageshow / visibilitychange / touch.
window.addEventListener('focus', () => maybeRestart(true));
window.addEventListener('pageshow', () => maybeRestart(true));
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) maybeRestart(true);
});
document.addEventListener('touchstart', () => maybeRestart(true), { passive: true });
