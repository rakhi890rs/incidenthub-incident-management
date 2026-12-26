const dateTime = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })
const relative = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' })

export const formatDateTime = (value) => dateTime.format(new Date(value))

const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

export function timeAgo(value) {
  const elapsed = Date.now() - new Date(value).getTime()
  if (elapsed < MINUTE) return 'just now'
  if (elapsed < HOUR) return relative.format(-Math.floor(elapsed / MINUTE), 'minute')
  if (elapsed < DAY) return relative.format(-Math.floor(elapsed / HOUR), 'hour')
  return relative.format(-Math.floor(elapsed / DAY), 'day')
}

// 7,575,000 ms → "2 h 6 min"
export function formatDuration(ms) {
  if (ms === null || ms === undefined) return 'No data yet'
  if (ms < MINUTE) return 'Under 1 min'
  const minutes = Math.round(ms / MINUTE)
  const days = Math.floor(minutes / 1440)
  const hours = Math.floor((minutes % 1440) / 60)
  const rest = minutes % 60
  if (days) return hours ? `${days} d ${hours} h` : `${days} d`
  if (hours) return rest ? `${hours} h ${rest} min` : `${hours} h`
  return `${rest} min`
}

// A short, readable reference made from the end of the database id.
export const shortId = (id) => `INC-${id.slice(-5).toUpperCase()}`

export const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`
