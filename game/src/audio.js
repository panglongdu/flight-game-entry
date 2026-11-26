// Skyline Courier — synthesised sound: engine hum tied to throttle, plus
// a chime when a ring is passed. One clear job: audio, no audio assets.
window.SK = window.SK || {};
(function () {
  let ctx = null, osc = null, osc2 = null, gain = null, master = null;

  function ensureAudio() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.12;
      master.connect(ctx.destination);
      osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = 60;
      osc2 = ctx.createOscillator();
      osc2.type = 'triangle';
      osc2.frequency.value = 120;
      gain = ctx.createGain();
      gain.gain.value = 0;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 700;
      osc.connect(filter); osc2.connect(filter);
      filter.connect(gain); gain.connect(master);
      osc.start(); osc2.start();
    } catch (e) { ctx = null; }
  }

  // Called every frame while flying.
  function updateEngine(throttle, speed) {
    if (!ctx || !gain || SK.state.muted) return;
    const target = throttle > 0.02 ? 0.05 + throttle * 0.12 : 0.015;
    gain.gain.setTargetAtTime(target, ctx.currentTime, 0.1);
    const f = 55 + throttle * 130 + speed * 0.35;
    osc.frequency.setTargetAtTime(f, ctx.currentTime, 0.1);
    osc2.frequency.setTargetAtTime(f * 2, ctx.currentTime, 0.1);
  }

  function ringChime() {
    if (!ctx || SK.state.muted) return;
    const t = ctx.currentTime;
    [660, 880, 1320].forEach((freq, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t + i * 0.07);
      g.gain.exponentialRampToValueAtTime(0.25, t + i * 0.07 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.07 + 0.5);
      o.connect(g); g.connect(master);
      o.start(t + i * 0.07); o.stop(t + i * 0.07 + 0.6);
    });
  }

  function toggleMute() {
    SK.state.muted = !SK.state.muted;
    if (master) master.gain.value = SK.state.muted ? 0 : 0.12;
    return SK.state.muted;
  }

  SK.ensureAudio = ensureAudio;
  SK.updateEngine = updateEngine;
  SK.ringChime = ringChime;
  SK.toggleMute = toggleMute;
})();
