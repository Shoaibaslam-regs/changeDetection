# BuildWatch (working name)

@AGENTS.md

A demo website that compares a "before" and an "after" overhead image of the same place and highlights possible new construction. Later phases add a map, permit checks, officer review and field inspection.

## Rules that always apply

1. **Zero cost.** Free plans and open-source tools only. Never add a service that needs a credit card or could charge. If something cannot be done free, stop and say so.
2. **AI output is a suspicion, not proof.** Say "suspected" or "possible" in the interface. Only a human can confirm a violation. No alert goes to an inspector until an officer approves it.
3. **Never invent results.** If the AI call fails, show the error. Never fall back silently to mock detections. Label mock data "DEMO DATA".
4. **Keep secrets safe.** Keys live only in `.env.local` and are used only on the server. Never put them in browser code, logs, git or the chat. Keep `.env.example` up to date with empty values.
5. **Fictional permit and owner data only.** Send Gemini only the images and a neutral prompt: never names, plot numbers, addresses, coordinates or original file names.
6. **Respect image licences.** Never download or scrape images from Google Earth, Google Maps or Esri. Record source, capture date and licence note for every uploaded image.
7. **Check current official docs** before using Gemini, Supabase, Next.js, MapLibre or Open-CD. Next.js docs are in `node_modules/next/dist/docs/`.

## Way of working

- Build one phase at a time, then stop for the user to test. Do not start a phase without approval.
- Explain in simple English.
- Before calling a phase done, run type checking, lint and tests, and show the real results, including failures.
- End each phase with: what works, how to test it, what is unfinished, what comes next.
- Small commits after each working step. Never push or deploy unless asked.
- Ask when an unclear point would change the design; otherwise pick the simplest option and say so.
- Out of scope unless asked: automatic satellite downloads, paid imagery, live monitoring, automatic fines, real permit systems, native apps, training our own model.

## Commands

- `npm run dev`: start locally at http://localhost:3000
- `npm run lint`: lint
- `npm run typecheck`: type check
- `npm test`: unit tests
- `npm run build && npm run test:e2e`: browser tests (uses installed Google Chrome)
- `npm run build`: production build

## Conventions

- Next.js App Router in `src/`, TypeScript strict, Tailwind CSS, import alias `@/*`.
- Every detector implements the shared `ChangeDetector` interface.
- Polygons use image coordinates from 0 to 1, origin top left. Map geometry is SRID 4326, longitude first.
- The Gemini model name comes from `GEMINI_MODEL`, never hard-coded.
- Validate all external input and AI output with Zod.
- Never show status by colour alone; add text or an icon.
