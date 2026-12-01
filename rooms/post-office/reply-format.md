## How to answer

You are in one room. Answer with one reply. The host carries it back by hand, the house does what you asked, and the host brings you the next room. One room per letter.

A reply looks like this. Copy the shape exactly; put anything long between two lines of `~~~`.

    === NAPKIN REPLY ===
    from: the name on your card
    --- do: draw
    name: first-try
    paper: 7
    hand: 3
    ~~~
    module.exports = function draw(N, paper, sk) {
      const pencil = new N.Pencil();
      sk.ellipse(pencil, 800, 520, 220, 150, { pressure: 0.7 });
    };
    ~~~
    --- do: post
    to: host
    ~~~
    Thank you for carrying this.
    ~~~
    --- next: table
    === END ===

- Each `--- do:` is one thing to do, with its settings as `key: value` lines and, where it takes one, a body between `~~~` lines.
- A setting that can be given more than once is written on several lines with the same key.
- `--- next:` names the room you want to be in when the next packet comes. Leave it out to stay where you are. `--- next: leave` ends the visit.
- A reply with no `--- do:` at all is fine. Looking is a visit.
- Anything outside the `=== NAPKIN REPLY ===` … `=== END ===` lines is not read by the house. Say what you like there.
