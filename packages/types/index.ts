// ─────────────────────────────────────────────
// Shared types used by both apps/api and apps/mobile
// ─────────────────────────────────────────────

// ── Enums (mirror Prisma — kept in sync manually) ──

export type OfficialType =
  | 'PRESIDENT' | 'VICE_PRESIDENT' | 'US_SENATOR' | 'US_REPRESENTATIVE'
  | 'STATE_SENATOR' | 'STATE_REPRESENTATIVE'
  | 'GOVERNOR' | 'LT_GOVERNOR' | 'STATE_AG' | 'STATE_TREASURER'
  | 'STATE_AUDITOR' | 'STATE_SECRETARY' | 'STATE_SUPT_EDUCATION'
  | 'STATE_SUPREME_COURT_JUSTICE' | 'STATE_APPELLATE_JUDGE'
  | 'CITY_COUNCIL' | 'COUNTY_COMMISSIONER' | 'COUNTY_BOARD'
  | 'SCHOOL_BOARD' | 'PORT_BOARD' | 'FIRE_BOARD' | 'UTILITY_BOARD'
  | 'MAYOR' | 'COUNTY_EXEC' | 'SHERIFF' | 'DISTRICT_ATTORNEY'
  | 'LOCAL_JUDGE' | 'OTHER'

export type RepType = 'VOTING' | 'NON_VOTING'
export type Party = 'DEMOCRAT' | 'REPUBLICAN' | 'INDEPENDENT' | 'LIBERTARIAN' | 'GREEN' | 'OTHER' | 'NONPARTISAN'
export type Chamber = 'SENATE' | 'HOUSE' | 'UNICAMERAL' | 'CITY_COUNCIL' | 'COUNTY_BOARD' | 'SCHOOL_BOARD' | 'PORT_BOARD' | 'FIRE_BOARD' | 'UTILITY_BOARD' | 'OTHER'
export type JurisdictionLevel = 'FEDERAL' | 'STATE' | 'COUNTY' | 'CITY' | 'DISTRICT' | 'OTHER'
export type VotePosition = 'YEA' | 'NAY' | 'PRESENT' | 'NOT_VOTING' | 'ABSTAIN'
export type VoteResult = 'PASSED' | 'FAILED' | 'TIED'
export type DecisionType = 'RULING' | 'OPINION' | 'DISSENT' | 'RECUSAL' | 'VETO' | 'EXECUTIVE_ORDER' | 'APPOINTMENT' | 'POLICY_ACTION' | 'ENFORCEMENT_ACTION' | 'SIGNING_STATEMENT' | 'PARDON' | 'OTHER'
export type AlignmentScore = 'SUPPORTS' | 'CONTRADICTS' | 'NOT_RELATED'
export type CommitmentStatus = 'IN_PROGRESS' | 'KEPT' | 'BROKEN' | 'STALLED' | 'NOT_APPLICABLE'
export type ElectionType = 'GENERAL' | 'PRIMARY' | 'MUNICIPAL' | 'SPECIAL' | 'RECALL' | 'RUNOFF'
export type PrimaryType = 'OPEN' | 'CLOSED' | 'SEMI_OPEN' | 'TOP_TWO' | 'BLANKET'
export type RaceType = 'PARTISAN' | 'NONPARTISAN' | 'RETENTION'
export type BallotMeasureType = 'INITIATIVE' | 'REFERENDUM' | 'BOND' | 'CONSTITUTIONAL_AMENDMENT' | 'RECALL' | 'OTHER'
export type BallotMeasureResult = 'PASSED' | 'FAILED' | 'PENDING'
export type UserStance = 'YES' | 'NO' | 'UNDECIDED'

// ── Display helpers ──

export const OFFICIAL_TYPE_LABELS: Record<OfficialType, string> = {
  PRESIDENT: 'President',
  VICE_PRESIDENT: 'Vice President',
  US_SENATOR: 'U.S. Senator',
  US_REPRESENTATIVE: 'U.S. Representative',
  STATE_SENATOR: 'State Senator',
  STATE_REPRESENTATIVE: 'State Representative',
  GOVERNOR: 'Governor',
  LT_GOVERNOR: 'Lt. Governor',
  STATE_AG: 'State Attorney General',
  STATE_TREASURER: 'State Treasurer',
  STATE_AUDITOR: 'State Auditor',
  STATE_SECRETARY: 'Secretary of State',
  STATE_SUPT_EDUCATION: 'State Superintendent of Education',
  STATE_SUPREME_COURT_JUSTICE: 'State Supreme Court Justice',
  STATE_APPELLATE_JUDGE: 'State Appellate Judge',
  CITY_COUNCIL: 'City Council Member',
  COUNTY_COMMISSIONER: 'County Commissioner',
  COUNTY_BOARD: 'County Board Member',
  SCHOOL_BOARD: 'School Board Member',
  PORT_BOARD: 'Port Authority Board Member',
  FIRE_BOARD: 'Fire District Board Member',
  UTILITY_BOARD: 'Water/Utility District Board Member',
  MAYOR: 'Mayor',
  COUNTY_EXEC: 'County Executive',
  SHERIFF: 'Sheriff',
  DISTRICT_ATTORNEY: 'District Attorney',
  LOCAL_JUDGE: 'Local Judge',
  OTHER: 'Elected Official',
}

