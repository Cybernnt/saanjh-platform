# SAANJH Implementation Plan

## 1. Objective

Build the MVP of SAANJH as a trust-first dating platform for Indian users seeking serious relationships, using the stack defined in the project PDF:

- Mobile app: Flutter + Dart
- Backend: NestJS + TypeScript
- Admin dashboard: React + Vite + TypeScript
- Marketing website: Next.js
- Data and infra: PostgreSQL, Redis, S3-compatible storage, Socket.IO, Firebase Auth, FCM, AWS
- AI: OpenAI or Gemini for profile coaching, conversation suggestions, compatibility insights, and moderation assistance

The MVP should validate three things:

- Users are willing to complete a high-trust onboarding flow
- Curated matches produce better early engagement than swipe-heavy interaction
- Verification and moderation create a meaningfully safer experience

Planning assumption for this version:

- Team size is 3 people
- 1 developer owns engineering across mobile, backend, admin, and infrastructure
- 1 UI/UX and graphic designer owns flows, interface design, and brand assets
- 1 marketing head owns positioning, waitlist growth, launch communications, and beta operations

## 2. MVP Scope

Ship in MVP:

- Phone and email sign-in with OTP and account recovery
- Profile creation and editing
- Selfie-based identity verification with manual review support
- AI profile assistant for bio improvement and profile quality guidance
- Curated daily match recommendations
- One-to-one chat with delivery status and read receipts
- Block and report flows
- AI-assisted moderation support
- Admin dashboard for users, verification review, moderation, analytics, and platform monitoring
- Push notifications for matches, messages, profile updates, and verification status
- Marketing website with product positioning and waitlist/contact capture

Do not ship in MVP:

- Premium plans
- Advanced filters
- Profile boost
- Unlimited daily likes
- Profile insights
- Incognito mode
- Premium badges
- Better matching algorithm beyond rules plus scoring
- AI conversation assistant beyond basic starters
- Video verification
- Voice profiles
- Recommendation engine rewrite
- Microservices architecture

## 3. Delivery Strategy

Recommended implementation model:

- Use a modular monolith for the backend
- Keep one production database
- Use Firebase Authentication in MVP to reduce auth complexity
- Treat verification, reporting, moderation, and admin tooling as launch-critical, not later add-ons
- Launch in a closed beta first, then expand after safety and retention checks
- Build sequentially, not as parallel frontend/backend workstreams
- Prefer managed services and manual operations over custom automation in MVP

Recommended duration:

- 20 weeks total, assuming the developer is working full-time
- 10 two-week sprints
- 7 phases total, including launch prep
- If development is part-time, expect 6-8 months instead of 20 weeks

Current team and ownership:

- Developer: backend, Flutter app, admin dashboard, integrations, deployment, testing
- UI/UX and graphic designer: research synthesis, user flows, wireframes, UI system, marketing visuals
- Marketing head: brand messaging, landing page copy, waitlist funnel, CRM, launch campaigns, beta community management

Execution implications for this team:

- The landing website should stay simple and conversion-focused
- Android beta should be prioritized first if device-testing bandwidth is limited
- Manual moderation and verification review should be used before deeper automation
- Every feature added to MVP must justify extra load on the single developer

## 4. Workstreams

### Developer-Owned Delivery

- Build the NestJS backend, Flutter mobile app, React admin dashboard, and deployment setup in a single coordinated repo strategy
- Design PostgreSQL schema, Redis usage, media storage, chat service, notifications, and analytics instrumentation
- Ship the product in the safest dependency order: auth, profile, verification, matching, chat, moderation, admin, hardening
- Keep infrastructure as managed as possible to reduce maintenance overhead

### Designer-Owned Delivery

- Finalize onboarding, verification, profile, recommendation, chat, report, and block flows before development begins on each module
- Create a small but consistent design system for mobile, admin, and landing experiences
- Prepare trust-focused copy, empty states, safety messaging, and verification language
- Produce branded assets for app stores, landing pages, investor or partner decks, and launch campaigns

### Marketing-Owned Delivery

- Define positioning, audience, waitlist funnel, and closed beta launch narrative
- Prepare landing page messaging, FAQs, trust and safety education, and launch content
- Build beta intake and user communication flows using lightweight tooling
- Track acquisition, activation, and waitlist conversion alongside product metrics

### Shared Team Decisions

- Finalize chat unlock logic, verification policy, launch geography, and AI budget early
- Review funnel metrics weekly and decide what to simplify, fix, or defer
- Keep roadmap discipline so design and marketing do not over-spec features the developer cannot ship in the same sprint

## 5. Suggested System Design

