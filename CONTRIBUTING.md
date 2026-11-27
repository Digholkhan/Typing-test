# Contributing

## Development

1. Use Node.js 22 or newer and npm workspaces.
2. Run `npm install`, then `npm run dev`.
3. Before opening a change, run `npm run lint`, `npm test`, and `npm run build`.
4. Keep domain contracts and pure metric calculations in `packages/shared`; keep browser-only behavior in `apps/web`.

## Change guidelines

- Preserve guest mode: optional server failures must not block local tests.
- Keep keyboard input accessible and honor reduced-motion preferences.
- Validate API inputs with Zod and never return password hashes or session tokens in JSON.
- Add focused tests for behavior changes, and use original text, names, and visual assets.
- Do not commit `.env`, local database files, build output, or credentials.
