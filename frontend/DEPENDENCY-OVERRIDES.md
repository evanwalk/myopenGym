# Frontend dependency overrides

`frontend/package.json` carries `overrides` for transitive dev dependencies that are
older than their security fixes. Each entry exists because the parent package still
pins a vulnerable range and there is no newer parent available.

**Keep these overrides when you add, remove, or reinstall packages.** `npm install`
re-resolves the tree and will otherwise silently drop back to the parent's own
pin. After any dependency change, re-check with the verification commands below
and keep the override in place until the parent package ships the fix itself.

## `css-what`: `8.1.0` (exact)

Pinned exactly, not `^8.1.0`: 8.1.0 is the only version verified against
`css-select@4`, and a caret would let a later `npm i` pull an unverified 8.x minor
into a package `css-select` never declared support for.

- **Why:** three advisories against `css-what@6.2.2` — GHSA-2xp8-p559-r942 (parser
  stack overflow on deeply nested selectors), GHSA-4x64-245j-54h4 (raw structural
  delimiters re-emitted, scope escape in consumers), GHSA-9j36-46c5-8qff (deep AST
  serialization exhausts the stack). Fixed in 8.1.0.
- **Path:** `@capacitor/assets` (dev) → `node-html-parser@5.4.2` → `css-select@4.3.0`
  → `css-what@^6.0.1`. Nothing here declares `css-what` directly, and upgrading the
  parents is not enough, so the major jump 6 → 8 needs the override.
- **Exposure:** build and asset-generation time only (`npm run build`, `npx cap
  sync`, `capacitor-assets`); nothing here reaches the runtime bundle.
- **Compatibility:** `css-select@4.3.0` reads the token stream from `css-what.parse`;
  that AST is unchanged between 6.2.2 and 8.1.0, so the override is safe. Proven by
  a selector corpus (tag, descendant, child, attribute, id, `:nth-child`,
  `:first-child`, `:not`, `*`, sibling) and a 200-level nested chain producing
  byte-identical results on both versions, plus `capacitor-assets`'
  `main > section .row > .column table` splash selector still resolving.
  `scripts/css-what-override-probe.cjs` pins that last proof down: it runs the
  consumer's own selectors through `node-html-parser` and fails if the cells, the
  match, or the resolved `css-what` version regress.
- **ESM:** `css-what@8` is `"type": "module"` with no CommonJS entry, so
  `css-select`'s `require()` takes Node's `require(esm)` path. That is safe here:
  `dist/index.js` has no top-level `await` and exports are named, so `parse` and
  `SelectorType` resolve (the enum keys and values also match 6.2.2 exactly).
- **Node floor:** `css-what@8` requires Node >= 20.19.0 (the floor for unflagged
  `require(esm)`). The Docker build stage uses `node:22-alpine`, so this is satisfied.
- **Remove when:** `css-select` (or `node-html-parser`) ships a `css-what@^8` range.

## `tar`: `8.1.2`

- **Why:** symlink-escape and unbounded path-reservation advisories in `tar@6`
  (including GHSA-7c32-79xj-j3jp / CVE-2026-140240). Build/dev-time archive
  extraction only.
- **Remove when:** the parent packages (`@capacitor/cli`, `@capacitor/assets`, and
  anything else in the tree) depend on `tar@^8`.

## Verification

```sh
cd frontend
npm ls css-what tar --all   # each must resolve to a single overridden version
grep -c '"node_modules/css-what"' package-lock.json   # exactly 1
npm run build && npx vitest run
node scripts/css-what-override-probe.cjs   # consumer path + pinned version
```