Keep the architecture from the PDF, but implement it as these modules:

- `auth`: Firebase token verification, account linking, recovery metadata
- `users`: account record, status, roles, trust flags
- `profiles`: bio, prompts, photos, preferences, intent, completeness score
- `verification`: selfie uploads, review queue, verification decision, audit trail
- `matching`: daily recommendation generation, compatibility scoring, recommendation history
- `chat`: conversations, messages, read receipts, delivery status, block enforcement
- `moderation`: reports, review queue, policy actions, content flags
- `notifications`: FCM payloads and delivery events
- `ai`: provider abstraction, prompts, safety guardrails, usage tracking
- `admin`: dashboard APIs, filters, review actions
- `analytics`: funnel events, engagement summaries, trust and safety metrics

Core data entities:

- User
- Profile
- Photo
- Preference
- VerificationCase
- VerificationAsset
- MatchRecommendation
- MatchDecision
- Conversation
- Message
- Report
- ModerationCase
- NotificationEvent
- AIUsageLog
- AdminAuditLog

## 6. Phase Plan

### Phase 0: Product Definition and Technical Foundation

Duration: Week 1

Goals:

- Freeze MVP scope
- Finalize key user journeys
- Set up repos, environments, and architecture decisions

Deliverables:

- Product requirements for MVP
- UX wireframes for mobile and admin
- System architecture diagram
- Database schema draft
- Environments for dev, staging, and production
- CI pipeline skeleton

Exit criteria:

- Team agrees on launch scope
- Core flows are mapped
- Design and development can begin with a clear handoff cadence

### Phase 1: Platform Setup and Core Accounts

Duration: Weeks 3-5

Goals:

- Stand up the application shells and core platform services
- Enable sign-in, account creation, and base profile records

Deliverables:

- NestJS project with module boundaries and migration setup
- PostgreSQL and Redis connected
- Firebase Auth integrated for phone and email login
- Flutter app shell with auth and onboarding entry
- React admin shell with protected login
- Next.js landing page v1
- S3 upload pipeline for images

Exit criteria:

- User can sign up and log in
- Backend persists user record and base profile
- Admin can access protected dashboard shell

### Phase 2: Profile and Verification

Duration: Weeks 6-8

Goals:

- Make trust and identity setup usable end-to-end
- Create the minimum moderation foundation needed for beta

Deliverables:

- Profile editing for bio, age, city, education, occupation, interests, intent, and prompts
- Profile photo upload and review-ready media storage
- Selfie verification submission flow
- Verification queue in admin dashboard
- Verification status model and badge rendering
- Report and block data models
- Basic moderation case creation

Exit criteria:

- A user can complete profile setup
- A verification submission can be reviewed by admin
- Verification result is reflected in-app

### Phase 3: AI Profile Assistant and Match Recommendations

Duration: Weeks 9-12

Goals:

- Deliver the core product differentiator before chat
- Use simple but clear compatibility logic first

Deliverables:

- AI profile coach for bio rewrite and profile improvement suggestions
- Profile quality score and completeness prompts
- Preference capture and trust-signal scoring
- Matching service for curated daily recommendations
- Recommendation feed in Flutter app
- Analytics events for onboarding completion and recommendation engagement

Implementation notes:

- Start with weighted scoring, not ML
- Factors should include profile completeness, intent alignment, location, age preference, interests, lifestyle fit, and verification trust
- Generate recommendations once or twice daily, not continuously

Exit criteria:

- Eligible users receive curated matches
- AI profile assistant works with cost controls and moderation safeguards
- Recommendation quality is measurable through analytics

### Phase 4: Messaging, Presence, and Notifications

Duration: Weeks 13-15

Goals:

- Unlock direct interaction once trust and matching are in place
- Add real-time behavior only after recommendation flow is stable

Deliverables:

- One-to-one chat
- Socket.IO presence and typing indicators
- Read receipts and delivery status
- Block enforcement inside chat
- Report user from chat
- FCM notifications for new matches and messages
- AI conversation starters as optional prompts

Exit criteria:

- Two matched users can message each other reliably
- Notification delivery works on test devices
- Safety actions interrupt chat access correctly

### Phase 5: Admin Operations, Analytics, and Beta Hardening

Duration: Weeks 16-18

Goals:

- Make the product operable by a small real team
- Add visibility before inviting beta users

Deliverables:

- Admin pages for users, verification, moderation, reports, and platform monitoring
- Basic analytics dashboard
- Logging and error tracking
- Abuse review workflows
- Manual user suspension and reinstatement
- Basic performance and reliability review

Exit criteria:

