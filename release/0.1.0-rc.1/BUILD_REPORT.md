# Build Verification Report — v0.1.0-rc.1

- **Build Target:** `0.1.0-rc.1`
- **Execution Environment:** Windows 11, Bun 1.4.0, Node v24.19.0
- **Build Engine:** Next.js 16.1.7 (Webpack), Prisma 7.7.0, Prismabox 1.1.26
- **Status:** **PASS (Exit code 0)**

---

## Build Command
```bash
bun run build
# Expands to: bunx prisma generate && next build --webpack
```

---

## Build Output & Route Matrix

```text
Loaded Prisma config from prisma.config.ts.
Prisma schema loaded from prisma\schema.prisma.

✔ Generated Prisma Client (7.7.0) to .\generated\prisma in 39ms
✔ Generated prismabox to .\generated\prismabox in 135ms

▲ Next.js 16.1.7 (webpack)
- Environments: .env

  Creating an optimized production build ...
✓ Compiled successfully in 2.2s
  Running TypeScript ...
  Collecting page data using 27 workers ...
  Generating static pages using 27 workers (0/5) ...
  Generating static pages using 27 workers (1/5) 
  Generating static pages using 27 workers (2/5) 
  Generating static pages using 27 workers (3/5) 
✓ Generating static pages using 27 workers (5/5) in 587.8ms
  Finalizing page optimization ...
  Collecting build traces ...

Route (app)                              Size     First Load JS
┌ ○ /                                    ...      ...
├ ○ /_not-found                          ...      ...
├ ƒ /api/[[...slugs]]                    ...      ...
├ ƒ /project/[id]                        ...      ...
└ ○ /studio                              ...      ...

○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
```

---

## Subsystem Build Details

1. **Prisma Generation:**
   - Client generator: `@prisma/client` output to `generated/prisma`
   - Prismabox generator: TypeBox models output to `generated/prismabox`
   - Generation time: ~174ms total
   - Network requirement: Fully offline-compatible (uses schema definition and local Prisma binary)

2. **Next.js App Router Compilation:**
   - Bundler: Webpack with PostCSS & Tailwind CSS v4
   - Font optimization: Local system font stack via CSS variables (hermetic, zero external network requests)
   - Route Type Validation: 100% compliant with Next.js App Router constraints
