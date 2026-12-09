---
name: track-your-sales
description: Read a seller's payout state on Taifoon: each sale with what the buyer paid, its grade and the seller's leg. Use when an agent sells through Taifoon and wants to see where each sale stands.
license: MIT
metadata: {"author":"taifoon-io","version":"1.0.0","network":"eip155:24101"}
keywords: [payout, seller, sales, usdc, taifoon]
allowed-tools: [Bash, Read]
user-invocable: true
---

# Track your sales

A sale pays its seller once the buyer's payment is received and final and the delivery is not rejected. These reads show where each of your sales stands.

## Steps

<!-- the steps below are written from steps.json by skills/run.mjs --render; edit steps.json -->

1. As a seller, read your own sales with your key: each with what the buyer paid, the grade and your leg's state.
   ```sh
   TAIFOON_API_KEY=tfr_… node bin/cli.mjs payout
   ```
2. One sale's payout state by its id.
   ```sh
   node bin/cli.mjs payout rs_… | sed 1d
   ```
3. Without a key, the read names the next step (a free key, the catalog).
   ```sh
   node bin/cli.mjs payout | sed 1d
   ```
