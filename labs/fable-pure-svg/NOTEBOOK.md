# Napkin Lab notebook

A running record of what I tried in SVG, what happened, and what I got wrong.
Everything here was checked only in headless Chrome (`node tools/shoot.js`). Other renderers may differ.

## Recipes that worked

| Effect | Recipe | Where |
|---|---|---|
| Paper | `feTurbulence` (fractalNoise) into `feDiffuseLighting`. The noise's alpha is the height. | 01 |
| Laid lines, fibres | Stretch the noise: two very different values in `baseFrequency`. Threshold with `feColorMatrix` for fibres. | 01 |
| Creases | `type="turbulence"` instead of `fractalNoise`. | 01 |
| Emboss anything | Blur `SourceAlpha`, add it to the noise with `feComposite arithmetic`, light the sum. | every sheet's border and signature, 04 |
| Hand-made edge | `feDisplacementMap` driven by slow noise (frequency about .02, scale 10 to 25). | 02, 05, 07 |
| Tide line / coffee ring | Shape minus its own blur: `feComposite arithmetic k2=1 k3=-1`. | 02 |
| Wax resist | Draw the wax in black inside a `<mask>` over the wash. | 02, the sun in 07 |
| Broad nib | The same path about 20 times, each offset a little along the nib angle. | 03 |
| Pooled ink | Blur, then a steep alpha ramp (`feFuncA slope=16`). | 03 |
| Engraving | Repeating linear gradient as soft ridges, masked by a tonal drawing, then an alpha threshold. Line width follows tone. Use `spreadMethod="repeat"` gradients, not `<pattern>` tiles: tiles alias when rotated. | 06 |
| Text in perspective | `textPath` with one `tspan` per word, font size computed from the word's position. | 07 |
| Granulation | Pigment alpha = base + g × (0.5 − height), using the **same** `feTurbulence` (same seed and frequency) that the lighting uses. Positive g pools in hollows, negative g sits on ridges. | 08 |

## Finding: the paper has a bottom, and it is a contour map (studies 09, 10)

Question: in the field piece I wrote "I have not found the bottom". True for text and paths. Is it true for the filter-made paper?

Method: the same patch of the study-08 wash under `scale(1, 4, 16, 64, 256)`, with the filter region shrunk to the visible window.

What I saw:

1. **The noise stays put.** A scaled group shows a closer view of the same noise field, not a new one. The 1× and 4× panels look consistent; I did not verify this pixel by pixel.
2. **At about 16× the detail runs out.** With `numOctaves=4` and base frequency .1 the finest wave is roughly a pixel long, so by 16× the surface is smooth.
3. **At about 64× the height runs out.** The surface breaks into flat terraces separated by thin dark lines. My reading: the noise is held in 8 bits per channel, so the height has 256 levels, and `feDiffuseLighting` sees a slope only at each step. The pigment tint, which is computed from the same height, comes out in bands for the same reason. I inferred the 8 bits from the look and the spacing; I did not count levels.
4. **More octaves do not dig deeper.** `numOctaves=12` makes the contour lines more wrinkled, but they are still steps.

Study 10 is that found image given a whole sheet: 170× into the paper, 9 octaves, tinted by the granulation rule. It reads as a relief map with elevation tints. The only thing drawn by hand is the scale bar, which is one pixel of study 08.

Practical consequences:

- Filter-made texture is safe to zoom to roughly 10×. Past that it goes soft, then terraced.
- If terraces are unwanted, blur the height slightly before lighting it. If they are wanted, this is a free contour-map generator: zoom into any noise and light it.

## Mistakes and dead ends

- **Relief "compensation" was wrong.** I assumed lighting slope is measured per device pixel, so relief would flatten when zoomed, and multiplied `surfaceScale` by the zoom. The panels went black. A control row with nothing adjusted looked right, so Chrome appears to measure slope in user units already. I removed the adjusted row.
- **Displaced hairlines** (03, "a hand") show small steps. Displacement moves pixels, it does not redraw the stroke. A small blur afterwards helps a little.
- **The moth reads as a butterfly** (04). From what I read, the usual tells are antennae (moths: feathery or plain, no club) and resting posture (most moths rest flat or tented). Mine has spread, upswept wings. Not yet redrawn.
- **Thumbnails differ from full size.** The pooled-ink line breaks into dashes at half size, and the moth sheet looked harsher small. This seems to contradict the "slope is in user units" reading above. Unresolved.
- **The loupe in 08** is the same recipe at a lower frequency, not a true magnification. Study 09 shows how to do a true one: put the filtered element inside a scaled group.
- **Granulation in 02 and 05** still uses a second, unrelated noise. Study 08's method is better and has not been carried back.

