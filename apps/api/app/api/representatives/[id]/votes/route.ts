import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAuth } from '@/lib/auth'
import type { AuthTokenPayload } from '@civicduty/types'

export const GET = requireAuth(async (req: NextRequest, user: AuthTokenPayload, { params }: { params: { id: string } }) => {
  const { searchParams } = req.nextUrl
  const page = Math.max(1, parseInt(searchParams.get('page') ?? '1'))
  const pageSize = Math.min(100, parseInt(searchParams.get('pageSize') ?? '25'))
  const from = searchParams.get('from')

  const where: Parameters<typeof prisma.repVote.findMany>[0]['where'] = {
    representativeId: params.id,
  }
  if (from) {
    where.vote = { date: { gte: new Date(from) } }
  }

  const [total, repVotes] = await Promise.all([
    prisma.repVote.count({ where }),
    prisma.repVote.findMany({
      where,
      include: {
        vote: { include: { bill: true } },
        commitmentLinks: {
          where: { userId: user.sub },
          include: { commitment: { select: { id: true, title: true } } },
        },
      },
      orderBy: { vote: { date: 'desc' } },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ])

  const data = repVotes.map((rv) => ({
    id: rv.vote.id,
    repVoteId: rv.id,
    billNumber: rv.vote.bill?.number ?? null,
    billTitle: rv.vote.bill?.title ?? null,
    question: rv.vote.question,
    description: rv.vote.description,
    date: rv.vote.date.toISOString(),
    result: rv.vote.result,
    position: rv.position,
    chamber: rv.vote.chamber,
    stateCode: rv.vote.stateCode,
    yeas: rv.vote.yeas,
    nays: rv.vote.nays,
    linkedCommitments: rv.commitmentLinks.map((cl) => ({
      commitmentId: cl.commitmentId,
      title: cl.commitment.title,
      alignment: cl.alignment,
    })),
  }))

  return Response.json({ data, total, page, pageSize, hasMore: page * pageSize < total })
})

// Workaround: Next.js dynamic route handlers need params passed differently
// The requireAuth wrapper needs to forward params — override the export:
export const runtime = 'nodejs'
