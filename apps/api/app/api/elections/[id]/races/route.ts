import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { OFFICIAL_TYPE_LABELS } from '@civicduty/types'
import type { OfficialType } from '@civicduty/types'

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const races = await prisma.race.findMany({
    where: { electionId: params.id },
    include: {
      office: true,
      candidacies: {
        where: { withdrawnAt: null },
        orderBy: [{ isIncumbent: 'desc' }, { name: 'asc' }],
      },
    },
    orderBy: { office: { officialType: 'asc' } },
  })

  const data = races.map((r) => ({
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
  }))

  return Response.json(data)
}
