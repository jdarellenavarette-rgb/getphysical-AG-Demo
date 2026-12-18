# Phone builds (iPhone and Android)

The phone app is built in the cloud with Expo's build service (EAS). Nothing needs a Mac. Two kinds of build are set up in `apps/mobile/eas.json`:

| Profile      | What you get                                                                                 | Who can install it                                                                                                 |
| ------------ | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `preview`    | An Android `.apk` you can send to anyone, and an iPhone build for phones you have registered | Testers. Android: anyone with the link. iPhone: only phones registered with `eas device:create` (up to 100 a year) |
| `production` | Store builds, version number raised automatically                                            | Everyone, once uploaded to TestFlight / Google Play                                                                |

## What the phone build adds over the web app

- **Recording continues with the screen locked.** When someone starts a run, walk or ride, the app asks once for "Always" location access. With it, the route keeps recording while the phone is locked or in a pocket; Android shows a "Recording your activity" notification while it does. Without it, the app records only while on screen and says so.
- **Push notifications for messages.** After sign-in the app asks once to send notifications. Direct messages, a business's replies, broadcasts and automatic reminders (pass ending, welcome, event reminders) then arrive as notifications; tapping one opens Messages. Signing out stops them on that phone.

## One-time setup (owner)

1. **Expo account.** Create one at expo.dev (free plan is enough to start: a limited number of builds a month).
2. **Link the project.** On a computer with Node 20 and pnpm:

   ```bash
   cd apps/mobile
   npx eas-cli@latest login
   npx eas-cli@latest init
   ```

   `init` writes the project id into `app.json` (`extra.eas.projectId`). Commit that change: push notifications only work in builds that have it.

3. **Settings the app needs** (same values as the web app on Vercel; these are public keys, never the service-role key):

   ```bash
   npx eas-cli@latest env:set --environment preview --environment production --visibility plaintext --name EXPO_PUBLIC_SUPABASE_URL --value "https://<project-ref>.supabase.co"
   npx eas-cli@latest env:set --environment preview --environment production --visibility plaintext --name EXPO_PUBLIC_SUPABASE_ANON_KEY --value "<anon key>"
   npx eas-cli@latest env:set --environment preview --environment production --visibility plaintext --name EXPO_PUBLIC_MAPS_API_KEY --value "<geoapify key>"
   ```

4. **Apple** (iPhone builds): an Apple Developer Program membership (USD 99 a year). The first `eas build` asks you to sign in to Apple and creates the certificates and the push-notification key for you.
5. **Google** (Play Store only; test `.apk` files need nothing): a Google Play developer account (USD 25 once).

## Making a test build

```bash
cd apps/mobile
npx eas-cli@latest build --profile preview --platform android
```

When it finishes, the build page shows a link and a QR code to install it on an Android phone.

For iPhones, register each tester's phone first, then build:

```bash
npx eas-cli@latest device:create
npx eas-cli@latest build --profile preview --platform ios
```

## Store builds

```bash
npx eas-cli@latest build --profile production --platform all
npx eas-cli@latest submit --platform ios
npx eas-cli@latest submit --platform android
```

`submit --platform ios` puts the build on TestFlight; from there you can invite up to 10,000 testers by email before going to the App Store.

## Before submitting to the stores

- **Apple sign-in** must be switched on in Supabase (Authentication → Providers → Apple), because the app offers Google sign-in. The button is already in the app.
- **Background location.** Google Play asks for a short video and a reason for "Allow all the time" location. Reason to give: _the app records the route of a run, walk or ride the user starts, including while the screen is locked; location is not used at any other time._ Apple asks the same question in App Review.
- **Privacy labels.** Both stores ask what data is collected: account details, location (only while recording), photos the user posts, messages, and workout records. None of it is sold or used for ads.

## Checking on a real phone

Things the automated tests cannot cover. Try each on one iPhone and one Android phone:

1. Start a run, lock the phone, walk for five minutes, unlock: the time and distance include the locked minutes, and the map shows the whole route.
2. Refuse "Always" location: recording works with the screen on, and the app explains that it stops when the screen locks.
3. From the web app or a second phone, send a message to the test account while its app is closed: a notification arrives; tapping it opens Messages.
4. Sign out, then send another message: no notification arrives.
