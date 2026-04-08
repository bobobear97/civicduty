import { useEffect, useState } from 'react'
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet,
  Modal, TextInput, Alert, ActivityIndicator,
} from 'react-native'
import { useLocalSearchParams, Link } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { representatives } from '@/lib/api'
import { colors, spacing, radius, typography } from '@/lib/theme'
import type { ApiCommitment, CommitmentStatus } from '@civicduty/types'

const STATUS_COLORS: Record<CommitmentStatus, string> = {
  KEPT: colors.success,
  BROKEN: colors.error,
  IN_PROGRESS: colors.warning,
  STALLED: colors.textSecondary,
  NOT_APPLICABLE: colors.textDisabled,
}

const STATUS_LABELS: Record<CommitmentStatus, string> = {
  KEPT: 'Kept',
  BROKEN: 'Broken',
  IN_PROGRESS: 'In Progress',
  STALLED: 'Stalled',
  NOT_APPLICABLE: 'N/A',
}

export default function CommitmentsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const [commitments, setCommitments] = useState<ApiCommitment[]>([])
  const [loading, setLoading] = useState(true)
  const [showAdd, setShowAdd] = useState(false)

  async function load() {
    const data = await representatives.commitments(id)
    setCommitments(data)
    setLoading(false)
  }

  useEffect(() => { load() }, [id])

  return (
    <View style={styles.container}>
      <FlatList
        data={commitments}
        keyExtractor={(c) => c.id}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={styles.headerText}>
              Track campaign promises and public commitments.
              Tap a commitment to link votes and mark it kept or broken.
            </Text>
          </View>
        }
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator color={colors.primary} style={{ marginTop: spacing.xl }} />
          ) : (
            <View style={styles.empty}>
              <Ionicons name="ribbon-outline" size={40} color={colors.textDisabled} />
              <Text style={styles.emptyText}>No commitments tracked yet. Add one below.</Text>
            </View>
          )
        }
        renderItem={({ item }) => <CommitmentCard commitment={item} repId={id} />}
      />

      {/* Add button */}
      <TouchableOpacity style={styles.fab} onPress={() => setShowAdd(true)}>
        <Ionicons name="add" size={28} color={colors.textInverse} />
      </TouchableOpacity>

      {/* Add modal */}
      <AddCommitmentModal
        visible={showAdd}
        repId={id}
        onClose={() => setShowAdd(false)}
        onAdded={() => { setShowAdd(false); load() }}
      />
    </View>
  )
}

function CommitmentCard({ commitment: c, repId }: { commitment: ApiCommitment; repId: string }) {
  const statusColor = STATUS_COLORS[c.status]
  const linkedTotal = c.linkedVoteCount + c.linkedDecisionCount

  return (
    <Link href={`/commitment/${c.id}`} asChild>
      <TouchableOpacity style={styles.card}>
        <View style={[styles.statusBar, { backgroundColor: statusColor }]} />
        <View style={styles.cardBody}>
          <View style={styles.cardTop}>
            <Text style={styles.cardTitle} numberOfLines={2}>{c.title}</Text>
            <View style={[styles.statusChip, { backgroundColor: statusColor + '22' }]}>
              <Text style={[styles.statusText, { color: statusColor }]}>
                {STATUS_LABELS[c.status]}
              </Text>
            </View>
          </View>
          <Text style={styles.cardDesc} numberOfLines={2}>{c.description}</Text>
          <View style={styles.cardFooter}>
            {c.voteAlignmentRate != null && (
              <Text style={styles.alignment}>
                {c.voteAlignmentRate.toFixed(0)}% votes align
              </Text>
            )}
            {linkedTotal > 0 && (
              <Text style={styles.linked}>{linkedTotal} linked</Text>
            )}
            <Ionicons name="chevron-forward" size={14} color={colors.textSecondary} />
          </View>
        </View>
      </TouchableOpacity>
    </Link>
  )
}

