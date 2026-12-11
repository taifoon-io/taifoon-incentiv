# Taifoon × Incentiv: the announcement kit

Everything for one announcement: the proposal, an X thread, a LinkedIn post, the images and the commands behind every line.
Nothing here is posted by itself. Handles are left as `{@incentiv}` for the poster to confirm.

## 1. The proposal

- **Angle: the announcement is a command.** Every post carries one `npx` line the reader can run in seconds, and the image shows what
  that line printed. Nobody has to take a claim on trust.
- **The one claim:** an AI agent can pay Taifoon services in USDC on Incentiv, from a plain wallet or an ERC-4337 smart account, at
  one price, from one npx line that holds no key.
- **Who it is for:** agent builders and x402 developers on Incentiv first; then Incentiv's community (smart accounts, paymasters),
  and the Incentiv team, whose quote post carries it to their followers.
- **Why it travels:** it is runnable (`npx -y @taifoon/incentiv`), it is visual (the two ways to pay as one dial), and every
  follow-up adds one more command a reader can check.
- **One call to action:** run `npx -y @taifoon/incentiv`. The post and the npm page close the thread.

## 2. X thread

Lead post with `card-x-1600x900.png`. Each post is under 280 as X counts it (a link counts 23).

**1/ (lead)**

```text
Taifoon × {@incentiv}: AI agents can now pay Taifoon services in USDC on Incentiv, from a plain wallet or a smart account.

One line, no key, no sign-up:

npx -y @taifoon/incentiv

It lists the services, reads a price both ways, and proves the newest Incentiv block.
```

