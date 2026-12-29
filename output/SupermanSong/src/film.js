// THE FILM for "Superman song": one rooftop world, a slow camera, and the lyrics shown as they are sung.
import { direct } from './director.js';
import { rooftop } from './worlds.js';

export async function makeFilm(E) {
  const words = await (await fetch('./audio/words.json')).json();           // [{ w, s, e, line, show? }] in seconds
  const at = w => words.find(x => x.w.toLowerCase() === w.toLowerCase()).s; // every cue comes from the song timing

  const R = rooftop(E, { start: at('Naan'), land: at('Supermana') });
  // Camera keys: [time, targetX, targetY, targetZ, yaw, pitch, distance, lens, roll, focusOffset]
  const paths = {
    rooftop: [
      [0, 0, 1.3, 0, -10, -3, 11, 40, 0, 0],
      [4, 0, 1.2, 0, -4, 0, 10, 40, 0, 0],
      [8, 0, 1.1, -1, 3, 2, 9, 40, 0, 0],
      [11, 0, 1.4, 0, 0, 0, 8.5, 40, 0, 0],
      [13, 0, 2.4, 0, 1, 6, 9, 40, 0, 0],
      [17, 0, 2.9, -1, -3, 4, 10.5, 40, 0, 0],
      [23, 0, 2.3, 0, 4, 3, 9.5, 40, 0, 0],
      [30, 0, 2.6, 0, 0, 2, 11, 40, 0, 0],
    ],
  };

  const film = await direct(E, {
    duration: 30,
    worlds: { rooftop: R },
    paths,
    shots: [{ until: 99, world: 'rooftop' }],
    aperture: [[0, .01], [15, .013], [30, .011]],
  });

  // Lyric cards, one per sung line, timed from words.json
  const L = n => words.filter(x => x.line === n);
  film.card(L(0), { world: 'rooftop', y: .6, h: .18, tp: 1.0, out: 3.5, sty: 'night', style: ['night', 'gold', 'night', 'night', 'night'] });
  film.card(L(1), { world: 'rooftop', y: -.6, h: .18, tp: 4.0, out: 7.2, sty: 'night', style: ['night', 'night', 'gold', 'night', 'night', 'night', 'night'] });
  film.card(L(2), { world: 'rooftop', y: .6, h: .18, tp: 7.8, out: 11.2, sty: 'night', style: ['night', 'night', 'night', 'gold', 'night', 'night'] });
  film.card(L(3), { world: 'rooftop', y: -.6, h: .18, tp: 11.6, out: 15.2, sty: 'gold', style: ['night', 'gold', 'night', 'night', 'night'] });
  film.card(L(4), { world: 'rooftop', y: .6, h: .18, tp: 15.6, out: 27.5, sty: 'night', style: ['night', 'night'] });
  return film;
}
