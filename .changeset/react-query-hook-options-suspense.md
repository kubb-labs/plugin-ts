---
'@kubb/plugin-react-query': patch
---

List the suspense hooks in `HookOptions` only for the operations that get one. With `customOptions`, an `override` that set `suspense` for one operation was ignored there, so `HookOptions` imported the options of a suspense hook that was not generated, or left out one that was.
