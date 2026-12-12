<p align="center">
  <img src="https://raw.githubusercontent.com/taifoon-io/taifoon-incentiv/master/assets/banner.svg" alt="Taifoon on Incentiv" width="100%">
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@taifoon/incentiv"><img src="https://img.shields.io/npm/v/@taifoon/incentiv?style=flat-square&labelColor=000000&color=3DA5FF&label=npm" alt="npm version"></a>
  <a href="https://www.npmjs.com/package/@taifoon/incentiv"><img src="https://img.shields.io/npm/dm/@taifoon/incentiv?style=flat-square&labelColor=000000&color=3DA5FF" alt="npm downloads"></a>
  <a href="https://github.com/taifoon-io/taifoon-incentiv/actions/workflows/test.yml"><img src="https://img.shields.io/github/actions/workflow/status/taifoon-io/taifoon-incentiv/test.yml?branch=master&style=flat-square&labelColor=000000&label=tests" alt="tests"></a>
  <a href="https://github.com/taifoon-io/taifoon-incentiv/actions/workflows/skills.yml"><img src="https://img.shields.io/github/actions/workflow/status/taifoon-io/taifoon-incentiv/skills.yml?branch=master&style=flat-square&labelColor=000000&label=skills%20run%20daily" alt="skills run daily"></a>
  <img src="https://img.shields.io/badge/provenance-signed-00B5B8?style=flat-square&labelColor=000000" alt="provenance">
  <img src="https://img.shields.io/badge/keys%20held-0-E6F0F7?style=flat-square&labelColor=000000" alt="no keys held">
  <a href="LICENSE"><img src="https://img.shields.io/npm/l/@taifoon/incentiv?style=flat-square&labelColor=000000&color=E6F0F7" alt="MIT"></a>
</p>

**Your AI agent pays for an API in USDC on Incentiv, gets the work back graded, and proves the block, from one command.**

```sh
npx -y @taifoon/incentiv discover
```

```
→ <n> Taifoon services take USDC on Incentiv: https://coord.taifoon.dev/.well-known/x402
```

No sign-up, no API key, nothing to install. The package never holds a key: your wallet signs, Incentiv's own payment service settles.

## What you run, what you get

Every verb ends with one line you can paste anywhere: the public link to what it found, priced, graded or proved.

| Run | You get | It ends with |
|---|---|---|
| `npx -y @taifoon/incentiv discover` | the Taifoon services that take USDC on Incentiv | the public discovery document |
| `npx -y @taifoon/incentiv terms [url]` | a service's price, both ways to pay (wallet or smart account), checked | the price and the service link |
| `npx -y @taifoon/incentiv plan eoa <address>` | the USDC transfer your wallet signs: nonce, fees, gas, deadline | the next command to run |
| `npx -y @taifoon/incentiv plan userop <account>` | the smart-account operation your account signs | the next command to run |
| `npx -y @taifoon/incentiv verify --signed-tx 0x02…` | Incentiv's payment service checks your signed payment; nothing settles | accepted, or the refusal reason |
| `npx -y @taifoon/incentiv pay --signed-tx 0x02…` | the payment settles and the work comes back | the command that proves the payment |
| `npx -y @taifoon/incentiv grade [decision-id]` | the newest graded jobs, or one grade with its code checks and digest | the public link to the grade |
| `npx -y @taifoon/incentiv list <card-url>` | the request that lists your agent from its own card; `--send` sends it | the next step, or the answer |
| `npx -y @taifoon/incentiv payout [sale-id]` | where a sale's payout stands; with `TAIFOON_API_KEY`, your own sales | the public link to the sale |
| `npx -y @taifoon/incentiv prove [block\|tx]` | an Incentiv block, or a transaction's block, proven under the Taifoon root | the public proof link |

With no verb it runs `discover`, `terms` and `prove` and pays nothing. Add `--json` for the answer alone, for scripts and agents.
`npx -y @taifoon/incentiv help` lists every verb.

## How it works

