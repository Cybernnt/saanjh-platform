# SAANJH Codex UI Build Brief

This document is the single source of truth for using Codex to build SAANJH's first production-ready MVP.

It combines:

- product scope
- UI direction
- screen-by-screen behavior
- admin and marketing surfaces
- design system guidance
- implementation order
- a Codex-ready execution brief

## 1. What Codex Is Building

SAANJH is a trust-first, relationship-focused dating platform for Indian users who want meaningful, long-term connections rather than swipe-heavy casual engagement.

Codex should build:

- a Flutter mobile app
- a NestJS backend
- a React admin dashboard
- a Next.js marketing site
- launch-ready moderation, verification, and analytics support

This is not a casual dating app. It must feel calm, sincere, safe, and intentional.

## 2. Team Context

The product is being built by a 3-person team:

- 1 developer
- 1 UI/UX and graphic designer
- 1 marketing head

This means Codex must optimize for:

- clean architecture without unnecessary complexity
- managed infrastructure
- realistic MVP scope
- interfaces that are elegant but straightforward to implement
- admin operations that work without a large support team

## 3. Product Principles

Codex must preserve these principles throughout the build:

- verification is core, not optional
- curated recommendations are better than infinite swiping
- trust signals must be visible and meaningful
- AI assists the user but never impersonates them
- reporting and blocking must be easy and effective
- the tone must feel relationship-first, not hookup-first
- safety and privacy must be visible in both interface and workflow

## 4. Platforms To Build

### Mobile App

Primary surface for members.

Must include:

- onboarding
- sign in
- profile creation
- verification
- curated daily matches
- profile detail
- chat
- block and report
- notifications
- profile and settings

### Admin Dashboard

Internal surface for trust, moderation, and operations.

Must include:

- verification review queue
- moderation and reports queue
- member search and profile review
- metrics dashboard
- alerting and platform health snapshot

### Marketing Site

Public surface for acquisition and early trust.

Must include:

- landing page hero
- why SAANJH
- how it works
- safety section
- FAQ
- waitlist / early access form

## 5. Visual Direction

The UI should feel:

- calm
- premium
- trustworthy
- warm
- editorial
- modern, but not flashy

It should not feel like:

- a neon dating app
- a gamified swipe machine
- a generic SaaS dashboard
- a loud consumer social network

### Color System

Use a grounded premium palette:

- `#F7F1E8` warm ivory base
- `#E8D7BC` sandstone surfaces and dividers
- `#184C4A` deep teal primary buttons and active states
- `#2E6158` muted forest secondary emphasis
- `#C9983E` soft saffron highlights and premium accents
- `#24313A` charcoal body text
- `#FFFFFF` white cards when needed
- `#EEF5F3` soft success backgrounds
- `#FFF5E7` gentle warning backgrounds
- `#FDEDED` soft danger backgrounds

### Typography

Use two type families only:

- Display / editorial headings: `Cormorant Garamond` or `Fraunces`
- UI text: `Manrope` or `DM Sans`

Rules:

- large display headings for welcome, marketing, and major section titles
- UI labels, body text, forms, and tables should use the sans family
- body text should stay readable and calm
- avoid overly condensed or hyper-tech fonts

### Radius, Borders, and Shadows

- cards: 20px to 28px radius on mobile, 16px to 24px on web
- inputs: 14px to 18px radius
- chips: pill radius
- borders: soft and low-contrast
- shadows: subtle, warm, and sparingly used

### Illustration and Imagery Direction

- emotionally warm
- grounded and human
- Indian context without becoming costume-like or stereotypical
- premium lifestyle photography or soft illustrated motifs
- botanical linework, light architectural references, and calm natural textures are welcome

## 6. Information Architecture

### Mobile Bottom Navigation

- For You
- Matches
- Chats
- Profile

### Mobile Secondary Flows

- Auth
- Verification
- Profile Edit
- Report / Block
- Notifications
- Settings

### Admin Navigation

- Overview
- Members
- Verifications
- Reports
- Chats
- Moderation
- Analytics
- Alerts
- Settings

### Marketing Site Navigation

- Why SAANJH
- Safety
- How It Works
- FAQ
- Join Waitlist

## 7. UI Board 1: Onboarding, Sign In, Profile Setup

![Board 1: onboarding, sign in, and profile setup](C:\Users\mudit\OneDrive\Documents\saanjh\output\ui-images\saanjh-board-01-onboarding-profile.png)

### 7.1 Welcome / Onboarding Screen

Codex should build a welcome screen with:

- strong display heading for SAANJH
- subcopy focused on meaningful connections and trust
- 2 to 3 trust statements like verified members, privacy first, meaningful matches
- one clear primary CTA: `Get Started`
- discreet legal copy below CTA

Behavior:

- allow multiple onboarding cards or a single welcome state
- keep the CTA fixed near bottom
- do not overload with too much copy

### 7.2 Sign In Screen

Codex should build:

- phone and email toggle
- phone number field with country code
- OTP send action
- optional Google / Apple continuation
- privacy reassurance text
- help access in header

States to support:

- idle
- input validation
- OTP sent
- resend countdown
- login error

