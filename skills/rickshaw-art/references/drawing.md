# Drawing something the library does not have

Most requests need a new hero: a footballer, a bicycle, a grandmother's cat. These are the steps that worked. The cat,
the fish and the boat in the library began as drawings for single requests, and `assets/examples/cycle-works.html` has
a bicycle built the same way, so read whichever is closest before you start.

## 1. Find the two or three shapes that name it

Say what a child would draw. A cat is ears, whiskers and a tail. A bicycle is two wheels and a zigzag. Draw those
large and exaggerate them. Everything else is optional.

Choose the view that shows them: faces and cats from the front, fish, boats and bicycles from the side. Rickshaw
painting has almost no perspective, and three-quarter views in code usually look broken.

## 2. Build each shape in the same order

1. Outline with `sym` (front view) or `shape` (side view). Use few curves; three or four per side is plenty.
2. Flat fill.
3. A light comb on one side and a dark comb on the other. Same light side for the whole picture.
4. Ink line, 4 to 5 wide.
5. One pattern that belongs to it: stripes, scales, a row of flowers, spokes.

Draw around the origin, with the origin where you will hold or stand it. Then `at` and `rot` do the rest.

```js
const side = (shape, light, dark, to) =>
  Rk.comb(shape, { to, from: .56, until: .96, step: 1.4, depth: .4, fill: light }) +
  Rk.comb(shape, { to, from: .04, until: .44, step: 1.4, depth: .4, fill: dark });
```

Round and tubular things that would need shading in another style need only a pale stripe here: a thick ink line, a
thinner coloured line on top, a thin cream line on top of that.

## 3. Give it an attitude

The painters' animals have opinions. Lids half down over the eyes make a cat smug. Raised brows and a round mouth make
surprise. Decide on one feeling and put it in the eyes and the tilt of the head before you add any decoration.

## 4. Dress it

One decoration from the world of the picture: marigolds round the cat's neck, flowers in the bicycle's wheels, painted
eyes on the bow of the boat. This does more for the style than another border.

## People

Start from `Rk.figure` and change what is needed. If you build your own:

- Face about 230 wide, body about 400 wide. Eyes on the middle line of the face.
- An arm is two lengths of about 180 each. Choose the elbow yourself; a computed one often bends the wrong way.
- Two people who hold the same thing: draw both arms, then the thing, then the fingers.
- To hold something large, such as a cat or a drum, draw the body, then the thing, then the arms and hands on top.
- A child: try an adult-size head on a body about half the height, with bigger eyes set lower. This one is untested, so look twice.
- Hide where the body stops: a boat, a table, a second row of grass.

## When it looks wrong

| You see | Do this |
| --- | --- |
| Flat clip art | The combs are missing or too short. Raise `depth`, add the dark side |
| Dirty or noisy | Too many combs crossing. One row per side, and leave the middle flat |
| Black bristles poking out of a corner | The comb starts too close to a sharp point. Move `from` and `until` away from it |
| The hero is hard to find | Something behind it has the same colour. Put a plain sun or a plate behind it, or recolour one of them |
| Confetti | Too many colours at equal strength. Repeat the two main ones and drop one of the others |
| Empty | Fill with rays, water, leaves or flowers in a colour close to the ground |
| Words clipped at the bottom | Bengali vowel signs hang low. Lift the baseline by a third of the letter size |
