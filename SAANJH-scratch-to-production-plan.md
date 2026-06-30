# SAANJH Scratch-to-Production Plan

## 1. Goal

Build, launch, and stabilize the first production version of SAANJH as a trust-first dating platform for Indian users seeking serious relationships.

This plan is written for a 3-person team:

- 1 developer
- 1 UI/UX and graphic designer
- 1 marketing head

It assumes the first production release is a focused MVP, not a feature-complete dating platform.

## 2. What "Production Ready" Means

For SAANJH, production does not mean "everything is built." It means:

- Real users can sign up, complete profiles, get verified, receive curated matches, and chat safely
- The app is stable enough for daily use by a limited but real user base
- Admins can review verification requests, reports, and moderation issues without engineering help
- The team can monitor errors, support users, roll back issues, and ship fixes safely
- Legal, privacy, and safety basics are in place before public launch

## 3. Planning Assumptions

- The developer is full-time and owns backend, Flutter app, admin dashboard, deployment, and integrations
- The designer stays 1 sprint ahead on flows, screens, assets, and edge cases
- The marketing head owns positioning, waitlist growth, beta user communication, and launch content
- The first release should target Android first if device and testing bandwidth is limited
- iOS can be prepared in parallel, but Android should be the default beta priority if tradeoffs appear
- The launch should happen in stages: internal alpha, closed beta, controlled production, then wider rollout

Recommended timeline:

- 24 weeks full-time from project start to production launch
- 2 additional weeks for post-launch stabilization
- If development is part-time, expect 9-12 months instead of 24 weeks

## 4. Product Scope for First Production Release

### Must Ship

- Phone and email login with OTP and account recovery
- Onboarding and profile creation
- Photo upload
- Bio, prompts, relationship intent, education, occupation, interests, city
- Selfie-based identity verification
- Verification badge and verification states
- AI profile assistant for better bios and profile suggestions
- Curated daily recommendations
- Simple compatibility scoring
- One-to-one chat
- Read receipts and delivery status
- Block and report flows
- Admin dashboard for users, verification review, reports, moderation, and basic analytics
- Push notifications for messages, matches, and verification status
- Marketing website with waitlist, positioning, and safety messaging

### Should Ship If Capacity Allows

- Typing indicators
- AI conversation starters
- Basic online presence
- Waitlist referral flow

### Do Not Ship in First Production Release

- Paid subscriptions
- Unlimited likes
- Advanced filters
- Video verification
- Voice profiles
- Social graph features
- Complex recommendation ML
- Microservices
- Multi-language support
- Boosts, badges, and gamified features

## 5. Delivery Principles

- Ship trust and safety before growth features
- Use managed services wherever possible
- Prefer simple scoring and rule-based systems over custom AI-heavy systems
- Keep moderation and verification partly manual at launch
- Build one solid path through the product before adding optional branches
- Keep design and copy intentional, calm, and trust-building
- Launch to a small audience before spending heavily on acquisition

## 6. Team Operating Model

### Developer

Owns:

- Backend architecture
- Database design
- Flutter mobile app
- Admin dashboard
- Integrations with Firebase, storage, AI APIs, notifications, and analytics
- Environments, CI/CD, logging, monitoring, release process

Working rule:

- Avoid parallel builds across too many product surfaces
- Build in dependency order: backend core, app core, verification, matching, chat, admin hardening, launch

### UI/UX and Graphic Designer

Owns:

- User journeys
- Wireframes and high-fidelity screens
- Design system
- Empty states and safety messaging
- App store visuals
- Landing page visuals
- Brand consistency across app, admin, and web

Working rule:

- Stay at least 1 sprint ahead of engineering
- Resolve edge cases before development starts on each feature area

### Marketing Head

Owns:

- Positioning and messaging
- Waitlist funnel
- Beta community and communication
- Onboarding emails and launch content
- FAQ, trust pages, and campaign copy
- Early acquisition metrics and retention feedback loops

Working rule:

- Do not scale acquisition before trust, verification, and support workflows are stable

## 7. Recommended Technical Setup

### Product Applications

