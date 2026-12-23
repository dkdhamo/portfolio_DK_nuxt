/** 4000 becomes "4 s", 80000 becomes "1 min 20 s". */
export function clock(ms: number) {
  const seconds = Math.round(ms / 1000)
  return seconds < 60 ? seconds + ' s' : Math.floor(seconds / 60) + ' min ' + seconds % 60 + ' s'
}
