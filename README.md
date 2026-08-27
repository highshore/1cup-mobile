# 1 Cup English mobile

Native iOS/Android client for the existing 1 Cup English product. It uses Expo SDK 57, Expo Router, strict TypeScript, and the same Supabase Auth/Postgres/Storage/Edge Functions as `../1cup-web`.

## Setup

1. Use Node 22.13+ or Node 24.3+ (Node 23 is not supported by React Native 0.86).
2. Copy `.env.example` to `.env.local`.
3. Copy only the existing web project's public Supabase URL and anon/publishable key into the matching `EXPO_PUBLIC_*` values. Never copy the service-role key or any payment/Kakao/AI/SMS secret.
4. Run `npm install` and `npm run check`.
5. Run `npm run ios` or `npm run android`.

## Run and test locally

Use the same iPhone Simulator installed with Xcode that Flutter uses:

```bash
cd /Users/ksk/Desktop/1cup-mobile
nvm use
npm install
npm run check
npm run ios
```

`npm run ios` starts the Expo development server and opens the most recently used iPhone Simulator. On its first run, Expo CLI downloads and installs the matching Expo Go build in that simulator. The equivalent interactive workflow is `npm start`, followed by `i` for iOS, `a` for Android, or `w` for a browser. Code changes refresh in the running app automatically.

For a physical iPhone, use an Expo development build for SDK 57. The App Store version of Expo Go may target a different SDK and is intended for quick learning rather than a production project. The local iPhone Simulator is the quickest testing path for this repository today.

The automated verification command runs strict TypeScript, unit tests, and Expo project diagnostics:

```bash
npm run check
```

The phone OTP flow calls the canonical first-party web APIs, receives a normal Supabase access/refresh token pair, and stores the resulting session in Expo SecureStore. The rest of the implemented customer flows use RLS-safe Supabase queries/RPCs or existing Edge Functions.

## Implemented foundation

- Secure persistent phone OTP authentication, token refresh, app lifecycle handling, and logout.
- Authenticated native tab shell for articles, meetups, vocabulary, messages, and profile.
- Article discovery/reader with bilingual paragraph reveal, guest preview, vocabulary lookup/save, subscriber discussion voting, realtime refresh, loading/error/empty states, and pull-to-refresh.
- Meetup discovery/detail and entitlement-aware join/leave.
- Vocabulary deck discovery/create/follow and deck contents.
- Conversation list, realtime message room, and sending.
- Profile/network connections, public member cards, mutual-like flow, and DM creation.
- Notifications, read state, customer feedback, and subscription entitlement display.

See [`docs/feature-parity-audit.md`](docs/feature-parity-audit.md) for the complete route audit, backend map, exclusions, implementation status, and blockers that need additive backend/product decisions.

## Security boundaries

- The Expo bundle contains only the public Supabase client key.
- RLS remains enabled and authoritative.
- Discussion votes use the `discussion-vote` Edge Function; private vote rows are never written directly.
- Phone OTP creation/verification stays server-side.
- Store billing, native Kakao callback exchange, cookie-only protected APIs, push-token schema, and native transcript capture are not bypassed or emulated insecurely.
