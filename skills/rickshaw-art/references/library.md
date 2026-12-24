# The library

`assets/lib/rickshaw.js` puts everything on one global, `Rk`. Drawing calls return SVG strings, so you join them with
`+` and place them with `at` or `rot`. It runs in a page and in Node (`vm.runInThisContext(fs.readFileSync(...))`).

Contents: placing, paint, shapes and combs, flowers, animals and things, trims, words, scenery, people, motion.

## Placing

| Call | Does |
| --- | --- |
| `at(s, x, y, scale = 1, flip = false)` | move and scale; `flip` mirrors left to right |
| `rot(s, degrees, x = 0, y = 0, scale = 1)` | turn, then move |
| `both(s)` | the drawing plus its mirror image across x = 0. Draw one side only and keep it in x < 0 or x > 0 |
| `mount(w, h, s, label)` | puts the finished picture on the page. `label` is read to people who cannot see it |
| `defs` | shared gradients. Put it in any SVG you build without `mount` |
| `n(v)` | rounds, to keep files small |
| `rnd(seed)` | returns a repeatable random function. `Math.random` would change every frame |

## Paint

`Rk.C`: `red deep` · `green leaf dark mint` · `gold lemon orange` · `pink blush plum` · `blue sky night teal` ·
`cream ink`. `deep`, `dark` and `night` are the shades of red, green and blue. Outlines are `ink`, never pure black.

## Shapes and combs

A shape is `{ d, pts }`: a path and the points along it. The comb needs the points.

- `shape([x, y], [[c1x, c1y, c2x, c2y, x, y], ...], per = 16)`: a closed outline from cubic curves.
- `sym([0, topY], [...right side...], per)`: draws the right side and mirrors it. Start and end on x = 0. Use it for
  faces, fruit, pots, anything seen from the front.
- `circle(r)`, `heart(r)`: ready shapes.
- `fillp(d, colour)`, `line(d, colour, width)`, `dot(x, y, r, colour)`: plain fill, line, dot.
- `taper(x0, y0, x1, y1, width, bend)`: path of one brush mark, pointed at both ends. Whiskers, stripes, veins.
- `comb(shape, { to, fill, from = 0, until = 1, step = 2, depth = .5, vary = .35, gap = .22, seed = 7 })`

How to steer `comb`:

- `to` is the point the strokes run towards, or a function `m => [x, y]` of each starting point. A point gives a round
  thing. `m => [m[0] * .5, m[1] + 60]` gives cloth that falls.
- `from` and `until` pick the part of the outline, 0 to 1, in drawing order. With `sym` the order is down the right side
  and back up the left, so `.04` to `.46` is the right and `.54` to `.96` the left.
- `step` is how many points each stroke spans. Smaller is finer. If strokes merge into a solid band, raise `step` or
  `gap`; if they look like shark teeth, lower `step` or raise `per` in the shape.
- `depth` is how far they reach, 0 to 1. Skin .2 to .25, cloth .4 to .7, suns .35.

```js
const pot = Rk.sym([0, -60], [[70, -60, 90, 0, 60, 60], [40, 74, 20, 74, 0, 74]], 26);
s += Rk.fillp(pot.d, C.orange)
  + Rk.comb(pot, { to: [0, 10], from: .54, until: .96, fill: C.lemon, depth: .4, step: 1.4 })   // light
  + Rk.comb(pot, { to: [0, 10], from: .04, until: .46, fill: C.deep, depth: .4, step: 1.4 })    // shade
  + Rk.line(pot.d, C.ink, 4);
```

## Flowers

Origin at the base for `petal` and `leaf`, which grow upwards; at the middle for the rest.

`petal(length, width, base, tip, deep)` · `leaf(length, width, { base, lite, dark, rib })` ·
`lotus(r, { base, tip, deep })` · `rosette(r, petals, base, tip, deep, eye)` · `rose(r, { base, tip, deep })` ·
`longRose()` (held at the origin, bloom 172 above it) · `vine(path, [[x, y, angle, length], ...])`

## Animals and things

Boxes are x from..to, y from..to at scale 1.

