// Damp stone and sparse drops, sharing the Gallery's gesture gate and mute bus.
export function createCellarAmbience(ctx, destination, { random = Math.random } = {}) {
  const nodes = new Set(), sources = new Set();
  let disposed = false, amount = 0, nextDrip = null, drips = 0;
  const own = n => (nodes.add(n), n);
  function gain(value) { const n = own(ctx.createGain()); n.gain.value = value; return n; }
  function filter(type, hz, q) {
    const n = own(ctx.createBiquadFilter()); n.type = type; n.frequency.value = hz; n.Q.value = q; return n;
  }
  const bus = gain(0); bus.connect(destination);
  const air = own(ctx.createBufferSource()); air.loop = true;
  air.buffer = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
  const data = air.buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = random() * 2 - 1;
  const hp = filter('highpass', 90, 0.6), lp = filter('lowpass', 740, 0.6), bed = gain(0.07);
  air.connect(hp); hp.connect(lp); lp.connect(bed); bed.connect(bus);
  // A broad room resonance avoids the old electrical-sounding oscillator hum.
  const hollow = filter('bandpass', 235, 3.6), hollowLevel = gain(0.055);
  lp.connect(hollow); hollow.connect(hollowLevel); hollowLevel.connect(bus);
  const breath = own(ctx.createOscillator()), breathLevel = gain(0.014);
  breath.frequency.value = 0.047; breath.connect(breathLevel); breathLevel.connect(bed.gain);
  const wet = own(ctx.createConvolver()); wet.normalize = false;
  const impulse = ctx.createBuffer(2, Math.ceil(ctx.sampleRate * 1.65), ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const channel = impulse.getChannelData(c);
    for (let i = 0; i < channel.length; i++) {
      const t = i / ctx.sampleRate;
      channel[i] = (random() * 2 - 1) * Math.exp(-t * 5.5) * 0.025 / Math.sqrt(ctx.sampleRate / 8000);
    }
    for (const [t, value] of [[0.09, 0.26], [0.19, 0.17], [0.34, 0.09]]) channel[Math.round((t + c * 0.006) * ctx.sampleRate)] += value;
  }
  wet.buffer = impulse;
  const wetFilter = filter('lowpass', 1500, 0.5), wetLevel = gain(0.65);
  wet.connect(wetFilter); wetFilter.connect(wetLevel); wetLevel.connect(bus);
  sources.add(air); air.start(); sources.add(breath); breath.start();
  let lastPan = 0, lastDistance = 0;
  function drip(time, position, yaw) {
    const side = random() < 0.5 ? -1 : 1;
    // Two damp walls of the modeled hall, with varying points along its length.
    const dx = 2.08 + side * 3.3 - position.x, dz = -4 - random() * 7 - position.z;
    const distance = Math.hypot(dx, dz);
    lastDistance = distance;
    lastPan = distance < 0.01 ? 0 : Math.max(-0.75, Math.min(0.75, (dx * Math.cos(yaw) - dz * Math.sin(yaw)) / distance));
    const voice = own(ctx.createOscillator()), level = gain(0);
    const pan = ctx.createStereoPanner ? own(ctx.createStereoPanner()) : gain(1);
    if (pan.pan) pan.pan.value = lastPan;
    const hz = 520 + random() * 570;
    voice.frequency.setValueAtTime(hz * 1.65, time);
    voice.frequency.exponentialRampToValueAtTime(hz, time + 0.045);
    level.gain.setValueAtTime(0, time);
    level.gain.linearRampToValueAtTime((0.026 + random() * 0.014) / (1 + (distance / 5) ** 2), time + 0.006);
    level.gain.exponentialRampToValueAtTime(0.0001, time + 0.22);
    voice.connect(level); level.connect(pan); pan.connect(bus); pan.connect(wet);
    sources.add(voice);
    voice.onended = () => {
      sources.delete(voice);
      for (const n of [voice, level, pan]) { n.disconnect(); nodes.delete(n); }
    };
    voice.start(time); voice.stop(time + 0.25); drips++;
  }
  function update(position, yaw = 0, depth = 0, time = ctx.currentTime) {
    if (disposed) return;
    amount = Math.max(0, Math.min(1, Number(depth) || 0));
    bus.gain.setTargetAtTime(amount * 1.05, time, 0.4);
    if (amount < 0.04) { nextDrip = null; return; }
    if (nextDrip === null) nextDrip = time + 0.7 + random() * 0.8;
    if (time >= nextDrip) {
      drip(time + 0.02, position, yaw);
      nextDrip = time + 2.7 + random() * 4.8;
    }
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    for (const s of sources) { s.onended = null; try { s.stop(); } catch {} }
    for (const n of nodes) n.disconnect();
    sources.clear(); nodes.clear();
  }
  return { update, dispose, inspect: () => ({ disposed, amount, nodes: nodes.size, sources: sources.size, drips, nextDrip, lastPan, lastDistance }) };
}
