# CivicDuty — Product Requirements Document

**Version:** 1.0
**Date:** March 2026
**Status:** In Development

---

## 1. Product Overview

### 1.1 Vision

CivicDuty is a civic accountability platform that empowers American voters to track, evaluate, and hold their elected representatives accountable — at every level of government, from the President of the United States to the local school board.

### 1.2 Problem Statement

Most Americans have no practical way to:
- Know who all of their elected representatives are across federal, state, and local levels
- Track whether those representatives are keeping their campaign promises
- Be notified of upcoming votes before they happen
- Know when elections are coming up — especially low-turnout local and special elections
- Make informed decisions on ballot measures

The result: voter disengagement, low turnout in off-year elections, and representatives who face no accountability for broken promises.

### 1.3 Solution

CivicDuty is a mobile-first app that:
1. Automatically identifies all of a user's elected representatives based on their registered address
2. Pulls in the full voting history of those representatives from official data sources
3. Lets users track campaign commitments and personally evaluate whether votes align with those commitments
4. Alerts users to upcoming floor votes, elections, and ballot measures before it's too late to act
5. Provides a personal accountability score for each representative — driven entirely by the user's own evaluation, not an algorithm's bias

### 1.4 Target Users

**Primary:** Civic-minded American adults who vote regularly and want deeper insight into their representatives' performance.

**Secondary:** Local journalists, political science students, advocacy organizations, and civics educators.

---

## 2. Goals & Success Metrics

### 2.1 Product Goals

| Goal | Description |
|---|---|
| Comprehensive coverage | Track any elected official in the United States at any level |
| Voter empowerment | Give users the tools to form their own accountability judgments |
| Never miss an election | Surface every election — including low-turnout off-year and special elections |
| Data integrity | All vote and decision data sourced from official government APIs |
| Neutral by design | No algorithmic scoring; users drive all evaluations |

### 2.2 Key Metrics

| Metric | Target (12 months) |
|---|---|
| Monthly Active Users | 50,000 |
| Representatives tracked per user (avg) | 8 |
| Commitments added per active user (avg) | 12 |
| Election reminder open rate | >40% |
| Day-30 retention | >35% |
| App Store rating | ≥4.5 stars |

---

## 3. User Stories

### 3.1 Core User Stories

**As a voter, I want to:**
- Enter my address and immediately see all of my elected representatives at every level
- See the complete voting history of any representative since they took office
- Add a campaign promise or public commitment a representative made and track it over time
- Mark individual votes as "supports" or "contradicts" a specific commitment I'm tracking
- See a personal alignment score for each representative I follow, based only on my own evaluations
- Get notified before Congress or my state legislature votes on something I care about
- See all upcoming elections in my area — including school board, water district, and special elections
- Read a summary of each ballot measure with pro/con arguments before I vote
- Mark my own YES/NO/UNDECIDED stance on ballot measures to track my thinking
- Follow specific representatives to get a personalized activity feed

**As a first-time voter, I want to:**
- Understand who all the elected officials in my area are and what they do
- Know when my voter registration deadline is for the next election
- Understand what's on my ballot before election day

**As a power user, I want to:**
- Track non-voting officials (judges, sheriffs, executives) through their decisions and rulings
- Link multiple votes to a single commitment to build a comprehensive alignment picture
- Add personal notes to any vote, decision, or commitment
- See a representative's full term history including past offices

---

## 4. Features

### 4.1 Feature List by Priority

#### P0 — Launch Blockers

| Feature | Description |
|---|---|
| Address-based rep lookup | Enter address → see all representatives at federal, state, and local level |
| Representative profiles | Bio, party, office, term dates, district, official links |
| Vote history | Full paginated roll-call vote history for each representative since term start |
| Commitment tracking | Add, edit, and manage campaign promises/public commitments per representative |
| Vote-to-commitment linking | Mark any vote as Supports / Contradicts / Not Related to a commitment |
| Alignment score | Personal % score per representative based on user's own evaluations |
| Follow representatives | Follow/unfollow to build a personalized feed |
| Election calendar | See all upcoming elections (all types) relevant to user's location |
| Ballot measure viewer | Read measure summaries, fiscal impact, pro/con arguments |
| User stance on measures | Mark YES / NO / UNDECIDED on ballot measures |
| Upcoming floor votes | See what Congress and state legislatures are scheduled to vote on this week |
| Authentication | Email/password registration and login with secure token storage |

#### P1 — Shortly After Launch

