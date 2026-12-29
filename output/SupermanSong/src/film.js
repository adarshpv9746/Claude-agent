// THE FILM. This is the file you rewrite for a new song: worlds, camera keys, joins, lyric cards, colour.
// The starter tells one line, "The moon came down to the river tonight", in one unbroken shot of 10 seconds.
import { V } from './kit.js';
import { direct, throughOpening, mixGrade } from './director.js';
import { river, bedroom } from './worlds.js';

export async function makeFilm(E) {
  const words = await (await fetch('./audio/words.json')).json();           // [{ w, s, e, line, show? }] in seconds
  const at = w => words.find(x => x.w.toLowerCase() === w).s;               // take every cue from the song, never from a guess

  const JOIN = 6.0, R = river(E, { start: at('came') - .3, land: at('river') }), B = bedroom(E, { lamp: JOIN + 1.0 });

  // Camera keys: [time, targetX, targetY, targetZ, yaw, pitch, distance, lens(fov), roll, focusOffset]
  // The camera looks at the target from `distance` away. focus = distance - focusOffset.
  const paths = {
    river: [[0, 0, 5.4, -1, -16, -3, 12.5, 40, 0, 0], [1.8, 0, 4.4, -1, -8, 0, 11.2, 40, 0, 0], [3.4, 0, 1.7, -1, 6, 6, 9.0, 40, 0, 0], [4.8, 0, 1.9, 1, 4, 5, 9.6, 40, 0, 2], [5.6, 0, 2.2, 7, 1, 1, 5.4, 39, 0, -7], [6.0, 0, 2.2, 8, 0, 0, 5.4, 38, 0, -9], [6.4, 0, 2.2, 8, 0, 0, 8.4, 38, 0, -9]],
    bedroom: [[5.6, 0, 1.95, -2.02, 0, 0, .62, 38, 0, 0], [6.0, 0, 1.95, -2.02, 0, 0, .9, 38, 0, 0], [6.4, 0, 1.95, -2.02, 0, 0, 1.4, 38, 0, 0], [7.4, 0, 1.38, -1.5, 5, 3, 4.6, 38, 0, .3], [8.8, 0, 1.22, -1.2, -6, 4, 5.0, 38, 0, .4], [10.2, 0, 1.2, -1.2, -10, 4, 4.6, 38, 0, .4]],
  };
  const film = await direct(E, {
    duration: 10, worlds: { river: R, bedroom: B }, paths,
    // The bedroom's picture shows the river world, so the change of world at 6.0 s cannot be seen.
    shots: [{ until: JOIN, world: 'river' }, { until: 99, world: 'bedroom', portals: [{ slot: 0, world: 'river', map: throughOpening(B.picture, V(0, 2.2, 8), 6) }] }],
    aperture: [[0, .008], [4.8, .01], [6, .006], [7.4, .014], [10, .018]],
    grade: t => mixGrade({ bloom: .5, expo: 1.1, sh: [.95, .97, 1.12], li: [1.03, 1, .95] }, { bloom: .45, expo: 1.1, sh: [.98, .96, 1.08], li: [1.03, 1, .95] }, Math.min(1, Math.max(0, t - 5.5))),
    fast: [[5.5, 7.2]],                                                     // moments with quick camera moves get twice the samples
  });
  const L = n => words.filter(x => x.line === n);
  film.card(L(0), { world: 'river', rows: [[0, 1], [2, 3]], y: .62, h: .2, tp: 1.6, out: 2.95, sty: 'night', style: ['night', 'gold', 'night', 'night'] });
  film.card(L(1), { world: 'river', rows: [[0, 1], [2]], y: -.6, h: .2, tp: 3.8, out: 5.2, sty: 'night', style: ['night', 'night', 'gold'] });
  film.card(L(2), { world: 'bedroom', y: -.68, h: .12, tp: 8, out: 9.9, sty: 'gold' });
  return film;
}
