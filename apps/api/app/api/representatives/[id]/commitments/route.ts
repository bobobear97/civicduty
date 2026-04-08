import { NextRequest } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { getUserFromRequest } from '@/lib/auth'

const createSchema = z.object({
  title: z.string().min(1),
  description: z.string().min(1),
  sourceUrl: z.string().url().optional(),
  sourceQuote: z.string().optional(),
  statedAt: z.string().datetime().optional(),
})

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await getUserFromRequest(req)
  if (!user) return Response.json({ message: 'Unauthorized' }, { status: 401 })

  const commitments = await prisma.commitment.findMany({
    where: { representativeId: params.id },
    include: {
      voteLinks: { where: { userId: user.sub } },
      decisionLinks: { where: { userId: user.sub } },
    },
    orderBy: { createdAt: 'desc' },
  })

  const data = commitments.map((c) => {
    const supportingVotes = c.voteLinks.filter((v) => v.alignment === 'SUPPORTS').length
    const contradictingVotes = c.voteLinks.filter((v) => v.alignment === 'CONTRADICTS').length
    const supportingDecisions = c.decisionLinks.filter((d) => d.alignment === 'SUPPORTS').length
    const contradictingDecisions = c.decisionLinks.filter((d) => d.alignment === 'CONTRADICTS').length

    const totalVoteLinked = supportingVotes + contradictingVotes
    const totalDecisionLinked = supportingDecisions + contradictingDecisions

    return {
      id: c.id,
      title: c.title,
      description: c.description,
      sourceUrl: c.sourceUrl,
      sourceQuote: c.sourceQuote,
      statedAt: c.statedAt?.toISOString() ?? null,
      status: c.status,
      addedByUserId: c.addedByUserId,
      linkedVoteCount: c.voteLinks.length,
      linkedDecisionCount: c.decisionLinks.length,
      voteAlignmentRate: totalVoteLinked > 0 ? (supportingVotes / totalVoteLinked) * 100 : null,
      decisionAlignmentRate:
        totalDecisionLinked > 0 ? (supportingDecisions / totalDecisionLinked) * 100 : null,
    }
  })

  return Response.json(data)
}

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await getUserFromRequest(req)
  if (!user) return Response.json({ message: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const parsed = createSchema.safeParse(body)
  if (!parsed.success) {
    return Response.json({ message: parsed.error.errors[0].message }, { status: 400 })
  }

  // Verify rep exists
  const rep = await prisma.representative.findUnique({ where: { id: params.id } })
  if (!rep) return Response.json({ message: 'Representative not found' }, { status: 404 })

  const commitment = await prisma.commitment.create({
    data: {
      representativeId: params.id,
      addedByUserId: user.sub,
      ...parsed.data,
      statedAt: parsed.data.statedAt ? new Date(parsed.data.statedAt) : undefined,
    },
  })

  return Response.json({
    id: commitment.id,
    title: commitment.title,
    description: commitment.description,
    sourceUrl: commitment.sourceUrl,
    sourceQuote: commitment.sourceQuote,
    statedAt: commitment.statedAt?.toISOString() ?? null,
    status: commitment.status,
    addedByUserId: commitment.addedByUserId,
    linkedVoteCount: 0,
    linkedDecisionCount: 0,
    voteAlignmentRate: null,
    decisionAlignmentRate: null,
  }, { status: 201 })
}
