import type { Theme } from './site'

/** The DK mark in a 48 by 32 drawing: the letters, and the stroke that carries the accent colour. */
export const mark = {
  letters: 'M1 3h12a13 13 0 0 1 0 26H1V12h6v11h6a7 7 0 0 0 0-14H1zM24 3h6v10l16 16h-9L24 16Z',
  stroke: 'M24 16 37 3h9L30 19v10h-6z',
}
/** The mark on a tile in the theme's colours, for the browser tab, the phone's home screen and search results. */
export const markTile = ({ accent, background }: Theme, size = 56, corner = 13) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 56 56"><rect width="56" height="56" rx="${corner}" fill="${background}"/>` +
  `<g transform="translate(4.5 12)"><path fill="#fffaf2" fill-rule="evenodd" d="${mark.letters}"/><path fill="${accent}" d="${mark.stroke}"/></g></svg>`
