/* sound.mjs: a small synthesiser for film soundtracks. No samples and no dependencies, so there is no licence to clear.
   const s = new Track(12); s.rain(0, 6).pluck(60, 1.2, { gain: .25 }).bell(84, 6.1); s.save('film.wav');
   Notes are MIDI numbers (60 is middle C). Times are seconds. pan runs from -1 (left) to 1 (right). */
import fs from 'node:fs';
const SR = 44100;
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
export class Track {
  constructor(seconds, seed = 5) {
    this.length = Math.round(seconds * SR);
    this.L = new Float64Array(this.length);
    this.R = new Float64Array(this.length);
    let s = seed;
    this.random = () => (s = (s * 48271) % 2147483647) / 2147483647;
  }
  add(wave, at, gain = 1, pan = 0) {
    const i0 = Math.round(at * SR),
      l = Math.cos(((pan + 1) * Math.PI) / 4) * gain,
      r = Math.sin(((pan + 1) * Math.PI) / 4) * gain;
    for (let i = 0; i < wave.length && i0 + i < this.length; i++) {
      if (i0 + i < 0) continue;
      this.L[i0 + i] += wave[i] * l;
      this.R[i0 + i] += wave[i] * r;
    }
    return this;
  }
  /* plucked string, close to a dotara; bright 0..1 */
  pluck(note, at, { gain = 0.25, pan = 0, seconds = 1.6, bright = 0.6 } = {}) {
    const p = Math.max(2, Math.floor(SR / hz(note) - 0.5)),
      n = Math.round(seconds * SR),
      y = new Float64Array(n),
      b = [];
    let last = 0,
      sum = 0,
      peak = 1e-9;
    for (let i = 0; i < p; i++) sum += b[i] = last = (1 - bright * 0.6) * (this.random() * 2 - 1) + bright * 0.6 * last;
    for (let i = 0; i < n; i++) {
      y[i] = (i < p ? b[i] - sum / p : 0) + 0.99825 * 0.5 * ((y[i - p] || 0) + (y[i - p - 1] || 0));
      peak = Math.max(peak, Math.abs(y[i]));
    }
    for (let i = 0; i < n; i++) y[i] = (y[i] / peak) * Math.min(1, (n - i) / (0.05 * SR));
    return this.add(y, at, gain, pan);
  }
  /* small brass bell */
  bell(note, at, { gain = 0.15, pan = 0, seconds = 2.2 } = {}) {
    const f = hz(note);
    return this.add(
      tone(
        seconds,
        (t) =>
          Math.min(1, t / 0.002) *
          [
            [1, 1, 2.2],
            [2.76, 0.45, 3.6],
            [5.4, 0.2, 6],
          ].reduce((s, [r, g, k]) => s + g * Math.sin(6.28318 * f * r * t) * Math.exp(-t * k), 0),
      ),
      at,
      gain,
      pan,
    );
  }
  /* hand drum: low (dhol bass) or high (rim) */
  drum(at, { gain = 0.3, pan = 0, high = false } = {}) {
    const [a, b, k, d] = high ? [420, 300, 30, 0.12] : [150, 62, 9, 0.34];
    let phase = 0;
    return this.add(
      tone(d, (t) => {
        phase += (6.28318 * (b + (a - b) * Math.exp(-t * 28))) / SR;
        return Math.sin(phase) * Math.exp(-t * k);
      }),
      at,
      gain,
      pan,
    );
  }
  /* soft held chord */
  pad(notes, at, seconds, { gain = 0.14, pan = 0, attack = 0.6, release = 0.8 } = {}) {
    return this.add(
      tone(
        seconds,
        (t) =>
          (Math.min(1, t / attack) *
            Math.min(1, (seconds - t) / release) *
            notes.reduce((s, m) => s + Math.sin(6.28318 * hz(m) * 0.9985 * t) + Math.sin(6.28318 * hz(m) * 1.0015 * t), 0)) /
          notes.length /
          2,
      ),
      at,
      gain,
      pan,
    );
  }
  /* rain from one time to another, with drops */
  rain(from, to, { gain = 0.05, fade = 0.8 } = {}) {
    const n = Math.round((to - from) * SR);
    for (const pan of [-0.7, 0.7]) {
      const y = new Float64Array(n);
      let lo = 0,
        hi = 0;
      for (let i = 0; i < n; i++) {
        const w = this.random() * 2 - 1;
        lo += 0.55 * (w - lo);
        hi += 0.12 * (lo - hi);
        y[i] = (lo - hi) * Math.min(1, i / (fade * SR), (n - i) / (fade * SR));
      }
      this.add(y, from, gain * 2, pan);
    }
    for (let k = 0; k < (to - from) * 19; k++) {
      const f = 1500 + this.random() * 1700;
      this.add(
        tone(0.05, (t) => Math.sin(6.28318 * f * t) * Math.exp(-t * 90)),
        from + this.random() * (to - from),
        0.02 * this.random(),
        this.random() * 1.6 - 0.8,
      );
    }
    return this;
  }
  /* peak is the loudest sample, room is how much echo */
  save(file, { peak = 0.8, room = 0.16, fadeOut = 0.5 } = {}) {
    const out = [this.L, this.R].map((x, c) => echo(x, room, c));
    let top = 1e-9;
    for (const x of out)
      for (let i = 0; i < x.length; i++) {
        x[i] *= Math.min(1, (x.length - i) / (fadeOut * SR));
        top = Math.max(top, Math.abs(x[i]));
      }
    const b = Buffer.alloc(44 + this.length * 4);
    b.write('RIFF', 0);
    b.writeUInt32LE(36 + this.length * 4, 4);
    b.write('WAVEfmt ', 8);
    b.writeUInt32LE(16, 16);
    b.writeUInt16LE(1, 20);
    b.writeUInt16LE(2, 22);
    b.writeUInt32LE(SR, 24);
    b.writeUInt32LE(SR * 4, 28);
    b.writeUInt16LE(4, 32);
    b.writeUInt16LE(16, 34);
    b.write('data', 36);
    b.writeUInt32LE(this.length * 4, 40);
    for (let i = 0; i < this.length; i++) for (const c of [0, 1]) b.writeInt16LE(Math.round((out[c][i] / top) * peak * 32767), 44 + i * 4 + c * 2);
    fs.writeFileSync(file, b);
    return file;
  }
}
function tone(seconds, f) {
  const y = new Float64Array(Math.round(seconds * SR));
  for (let i = 0; i < y.length; i++) y[i] = f(i / SR);
  return y;
}
/* four feedback delays, enough to stop the notes sounding like they are in a cupboard */
function echo(x, amount, channel) {
  const y = Float64Array.from(x);
  for (const ms of [29.7, 37.1, 41.1, 43.7]) {
    const d = Math.round(((ms + channel * 1.3) * SR) / 1000),
      z = new Float64Array(x.length);
    for (let i = d; i < x.length; i++) y[i] += amount * 0.5 * (z[i] = x[i - d] + 0.74 * z[i - d]);
  }
  return y;
}
