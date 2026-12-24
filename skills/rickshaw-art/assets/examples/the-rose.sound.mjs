/* node the-rose.sound.mjs   writes the-rose.wav for the-rose.html */
import { Track } from '../lib/sound.mjs';
const s = new Track(12), TAKE = 6.15, beat = 0.475, T0 = 7.125;
/* grey part: rain, slow and low */
s.rain(0, 7.3, { gain: 0.045 }).pad([45, 52, 57, 60], 0, 6.6, { gain: 0.16, attack: 1.2, release: 1 });
[[0.5, 57], [1.3, 64], [2.1, 60], [2.9, 59]].forEach(([t, n]) => s.pluck(n, t, { gain: 0.24, pan: -0.2, seconds: 2, bright: 0.25 }));
[[3.45, 64], [3.7, 67], [3.95, 69], [4.2, 72], [4.9, 71], [5.4, 72], [5.8, 74]].forEach(([t, n]) => s.pluck(n, t, { gain: 0.22, pan: 0.1, bright: 0.5 }));
/* she takes it */
s.bell(84, TAKE, { gain: 0.22 });
[60, 64, 67, 71, 72, 76, 79, 83, 84, 88].forEach((n, i) => s.pluck(n, 6.3 + i * 0.075, { gain: 0.17, pan: -0.6 + i * 0.13, bright: 0.7 }).bell(n + 12, 6.3 + i * 0.075, { gain: 0.05, seconds: 1.2 }));
/* happy part, on the heart's pulse */
[[48, 60, 64, 67], [53, 60, 65, 69], [55, 59, 62, 67], [48, 60, 64, 67]].forEach((c, k) => s.pad(c, T0 + k * 2 * beat, 2 * beat + 0.5, { gain: 0.13, attack: 0.15, release: 0.45 }));
[[0, 76], [0.5, 79], [1, 81], [1.5, 79], [2, 84], [3, 81], [3.5, 79], [4, 76], [4.5, 74], [5, 72], [5.5, 74], [6, 76], [6.5, 79], [7, 81], [7.5, 83], [8, 84]].forEach(([b, n]) => s.pluck(n, T0 + b * beat, { gain: 0.27, pan: 0.12, bright: 0.75 }).pluck(n - 12, T0 + b * beat, { gain: 0.13, pan: -0.2 }));
for (let i = 0; i < 9; i++) s.drum(T0 + i * beat, { gain: i % 2 ? 0.16 : 0.34 }).drum(T0 + (i + 0.5) * beat, { gain: 0.11, pan: 0.35, high: true });
s.save('the-rose.wav');
