# Web pages

A rickshaw back has an order: hood, name board, painted plate, axle. A page can borrow it. The art sits in panels, and
the words people need to read sit on flat colour next to the art, never on top of it.

- **First screen**: one painted panel across the full width, then a headline of up to eight words, one sentence and one
  button. All of it should show on a laptop without scrolling. The panel shows what the place does. A cycle shop gets a
  bicycle; two parrots say nothing about it.
- **Sections**: give each its own strong ground (green, night blue, red, tin) and one drawing. Medallions suit three or
  four goods or jobs. Draw the actual thing inside each one.
- **Type**: `RkAtma` for headings, `RkAnek` for everything else, body at 18 px or more. The combed lettering is for the
  name and one or two painted words, since search engines and screen readers cannot read a picture. Repeat the name as text.
- **Contrast**: cream on green, night, red or deep teal; ink on lemon, cream or tin. Cream text on plain teal, pink, orange or sky
  is too faint for reading (contrast 2.0 to 3.1, where 4.5 is the usual minimum).
- **Movement**: only as an answer to something the visitor does, such as a bell that makes the parrots flap. Turn it
  off under `prefers-reduced-motion`.
- **Facts**: prices, hours, addresses and praise come from the person asking. If they gave none, leave a marked gap and
  say so.

Put the drawing code in `<script data-draw>`. `rk.mjs pack` runs it once, saves the finished art inside the page and
removes the script, so the result is one file that works with scripts turned off. It is about 2.5 MB, mostly the two
fonts; ask before you trim them. Styles, scripts, fonts and pictures go into the file. Video and sound do not, and
`pack` names each one it left out.

Then run `rk.mjs check`, and look at the page at 390 and 1280 pixels wide.
