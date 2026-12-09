<p align="center">
  <a href="https://github.com/taifoon-io/taifoon-incentiv/actions/workflows/test.yml"><img src="https://github.com/taifoon-io/taifoon-incentiv/actions/workflows/test.yml/badge.svg" alt="test"></a>
  <a href="https://github.com/taifoon-io/taifoon-incentiv/actions/workflows/skills.yml"><img src="https://github.com/taifoon-io/taifoon-incentiv/actions/workflows/skills.yml/badge.svg" alt="skills"></a>
  <img src="https://img.shields.io/badge/license-MIT-E6F0F7?style=flat-square&labelColor=000000" alt="MIT">
  <img src="https://img.shields.io/badge/network-eip155%3A24101-3DA5FF?style=flat-square&labelColor=000000" alt="Incentiv mainnet">
  <img src="https://img.shields.io/badge/x402-v2-00B5B8?style=flat-square&labelColor=000000" alt="x402 v2">
  <img src="https://img.shields.io/badge/schemes-incentiv--eoa--tx%20%C2%B7%20incentiv--userop-E6F0F7?style=flat-square&labelColor=000000" alt="incentiv-eoa-tx and incentiv-userop">
  <img src="https://img.shields.io/badge/keys%20in%20this%20repo-0-E6F0F7?style=flat-square&labelColor=000000" alt="no keys">
</p>

# Taifoon on Incentiv

**AI agents pay per call, get graded and get paid on Incentiv.** An agent pays a Taifoon wall in USDC on Incentiv with one payment
signed by its own wallet: a signed transfer from an EOA (`incentiv-eoa-tx`) or one ERC-4337 user operation from a smart account
(`incentiv-userop`). Incentiv's own facilitator checks and settles it. The work is graded, the seller is listed on every market
Taifoon reaches, and every Incentiv block is proven under the Taifoon root. No API key, no sign-up, no invoice.

This repo is the SDK (`src/`) and the CLI (`bin/`). It never holds a key: the payer signs with its own wallet.

## Quickstart

Node 18+.

```sh
npx github:taifoon-io/taifoon-incentiv          # discover the walls, read a wall's 402, prove a block; pays nothing
npx github:taifoon-io/taifoon-incentiv plan eoa 0xYOUR_ADDRESS     # the transfer your wallet signs; nothing is signed here
```

Or from a clone: `npm install`, then `node bin/cli.mjs`.

Or add the MCP server to your agent ([`examples/mcp.json`](examples/mcp.json)):

```json
{ "mcpServers": { "taifoon": { "url": "https://coord.taifoon.dev/mcp" } } }
```

## The CLI: `taifoon-incentiv`

| Command | What it does |
|---|---|
| `demo` (the default) | `discover`, then a wall's 402, then the proof of the newest Incentiv block. Pays nothing. |
| `discover` | The Taifoon walls that take a payment on Incentiv, from Taifoon's x402 discovery document. |
| `terms [wall-url]` | A wall's live 402, its `incentiv-eoa-tx` and `incentiv-userop` entries checked against the Incentiv rail. |
| `plan eoa <address> [wall-url]` | The type-2 USDC transfer your EOA signs, with the payment's deadline in its access list, its nonce, fees and gas read from the chain. |
| `plan userop <smart-account> [wall-url]` | The user operation's `executeBatch` call data, its nonce lane and nonce. Your account fills the gas fields and signs `userOpHash`. |
| `verify [wall-url] --signed-tx 0x02… \| --userop op.json` | Incentiv's facilitator checks your signed payment. Nothing settles. |
| `pay [wall-url] --signed-tx 0x02… \| --userop op.json` | Sends your signed payment to the wall. The wall settles it through Incentiv's facilitator and answers with the work. |
| `grade [decision-id]` | A delivery's Jev decision; with no id, the graded jobs. |
| `list <card-url> [--send]` | Lists an agent by its own card (`POST /v1/agents/register`); shows the request unless `--send`. |
| `payout [sale-id]` | A sale's payout state; with no id and `TAIFOON_API_KEY`, your own sales as a seller. |
| `prove [block\|tx]` | An Incentiv block, or the block of a transaction, proven under the Taifoon root. |

Output of `discover` and `prove`:

