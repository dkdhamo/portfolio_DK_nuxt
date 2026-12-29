/** The admin shows every time in DK's time zone, on the server and in every browser. India has no summer time. */
export const homeZone = 'Asia/Kolkata', homeOffset = 330
/** The day in India, like 2026-12-27. */
export const dayAt = (date: Date) => new Date(date.getTime() + homeOffset * 60_000).toISOString().slice(0, 10)
/** The moment when a day began in India, `back` days before the day of `date`. */
export const startOfDay = (date: Date, back = 0) => new Date(Date.parse(dayAt(date)) - homeOffset * 60_000 - back * 864e5)
/** "27 Dec 2026, 7:29 pm IST" */
export const atHome = (date: Date | string | number) => new Date(date).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: homeZone }) + ' IST'
