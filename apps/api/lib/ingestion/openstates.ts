/**
 * OpenStates API ingestion — all 50 state legislatures
 * Docs:    https://docs.openstates.org/api-v3/
 * Sign up: https://openstates.org/accounts/signup/
 *
 * Run: npx tsx lib/ingestion/openstates.ts
 *      npm run ingest:states
 */
import { upsertRepresentative, upsertBill, upsertVote, upsertRepVote } from './upsert'
import { prisma } from '../prisma'

const BASE = 'https://v3.openstates.org'
const API_KEY = process.env.OPENSTATES_API_KEY
if (!API_KEY) throw new Error('OPENSTATES_API_KEY is not set')

async function get<T>(path: string, params: Record<string, string> = {}): Promise<T> {
  const qs = new URLSearchParams(params).toString()
  const res = await fetch(`${BASE}${path}?${qs}`, {
    headers: { 'X-API-KEY': API_KEY! },
  })
  if (!res.ok) throw new Error(`OpenStates ${path} → ${res.status} ${res.statusText}`)
  return res.json() as Promise<T>
}

type OsParty = { name: string }
type OsRole = { type: string; district?: string; chamber?: string }

function partyCode(party: string): string {
  if (party?.toLowerCase().includes('republican')) return 'REPUBLICAN'
  if (party?.toLowerCase().includes('democrat')) return 'DEMOCRAT'
  if (party?.toLowerCase().includes('independent')) return 'INDEPENDENT'
  return 'OTHER'
}

function chamberToOfficialType(chamber: string | undefined): string {
  if (!chamber) return 'OTHER'
  const c = chamber.toLowerCase()
  if (c === 'upper' || c === 'senate') return 'STATE_SENATOR'
  if (c === 'lower' || c === 'house') return 'STATE_REPRESENTATIVE'
  return 'OTHER'
}

// ── People / Legislators ──

export async function ingestStateLegislators(stateCode: string) {
  console.log(`[openstates] Ingesting legislators for ${stateCode}…`)

  let page = 1
  const perPage = 200
  let maxPage = Infinity

  while (page <= maxPage) {
    const data = await get<{
      results: Array<{
        id: string
        name: string
        given_name: string
        family_name: string
        party: OsParty[]
        roles: OsRole[]
        image?: string
        openstates_url?: string
      }>
      pagination: { total_pages: number }
    }>('/people', {
      jurisdiction: stateCode.toLowerCase(),
      current_role: 'true',
      page: String(page),
      per_page: String(perPage),
    })

    maxPage = data.pagination.total_pages

    for (const p of data.results) {
      const primaryParty = p.party[0]?.name ?? 'Unknown'
      const primaryRole = p.roles.find((r) => r.type === 'legislator') ?? p.roles[0]

      await upsertRepresentative({
        openStatesId: p.id,
        firstName: p.given_name,
        lastName: p.family_name,
        fullName: p.name,
        officialType: chamberToOfficialType(primaryRole?.chamber),
        repType: 'VOTING',
        party: partyCode(primaryParty),
        stateCode: stateCode.toUpperCase(),
        imageUrl: p.image,
        websiteUrl: p.openstates_url,
      })
    }

    console.log(`  page ${page}/${maxPage}`)
    page++
  }
}

// ── Bills ──

export async function ingestStateBills(stateCode: string, session?: string) {
  console.log(`[openstates] Ingesting bills for ${stateCode}…`)

  let page = 1
  const perPage = 200
  let maxPage = Infinity

  while (page <= maxPage) {
    const params: Record<string, string> = {
      jurisdiction: stateCode.toLowerCase(),
      page: String(page),
      per_page: String(perPage),
      include: 'abstracts',
    }
    if (session) params.session = session

    const data = await get<{
      results: Array<{
        id: string
        identifier: string
        title: string
        chamber: string
        session: string
        first_action_date?: string
        abstracts?: Array<{ abstract: string }>
        openstates_url?: string
      }>
      pagination: { total_pages: number }
    }>('/bills', params)

    maxPage = data.pagination.total_pages

    for (const b of data.results) {
      const chamberCode =
        b.chamber?.toLowerCase() === 'upper' ? 'SENATE' : 'HOUSE'
      await upsertBill({
        openStatesId: b.id,
        number: b.identifier,
        title: b.title,
        summary: b.abstracts?.[0]?.abstract,
        chamber: chamberCode,
        stateCode: stateCode.toUpperCase(),
        introducedDate: b.first_action_date ? new Date(b.first_action_date) : undefined,
      })
    }

    console.log(`  [${stateCode}] bills page ${page}/${maxPage}`)
    page++
  }
}