- Admin team can review verification and moderation queues daily
- Core issues are visible through logs and dashboards
- Support operations can handle early incidents

### Phase 6: QA, Security Review, Closed Beta Launch

Duration: Weeks 19-20

Goals:

- Stabilize the MVP and launch safely

Deliverables:

- End-to-end testing of onboarding, verification, matching, chat, reporting, and notifications
- Security review of auth, uploads, PII access, and admin permissions
- Load test for recommendation generation, chat concurrency, and media upload
- App store build candidates
- Closed beta rollout plan
- Launch metrics dashboard

Exit criteria:

- No critical bugs in core flows
- Safety, privacy, and moderation workflows are functional
- Beta launch checklist is complete

## 7. Sprint-Level Priorities

Sprint 1:

- Final MVP scope freeze
- Primary user flows
- Repo and environment setup
- Design system direction
- Landing page wireframe and copy outline

Sprint 2:

- Backend skeleton
- Flutter shell
- Auth architecture
- Landing page v1
- Waitlist capture setup

Sprint 3:

- Auth
- User model
- Profile base
- Image upload

Sprint 4:

- Full profile flow
- Verification submission
- Admin verification queue
- Safety state design polish

Sprint 5:

- AI profile coach
- Profile quality score
- Match preference capture

Sprint 6:

- Recommendation engine
- Recommendation feed
- Analytics instrumentation
- Beta audience definition

Sprint 7:

- Chat backend
- Flutter chat UI
- Presence

Sprint 8:

- Notifications
- Reporting and block flows
- Moderation queue
- App store and launch creatives

Sprint 9:

- Admin metrics
- Logging and error tracking
- Hardening
- Closed beta operations prep

Sprint 10:

- End-to-end QA
- Security and privacy review
- Closed beta rollout
- Launch metrics review

## 8. Launch Readiness Checklist

Before closed beta:

- Terms of service and privacy policy are published
- User consent for verification images is explicit
- Retention policy exists for verification media and reports
- Admin roles and permissions are enforced
- AI outputs are labeled as assistive
- Abuse escalation path is defined
- Production backups and restore checks are in place
- Error tracking, logs, and alerting are active
- Push notifications are verified on Android and iOS
- Core funnel analytics are live

## 9. Metrics for MVP Success

Track from day one:

- Signup completion rate
- Profile completion rate
- Verification submission rate
- Verification approval rate
- Match recommendation open rate
- Match acceptance or interest rate
- First conversation start rate
- 7-day retention
- Report rate per active user
- Median moderation resolution time

## 10. Key Risks and Mitigations

Risk: Verification becomes a bottleneck.

Mitigation:

- Keep manual review tools simple and fast
- Limit beta volume initially
- Use clear verification states and SLAs

Risk: Matching quality feels weak early.

Mitigation:

- Start with constrained beta geography and audience
- Use strong onboarding data and profile completeness gates
- Review recommendation analytics weekly

Risk: AI cost or quality becomes unstable.

Mitigation:

- Limit AI usage to high-value moments
- Cache safe repeatable outputs where possible
- Add provider abstraction and budget tracking

Risk: Safety incidents damage trust early.

Mitigation:

- Treat report, block, moderation, and verification as launch-critical
- Add admin audit logs
- Launch closed beta before scaling

Risk: Team overbuilds for scale too early.

Mitigation:

- Stay with modular monolith through MVP
- Defer microservices and advanced ranking

## 11. Decisions to Lock Early

These decisions should be finalized before Sprint 3:

- What action unlocks chat: mutual interest, admin-approved match, or direct recommendation acceptance
- What verification evidence is required for MVP beyond selfie
- What content types AI moderation will review in MVP: text only or text plus images
- What cities or regions the beta launch will target first
- Which AI provider is primary and what monthly budget cap applies
- What user data retention period applies to verification assets and reports

## 12. Post-MVP Roadmap

Move these to the next release cycle after the MVP is stable:

- Premium subscriptions and monetization
- Advanced filters
- Better matching algorithm and ranking experimentation
- AI conversation assistant expansion
- Video verification
- Voice profiles
- Recommendation engine upgrades
- Managed Redis and autoscaling improvements
- Prometheus, Grafana, and deeper observability
- Service extraction for chat, AI, notifications, or analytics when usage justifies it

## 13. Recommended Immediate Next Steps

This week:

- Convert this plan into a backlog with epics and stories
- Finalize the MVP user flow, chat unlock rule, and verification review process
- Designer: finish the first-pass flows for onboarding, verification, profile, matching, and chat
- Developer: approve schema, module boundaries, and environment setup
- Marketing head: finalize positioning, waitlist structure, and beta launch audience
