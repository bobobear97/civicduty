import { useEffect, useState } from 'react'
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  Alert, ActivityIndicator,
} from 'react-native'
import { useLocalSearchParams, Link, router } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { commitments as commitmentApi, representatives } from '@/lib/api'
import { colors, spacing, radius, typography } from '@/lib/theme'
import type { ApiCommitment, ApiVote, ApiDecision, CommitmentStatus, AlignmentScore } from '@civicduty/types'

const STATUS_OPTIONS: { label: string; value: CommitmentStatus; color: string }[] = [
  { label: 'In Progress', value: 'IN_PROGRESS', color: colors.warning },
  { label: 'Kept', value: 'KEPT', color: colors.success },
  { label: 'Broken', value: 'BROKEN', color: colors.error },
  { label: 'Stalled', value: 'STALLED', color: colors.textSecondary },
  { label: 'N/A', value: 'NOT_APPLICABLE', color: colors.textDisabled },
]

export default function CommitmentDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const [commitment, setCommitment] = useState<ApiCommitment | null>(null)
  const [loading, setLoading] = useState(true)

  async function load() {
    const c = await commitmentApi.get(id)
    setCommitment(c)
    setLoading(false)
  }

  useEffect(() => { load() }, [id])

  async function handleStatusChange(status: CommitmentStatus) {
    try {
      const updated = await commitmentApi.updateStatus(id, status)
      setCommitment(updated)
    } catch (e) {
      Alert.alert('Error', (e as Error).message)
    }
  }

  if (loading) {
    return <View style={styles.center}><ActivityIndicator size="large" color={colors.primary} /></View>
  }
  if (!commitment) return null

  const currentStatus = STATUS_OPTIONS.find((s) => s.value === commitment.status)

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Commitment detail */}
      <View style={styles.card}>
        <Text style={styles.title}>{commitment.title}</Text>
        <Text style={styles.description}>{commitment.description}</Text>
        {commitment.sourceQuote && (
          <View style={styles.quoteBlock}>
            <Text style={styles.quoteText}>"{commitment.sourceQuote}"</Text>
          </View>
        )}
        {commitment.sourceUrl && (
          <Text style={styles.sourceUrl}>{commitment.sourceUrl}</Text>
        )}
        {commitment.statedAt && (
          <Text style={styles.statedAt}>
            Stated: {new Date(commitment.statedAt).toLocaleDateString()}
          </Text>
        )}
      </View>

      {/* Status picker */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Commitment Status</Text>
        <View style={styles.statusRow}>
          {STATUS_OPTIONS.map((s) => (
            <TouchableOpacity
              key={s.value}
              style={[
                styles.statusBtn,
                { borderColor: s.color },
                commitment.status === s.value && { backgroundColor: s.color },
              ]}
              onPress={() => handleStatusChange(s.value)}
            >
              <Text
                style={[
                  styles.statusBtnText,
                  { color: commitment.status === s.value ? colors.textInverse : s.color },
                ]}
              >
                {s.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Alignment scores */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Vote & Decision Alignment</Text>
        <View style={styles.alignmentRow}>
          {commitment.voteAlignmentRate != null && (
            <AlignmentStat label="Vote alignment" value={commitment.voteAlignmentRate} count={commitment.linkedVoteCount} />
          )}
          {commitment.decisionAlignmentRate != null && (
            <AlignmentStat label="Decision alignment" value={commitment.decisionAlignmentRate} count={commitment.linkedDecisionCount} />
          )}
          {commitment.voteAlignmentRate == null && commitment.decisionAlignmentRate == null && (
            <Text style={styles.noAlignment}>No votes or decisions linked yet.</Text>
          )}
        </View>
      </View>

      {/* Review votes / decisions */}
      <Link href={`/commitment/${id}/review`} asChild>
        <TouchableOpacity style={styles.reviewBtn}>
          <Ionicons name="list-outline" size={20} color={colors.textInverse} />
          <Text style={styles.reviewBtnText}>Review Votes & Decisions</Text>
          <Ionicons name="chevron-forward" size={16} color={colors.textInverse} />
        </TouchableOpacity>
      </Link>
    </ScrollView>
  )
}

function AlignmentStat({ label, value, count }: { label: string; value: number; count: number }) {
  const color = value >= 70 ? colors.success : value >= 40 ? colors.warning : colors.error
  return (
    <View style={styles.alignmentStat}>
      <Text style={[styles.alignmentValue, { color }]}>{value.toFixed(0)}%</Text>
      <Text style={styles.alignmentLabel}>{label}</Text>
      <Text style={styles.alignmentCount}>{count} linked</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, gap: spacing.md, paddingBottom: spacing.xxl },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  card: { backgroundColor: colors.surface, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
  title: { ...typography.h3, color: colors.textPrimary },
  description: { ...typography.body, color: colors.textSecondary, lineHeight: 22 },
  quoteBlock: {
    borderLeftWidth: 3,
    borderLeftColor: colors.primary,
    paddingLeft: spacing.md,
    marginVertical: spacing.xs,
  },
  quoteText: { ...typography.body, color: colors.textSecondary, fontStyle: 'italic' },
  sourceUrl: { ...typography.caption, color: colors.primary },
  statedAt: { ...typography.caption, color: colors.textSecondary },

  section: { backgroundColor: colors.surface, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
  sectionTitle: { ...typography.h4, color: colors.textPrimary },
  statusRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  statusBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    borderWidth: 1.5,
  },
  statusBtnText: { ...typography.label },

  alignmentRow: { flexDirection: 'row', gap: spacing.xl, justifyContent: 'center' },
  alignmentStat: { alignItems: 'center', gap: 4 },
  alignmentValue: { ...typography.h2 },
  alignmentLabel: { ...typography.bodySmall, color: colors.textSecondary },
  alignmentCount: { ...typography.caption, color: colors.textDisabled },
  noAlignment: { ...typography.body, color: colors.textSecondary, textAlign: 'center', paddingVertical: spacing.md },

  reviewBtn: {
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  reviewBtnText: { ...typography.h4, color: colors.textInverse, flex: 1, textAlign: 'center' },
})
