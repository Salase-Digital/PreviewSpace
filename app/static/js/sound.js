// Small synthesised sounds, off until the visitor turns them on.
const Sound = (() => {
  let context = null;
  let enabled = false;

  function tone(from, to, seconds, type = "square", volume = 0.05) {
    if (!enabled) return;
    const start = context.currentTime;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(from, start);
    oscillator.frequency.exponentialRampToValueAtTime(to, start + seconds);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + seconds);
  }

  function rumble(seconds) {
    if (!enabled) return;
    const buffer = context.createBuffer(1, context.sampleRate * seconds, context.sampleRate);
    const samples = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < samples.length; i++) {
      last = (last + 0.03 * (Math.random() * 2 - 1)) / 1.03;
      samples[i] = last * 5 * (1 - i / samples.length);
    }
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(context.destination);
    source.start();
  }

  return {
    toggle() {
      enabled = !enabled;
      if (enabled) {
        context = context || new AudioContext();
        context.resume();
        tone(440, 880, 0.15, "sine");
      }
      return enabled;
    },
    boost: () => tone(220 + Math.random() * 80, 520, 0.09, "triangle"),
    count: () => tone(660, 660, 0.18, "sine", 0.09),
    liftoff: () => rumble(4),
    arrive: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, f, 0.3, "sine", 0.08), i * 120)),
    hit: () => tone(320, 90, 0.12),
    damage: () => tone(160, 40, 0.35, "sawtooth", 0.09),
    power: () => tone(500, 1200, 0.2, "sine", 0.08),
  };
})();