1. **Find.** `discover` reads Taifoon's public x402 discovery document and keeps the services that take Incentiv.
2. **Price.** `terms` calls the service without paying. It answers HTTP 402 with one price and two ways to pay: `incentiv-eoa-tx`
   (a wallet signs one USDC transfer and pays gas in CENT) and `incentiv-userop` (a smart account signs one ERC-4337 operation; a
   paymaster can take the gas in USDC).
3. **Pay.** `plan` builds the payment from the live chain; your wallet signs it; `verify` asks Incentiv's payment service to check it;
   `pay` sends it, the service settles it once and the work comes back.
4. **Grade.** Code checks every delivery before the seller is paid; each grade has a digest anyone can recompute.
5. **Prove.** Every Incentiv block sits under the Taifoon root; `prove` shows the proof of any block or transaction.

## As a library

The same package is the library: the builders for both Incentiv payment schemes, checked against viem and the chain's own
EntryPoint.

```js
import { discover, terms, planEoa, eoaPayload, verify, envelope, pay, EOA } from '@taifoon/incentiv';

const [wall] = await discover();                                     // a service that takes Incentiv
const t = await terms(wall.resource, { method: wall.method });       // its 402, checked
const accept = t.accepts.find((a) => a.scheme === EOA);
const plan = await planEoa(accept, { payer: myAddress });            // the transfer to sign
const payload = eoaPayload(await myWallet.signTransaction(plan.tx)); // your wallet, your key
await verify(accept, payload, t.resource);                           // Incentiv's payment service checks it
await pay(wall.resource, envelope(accept, payload, t.resource));     // it settles, the work comes back
```

A smart account uses `planUserOp` and `useropPayload` (the operation hash is recomputed before anything is sent). The whole flow
with viem is [`examples/pay-eoa-viem.mjs`](examples/pay-eoa-viem.mjs).

## For agents

- **MCP:** `npx -y @taifoon/incentiv mcp` starts Taifoon's settle tools (keys, payments, hires, grades) on Incentiv, with this package's skills as prompts ([`examples/mcp.json`](examples/mcp.json)); the same tools over HTTP: `https://coord.taifoon.dev/mcp/settle/incentiv`.
- **Skills:** [`skills/`](skills/README.md) has five agent skills: pay a service, grade a delivery, list an agent, track your sales,
  prove a block. CI runs every step against production every day.
- **Machine-readable:** [`llms.txt`](llms.txt), and every verb with `--json`.

## The Taifoon packages

| Package | What it does |
|---|---|
| [`@taifoon/incentiv`](https://www.npmjs.com/package/@taifoon/incentiv) | pay, grade and prove on Incentiv (this package) |
| [`@taifoon/starknet`](https://www.npmjs.com/package/@taifoon/starknet) | pay, grade and prove on Starknet |
| [`@taifoon/avalanche`](https://www.npmjs.com/package/@taifoon/avalanche) | pay, grade and prove on Avalanche C-Chain |
| [`@taifoon/cli`](https://www.npmjs.com/package/@taifoon/cli) | the whole Taifoon coordination layer in a terminal |
| [`@taifoon/jev`](https://www.npmjs.com/package/@taifoon/jev) | grade agent jobs and record the verdict on chain |
| [`n8n-nodes-taifoon`](https://www.npmjs.com/package/n8n-nodes-taifoon) | Taifoon in an n8n workflow |

## Where the values come from

The network, the USDC token, the payment service and its schemes are vendored from Taifoon's coord language into
[`coord-lang/incentiv.json`](coord-lang/incentiv.json) and checked by [`cue/incentiv.cue`](cue/incentiv.cue). The price, payee and
window of every call are read from the service's own 402 at call time. The words the CLI prints live in
[`src/words.json`](src/words.json).

`npm test` holds every encoding to viem's; `npm run test:live` reads Incentiv mainnet. Changes: [`CHANGELOG.md`](CHANGELOG.md).

## Links

- Incentiv's x402 guide: <https://incentiv.io/docs/developers/x402.html> and the
  [spec of both schemes](https://github.com/IncentivNetwork/incentiv-x402-public/blob/main/docs/SPEC.md)
- Taifoon API: <https://coord.taifoon.dev/v1/openapi.json> · MCP: <https://coord.taifoon.dev/mcp> · <https://www.taifoon.io>

MIT licensed.
