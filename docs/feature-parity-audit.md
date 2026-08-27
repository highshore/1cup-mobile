# 1cup mobile feature-parity audit

Audited against `../1cup-web` on 2026-08-27. The Next.js app and its Supabase migrations are the product and security source of truth.

## Current architecture

- Next.js 16 App Router web client, React 19, TypeScript, styled-components.
- Supabase is authoritative for Auth, Postgres, Realtime, Storage, RPCs, and Edge Functions.
- The browser client uses `@supabase/ssr`; server routes use cookie-backed server clients or a server-only service-role client.
- Customer auth supports Korean phone OTP (Kakao AlimTalk/SMS through first-party Next.js routes) and Kakao OAuth. Phone verification returns a normal Supabase session. Kakao intentionally uses a first-party web callback to avoid browser navigation to the raw Supabase Auth host.
- Legacy Firebase remains only for old article media. No mobile Firebase client should be added.
- Sensitive operations stay behind Next.js APIs or Edge Functions: OTP delivery, Kakao reconciliation, payment, article ingestion, discussion voting, messaging system operations, speech/AI evaluation, transcript copilot, and account deletion.

## Route classification and parity matrix

Status values are `complete`, `in progress`, `planned`, `blocked by backend/product decision`, or `excluded`.

| Feature | Web route | Class | Mobile? | Backend dependency | Existing reusable logic | Mobile status |
|---|---|---|---|---|---|---|
| Landing/marketing home | `/`, `/home`, `/new-home` | Public marketing plus discovery | Partial | `home_stats`, `articles`, meetups | topic/meetup mapping | Complete: authenticated discovery, no marketing replica |
| Sign in | `/auth` | Customer auth | Yes | `/api/phone-otp/send`, `/verify`, Supabase Auth | OTP timing/validation | Complete for phone OTP |
| Kakao callback | `/auth/kakao/start`, `/kakao_callback`, `/auth/callback` | Auth infrastructure | Yes | Kakao, Supabase Auth, `kakao-login` | first-party OAuth constraints | Blocked by native callback contract |
| Onboarding | global wizard | Customer account | Yes | `users`, Auth metadata | onboarding fields and rules | Planned |
| Article reader | `/article/[articleId]` | Core customer content | Yes | `articles`, dictionary tables, `user_vocabulary` | article JSON parsing | Complete for core reading/translation |
| Article vocabulary save | article reader | Core learning | Yes | `save_vocabulary_term` RPC | RPC contract | Complete |
| Discussion voting | article reader | Subscriber interaction | Yes | `discussion-vote` Edge Function, stats/votes | Edge Function contract | Complete |
| Meetup list | `/meetup` | Customer/community | Yes | `meetups`, participants, articles, public users | Supabase mappings | Complete for discovery |
| Meetup detail/join/leave | `/meetup/[id]` | Customer/community | Yes | meetups, participants, subscription entitlement | membership rules | Complete for core participation |
| Meetup leaderboards | `/leaderboard` | Customer/community | Yes | `/api/meetup/leaderboards`, celebrations | public API shapes | Planned |
| Public member profile | `/profile/[uid]` | Customer/network | Yes | public profile API, profile-like RPCs, reports, meetups | response types | Planned |
| Connections | `/profile/connections` | Customer/network | Yes | `mutual_profile_friends` RPC | RPC contract | Complete |
| Like/connect to member | public profile | Customer/network | Yes | `toggle_profile_like` RPC | RPC contract | Complete |
| Direct messages | `/messages`, `/messages/[conversationId]` | Customer/network | Yes | chat RPCs/tables, Realtime | chat service/types | Complete for text DMs |
| Block/unblock | conversation/profile | Customer safety | Yes | `user_blocks`, chat RPC rules | chat service | Planned |
| Notifications inbox | `/notifications` plus header dropdown | Customer account | Yes | system conversation/messages, notification reads | chat notification service | Complete |
| Own profile | `/profile` | Customer account | Yes | `users`, Storage, Auth, payments/reports | profile field mapping | Complete for identity/entitlement; editing planned |
| Edit avatar/profile | `/profile` | Customer account | Yes | `users`, existing avatar storage convention | validation/field set | Planned |
| Login identity linking | global prompt/profile | Customer account | Yes | OTP + `/api/account/link-phone` | identity rules | Blocked: API is cookie-only |
| Referral details/share | `/profile` | Customer growth | Yes | referral fields/RPC | profile rules | Planned |
| Subscription status/cancel | `/profile` | Customer account | Yes | users, payment Edge Function | entitlement fields | Planned (status only) |
| Purchase membership | `/payment`, `/payment/result` | Customer purchase | Yes, native-compliant | payment function, Payple, store billing | entitlement model | Blocked by App Store/Play billing decision |
| Vocabulary decks | `/vocabulary` | Core learning | Yes | vocabulary deck tables/RPC | mapping and ownership rules | Complete for discovery/create/follow |
| Deck detail/edit/follow | `/vocabulary/decks/[deckId]` | Core learning | Yes | deck/item/dictionary tables, `save_vocabulary_term` | query contracts | In progress: view/follow complete; edit/search pending |
| Spaced-repetition study | `/vocabulary/study`, `/study/[deckId]` | Core learning | Yes | preferences/cards/reviews, FSRS logic | `ts-fsrs`, route algorithms | Blocked: current APIs are cookie-only |
| Speaking test | `/speaking-test` | Core learning | Yes | question bank, evaluation/history APIs, OpenAI | test state machine | Blocked: current protected APIs are cookie-only |
| Transcript recording | `/transcript` | Customer learning/community | Yes | Soniox temporary token, transcripts | transcript hooks/types | Planned after audio architecture review |
| Transcript detail/report | `/transcript/[id]`, `/report/user` | Customer learning | Yes | transcripts, speaking reports, copilot API | report mapping | Planned; copilot API is cookie-agnostic but needs authorization audit |
| Legacy report lab | `/report` | Ambiguous/internal prototype | No | browser speech/audio | none suitable | Excluded pending product confirmation |
| CEFR classifier | `/cefr` | Public utility | No | `cefr`, `cefr_runs`, CEFR Edge Function | classifier logic | Excluded: not normal logged-in flow |
| Video library | `/library` | Public content prototype | No for initial release | static video catalog | static data | Excluded: links to coming-soon shadow page |
| Shadow learning | `/shadow` | Coming soon | No | none active | none | Excluded: web itself is coming soon |
| Feedback | `/feedback` | Customer support | Yes | feedback API/table | request shape | Complete |
| Blog | `/blog`, `/blog/[id]` | SEO/marketing content | No | blog tables | none needed | Excluded by brief |
| Guide | `/guide` | Public marketing/help | No | static | none | Excluded by brief |
| Policies | `/policy/[type]` | Legal | Link externally | static web content | canonical URLs | Planned as external links |
| Non-Korean application | `/non-korean-applicants` | Public acquisition/application | No | application table | none | Excluded by brief |
| AI tutor demo | `/ai-tutor-demo` | Developer/demo | No | ElevenLabs widget | none | Excluded |
| Admin portal and tools | `/admin/**` | Admin/internal | No | service role, admin APIs/functions | none | Excluded by brief |
| Growth redirect | `/r/[trackingCode]` | Marketing infrastructure | No screen | referral attribution/cookie | canonical web link | Excluded from UI |

