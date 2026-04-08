import { NextRequest } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { getUserFromRequest } from '@/lib/auth'

const schema = z.object({
  stance: z.enum(['YES', 'NO', 'UNDECIDED']),
  notes: z.string().optional(),
})

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await getUserFromRequest(req)
  if (!user) return Response.json({ message: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const parsed = schema.safeParse(body)
  if (!parsed.success) {
    return Response.json({ message: parsed.error.errors[0].message }, { status: 400 })
  }

  await prisma.userBallotMeasureStance.upsert({
    where: { userId_ballotMeasureId: { userId: user.sub, ballotMeasureId: params.id } },
    create: { userId: user.sub, ballotMeasureId: params.id, ...parsed.data },
    update: parsed.data,
  })

  return Response.json({ stance: parsed.data.stance })
}
