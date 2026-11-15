# App Engine — SDK Contract (App Developer Reference)

## Overview

Every app receives an `sdk` object as its only prop. This object provides session information, input data, API access, navigation, and lifecycle methods.

```javascript
export default function MyApp({ sdk }) {
  const { session, input, context, api, navigate, close } = sdk;
  // ...
}
```

## `sdk.session`

Session metadata for the current execution.

| Property | Type | Description |
|----------|------|-------------|
| `id` | string | Unique session ID |
| `appId` | string | App definition ID |
| `appSlug` | string | App slug (e.g., `sommatic-mission-control`) |
| `appVersionId` | string | Active version ID that's running |
| `launchMode` | string | How the app was launched: `fullscreen`, `launcher`, `task`, `workflow`, `embedded` |
| `routePath` | string | Current route path (e.g., `/`, `/execution/:id`) |

## `sdk.input`

Input payload provided when the app was launched. Shape depends on the launch context:

- **Standalone launch:** Usually `null` or empty object
- **Task context:** `{ task: { id, assignment, priority, ... }, data: { ... } }`
- **Workflow context:** `{ workflowInstanceId, nodeId, payload: { ... } }`
- **Embedded:** Whatever the host passes as `inputPayload`

## `sdk.context`

Execution context with full metadata.

| Property | Type | Description |
|----------|------|-------------|
| `appDefinition` | object | Full AppDefinition record |
| `appVersion` | object | Full AppVersion record (with build_artifact) |
| `task` | object/null | Task record if launched from a HITL gate |
| `data` | object | Merged input data |

## `sdk.api`

HTTP client for calling backend APIs. All methods return fetch `Response` promises.

### `sdk.api.get(path, params?)`

```javascript
const response = await sdk.api.get('/work-management/task/id', {
  search: taskId,
});
const data = await response.json();
```

- `path`: API path (appended to `apiBaseUrl`)
- `params`: Object converted to URL query string

### `sdk.api.post(path, body)`

```javascript
const response = await sdk.api.post('/work-management/task', {
  title: 'Review document',
  assignment: { user_id: 'user-123' },
});
```

- `body`: JSON-serialized automatically
- Headers: `Content-Type: application/json`

### `sdk.api.patch(path, body)`

```javascript
await sdk.api.patch('/work-management/task', {
  id: taskId,
  status: { id: 3, name: 'completed' },
});
```

### `sdk.api.delete(path)`

```javascript
await sdk.api.delete(`/work-management/task/${taskId}`);
```

## `sdk.loom`

Authenticated client to the Link Loom Cloud backend (`sdk.context.loomCloudBaseUrl`). Every request carries the identity headers of the app session: `Authorization: Bearer <Veripass JWT>`, `x-veripass-organization-identity` and `x-loom-app-session` (read per request, so an offline session reopened online sends its new id). Methods resolve the envelope `result` and reject with `RuntimeHttpError` (`status`, `message`, `body`, `network`).

| Member | Description |
|--------|-------------|
| `get(path, params?, { signal }?)` | GET; `params` become the query string |
| `post(path, body?, { signal }?)` | POST with a JSON body |
| `patch(path, body?, { signal }?)` | PATCH with a JSON body |
| `delete(path, body?, { signal }?)` | DELETE with an optional JSON body |
| `headers()` | The identity headers of the next request |
| `baseUrl` | The Link Loom Cloud backend URL |

## `sdk.backend`

The app's own namespace in the Link Loom Cloud backend: the same client as `sdk.loom`, with every path prefixed by `/apps/<app-slug>/v1`. The host injects it **only** when the app definition declares its namespace in `definition.js`:

```javascript
// definition.js
backend: { namespace: 'stoneos-accounting' },
```

```javascript
const entries = await sdk.backend.get('/journal-entry/by-period', { period });
// GET {loomCloudBaseUrl}/apps/stoneos-accounting/v1/journal-entry/by-period?period=...
```

| Member | Description |
|--------|-------------|
| `get`, `post`, `patch`, `delete` | As in `sdk.loom`, with paths relative to the namespace |
| `headers()` | The identity headers `app-session` routes expect |
| `namespace` | The namespace (the app slug) |
| `prefix` | `/apps/<app-slug>/v1` |
| `baseUrl` | `{loomCloudBaseUrl}/apps/<app-slug>/v1` |

- The namespace must be the app's own slug: the `app-session` handler refuses a session of another app, so a definition naming another namespace gets no `sdk.backend`.
- Paths stay inside the namespace: a path with a `.` or `..` segment (also percent-encoded) or a backslash rejects with `TypeError` before any request.
- The query of `get` is flat: each key becomes one URL parameter, and arrays are joined with commas. A key holding an object, such as the axios form `{ params: { period } }`, rejects with `TypeError` before any request, because it would reach the backend as `[object Object]`.
- The object is frozen. Apps without backend do not receive it; code that must also run on hosts without `sdk.backend` falls back to `sdk.loom` with the full `/apps/<app-slug>/v1` prefix.
- Hosts that build their own `sdk` use `createAppBackend({ loom, appDefinition, appSlug })`, which answers the client or `null`.

