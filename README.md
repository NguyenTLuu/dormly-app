# Dormly Mobile

Dormly is an Expo and React Native app for managing dormitory life and operations. Students can view their room and invoices, submit tickets and transfer requests, and read announcements and notifications. Staff and admins handle operational work such as resident records, room assignments, tickets, incidents, and transfers. Admins also have a separate console for account and system administration.

The app uses TypeScript, Expo Router, NativeWind, TanStack Query and Axios. It uses Expo SecureStore for session storage.

## Local development

Use Node.js 22.13 or later in the 22.x release line and npm 11. The validation baseline used Node.js 22.20.0 and npm 11.14.1. Install from the existing lockfile.

```sh
npm ci
```

Copy `.env.example` to `.env.local` and replace the placeholder `EXPO_PUBLIC_API_URL` with your Dormly backend base URL. The client adds the `/api/...` paths. Use a URL reachable from the Expo runtime. Keep credentials out of `EXPO_PUBLIC_*` variables because Expo embeds them in the client bundle.

```sh
npm start
```

Use `npm run android`, `npm run ios`, or `npm run web` to open Expo for a specific platform using your local setup.

## Project layout

| Path | Purpose |
| --- | --- |
| `src/app` | Expo Router entries, layouts, redirects and guards. Entries load screens from their owning features. |
| `src/features` | Screens, business components, hooks, API modules, types and query key factories organized by feature. |
| `src/components` | Shared UI, forms, data display, feedback and header/layout components. |
| `src/services/api`, `src/services/storage` | Shared Axios transport, API envelope, and secure session storage. |
| `src/providers` | Authentication, notifications, and shared React Query client. |
| `src/navigation`, `src/permissions` | Navigation compatibility and role policies. |
| `src/theme` | Dormly Everyday tokens and theme exports used by NativeWind and React Native components. |
| `tests` | Automated checks using the Node.js test runner. |
| `patches` | Compatibility patches applied by npm `postinstall`. |

## Navigation and roles

`USER` accesses Student at `/student`. `STAFF` and `ADMIN` access Operations at `/operations`. `ADMIN` accesses the Admin Console at `/admin`. Legacy routes remain available for older links. `/admin/system` and its legacy alias `/admin-details/system` use the Operations stack. Staff can open the restricted screen, while the system administration data and actions require Admin access. The backend enforces authorization on requests.

## Validation

```sh
npm run typecheck
npm run lint -- --no-cache
npm test
```

Run one test file with `node --test tests/design-tokens.test.cjs`.
