import { useEffect, useState, useCallback } from 'react'
import {
  View, Text, ScrollView, SectionList, TouchableOpacity,
  StyleSheet, ActivityIndicator, RefreshControl,
} from 'react-native'
import { Link } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { elections, userBallot, ballotMeasures } from '@/lib/api'
import { colors, spacing, radius, typography } from '@/lib/theme'
import { ELECTION_TYPE_LABELS } from '@civicduty/types'
import type { ApiElection, ApiBallotMeasure, ApiRace, ApiUserBallot } from '@civicduty/types'

type Tab = 'upcoming' | 'ballot' | 'measures'

export default function ElectionsScreen() {
  const [activeTab, setActiveTab] = useState<Tab>('upcoming')
  const [ballot, setBallot] = useState<ApiUserBallot | null>(null)
  const [allElections, setAllElections] = useState<ApiElection[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const load = useCallback(async () => {
    try {
      const [ballotData, electionData] = await Promise.all([
        userBallot.get(),
        elections.list({ pageSize: 30 }),
      ])
      setBallot(ballotData)
      setAllElections(electionData.data)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => { load() }, [load])
  const onRefresh = useCallback(() => { setRefreshing(true); load() }, [load])

  if (loading) {
    return <View style={styles.center}><ActivityIndicator size="large" color={colors.primary} /></View>
  }

  return (
    <View style={styles.container}>
      {/* Tab bar */}
      <View style={styles.tabBar}>
        {(['upcoming', 'ballot', 'measures'] as Tab[]).map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[styles.tab, activeTab === tab && styles.tabActive]}
            onPress={() => setActiveTab(tab)}
          >
            <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>
              {tab === 'upcoming' ? 'Calendar' : tab === 'ballot' ? 'Your Races' : 'Measures'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {activeTab === 'upcoming' && (
        <ScrollView
          contentContainerStyle={styles.content}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        >
          <Text style={styles.hint}>All upcoming elections you may be eligible to vote in.</Text>
          {allElections.length === 0 ? (
            <EmptyState message="No upcoming elections found. Add your location in Profile to see your elections." />
          ) : (
            allElections.map((e) => <ElectionCard key={e.id} election={e} />)
          )}
        </ScrollView>
      )}

      {activeTab === 'ballot' && (
        <ScrollView
          contentContainerStyle={styles.content}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        >
          {!ballot || ballot.races.length === 0 ? (
            <EmptyState message="Set your location in Profile to see races on your ballot." />
          ) : (
            groupRacesByElection(ballot.races, ballot.elections).map((group) => (
              <View key={group.electionId}>
                <Text style={styles.groupHeader}>{group.electionName}</Text>
                {group.races.map((r) => <RaceCard key={r.id} race={r} />)}
              </View>
            ))
          )}
        </ScrollView>
      )}

      {activeTab === 'measures' && (
        <ScrollView
          contentContainerStyle={styles.content}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        >
          {!ballot || ballot.measures.length === 0 ? (
            <EmptyState message="No ballot measures found for your location." />
          ) : (
            ballot.measures.map((m) => (
              <BallotMeasureCard
                key={m.id}
                measure={m}
                onStanceChange={load}
              />
            ))
          )}
        </ScrollView>
      )}
    </View>
  )
}

// ── Sub-components ──

function ElectionCard({ election }: { election: ApiElection }) {
  const daysUntil = Math.ceil(
    (new Date(election.electionDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
  )

  return (
    <Link href={`/election/${election.id}`} asChild>
      <TouchableOpacity style={styles.card}>
        <View style={styles.cardTop}>
          <View style={styles.electionTypeChip}>
            <Text style={styles.electionTypeText}>
              {ELECTION_TYPE_LABELS[election.type] ?? election.type}
            </Text>
          </View>
          <Text style={styles.countdown}>
            {daysUntil > 0 ? `${daysUntil}d away` : daysUntil === 0 ? 'TODAY' : 'Past'}
          </Text>
        </View>
        <Text style={styles.cardTitle}>{election.name}</Text>
        <Text style={styles.cardDate}>
          {new Date(election.electionDate).toLocaleDateString('en-US', {
            weekday: 'long', month: 'long', day: 'numeric', year: 'numeric',
          })}
        </Text>
        {election.registrationDeadline && (
          <View style={styles.cardRow}>
            <Ionicons name="alert-circle-outline" size={14} color={colors.warning} />
            <Text style={styles.cardRowText}>
              Register by{' '}
              {new Date(election.registrationDeadline).toLocaleDateString()}
            </Text>
          </View>
        )}
        <View style={styles.cardFooter}>
          <Text style={styles.cardMeta}>{election.raceCount} races</Text>
          {election.measureCount > 0 && (
            <Text style={styles.cardMeta}> · {election.measureCount} measures</Text>
          )}
        </View>
      </TouchableOpacity>
    </Link>
  )
}

function RaceCard({ race }: { race: ApiRace }) {
  return (
    <Link href={`/race/${race.id}`} asChild>
      <TouchableOpacity style={styles.raceCard}>
        <Text style={styles.raceOffice}>{race.officeTitle}</Text>
        <View style={styles.candidateList}>
          {race.candidacies.map((c) => (
            <View key={c.id} style={styles.candidateRow}>
              <View style={[styles.partyDot, { backgroundColor: partyColor(c.party) }]} />
              <Text style={styles.candidateName}>
                {c.name}
                {c.isIncumbent ? ' (I)' : ''}
              </Text>
              <Text style={styles.candidateParty}>{c.party}</Text>
            </View>
          ))}
        </View>
        <Ionicons name="chevron-forward" size={14} color={colors.textSecondary} style={styles.chevron} />
      </TouchableOpacity>
    </Link>
  )
}

function BallotMeasureCard({
  measure,
  onStanceChange,
}: {
  measure: ApiBallotMeasure
  onStanceChange: () => void
}) {
  const [updating, setUpdating] = useState(false)
  const api = require('@/lib/api').ballotMeasures

  async function setStance(stance: 'YES' | 'NO' | 'UNDECIDED') {
    setUpdating(true)
    try {
      await api.setStance(measure.id, stance)
      onStanceChange()
    } finally {
      setUpdating(false)
    }
  }

  return (
    <Link href={`/ballot-measure/${measure.id}`} asChild>
      <TouchableOpacity style={styles.measureCard}>
        <View style={styles.measureHeader}>
          <Text style={styles.measureId}>{measure.identifier}</Text>
          <Text style={styles.measureType}>{measure.type}</Text>
        </View>
        <Text style={styles.measureTitle}>{measure.title}</Text>
        <Text style={styles.measureSummary} numberOfLines={3}>{measure.summary}</Text>
        <View style={styles.stanceRow}>
          {(['YES', 'NO', 'UNDECIDED'] as const).map((s) => (
            <TouchableOpacity
              key={s}
              style={[
                styles.stanceBtn,
                measure.userStance === s && styles.stanceBtnActive,
                s === 'YES' && { borderColor: colors.success },
                s === 'NO' && { borderColor: colors.error },
                s === 'UNDECIDED' && { borderColor: colors.warning },
                measure.userStance === s && s === 'YES' && { backgroundColor: colors.success },
                measure.userStance === s && s === 'NO' && { backgroundColor: colors.error },
                measure.userStance === s && s === 'UNDECIDED' && { backgroundColor: colors.warning },
              ]}
              onPress={(e) => { e.stopPropagation?.(); setStance(s) }}
              disabled={updating}
            >
              <Text style={[
                styles.stanceBtnText,
                measure.userStance === s && styles.stanceBtnTextActive,
              ]}>
                {s === 'UNDECIDED' ? '?' : s}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </TouchableOpacity>
    </Link>
  )
}

function EmptyState({ message }: { message: string }) {
  return (
    <View style={styles.emptyState}>
      <Ionicons name="calendar-outline" size={40} color={colors.textDisabled} />
      <Text style={styles.emptyText}>{message}</Text>
    </View>
  )
}

// ── Helpers ──

function partyColor(party: string): string {
  const map: Record<string, string> = {
    DEMOCRAT: colors.democrat,
    REPUBLICAN: colors.republican,
    INDEPENDENT: colors.independent,
  }
  return map[party] ?? colors.nonpartisan
}

function groupRacesByElection(races: ApiRace[], electionList: ApiElection[]) {
  const map = new Map<string, ApiRace[]>()
  for (const r of races) {
    if (!map.has(r.electionId)) map.set(r.electionId, [])
    map.get(r.electionId)!.push(r)
  }
  return Array.from(map.entries()).map(([electionId, raceList]) => ({
    electionId,
    electionName: electionList.find((e) => e.id === electionId)?.name ?? 'Election',
    races: raceList,
  }))
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  content: { padding: spacing.md, gap: spacing.sm, paddingBottom: spacing.xxl },
  hint: { ...typography.bodySmall, color: colors.textSecondary, marginBottom: spacing.sm },

  tabBar: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  tab: {
    flex: 1,
    paddingVertical: spacing.md,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabActive: { borderBottomColor: colors.primary },
  tabText: { ...typography.label, color: colors.textSecondary },
  tabTextActive: { color: colors.primary },

  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
    elevation: 1,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.xs },
  electionTypeChip: {
    backgroundColor: colors.primaryLight,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.full,
  },
  electionTypeText: { ...typography.caption, color: colors.textInverse, fontWeight: '700' },
  countdown: { ...typography.caption, color: colors.textSecondary, fontWeight: '600' },
  cardTitle: { ...typography.h4, color: colors.textPrimary, marginBottom: 4 },
  cardDate: { ...typography.body, color: colors.textSecondary, marginBottom: spacing.xs },
  cardRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 4 },
  cardRowText: { ...typography.bodySmall, color: colors.warning },
  cardFooter: { flexDirection: 'row', marginTop: spacing.xs },
  cardMeta: { ...typography.caption, color: colors.textSecondary },

  groupHeader: { ...typography.h4, color: colors.primary, marginTop: spacing.md, marginBottom: spacing.xs },

  raceCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.xs,
  },
  raceOffice: { ...typography.h4, color: colors.textPrimary, marginBottom: spacing.xs },
  candidateList: { gap: 6 },
  candidateRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  partyDot: { width: 8, height: 8, borderRadius: 4 },
  candidateName: { ...typography.body, color: colors.textPrimary, flex: 1 },
  candidateParty: { ...typography.caption, color: colors.textSecondary },
  chevron: { position: 'absolute', right: spacing.md, top: '50%' },

  measureCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  measureHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.xs },
  measureId: { ...typography.label, color: colors.primary },
  measureType: { ...typography.caption, color: colors.textSecondary },
  measureTitle: { ...typography.h4, color: colors.textPrimary, marginBottom: 6 },
  measureSummary: { ...typography.bodySmall, color: colors.textSecondary, marginBottom: spacing.md },
  stanceRow: { flexDirection: 'row', gap: spacing.sm },
  stanceBtn: {
    flex: 1,
    paddingVertical: spacing.sm,
    borderRadius: radius.sm,
    borderWidth: 1.5,
    alignItems: 'center',
  },
  stanceBtnActive: {},
  stanceBtnText: { ...typography.label, color: colors.textSecondary },
  stanceBtnTextActive: { color: colors.textInverse },

  emptyState: { alignItems: 'center', paddingVertical: spacing.xxl, gap: spacing.md },
  emptyText: { ...typography.body, color: colors.textSecondary, textAlign: 'center' },
})