## Customer-facing feature inventory

1. Phone/Kakao authentication, persistent session, logout, identity linking, and onboarding.
2. Discover and read bilingual articles with audio/timestamps, figures, vocabulary definitions/saving, pronunciation keywords, discussion prompts, subscriber gating, and voting.
3. Browse meetup events, inspect details/location/participants, join or leave according to entitlement/capacity rules, view assigned articles and transcripts, and see leaderboards/celebrations.
4. Manage a public profile, avatar, personal details, network connections, likes, DMs, blocks, notifications, referrals, subscription status, cancellation, and account deletion.
5. Manage personal/public vocabulary decks, search dictionary entries/forms, save meanings, follow decks, and study via spaced repetition with preferences/review history.
6. Record/view transcripts, consume speaking reports, use the transcript copilot, and complete a recorded speaking test with attempt history.
7. Submit customer feedback.

## Backend dependency map

| Domain | Tables/views | RPCs | Server/Edge boundary |
|---|---|---|---|
| Identity/profile | `users`, `public_users`, `user_auth_identities` | `current_uid`, `current_user_row`, `link_identity_to_profile` | phone OTP APIs, Kakao callback/`kakao-login`, `account-delete` |
| Articles | `articles`, `article_vocabulary`, `dictionary_entries`, `dictionary_entry_forms`, `dictionary_meanings`, `user_vocabulary`, discussion stats/private votes | `save_vocabulary_term` | `admin-article` (admin only), `discussion-vote` (customer) |
| Meetups | `meetups`, `meetup_participants`, `meetup_articles`, `public_users`, `user_first_paid` | — | public meetup APIs where aggregation is needed |
| Network/chat | `profile_likes`, `conversations`, `conversation_members`, `messages`, `user_blocks`, `notification_reads` | `toggle_profile_like`, `mutual_profile_friends`, `get_or_create_dm`, `chat_conversation_summaries`, `get_dm_messaging_status`, notification RPCs | `messaging` for privileged/system actions |
| Vocabulary | deck/item/follow tables, dictionary tables, study preferences/cards/review events | `ensure_personal_vocabulary_deck`, `save_vocabulary_term`, `record_vocabulary_review` | current study queue/preferences/review Next APIs |
| Speech | `transcripts`, `speaking_reports`, speaking test question/attempt/response tables | — | Soniox token, transcript copilot, speaking evaluate/history APIs, `speaking-reports` |
| Subscription | `users`, `payment_orders`, `payment_cancellations`, `billing_stops`, referrals | referral validation RPCs | `payment` Edge Function and Payple web flow |
| Support | `feedback` | — | feedback API |

