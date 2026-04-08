import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { OFFICIAL_TYPE_LABELS } from '@civicduty/types'
import type { OfficialType } from '@civicduty/types'

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const rep = await prisma.representative.findUnique({
    where: { id: params.id },
    include: {
      terms: {
        orderBy: { startDate: 'desc' },
        include: { office: true },
      },
    },
  })

  if (!rep) return Response.json({ message: 'Not found' }, { status: 404 })

  return Response.json({
    id: rep.id,
    fullName: rep.fullName,
    firstName: rep.firstName,
    lastName: rep.lastName,
    officialType: rep.officialType,
    officialTypeLabel: OFFICIAL_TYPE_LABELS[rep.officialType as OfficialType],
    repType: rep.repType,
    party: rep.party,
    stateCode: rep.stateCode,
    imageUrl: rep.imageUrl,
    websiteUrl: rep.websiteUrl,
    email: rep.email,
    phone: rep.phone,
    ballotpediaUrl: rep.ballotpediaUrl,
    currentOffice: rep.terms[0]?.office.title ?? null,
    isCurrentlyServing: rep.terms[0]?.endDate === null,
    terms: rep.terms.map((t) => ({
      officeTitle: t.office.title,
      startDate: t.startDate.toISOString(),
      endDate: t.endDate?.toISOString() ?? null,
      party: t.party,
    })),
  })
}
