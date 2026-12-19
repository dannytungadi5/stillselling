# StillSelling

Paste a Shopee shop link and get one sentence on whether that seller still looks alive, built from the shop's own public record, with the cost of the check printed on the screen.

**The problem it answers.** Buyers in Indonesia are routinely asked to pay by bank transfer or e-wallet, outside the app, where there is no buyer protection. The shop page keeps loading long after the person behind it stopped answering. Old ratings and old photos stay up for years. What changes first is the last-active time, the reply rate and the cancellation rate, and none of those are what a buyer looks at.

**What you get.** One sentence, one tone, and the evidence under it: the Shopee record field by field, a Google Maps card when a place matches the name, an Instagram card when a handle is given, a receipt for every paid call, and a limits panel that says what the check cannot tell you.

## Who it is for

A buyer who is about to transfer money to a seller they found on Shopee, and who wants a second opinion before they do. Also anyone in a group chat being asked to vouch for a shop: the result can be sent as a link.

## How the verdict is decided

The sentence is built from four fields of the Shopee record:

- when the shop was created
- when it last moved
- its chat reply rate
- its order cancellation rate

The same fields always produce the same sentence. There is no model in the path. Google Maps and Instagram are evidence only: they can support what the record says, and they never change the verdict. A field that comes back empty is shown as `no data`, not guessed.

The vocabulary is deliberately narrow: a shop can **look alive**, **look dormant**, or have **not enough data**. The product never says a transfer is safe.

## Monid