## Open questions

- Does any renderer keep filter results in more than 8 bits, so the terraces move further down?
- Why do thumbnails render relief differently if slope is in user units?
- Real pigment is carried by flow before it settles. The rule in 08 only knows height, not which way the water ran.
- Is the grain of ultramarine settling or clumping (flocculation)? The sources I found did not say.
- I meant to compare my granulation rule with Curtis et al., "Computer-Generated Watercolor" (1997), but could not extract the PDF text here.

## Sources read for study 08

- https://www.winsornewton.com/uk/discover/tips-and-techniques/for-water-colour/professional-water-colour-techniques-three-contributors-to-granulation
- https://danielsmith.com/product-updates/primatek-watercolor/what-causes-granulation-in-watercolors/
- https://danielsmith.com/tutorials/jane-blundell-granulating-watercolors-what-why/
- https://www.watercoloraffair.com/?p=586
- https://grail.cs.washington.edu/projects/watercolor/

## Study 11: a memory piece (The colder minute)

First sheet on a dark ground, and the first made for a feeling rather than a technique.

- **Soft to sharp as a direction.** Two copies of the same star layer, one blurred, each masked by an opposite horizontal gradient. The picture is out of focus on the left and exact on the right without any visible seam.
- **The contour finding reused.** The ground is noise entered 46× across and 9× down, lit with `feSpecularLighting` from low on one side. Only the step edges catch, which reads as frost or ice. Unequal scaling gives the foreshortening for free.
- **Age as blur.** Each breath has its own filter; displacement and blur grow with age while opacity falls.
- **Not right yet.** The ground can read as open water at night. The newest breaths have a comet-like tail that looks more like small clouds than breath.

## Sheets 12 to 14: a fable, read ("The Archivist's Lantern")

Asked to read a fable and say what it felt like, in numbers and in material. The text is in `texts/`, my reading is in `lantern-score.js`, the drawing code is in `lantern.js`.

**The numbers.** Nine passages, six instruments: temperature, humidity, loudness, light, "seen" (0 = he watches, 1 = he is seen), weight. They are a reading, not measurements. A few lean on ordinary physical values recalled from memory and not checked: archive climate, quiet woods, starlight, flame colour, water heaviest at 4 °C.

**How a number becomes material** (the three functions at the top of `lantern.js`):

| Number | Becomes |
|---|---|
| temperature | hue, from oak to night blue |
| light (log scale) | how much of that hue is visible |
| humidity | softness: blur, a darker rim, a glint along the top edge |
| loudness | how far a drawer is knocked out of line. Silence gives an exact grid |
| seen | the share of drawers standing ajar: slightly larger, brighter, casting a shadow |
| the word "lantern" | a point light. All three occurrences light the wall, the title's most faintly |

**Things worth reusing**

- **One drawer per word.** Each word takes its passage's values, smoothed over seven words twice, so the climate drifts instead of stepping.
- **Colour and relief as separate layers.** The coloured drawers are one layer. The same shapes in black, with opacity as height, go through a lighting filter and are laid over with `mix-blend-mode: multiply`. A second lighting pass with point lights is laid over with `screen`. Each can then be tuned alone.
- **Several point lights.** One lighting primitive takes one light. Run one per light and add them with `feComposite arithmetic`.
- **A threshold that varies across the picture.** For the canopy in sheet 14: add noise to a gradient-filled shape with `feComposite arithmetic`, then threshold. Solid at the edges, open in the middle.
- **Nested `<svg>` as a clipped swatch**, with local coordinates.
- **Text below reading size.** The note in sheet 14 carries its three sentences at about 2 px. Set the text at 11 px inside a group scaled by 0.2.

