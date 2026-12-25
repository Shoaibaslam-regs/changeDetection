# BuildWatch (working name)

Compares a "before" and an "after" overhead image of the same place and highlights **possible** new construction for a person to check. This is a demo, not a government service.

## Run it

You need Node.js 24.

```bash
npm install
npm run dev
```

Open http://localhost:3000. Without an AI key you can use **Demo data**, which shows made-up marks.

## Turn on the AI (free)

1. Open https://aistudio.google.com/apikey and sign in with a Google account. You must be 18 or older.
2. Select **Create API key**. Use a project that has **no billing account**, so it cannot charge you.
3. In this folder, run `cp .env.example .env.local`.
4. Open `.env.local`. Paste the key after `GEMINI_API_KEY=` and set `GEMINI_MODEL=gemini-helium`.
5. Stop the server with Ctrl+C and run `npm run dev` again.

Never share `.env.local`. Git ignores it.

## Limits

- The two images together must be under 4 MB (JPG, PNG or WebP). Change this in `src/config/settings.ts`.
- The images must cover the same area and line up.
- AI boxes are approximate. It can miss changes or report false ones. Accuracy has not been measured yet.
- On the free Gemini plan, Google may use your images and people may review them. Do not use private images.
- The free plan may not be used to serve people in the UK, Switzerland or the European Economic Area.

Each run is saved in `.data/` on your computer, including the source and licence you typed and the AI's raw answer. Images are not saved there. Delete `.data/cache` to make the AI look at the same images again.

## Checks

```bash
npm run typecheck
npm run lint
npm test
npm run build && npm run test:e2e   # needs Google Chrome
```

## Sample images

`samples/before.png` and `samples/after.png` are simple drawings made for testing. The only difference is one new grey building at the lower right.