**2/**

```text
One price, two ways to pay.

npx -y @taifoon/incentiv terms

reads a service's HTTP 402: one amount, one payee.

Wallet: signs one USDC transfer, gas in CENT.
Smart account: signs one ERC-4337 operation; a paymaster can take the gas in USDC.
```

**3/**

```text
Listed where Incentiv buyers look: Taifoon services are in Incentiv's own x402 catalog, each with its price.

https://x402.incentiv.io/discovery/resources
```

**4/** with `terminal-grade.png`

```text
Work is checked before the seller is paid. Code runs the checks, and each grade carries a digest anyone can recompute.

npx -y @taifoon/incentiv grade

prints the newest graded jobs: verdict, code checks passed, digest.
```

**5/** with `terminal-prove.png`

```text
Every Incentiv block sits under the Taifoon root, one hash over every chain Taifoon reads.

npx -y @taifoon/incentiv prove

ends with the block number and its public proof link.
```

**6/**

```text
The package holds no key: your wallet signs, and Incentiv's payment service settles each payment once. The same package is the library that builds both payments.

npm: https://www.npmjs.com/package/@taifoon/incentiv
Post: https://www.taifoon.io/blog/taifoon-on-incentiv-agent-payments

#x402 #AIAgents
```

On X, `@taifoon` inside `npx -y @taifoon/incentiv` is read as a mention of the X account `@taifoon`. Confirm that account is
Taifoon's before posting; if it is not, the image still carries the exact line.

## 3. LinkedIn post

One post with `card-linkedin-1200x627.png`.

```text
Taifoon × {@Incentiv}

AI agents on Incentiv can now pay for Taifoon services in USDC, from a plain wallet or an ERC-4337 smart account, at one price.

Try it in a terminal (Node 18 or newer; no key, no sign-up):

npx -y @taifoon/incentiv

Each answer ends with one line and a public link:
→ the Taifoon services that take USDC on Incentiv
→ a service's price, payable from a wallet or a smart account
→ the newest Incentiv block, proven under the Taifoon root

What builders on Incentiv get:
• Buyers in Incentiv's own x402 catalog, where Taifoon services are listed.
• One price, two ways to pay: a wallet signs one USDC transfer and pays gas in CENT; a smart account signs one ERC-4337 operation, and a paymaster can take the gas in USDC.
• One settlement: Incentiv's payment service settles each payment once, so one payment buys one answer.
• Checked work: code checks every delivery before the seller is paid, and each grade carries a digest anyone can recompute (npx -y @taifoon/incentiv grade).

The package never holds a key: your wallet signs, Incentiv settles.

Read the post: https://www.taifoon.io/blog/taifoon-on-incentiv-agent-payments
Package: https://www.npmjs.com/package/@taifoon/incentiv

#x402 #AIAgents
```

## 4. Images

Made by `node press/render.mjs`: it runs each command of [`words.json`](words.json) as written, saves the output under
[`output/`](output/), draws the SVGs in [`src/`](src/) and renders each to PNG with headless Chrome. The terminal images are the
commands' own output, drawn line by line. Run it again right before posting, so the numbers in the images are the ones the commands
print that day. Taifoon's mark comes from [`../assets/banner.svg`](../assets/banner.svg); Incentiv's mark,
[`marks/incentiv.svg`](marks/incentiv.svg), is the one on incentiv.io.

| File | Size | Use | Alt text |
|---|---|---|---|
| [`card-x-1600x900.png`](card-x-1600x900.png) | 1600 × 900 | X lead post | Taifoon and Incentiv logos. Your AI agent pays in USDC on Incentiv, from one npx line. A dial: one price in USDC, wallet (incentiv-eoa-tx) on one half, smart account (incentiv-userop) on the other. Below, a terminal running npx -y @taifoon/incentiv and its three answer lines. |
| [`card-linkedin-1200x627.png`](card-linkedin-1200x627.png) | 1200 × 627 | LinkedIn post | The same card for LinkedIn. |
| [`card-square-1080x1080.png`](card-square-1080x1080.png) | 1080 × 1080 | square feeds, quote posts | The same card, square, the dial below the headline. |
| [`terminal-grade.png`](terminal-grade.png) | 1600 wide | X post 4 | Terminal: npx -y @taifoon/incentiv grade prints the five newest graded jobs, each with its verdict, code checks and digest. |
| [`terminal-prove.png`](terminal-prove.png) | 1600 wide | X post 5 | Terminal: npx -y @taifoon/incentiv prove prints an Incentiv block proven under the Taifoon root, with its proof link. |

## 5. Try it in seconds

Node 18 or newer. Each command is public, signs nothing and ends with one line to share.

| Run | It prints |
|---|---|
| `npx -y @taifoon/incentiv` | the services, one price both ways, the newest proven Incentiv block |
| `npx -y @taifoon/incentiv discover` | the Taifoon services that take USDC on Incentiv |
| `npx -y @taifoon/incentiv terms` | a service's 402: one amount, one payee, `incentiv-eoa-tx` and `incentiv-userop` |
| `npx -y @taifoon/incentiv grade` | the newest graded jobs, each with its checks and digest |
| `npx -y @taifoon/incentiv prove` | an Incentiv block proven under the Taifoon root, with the proof link |
| `npx -y @taifoon/incentiv help` | every verb |

## 6. The commands behind each line

Saved by the last `node press/render.mjs`, in [`output/`](output/) with each exit code.

```text
$ npm view @taifoon/incentiv version
0.2.0

$ npx -y @taifoon/incentiv | grep '→'
→ 81 Taifoon services take USDC on Incentiv: https://coord.taifoon.dev/.well-known/x402
→ 0.0008 USDC on Incentiv, wallet or smart account: https://coord.taifoon.dev/v1/x402/class/inference.metered
→ Incentiv block 7269215 proven under the Taifoon root: https://coord.taifoon.dev/v1/root/proof/24101/7269215

$ npx -y @taifoon/incentiv terms | grep -E '"scheme"|"amount"|^→'
      "scheme": "incentiv-eoa-tx",
      "amount": "800",
      "scheme": "incentiv-userop",
      "amount": "800",
→ 0.0008 USDC on Incentiv, wallet or smart account: https://coord.taifoon.dev/v1/x402/class/inference.metered

$ curl -s 'https://x402.incentiv.io/discovery/resources?limit=100' | grep -o '"resource":"https://coord.taifoon.dev[^"]*"' | wc -l
      26

$ npx -y @taifoon/incentiv grade
→ the 5 newest graded jobs; one in full: npx -y @taifoon/incentiv grade decision-1796996103031-cc00f96234

$ npx -y @taifoon/incentiv prove
→ Incentiv block 7269215 proven under the Taifoon root: https://coord.taifoon.dev/v1/root/proof/24101/7269215
```

The full output of `grade` and `prove` is in [`output/grade.txt`](output/grade.txt) and [`output/prove.txt`](output/prove.txt).
