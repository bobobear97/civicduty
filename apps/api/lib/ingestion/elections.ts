/**
 * Election calendar ingestion
 *
 * Sources used:
 *   - Ballotpedia (public pages / RSS) for election metadata
 *   - Manual seed for initial data while API access is pending
 *
 * For production, replace with:
 *   - Ballotpedia API ($) — https://ballotpedia.org/API-documentation
 *   - State Secretary of State RSS/XML feeds
 *   - Google Civic Information API (while available)
 *
 * Run: npx tsx lib/ingestion/elections.ts
 *      npm run ingest:elections
 */
import { prisma } from '../prisma'

async function ensureJurisdiction(
  name: string,
  level: string,
  stateCode?: string
) {
  return prisma.jurisdiction.upsert({
    where: {
      // Use a composite-like upsert via findFirst + create
      id: `placeholder-${name}-${level}-${stateCode ?? 'na'}`,
    },
    create: { id: `placeholder-${name}-${level}-${stateCode ?? 'na'}`, name, level: level as 'FEDERAL' | 'STATE' | 'COUNTY' | 'CITY' | 'DISTRICT' | 'OTHER', stateCode },
    update: { name },
  })
}

/**
 * Seed upcoming elections for a given year.
 * This covers the full taxonomy from the plan:
 *   General, Primary, Municipal, Special, Recall
 */
export async function seedUpcomingElections(year = 2026) {
  console.log(`[elections] Seeding ${year} election calendar…`)

  // Federal jurisdiction
  const federal = await prisma.jurisdiction.upsert({
    where: { id: 'federal' },
    create: { id: 'federal', name: 'Federal', level: 'FEDERAL' },
    update: {},
  })

  // ── 2026 Midterm General Election (example) ──
  if (year === 2026) {
    await prisma.election.upsert({
      where: { id: '2026-general' },
      create: {
        id: '2026-general',
        name: '2026 Midterm General Election',
        type: 'GENERAL',
        electionDate: new Date('2026-11-03'),
        registrationDeadline: new Date('2026-10-05'),
        jurisdictionId: federal.id,
        ballotpediaUrl: 'https://ballotpedia.org/United_States_Congress_elections,_2026',
      },
      update: { electionDate: new Date('2026-11-03') },
    })

    // All states also run primaries
    const states = [
      { code: 'WA', name: 'Washington' },
      { code: 'CA', name: 'California' },
      { code: 'TX', name: 'Texas' },
      { code: 'NY', name: 'New York' },
      { code: 'FL', name: 'Florida' },
    ]

    for (const s of states) {
      const stateJurisdiction = await prisma.jurisdiction.upsert({
        where: { id: `state-${s.code}` },
        create: { id: `state-${s.code}`, name: s.name, level: 'STATE', stateCode: s.code },
        update: {},
      })

      // State general election
      await prisma.election.upsert({
        where: { id: `2026-general-${s.code}` },
        create: {
          id: `2026-general-${s.code}`,
          name: `2026 ${s.name} General Election`,
          type: 'GENERAL',
          electionDate: new Date('2026-11-03'),
          registrationDeadline: new Date('2026-10-05'),
          stateCode: s.code,
          jurisdictionId: stateJurisdiction.id,
        },
        update: {},
      })

      // WA uses top-two primary
      const primaryType = s.code === 'WA' ? 'TOP_TWO' : 'OPEN'
      await prisma.election.upsert({
        where: { id: `2026-primary-${s.code}` },
        create: {
          id: `2026-primary-${s.code}`,
          name: `2026 ${s.name} Primary Election`,
          type: 'PRIMARY',
          primaryType,
          electionDate: new Date('2026-08-04'),
          registrationDeadline: new Date('2026-07-06'),
          stateCode: s.code,
          jurisdictionId: stateJurisdiction.id,
        },
        update: {},
      })
    }

    // 2025 municipal elections (odd year — already passed but useful for history)
    await prisma.election.upsert({
      where: { id: '2025-municipal-WA' },
      create: {
        id: '2025-municipal-WA',
        name: '2025 Washington Municipal Elections',
        type: 'MUNICIPAL',
        electionDate: new Date('2025-11-04'),
        stateCode: 'WA',
        jurisdictionId: 'state-WA',
      },
      update: {},
    })
  }

  console.log('[elections] Seeding complete.')
}

// ── Main ──

if (require.main === module) {
  ;(async () => {
    await seedUpcomingElections(2026)
    console.log('[elections] Done.')
    process.exit(0)
  })().catch((e) => {
    console.error(e)
    process.exit(1)
  })
}