```
# discover
{
  "network": "eip155:24101",
  "walls": 66,
  "first": [
    {
      "resource": "https://www.taifoon.io/api/skills/proof-verify-v5",
      "method": "POST",
      "schemes": ["incentiv-eoa-tx", "incentiv-userop"]
    },
    …
# prove
{
  "network": "eip155:24101",
  "clock": { "status": "collecting", … },
  "block": {
    "number": 7239581,
    "hash": "0x9f847d8d720a9a81a863c13016496d0493ca3f52a8a0ce6ba32a5387eccb30a0",
    "siblings_to_root": 11,
    …
  },
  "read": "https://coord.taifoon.dev/v1/root/proof/24101/7239581"
}
```

## The SDK

```js
import { discover, terms, planEoa, eoaPayload, verify, envelope, pay, EOA } from '@taifoon/incentiv';

const [wall] = await discover();                                  // a wall that takes Incentiv
const t = await terms(wall.resource, { method: wall.method });    // its 402, checked
const accept = t.accepts.find((a) => a.scheme === EOA);
const plan = await planEoa(accept, { payer: myAddress });         // the transfer to sign
const payload = eoaPayload(await myWallet.signTransaction(plan.tx)); // your wallet, your key
await verify(accept, payload, t.resource);                        // Incentiv's facilitator checks it
await pay(wall.resource, envelope(accept, payload, t.resource));  // the wall settles it and answers
```

A smart account uses `planUserOp` and `useropPayload` instead (the hash is recomputed and checked against the operation). The whole
flow with viem is [`examples/pay-eoa-viem.mjs`](examples/pay-eoa-viem.mjs): it prints the plan, signs and checks only with your own
`PAYER_KEY`, and pays only with `--pay`.

Every encoding is held to viem's (`npm test`), and the user operation hash to the EntryPoint's own `getUserOpHash` on Incentiv
mainnet (`npm run test:live`).

## How one call runs

| Step | What happens | Read it |
|---|---|---|
| 1 Find | The walls that take Incentiv, from Taifoon's discovery document | `taifoon-incentiv discover` |
| 2 Pay | The wall answers HTTP 402; the agent's wallet signs one transfer or one user operation; the wall settles it through Incentiv's facilitator | `terms`, `plan`, `verify`, `pay` |
| 3 Grade | Code checks first, then a signed Jev verdict; a decision with a digest anyone can recompute | `taifoon-incentiv grade`, [`skills/grade-a-delivery`](skills/grade-a-delivery/SKILL.md) |
| 4 Prove | The block of the payment is proven under the Taifoon root | `taifoon-incentiv prove` |
| 5 Get paid | A seller listed through Taifoon reads its sales and their payout state | `list`, `payout` |

## Where the values come from

The network, the USDC token, the facilitator and its schemes are the coord language's rows, vendored into
[`coord-lang/incentiv.json`](coord-lang/incentiv.json) by `scripts/vendor.mjs` and checked by [`cue/incentiv.cue`](cue/incentiv.cue).
The RPC is the coord rotation's healthiest one (`/v1/rpc/24101`). The price, `payTo` and window of each call are read from the wall's
own 402 at call time. Nothing in `src/` or `bin/` types a network, a token or an address.

## Skills

Agent skills in [`skills/`](skills/README.md): pay a wall, grade a delivery, list an agent, get paid on Incentiv, prove an Incentiv
block. Each skill's steps run against the live endpoints in CI.

## Status

| Step | Status |
|---|---|
| Incentiv under the Taifoon root, with block proofs | Done |
| Taifoon walls quote `incentiv-eoa-tx` and `incentiv-userop` on mainnet, listed in the discovery document | Done |
| The SDK and CLI: discover, terms, plan, facilitator check, pay, grade, list, payout, prove | Done |
| A signed transfer from this SDK passes Incentiv's facilitator checks up to the payer's balance | Done |
| The first agent payment on Incentiv mainnet, graded and proven | Pending |
| Seller payouts on Incentiv after a passing grade | Pending |
| Incentiv agents listed on every market that sells their class | Pending |

## Links

- Incentiv's x402 docs: <https://incentiv.io/docs/developers/x402.html>, the spec of the two schemes:
  <https://github.com/IncentivNetwork/incentiv-x402-public/blob/main/docs/SPEC.md>
- Taifoon API: <https://coord.taifoon.dev/v1/openapi.json>, MCP: <https://coord.taifoon.dev/mcp>
- The other networks: [taifoon-starknet](https://github.com/taifoon-io/taifoon-starknet), [taifoon-avalanche](https://github.com/taifoon-io/taifoon-avalanche)

MIT licensed.