All client access must continue to rely on RLS. `article_discussion_votes` and processing jobs are deliberately private; service-role credentials must never enter the Expo bundle.

## Proposed Expo Router navigation

```text
app/
  _layout.tsx                 providers + root stack
  index.tsx                   session-aware entry
  (auth)/login.tsx
  (app)/(tabs)/
    home.tsx                  article discovery
    meetups.tsx
    vocabulary.tsx
    messages.tsx
    profile.tsx
  article/[articleId].tsx
  meetup/[id].tsx
  messages/[conversationId].tsx
  profile/[uid].tsx
  profile/connections.tsx
  vocabulary/decks/[deckId].tsx
  vocabulary/study/[deckId].tsx
  notifications.tsx
  speaking-test.tsx
  transcript/index.tsx
  transcript/[id].tsx
  report/user.tsx
  feedback.tsx
  payment.tsx
```

## Shared-code boundaries

- Share or extract plain TypeScript database types, JSON parsers, validation, API request/response types, entitlement rules, FSRS scheduling, and date/text utilities.
- Keep Supabase query services platform-neutral where they rely only on `supabase-js`.
- Keep Next cookie clients/server secrets and Expo SecureStore/AppState handling platform-specific.
- Do not share styled-components DOM UI. Mobile uses React Native primitives and reusable native components.
- Do not restructure the web repository until repeated cross-platform logic justifies a package; this mobile app initially mirrors stable contracts in `src/types` and `src/services`.

## Risks and blockers

1. Kakao's web callback establishes cookie state and has no safe native token handoff. A dedicated app callback/token-exchange design is required and must preserve the existing Kakao app audience validation.
2. Vocabulary study and speaking-test APIs authenticate only through Next.js cookies. They need additive Bearer-session support or equivalent Edge Functions before native parity.
3. Payple web checkout cannot be assumed compliant for digital membership in iOS/Android. Store billing and backend entitlement reconciliation require a product/legal decision.
4. Push tokens/device registrations do not exist in the current schema. Native push requires an additive RLS-protected device-token model and delivery worker.
5. Transcript capture depends on browser-specific media/Soniox behavior and needs a native audio/background lifecycle design.
6. No generated `Database` TypeScript type is committed in the web app. Mobile uses explicit narrow row types until the linked project type generation workflow is agreed.
7. The empty `20260820163355_article_reader_paywall.sql` migration means reader gating currently lives mostly in UI/business logic; direct table reads remain public. The mobile UI must match entitlement behavior, but this is not a strong confidentiality boundary.

## Recommended first vertical slice

Phone OTP login → hydrate the existing `current_user_row` profile → load published article discovery → open a bilingual article → save a vocabulary term through `save_vocabulary_term` → invoke subscriber-only discussion voting through the existing Edge Function → confirm the saved term from the same `user_vocabulary` table used by web.

This slice exercises native session persistence, RLS, shared customer data, JSON content rendering, an ownership-safe RPC, and a privileged Edge Function without requiring a schema change.