- Mobile app: Flutter + Dart
- Backend API: NestJS + TypeScript
- Admin dashboard: React + Vite + TypeScript
- Marketing website: Next.js

### Core Services

- Authentication: Firebase Authentication
- Database: PostgreSQL
- Cache and presence: Redis
- File storage: Amazon S3
- Realtime messaging: Socket.IO
- Push notifications: Firebase Cloud Messaging
- AI features: OpenAI or Gemini

### Production Infrastructure Recommendation

For a 1-developer team, use AWS but reduce ops overhead:

- Backend deployment: AWS App Runner or ECS Fargate
- Database: Amazon RDS for PostgreSQL
- Storage: Amazon S3
- CDN: CloudFront
- DNS and SSL: Route 53 + ACM
- Secrets: AWS Secrets Manager or Parameter Store
- Logging and infrastructure monitoring: CloudWatch
- Error tracking: Sentry

Practical note:

- Do not start with raw EC2 unless there is a strong cost or compliance reason
- Use managed Redis only when chat, presence, and rate-limiting justify it

## 8. Repo and Environment Strategy

### Repositories

Recommended setup:

- `saanjh-mobile`: Flutter app
- `saanjh-platform`: NestJS backend, admin dashboard, landing site, deployment configs, shared docs

This split keeps Flutter tooling separate while allowing backend, admin, and marketing site to share one web stack.

### Environments

Create 4 environments:

- Local development
- Shared development
- Staging
- Production

Minimum environment rules:

- Production data never enters development
- Staging should mirror production architecture as closely as possible
- Every release candidate should pass through staging
- Feature flags should be used for risky features such as AI prompts, match rollout, and chat unlock changes

## 9. Product Architecture

Implement the backend as a modular monolith with these modules:

- `auth`
- `users`
- `profiles`
- `photos`
- `verification`
- `matching`
- `chat`
- `moderation`
- `reports`
- `notifications`
- `admin`
- `analytics`
- `ai`

Core entities:

- User
- Profile
- Preference
- Photo
- VerificationCase
- VerificationAsset
- MatchRecommendation
- MatchAction
- Conversation
- Message
- Report
- ModerationCase
- NotificationLog
- AIUsageLog
- AdminAuditLog

## 10. Safety, Privacy, and Legal Baseline

These are launch requirements, not later improvements:

- Terms of service
- Privacy policy
- Explicit consent for verification image collection
- Retention rules for verification media and abuse reports
- Admin role-based access controls
- Audit logging for sensitive admin actions
- Secure object storage permissions
- Rate limiting on auth, profile updates, reports, and chat actions
- Content reporting workflow
- Basic abuse escalation procedure

Recommended policy decisions to lock early:

- Minimum age policy
- Verification review standard
- Photo moderation standard
- Chat unlock rule
- Verification asset retention period
- Block and report response times

## 11. Release Path

### Stage 1: Internal Build

Audience:

- Team only

Goal:

- Validate flows and technical architecture before any external users

### Stage 2: Internal Alpha

Audience:

- Friends, trusted testers, internal supporters

Goal:

- Validate onboarding, profile creation, verification flow, and recommendations

### Stage 3: Closed Beta

Audience:

- Controlled invite-only users in selected cities or demographics

Goal:

- Validate trust, chat quality, match relevance, moderation load, and retention

### Stage 4: Production Launch

Audience:

- Public but still constrained and intentionally paced

Goal:

- Launch a stable product with support, analytics, and operational control

## 12. Phase Plan

### Phase 0: Product Definition and Setup

Duration:

- Weeks 1-2

Objectives:

- Freeze MVP scope
- Define brand direction and product tone
- Finalize audience, launch city strategy, and trust-first positioning
- Set up repos, environments, and task management

Deliverables:

- Product requirement document
- Information architecture
- Core user flow maps
- Initial design system direction
- Repo setup
- CI/CD skeleton
- Environment variable matrix

Exit criteria:

- Team agrees on first production scope
- Designer and developer can begin sprinted execution

### Phase 1: Brand, UX, and Engineering Foundation

Duration:

- Weeks 3-5

Objectives:

