/**
 * Congress.gov API ingestion
 * Docs: https://api.congress.gov/
 * Register for a free key at: https://api.congress.gov/sign-up/
 *
 * Run:  npx tsx lib/ingestion/congress-gov.ts
 *       npm run ingest:congress
 */
import { upsertRepresentative, upsertBill, upsertVote, upsertRepVote } from './upsert'
import { prisma } from '../prisma'

const BASE = 'https://api.congress.gov/v3'
const API_KEY = process.env.CONGRESS_API_KEY
if (!API_KEY) throw new Error('CONGRESS_API_KEY is not set in environment')

async function get<T>(path: string, params: Record<string, string> = {}): Promise<T> {
  const qs = new URLSearchParams({ api_key: API_KEY!, ...params }).toString()
  const res = await fetch(`${BASE}${path}?${qs}`)
  if (!res.ok) throw new Error(`Congress.gov ${path} → ${res.status} ${res.statusText}`)
  return res.json() as Promise<T>
}

// ── Members ──

function partyCode(party: string): string {
  if (party?.toLowerCase().includes('republican')) return 'REPUBLICAN'
  if (party?.toLowerCase().includes('democrat')) return 'DEMOCRAT'
  if (party?.toLowerCase().includes('independent')) return 'INDEPENDENT'
  if (party?.toLowerCase().includes('libertarian')) return 'LIBERTARIAN'
  return 'OTHER'
}

function chamberToOfficialType(chamber: string): string {
  if (chamber?.toLowerCase() === 'senate') return 'US_SENATOR'
  if (chamber?.toLowerCase() === 'house of representatives') return 'US_REPRESENTATIVE'
  return 'OTHER'
}

export async function ingestMembers(congress = 118) {
  console.log(`[congress-gov] Ingesting members for Congress ${congress}…`)
  let offset = 0
  const limit = 250
  let total = Infinity

  while (offset < total) {
    const data = await get<{
      members: Array<{
        bioguideId: string
        name: string
        firstName?: string
        lastName?: string
        party: string
        state: string
        terms: { item: Array<{ chamber: string }> }
        depiction?: { imageUrl?: string }
        url: string
      }>
      pagination: { count: number }
    }>(`/member/congress/${congress}`, { offset: String(offset), limit: String(limit) })

    total = data.pagination.count

    for (const m of data.members) {
      const chamber = m.terms.item[0]?.chamber ?? ''
      const nameParts = m.name.split(', ')
      const lastName = nameParts[0] ?? m.lastName ?? ''
      const firstName = nameParts[1] ?? m.firstName ?? ''

      await upsertRepresentative({
        bioguideId: m.bioguideId,
        firstName,
        lastName,
        fullName: `${firstName} ${lastName}`.trim(),
        officialType: chamberToOfficialType(chamber),
        repType: 'VOTING',
        party: partyCode(m.party),
        stateCode: m.state,
        imageUrl: m.depiction?.imageUrl,
        websiteUrl: m.url,
      })
    }

    console.log(`  ${Math.min(offset + limit, total)}/${total} members ingested`)
    offset += limit
  }
}

// ── Bills ──

export async function ingestBills(congress = 118, fromDate?: string) {
  console.log(`[congress-gov] Ingesting bills for Congress ${congress}…`)
  let offset = 0
  const limit = 250
  let total = Infinity

  const params: Record<string, string> = { offset: '0', limit: String(limit) }
  if (fromDate) params.fromDateTime = fromDate

  while (offset < total) {
    params.offset = String(offset)
    const data = await get<{
      bills: Array<{
        congress: number
        number: string
        title: string
        type: string
        originChamber: string
        introducedDate?: string
        url: string
      }>
      pagination: { count: number }
    }>(`/bill/${congress}`, params)

    total = data.pagination.count

    for (const b of data.bills) {
      const chamberCode = b.originChamber?.toLowerCase() === 'senate' ? 'SENATE' : 'HOUSE'
      await upsertBill({
        congressGovId: `${b.congress}-${b.type}${b.number}`,
        number: `${b.type} ${b.number}`,
        title: b.title,
        chamber: chamberCode,
        introducedDate: b.introducedDate ? new Date(b.introducedDate) : undefined,
      })
    }

    console.log(`  ${Math.min(offset + limit, total)}/${total} bills ingested`)
    offset += limit
  }
}

// ── Votes (roll calls) ──

export async function ingestVotes(congress = 118, session = 2) {
  console.log(`[congress-gov] Ingesting votes for Congress ${congress}, session ${session}…`)

  for (const chamber of ['senate', 'house']) {
    let offset = 0
    const limit = 250
    let total = Infinity

    while (offset < total) {
      const data = await get<{
        votes: Array<{
          congress: number
          chamber: string
          sessionNumber: number
          rollNumber: number
          date: string
          question: string
          description?: string
          result: string
          totalYeas: number
          totalNays: number
          totalPresent: number
          totalNotVoting: number
          bill?: { type: string; number: number }
          url: string
        }>
        pagination: { count: number }
      }>(`/vote/${congress}/${chamber}/${session}`, {
        offset: String(offset),
        limit: String(limit),
      })

      total = data.pagination.count

      for (const v of data.votes) {
        const externalId = `${v.congress}-${v.chamber}-${v.sessionNumber}-${v.rollNumber}`
        const resultNorm = v.result?.toLowerCase().includes('pass') ? 'PASSED' : 'FAILED'

        const vote = await upsertVote({
          congressGovId: externalId,
          chamber: v.chamber?.toLowerCase() === 'senate' ? 'SENATE' : 'HOUSE',
          question: v.question,
          description: v.description,
          date: new Date(v.date),
          result: resultNorm,
          yeas: v.totalYeas ?? 0,
          nays: v.totalNays ?? 0,
          present: v.totalPresent ?? 0,
          notVoting: v.totalNotVoting ?? 0,
        })

        // Fetch individual member votes for this roll call
        try {
          const detail = await get<{
            vote: {
              members: {
                member: Array<{
                  bioguideId: string
                  votePosition: string
                }>
              }
            }
          }>(v.url.replace(BASE, ''))

          for (const mv of detail.vote.members.member) {
            const rep = await prisma.representative.findUnique({
              where: { bioguideId: mv.bioguideId },
            })
            if (!rep) continue

            const positionMap: Record<string, string> = {
              'Yea': 'YEA',
              'Nay': 'NAY',
              'Present': 'PRESENT',
              'Not Voting': 'NOT_VOTING',
            }

            await upsertRepVote({
              representativeId: rep.id,
              voteId: vote.id,
              position: positionMap[mv.votePosition] ?? 'NOT_VOTING',
            })
          }
        } catch (e) {
          console.warn(`  Could not fetch member votes for ${externalId}:`, (e as Error).message)
        }
      }

      console.log(`  [${chamber}] ${Math.min(offset + limit, total)}/${total} votes processed`)
      offset += limit
    }
  }
}

// ── Main (full backfill) ──

if (require.main === module) {
  ;(async () => {
    await ingestMembers(118)
    await ingestBills(118)
    await ingestVotes(118, 1)
    await ingestVotes(118, 2)
    console.log('[congress-gov] Done.')
    process.exit(0)
  })().catch((e) => {
    console.error(e)
    process.exit(1)
  })
}