function AddCommitmentModal({
  visible,
  repId,
  onClose,
  onAdded,
}: {
  visible: boolean
  repId: string
  onClose: () => void
  onAdded: () => void
}) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [sourceUrl, setSourceUrl] = useState('')
  const [sourceQuote, setSourceQuote] = useState('')
  const [saving, setSaving] = useState(false)

  async function handleSave() {
    if (!title.trim() || !description.trim()) {
      Alert.alert('Missing fields', 'Title and description are required.')
      return
    }
    setSaving(true)
    try {
      await representatives.addCommitment(repId, {
        title: title.trim(),
        description: description.trim(),
        sourceUrl: sourceUrl.trim() || undefined,
        sourceQuote: sourceQuote.trim() || undefined,
      })
      setTitle(''); setDescription(''); setSourceUrl(''); setSourceQuote('')
      onAdded()
    } catch (e) {
      Alert.alert('Error', (e as Error).message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <View style={styles.modal}>
        <View style={styles.modalHeader}>
          <TouchableOpacity onPress={onClose}>
            <Text style={styles.modalCancel}>Cancel</Text>
          </TouchableOpacity>
          <Text style={styles.modalTitle}>Add Commitment</Text>
          <TouchableOpacity onPress={handleSave} disabled={saving}>
            <Text style={[styles.modalSave, saving && { opacity: 0.5 }]}>
              {saving ? 'Saving…' : 'Save'}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.modalBody}>
          <ModalField label="Title *" value={title} onChangeText={setTitle} placeholder="e.g. 'Will not raise income taxes'" />
          <ModalField
            label="Description *"
            value={description}
            onChangeText={setDescription}
            placeholder="Full text of the commitment or promise"
            multiline
            lines={4}
          />
          <ModalField label="Source URL" value={sourceUrl} onChangeText={setSourceUrl} placeholder="https://…" keyboardType="url" />
          <ModalField
            label="Source Quote"
            value={sourceQuote}
            onChangeText={setSourceQuote}
            placeholder="Exact quote from the source"
            multiline
            lines={3}
          />
        </View>
      </View>
    </Modal>
  )
}

function ModalField({
  label, value, onChangeText, placeholder, multiline, lines, keyboardType,
}: {
  label: string; value: string; onChangeText: (v: string) => void
  placeholder?: string; multiline?: boolean; lines?: number; keyboardType?: 'url' | 'default'
}) {
  return (
    <View style={styles.modalField}>
      <Text style={styles.modalFieldLabel}>{label}</Text>
      <TextInput
        style={[styles.modalFieldInput, multiline && { height: (lines ?? 3) * 22, textAlignVertical: 'top' }]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textDisabled}
        multiline={multiline}
        keyboardType={keyboardType}
        autoCapitalize="none"
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  list: { padding: spacing.md, gap: spacing.sm, paddingBottom: 100 },
  header: { marginBottom: spacing.sm },
  headerText: { ...typography.bodySmall, color: colors.textSecondary },
  empty: { alignItems: 'center', paddingVertical: spacing.xxl, gap: spacing.md },
  emptyText: { ...typography.body, color: colors.textSecondary, textAlign: 'center' },

  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    flexDirection: 'row',
    overflow: 'hidden',
    elevation: 1,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
  },
  statusBar: { width: 4 },
  cardBody: { flex: 1, padding: spacing.md },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 },
  cardTitle: { ...typography.h4, color: colors.textPrimary, flex: 1, marginRight: spacing.sm },
  statusChip: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: radius.full },
  statusText: { ...typography.caption, fontWeight: '700' },
  cardDesc: { ...typography.bodySmall, color: colors.textSecondary, marginBottom: spacing.xs },
  cardFooter: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  alignment: { ...typography.caption, color: colors.primary, flex: 1 },
  linked: { ...typography.caption, color: colors.textSecondary },

  fab: {
    position: 'absolute',
    bottom: spacing.xl,
    right: spacing.xl,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },

  modal: { flex: 1, backgroundColor: colors.background },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  modalCancel: { ...typography.body, color: colors.textSecondary },
  modalTitle: { ...typography.h4, color: colors.textPrimary },
  modalSave: { ...typography.body, color: colors.primary, fontWeight: '700' },
  modalBody: { padding: spacing.md, gap: spacing.md },
  modalField: { gap: 4 },
  modalFieldLabel: { ...typography.label, color: colors.textSecondary },
  modalFieldInput: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    ...typography.body,
    color: colors.textPrimary,
  },
})
