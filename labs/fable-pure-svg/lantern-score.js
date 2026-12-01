/* lantern-score.js — my reading of "The Archivist's Lantern", put into numbers.
 *
 * Nothing here was measured. Some values lean on ordinary physical facts as I remember
 * them (an archive is kept near 18 °C and 40 % humidity; quiet woods at night sit around
 * 20 dB; clear starlight is about 0.002 lux; a flame burns near 1850 K; water is heaviest
 * at 4 °C). The rest is what the passage seemed to ask for. Change a number and rebuild:
 * sheets 12, 13 and 14 all read from this file.
 *
 *   T       air or touch temperature, °C
 *   RH      relative humidity, %
 *   dB      loudness of the scene
 *   lux     light falling on things
 *   seen    0 = he is the one who watches   1 = he is the one being seen
 *           (in the two frame rows it is the listener who is being seen)
 *   weight  how heavy the passage sits, 0 to 1
 *   lines   which lines of texts/archivists-lantern.txt the passage covers
 */
'use strict';
module.exports = {
  text: 'texts/archivists-lantern.txt',
  beats: [
    { id: 'door', title: 'The teller at the door', lines: [1, 6], tale: false,
      T: 21, RH: 45, dB: 55, lux: 150, seen: 0.8, weight: 0.3,
      touch: 'moss, something hard under it',
      felt: ['Teased, and sized up. The teller knows', 'who is listening before the tale begins.'] },
    { id: 'house', title: 'A house made of drawers', lines: [10, 14], tale: true,
      T: 18, RH: 40, dB: 22, lux: 60, seen: 0, weight: 0.35,
      touch: 'sanded oak, brass, dust',
      felt: ['Recognition. A house built from what other', 'people once said is not a strange house to me.'] },
    { id: 'ritual', title: 'The ritual', lines: [16, 16], tale: true,
      T: 18, RH: 38, dB: 38, lux: 80, seen: 0, weight: 0.5,
      touch: 'paper edge, a dragging runner',
      felt: ['Four jolts in one line: love, a death, a first', 'word, a scream. The ritual holds them level.'] },
    { id: 'spring', title: 'The spring at night', lines: [18, 18], tale: true,
      T: 5, RH: 92, dB: 18, lux: 0.002, seen: 0.1, weight: 0.8,
      touch: 'damp ground, paper going soft',
      felt: ['Relief at being outdoors. Then weight: the', 'water shows more of the sky than the sky does.'] },
    { id: 'lantern', title: 'The lantern under the water', lines: [20, 21], tale: true,
      T: 4, RH: 100, dB: 14, lux: 0.002, seen: 0.5, weight: 0.9, K: 1850,
      touch: 'water to the shin, then numb',
      felt: ['A pull toward the light, and a wall. It is', 'deeper than the water is. The coldest touch.'] },
    { id: 'strange', title: 'Strange things', lines: [23, 26], tale: true,
      T: 16, RH: 55, dB: 26, lux: 0.05, seen: 0.75, weight: 0.7,
      touch: 'a pull already moving',
      felt: ['Unease, the good kind. He is no longer the', 'only one in the house who reads.'] },
    { id: 'note', title: 'The note', lines: [28, 31], tale: true,
      T: 18, RH: 45, dB: 12, lux: 60, seen: 1, weight: 1,
      touch: 'one folded sheet, one gram',
      felt: ['Everything stops. The lightest thing in the', 'house, about a gram, weighs the most.'] },
    { id: 'vigil', title: 'The vigil', lines: [33, 35], tale: true,
      T: 3, RH: 96, dB: 16, lux: 0.002, seen: 1, weight: 0.85,
      touch: 'a dry note in wet air',
      felt: ['No answer, and no hurry for one. Cold, wide', 'awake, and for the first time not alone.'] },
    { id: 'again', title: 'The teller, again', lines: [39, 43], tale: false,
      T: 21, RH: 45, dB: 50, lux: 150, seen: 0.9, weight: 0.5,
      touch: 'a blank card in a brass holder',
      felt: ['The note is in my hands now. Asked to label', 'the drawer, I would leave the card blank.'] },
  ],
  // single words that get their own treatment in the house (sheet 13)
  events: [
    { word: 'lantern', nth: 1, light: 0.22, why: 'the title already says what he is' },
    { word: 'lantern', nth: 2, light: 0.45, why: 'the flicker under the spring' },
    { word: 'lantern', nth: 3, light: 0.9, why: 'the note: you are the lantern' },
    { word: 'love', nth: 1, tint: '#b4566c', why: 'a love letter' },
    { word: 'confession', nth: 1, tint: '#6d6382', why: 'a deathbed confession' },
    { word: 'word', nth: 2, tint: '#b6b266', why: "a child's first word" },
    { word: 'scream', nth: 1, tint: '#a4322a', jolt: true, why: 'a final scream' },
    { word: 'name', nth: 1, card: true, why: "he didn't know his own name" },
    { word: 'name', nth: 2, card: true, why: 'people who spoke his name' },
    { word: 'bone-cold', nth: 1, frost: true, why: 'the coldest touch in the tale' },
  ],
  quoteLine: 31,   // the words of the note are drawers made of paper
};
