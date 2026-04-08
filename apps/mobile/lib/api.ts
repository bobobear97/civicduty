import { Platform } from 'react-native'
import * as SecureStore from 'expo-secure-store'
import type {
  ApiRepresentative,
  ApiRepresentativeDetail,
  ApiVote,
  ApiDecision,
  ApiCommitment,
  ApiUserScore,
  ApiElection,
  ApiRace,
  ApiBallotMeasure,
  ApiUpcomingVote,
  ApiUserBallot,
  ApiPaginatedResponse,
  LoginResponse,
  AlignmentScore,
  CommitmentStatus,
  UserStance,
} from '@civicduty/types'

const BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3001'
const TOKEN_KEY = 'civicduty_token'

// expo-secure-store only works on iOS/Android. On web, fall back to localStorage.
async function getToken(): Promise<string | null> {
  if (Platform.OS === 'web') return localStorage.getItem(TOKEN_KEY)
  return SecureStore.getItemAsync(TOKEN_KEY)
}

export async function saveToken(token: string) {
  if (Platform.OS === 'web') { localStorage.setItem(TOKEN_KEY, token); return }
  await SecureStore.setItemAsync(TOKEN_KEY, token)
}

export async function clearToken() {
  if (Platform.OS === 'web') { localStorage.removeItem(TOKEN_KEY); return }
  await SecureStore.deleteItemAsync(TOKEN_KEY)
}

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = await getToken()
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  }
  if (token) headers['Authorization'] = `Bearer ${token}`

  const res = await fetch(`${BASE_URL}/api${path}`, {
    ...options,
    headers,
  })

  if (!res.ok) {
    const error = await res.json().catch(() => ({ message: res.statusText }))
    throw new Error(error.message ?? `Request failed: ${res.status}`)
  }

  return res.json() as Promise<T>
}

// ── Auth ──

export const auth = {
  login: (email: string, password: string) =>
    request<LoginResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  register: (email: string, password: string, displayName?: string) =>
    request<LoginResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, displayName }),
    }),

  me: () => request<LoginResponse['user']>('/auth/me'),
}

// ── Representatives ──

export const representatives = {
  search: (params: {
    q?: string
    level?: string
    officialType?: string
    stateCode?: string
    page?: number
    pageSize?: number
  }) => {
    const qs = new URLSearchParams(params as Record<string, string>).toString()
    return request<ApiPaginatedResponse<ApiRepresentative>>(`/representatives?${qs}`)
  },

  get: (id: string) =>
    request<ApiRepresentativeDetail>(`/representatives/${id}`),

  votes: (id: string, params?: { page?: number; pageSize?: number; from?: string }) => {
    const qs = new URLSearchParams(params as Record<string, string>).toString()
    return request<ApiPaginatedResponse<ApiVote>>(`/representatives/${id}/votes?${qs}`)
  },

  decisions: (id: string, params?: { page?: number; pageSize?: number }) => {
    const qs = new URLSearchParams(params as Record<string, string>).toString()
    return request<ApiPaginatedResponse<ApiDecision>>(`/representatives/${id}/decisions?${qs}`)
  },

  commitments: (id: string) =>
    request<ApiCommitment[]>(`/representatives/${id}/commitments`),

  addCommitment: (
    id: string,
    body: { title: string; description: string; sourceUrl?: string; sourceQuote?: string; statedAt?: string }
  ) =>
    request<ApiCommitment>(`/representatives/${id}/commitments`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  score: (id: string) =>
    request<ApiUserScore>(`/representatives/${id}/score`),

  follow: (id: string) =>
    request<{ following: boolean }>(`/representatives/${id}/follow`, { method: 'POST' }),
}

// ── Commitments ──

export const commitments = {
  get: (id: string) =>
    request<ApiCommitment>(`/commitments/${id}`),

  updateStatus: (id: string, status: CommitmentStatus) =>
    request<ApiCommitment>(`/commitments/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  linkVote: (id: string, repVoteId: string, alignment: AlignmentScore, notes?: string) =>
    request(`/commitments/${id}/vote-links`, {
      method: 'POST',
      body: JSON.stringify({ repVoteId, alignment, notes }),
    }),

  unlinkVote: (id: string, repVoteId: string) =>
    request(`/commitments/${id}/vote-links/${repVoteId}`, { method: 'DELETE' }),

  linkDecision: (id: string, decisionId: string, alignment: AlignmentScore, notes?: string) =>
    request(`/commitments/${id}/decision-links`, {
      method: 'POST',
      body: JSON.stringify({ decisionId, alignment, notes }),
    }),

  unlinkDecision: (id: string, decisionId: string) =>
    request(`/commitments/${id}/decision-links/${decisionId}`, { method: 'DELETE' }),
}

// ── Elections ──

export const elections = {
  list: (params?: { stateCode?: string; type?: string; page?: number }) => {
    const qs = new URLSearchParams(params as Record<string, string>).toString()
    return request<ApiPaginatedResponse<ApiElection>>(`/elections?${qs}`)
  },

  get: (id: string) => request<ApiElection>(`/elections/${id}`),

  races: (id: string) => request<ApiRace[]>(`/elections/${id}/races`),

  measures: (id: string) => request<ApiBallotMeasure[]>(`/elections/${id}/measures`),
}

// ── Ballot measures ──

export const ballotMeasures = {
  get: (id: string) => request<ApiBallotMeasure>(`/ballot-measures/${id}`),

  setStance: (id: string, stance: UserStance, notes?: string) =>
    request<{ stance: UserStance }>(`/ballot-measures/${id}/position`, {
      method: 'POST',
      body: JSON.stringify({ stance, notes }),
    }),
}

// ── User ballot (location-aware) ──

export const userBallot = {
  get: () => request<ApiUserBallot>('/user/ballot'),
}

// ── Upcoming floor votes ──

export const upcomingVotes = {
  list: (params?: { stateCode?: string; chamber?: string }) => {
    const qs = new URLSearchParams(params as Record<string, string>).toString()
    return request<ApiUpcomingVote[]>(`/upcoming?${qs}`)
  },
}

// ── User location ──

export const userLocation = {
  get: () => request('/user/location'),
  update: (body: {
    streetAddress?: string
    city?: string
    stateCode?: string
    zip?: string
    county?: string
  }) =>
    request('/user/location', {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
}
