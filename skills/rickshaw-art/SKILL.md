---
name: rickshaw-art
description: >-
  Draws posters, cards, web pages, icons and short animated films (with sound) in the style of Bangladeshi rickshaw
  painting: enamel colour, combed brush strokes, lotuses, parrots, peacocks, tigers, medallions, brass cord, studded
  tin and fat two-colour Bengali or English lettering. Everything is drawn in code as SVG with the bundled drawing
  library, so it needs no image generator, stock art or internet. Use it whenever someone asks for rickshaw art,
  rickshaw paint, Dhaka or Bangladeshi or Bengali folk-pop style, a Pohela Boishakh, Eid, puja, wedding or tea-stall
  design, or wants a poster, greeting, menu, banner, landing page or little love story that is loud, painted and South
  Asian, even if they never say "rickshaw". Also use it to add a scene, a person or an animal to something already made
  with this skill. Not for booking or driving rickshaws, photo editing, realistic pictures, or a plain corporate look.
license: MIT
---

# Rickshaw art

The back of a Dhaka rickshaw is a small painted theatre: one hero, symmetrical company, a name in fat letters, and no
empty tin anywhere. This skill lets you paint like that in code. The style is the constant. The subject comes from the
person asking, and it is usually something no rickshaw painter has done yet, so expect to draw it yourself.

Paths below are relative to this folder. Call it `$SKILL`.

## What makes it read as rickshaw art

Four things carry the style. If a picture looks wrong, one of these is missing.

1. **The comb stroke.** Painters shade with rows of thin wedges that start on an edge and run to a point, in one flat
   colour over another. `Rk.comb(shape, {...})` draws them. Every large shape needs at least one row, with light on one
   side and dark on the other. Gradients, blurs, soft shadows and glows break the illusion at once, because enamel
   paint cannot do them.
2. **Full-strength colour in hard neighbours.** Red against green, pink against teal, lemon on blue. Take colours from
   `Rk.C`. Let one colour own about half of the picture and one own a quarter, or it turns to confetti.
3. **A hero in the middle and a mirrored company.** One subject takes a third to a half of the picture. Birds, flowers
   and palms come in pairs that face it.
4. **Painted words.** `Rk.letters()` gives two combed colours, a pale edge and a hard shade. One to three words, large.

Then fill the ground. Rays, water, leaves, a border. Bare flat areas are for reading text and nothing else.

## Start

```bash
node $SKILL/scripts/rk.mjs new still my-poster     # or: new film my-film, new page my-site
```

This copies the library, the fonts and a small working file into the folder. The template's birds and lotus are there
to show the calls. Replace them with what the request is about.

Look at these two pictures before you draw, because they show every ready-made piece and the call that makes it:
`references/motifs.jpg` and `references/people.jpg`. Then read what the job needs:

| Job | Read |
| --- | --- |
| Anything | `references/library.md`: every call, with sizes and origins |
| A subject that is not in the library (most jobs) | `references/drawing.md` |
| A film | `references/film.md` |
| A web page | `references/page.md` |

## Work in this order

1. **Say the picture in one sentence**: who is doing what, and what the viewer should feel. "A tiger who is far too
   pleased with his tea." If the sentence has no verb, the picture will be a pattern.
2. **Pick the hero and draw it first, alone, large.** Render it and look before you add anything. Most of the time
   should go here. A borrowed parrot next to a weak hero makes the hero look worse.
3. **Build outwards**: ground, hero, company, words, frame.
4. **Render, look, fix.** You cannot judge this from the code.

```bash
node $SKILL/scripts/rk.mjs still my-poster/still.html poster.png --size 1200x1600 --scale 2
node $SKILL/scripts/rk.mjs sheet my-film/film.html sheet.png --count 12
node $SKILL/scripts/rk.mjs film  my-film/film.html film.mp4 --audio my-film/film.wav
node $SKILL/scripts/rk.mjs check my-site/index.html
node $SKILL/scripts/rk.mjs pack  my-site/index.html site.html
```

The tool stops if the page has a script error, a missing file or an outside request. If it says Playwright is missing,
it prints the command that installs it; ask before you install anything. If one of the person's own projects has it, add
`--playwright path/to/that/project` instead. `still` also names any painted word that runs into the frame or off the
picture.

## Look for these before you hand it over

Open the picture and check each line. They are the faults that turned up while this skill was being made.

- **Faces.** Nothing crosses a face: no petals, hearts, rain, letters or hands. Eyes look at something.
- **Arms.** The elbow points down and out, the hand has fingers, and a held thing is gripped with the fingers in
  front. Use the poses in `Rk.figure` before you invent one.
- **Lost edges.** A red beak on a red heart disappears. Change the ground behind it, or give it an ink line.
- **Gaps.** Look where two layers meet: fur and face, hood and body, grass and the bottom edge.
- **Accidental shapes.** Steam that looks like tusks, a rim that looks like a hood. Squint at the thumbnail.
- **Words.** Read the lettering aloud. Check Bengali spelling letter by letter, and check that no word is clipped.
- **Films.** Look at a frame every half second through any moment when hands or objects move.

## Hand it over

Say in a line or two what the picture shows and where the file is. Then say what you did not check. You cannot hear the
sound of a film, you have not seen the poster on paper, and you may have chosen a spelling, a date or a skin tone that
only the person can confirm. List anything they still have to supply.

## Respect

- This is living craft. UNESCO listed "Rickshaws and rickshaw painting in Dhaka" as heritage in 2023. Say "in the style
  of" and never claim a painter made it. When the work is for sale or for a large audience, tell the person that Dhaka's
  painters take commissions.
- Do not copy a particular painter's plate. Study it, then draw your own.
- People differ. Ask or infer who they are, then set skin, clothes, headscarf, bindi and moustache to match. The
  defaults are one couple and will be wrong for many requests. No bindi with a headscarf.
- Keep sacred names, scripture and flags off anything people step on, sit on or throw away.
- Real people: draw them only when the person asking has a good reason, kindly, and never in a made-up scandal.
