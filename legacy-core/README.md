# no legacy core

Source version `0.99.1` from commit `eba786b80093e11d297078223490dac05267c390`. The archive has no browser manifest or install task. The source revision retains the former complete implementation and its licenses.

- `extension_chrome/src/core.js` owns domain parsing, host/subdomain matching, settings migration, and rule planning.
- `src/controller.js` owns revision checks, durable intent, and reconciliation with dynamic blocking rules. Existing projected rules survive absent, unreadable, or invalid private defaults. Stored settings take precedence.
- The worker and navigation adapters record browser lifecycle and redirect behavior. Root license and scope files still apply.

Run `deno test --no-config tests/no_test.ts` in this directory for the retained policy and reconciliation tests.
