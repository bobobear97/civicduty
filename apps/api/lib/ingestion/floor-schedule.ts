/**
 * Floor schedule ingestion — Senate and House XML feeds
 *
 * Senate floor schedule: https://www.senate.gov/legislative/schedule/floor_schedule.xml
 * House  floor schedule: https://docs.house.gov/floor/
 *
 * Run: npx tsx lib/ingestion/floor-schedule.ts
 *      npm run ingest:schedule
 */
import { parseString } from 'xml2js'
import { promisify } from 'util'
import { upsertUpcomingVote } from './upsert'
import { prisma } from '../prisma'

const parseXml = promisify(parseString)

// ── Senate ──

const SENATE_SCHEDULE_URL = 'https://www.senate.gov/legislative/schedule/floor_schedule.xml'

export async function ingestSenateSchedule() {
  console.log('[floor-schedule] Fetching Senate floor schedule…')
  const res = await fetch(SENATE_SCHEDULE_URL)
  if (!res.ok) throw new Error(`Senate schedule fetch failed: ${res.status}`)
  const xml = await res.text()

  const parsed = await parseXml(xml) as Record<string, unknown>
  const root = (parsed['floor_schedule'] ?? parsed['schedule'] ?? parsed) as Record<string, unknown>
  const items: unknown[] = flattenXmlArray(root, 'item') ?? flattenXmlArray(root, 'floor_item') ?? []

  let count = 0
  for (const item of items as Record<string, unknown>[]) {
    const dateStr = getString(item, 'date') ?? getString(item, 'scheduled_date')
    const motionText = getString(item, 'measure') ?? getString(item, 'description') ?? getString(item, 'text')
    const billNum = getString(item, 'bill_number') ?? getString(item, 'measure_number')

    if (!dateStr || !motionText) continue

    const scheduledDate = new Date(dateStr)
    if (isNaN(scheduledDate.getTime())) continue

    await upsertUpcomingVote({
      chamber: 'SENATE',
      scheduledDate,
      motionText,
      billNumber: billNum ?? undefined,
      source: 'senate_xml',
      externalId: `senate-${dateStr}-${motionText.slice(0, 60)}`,
    })
    count++
  }

  console.log(`[floor-schedule] Senate: ${count} items upserted`)
}

// ── House ──
// The House posts weekly floor schedules as XML at docs.house.gov

const HOUSE_SCHEDULE_URL = 'https://docs.house.gov/floor/Download.aspx?file=/floorpdfs/FloorProceedings.xml'

export async function ingestHouseSchedule() {
  console.log('[floor-schedule] Fetching House floor schedule…')

  let xml: string
  try {
    const res = await fetch(HOUSE_SCHEDULE_URL)
    if (!res.ok) throw new Error(`House schedule fetch failed: ${res.status}`)
    xml = await res.text()
  } catch (e) {
    console.warn('[floor-schedule] House schedule unavailable:', (e as Error).message)
    return
  }

  const parsed = await parseXml(xml) as Record<string, unknown>
  const root = Object.values(parsed)[0] as Record<string, unknown>
  const items: unknown[] = flattenXmlArray(root, 'FloorItem') ?? flattenXmlArray(root, 'Item') ?? []

  let count = 0
  for (const item of items as Record<string, unknown>[]) {
    const dateStr = getString(item, 'ScheduledDate') ?? getString(item, 'Date')
    const motionText = getString(item, 'LegislativeDay') ?? getString(item, 'Title') ?? getString(item, 'Description')
    const billNum = getString(item, 'BillNumber') ?? getString(item, 'Measure')

    if (!dateStr || !motionText) continue

    const scheduledDate = new Date(dateStr)
    if (isNaN(scheduledDate.getTime())) continue

    await upsertUpcomingVote({
      chamber: 'HOUSE',
      scheduledDate,
      motionText,
      billNumber: billNum ?? undefined,
      source: 'house_xml',
      externalId: `house-${dateStr}-${motionText.slice(0, 60)}`,
    })
    count++
  }

  console.log(`[floor-schedule] House: ${count} items upserted`)
}

// ── Cleanup: remove past upcoming votes ──

export async function purgeExpiredUpcomingVotes() {
  const yesterday = new Date()
  yesterday.setDate(yesterday.getDate() - 1)
  const { count } = await prisma.upcomingVote.deleteMany({
    where: { scheduledDate: { lt: yesterday } },
  })
  if (count > 0) console.log(`[floor-schedule] Purged ${count} expired upcoming votes`)
}

// ── Helpers ──

function flattenXmlArray(obj: Record<string, unknown>, key: string): unknown[] | undefined {
  const val = obj[key]
  if (!val) return undefined
  if (Array.isArray(val)) return val
  return [val]
}

function getString(obj: Record<string, unknown>, key: string): string | undefined {
  const val = obj[key]
  if (typeof val === 'string') return val.trim() || undefined
  if (Array.isArray(val) && typeof val[0] === 'string') return (val[0] as string).trim() || undefined
  return undefined
}

// ── Main ──

if (require.main === module) {
  ;(async () => {
    await ingestSenateSchedule()
    await ingestHouseSchedule()
    await purgeExpiredUpcomingVotes()
    console.log('[floor-schedule] Done.')
    process.exit(0)
  })().catch((e) => {
    console.error(e)
    process.exit(1)
  })
}
