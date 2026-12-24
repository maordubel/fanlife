# Google Cloud stays on the free tier, and a check that bills stops the job (24.12.2026)

Owner, 24.12.2026: "there was one clear rule, no charges."

What happened: Google billed 84.59 EUR before tax for November and December (100.15 EUR due). 71.50 EUR of it was **Container Images Scanned**: the Container Scanning API was on from 11.11.2026, and every image pushed is scanned for 0.26 USD (302 scans). 11.02 EUR was image storage, and the rest Cloud Run beyond the free tier. The deploy had been printing a warning that it may not delete old images, and nobody read it.

- **Image scanning stays off** (`containerscanning.googleapis.com` disabled on `fanlife-dubel`). `scripts/cloudrun/free-tier.sh guard` runs before every push and stops the deploy when it is on or cannot be told.
- **One image an app.** `free-tier.sh prune` deletes the rest after the deploy; a refusal is red, never a warning. The deploy account needs `roles/artifactregistry.repoAdmin` on the repository `fanlife`. Behind it stands the repository's own cleanup policy (older than a day deleted, the last two kept), which alone still leaves a day of images: 25 GB at twenty deploys a day.
- **Four deploys a day**, not one a merge: each stores about 1 GB and warms a new instance. Urgent: `gh workflow run deploy-cloudrun.yml --ref main`.
- **No always-on instance** (`--min-instances 0`).
- `gcp-cost-check.yml` looks every morning and is red when scanning is on, an instance is always on, the images pass 6 GB, or the month's Cloud Run seconds pass 80% of the free tier (180,000 vCPU-seconds, 360,000 GiB-seconds, 2,000,000 requests for the whole billing account; the first two were passed in the first bill, 1.44 EUR). It needs `roles/monitoring.viewer`.
- **Pictures are not a site.** A job that pushes screenshots to a branch writes a `vercel.json` with deployments off beside them (some twenty Vercel deployments a day came from LIFE's test pictures), and test evidence is kept 3 to 7 days.
- Before a Google API is enabled, its price is read first: a "free" product can switch on a second one that bills by the unit.
- The bill itself is seen only in the owner's console (Billing → Reports → group by SKU). The deploy account cannot read it, so a green check is not a promise of a zero bill.
- **A stored file read by every page has one memory and one read in flight.** The shop file (400 KB with Printful's) was read 3,800 times on 23.12.2026, because eight parts of a page each asked for it, and eBay's 1,900 daily account notices each wrote a file: Supabase's free month is 5 GB of traffic. `lib/shop/store.ts → publicShop` is the pattern.
