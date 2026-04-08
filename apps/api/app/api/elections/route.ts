import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { ELECTION_TYPE_LABELS } from '@civicduty/types'
import type { ElectionType } from '@civicduty/types'

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl
  const stateCode = searchParams.get('stateCode')
  const type = searchParams.get('type')
  const upcoming = searchParams.get('upcoming') !== 'false'
  const page = Math.max(1, parseInt(searchParams.get('page') ?? '1'))
  const pageSize = Math.min(50, parseInt(searchParams.get('pageSize') ?? '20'))

  const where: Parameters<typeof prisma.election.findMany>[0]['where'] = {}
  if (stateCode) where.stateCode = stateCode
  if (type) where.type = type as ElectionType
  if (upcoming) where.electionDate = { gte: new Date() }

  const [total, elections] = await Promise.all([
    prisma.election.count({ where }),
    prisma.election.findMany({
      where,
      include: {
        _count: { select: { races: true, ballotMeasures: true } },
      },
      orderBy: { electionDate: 'asc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ])

  const data = elections.map((e) => ({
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
  }))

  return Response.json({ data, total, page, pageSize, hasMore: page * pageSize < total })
}