| Feature | Description |
|---|---|
| Decision tracking | Track non-voting officials (judges, sheriffs, mayors) via rulings, orders, and actions |
| Push notifications | Alerts for upcoming floor votes, new votes from followed reps, approaching election deadlines |
| Personal notes | Add private notes to any vote, decision, commitment, or representative |
| Tagging system | Create personal tags to organize notes and commitments |
| Social posts feed | View recent X/Twitter and Facebook posts from a representative's official accounts |
| Search | Full-text search across representatives and bills |
| Candidate tracking | Track candidates running in upcoming races and their campaign commitments |

#### P2 — Future

| Feature | Description |
|---|---|
| Campaign finance data | Show who funds each representative via FEC data |
| Interest group ratings | Show how advocacy organizations rate each representative (via VoteSmart) |
| Alignment history charts | Sparkline showing a rep's alignment score trend over time |
| Share & export | Share a rep's score card or export personal tracking data |
| Collaborative tracking | Organizations can share commitment evaluations with members |
| Legislative alerts | Subscribe to specific bill topics for updates |
| Recall election tools | Track recall petitions and upcoming recall votes |

---

## 5. Representative & Official Coverage

### 5.1 Federal Officials
- President / Vice President
- U.S. Senators (100 seats, 6-year terms)
- U.S. Representatives (435 seats, 2-year terms)

### 5.2 State Officials
| Official | Type |
|---|---|
| Governor / Lt. Governor | Non-voting (executive) |
| State Attorney General | Non-voting (enforcement) |
| State Treasurer / Auditor / Secretary of State | Non-voting (administrative) |
| State Senator / State Representative | Voting (roll-call votes) |
| State Supreme Court / Appellate Court Judges | Non-voting (rulings) |
| State Superintendent of Education | Non-voting |

### 5.3 Local Officials
| Official | Type |
|---|---|
| Mayor | Non-voting (executive) |
| City Council members | Voting |
| County Executive / Commissioner | Voting |
| Sheriff | Non-voting |
| District Attorney / Prosecutor | Non-voting |
| Local Judges | Non-voting |
| School Board members | Voting |
| Port / Fire / Water District Board members | Voting |

### 5.4 Election Types Tracked
- General elections (even years, November)
- Primary elections (open, closed, semi-open, top-two)
- Municipal / off-year elections (odd years — often missed)
- Special elections (irregular — vacancy fills)
- Recall elections (any time)

### 5.5 Ballot Item Types
- Initiatives (citizen-proposed laws)
- Referendums (legislature-referred laws)
- Bond measures (government borrowing)
- Constitutional amendments
- Judicial retention votes

---

## 6. Accountability Scoring

### 6.1 Design Principle: User-Driven Only

CivicDuty does not algorithmically rate representatives. There is no editorial bias in the score. The score is entirely a reflection of the individual user's own evaluations — nothing more.

### 6.2 How It Works

**Step 1:** User adds a Commitment (a promise or stated position a representative made)

**Step 2 (voting officials):** The app shows all roll-call votes from the representative's term. The user reviews each vote and marks it:
- **Supports** — this vote advances the commitment
- **Contradicts** — this vote undermines the commitment
- **Not Related** — skip; does not affect the score

**Step 2 (non-voting officials):** Same flow but with Decisions (rulings, orders, actions) instead of votes.

**Step 3:** The user marks the commitment as:
- **Kept** — the representative followed through
- **Broken** — the representative did the opposite
- **In Progress** — still unresolved
- **Stalled** — appears unlikely to be fulfilled

**Step 4:** Score updates automatically.

### 6.3 Score Formula

```
Promise Kept Rate  = Kept / (Kept + Broken) × 100
Vote Alignment     = Supports / (Supports + Contradicts) × 100
Composite Score    = (40% × Promise Kept Rate) + (60% × Vote Alignment)
```

Displayed as a percentage with a progress bar and a breakdown of each component. Always shown with the number of data points it's based on (e.g., "Based on 3 commitments, 14 votes reviewed").

Scores are never shown when there is insufficient data — the app shows "Not enough data yet" instead of a misleading number.

---

## 7. Data Sources

### 7.1 Official Government Sources (Free)
| Source | Data |
|---|---|
| Congress.gov API | Federal votes, bills, members, floor schedules |
| OpenStates API | All 50 state legislatures — votes, bills, legislators |
| Senate floor XML | Upcoming Senate vote schedule |
| House XML (xml.house.gov) | Upcoming House vote schedule |
| FEC API (OpenFEC) | Campaign finance data |