- Create the foundational user experience and engineering base

Deliverables:

- High-fidelity flows for onboarding, profile, verification, recommendation feed, chat, and reporting
- Brand kit, UI components, and illustration style
- NestJS skeleton with module boundaries
- PostgreSQL schema v1
- Firebase Auth integration
- Flutter app shell
- Admin shell
- Landing page shell

Exit criteria:

- A user can sign in and reach an app shell
- Admin and web shells are deployable

### Phase 2: Accounts, Profiles, and Media

Duration:

- Weeks 6-8

Objectives:

- Make account creation and profile completion solid

Deliverables:

- User record creation and session handling
- Profile edit and save flows
- Photo upload to S3
- Profile completeness logic
- Preference capture
- Landing page v1 with waitlist form
- Basic event tracking for acquisition and signup funnel

Exit criteria:

- A user can complete a functional profile
- Marketing can collect and segment waitlist leads

### Phase 3: Verification, Safety, and Admin Core

Duration:

- Weeks 9-11

Objectives:

- Build the trust layer before real matching and chat scale

Deliverables:

- Selfie verification upload flow
- Verification review queue in admin
- Verification decision states and badge
- Report and block flows
- Moderation case model
- Admin login and permissions
- Audit logs for admin actions

Exit criteria:

- The team can review verification requests and abuse issues without developer intervention

### Phase 4: Recommendations and AI Profile Assistant

Duration:

- Weeks 12-15

Objectives:

- Deliver the core differentiated product experience

Deliverables:

- AI bio improvement
- Profile suggestions and quality score
- Compatibility scoring service
- Curated daily recommendation generation
- Recommendation feed UI
- Recommendation analytics

Implementation guidance:

- Start with weighted rules, not machine learning
- Score on profile quality, intent fit, age preference, city, interests, and verification trust
- Generate matches in batches once or twice daily

Exit criteria:

- Test users receive believable daily recommendations
- AI usage is helpful, bounded, and budgeted

### Phase 5: Chat, Notifications, and Realtime

Duration:

- Weeks 16-18

Objectives:

- Enable safe direct interaction once matching is stable

Deliverables:

- One-to-one chat
- Conversation creation rules
- Delivery status and read receipts
- Push notifications
- Optional typing indicators
- Chat-level block enforcement
- Report-from-chat flow

Exit criteria:

- Matched users can message reliably
- Safety actions stop future contact immediately

### Phase 6: Beta Hardening and Operational Readiness

Duration:

- Weeks 19-21

Objectives:

- Prepare the system for closed beta

Deliverables:

- Error tracking
- Production logging
- Analytics dashboard
- Backup checks
- Performance review
- Rate limiting
- Admin moderation workflow improvements
- Support templates and incident playbooks

Exit criteria:

- The team can monitor and support a beta launch in real time

### Phase 7: Closed Beta Launch

Duration:

- Weeks 22-23

Objectives:

- Launch to a controlled audience and collect evidence

Deliverables:

- Beta waitlist segmentation
- Invite process
- Beta onboarding emails and content
- Daily metrics review
- Bug triage loop
- User feedback collection

Exit criteria:

- Core flows are stable under real use
- No critical trust or safety gaps remain open

### Phase 8: Production Launch Prep and Go-Live

Duration:

- Week 24

Objectives:

- Move from beta confidence to production launch

Deliverables:

- Production release candidate
- Final legal and content review
- App store submission package
- Launch landing page
- Launch dashboard
- Rollback plan
- Go-live checklist

Exit criteria:

- Team completes go/no-go review and approves release

### Phase 9: Post-Launch Stabilization

Duration:

- Weeks 25-26

Objectives:

- Protect production quality during the first real wave of usage

Deliverables:

- Daily bug triage
- Support issue tracking
- Retention review
- Match quality review
- Moderation load review
- Release 1.1 fixes

Exit criteria:

- Product is stable enough for broader acquisition

## 13. Sprint Sequence

Sprint 1:

- Scope lock
- Product flows
- Repo setup
- Environment setup

Sprint 2:

- Design system
- Backend skeleton
- Flutter shell
- Admin shell
- Landing shell

