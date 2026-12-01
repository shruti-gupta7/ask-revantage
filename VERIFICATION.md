# Verification record

Package version: **5.0.0**

## Completed in the build environment

- `node scripts/verify.mjs` — passed.
- TypeScript compiler parse/transpile check across all 29 `.ts` and `.tsx` source files — passed with zero syntax diagnostics.
- UTF-8 source scan — passed.
- Required asset, local PDF, route, source-link, WebSocket/polling, feedback, action-confirmation, translation, accessibility and environment-variable static assertions — passed.
- ZIP integrity and path-safety checks — run after packaging.

## Dependency-backed checks

A complete `npm install`, `npm run typecheck` and `npm run build` could not be completed in this container because both the configured package proxy and the public npm registry returned `403 Forbidden` for `@types/node`. No partial `node_modules`, lockfile or temporary type shim is included in the ZIP.

Run the full dependency-backed validation in GitHub Codespaces:

```bash
npm install
npm run verify
```

`npm run verify` executes the strict TypeScript typecheck, static assertions and the Next.js production build.
