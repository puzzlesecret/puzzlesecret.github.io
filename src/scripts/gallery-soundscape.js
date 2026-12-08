import { createEntranceWind } from './gallery-entrance-wind.js';
import { createGalleryClockSound } from './gallery-clock-sound.js';
import { createCellarAmbience } from './gallery-cellar-sound.js';
import { createGalleryRadio } from './gallery-radio.js';
// Cabin ambience, with licensed recorded clock escapement and station music.
// Source positions match the modeled stove, east window and north vault door.
export const GALLERY_SOUND_SOURCES = Object.freeze({
  stove: Object.freeze({ x: 3.15, z: 2.65, reach: 2.0 }),
  window: Object.freeze({ x: 4.08, z: -0.5, reach: 2.1 }),
  door: Object.freeze({ x: -1.5, z: -3.93, reach: 1.9 }),
});

export function gallerySoundMix(position, yaw = 0, below = false) {
  const depth = Math.max(0, Math.min(1, Number(below) || 0));
  const mix = {};
  for (const [key, source] of Object.entries(GALLERY_SOUND_SOURCES)) {
    const dx = source.x - position.x, dz = source.z - position.z;
    const distance = Math.hypot(dx, dz);
    mix[key] = {
      gain: (1 - 0.965 * depth) / (1 + (distance / source.reach) ** 2),
      pan: distance < 0.01 ? 0 : Math.max(-0.8, Math.min(0.8, (dx * Math.cos(yaw) - dz * Math.sin(yaw)) / distance)),
    };
  }
  return mix;
}

