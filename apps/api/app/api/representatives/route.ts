import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { OFFICIAL_TYPE_LABELS } from '@civicduty/types'
import type { OfficialType } from '@civicduty/types'

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl
  const q = searchParams.get('q') ?? ''
  const officialType = searchParams.get('officialType')
  const stateCode = searchParams.get('stateCode')
  const repType = searchParams.get('repType')
  const page = Math.max(1, parseInt(searchParams.get('page') ?? '1'))
  const pageSize = Math.min(50, parseInt(searchParams.get('pageSize') ?? '20'))

  const where: Parameters<typeof prisma.representative.findMany>[0]['where'] = {}

  if (q) {
    where.OR = [
      { fullName: { contains: q, mode: 'insensitive' } },
      { firstName: { contains: q, mode: 'insensitive' } },
      { lastName: { contains: q, mode: 'insensitive' } },
    ]
  }
  if (officialType) where.officialType = officialType as OfficialType
  if (stateCode) where.stateCode = stateCode
  if (repType) where.repType = repType as 'VOTING' | 'NON_VOTING'

  const [total, reps] = await Promise.all([
    prisma.representative.count({ where }),
    prisma.representative.findMany({
      where,
      include: {
        terms: {
          orderBy: { startDate: 'desc' },
          take: 1,
          include: { office: true },
        },
      },
      orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ])

  const data = reps.map((r) => ({
    id: r.id,
    fullName: r.fullName,
    firstName: r.firstName,
    lastName: r.lastName,
    officialType: r.officialType,
    officialTypeLabel: OFFICIAL_TYPE_LABELS[r.officialType as OfficialType],
    repType: r.repType,
    party: r.party,
    stateCode: r.stateCode,
    imageUrl: r.imageUrl,
    websiteUrl: r.websiteUrl,
    currentOffice: r.terms[0]?.office.title ?? null,
    isCurrentlyServing: r.terms[0]?.endDate === null,
  }))

  return Response.json({ data, total, page, pageSize, hasMore: page * pageSize < total })
}
