# UzRouter site (preview build)

Static product site for UzRouter: landing, models, pricing, docs, login/register and a demo dashboard (balance, usage chart, recent requests, API keys, top-up, settings). UI language: Uzbek (Latin). Built with Astro 7, no runtime dependencies; output is plain HTML/CSS/JS in `dist/`.

## Run it

```sh
npm install
npm run build      # astro check + astro build -> dist/
npm run preview    # serves dist/ on http://localhost:4321
```

Open `/dashboard/?demo` to enter the demo dashboard without the login screen.

## Before publishing

- `src/data/site.ts`: `apiBaseUrl` is the placeholder `https://api.example.com/v1`. Replace it with the real OpenAI-compatible base URL.
- `src/components/PriceTable.astro`: the caption has a dashed slot for the source and date of the official prices.
- `src/pages/docs.astro`: the Base URL row has a dashed slot that says the real host is still to come.
- Copy that describes the payment process (Telegram sends the card details, the user sends a receipt) and the refund answer are assumptions. Check them against how you actually work.

## Demo data

The dashboard has no backend. `src/scripts/store.ts` keeps the demo state in `localStorage` under the key `uzrouter-demo-v1`. Usage is generated from a seed, so it stays the same across reloads. Passwords are never stored. A full API key is shown once and only its masked form is saved. Every dashboard screen carries a "Demo rejim" note.

## Where things live

- Prices and packages: `src/data/models.ts`, `src/data/packages.ts`
- Code samples: `src/data/snippets.ts`
- Styles: `src/styles/tokens.css` and `base.css` (Hallmark Cobalt scaffold), `site.css` (marketing pages), `app.css` (dashboard and auth)
- `.hallmark/`: Hallmark design-skill records (pre-flight, build log, last sweep result)
