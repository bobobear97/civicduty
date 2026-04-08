import { useState, useEffect } from 'react'
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert, TextInput,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { router } from 'expo-router'
import { useAuthStore } from '@/lib/store'
import { userLocation } from '@/lib/api'
import { colors, spacing, radius, typography } from '@/lib/theme'

interface LocationProfile {
  streetAddress?: string
  city?: string
  stateCode?: string
  zip?: string
  county?: string
  congressionalDistrict?: string
  stateLegDistrictUpper?: string
  stateLegDistrictLower?: string
}

export default function ProfileScreen() {
  const { user, logout } = useAuthStore()
  const [location, setLocation] = useState<LocationProfile | null>(null)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState<LocationProfile>({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    userLocation.get().then((l) => {
      setLocation(l as LocationProfile)
      setDraft(l as LocationProfile)
    }).catch(() => {})
  }, [])

  async function handleSaveLocation() {
    setSaving(true)
    try {
      await userLocation.update(draft)
      setLocation(draft)
      setEditing(false)
    } catch (e) {
      Alert.alert('Error', (e as Error).message)
    } finally {
      setSaving(false)
    }
  }

  async function handleLogout() {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          await logout()
          router.replace('/(auth)/login')
        },
      },
    ])
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* User info */}
      <View style={styles.userCard}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {(user?.displayName ?? user?.email ?? '?')[0].toUpperCase()}
          </Text>
        </View>
        <View>
          <Text style={styles.displayName}>{user?.displayName ?? 'Anonymous'}</Text>
          <Text style={styles.email}>{user?.email}</Text>
        </View>
      </View>

      {/* Location profile */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Registered Location</Text>
          <TouchableOpacity onPress={() => setEditing(!editing)}>
            <Text style={styles.editBtn}>{editing ? 'Cancel' : 'Edit'}</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.sectionDesc}>
          Your address is used to determine which representatives, elections,
          and ballot measures appear on your Dashboard.
        </Text>

        {editing ? (
          <View style={styles.form}>
            <FormField
              label="Street Address"
              value={draft.streetAddress ?? ''}
              onChangeText={(v) => setDraft((d) => ({ ...d, streetAddress: v }))}
            />
            <FormField
              label="City"
              value={draft.city ?? ''}
              onChangeText={(v) => setDraft((d) => ({ ...d, city: v }))}
            />
            <FormField
              label="State (2-letter code)"
              value={draft.stateCode ?? ''}
              onChangeText={(v) => setDraft((d) => ({ ...d, stateCode: v.toUpperCase() }))}
              maxLength={2}
            />
            <FormField
              label="ZIP Code"
              value={draft.zip ?? ''}
              onChangeText={(v) => setDraft((d) => ({ ...d, zip: v }))}
              keyboardType="numeric"
              maxLength={10}
            />
            <FormField
              label="County"
              value={draft.county ?? ''}
              onChangeText={(v) => setDraft((d) => ({ ...d, county: v }))}
            />
            <TouchableOpacity
              style={[styles.saveBtn, saving && styles.saveBtnDisabled]}
              onPress={handleSaveLocation}
              disabled={saving}
            >
              <Text style={styles.saveBtnText}>{saving ? 'Saving…' : 'Save Location'}</Text>
            </TouchableOpacity>
          </View>
        ) : location ? (
          <View style={styles.locationDisplay}>
            <LocationRow icon="home-outline" label={[location.streetAddress, location.city, location.stateCode, location.zip].filter(Boolean).join(', ')} />
            {location.county && <LocationRow icon="map-outline" label={`${location.county} County`} />}
            {location.congressionalDistrict && <LocationRow icon="business-outline" label={`Congressional District: ${location.congressionalDistrict}`} />}
            {location.stateLegDistrictUpper && <LocationRow icon="podium-outline" label={`State Senate District: ${location.stateLegDistrictUpper}`} />}
            {location.stateLegDistrictLower && <LocationRow icon="podium-outline" label={`State House District: ${location.stateLegDistrictLower}`} />}
          </View>
        ) : (
          <TouchableOpacity style={styles.addLocationBtn} onPress={() => setEditing(true)}>
            <Ionicons name="location-outline" size={20} color={colors.primary} />
            <Text style={styles.addLocationText}>Add your registered address</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* About CivicDuty */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>About CivicDuty</Text>
        <Text style={styles.aboutText}>
          CivicDuty helps you track every elected representative's votes,
          decisions, and commitments — from the President to your local school
          board. Scores are 100% personal: you decide what aligns and what
          doesn't. No algorithm assigns letter grades.
        </Text>
        <Text style={styles.aboutText}>
          Data sources: Congress.gov (federal votes), OpenStates (state
          legislatures), VoteSmart (candidate positions), Ballotpedia
          (elections). Floor schedule updated every 15 minutes.
        </Text>
      </View>

      {/* Sign out */}
      <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
        <Ionicons name="log-out-outline" size={20} color={colors.error} />
        <Text style={styles.logoutText}>Sign Out</Text>
      </TouchableOpacity>
    </ScrollView>
  )
}

function FormField({
  label,
  value,
  onChangeText,
  maxLength,
  keyboardType,
}: {
  label: string
  value: string
  onChangeText: (v: string) => void
  maxLength?: number
  keyboardType?: 'default' | 'numeric'
}) {
  return (
    <View style={styles.fieldWrapper}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        style={styles.fieldInput}
        value={value}
        onChangeText={onChangeText}
        maxLength={maxLength}
        keyboardType={keyboardType ?? 'default'}
        placeholderTextColor={colors.textDisabled}
      />
    </View>
  )
}

function LocationRow({ icon, label }: { icon: string; label: string }) {
  if (!label) return null
  return (
    <View style={styles.locationRow}>
      <Ionicons name={icon as 'home-outline'} size={14} color={colors.textSecondary} />
      <Text style={styles.locationRowText}>{label}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, gap: spacing.md, paddingBottom: spacing.xxl },
  userCard: {
    backgroundColor: colors.primary,
    borderRadius: radius.lg,
    padding: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: { ...typography.h2, color: colors.textInverse },
  displayName: { ...typography.h4, color: colors.textInverse },
  email: { ...typography.bodySmall, color: 'rgba(255,255,255,0.7)' },

  section: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.sm,
  },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { ...typography.h4, color: colors.textPrimary },
  sectionDesc: { ...typography.bodySmall, color: colors.textSecondary },
  editBtn: { ...typography.label, color: colors.primary },

  form: { gap: spacing.sm },
  fieldWrapper: { gap: 4 },
  fieldLabel: { ...typography.label, color: colors.textSecondary },
  fieldInput: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    ...typography.body,
    color: colors.textPrimary,
  },
  saveBtn: {
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
    marginTop: spacing.xs,
  },
  saveBtnDisabled: { opacity: 0.6 },
  saveBtnText: { ...typography.h4, color: colors.textInverse },

  locationDisplay: { gap: 8 },
  locationRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  locationRowText: { ...typography.body, color: colors.textPrimary },
  addLocationBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
  },
  addLocationText: { ...typography.body, color: colors.primary },

  aboutText: { ...typography.bodySmall, color: colors.textSecondary, lineHeight: 20 },

  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
  },
  logoutText: { ...typography.body, color: colors.error },
})
