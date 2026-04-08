import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getUserFromRequest } from '@/lib/auth'
import { ELECTION_TYPE_LABELS, OFFICIAL_TYPE_LABELS } from '@civicduty/types'
import type { ElectionType, OfficialType } from '@civicduty/types'

/**
 * GET /api/user/ballot
 * Returns everything relevant to the authenticated user's registered location:
 * - Upcoming elections for their jurisdictions
 * - Races with candidacies
 * - Ballot measures with their personal stance
 * - Upcoming floor votes for their reps' chambers
 */
export async function GET(req: NextRequest) {
  const user = await getUserFromRequest(req)
  if (!user) return Response.json({ message: 'Unauthorized' }, { status: 401 })

  const location = await prisma.locationProfile.findUnique({
    where: { userId: user.sub },
    include: { localDistricts: { include: { jurisdiction: true } } },
  })

  // Without a location profile, return empty ballot
  if (!location) {
    return Response.json({ elections: [], races: [], measures: [], upcomingVotes: [] })
  }

  const now = new Date()

  // Build list of jurisdiction IDs the user belongs to
  const localJurisdictionIds = location.localDistricts.map((d) => d.jurisdictionId)

  // Find upcoming elections in user's state + local jurisdictions
  const elections = await prisma.election.findMany({
    where: {
      electionDate: { gte: now },
      OR: [
        { stateCode: location.stateCode ?? undefined },
        { jurisdictionId: { in: localJurisdictionIds } },
      ],
    },
    include: {
      _count: { select: { races: true, ballotMeasures: true } },
    },
    orderBy: { electionDate: 'asc' },
    take: 10,
  })

  const electionIds = elections.map((e) => e.id)

  // Races in those elections
  const races = await prisma.race.findMany({
    where: { electionId: { in: electionIds } },
    include: {
      office: true,
      candidacies: { where: { withdrawnAt: null } },
    },
    orderBy: { office: { officialType: 'asc' } },
  })

  // Ballot measures with user's stance
  const measures = await prisma.ballotMeasure.findMany({
    where: { electionId: { in: electionIds } },
    include: {
      userStances: { where: { userId: user.sub } },
    },
    orderBy: { identifier: 'asc' },
  })

  // Upcoming floor votes for federal (and state if we have stateCode)
  const upcomingVoteWhere: Parameters<typeof prisma.upcomingVote.findMany>[0]['where'] = {
    scheduledDate: { gte: now },
    OR: [
      { stateCode: null },  // federal
      { stateCode: location.stateCode ?? undefined },
    ],
  }
  const upcomingVotes = await prisma.upcomingVote.findMany({
    where: upcomingVoteWhere,
    orderBy: { scheduledDate: 'asc' },
    take: 20,
  })

  return Response.json({
    elections: elections.map((e) => ({
      id: e.id,
      name: e.name,
      type: e.type,
      typeLabel: ELECTION_TYPE_LABELS[e.type as ElectionType],
      electionDate: e.electionDate.toISOString(),
      registrationDeadline: e.registrationDeadline?.toISOString() ?? null,
      earlyVotingStart: e.earlyVotingStart?.toISOString() ?? null,
      earlyVotingEnd: e.earlyVotingEnd?.toISOString() ?? null,
      ballotReturnDeadline: e.ballotReturnDeadline?.toISOString() ?? null,
      stateCode: e.stateCode,
      primaryType: e.primaryType,
      raceCount: e._count.races,
      measureCount: e._count.ballotMeasures,
    })),
    races: races.map((r) => ({
      id: r.id,
      electionId: r.electionId,
      officeTitle: r.office.title,
      officialType: r.office.officialType,
      officialTypeLabel: OFFICIAL_TYPE_LABELS[r.office.officialType as OfficialType],
      raceType: r.raceType,
      isDecided: r.isDecided,
      candidacies: r.candidacies.map((c) => ({
        id: c.id,
        name: c.name,
        party: c.party,
        isIncumbent: c.isIncumbent,
        websiteUrl: c.websiteUrl,
        imageUrl: c.imageUrl,
        representativeId: c.representativeId,
      })),
    })),
    measures: measures.map((m) => ({
      id: m.id,
      electionId: m.electionId,
      type: m.type,
      identifier: m.identifier,
      title: m.title,
      summary: m.summary,
      fiscalImpact: m.fiscalImpact,
      proStatement: m.proStatement,
      conStatement: m.conStatement,
      result: m.result,
      userStance: m.userStances[0]?.stance ?? null,
    })),
    upcomingVotes: upcomingVotes.map((v) => ({
      id: v.id,
      chamber: v.chamber,
      stateCode: v.stateCode,
      scheduledDate: v.scheduledDate.toISOString(),
      motionText: v.motionText,
      billNumber: v.billNumber,
      billId: v.billId,
    })),
  })
}