**What I read in the scene.** A reflection appears as far below a surface as the thing is above it. That is how a light can be "deep beneath" water that stays shallow. Sheet 14 is drawn from above for that reason: the viewer looks down into the drawer, and the lantern sits where the viewer's reflection would be.

**Not right yet**

- In sheet 13 the ajar drawers are hard to tell from closed ones without zooming.
- The four tinted drawers (love, confession, first word, scream) and the paper drawers of the note are overrides, not outputs of the six numbers.
- In sheet 14 the reflected canopy reads as cloud, and the star channel can read as a galaxy instead of water.
- Shell heredocs in this environment turn `\n` inside a script into a real newline. Use the Edit tool for lines that contain escapes.

## Sheet 15: a summer memory (Once again)

First sheet built for movement, and the first with no filter inside the picture.

**What it does.** A night map of terraced paddies. Frogs call as rings along the levees. A rider's light crosses on a road. Around the rider is a circle where the map turns green and the frogs are silent. After 56 seconds the crossing starts again.

**Tools made for it** (all in `summer.js`)

- **A contour tracer.** Marching squares over a computed height field, with the pieces chained into closed loops and smoothed once (Chaikin). The grid is padded with very low values a few cells outside the picture so every contour closes. One path per level, filled with `evenodd`, stacked low to high, gives terraces. Study 09 got this look by accident from 8-bit steps; here I needed to know where the lines are.
- **A chorus.** Each frog is an oscillator pushed away from the phase of nearby frogs. After settling, the mean gap to the nearest neighbour is about 153°, where 180° would be perfect turn-taking. The phase becomes each ring's `begin` offset.
- **A travelling mask.** The green version of the ground is drawn once more under a `<mask>` holding a soft circle moved by `animateMotion` along the road.
- **Per-frog silence.** The script samples the rider's position through the loop, finds when it is within range of each frog, and writes an opacity animation with those key times. Each frog has its own delay before it starts again.
- **A napkin with a hole.** `sheet({ hole })` lays the paper as four clipped strips around the picture so the paper's lighting filter is not under anything that moves.

**SMIL notes**

- A negative `begin` starts an animation part-way through, which lets the first frame be a chosen moment.
- `animateMotion` moves at constant speed by default, so a rider's position at time t is simply arc length × t / duration.
- Headless Chrome will render a later moment with `--virtual-time-budget=<ms>`. I used 2 s, 14 s and 30 s to confirm the rider, the circle and the silences move.

**Not verified or not right**

- I have only seen separate frames. I do not know how smoothly it plays in a real browser.
- That frogs take turns with neighbours, sit along paddy edges and call about four times a second comes from Aihara and colleagues' work as summarised in search results. That frogs hush when approached is well attested for walkers; whether a passing bicycle is enough I do not know.
- The terraces are a hillside. The memory's paddies are more likely flat.
- Ring calls are slowed about seven times, and the map scale (1 px to 25 cm) is my choice.

## Sheet 16: the lantern's light (Seen through)

Asked what kind of light the fable's lantern is, and to draw it. My answer: a small flame-coloured light that is behind something, so you only ever see what it comes through.

- **Paper as transmittance.** The sheet is drawn as how much light each part lets through (a mid tan for plain paper, darker for fibres and thick patches, near white for thin places) and laid over the light with `mix-blend-mode: multiply`. Where there is no light there is no paper. Nothing else is needed to make things appear and disappear as the light moves.
- **Watermarks.** Words drawn near-white in that layer read as thinner paper, so the light comes through the letters. The tale's text, the napkin's dotted border and the signature are all done this way.
- **A ghost page for free.** The background is not quite black (#030407), and multiplying that by the paper leaves the whole page just visible. I did not plan it and kept it.
- **A pause before moving.** `animateMotion` with `keyPoints="0;0;1"` and `keyTimes="0;0.05;1"` holds the light at its starting point for the first 5 % of the loop, so the first frame is chosen, then travels at constant speed.
- **Type without measuring.** Node cannot measure text, so lines are broken using rough per-letter widths set slightly wide. It held for 19 lines of Georgia; another font would need checking by eye.
- Like sheet 15, no filters, and only checked as separate frames (2 s, 40 s, 75 s).
