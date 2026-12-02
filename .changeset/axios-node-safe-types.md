---
'@kubb/plugin-axios': patch
---

Fix the generated axios client failing to type-check in Node-only projects (`@types/node` without the `dom` lib). `.kubb/client.ts` no longer references the global `XMLHttpRequest` and `BodyInit` names. It now checks `typeof (globalThis as { XMLHttpRequest?: unknown }).XMLHttpRequest !== 'undefined'` and casts the response body as `NonNullable<RequestInit['body']>`.