export function createGallerySoundscape(ctx, destination, { random = Math.random } = {}) {
  const nodes = new Set(), sources = new Set();
  let disposed = false, events = 0;
  const own = node => (nodes.add(node), node);
  const gain = value => { const n = own(ctx.createGain()); n.gain.value = value; return n; };
  const filter = (type, frequency, q = 0.6) => {
    const n = own(ctx.createBiquadFilter()); n.type = type; n.frequency.value = frequency; n.Q.value = q; return n;
  };
  const start = (source, time = ctx.currentTime) => { sources.add(source); source.start(time); };
  const bus = gain(0); bus.connect(destination);
  bus.gain.setTargetAtTime(1.28, ctx.currentTime, 1.1);
  const emitters = {};
  for (const key of Object.keys(GALLERY_SOUND_SOURCES)) {
    const level = gain(0), pan = ctx.createStereoPanner ? own(ctx.createStereoPanner()) : gain(1);
    level.connect(pan); pan.connect(bus); emitters[key] = { level, pan };
  }
  const room = gain(0); room.connect(bus);
  const noiseBuffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 4), ctx.sampleRate);
  const samples = noiseBuffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = random() * 2 - 1;
  // Keep the approved upstairs random sequence unchanged at depth zero.
  const cellar = createCellarAmbience(ctx, bus);
  const radio = createGalleryRadio(ctx, bus);
  const hallClock = createGalleryClockSound(ctx, bus);
  // Bypass the slow ambience fade so the entrance push is immediate.
  const entranceWind = createEntranceWind(ctx, destination);
  function noise(destinationNode, frequency, volume, offset = 0) {
    const source = own(ctx.createBufferSource()); source.buffer = noiseBuffer; source.loop = true;
    const lp = filter('lowpass', frequency), level = gain(volume);
    source.connect(lp); lp.connect(level); level.connect(destinationNode);
    sources.add(source); source.start(ctx.currentTime, offset); return level;
  }
  function oscillator(destinationNode, frequency, volume, type = 'sine') {
    const o = own(ctx.createOscillator()), level = gain(volume);
    o.type = type; o.frequency.value = frequency; o.connect(level); level.connect(destinationNode); start(o);
    return { oscillator: o, level };
  }
  noise(emitters.stove.level, 1350, 0.052);
  const wind = noise(emitters.window.level, 520, 0.14, 1.1);
  oscillator(wind.gain, 0.065, 0.042);
  // A breathier upper layer keeps wind recognizable on small phone speakers.
  const wh = filter('bandpass', 850, 1.2); wh.connect(emitters.window.level);
  noise(wh, 2000, 0.035, 2.3);
  noise(room, 360, 0.018, 0.7);
  // Soft open fifths, not the cavern rumble used by the other vaults.
  const music = gain(1); music.connect(emitters.door.level);
  [146.832, 220, 293.665].forEach((f, i) => {
    const voice = oscillator(music, f, [0.008, 0.006, 0.0035][i]);
    oscillator(voice.level.gain, 0.031 + i * 0.009, 0.0015);
    voice.oscillator.detune.value = i === 1 ? -3 : 2;
  });
  let nextCrack = ctx.currentTime + 0.3;
  let nextWood = ctx.currentTime + 18 + random() * 18;
  let nextWolf = ctx.currentTime + 55 + random() * 35;
  let nextNote = ctx.currentTime + 9 + random() * 8;
  let lastMix = null;

  // Each finite voice disconnects on end. Scheduling is driven by audio time;
  // returning from a suspended tab never catches up a queue of missed sounds.
  function finite(source, chain, time, duration) {
    source.onended = () => {
      sources.delete(source);
      for (const n of [source, ...chain]) { n.disconnect(); nodes.delete(n); }
    };
    start(source, time); source.stop(time + duration); events++;
  }
  function crack(time, wood = false) {
    const source = own(ctx.createBufferSource()); source.buffer = noiseBuffer;
    const f = filter('bandpass', wood ? 290 : 950 + random() * 1900, wood ? 3 : 0.7);
    const level = gain(0), duration = wood ? 0.42 : 0.035 + random() * 0.065;
    level.gain.setValueAtTime(0, time);
    level.gain.linearRampToValueAtTime(wood ? 0.065 : 0.08 + random() * 0.12, time + 0.003);
    level.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    source.connect(f); f.connect(level); level.connect(wood ? room : emitters.stove.level);
    finite(source, [f, level], time, duration + 0.02);
  }
  function note(time) {
    const source = own(ctx.createOscillator()), level = gain(0);
    source.frequency.value = [293.665, 329.628, 440][Math.floor(random() * 3)];
    level.gain.setValueAtTime(0, time);
    level.gain.linearRampToValueAtTime(0.008, time + 0.65);
    level.gain.exponentialRampToValueAtTime(0.0001, time + 6);
    source.connect(level); level.connect(music); finite(source, [level], time, 6.1);
  }
  function wolf(time) {
    // Soft harmonics rise together and slowly fall; filtered breath and a quiet
    // delayed tail place this beyond the glass rather than beside the visitor.
    const delay = own(ctx.createDelay(1)); delay.delayTime.value = 0.43;
    const echo = gain(0.2); delay.connect(echo); echo.connect(emitters.window.level);
    const breathSource = own(ctx.createBufferSource()); breathSource.buffer = noiseBuffer; breathSource.loop = true;
    const breathFilter = filter('bandpass', 720, 1), breathLevel = gain(0);
    breathLevel.gain.setValueAtTime(0, time); breathLevel.gain.linearRampToValueAtTime(0.014, time + 1.5);
    breathLevel.gain.linearRampToValueAtTime(0, time + 5.8);
    breathSource.connect(breathFilter); breathFilter.connect(breathLevel); breathLevel.connect(emitters.window.level);
    finite(breathSource, [breathFilter, breathLevel], time, 6);
    [1, 2, 3].forEach((harmonic, i) => {
      const source = own(ctx.createOscillator()), level = gain(0);
      source.frequency.setValueAtTime(250 * harmonic, time);
      source.frequency.exponentialRampToValueAtTime(365 * harmonic, time + 1.6);
      source.frequency.exponentialRampToValueAtTime(310 * harmonic, time + 3.7);
      source.frequency.exponentialRampToValueAtTime(225 * harmonic, time + 5.7);
      level.gain.setValueAtTime(0, time);
      level.gain.linearRampToValueAtTime([0.012, 0.004, 0.0015][i], time + 1.4 + i * 0.1);
      level.gain.linearRampToValueAtTime(0.007 / harmonic, time + 3.5);
      level.gain.linearRampToValueAtTime(0, time + 6);
      source.connect(level); level.connect(emitters.window.level); level.connect(delay);
      // Last voice lives long enough for the delay to drain before disconnecting.
      finite(source, i === 2 ? [level, delay, echo] : [level], time, i === 2 ? 6.6 : 6.1);
    });
  }
  function update(position, yaw = 0, below = false, time = ctx.currentTime, depth = Number(below), clockPosition) {
    if (disposed) return;
    const amount = Math.max(0, Math.min(1, Number(depth) || 0));
    lastMix = gallerySoundMix(position, yaw, amount);
    cellar.update(position, yaw, amount, time);
    radio.update(position,yaw,amount,time);
    hallClock.update(position,yaw,amount,time,performance.now()/1000,Date.now(),clockPosition);
    for (const [key, value] of Object.entries(lastMix)) {
      emitters[key].level.gain.setTargetAtTime(value.gain, time, 0.22);
      if (emitters[key].pan.pan) emitters[key].pan.pan.setTargetAtTime(value.pan, time, 0.22);
    }
    room.gain.setTargetAtTime(0.55 - 0.52 * amount, time, 0.35);
    if (time >= nextCrack) { crack(time + 0.015); nextCrack = time + 0.18 + random() * 0.45; }
    if (time >= nextWood) { crack(time + 0.02, true); nextWood = time + 22 + random() * 26; }
    if (time >= nextNote) { note(time + 0.02); nextNote = time + 18 + random() * 16; }
    if (time >= nextWolf) { wolf(time + 0.02); nextWolf = time + 100 + random() * 90; }
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    cellar.dispose();
    radio.dispose();
    hallClock.dispose();
    entranceWind.dispose();
    for (const s of sources) { try { s.stop(); } catch {} s.onended = null; }
    for (const n of nodes) n.disconnect();
    nodes.clear(); sources.clear();
  }
  return { update, dispose, playEntranceWind:entranceWind.play, stopEntranceWind:entranceWind.stop, setRadio:radio.setOn, pauseClock:()=>hallClock.pause(), inspect: () => ({ disposed, nodes: nodes.size, sources: sources.size, events, mix: lastMix, nextWolf, cellar: cellar.inspect(),radio:radio.inspect(),clock:hallClock.inspect(),entranceWind:entranceWind.inspect() }) };
}
