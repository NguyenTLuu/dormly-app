# Dormly Mobile

Dormly is an Expo and React Native app for managing dormitory life and operations. Students can view their room and invoices, submit tickets and transfer requests, and read announcements and notifications. Staff and admins handle operational work such as resident records, room assignments, tickets, incidents, and transfers. Admins also have a separate console for account and system administration.

## Local development

Use Node.js 22 and npm 11, the versions used for the current validation baseline. Install from the existing lockfile.

```sh
npm ci
```

Set `EXPO_PUBLIC_API_URL` in `.env.local` to the base URL of the Dormly backend for your environment. The client adds the `/api/...` paths. Use a URL reachable from the runtime running Expo. Expo embeds `EXPO_PUBLIC_*` values in the client bundle, so use this variable for the API URL and keep credentials out of it.

```sh
npm start
```

Use `npm run android`, `npm run ios`, or `npm run web` to open Expo for a specific platform using your local setup.

## Project layout

| Path | Purpose |
| --- | --- |
| `src/app` | Expo Router entries, layouts, guards, and screens. `(user)` is Student, `(admin)` is Operations for Staff and Admin, and `(admin-console)` is the Admin Console. |
| `src/components` | Shared UI and feature components, including headers and screen implementations. |
| `src/services/api`, `src/services/storage` | Shared Axios transport, API envelope, and secure session storage. |
| `src/providers` | Authentication, notifications, and shared React Query client. |
| `src/api`, `src/auth`, `src/hooks`, `src/lib`, `src/types`, `src/utils` | Domain API modules, token utilities, data hooks, notification read storage, types, and helpers. |
| `src/theme` | Dormly Everyday tokens and theme exports used by NativeWind and React Native components. |
| `tests` | Automated checks using the Node.js test runner. |
| `patches` | Compatibility patches applied by npm `postinstall`. |

## Validation

```sh
npm run typecheck
npm run lint -- --no-cache
npm test
```

Run one test file with `node --test tests/design-tokens.test.cjs`.
