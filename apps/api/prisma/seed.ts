/**
 * Database seed for development
 * Run: npm run db:seed  (from apps/api)
 *
 * Seeds:
 *   - Federal jurisdiction + WA state jurisdiction
 *   - Two offices: U.S. Senator WA, Washington Governor
 *   - Two representatives: one voting (senator), one non-voting (governor)
 *   - Upcoming 2026 elections
 *   - Sample ballot measure
 *   - Sample upcoming floor vote
 */
import { PrismaClient } from '@prisma/client'
import { hashPassword } from '../lib/auth'

const prisma = new PrismaClient()

async function main() {
  console.log('Seeding database…')

  // ── Jurisdictions ──
  const federal = await prisma.jurisdiction.upsert({
    where: { id: 'federal' },
    create: { id: 'federal', name: 'Federal', level: 'FEDERAL' },
    update: {},
  })

  const wa = await prisma.jurisdiction.upsert({
    where: { id: 'state-WA' },
    create: { id: 'state-WA', name: 'Washington', level: 'STATE', stateCode: 'WA' },
    update: {},
  })

  // ── Offices ──
  const senateOffice = await prisma.office.upsert({
    where: { id: 'office-us-senator-wa' },
    create: {
      id: 'office-us-senator-wa',
      title: 'U.S. Senator (WA)',
      officialType: 'US_SENATOR',
      chamber: 'SENATE',
      jurisdictionId: federal.id,
      seatIdentifier: 'WA-Class III',
    },
    update: {},
  })

  const govOffice = await prisma.office.upsert({
    where: { id: 'office-governor-wa' },
    create: {
      id: 'office-governor-wa',
      title: 'Governor of Washington',
      officialType: 'GOVERNOR',
      jurisdictionId: wa.id,
    },
    update: {},
  })

  // ── Representatives ──
  const senator = await prisma.representative.upsert({
    where: { bioguideId: 'SEED-SENATOR-WA-001' },
    create: {
      bioguideId: 'SEED-SENATOR-WA-001',
      firstName: 'Alex',
      lastName: 'Rivera',
      fullName: 'Alex Rivera',
      officialType: 'US_SENATOR',
      repType: 'VOTING',
      party: 'DEMOCRAT',
      stateCode: 'WA',
      websiteUrl: 'https://example.com/senator-rivera',
    },
    update: {},
  })

  await prisma.term.upsert({
    where: { id: 'term-senator-wa-001' },
    create: {
      id: 'term-senator-wa-001',
      representativeId: senator.id,
      officeId: senateOffice.id,
      startDate: new Date('2021-01-03'),
      party: 'DEMOCRAT',
    },
    update: {},
  })

  const governor = await prisma.representative.upsert({
    where: { bioguideId: 'SEED-GOVERNOR-WA-001' },
    create: {
      bioguideId: 'SEED-GOVERNOR-WA-001',
      firstName: 'Jordan',
      lastName: 'Chen',
      fullName: 'Jordan Chen',
      officialType: 'GOVERNOR',
      repType: 'NON_VOTING',
      party: 'REPUBLICAN',
      stateCode: 'WA',
    },
    update: {},
  })

  await prisma.term.upsert({
    where: { id: 'term-governor-wa-001' },
    create: {
      id: 'term-governor-wa-001',
      representativeId: governor.id,
      officeId: govOffice.id,
      startDate: new Date('2025-01-15'),
      party: 'REPUBLICAN',
    },
    update: {},
  })

  // ── Sample votes ──
  const bill = await prisma.bill.upsert({
    where: { congressGovId: 'SEED-BILL-001' },
    create: {
      congressGovId: 'SEED-BILL-001',
      number: 'S 1234',
      title: 'Climate Infrastructure Act',
      chamber: 'SENATE',
      summary: 'A bill to fund clean energy infrastructure across the United States.',
      subjects: ['Energy', 'Environment', 'Infrastructure'],
    },
    update: {},
  })

  const vote = await prisma.vote.upsert({
    where: { congressGovId: 'SEED-VOTE-001' },
    create: {
      congressGovId: 'SEED-VOTE-001',
      billId: bill.id,
      chamber: 'SENATE',
      question: 'On Passage',
      description: 'Vote on final passage of the Climate Infrastructure Act',
      date: new Date('2025-03-15'),
      result: 'PASSED',
      yeas: 52,
      nays: 48,
    },
    update: {},
  })

  await prisma.repVote.upsert({
    where: { representativeId_voteId: { representativeId: senator.id, voteId: vote.id } },
    create: { representativeId: senator.id, voteId: vote.id, position: 'YEA' },
    update: {},
  })

  // ── Sample decisions (governor) ──
  await prisma.decision.upsert({
    where: { id: 'seed-decision-001' },
    create: {
      id: 'seed-decision-001',
      representativeId: governor.id,
      type: 'EXECUTIVE_ORDER',
      title: 'Executive Order 25-001: Pause on new carbon regulations',
      description: 'Governor Chen signed an executive order pausing new carbon emissions regulations for 90 days pending economic review.',
      date: new Date('2025-02-01'),
      sourceUrl: 'https://example.com/eo-25-001',
    },
    update: {},
  })

  // ── Elections ──
  const election2026 = await prisma.election.upsert({
    where: { id: '2026-general' },
    create: {
      id: '2026-general',
      name: '2026 Midterm General Election',
      type: 'GENERAL',
      electionDate: new Date('2026-11-03'),
      registrationDeadline: new Date('2026-10-05'),
      earlyVotingStart: new Date('2026-10-16'),
      ballotReturnDeadline: new Date('2026-11-03'),
      jurisdictionId: federal.id,
      ballotpediaUrl: 'https://ballotpedia.org/United_States_Congress_elections,_2026',
    },
    update: {},
  })

  const election2026WA = await prisma.election.upsert({
    where: { id: '2026-general-WA' },
    create: {
      id: '2026-general-WA',
      name: '2026 Washington General Election',
      type: 'GENERAL',
      electionDate: new Date('2026-11-03'),
      registrationDeadline: new Date('2026-10-26'),
      earlyVotingStart: new Date('2026-10-16'),
      ballotReturnDeadline: new Date('2026-11-03'),
      stateCode: 'WA',
      jurisdictionId: wa.id,
    },
    update: {},
  })

  const primary2026WA = await prisma.election.upsert({
    where: { id: '2026-primary-WA' },
    create: {
      id: '2026-primary-WA',
      name: '2026 Washington Primary Election',
      type: 'PRIMARY',
      primaryType: 'TOP_TWO',
      electionDate: new Date('2026-08-04'),
      registrationDeadline: new Date('2026-07-27'),
      stateCode: 'WA',
      jurisdictionId: wa.id,
    },
    update: {},
  })

  // Race in WA general
  const senateRace = await prisma.race.upsert({
    where: { id: 'race-wa-senator-2026' },
    create: {
      id: 'race-wa-senator-2026',
      electionId: election2026WA.id,
      officeId: senateOffice.id,
      raceType: 'PARTISAN',
      incumbentId: senator.id,
    },
    update: {},
  })

  await prisma.candidacy.upsert({
    where: { id: 'candidacy-rivera-2026' },
    create: {
      id: 'candidacy-rivera-2026',
      raceId: senateRace.id,
      representativeId: senator.id,
      name: 'Alex Rivera',
      party: 'DEMOCRAT',
      isIncumbent: true,
    },
    update: {},
  })

  await prisma.candidacy.upsert({
    where: { id: 'candidacy-opponent-2026' },
    create: {
      id: 'candidacy-opponent-2026',
      raceId: senateRace.id,
      name: 'Sam Martinez',
      party: 'REPUBLICAN',
      isIncumbent: false,
    },
    update: {},
  })

  // Sample ballot measure
  await prisma.ballotMeasure.upsert({
    where: { id: 'measure-wa-2026-1' },
    create: {
      id: 'measure-wa-2026-1',
      electionId: election2026WA.id,
      type: 'INITIATIVE',
      identifier: 'I-2117',
      title: 'Carbon Emissions Permit Repeal',
      summary: 'This measure would repeal the Climate Commitment Act, ending Washington\'s cap-and-invest program that auctions carbon emissions permits.',
      fiscalImpact: 'Eliminates approximately $1.7 billion annually in carbon permit revenue used for climate programs.',
      proStatement: 'Repealing will lower gas prices and reduce costs for Washington families and businesses.',
      conStatement: 'Repealing eliminates billions for clean energy, transportation, and wildfire prevention.',
      result: 'PENDING',
      ballotpediaUrl: 'https://ballotpedia.org/Washington_Initiative_2117_(2026)',
    },
    update: {},
  })

  // Upcoming floor vote
  await prisma.upcomingVote.upsert({
    where: { chamber_externalId: { chamber: 'SENATE', externalId: 'seed-upcoming-001' } },
    create: {
      chamber: 'SENATE',
      scheduledDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000), // 3 days from now
      motionText: 'On Passage: Federal AI Safety and Transparency Act',
      billNumber: 'S 789',
      source: 'senate_xml',
      externalId: 'seed-upcoming-001',
    },
    update: {},
  })

  // ── Test user ──
  const passwordHash = await hashPassword('civicduty123')
  await prisma.user.upsert({
    where: { email: 'test@civicduty.app' },
    create: {
      email: 'test@civicduty.app',
      passwordHash,
      displayName: 'Test User',
    },
    update: {},
  })

  console.log('Seed complete.')
  console.log('  Test user: test@civicduty.app / civicduty123')
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