### 7.3 Profile Creation Screen

Codex should build profile setup as a multi-step flow, not one overwhelming form.

Core fields:

- profile photo upload
- short bio
- relationship intent
- education
- occupation
- city
- interests
- thoughtful prompts

Guidelines:

- use chips for interests and intent
- use stepper progress
- keep one primary CTA at bottom
- show editable and revisitable structure
- surface profile quality gently, not judgmentally

## 8. UI Board 2: Verification, Curated Matches, Profile Detail

![Board 2: verification, curated matches, and detailed profile](C:\Users\mudit\OneDrive\Documents\saanjh\output\ui-images\saanjh-board-02-verification-matches.png)

### 8.1 Identity Verification Screen

Codex should build:

- selfie guidance frame
- clear explanation of why verification exists
- privacy and review reassurance
- primary CTA to capture selfie
- secondary defer option

Requirements:

- status states: not started, submitted, under review, verified, rejected
- verification badge should not appear until approved
- copy should stress privacy and safety

### 8.2 Curated Daily Matches Screen

This is the heart of the product.

Codex should avoid a swipe casino interface.

Build:

- one featured recommendation at a time
- compatibility score
- verification badge
- relationship intent
- top interests
- 1 primary positive action: `Express Interest`
- 1 soft defer action: `Maybe later`
- 1 dismiss action: `Not a match`
- optional small preview of upcoming matches

Rules:

- recommendations should feel handpicked
- there should be a daily cap
- UI should emphasize quality over quantity
- avoid addictive animation patterns

### 8.3 Detailed Profile Screen

Build a profile detail screen with:

- large photo grid or hero photo plus thumbnails
- age, city, occupation
- compatibility score
- about section
- intent, education, occupation, interests
- trust signals like ID verified, active today, profile reviewed
- one clear CTA: `Express Interest`

Interaction:

- photo browsing
- report access in overflow menu
- no noisy badges beyond what builds trust

## 9. UI Board 3: Conversations, Chat, Safety

![Board 3: conversations, chat, and safety flows](C:\Users\mudit\OneDrive\Documents\saanjh\output\ui-images\saanjh-board-03-chat-safety.png)

### 9.1 Conversations Inbox

Build:

- verified conversation list
- readable preview text
- timestamp
- unread badges
- safe-space reassurance card near top
- search and filter access

Principles:

- calm and uncluttered
- should feel intimate and respectful
- should prioritize recent meaningful threads

### 9.2 Chat Screen

Build:

- member header with verification state
- date separators
- sent and received bubbles
- delivery and read states
- optional suggested opener chip
- encrypted / private reassurance
- input with attachments and mic only if intentionally supported

Rules:

- chat should unlock only after product-defined mutual interest or match rule
- blocking must immediately disable further communication
- report access should be easy but not visually dominant

### 9.3 Safety and Report Flow

Build a respectful action sheet or dedicated report screen with:

- block and report options
- clear explanation of outcomes
- reason list
- optional free text input
- strong confirmation CTA
- confidentiality reassurance

Suggested report reasons:

- inappropriate behavior or language
- fake profile or misleading information
- harassment or bullying
- not here for a serious relationship
- spam or promotion
- other

## 10. UI Board 4: Admin Operations

![Board 4: admin verification, moderation, and analytics](C:\Users\mudit\OneDrive\Documents\saanjh\output\ui-images\saanjh-board-04-admin.png)

### 10.1 Verification Review Queue

Codex should build:

- searchable review table or card queue
- side-by-side selfie and ID / verification artifacts
- status tabs
- approve, reject, review later actions
- reviewer-friendly metadata

Important:

- decisions must be auditable
- admin should not need engineering help for common review actions

### 10.2 Moderation and Reports Queue

Build:

- reported member list
- reason
- severity tag
- status
- assignee
- quick triage actions
- pagination or infinite table only if truly needed

Rules:

- prioritize speed of decision-making
- keep queue readable
- show clear state transitions: open, in review, resolved, dismissed

### 10.3 Analytics and Platform Monitoring

Build:

- signup completion
- verification approval
- report rate
- conversation start rate
- retention
- active members
- simple trend cards
- health table for API, chat, uploads, notifications, database
- recent alerts list

Do not overbuild this into a giant BI tool for MVP.

## 11. UI Board 5: Marketing Site

![Board 5: marketing site hero, trust explanation, and waitlist](C:\Users\mudit\OneDrive\Documents\saanjh\output\ui-images\saanjh-board-05-marketing-site.png)

### 11.1 Landing Hero

Build:

- strong editorial headline
- subcopy about serious, verified, meaningful relationships
- one primary waitlist CTA
- 3 trust proof points
- emotionally grounded image or atmospheric visual

### 11.2 How It Works / Trust Section

Build a clear 3 to 4 step explanation:

- verified, always
- profiles with depth
- curated matches
- safer conversations

This section should explain the product difference cleanly and persuasively.

### 11.3 Waitlist / Early Access Form

Build:

- full name
- phone
- email
- city
- relationship intent
- strong CTA
- privacy reassurance
- FAQ below

The page should be conversion-focused, not overcomplicated.

## 12. Component System Codex Must Build