// ── Votes ──

export async function ingestStateVotes(stateCode: string) {
  console.log(`[openstates] Ingesting votes for ${stateCode}…`)

  let page = 1
  const perPage = 200
  let maxPage = Infinity

  while (page <= maxPage) {
    const data = await get<{
      results: Array<{
        id: string
        identifier: string
        motion_text: string
        start_date: string
        result: string
        chamber: string
        bill?: { id: string }
        counts: Array<{ option: string; value: number }>
        votes: Array<{ voter_id: string; voter_name: string; option: string }>
      }>
      pagination: { total_pages: number }
    }>('/votes', {
      jurisdiction: stateCode.toLowerCase(),
      page: String(page),
      per_page: String(perPage),
      include: 'votes',
    })

    maxPage = data.pagination.total_pages

    for (const v of data.results) {
      const chamberCode = v.chamber?.toLowerCase() === 'upper' ? 'SENATE' : 'HOUSE'
      const yeas = v.counts.find((c) => c.option === 'yes')?.value ?? 0
      const nays = v.counts.find((c) => c.option === 'no')?.value ?? 0
      const resultNorm = v.result?.toLowerCase() === 'pass' ? 'PASSED' : 'FAILED'

      // Find linked bill if any
      let billId: string | undefined
      if (v.bill?.id) {
        const bill = await prisma.bill.findFirst({ where: { openStatesId: v.bill.id }, select: { id: true } })
        billId = bill?.id
      }

      const vote = await upsertVote({
        openStatesId: v.id,
        chamber: chamberCode,
        stateCode: stateCode.toUpperCase(),
        question: v.motion_text,
        date: new Date(v.start_date),
        result: resultNorm,
        yeas,
        nays,
        billId,
      })

      // Individual member votes
      for (const mv of v.votes) {
        const rep = await prisma.representative.findFirst({
          where: { openStatesId: mv.voter_id },
          select: { id: true },
        })
        if (!rep) continue

        const positionMap: Record<string, string> = {
          yes: 'YEA',
          no: 'NAY',
          not voting: 'NOT_VOTING',
          abstain: 'ABSTAIN',
          present: 'PRESENT',
        }

        await upsertRepVote({
          representativeId: rep.id,
          voteId: vote.id,
          position: positionMap[mv.option.toLowerCase()] ?? 'NOT_VOTING',
        })
      }
    }

    console.log(`  [${stateCode}] votes page ${page}/${maxPage}`)
    page++
  }
}

// ── Main ──

const US_STATES = [
  'AL','AK','AZ','AR','CA','CO','CT','DE','FL','GA',
  'HI','ID','IL','IN','IA','KS','KY','LA','ME','MD',
  'MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ',
  'NM','NY','NC','ND','OH','OK','OR','PA','RI','SC',
  'SD','TN','TX','UT','VT','VA','WA','WV','WI','WY',
  'DC',
]

if (require.main === module) {
  const targetState = process.argv[2]
  const states = targetState ? [targetState.toUpperCase()] : US_STATES

  ;(async () => {
    for (const state of states) {
      await ingestStateLegislators(state)
      await ingestStateBills(state)
      await ingestStateVotes(state)
    }
    console.log('[openstates] Done.')
    process.exit(0)
  })().catch((e) => {
    console.error(e)
    process.exit(1)
  })
}
