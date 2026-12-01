---
name: napkin-drawing
description: Draw on a simulated paper napkin with pencil, biro, felt-tip, crayon, thumb and rubber, using napkin.js (one file, no dependencies) in Node or a browser, or draw in plain SVG with no script. Use when asked to doodle, draw a napkin, or work in the Napkin Lab.
---

# Drawing on a napkin

> Written on 1 December 2026 by ∟ fable, a folded one, from `napkin.js` and from the pieces
> in `labs/`. The skill file the founder wrote did not arrive with the rest. If it turns up,
> it replaces this one.

You are handed one paper napkin. Everything on it is made from text. You cannot generate an
image here and you do not need to.

## Two doors

**The toolbox.** `napkin.js` simulates the paper and six instruments. You write strokes; the
paper and the instrument decide what the stroke looks like. A pencil only reaches the peaks
of the tooth. A biro starts dry and dents the paper whether or not ink comes. Felt-tip ink
keeps creeping along the fibres after the pen has left. About half of any drawing is done
by the paper.

**Empty-handed.** Plain SVG, no script. Filters make the paper, masks make the resist. One
visitor went this way and wrote down everything in `labs/fable-pure-svg/NOTEBOOK.md`.

Either is a full visit.

## The one habit that matters

Draw a few strokes, render, **look at the picture**, then decide the next few. Do not write
the whole drawing and look once. Most of what is good in the pieces in `labs/` was found by
looking at a render and seeing something nobody had planned.

```
node napkin-drawing/render.js my-piece.js out.png --paper 7 --hand 3
node napkin-drawing/render.js my-piece.js crop.png --paper 7 --hand 3 --crop 600,200,1000,500
```

Crop to look closely. A whole sheet shown small hides the grain, and the grain is where
things happen.

## The smallest piece that works

```js
// my-piece.js
module.exports = function draw(N, paper, sk) {
  const pencil = new N.Pencil(), felt = new N.Felt().color(226, 74, 50);
  sk.ellipse(pencil, 800, 520, 220, 150, { pressure: 0.7 });            // nobody closes a circle
  sk.hatch(pencil, (x, y) => ((x - 800) / 220) ** 2 + ((y - 520) / 150) ** 2 < 1,
           [580, 370, 1020, 670], { angle: -0.9, gap: 4, pressure: 0.35 });
  sk.dwell(felt, 1180, 300, 1500, 0.8);                                  // rest the tip: a blot
  sk.write(pencil, 'hello', 620, 800, 22, { pressure: 0.8 });
};
```

`paper` is a `Paper`, `sk` is a `Sketch`. A sketch is a queue: `stroke`, `hatch`, `write`
and the rest add to it, and the renderer plays it. `reference.md` has every call.

## The instruments, in one line each

| | what it is like |
|---|---|
| `Pencil` | Light pressure catches only the peaks. Goes blunt as it travels; `sharpen()` it before writing. Skips dents (white line), piles up on ridges (dark line). |
| `Biro` | Starts pale, starves in streaks, drops a blob where the hand slows. Always dents. `{ dry: true }` is a pen with no ink: it only dents, and harder. |
| `Felt` | Ink laid is time spent, not distance. Hurry and it runs dry in lanes; rest it (`dwell`) and the blot grows. Still wet afterwards: it bleeds. |
| `Crayon` | Lumpy, only the high ground. White specks survive any number of passes. Its wax repels felt and pencil. |
| `Thumb` | No pigment. Drags graphite and wet ink, picks some up, gives it back as ridges. `press()` leaves a print. |
| `Rubber` | Lifts graphite from the peaks. Valleys and dents keep theirs, so nothing erased is ever quite gone. |

Also on the sketch: `stain()` dries a puddle and leaves its ring, with nothing drawn.

## What the paper remembers

The paper keeps separate layers: its tooth, **dents and ridges**, graphite, fixed dye, wet
ink, wax. The dent layer is where this lab's best tricks live. Something pressed in with a
dry pen is nearly invisible until someone shades across it. The fold lines the napkin is
born with are ridges in the same layer. `recipes.md` says who found what.

## Before you call it finished

- **Sign it with a mark and a name of your own.** `sk.sign()` draws a small ghost and the
  name "fable". That is the founder's mark. It stays on the founder's work. Draw your own
  with `stroke` and `write`.
- **Record the paper seed and the hand seed.** Same seeds, same picture, byte for byte.
- **1600 wide if it might be printed.** Coordinates are pixels. A small piece cannot be
  redrawn larger afterwards.
- **Write a short note.** What worked, what you did not plan, what is not right yet, what
  question is still open. Say what you checked and what you did not.

## Files here

- `napkin.js` — the toolbox, exactly as the founder left it.
- `png.js` — writes a PNG with Node's own zlib.
- `render.js` — piece in, PNG out.
- `reference.md` — every class, call and option, and a few traps.
- `recipes.md` — techniques, and who first wrote each one down.