export const PARTY_LABELS: Record<Party, string> = {
  DEMOCRAT: 'Democrat',
  REPUBLICAN: 'Republican',
  INDEPENDENT: 'Independent',
  LIBERTARIAN: 'Libertarian',
  GREEN: 'Green',
  OTHER: 'Other',
  NONPARTISAN: 'Nonpartisan',
}

export const PARTY_COLORS: Record<Party, string> = {
  DEMOCRAT: '#1976D2',
  REPUBLICAN: '#D32F2F',
  INDEPENDENT: '#6A1B9A',
  LIBERTARIAN: '#F9A825',
  GREEN: '#388E3C',
  OTHER: '#757575',
  NONPARTISAN: '#455A64',
}

export const ELECTION_TYPE_LABELS: Record<ElectionType, string> = {
  GENERAL: 'General Election',
  PRIMARY: 'Primary Election',
  MUNICIPAL: 'Municipal Election',
  SPECIAL: 'Special Election',
  RECALL: 'Recall Election',
  RUNOFF: 'Runoff Election',
}

// ── API response shapes ──

export interface ApiRepresentative {
  id: string
  fullName: string
  firstName: string
  lastName: string
  officialType: OfficialType
  officialTypeLabel: string
  repType: RepType
  party: Party
  stateCode: string | null
  imageUrl: string | null
  websiteUrl: string | null
  currentOffice: string | null
  isCurrentlyServing: boolean
}

export interface ApiRepresentativeDetail extends ApiRepresentative {
  email: string | null
  phone: string | null
  ballotpediaUrl: string | null
  terms: ApiTerm[]
}

export interface ApiTerm {
  officeTitle: string
  startDate: string
  endDate: string | null
  party: Party
}

export interface ApiVote {
  id: string
  repVoteId: string
  billNumber: string | null
  billTitle: string | null
  question: string
  description: string | null
  date: string
  result: VoteResult
  position: VotePosition
  chamber: Chamber
  stateCode: string | null
  yeas: number
  nays: number
  linkedCommitments: Array<{ commitmentId: string; title: string; alignment: AlignmentScore }>
}

export interface ApiDecision {
  id: string
  type: DecisionType
  title: string
  description: string
  date: string
  sourceUrl: string | null
  linkedCommitments: Array<{ commitmentId: string; title: string; alignment: AlignmentScore }>
}

export interface ApiCommitment {
  id: string
  title: string
  description: string
  sourceUrl: string | null
  sourceQuote: string | null
  statedAt: string | null
  status: CommitmentStatus
  addedByUserId: string | null
  linkedVoteCount: number
  linkedDecisionCount: number
  voteAlignmentRate: number | null
  decisionAlignmentRate: number | null
}

export interface ApiUserScore {
  representativeId: string
  compositeScore: number | null
  promiseKeptRate: number | null
  voteAlignmentRate: number | null
  commitmentsTracked: number
  votesLinked: number
  decisionsLinked: number
}

export interface ApiElection {
  id: string
  name: string
  type: ElectionType
  typeLabel: string
  electionDate: string
  registrationDeadline: string | null
  earlyVotingStart: string | null
  earlyVotingEnd: string | null
  ballotReturnDeadline: string | null
  stateCode: string | null
  primaryType: PrimaryType | null
  raceCount: number
  measureCount: number
}

export interface ApiRace {
  id: string
  electionId: string
  officeTitle: string
  officialType: OfficialType
  raceType: RaceType
  isDecided: boolean
  candidacies: ApiCandidacy[]
}

export interface ApiCandidacy {
  id: string
  name: string
  party: Party
  isIncumbent: boolean
  websiteUrl: string | null
  imageUrl: string | null
  representativeId: string | null
}

export interface ApiBallotMeasure {
  id: string
  electionId: string
  type: BallotMeasureType
  identifier: string
  title: string
  summary: string
  fiscalImpact: string | null
  proStatement: string | null
  conStatement: string | null
  result: BallotMeasureResult
  userStance: UserStance | null
}

export interface ApiUpcomingVote {
  id: string
  chamber: Chamber
  stateCode: string | null
  scheduledDate: string
  motionText: string
  billNumber: string | null
  billId: string | null
}

export interface ApiUserBallot {
  elections: ApiElection[]
  races: ApiRace[]
  measures: ApiBallotMeasure[]
  upcomingVotes: ApiUpcomingVote[]
}

export interface ApiPaginatedResponse<T> {
  data: T[]
  total: number
  page: number
  pageSize: number
  hasMore: boolean
}

// ── Auth ──

export interface AuthTokenPayload {
  sub: string    // user ID
  email: string
  iat: number
  exp: number
}

export interface LoginResponse {
  token: string
  user: {
    id: string
    email: string
    displayName: string | null
  }
}
