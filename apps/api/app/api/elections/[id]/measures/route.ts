import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getUserFromRequest } from '@/lib/auth'

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await getUserFromRequest(req)

  const measures = await prisma.ballotMeasure.findMany({
    where: { electionId: params.id },
    include: user
      ? {
          userStances: {
            where: { userId: user.sub },
            select: { stance: true },
          },
        }
      : undefined,
    orderBy: { identifier: 'asc' },
  })

  const data = measures.map((m) => ({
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
    userStance: (m as typeof m & { userStances?: { stance: string }[] }).userStances?.[0]?.stance ?? null,
  }))

  return Response.json(data)
}
