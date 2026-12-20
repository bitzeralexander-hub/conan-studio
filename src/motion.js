export const standard = { fadeIn: 0.15, fadeOut: 0.25, zoom: 0.055 }
const smooth = (x) => {
  const t = Math.max(0, Math.min(1, x))
  return t * t * (3 - 2 * t)
}
export function motion(event, t, end = Infinity, still = false) {
  const age = Math.max(0, t - event.start)
  const entry = smooth(age / (event.fadeIn ?? standard.fadeIn))
  const exit = 1 - smooth((t - end) / (event.fadeOut ?? standard.fadeOut))
  const progress = still || event.zoom === 0 ? 0 : 1 - Math.exp(-age / 2.5)
  return {
    opacity: entry * exit,
    scale: 1 + (event.zoom ?? standard.zoom) * progress,
    pan: progress,
    lift: still ? 0 : 64 * (1 - entry),
  }
}
export function layers(events, t) {
  let current,
    previous,
    lastEnd = -Infinity
  for (let i = 0; i < events.length; i++) {
    const e = events[i]
    if (e.start > t) continue
    const end =
      e.length != null ? e.start + e.length : (events[i + 1]?.start ?? Infinity)
    if (t < end) {
      if (!current || (e.order || 0) >= (current.order || 0)) current = e
    } else if (end >= lastEnd && t - end < (e.fadeOut ?? standard.fadeOut)) {
      previous = e
      lastEnd = end
    }
  }
  return { current, previous, lastEnd }
}
