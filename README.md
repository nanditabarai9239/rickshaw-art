# Rickshaw art

Ask your coding agent for a poster, a birthday card, a web page or a ten-second film, and get it painted like the back
of a Dhaka rickshaw.

<p align="center">
  <img src="docs/the-hilsa.webp" width="380" alt="A bored fisherman waits in a painted boat. A hilsa leaps over his head and lands behind him, and he waves with joy.">
  <img src="docs/the-rose.webp" width="380" alt="On a grey rainy evening a boy gives a girl a red rose, and colour spreads from it across the whole street.">
</p>

With sound: [the hilsa](docs/the-hilsa.mp4), [the rose](docs/the-rose.mp4).

![A birthday card with a grandmother and her cat, a poster of a tiger drinking tea, and a web page for a bicycle repair shop](docs/samples.jpg)

There is no image generator behind these pictures. Every petal, whisker and note is computed: the drawings
are SVG made by one JavaScript file, and the sound comes from a small synthesiser in another. You can open any
picture and change it by hand.

## Install

```bash
npx skills add nanditabarai9239/rickshaw-art
```

In Claude Code you can also run `/plugin marketplace add nanditabarai9239/rickshaw-art`, then
`/plugin install rickshaw-art@rickshaw-art`. For any other agent, copy `skills/rickshaw-art` into its skills folder.

You need Node 18 or newer, [Playwright](https://playwright.dev) with Chromium to turn drawings into files, and ffmpeg
for films. If you do not have Playwright yet:

```bash
npm i -g playwright && playwright install chromium
```

If one of your projects already has it, add `--playwright path/to/that/project` to a command. Left alone, the tool loads
Playwright only from npm's global folder or its own, because a copy found anywhere else may be somebody else's code. It
draws with the network switched off, and refuses a page that asks for anything from outside.

So far it has been run on Linux only. Windows and macOS are untested.

## Ask for something

- "A birthday card for my grandmother. She has an orange cat who thinks he owns the house."
- "A poster for our village football final, Friday at 4."
- "A ten-second film where a boy gives a girl a flower and she is happy."
- "A one-page site for my uncle's bicycle repair shop."

The lettering works in Bengali and English.

## Three requests, first answers

Each of these came from one message to Claude Code (Sonnet 5.6) with this skill installed. Nobody helped or edited the
result, and each took under four minutes.

| "can you do a short video, 8 to 10 sec, vertical, an old man shares his umbrella with a street dog in the rain. bangladeshi rickshaw paint look, with sound" | "make me a poster for our village football final, Rupganj vs Kaliganj, friday 8 jan 4pm at the school field. want it loud like the back of a dhaka rickshaw. png please" | "need a one page site for my mums sweet shop in Bogura, she makes doi and roshogolla. colourful, bangladeshi street art style. no prices yet, i'll send those later" |
| --- | --- | --- |
| <img src="docs/requests/umbrella.webp" width="260" alt="An old man on a stool moves his umbrella over a wet, sad dog, which perks up and leans on him."> | <img src="docs/requests/football.jpg" width="260" alt="A tiger hugs a football between two palms, above the two team names and the time of the match."> | <img src="docs/requests/sweet-shop.jpg" width="260" alt="A web page with a clay pot of yoghurt and a bowl of roshogolla under big Bengali lettering."> |
| [with sound](docs/requests/umbrella.mp4) | | |

They turned up two faults, both now fixed: the old man kept his black hair, and the tip of the poster's headline slid
under the border. The tool now names any word that does that.

## Use the drawing library on its own

You do not need an agent. The library is one file with no dependencies.

```html
<link rel="stylesheet" href="lib/fonts.css">
<script src="lib/rickshaw.js"></script>
<script>
  const { C, at } = Rk;
  let s = at(Rk.rays(900, 24, C.pink, C.orange), 400, 500);
  s += at(Rk.sun(260), 400, 480);
  s += at(Rk.cat(), 400, 500, 1.2);
  s += Rk.letters('মিয়াও', { x: 400, y: 225, size: 140, top: C.red, bot: C.gold });
  s += Rk.frame(800, 1000, 50);
  Rk.mount(800, 1000, s, 'An orange cat in front of a red sun');
</script>
```

`node skills/rickshaw-art/scripts/rk.mjs` lists the commands that start a project and render it.
[The library page](skills/rickshaw-art/references/library.md) has every call.

![Every ready-made drawing in the library with its name](skills/rickshaw-art/references/motifs.jpg)

## Run the checks

```bash
npm i --no-save playwright && npx playwright install chromium
node tests/run.mjs
```

This draws every piece in the library, films each example twice to see that the same second always gives the same picture,
and tries to break each command of the tool. It needs Node 20.11 or newer and ffmpeg, and takes about half a minute.

## What it cannot do yet

- People are drawn from the waist up. Children and full-length figures have to be drawn for each job.
- Scripts other than Bengali and Latin need a font you supply.
- Animals beyond the parrot, peacock, tiger, cat and hilsa are drawn from scratch, so the first try may need a second look.

## Whose style this is

It belongs to the rickshaw painters of Bangladesh. UNESCO added
[Rickshaws and rickshaw painting in Dhaka](https://ich.unesco.org/en/RL/rickshaws-and-rickshaw-painting-in-dhaka-01589)
to its heritage list in 2023, and notes that the painters work on commission and mostly teach their own families. If you
want the real thing on your wall, commission one of them.

All drawings here were made for this project and copy no painter's work.

## Licence

Code and drawings: MIT. The fonts, [Atma](https://github.com/BlackFoundryCom/Atma) and
[Anek Bangla](https://github.com/EkType/Anek), are under the SIL Open Font License, included beside them.
