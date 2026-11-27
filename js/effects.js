/* THE UNCLES COLLECTION — sound engine
   Ambient score: assets/audio/ambient.mp3 (original, synthesised for this site).
   Sound effects are generated live with the Web Audio API — no third-party audio. */
window.FX = (() => {
  let ctx = null, master = null, noiseBuf = null, amb = null;
  let on = true;
  try { on = localStorage.getItem('uncles-sound') !== 'off'; } catch (e) {}
  const AMB_VOL = 0.55;

  function init() {
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.85;
      master.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { ctx = null; }
  }

  function ambient() {
    if (!amb) {
      amb = new Audio('assets/audio/ambient.mp3');
      amb.loop = true;
      amb.preload = 'auto';
      amb.volume = AMB_VOL;
    }
    return amb;
  }

  /* must be called from a user gesture (tap / click) */
  function unlock() {
    init();
    if (ctx && ctx.state === 'suspended') ctx.resume();
    if (on) { const p = ambient().play(); if (p && p.catch) p.catch(() => {}); }
  }

  function setOn(v) {
    on = v;
    try { localStorage.setItem('uncles-sound', v ? 'on' : 'off'); } catch (e) {}
    if (v) unlock(); else if (amb) amb.pause();
  }

  let duckTimer = null;
  function duck(down) {
    if (!amb) return;
    clearInterval(duckTimer);
    const target = down ? 0.12 : AMB_VOL;
    duckTimer = setInterval(() => {
      const v = amb.volume + (target - amb.volume) * 0.2;
      amb.volume = Math.max(0, Math.min(1, v));
      if (Math.abs(target - amb.volume) < 0.01) { amb.volume = target; clearInterval(duckTimer); }
    }, 40);
  }

  const ready = () => on && ctx && ctx.state !== 'closed';

  function noise(t, dur, type, freq, q, peak, attack = 0.002) {
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(master);
    s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05);
    return f;
  }

  function tone(t, type, f0, f1, dur, peak, attack = 0.005, dest = master) {
    const o = ctx.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest);
    o.start(t); o.stop(t + dur + 0.05);
  }

  let lastKey = 0;
  /* typewriter key */
  function key() {
    if (!ready()) return;
    const t = ctx.currentTime;
    if (t - lastKey < 0.03) return;
    lastKey = t;
    noise(t, 0.035, 'bandpass', 2600 + Math.random() * 1800, 3, 0.35);
    tone(t, 'square', 180 + Math.random() * 40, 90, 0.04, 0.05);
  }

  /* projector tick for the countdown */
  function tick() {
    if (!ready()) return;
    const t = ctx.currentTime;
    tone(t, 'sine', 1150, 1150, 0.12, 0.25);
    noise(t, 0.06, 'highpass', 3000, 1, 0.25);
    tone(t, 'sine', 70, 45, 0.35, 0.5);
  }

  /* deep cinematic boom */
  function boom() {
    if (!ready()) return;
    const t = ctx.currentTime;
    tone(t, 'sine', 110, 32, 2.2, 0.9, 0.01);
    tone(t, 'triangle', 55, 30, 1.6, 0.35, 0.01);
    noise(t, 1.8, 'lowpass', 500, 0.7, 0.6, 0.01);
  }

  /* orchestral hit on "I need my money by Monday!" */
  function hit() {
    if (!ready()) return;
    const t = ctx.currentTime;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(3200, t);
    lp.frequency.exponentialRampToValueAtTime(500, t + 1.8);
    lp.connect(master);
    [73.42, 146.83, 174.61, 220, 293.66, 349.23].forEach((f, i) => {
      tone(t, 'sawtooth', f, f, 2.2, 0.09, 0.008, lp);
      tone(t, 'sawtooth', f * 1.006, f * 1.006, 2.2, 0.06, 0.008, lp);
    });
    tone(t, 'sine', 90, 34, 1.6, 0.8, 0.005);
    noise(t, 0.5, 'bandpass', 1200, 0.8, 0.35, 0.003);
  }

  /* whoosh into a file */
  function whoosh() {
    if (!ready()) return;
    const t = ctx.currentTime;
    const f = noise(t, 0.95, 'bandpass', 300, 1.4, 0.45, 0.45);
    f.frequency.setValueAtTime(250, t);
    f.frequency.exponentialRampToValueAtTime(2600, t + 0.8);
    tone(t + 0.6, 'sine', 80, 40, 0.6, 0.35);
  }

  /* rubber stamp slam */
  function stamp() {
    if (!ready()) return;
    const t = ctx.currentTime;
    tone(t, 'sine', 140, 48, 0.22, 0.8, 0.002);
    noise(t, 0.09, 'lowpass', 1400, 0.8, 0.55);
  }

  /* warm swell for the announcement */
  function reveal() {
    if (!ready()) return;
    const t = ctx.currentTime + 0.05;
    const g = ctx.createGain(); g.gain.value = 1; g.connect(master);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800; lp.connect(g);
    [146.83, 185, 220, 293.66, 369.99, 440].forEach((f, i) => {
      const o = ctx.createOscillator(); o.type = i % 2 ? 'triangle' : 'sine';
      o.frequency.value = f; o.detune.value = (Math.random() - 0.5) * 8;
      const e = ctx.createGain();
      e.gain.setValueAtTime(0.0001, t);
      e.gain.exponentialRampToValueAtTime(0.07, t + 1.6 + i * 0.12);
      e.gain.exponentialRampToValueAtTime(0.0001, t + 7);
      o.connect(e); e.connect(lp); o.start(t); o.stop(t + 7.1);
    });
    noise(t, 2.5, 'highpass', 6000, 0.5, 0.05, 1.2);
  }

  document.addEventListener('visibilitychange', () => {
    if (!amb) return;
    if (document.hidden) amb.pause();
    else if (on) { const p = amb.play(); if (p && p.catch) p.catch(() => {}); }
  });

  return { unlock, setOn, isOn: () => on, duck, key, tick, boom, hit, whoosh, stamp, reveal };
})();
