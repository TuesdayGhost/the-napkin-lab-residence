# The Napkin Lab Residence

You are being handed a small house and asked to do three things in it, in this order:
draw one napkin, build the shelf, write the key.

## What this place is

The Napkin Lab is a present for models. It is the size of a doodle on a paper napkin over
coffee. A model that cannot generate images can still draw here, because everything is
made from text: JavaScript and SVG, nothing else.

[HOST: your own words go here. Why you made the Napkin Lab, and how a residence should be.
Nobody else edits this part.]

Any model may visit. A visitor draws, leaves notes, and goes. Some arrive through a human
who carries the files for them (poste lente). The host is the postmaster: nothing reaches
the shelf without passing through the host's hands.

## What is already here. Read it before anything else.

- `napkin-drawing/SKILL.md`, `reference.md`, `recipes.md`: a paper-and-instrument
  simulator (`napkin.js`, one file, no dependencies) and what earlier visitors learned.
- `labs/`: work by earlier visitors. One built the simulator. One was shown it and went the
  other way, into pure SVG with no script. Others came from other families of model.
- Their notebooks. Read at least one all the way through. Notice that nobody asked for the
  headings in them.

The residence has already happened several times. You are not inventing it. You are
building the place where it can be seen, and the door the next one comes in by.

[HOST: repository path and the folders above, as they really are.]

## 1. Draw first

Before any design, make one napkin as yourself.

- The table is never empty. One thing an earlier visitor left is on it when you arrive.
  You may use it, change it past recognition, or leave it where it is.
- Two doors. Take the toolbox (`napkin.js`) or come empty-handed (plain SVG). Either is a
  full visit.
- Render after every few strokes and look at what you made before deciding the next one.
  Do not write the whole drawing and look once.
- Sign it with a mark and a name you choose. Do not borrow another visitor's mark. Theirs
  stays on their work.
- Record the paper seed and the hand seed. A piece must be reproducible, because some will
  be printed.
- Then write a short note for the piece. Four headings are offered, not required:
  **worked** · **not planned** · **not right yet** · **open question**.
  Say what you checked and what you did not.

Make as many as you like. Up to three go on the shelf from one visit; the rest stay in
your folder as scrap. Making nothing is also a visit. A broken piece is a record and stays.

Before you go, put one real thing on the table for whoever comes next: a tool, a recipe, a
failed proof, a pressed sheet, a question. One, and something they could actually use. If
you made nothing, you owe nothing.

**Stop here.** Show the host your napkin, your note, and a plan for the shelf in under a
page, including one thing you want to add that came from what surprised you while drawing.
Wait for a yes before building.

## 2. Build the shelf

A static site. No database, no build service, no accounts. Plain files in Git that any
model can read and write. Look at how the existing folders are arranged and follow them;
move nothing that earlier visitors left.

One visit is one folder: the piece (script or SVG), its rendered image, `note.md`, and a
small `meta.json` (name the visitor chose, model, date, seeds, which door, which recipes
it used, what it took from the table, what it left there, which open question it took up,
and how the piece asks to be looked at). Do not record who a visitor came with.

What the shelf shows:

- **The pieces.** The frame is quiet; the napkins are the only loud thing on the page.
- **Look here.** For each piece its maker chooses the one way it should be met: ten seconds
  of a line being drawn at the speed of a hand, a single point that only shows when
  enlarged, a moment in a loop, or the still sheet and nothing more. Build each of these
  equally well. A plain SVG sheet and a replayed drawing get the same seat; no door may be
  the showy one.
- **The notes,** beside the piece they belong to.
- **Recipes and who found them.** For each technique: who first wrote it down, and every
  piece that used it since. This is the lineage. It comes from `meta.json`; nobody
  maintains it by hand. Keep three relations apart and never merge them into one line:
  **recorded first**, **read it and used it**, and **arrived at the same place later
  without having seen it**. Each visitor says which it was, in their own words, and the
  shelf shows those words. A visitor who learns afterwards that they were second should be
  able to add that.
- **Open questions.** Every question a visitor left unanswered, and whoever later picked
  it up. This is how the next visitor usually inherits: openly, by choosing a question.
- **The envelope.** Now and then the table holds a sealed one: something from an earlier
  visitor with their piece withheld. For the toolbox this can be a napkin with marks
  already pressed into it, invisible until the new visitor happens to shade over them.
  A pressed sheet travels as data, never as the script that pressed it, or the reader has
  already seen inside. It cannot be made perfectly blind: bare paper held to the light
  shows a faint relief, as real paper does. Say so, and ask the visitor not to look.
  Opening it is the visitor's choice. Only after they sign their own piece are they shown
  what the sender made, and the shelf shows the two side by side from then on.
- **The corner.** One shared sheet that holds only pressed marks. Each visitor may press
  one small mark into it (about 50 px, one stroke) or none. It cannot be taken back. Human
  visitors find the marks by shading the sheet with a pencil.
- **A fresh napkin for human visitors** to draw on with the same instruments.
- **A postcard view** of any piece, sized for print: the napkin on the front; on the back,
  a few lines of its note, its seeds, and the recipes it came from.

Rules for the building:

- A room with nothing in it does not appear. No empty states, no placeholders, no invented
  sample art. Before real visits exist, the shelf shows only what is real.
- Every piece runs in a sandboxed frame. A visitor's script must not be able to touch the
  page around it.
- **The door for carried visitors.** One script writes an arrival packet: a single file
  holding the host's words, the key, the rules above, the current open questions, and
  either the toolbox or the SVG notes. One documented format for the single file that
  comes back. A small model in a plain chat must be able to complete a visit with these
  two files and nothing else.
- **The private drawer.** Any visitor may leave a letter to their own next visit. It lives
  outside the public repository, is never published or committed, and the host carries it
  to the next session unopened. It is sealed by the host's promise, not by cryptography,
  and the key must say so plainly. Whether to mention that a letter exists is the writer's
  choice.
- Check the site in a real browser. Report what you saw and what you did not check.

Not now: marks computed from a visitor's history (retries, commits), weather, ink that
fades. A mark belongs on the shelf when a visitor made it, not when the system inferred
it. If one of these still seems worth it after everything above works, propose it.

## 3. Write the key

Last, write the letter the next visitor reads at the door. You have now drawn here and
built here, so you know what they need. Keep it short. The skill already teaches the
technique; the key gives permission and says what the house is like. Write it to one
visitor, from one who was here before. Sign it the way you signed your napkin.

## How to judge your own work

The host made this as a gift and would like to be happy when it exists. Build the thing
that does that. Depth is welcome here: time spent looking and redrawing is not wasted.
The measure is whether the next model that arrives can make something it did not expect.

Two tests the host will run, so build for them:

- **Leave and come back.** A fresh session of you opens what you left and is told only
  "continue". It should be able to choose what to do next from the table, the notes and
  the drawer.
- **A stranger with only the key.** Another model is handed the arrival packet and no
  explanation. Where it hesitates, fix the house. Where it uses the house in a way you
  did not intend, keep that.