All shop data comes from [Monid](https://api.monid.ai). Three endpoints are used:

| Provider | Endpoint | What it returns | Cost per call |
| --- | --- | --- | --- |
| everyinfra | `/shopee/shop_info` | the Shopee shop record | $0.000556 |
| dataforseo | `/serp/google-maps` | a place with the same name | $0.002 |
| crawl4ai | `/instagram/profile` | a public Instagram profile | $0.00045 |

A check makes two calls (shop record, then Maps), or three when an Instagram handle is given.

- Two calls: about **$0.002556**, roughly **Rp43**.
- Three calls: about **$0.003006**, roughly **Rp50**.

The rupiah figure uses a fixed rate of Rp16,700 per dollar and is labelled as approximate on the page.

Monid is asynchronous: a call returns a run id and the worker polls `/v1/runs/{id}` until it settles. Latency is Monid's, not the page's: a real `shop_info` run takes 2.8 to 9.8 seconds. Each call carries its own budget (11s for the shop record, 5s for Maps, 4s for Instagram), and Instagram runs in parallel with the shop record.

### The receipt

Every check shows what it paid for. The receipt lists one line per paid call with the provider, the endpoint, the price Monid charged and the latency, then the total in dollars and in rupiah. Costs are read from the run itself, not from a price table.

Results are cached for 10 minutes (1 hour for the example shops). A cached result makes no Monid call, and the receipt says so instead of showing a price that was not charged. If a provider times out, the card says it did not answer and that Monid may still have charged for the call.

### The usage counter

The page prints what this Monid key has actually spent: runs and dollars, read from Monid's own `/v1/usage` endpoint through `/api/stats` and cached for 5 minutes at the edge. It is not a counter the app keeps itself, so it cannot drift from what Monid billed. The figure covers the whole key, including development runs, and the page says so.

### How the page is built

The screen is one OpenUI Lang program rendered by `@openuidev/react-lang`, not hand-written markup. Every block is a statement, every piece of state is a variable, and the answer arrives as data the program reads.

The program also arrives in parts. Three state variables (`$s1`, `$s2`, `$s3`) turn on as each source lands, so the verdict appears as soon as the Shopee record is in, the evidence cards follow, and the receipt and the share card appear once Maps has finished. Nothing is swapped wholesale.

The page carries a **View as OpenUI Lang** panel that shows the live state and the program rendering the page, so the integration can be read in a few seconds.

The cost rail is state-driven too: before a check it says what a check is about to cost, and once the receipt exists it shows the actual total and the number of calls that made it, read from the same result the receipt is built from.

### Share pages

`/s/<shop id>` is the same program, started with the state a finished check ended with. The stored record is kept in KV (the `RATE` namespace) for a year, keyed by shop id, so a shared link renders the verdict, the timeline, the evidence, the receipt and the share card without running anything. When the Maps call for that shop finishes after the check, its card and its cost are folded into the stored record, so the shared page shows the same evidence the live check ended with. A record stored before Maps answered says the card was not read instead of spinning forever.

### Abuse control

Uncached checks are limited to 12 per hour per IP and 300 per day globally, counted in Cloudflare KV. Cached results are not counted, because they cost nothing. Over the limit the API answers 429 with a plain sentence.

## Run it locally

Requirements: Node 18 or newer, a Monid API key, and a Cloudflare account if you want the Functions and KV.

```bash
npm install
npm run build          # bundles src/app.tsx into site/app.js
node --check site/_worker.js
```

`site/` is the whole deployable: `index.html`, the built `app.js`, and `_worker.js`, which is the Pages Function that serves `/api/check`, `/api/maps`, `/api/share/<shop id>`, `/api/stats` and `/s/<shop id>`.

To serve it locally, point `wrangler pages dev site` (or any static server plus a Worker runtime) at `site/` and set `MONID_KEY`.

## Environment

| Name | Where | What |
| --- | --- | --- |
| `MONID_KEY` | secret | Monid API key. Read by `site/_worker.js` only, never sent to the browser. |
| `RATE` | KV binding | Rate-limit counters. Create a KV namespace and bind it as `RATE`. |

See `.env.example`. No key is committed to this repository.

## Deploy

Cloudflare Pages, project `stillselling`, deployed from a build of `site/`:

```bash
npm run build
cd site && zip -r ../stillselling.zip index.html app.js _worker.js icon-set-a.html icon-set-b.html og.png
```

Upload that zip as a new Pages deployment, with `MONID_KEY` set as an environment secret and the KV namespace bound as `RATE`. The Worker also sets the page metadata for `/s/<shop id>` so a shared check unfurls with the shop name and its sentence.

## Build and run

```
npm install
npm run build      # src/ -> site/app.js
npm run pack       # site/ -> stillselling.zip for the Pages upload
```

`npm run build` first runs `scripts/stamp.mjs`, which writes `src/build.ts` from `git rev-parse --short HEAD`, then bundles. The page prints that stamp at the bottom next to the usage counter, for example `build 2026-12-19 07:58 UTC · source commit f550c98`, and a dirty tree is stamped `+dirty`. So a build always names the commit it came from, and nobody sets the stamp by hand. If the project is connected to this repository in Cloudflare Pages (build command `npm run build`, output directory `site`), a push deploys itself with a matching stamp.

## Share records and history

Every check is stored twice: under its own stamp (`share:<shop id>:<stamp>`) and as the shop's latest. A share link carries the stamp (`/s/<shop id>?c=<stamp>`), so the page shows the check it was made from and a later check cannot rewrite it. `/api/history/<shop id>` returns the last eight stored checks for a shop, and the page draws them as a short history once a shop has been checked more than once.

## Response headers

`_worker.js` sends a content security policy, `X-Frame-Options: DENY` with `frame-ancestors 'none'`, HSTS, `X-Content-Type-Options: nosniff`, a referrer policy and a permissions policy on both the HTML and the JSON responses. Provider error text is never passed to the browser; the page gets a fixed sentence and the detail stays in the Worker log.

## Limits

- Shopee only. A seller who exists only on Instagram or WhatsApp gives thin data, and the page says so.
- Monid cannot check who owns the Indonesian bank account or e-wallet a seller asks you to pay into.
- Google Maps and Instagram are matched by name or handle. A same name is not the same seller.
- A shop that looks alive can still take the money and stop answering. The check reads a public record; it does not vouch for anyone.
