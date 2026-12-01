/* Shared, synthesized game cues. No media downloads, autoplay, or gameplay state. */
(function (root) {
  'use strict';
  const tone = (frequency, duration, level, type = 'triangle', delay = 0, to = frequency) =>
    ({frequency, duration, level, type, delay, to});
  const clamp = (v, low, high) => Math.min(high, Math.max(low, Number(v) || low));
  const cues = Object.freeze({
    'sound-on': () => [tone(650, .08, .16), tone(980, .10, .13, 'sine', .05)],
    // Jump rhythm: the charge ring owns progress; sound only marks touch, full and takeoff.
    'jump-charge': () => [tone(430, .037, .049, 'sine')],
    'jump-power': ({value}) => value >= 1 ? [tone(590, .041, .039, 'sine')] : [],
    'jump-release': () => [tone(405, .088, .202), tone(607.5, .047, .041, 'sine')],
    'jump-land': () => [tone(520, .10, .23, 'triangle', 0, 375), tone(1030, .045, .08, 'sine')],
    'jump-perfect': ({music}) => {
      const a = music ? 659 : 610, b = music ? 988 : 914;
      return [tone(a, .09, .21), tone(b, .13, .17, 'triangle', .052), tone(1372, .14, .08, 'sine', .08)];
    },
    'jump-combo': ({value, music}) => {
      const base = (music ? 659 : 610) + (clamp(value, 2, 8) - 2) * 28;
      return [tone(base, .08, .21), tone(base * 1.34, .11, .16, 'triangle', .047), tone(base * 1.68, .15, .13, 'sine', .10)];
    },
    'jump-music': () => [tone(659, .12, .19), tone(988, .16, .12, 'sine', .062)],
    'jump-spring': () => [tone(510, .15, .22, 'triangle', 0, 1030), tone(1250, .105, .10, 'sine', .038)],
    'jump-hop': ({value, final}) => {
      const f = [494, 554, 622, 698, 784][clamp(Math.floor(value), 1, 5) - 1];
      return [tone(f, .10, .18, 'triangle', 0, f * .87), ...(final ? [tone(f * 1.5, .15, .13, 'sine', .045)] : [])];
    },
    'jump-return': () => [tone(513, .10, .16, 'triangle', 0, 400)],
    'jump-miss': () => [tone(565, .19, .16, 'triangle', 0, 300)],
    'jump-coin': () => [tone(1175, .10, .14, 'sine', .04), tone(1568, .13, .13, 'triangle', .092)],
    'jump-bag': () => [tone(1320, .08, .10, 'sine'), tone(1760, .09, .065, 'sine', .035)],
    'jump-reward': () => [tone(784, .10, .16, 'triangle', .04), tone(1047, .14, .14, 'triangle', .10), tone(1568, .19, .10, 'sine', .16)],
    'jump-restored': () => [tone(523, .13, .15), tone(659, .14, .13, 'sine', .08), tone(784, .18, .14, 'triangle', .16)],
    'jump-surprise': ({value}) => {
      const steps = value === 'lightning' ? [540, 1080, 1450] : value === 'points' ? [700, 900, 1120] : [587, 880, 1175];
      return steps.map((f, i) => tone(f, .12 + i * .025, [.15, .14, .12][i], i === 0 ? 'triangle' : 'sine', .07 + i * .062));
    },
    'tile-move': () => [tone(570, .073, .15, 'triangle', 0, 475), tone(950, .048, .07, 'sine')],
    'tile-merge': ({value}) => {
      const f = 515 + clamp(Math.log2(value), 2, 14) * 21;
      return [tone(f, .105, .215), tone(f * 1.5, .13, .115, 'sine', .035)];
    },
    'tile-milestone': ({value}) => {
      const f = 560 + clamp(Math.log2(value), 7, 15) * 18;
      return [tone(f, .105, .225), tone(f * 1.25, .12, .16, 'triangle', .058), tone(f * 1.5, .18, .13, 'sine', .115)];
    },
    'tile-win': () => [tone(523, .16, .21), tone(659, .15, .18, 'triangle', .064), tone(784, .21, .17, 'triangle', .13), tone(1047, .26, .135, 'sine', .20)],
  });
  const touches = Object.freeze({
    'jump-release': 22, 'jump-perfect': 20, 'jump-combo': 24, 'jump-spring': 18, 'jump-hop-final': 23,
    'tile-merge': 13, 'tile-milestone': 23, 'tile-win': 26
  });
  const has = (object, key) => Object.prototype.hasOwnProperty.call(object, key);
  const cueSpec = (cue, options = {}) => has(cues, cue) ? cues[cue](options) : [];
  function create({surface, soundEnabled}) {
    let context = null, mixer = null, unlockedAt = -Infinity, pending = null;
    let unlocking = null, generation = 0, flashTimer = null, lastHaptic = -Infinity, vibrating = false, vibrationTimer = null;
    const voices = new Set(), lastCue = new Map();
    const now = () => root.performance.now();
    const hidden = () => root.document?.hidden === true;
    const enabled = () => soundEnabled() && !hidden();
    const Audio = () => root.AudioContext || root.webkitAudioContext;
    function end(v, at) {
      try { v.gain.gain.cancelScheduledValues(at); v.gain.gain.setValueAtTime(0, at); v.osc.stop(at); } catch (_) {}
      try { v.osc.disconnect(); v.gain.disconnect(); } catch (_) {}
      voices.delete(v);
    }
    function init() {
      const Ctor = Audio();
      if (!Ctor) return false;
      if (context && context.state !== 'closed') return !!mixer;
      context = new Ctor();
      const highpass = context.createBiquadFilter();
      highpass.type = 'highpass'; highpass.frequency.value = 325; highpass.Q.value = .707;
      const dynamics = context.createDynamicsCompressor();
      dynamics.threshold.value = -13; dynamics.knee.value = 15; dynamics.ratio.value = 9;
      dynamics.attack.value = .003; dynamics.release.value = .075;
      mixer = context.createGain();
      const master = context.createGain(); master.gain.value = .78;
      // A last-stage bounded transfer limits even a simultaneous palette burst.
      const safety = context.createWaveShaper();
      const curve = new Float32Array(1025);
      for (let i = 0; i < curve.length; i++) {
        const x = i / (curve.length - 1) * 2 - 1, a = Math.abs(x);
        curve[i] = a <= .58 ? x : Math.sign(x) * (.58 + .25 * Math.tanh((a - .58) / .25));
      }
      safety.curve = curve; safety.oversample = '2x';
      mixer.connect(highpass); highpass.connect(dynamics); dynamics.connect(safety); safety.connect(master); master.connect(context.destination);
      const opened = context;
      let wasRunning = opened.state === 'running';
      opened.addEventListener?.('statechange', () => {
        if (context !== opened) return;
        if (opened.state === 'running') wasRunning = true;
        else if (wasRunning) { wasRunning = false; stop(); }
      });
      return true;
    }
    function synth(cue, options) {
      if (!enabled() || context?.state !== 'running') return false;
      const spec = cueSpec(cue, options);
      if (!spec.length) return false;
      const tick = now(), last = lastCue.get(cue) ?? -Infinity;
      if (tick - last < (cue === 'jump-power' ? 65 : 55)) return false;
      lastCue.set(cue, tick);
      for (const {frequency, duration, level, type, delay, to} of spec) {
        const t = context.currentTime + .004 + delay;
        while (voices.size >= 14) end(voices.values().next().value, context.currentTime);
        const osc = context.createOscillator(), gain = context.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(frequency, t);
        if (to !== frequency) osc.frequency.exponentialRampToValueAtTime(to, t + duration * .75);
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(level, t + .007);
        gain.gain.exponentialRampToValueAtTime(.0001, t + duration);
        osc.connect(gain); gain.connect(mixer);
        const voice = {osc, gain}; voices.add(voice);
        osc.onended = () => { voices.delete(voice); try { osc.disconnect(); gain.disconnect(); } catch (_) {} };
        osc.start(t); osc.stop(t + duration + .009);
      }
      return true;
    }
    function unlock(event) {
      if (event?.isTrusted !== true || !enabled()) return false;
      // Touch receives transient activation on pointerup; a touch pointerdown can
      // only make sound once the Start/sound button has already unlocked audio.
      if (event.type === 'pointerdown' && event.pointerType && event.pointerType !== 'mouse' && root.navigator?.userActivation?.isActive === false) return false;
      try {
        if (!init()) return false;
        unlockedAt = now();
        if (context.state === 'running') return true;
        if (unlocking && unlockedAt - unlocking.at < 175) return true;
        const started = {at: unlockedAt}, version = generation;
        unlocking = started;
        Promise.resolve(context.resume()).then(() => {
          if (unlocking !== started || version !== generation) return;
          unlocking = null;
          const next = pending; pending = null;
          if (next && now() - next.at <= 150) synth(next.cue, next.options);
        }).catch(() => { if (unlocking === started) { unlocking = null; pending = null; } });
        return true;
      } catch (_) { return false; }
    }
    function play(cue, options = {}) {
      if (!enabled() || !context) return false;
      try {
        if (context.state === 'running') { pending = null; return synth(cue, options); }
        if (unlocking && now() - unlockedAt <= 150 && has(cues, cue)) {
          pending = {cue, options, at: now()};
        }
      } catch (_) {}
      return false;
    }
    function flash(cue) {
      if (!surface || hidden()) return;
      root.clearTimeout(flashTimer);
      surface.dataset.gameFeedback = cue;
      flashTimer = root.setTimeout(() => { delete surface.dataset.gameFeedback; flashTimer = null; }, 155);
    }
    function haptic(cue, input) {
      if (input !== 'touch' || hidden() || !has(touches, cue) || typeof root.navigator?.vibrate !== 'function') return false;
      if (root.matchMedia?.('(prefers-reduced-motion: reduce)').matches || now() - lastHaptic < 145) return false;
      try {
        if (root.navigator.vibrate(touches[cue]) !== true) return false;
        lastHaptic = now(); vibrating = true;
        root.clearTimeout(vibrationTimer);
        vibrationTimer = root.setTimeout(() => { vibrating = false; vibrationTimer = null; }, touches[cue] + 5);
        return true;
      } catch (_) { return false; }
    }
    function stop() {
      generation++; pending = null; unlocking = null; unlockedAt = -Infinity; lastCue.clear();
      if (context) for (const v of [...voices]) end(v, context.currentTime);
      root.clearTimeout(flashTimer); flashTimer = null;
      if (surface) delete surface.dataset.gameFeedback;
      if (vibrating) { try { root.navigator?.vibrate?.(0); } catch (_) {} }
      vibrating = false; root.clearTimeout(vibrationTimer); vibrationTimer = null;
    }
    return Object.freeze({unlock, play, stop, haptic, flash});
  }
  const api = Object.freeze({create, cueSpec});
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.NewPlayGameFeedback = api;
})(typeof window === 'undefined' ? globalThis : window);
