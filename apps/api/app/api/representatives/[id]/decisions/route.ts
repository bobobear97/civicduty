import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getUserFromRequest } from '@/lib/auth'

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await getUserFromRequest(req)
  if (!user) return Response.json({ message: 'Unauthorized' }, { status: 401 })

  const { searchParams } = req.nextUrl
  const page = Math.max(1, parseInt(searchParams.get('page') ?? '1'))
  const pageSize = Math.min(100, parseInt(searchParams.get('pageSize') ?? '25'))

  const where = { representativeId: params.id }

  const [total, decisions] = await Promise.all([
    prisma.decision.count({ where }),
    prisma.decision.findMany({
      where,
      include: {
        commitmentLinks: {
          where: { userId: user.sub },
          include: { commitment: { select: { id: true, title: true } } },
        },
      },
      orderBy: { date: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ])

  const data = decisions.map((d) => ({
    id: d.id,
    type: d.type,
    title: d.title,
    description: d.description,
    date: d.date.toISOString(),
    sourceUrl: d.sourceUrl,
    linkedCommitments: d.commitmentLinks.map((cl) => ({
      commitmentId: cl.commitmentId,
      title: cl.commitment.title,
      alignment: cl.alignment,
    })),
  }))

  return Response.json({ data, total, page, pageSize, hasMore: page * pageSize < total })
}
