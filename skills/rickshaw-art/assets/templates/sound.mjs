/* node sound.mjs   writes film.wav. Put each sound on the second its picture happens. */
import { Track } from './lib/sound.mjs';
const s = new Track(8);
s.pad([48, 55, 64], 0, 8, { gain: 0.12 });
[60, 64, 67, 72].forEach((note, i) => s.pluck(note, 0.4 + i * 0.35));
s.bell(84, 5);
for (let i = 0; i < 6; i++) s.drum(5 + i * 0.475, { gain: i % 2 ? 0.15 : 0.3 }).pluck([72, 76, 79, 76, 74, 72][i], 5 + i * 0.475);
s.save('film.wav');
