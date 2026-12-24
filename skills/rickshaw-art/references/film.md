# Films

Six to fifteen seconds, one small story, no spoken words needed. `assets/examples/the-hilsa.html` is the shortest to
read: a fisherman waits, a fish jumps in behind his back, he is delighted.

## Write the story first

Four beats: someone wants something, something happens, they notice, it changes them. Put seconds on each beat before
you draw. The change should land just after the middle, and the last two seconds should hold still enough to enjoy.

Let one thing carry the story and make it easy to follow. In `the-rose.html` the whole world is grey and the rose is the
only colour, until she takes it. In `the-hilsa.html` his eyes follow the fish, so the viewer's eyes do too.

## How a film page works

`window.SECONDS` is the length and `window.draw(t)` draws the picture at `t` seconds. The tool opens three copies of the
page and has each draw every third frame, so `draw` must give the same picture for the same `t` every time: no
counters, no `Math.random`, no CSS animation, no clocks. Use `Rk.rnd(seed)` for scattered things.

Draw heavy pieces once and move them with `transform`. A person can be redrawn each frame. Birds are heavy: draw once
and turn the `.flap` groups for the wings.

## Moving things well

- `key(t, [0, a], [1.5, b])` for faces and tilts, `ease.pop` for things that appear, `ease.inOut` for hands and cameras.
- Nothing is ever quite still: a breath, a blink every two or three seconds, water, a drifting cloud.
- Eyes move first, then the head, then the body, about 0.15 s apart.
- To hide something until it appears, set `display: none`. Do not scale it to almost nothing.
- A thing that changes hands needs three layers: arm, thing, fingers. Give the new owner the thing at one exact time and
  start the old hand moving about a quarter of a second later.
- Something thrown follows `y = straight line - sin(u * 3.14) * height`. Turn it to face the way it is going.
- A camera move is one `transform` on a group round everything except the title.

## Sound

`sound.mjs` writes a WAV with plucked strings, bells, drums, soft chords and rain. Everything is made from numbers, so
there is no licence to clear. Copy the times from the picture: use the same constants for the leap and the landing. Quiet
and slow before the change, a run of notes on it, a tune with a drum after it. End on the home note.

You cannot hear it, so say so when you hand the film over and ask the person to listen.

## Check it

1. `sheet` with 12 frames across the film: does the story read with no words?
2. `sheet` again with `--times` every 0.2 s through each moment where hands or objects move. This is where the faults
   are: a hand with no fingers, an elbow that flips, a string that misses the rod.
3. `film`. It lists sudden jumps. A jump you did not plan is usually a layer switching at the wrong time.
4. Look at frames from the finished MP4, and not only from the page.

On a small laptop at 1080x1350, the 9 second hilsa film draws in 17 seconds and the 12 second rose film in 62.
Sizes: 1080x1350 for a feed, 1080x1920 for stories and reels (keep faces and words out of the top 250 and bottom 400
pixels), 1920x1080 for a screen.
