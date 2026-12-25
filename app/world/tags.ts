/** A name tag in a scene: its centre and size in pixels. A fixed tag stays where it is. */
export type Tag = { x: number; y: number; w: number; h: number; fixed?: boolean }

const gap = 3, edge = 6
const between = (n: number, low: number, high: number) => Math.min(Math.max(low, high), Math.max(low, n))

/** Moves tags that cover each other apart by the shortest way, and keeps them inside the picture. */
export function keepApart(tags: Tag[], width: number, height: number) {
  const inside = () => {
    for (const tag of tags) {
      tag.x = between(tag.x, tag.w / 2 + edge, width - tag.w / 2 - edge)
      tag.y = between(tag.y, tag.h / 2 + edge, height - tag.h / 2 - edge)
    }
  }
  inside()
  for (let round = 0; round < 16; round++) {
    let moved = false
    tags.forEach((a, i) => {
      for (const b of tags.slice(i + 1)) {
        const x = (a.w + b.w) / 2 + gap - Math.abs(b.x - a.x), y = (a.h + b.h) / 2 + gap - Math.abs(b.y - a.y)
        if (x <= .5 || y <= .5) continue
        moved = true
        const axis = x < y ? 'x' : 'y', way = Math.min(x, y) * (b[axis] < a[axis] ? -1 : 1), share = a.fixed ? 0 : b.fixed ? 1 : .5
        a[axis] -= way * share
        b[axis] += way * (1 - share)
      }
    })
    if (!moved) break
    inside()
  }
  return tags
}