| Call | Box | Notes |
| --- | --- | --- |
| `bird('parrot')` | -99..332, 32..275 | faces right. Group `.flap` is the wing. Options `wing`, `tail` in degrees |
| `bird('peacock')` | -127..340, 2..346 | as above |
| `tiger()` | -338..338, -294..329 | face from the front |
| `paw()` | -80..80, -74..56 | |
| `cat({ base, lite, dark, collar })` | -160..215, -174..335 | sitting, seen from the front, smug |
| `fish({ bend, base, dark, fin })` | -206..165, -90..90 | a hilsa facing right. Move `bend` between -1 and 1 to make it leap or flop |
| `boat({ base, dark, trim })` | -455..455, -135..150 | side view, rim at y = 0. Draw the passengers first |
| `glass()` | -62..62, -109..100 | milk tea |
| `steam(height, wobble)` | grows up from 0 | |
| `rickshaw({ board, num, plate, spin, sway })` | -390..390, -1025..20 | from behind, origin on the road. 300 KB, so draw it once |
| `plate({ text, bird })` | -235..235, -79..79 | returns layers `tin ground birds heart text`; join the ones you want |
| `loveHeart(r, colour)` | r each way | for scattering |

## Trims

`medallion(r, face, { rim, band, ground })` · `cord(path, width)` brass rope · `studs(x0, x1, y, step, r)` ·
`scallopEdge(shape, count, r, [colours])` drawn before the shape · `star(r, a, b)` · `paisley(r, a, b)` ·
`frame(w, h, thickness, { base })` flowers and leaves all round, drawn last

## Words

`letters(text, { x, y, size, top, bot, edge, shade, ew = .09, split = .5 })`. `y` is the baseline. Fonts: `RkAtma`
(default, painted) and `RkAnek` (for reading), both with Bengali and Latin.

- Size it to about 80% of the space. Bengali runs to roughly `size * .7` a letter; measure in the render.
- `ew` is the width of the pale edge. Use .05 to .07 for small or crowded words, or the counters close up.
- Bengali vowel signs reach well above and below: leave `size * 1.15` over the baseline and `size * .35` under it, clear of
  the frame.
- `top` and `bot` need to differ in lightness, or the combing vanishes.

## Scenery

`rays(r, count, a, b)` · `sun(r, { base, lite, rim })` · `heartSun(r)` · `cloud({ base, lite })` · `palm(height)` ·
`band(x0, x1, y, bottom, colour, lite, { up, depth, wave })` a full-width layer: water, or grass with `up: true`

## People

`figure('girl' | 'boy', options)`: waist up. Origin is the middle of the face, the hair starts near y = -170 and the body
runs to y = 824, so let the picture's edge, a table or grass cut it off.

| Option | Values |
| --- | --- |
| `mood` | `calm sad surprised nervous happy blissful` |
| `face` | fine control over the mood: `open` 0 to 1.15, `look` [x, y] from -1 to 1, `smile` -1 to 1, `mouth` 0 to 1, `oh`, `raise`, `worry`, `turn` -1 to 1, `blush`, `happy`, `spark` |
| `tilt` | head tilt in degrees |
| `skin` | `wheat honey brown deep`, or `{ base, lite, dark, lip, lipLite }` |
| `left`, `right` | the arm on the viewer's left or right: `'down' 'heart' 'offer' 'wave' 'cup'`, `false`, or `{ pose, hand, elbow, hold, angle }` |
| `scarf`, `scarfLite` | headscarf colours |
| `bindi`, `glasses`, `moustache` | true or false |
| `old` | true for silver hair and lines round the eyes |
| `hair` | a colour, or `[colour, stroke colour]` |
| girl | `blouse blouseLite sari sariLite trim`, `hairStyle: 'bun'`, `flowers: false` |
| boy | `kurta kurtaLite kurtaDark trim` |
| `id` | a fixed name, needed in films |

`hold` is any drawing whose origin sits in the fist; the fingers are drawn over it. For a pose that is not listed, give
`hand` and `elbow` as points in the figure's own coordinates. Shoulders are at (±138, 234) on the boy and (±128, 246) on
the girl. Keep each half of the arm near 180 long.

Children, other clothes and full-length bodies are not in the library. Build them from the parts
(`faceBase`, `features`, `arm`, `fingers`, `openHand`, `restHand`) and see `drawing.md`.

## Motion

`seg(t, a, b)` 0 to 1 between two times · `mix(a, b, u)` · `ease.inOut ease.out ease.pop ease.soft` ·
`key(t, [0, a], [1.5, b], ...)` smooth keyframes · `blink(t, 1.2, 4.8)` for the `open` value of the eyes

`assets/lib/sound.mjs` makes the soundtrack: `pluck bell drum pad rain`, then `save`. See `film.md`.