Codex should create a reusable UI system with:

- primary button
- secondary button
- tertiary text action
- pills and chips
- text fields
- select fields
- text area
- stepper
- profile photo uploader
- trust badge
- compatibility badge
- info card
- conversation row
- message bubble
- report reason row
- analytics stat card
- admin queue table row
- modal / action sheet

## 13. Required States

Codex must design and implement states for:

- loading
- empty
- validation error
- network failure
- no matches today
- verification submitted
- verification approved
- verification rejected
- blocked user
- report submitted
- no conversations yet
- waitlist form success
- admin empty queue
- admin alert state

## 14. Copy Tone

SAANJH copy should sound:

- sincere
- calm
- caring
- clear
- private
- thoughtful

It should not sound:

- loud
- manipulative
- overly flirty
- meme-like
- gamified
- overly corporate

Examples:

- good: `Thoughtful matches, chosen with intention.`
- good: `Your profile helps others understand the real you.`
- good: `Your verification data stays private and is reviewed securely.`
- avoid: `Start swiping now!`
- avoid: `Find hot singles instantly.`

## 15. Accessibility and Usability Rules

Codex must ensure:

- readable contrast
- minimum tappable target sizes
- form errors are clear
- keyboard-safe forms
- screen-reader friendly labels
- simple navigation hierarchy
- consistent primary action placement
- visible status communication

## 16. Data and Product Logic Expectations

Codex should structure the product around these entities:

- User
- Profile
- Photo
- Preference
- VerificationCase
- VerificationAsset
- MatchRecommendation
- MatchAction
- Conversation
- Message
- Report
- ModerationCase
- NotificationLog
- AdminAuditLog

Core API groups:

- auth
- users
- profiles
- verification
- matching
- chat
- reports
- moderation
- notifications
- analytics
- admin
- ai

## 17. Core Feature Rules

Codex must preserve these behaviors:

- verification is optional for account creation but strongly encouraged before receiving full trust visibility
- curated recommendations are generated daily in batches
- no infinite swipe deck
- `Express Interest` is the main positive action
- chat opens only after the defined mutual-interest rule
- blocking ends future interaction immediately
- reporting creates an actionable moderation case
- AI profile help is assistive only

## 18. Suggested Technical Stack

Use:

- Flutter + Dart
- NestJS + TypeScript
- React + Vite + TypeScript for admin
- Next.js for marketing site
- PostgreSQL
- Redis
- Firebase Authentication
- Firebase Cloud Messaging
- Socket.IO
- Amazon S3
- OpenAI or Gemini
- AWS managed services
- Sentry
- CloudWatch

## 19. Build Order For Codex

Codex should build in this order:

### Phase 0

- repo setup
- environment setup
- architecture notes
- design token setup

### Phase 1

- backend skeleton
- Flutter shell
- admin shell
- landing site shell

### Phase 2

- auth
- profile creation
- media upload
- waitlist form

### Phase 3

- verification flow
- admin verification queue
- report and block
- moderation case model

### Phase 4

- AI profile assistant
- compatibility scoring
- curated recommendations

### Phase 5

- chat
- read receipts
- push notifications
- chat safety

### Phase 6

- analytics
- monitoring
- hardening
- launch prep

## 20. Definition Of Done

The MVP is ready when:

- members can sign in, create profiles, verify identity, receive curated matches, and chat safely
- admins can review verification and moderation cases without engineering help
- the marketing site can collect waitlist leads
- errors and platform health are observable
- trust and privacy are visible in both product and operations

## 21. Codex Starter Prompt

Paste this into Codex as the working brief:

```text
Build SAANJH as a trust-first serious dating platform for Indian users seeking meaningful long-term relationships.

Use the attached SAANJH Codex UI Build Brief as the source of truth for:
- visual design
- screen hierarchy
- product behavior
- component system
- admin workflows
- marketing site structure
- MVP scope

Important product rules:
- no swipe-first gimmicks
- curated daily recommendations, not infinite swiping
- verification, trust, moderation, and privacy are launch-critical
- AI assists users but never impersonates them
- block and report flows must work cleanly
- admin operations must be production-usable

Use this stack unless a strong implementation reason requires adjustment:
- Flutter + Dart
- NestJS + TypeScript
- React + Vite + TypeScript for admin
- Next.js for marketing site
- PostgreSQL
- Redis
- Firebase Authentication
- Firebase Cloud Messaging
- Socket.IO
- S3
- AWS managed infrastructure

Work in phases:
1. inspect the repository and determine current state
2. create or validate project structure
3. implement shells and shared design tokens
4. build auth, profile, and verification flows
5. build matching and chat
6. build admin moderation and analytics
7. harden for staging and production

Optimize for a 3-person team with 1 developer.
Prefer maintainable code, clear module boundaries, and realistic launch scope over overengineering.
```

## 22. Final Guidance For Codex

If Codex has to make assumptions, it should prefer:

- calmer interfaces
- fewer features
- stronger trust signaling
- simpler architecture
- clearer admin tools
- staged rollout readiness

The correct SAANJH experience should feel like a thoughtful relationship product built with care, not a noisy engagement machine.
