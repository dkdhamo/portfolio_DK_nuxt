import { useDb } from '../../database/client'
import { analyticsEvents } from '../../database/schema'
import { and, desc, eq, gte, ne, sql } from 'drizzle-orm'
import { dayAt, homeOffset, startOfDay } from '../../../shared/time'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)

  const query = getQuery(event)
  const days = Math.min(Math.max(parseInt(String(query.days ?? '30'), 10) || 30, 1), 365)

  const since = startOfDay(new Date(), days - 1)

  /** Moving from page to page inside the site is not a visit from another site. */
  const own = safeHost('https://' + getRequestHeader(event, 'host'))

  const db = useDb()
  const inRange = gte(analyticsEvents.createdAt, since)

  // created_at is stored as a unix timestamp (seconds), so date grouping has
  // to go through SQLite's date functions rather than string slicing.
  const day = sql<string>`date(${analyticsEvents.createdAt}, 'unixepoch', ${sql.raw(`'+${homeOffset} minutes'`)})`

  /** The site that led here, or the utm_source tag of a shared link. */
  const source = sql<string>`coalesce(nullif(${analyticsEvents.referrerHost}, ''), ${analyticsEvents.utmSource})`

  const [
    daily,
    totals,
    topPages,
    topReferrers,
    topCountries,
    browsers,
    devices,
    operatingSystems,
    clickTargets,
    recent,
  ] = await Promise.all([
    // Views + unique visitors per day
    db
      .select({
        day,
        views: sql<number>`count(*)`,
        visitors: sql<number>`count(distinct ${analyticsEvents.visitorHash})`,
      })
      .from(analyticsEvents)
      .where(and(inRange, eq(analyticsEvents.eventType, 'pageview')))
      .groupBy(day)
      .orderBy(day),

    db
      .select({
        views: sql<number>`sum(case when ${analyticsEvents.eventType} = 'pageview' then 1 else 0 end)`,
        clicks: sql<number>`sum(case when ${analyticsEvents.eventType} = 'click' then 1 else 0 end)`,
        visitors: sql<number>`count(distinct ${analyticsEvents.visitorHash})`,
        avgLoadMs: sql<number>`avg(${analyticsEvents.loadTimeMs})`,
      })
      .from(analyticsEvents)
      .where(inRange)
      .get(),

    db
      .select({ label: analyticsEvents.path, count: sql<number>`count(*)` })
      .from(analyticsEvents)
      .where(and(inRange, eq(analyticsEvents.eventType, 'pageview')))
      .groupBy(analyticsEvents.path)
      .orderBy(desc(sql`count(*)`))
      .limit(15),

    // Without both, the visitor typed the address or came from an app that does not name itself.
    db
      .select({ label: source, count: sql<number>`count(*)` })
      .from(analyticsEvents)
      .where(and(inRange, eq(analyticsEvents.eventType, 'pageview'), ne(analyticsEvents.referrerHost, own)))
      .groupBy(source)
      .orderBy(desc(sql`count(*)`))
      .limit(15),

    db
      .select({ label: analyticsEvents.country, count: sql<number>`count(*)` })
      .from(analyticsEvents)
      .where(and(inRange, eq(analyticsEvents.eventType, 'pageview')))
      .groupBy(analyticsEvents.country)
      .orderBy(desc(sql`count(*)`))
      .limit(15),

    db
      .select({ label: analyticsEvents.browser, count: sql<number>`count(*)` })
      .from(analyticsEvents)
      .where(and(inRange, eq(analyticsEvents.eventType, 'pageview')))
      .groupBy(analyticsEvents.browser)
      .orderBy(desc(sql`count(*)`))
      .limit(10),

    db
      .select({ label: analyticsEvents.deviceType, count: sql<number>`count(*)` })
      .from(analyticsEvents)
      .where(and(inRange, eq(analyticsEvents.eventType, 'pageview')))
      .groupBy(analyticsEvents.deviceType)
      .orderBy(desc(sql`count(*)`))
      .limit(10),

    db
      .select({ label: analyticsEvents.os, count: sql<number>`count(*)` })
      .from(analyticsEvents)
      .where(and(inRange, eq(analyticsEvents.eventType, 'pageview')))
      .groupBy(analyticsEvents.os)
      .orderBy(desc(sql`count(*)`))
      .limit(10),

    db
      .select({ label: analyticsEvents.target, count: sql<number>`count(*)` })
      .from(analyticsEvents)
      .where(and(inRange, eq(analyticsEvents.eventType, 'click')))
      .groupBy(analyticsEvents.target)
      .orderBy(desc(sql`count(*)`))
      .limit(20),

    db
      .select({
        id: analyticsEvents.id,
        createdAt: analyticsEvents.createdAt,
        eventType: analyticsEvents.eventType,
        target: analyticsEvents.target,
        path: analyticsEvents.path,
        source,
        country: analyticsEvents.country,
        city: analyticsEvents.city,
        deviceType: analyticsEvents.deviceType,
        browser: analyticsEvents.browser,
        browserVersion: analyticsEvents.browserVersion,
        os: analyticsEvents.os,
        screenWidth: analyticsEvents.screenWidth,
        screenHeight: analyticsEvents.screenHeight,
        language: analyticsEvents.language,
        timezone: analyticsEvents.timezone,
        loadTimeMs: analyticsEvents.loadTimeMs,
      })
      .from(analyticsEvents)
      .where(inRange)
      .orderBy(desc(analyticsEvents.createdAt))
      .limit(100),
  ])

  // SQLite only returns days that actually have rows; the chart needs a
  // continuous axis, so fill the gaps with zeroes.
  const series: { day: string; views: number; visitors: number }[] = []
  const byDay = new Map(daily.map((d) => [d.day, d]))
  for (let i = 0; i < days; i++) {
    const key = dayAt(new Date(since.getTime() + i * 864e5))
    const found = byDay.get(key)
    series.push({ day: key, views: found?.views ?? 0, visitors: found?.visitors ?? 0 })
  }

  return {
    days,
    series,
    totals: {
      views: totals?.views ?? 0,
      clicks: totals?.clicks ?? 0,
      visitors: totals?.visitors ?? 0,
      avgLoadMs: totals?.avgLoadMs ? Math.round(totals.avgLoadMs) : null,
    },
    breakdowns: {
      pages: topPages,
      referrers: topReferrers,
      countries: topCountries,
      browsers,
      devices,
      operatingSystems,
      clickTargets,
    },
    // Within the site, the page before is not a source.
    recent: recent.map(row => ({ ...row, source: row.eventType === 'click' || row.source === own ? '' : row.source || 'direct' })),
  }
})