## Offline helper (`createOfflineStoreFromSdk`)

For apps that talk to their own namespace (`sdk.backend`) and must keep working with no network: point of sale, jobs, deliveries. `sdk.data` keeps its own cache and outbox for the App Data Store; this helper covers everything else. It needs `sdk.backend`, so the definition must declare `backend: { namespace }`; without it the factory throws.

```javascript
import { createOfflineStoreFromSdk, useOfflineStatus } from '@link-loom/cloud-sdk';

const offline = createOfflineStoreFromSdk(sdk, {
  onApplied: (entry, result) => refresh(entry.path, result),
  onRejected: (entry, error) => notifyPerson(entry.label, error.message),
});

// Read: network first, the last good answer when the network fails.
const { value, source } = await offline.readThrough('menu', () => sdk.backend.get('/menu/all'));

// Write: stored first, sent in order, applied once.
await offline.enqueue({ method: 'POST', path: '/sale', body: sale, label: 'Sale 0042' });

// Status for the connection badge.
const status = useOfflineStatus(offline);
```

| Member | Description |
|--------|-------------|
| `readThrough(key, fetcher)` | Runs `fetcher`, saves the answer as a snapshot and resolves `{ value, source: 'network' \| 'snapshot', saved_at }`. Only network failures, `5xx`, `408`, `429` fall back to the snapshot; a refusal (`4xx`) is thrown as it is. Without a snapshot the original error is thrown. |
| `saveSnapshot(key, value)`, `loadSnapshot(key)`, `removeSnapshot(key)` | Direct access to the snapshots, stored in IndexedDB. |
| `enqueue({ method, path, body, label, clientId })` | Adds a `POST`, `PATCH` or `DELETE` to the ordered outbox and tries to send it. `clientId` is generated when omitted; the app may pass its own to make a screen idempotent. |
| `entries()` | The entries still in the outbox, in order. |
| `retry(clientId)`, `discard(clientId)` | Act on an entry in `failed`: send it again, or drop it. |
| `flush()` | Drains the outbox now (also done on reconnect and on each backoff timer). |
| `status()`, `onStatusChange(listener)` | The status below, and a subscription that answers an unsubscribe function. |
| `start()`, `dispose()` | Connectivity listeners; `start` runs on creation, call `dispose` when the app unmounts. |
| `useOfflineStatus(store)` | The status as React state, also refreshed on `online` and `offline` window events. |
| `clearAllOfflineData()` | Deletes every offline database this helper created on the device (snapshots and outbox); call it when a person signs out of a shared device. |

**Status.** `status()` answers `{ state, online, persistent, pending, failed, lastSyncAt, nextRetryAt, attempts, failures }`.

| `state` | Meaning |
|---------|---------|
| `synced` | Nothing waits to go out. |
| `syncing` | The outbox is being sent. |
| `offline` | There is no network; entries wait. |
| `retrying` | The last attempt failed with a retryable error; `nextRetryAt` says when the next one runs. |
| `attention` | Only refused entries remain; a person must `retry` or `discard` them (`failures` lists `client_id`, `label`, `method`, `path`, `status`, `message`). |

`persistent` is `false` when IndexedDB is not available (private mode, old browsers): the helper then keeps data in memory only, and the app should say so.

**Outbox rules**

- **Order.** Entries go out one at a time in the order they were enqueued; a retryable failure stops the line, so a sale never overtakes the one before it.
- **Idempotency.** Every entry carries a client id, sent in the `x-client-id` header. The backend route must apply a repeated client id once and answer the same result, because a reply lost on the way makes the same entry go out again.
- **Backoff.** Network failures, `5xx`, `408`, `429` and `401` wait: exponential from 1 s to 60 s with jitter (`backoff: { baseMs, maxMs, factor, jitter }` overrides). Reconnecting resets it and flushes at once.
- **Refusals.** Any other `4xx` (validation, conflict, forbidden) marks the entry `failed`, calls `onRejected` and lets the rest of the line continue, so one bad record never holds the register.
- **Scope.** Data is kept per signed-in person, organization and app, so a shared device never mixes users.
- **Offline sessions.** When the host opens an app from its local copy, `sdk.session.id` starts with `offline-`; the outbox does not send until the host swaps it for the real session id.

**Limits.** The helper stores snapshots and mutations, not the app bundle. Whether the app opens with no network is decided by the host (see `AppRuntimeHost`): it reopens an app already opened on that device from the cached session payload and bundle, but a cold start of the host page itself still needs the network until the host ships a service worker or a precache of its shell.