### 7.2 Third-Party Sources
| Source | Data | Cost |
|---|---|---|
| VoteSmart API | Candidate positions, ratings, bios | Free |
| OpenSecrets API | Campaign finance enrichment | Free (200/day) |
| Ballotpedia | Election calendar, ballot measure text | Public pages free; API paid |
| LegiScan | Real-time legislative alerts, state schedules | Paid |
| Cicero API | Address → district resolution | Paid |

### 7.3 Social Media
| Source | Approach |
|---|---|
| X (Twitter) | Official account RSS feeds (MVP); X API v2 Basic (production) |
| Facebook | Public page RSS feeds (MVP); Meta Graph API (production) |

---

## 8. Technical Architecture

### 8.1 Overview

| Layer | Technology |
|---|---|
| Mobile app | React Native (Expo SDK 54) with Expo Router |
| Backend API | Next.js 14 (App Router) |
| Database | PostgreSQL with Prisma ORM |
| Monorepo | Turborepo with npm workspaces |
| Shared types | TypeScript package (`@civicduty/types`) |
| Authentication | JWT (jose) + bcrypt |
| Token storage | expo-secure-store (iOS/Android), localStorage (web) |

### 8.2 Data Sync Strategy

| Tier | Frequency | What |
|---|---|---|
| Real-time | 15 minutes | Senate/House floor schedule XML |
| Daily | Nightly | Congressional votes, social posts, election updates |
| Weekly | Sunday | Bill history, VoteSmart positions |
| Backfill | Once | All votes since each member's current term start |

All ingestion is idempotent — running the same sync twice is always safe.

### 8.3 Platforms

- **iOS** (iPhone) — primary target, distributed via App Store
- **Android** — secondary target, distributed via Google Play
- **Web** — browser-accessible version for desktop use

---

## 9. Monetization

### 9.1 Model: Freemium

| Tier | Price | Features |
|---|---|---|
| **Free** | $0 | Follow up to 5 representatives, view vote history, track up to 10 commitments, election calendar |
| **Civic Pro** | $4.99/month or $39.99/year | Unlimited representatives, unlimited commitments, push notifications, social feed, campaign finance data, notes & tags |
| **Civic Org** | $19.99/month | Everything in Pro + team sharing, shared commitment libraries, bulk export, organization branding |

### 9.2 Pricing Rationale

The free tier is generous enough to be useful for casual voters. Pro captures engaged users who want full tracking capabilities. The Org tier targets advocacy groups, newsrooms, and civic organizations.

---

## 10. Privacy & Neutrality

### 10.1 Privacy
- User addresses and location data are stored securely and never sold or shared
- Commitment evaluations and alignment scores are private by default
- Users can delete their account and all associated data at any time

### 10.2 Political Neutrality
- CivicDuty does not editorialize, endorse candidates, or take political positions
- The scoring system is entirely user-driven — the app provides no "correct" answer
- Data is sourced from official government APIs and nonpartisan organizations only
- The same features are available to track representatives of any party

---

## 11. Launch Plan

### 11.1 Phases

**Phase 1 — Private Beta (MVP)**
- Federal representatives (Congress.gov data)
- Vote history + commitment tracking + alignment scoring
- Election calendar (federal elections)
- iOS only
- Invite-only access

**Phase 2 — Public Beta**
- State legislature representatives (OpenStates)
- State elections + ballot measures
- Push notifications
- Android support
- Open registration

**Phase 3 — Full Launch**
- Local officials (city council, school board, etc.)
- Off-year and special elections
- Social feed (X/Facebook)
- Campaign finance data
- App Store / Google Play launch
- Freemium pricing goes live

**Phase 4 — Growth**
- Civic Org tier
- Candidate tracking during election season
- Interest group ratings
- Collaborative tracking features

### 11.2 Key Risks

| Risk | Mitigation |
|---|---|
| Data source reliability | Multiple sources per coverage area; manual fallback |
| Local official data gaps | Manual entry tools for data not covered by APIs |
| Perceived political bias | Strict editorial neutrality policy; user-only scoring |
| Low-turnout election awareness | Proactive push notifications; calendar prominence |
| App store rejection | No political content policies violated; civic information only |

---

## 12. Out of Scope (v1)

- Voting/polling features (this is a tracking app, not a voting app)
- Candidate fundraising or donation tools
- Direct messaging to representatives
- Community forums or social features between users
- International representatives (US-only at launch)
- Redistricting or boundary mapping tools
