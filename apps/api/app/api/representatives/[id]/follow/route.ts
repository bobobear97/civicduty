import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getUserFromRequest } from '@/lib/auth'

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await getUserFromRequest(req)
  if (!user) return Response.json({ message: 'Unauthorized' }, { status: 401 })

  const existing = await prisma.follow.findUnique({
    where: { userId_representativeId: { userId: user.sub, representativeId: params.id } },
  })

  if (existing) {
    await prisma.follow.delete({ where: { id: existing.id } })
    return Response.json({ following: false })
  }

  await prisma.follow.create({
    data: { userId: user.sub, representativeId: params.id },
  })
  return Response.json({ following: true })
}