## `sdk.navigate(path)`

Navigate to a different route within the app.

```javascript
sdk.navigate('/execution/abc123');
```

Triggers the host's `onNavigate` callback. The host decides how to handle navigation (route change, URL update, etc.).

## `sdk.terms`

Editable vocabulary (package default, complement, business unit, owner rename; the owner wins). The host delivers
`hostContext.terms` (`{ [key]: { forms: { one, other }, gender?, locked?, package_forms? } }`) and `hostContext.revision`;
both are frozen with the rest of `sdk.context.host`, and a new `revision` fires `sdk.context.onHostChange`.

```javascript
sdk.terms.t('holder', { count: 2 });                         // "parceros"
sdk.terms.tx('Nuevo {{term:holder}} / {{term:holder|plural}}'); // tokens: |plural, |article, |locked
sdk.terms.onChange((host) => rerender());                    // returns the unsubscribe
```

- `count` other than 1 selects `other`; `article` adds el/la/los/las from `gender` (templates only, no long agreement).
- Locked terms (`locked` flag or `|locked`) resolve to `package_forms`, never to the owner's rename.
- A missing key (or no provider) falls back to `fallback`/`fallbacks`, then the key; it never throws.
- An app loaded by an older SDK has no `sdk.terms`: use `createTx(sdk.terms)` (falls back to the app text).
- React: `TermsProvider`, `useTerm(key, { count, article })`, `useTerms()`; service `AppEngineAppTermService`.

## `sdk.apps`

Open another app from this one. Never throws: every refusal resolves with a reason.

```javascript
await sdk.apps.open({ slug: 'stoneos-reservas', route: '/reservations/r1', input: { id: 'r1' }, mode: 'auto' });
// -> { opened: true } | { opened: false, reason: 'not_entitled' | 'not_found' | 'not_allowed' | 'invalid_route' }
await sdk.apps.canOpen('stoneos-reservas'); // boolean
await sdk.apps.list(); // [{ slug, name, icon, entitled }] limited to the manifest allowlist
```

- The origin manifest must list the target in `opens_apps`; the organization must be entitled to it.
- `route` starts with `/` and has no `//` or scheme. `input` is a JSON-safe object validated by the target app.
- `mode` is `auto`, `fullscreen` or `modal`. The SDK only forwards it; the host decides (with `auto`, an origin that is not fullscreen is escalated through the same path as `onRequestEscalation`).
- Host props: `onOpenApp({ slug, route, input, mode, fromAppSlug, fromLaunchMode })` and `listApps()`. Without them `open` resolves `not_allowed`.
- Each opening emits `platform.industry.app.opened` `{ from_app, to_app, route }` (never the input).
- `sdk.navigate(path)` stays for routes inside the same app.

## `sdk.saveDraft(payload)`

Persist intermediate state without completing the session.

```javascript
await sdk.saveDraft({
  form_data: { name: 'Draft', items: [...] },
  step: 2,
});
```

Calls `appSessionService.saveDraft()` with the session ID and payload.

## `sdk.submitOutput(payload)`

Complete the session by submitting final output.

```javascript
await sdk.submitOutput({
  decision: 'approved',
  comments: 'Looks good',
  attachments: [...],
});
```

1. Calls `appSessionService.submitOutput()` with session ID and payload
2. Triggers the host's `onSubmitOutput` callback with the payload

Use this for HITL approval/rejection, form submission, or any final output.

## `sdk.close()`

Close the app without submitting output.

```javascript
sdk.close();
```

Triggers the host's `onClose` callback. Does NOT cancel the session.

## `sdk.cancel(reason?)`

Cancel the session and close the app.

```javascript
sdk.cancel('User requested cancellation');
```

1. Calls `appSessionService.cancel()` with session ID and reason
2. Triggers the host's `onClose` callback

## Launch Modes

| Mode | Description | Typical Use |
|------|-------------|-------------|
| `fullscreen` | Full-page app | Primary workspace apps |
| `launcher` | Launched from catalog | App catalog quick launch |
| `task` | Launched from HITL task | Approval desk, review forms |
| `workflow` | Launched from workflow node | Automated pipeline step |
| `embedded` | Embedded in another view | Dashboard widgets, sidepanels |

## App Entry Point Convention

Apps must export a default React component from their entry file (`src/main.jsx`):

```javascript
// src/main.jsx
import App from './App';
export default App;

// src/App.jsx
export default function App({ sdk }) {
  return (
    <div>
      <h1>Hello {sdk.session.appSlug}</h1>
    </div>
  );
}
```

## Lifecycle

```
1. Session opened → sdk.session populated
2. App component mounted with sdk prop
3. App can read input, call APIs, navigate
4. App calls sdk.submitOutput() or sdk.close() to end
5. React root unmounted, blob URLs revoked
```
