let ctx = null;
let musicTimer = null;
let musicOn = false;

function ac() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, dur, type, gain, when = 0) {
  const c = ac();
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, c.currentTime + when);
  g.gain.exponentialRampToValueAtTime(gain, c.currentTime + when + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + when + dur);
  o.connect(g);
  g.connect(c.destination);
  o.start(c.currentTime + when);
  o.stop(c.currentTime + when + dur + 0.02);
}

export function unlockAudio() {
  try {
    ac();
  } catch {
    /* ignore */
  }
}

export function sfx(name, enabled) {
  if (!enabled) return;
  try {
    if (name === "move") tone(420, 0.06, "triangle", 0.04);
    else if (name === "bump") {
      tone(90, 0.12, "square", 0.05);
      tone(70, 0.1, "sawtooth", 0.03, 0.02);
    } else if (name === "preview") tone(520, 0.18, "sine", 0.05);
    else if (name === "hide") {
      tone(300, 0.2, "sine", 0.04);
      tone(180, 0.28, "sine", 0.03, 0.08);
    } else if (name === "complete") {
      tone(523, 0.12, "triangle", 0.06);
      tone(659, 0.12, "triangle", 0.06, 0.1);
      tone(784, 0.22, "triangle", 0.07, 0.2);
    } else if (name === "fail") {
      tone(220, 0.18, "sawtooth", 0.05);
      tone(140, 0.28, "sawtooth", 0.04, 0.12);
    } else if (name === "power") {
      tone(660, 0.08, "sine", 0.05);
      tone(880, 0.14, "sine", 0.05, 0.07);
    } else if (name === "near") tone(740, 0.05, "sine", 0.03);
    else if (name === "click") tone(380, 0.04, "square", 0.03);
  } catch {
    /* ignore */
  }
}

export function setMusic(enabled) {
  musicOn = enabled;
  if (!enabled) {
    if (musicTimer) clearInterval(musicTimer);
    musicTimer = null;
    return;
  }
  if (musicTimer) return;
  const notes = [196, 247, 294, 330, 294, 247];
  let i = 0;
  musicTimer = setInterval(() => {
    if (!musicOn) return;
    try {
      tone(notes[i % notes.length], 0.5, "sine", 0.018);
    } catch {
      /* ignore */
    }
    i++;
  }, 720);
}

export function haptic(kind, enabled) {
  if (!enabled || !navigator.vibrate) return;
  if (kind === "bump") navigator.vibrate(28);
  else if (kind === "move") navigator.vibrate(8);
  else if (kind === "complete") navigator.vibrate([18, 40, 18, 40, 40]);
  else if (kind === "fail") navigator.vibrate([40, 30, 60]);
}
