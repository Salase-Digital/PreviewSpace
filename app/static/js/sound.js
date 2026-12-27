// Synthesised sounds and a small generative soundtrack. Silent until switched on.
let context = null;
let enabled = false;
let master;
let timer = null;
let step = 0;

function tone(from, to, seconds, type = "square", volume = 0.05, delay = 0) {
  if (!enabled) return;
  const start = context.currentTime + delay;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(from, start);
  oscillator.frequency.exponentialRampToValueAtTime(to, start + seconds);
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  oscillator.connect(gain).connect(master);
  oscillator.start(start);
  oscillator.stop(start + seconds);
}

function rumble(seconds, volume, cutoff) {
  if (!enabled) return;
  const buffer = context.createBuffer(1, context.sampleRate * seconds, context.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = (Math.random() * 2 - 1) * Math.sin((i / samples.length) * Math.PI) ** 0.6;
  const source = context.createBufferSource();
  const filter = context.createBiquadFilter();
  const gain = context.createGain();
  source.buffer = buffer;
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(cutoff, context.currentTime);
  filter.frequency.exponentialRampToValueAtTime(cutoff * 4, context.currentTime + seconds * 0.5);
  gain.gain.value = volume;
  source.connect(filter).connect(gain).connect(master);
  source.start();
}

const CHORDS = [[45, 57, 60, 64, 67], [41, 53, 57, 60, 64], [48, 55, 60, 64, 71], [43, 55, 59, 62, 69]];
const hertz = (note) => 440 * 2 ** ((note - 69) / 12);
function music() {
  const chord = CHORDS[Math.floor(step / 16) % CHORDS.length];
  if (step % 16 === 0) tone(hertz(chord[0]), hertz(chord[0]), 3.2, "triangle", 0.08);
  tone(hertz(chord[1 + ((step * 3) % 4)] + (step % 8 > 5 ? 12 : 0)), hertz(chord[1 + ((step * 3) % 4)]), 0.32, "sine", step % 4 ? 0.02 : 0.035);
  step++;
}

export const sound = {
  toggle() {
    enabled = !enabled;
    clearInterval(timer);
    if (enabled) {
      if (!context) {
        context = new AudioContext();
        master = context.createDynamicsCompressor();
        master.connect(context.destination);
      }
      context.resume();
      timer = setInterval(() => document.hidden || music(), 210);
    }
    return enabled;
  },
  boost: () => tone(220 + Math.random() * 120, 620, 0.09, "triangle"),
  count: () => tone(660, 660, 0.2, "sine", 0.12),
  liftoff: () => rumble(6, 0.9, 120),
  whoosh: () => rumble(1.8, 0.22, 300),
  arrive: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, f, 0.4, "sine", 0.09, i * 0.12)),
  hit: () => tone(340, 90, 0.1, "square", 0.03),
  boom: () => { tone(150, 30, 0.6, "sawtooth", 0.12); rumble(0.9, 0.5, 200); },
  damage: () => tone(170, 40, 0.35, "sawtooth", 0.1),
  power: () => tone(500, 1300, 0.22, "sine", 0.09),
  right: () => { tone(660, 660, 0.12, "sine", 0.1); tone(990, 990, 0.25, "sine", 0.1, 0.12); },
  wrong: () => tone(220, 110, 0.4, "sawtooth", 0.06),
};
