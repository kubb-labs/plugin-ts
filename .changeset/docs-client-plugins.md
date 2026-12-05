---
'@kubb/plugin-fetch': patch
'@kubb/plugin-axios': patch
'@kubb/plugin-ky': patch
---

Shorter docs pages, with corrected notes on validators, stream errors, and request content types.

- Name `@kubb/plugin-valibot` as the dependency for `validator: 'valibot'`.
- Say that a `retry` reopen that gets an error status or a non-stream body runs `client.interceptors.error`, and that the stream types live in `.kubb/types.ts`.
- Say that an operation with several request content types sends the first one unless `contentType` overrides it.
