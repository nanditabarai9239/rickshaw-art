import { Track } from '../lib/sound.mjs';
const s = new Track(9), LEAP = 3.3, LAND = 4.7, beat = 0.42;
s.rain(0, 9, { gain: 0.012 });
/* waiting */
[[0.3, 57], [1.1, 60], [1.9, 59], [2.5, 64], [2.7, 64], [3.05, 57]].forEach(([t, n]) => s.pluck(n, t, { gain: 0.24, bright: 0.35, seconds: 2 }));
/* the leap: a run up, and down again */
[60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 79, 76, 74, 72, 69, 67].forEach((n, i) => s.pluck(n, LEAP + i * 0.085, { gain: 0.2, bright: 0.8, pan: -0.8 + i * 0.1, seconds: 0.9 }));
s.drum(LEAP, { gain: 0.2, high: true }).drum(LAND, { gain: 0.45 }).drum(LAND + 0.24, { gain: 0.2 }).drum(LAND + 0.48, { gain: 0.14 });
/* joy */
for (let i = 0; i < 8; i++) s.drum(5.5 + i * beat, { gain: i % 2 ? 0.16 : 0.32 }).drum(5.5 + (i + 0.5) * beat, { gain: 0.1, high: true, pan: 0.4 });
[[0, 72], [0.5, 76], [1, 79], [2, 81], [2.5, 79], [3, 76], [4, 74], [4.5, 76], [5, 79], [6, 84], [6.5, 83], [7, 84]].forEach(([b, n]) => s.pluck(n, 5.5 + b * beat, { gain: 0.28, bright: 0.75 }).pluck(n - 12, 5.5 + b * beat, { gain: 0.13, pan: -0.3 }));
s.pad([48, 60, 64, 67], 5.5, 3.5, { gain: 0.12, attack: 0.2 }).bell(84, 5.95, { gain: 0.16 }).bell(96, 8.44, { gain: 0.07 });
s.save('the-hilsa.wav');
