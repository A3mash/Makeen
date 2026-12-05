# Contributing to Makeen

Thanks for helping make Arabic-language learning tools better! 🙏

## Setup

```bash
npm install
cp .env.example .env   # add GEMINI_API_KEY (server-side only)
npm run dev
```

## Before you open a pull request

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

CI runs the same four commands on every pull request.

## Guidelines

- **Arabic first.** User-facing strings are Arabic and the layout is RTL. If you add UI, check it in RTL and on a phone-sized screen.
- **Never ship secrets to the client.** Anything that needs an API key goes through `server/generate.ts`. Do not use `VITE_*` variables for secrets, because Vite bundles them into the browser.
- **Keep it local-first.** Learner data stays in IndexedDB. Discuss in an issue before adding any server-side storage.
- **Add tests** for logic in `src/utils` and `server/`.
- **Small, focused pull requests** with a clear description are easier to review.

## Good first issues

- Improve the Arabic quiz prompts and share examples of good and bad generated questions.
- Add unit tests for `src/services/db.ts` backup/restore (e.g. with `fake-indexeddb`).
- Fix the remaining Oxlint warnings (`exhaustive-deps` in `EditMaterial.tsx`).
- Accessibility pass: focus order, ARIA labels, contrast.

## Reporting security issues

Please open a private security advisory on GitHub instead of a public issue.
