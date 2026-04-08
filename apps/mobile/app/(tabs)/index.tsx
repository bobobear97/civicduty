import { useEffect, useState, useCallback } from 'react'
import {
  View, Text, ScrollView, RefreshControl,
  TouchableOpacity, StyleSheet, ActivityIndicator,
} from 'react-native'
import { Link } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { userBallot, representatives } from '@/lib/api'
import { useAuthStore } from '@/lib/store'
import { colors, spacing, radius, typography } from '@/lib/theme'
import { PARTY_COLORS, ELECTION_TYPE_LABELS } from '@civicduty/types'
import type { ApiUserBallot, ApiRepresentative, ApiUserScore } from '@civicduty/types'

export default function DashboardScreen() {
  const user = useAuthStore((s) => s.user)
  const [ballot, setBallot] = useState<ApiUserBallot | null>(null)
  const [followedReps, setFollowedReps] = useState<Array<ApiRepresentative & { score?: ApiUserScore }>>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const load = useCallback(async () => {
    try {
      const [ballotData, repsData] = await Promise.all([
        userBallot.get(),
        representatives.search({ pageSize: 20 }),
      ])
      setBallot(ballotData)
      setFollowedReps(repsData.data)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const onRefresh = useCallback(() => {
    setRefreshing(true)
    load()
  }, [load])

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    )
  }

  const nextElection = ballot?.elections[0]
  const upcomingVotes = ballot?.upcomingVotes.slice(0, 5) ?? []
  const activeMeasures = ballot?.measures.filter((m) => m.result === 'PENDING').slice(0, 3) ?? []

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
    >
      {/* Welcome */}
      <Text style={styles.greeting}>
        Hello{user?.displayName ? `, ${user.displayName}` : ''}
      </Text>

      {/* Next Election countdown */}
      {nextElection && (
        <Link href={`/election/${nextElection.id}`} asChild>
          <TouchableOpacity style={styles.electionBanner}>
            <View>
              <Text style={styles.electionBannerLabel}>NEXT ELECTION</Text>
              <Text style={styles.electionBannerTitle}>{nextElection.name}</Text>
              <Text style={styles.electionBannerDate}>
                {new Date(nextElection.electionDate).toLocaleDateString('en-US', {
                  weekday: 'long', month: 'long', day: 'numeric', year: 'numeric',
                })}
              </Text>
              {nextElection.registrationDeadline && (
                <Text style={styles.electionBannerSub}>
                  Registration deadline:{' '}
                  {new Date(nextElection.registrationDeadline).toLocaleDateString()}
                </Text>
              )}
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.textInverse} />
          </TouchableOpacity>
        </Link>
      )}

      {/* Your Representatives */}
      <SectionHeader title="Your Representatives" href="/explore" />
      {followedReps.length === 0 ? (
        <EmptyState
          icon="people-outline"
          message="Search for your representatives in the Explore tab to start tracking them."
        />
      ) : (
        followedReps.map((rep) => (
          <Link key={rep.id} href={`/representative/${rep.id}`} asChild>
            <TouchableOpacity style={styles.repCard}>
              <View style={[styles.partyBar, { backgroundColor: PARTY_COLORS[rep.party] }]} />
              <View style={styles.repCardBody}>
                <Text style={styles.repName}>{rep.fullName}</Text>
                <Text style={styles.repOffice}>{rep.currentOffice ?? rep.officialTypeLabel}</Text>
                {rep.score?.compositeScore != null && (
                  <ScoreBar score={rep.score.compositeScore} />
                )}
              </View>
              <Ionicons name="chevron-forward" size={16} color={colors.textSecondary} />
            </TouchableOpacity>
          </Link>
        ))
      )}

      {/* Upcoming Floor Votes */}
      {upcomingVotes.length > 0 && (
        <>
          <SectionHeader title="Upcoming Floor Votes" />
          {upcomingVotes.map((v) => (
            <View key={v.id} style={styles.voteCard}>
              <View style={styles.voteCardLeft}>
                <Text style={styles.voteMotion} numberOfLines={2}>{v.motionText}</Text>
                {v.billNumber && <Text style={styles.voteBill}>{v.billNumber}</Text>}
              </View>
              <View style={styles.voteCardRight}>
                <Text style={styles.voteChamber}>{v.chamber}</Text>
                <Text style={styles.voteDate}>
                  {new Date(v.scheduledDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                </Text>
              </View>
            </View>
          ))}
        </>
      )}

      {/* Active Ballot Measures */}
      {activeMeasures.length > 0 && (
        <>
          <SectionHeader title="Active Ballot Measures" href="/elections" />
          {activeMeasures.map((m) => (
            <Link key={m.id} href={`/ballot-measure/${m.id}`} asChild>
              <TouchableOpacity style={styles.measureCard}>
                <View style={styles.measureLeft}>
                  <Text style={styles.measureId}>{m.identifier}</Text>
                  <Text style={styles.measureTitle} numberOfLines={2}>{m.title}</Text>
                </View>
                <StanceChip stance={m.userStance} />
              </TouchableOpacity>
            </Link>
          ))}
        </>
      )}
    </ScrollView>
  )
}

// ── Sub-components ──

function SectionHeader({ title, href }: { title: string; href?: string }) {
  const inner = (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {href && <Text style={styles.sectionSeeAll}>See all</Text>}
    </View>
  )
  if (href) {
    return (
      <Link href={href as `/${string}`} asChild>
        <TouchableOpacity>{inner}</TouchableOpacity>
      </Link>
    )
  }
  return inner
}

function ScoreBar({ score }: { score: number }) {
  const color = score >= 70 ? colors.success : score >= 40 ? colors.warning : colors.error
  return (
    <View style={styles.scoreRow}>
      <View style={styles.scoreBarBg}>
        <View style={[styles.scoreBarFill, { width: `${score}%`, backgroundColor: color }]} />
      </View>
      <Text style={[styles.scoreLabel, { color }]}>{Math.round(score)}%</Text>
    </View>
  )
}

function StanceChip({ stance }: { stance: string | null }) {
  const config = {
    YES: { label: 'Yes', bg: colors.success },
    NO: { label: 'No', bg: colors.error },
    UNDECIDED: { label: 'Undecided', bg: colors.warning },
    null: { label: 'No stance', bg: colors.border },
  }[stance ?? 'null'] ?? { label: 'No stance', bg: colors.border }

  return (
    <View style={[styles.stanceChip, { backgroundColor: config.bg }]}>
      <Text style={styles.stanceChipText}>{config.label}</Text>
    </View>
  )
}

function EmptyState({ icon, message }: { icon: string; message: string }) {
  return (
    <View style={styles.emptyState}>
      <Ionicons name={icon as 'people-outline'} size={32} color={colors.textDisabled} />
      <Text style={styles.emptyStateText}>{message}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, gap: spacing.sm, paddingBottom: spacing.xxl },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  greeting: { ...typography.h2, color: colors.textPrimary, marginBottom: spacing.sm },

  electionBanner: {
    backgroundColor: colors.primary,
    borderRadius: radius.lg,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  electionBannerLabel: { ...typography.label, color: 'rgba(255,255,255,0.6)', marginBottom: 4 },
  electionBannerTitle: { ...typography.h4, color: colors.textInverse, marginBottom: 4 },
  electionBannerDate: { ...typography.body, color: 'rgba(255,255,255,0.9)' },
  electionBannerSub: { ...typography.bodySmall, color: 'rgba(255,255,255,0.65)', marginTop: 4 },

  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },
  sectionTitle: { ...typography.h4, color: colors.textPrimary },
  sectionSeeAll: { ...typography.bodySmall, color: colors.primary },

  repCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
    marginBottom: spacing.xs,
    elevation: 1,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
  },
  partyBar: { width: 4, alignSelf: 'stretch' },
  repCardBody: { flex: 1, padding: spacing.md },
  repName: { ...typography.h4, color: colors.textPrimary },
  repOffice: { ...typography.bodySmall, color: colors.textSecondary, marginTop: 2 },
  scoreRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginTop: spacing.xs },
  scoreBarBg: { flex: 1, height: 4, backgroundColor: colors.divider, borderRadius: 2, overflow: 'hidden' },
  scoreBarFill: { height: 4, borderRadius: 2 },
  scoreLabel: { ...typography.caption, fontWeight: '700', minWidth: 32, textAlign: 'right' },

  voteCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  voteCardLeft: { flex: 1, marginRight: spacing.md },
  voteCardRight: { alignItems: 'flex-end' },
  voteMotion: { ...typography.body, color: colors.textPrimary },
  voteBill: { ...typography.caption, color: colors.textSecondary, marginTop: 4 },
  voteChamber: { ...typography.label, color: colors.primary },
  voteDate: { ...typography.caption, color: colors.textSecondary, marginTop: 4 },

  measureCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  measureLeft: { flex: 1, marginRight: spacing.md },
  measureId: { ...typography.label, color: colors.primary, marginBottom: 4 },
  measureTitle: { ...typography.body, color: colors.textPrimary },
  stanceChip: { paddingHorizontal: spacing.sm, paddingVertical: 4, borderRadius: radius.full },
  stanceChipText: { ...typography.caption, color: colors.textInverse, fontWeight: '700' },

  emptyState: { alignItems: 'center', padding: spacing.xl, gap: spacing.sm },
  emptyStateText: { ...typography.body, color: colors.textSecondary, textAlign: 'center' },
})