Sprint 3:

- Auth
- User creation
- Session handling
- Core navigation

Sprint 4:

- Profile fields
- Photo upload
- Preference capture
- Waitlist page

Sprint 5:

- Verification flow
- Admin verification review
- Roles and permissions

Sprint 6:

- Reporting
- Blocking
- Audit logs
- Basic moderation queue

Sprint 7:

- AI profile assistant
- Profile quality score
- Recommendation scoring rules

Sprint 8:

- Recommendation generation
- Recommendation feed
- Analytics instrumentation

Sprint 9:

- Chat backend
- Chat UI
- Notification plumbing

Sprint 10:

- Read receipts
- Push notifications
- Chat safety enforcement

Sprint 11:

- Monitoring
- Hardening
- Backup and restore checks
- Support workflows

Sprint 12:

- Closed beta launch
- Production prep
- Go-live decision

## 14. Production Infrastructure Checklist

Before production:

- Domain configured
- SSL certificates active
- Production database provisioned
- S3 buckets separated by environment
- Secrets stored securely
- CI/CD pipeline restricted by environment
- Database migrations automated
- Staging deploy pipeline working
- Production deploy and rollback tested
- Backups verified
- Logging and alerts configured
- Sentry connected to backend, admin, and mobile

## 15. Quality Strategy

### What Must Be Tested

- Sign up and login
- Profile creation and editing
- Image upload
- Verification submission and approval
- Recommendation generation and display
- Chat creation and message delivery
- Block and report flows
- Notification delivery
- Admin review workflows

### Testing Approach for a 1-Developer Team

- Unit test critical backend services
- Add integration tests for auth, profile, verification, matching, and chat APIs
- Use manual QA scripts for full user journeys
- Run smoke tests on every staging deploy
- Maintain a short but strict regression checklist before every release

## 16. Analytics and KPIs

Track from day one:

- Landing page conversion rate
- Waitlist signup rate
- Signup completion rate
- Profile completion rate
- Verification submission rate
- Verification approval rate
- Recommendation open rate
- Match interest rate
- Conversation start rate
- 7-day retention
- Report rate per active user
- Median moderation resolution time

Production health metrics:

- API error rate
- Crash-free sessions
- Notification delivery success
- Upload failure rate
- Message delivery latency

## 17. Go/No-Go Gates

Do not move from internal alpha to closed beta unless:

- Verification workflow is functional
- Block and report flows work end-to-end
- The app survives basic real-device testing
- Admins can review and act on cases

Do not move from closed beta to production unless:

- No critical auth, chat, or verification bugs are open
- Crash rate is acceptable
- Support response process exists
- Privacy and legal pages are live
- Rollback path is tested

## 18. Biggest Risks

### Risk 1: The scope is too large for 1 developer

Mitigation:

- Ruthlessly hold the first release to the must-ship list
- Push premium, advanced ranking, and extra AI to later releases

### Risk 2: Verification and moderation become too manual

Mitigation:

- Start with small launch volume
- Give the admin panel fast review workflows
- Use clear queues and status definitions

### Risk 3: Match quality feels weak

Mitigation:

- Narrow the launch geography and audience
- Require higher-quality profiles before recommendation eligibility
- Review match outcomes every week

### Risk 4: Marketing brings in users before the product is stable

Mitigation:

- Gate acquisition behind beta readiness
- Keep waitlist growth active, but pace invites intentionally

### Risk 5: Production operations become fragile

Mitigation:

- Use managed services
- Keep infrastructure simple
- Test backups, deploys, and rollback before public launch

## 19. Immediate Next Steps

This week:

- Approve this production plan
- Freeze the must-ship MVP feature list
- Choose Android-first or dual-platform beta strategy
- Decide the AI provider and monthly budget cap
- Decide the beta launch city or segment
- Create the backlog from phases and sprints
- Start Phase 0 deliverables

## 20. Recommended Output Files After This Plan

The next practical documents to create are:

- Product requirements document
- User flow document
- Design system starter
- Backend module and schema document
- Sprint backlog
- Production launch checklist
- Beta support and moderation SOP
