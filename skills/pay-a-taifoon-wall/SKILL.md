---
name: pay-a-taifoon-wall
description: Pay a Taifoon x402 wall on Incentiv in USDC, from an EOA (incentiv-eoa-tx: one signed transfer, gas in CENT) or a smart account (incentiv-userop: one ERC-4337 operation, gas in CENT or USDC through the paymaster). The payer signs with its own wallet and Incentiv's facilitator settles. Use when an agent on Incentiv must buy a call from a Taifoon wall.
license: MIT
metadata: {"author":"taifoon-io","version":"1.0.0","network":"eip155:24101"}
keywords: [incentiv, x402, usdc, erc-4337, user-operation, payment, taifoon]
allowed-tools: [Bash, Read]
user-invocable: true
---

# Pay a Taifoon wall on Incentiv

Use it when an agent holds USDC on Incentiv and needs one call from a Taifoon wall (a priced route that answers HTTP 402).
Do not use it to create or fund a wallet: that is your wallet's job. Nothing in this repo holds a key or signs.

## Steps

<!-- the steps below are written from steps.json by skills/run.mjs --render; edit steps.json -->

Node 18 or newer. Every command runs with npx; nothing to install. Nothing here holds a key or signs.

1. Find the services that take a payment on Incentiv. Each `resource` is a service URL you can pass to the next steps.
   ```sh
   npx -y @taifoon/incentiv discover --json
   ```
2. Read a service's price without paying. With no URL it reads the first service of step 1; to read another, add a `resource` from step 1 after the verb: `npx -y @taifoon/incentiv terms https://coord.taifoon.dev/v1/x402/class/<class>`. Both ways to pay are checked: the token, the window and, for a smart account, the EntryPoint.
   ```sh
   npx -y @taifoon/incentiv terms --json
   ```
3. A wallet (EOA): plan the USDC transfer for the same service (`plan eoa $PAYER <url>`; no URL is the service of step 2). Your wallet signs `plan.tx` with `signTransaction`; nothing is signed here.
   ```sh
   npx -y @taifoon/incentiv plan eoa $PAYER --json
   ```
4. A smart account: plan the user operation (its `executeBatch` call data, nonce lane and nonce). Your account fills the gas fields and signs `userOpHash`.
   ```sh
   npx -y @taifoon/incentiv plan userop $PAYER --json
   ```
5. Have Incentiv's payment service check your signed payment (the `0x02…` your wallet returned, or the signed operation as `op.json`). It changes nothing and settles nothing. It answers `isValid`: when true, the last line names the `pay` command to run next; when false, it names the reason and exits 2.
   ```sh
   npx -y @taifoon/incentiv verify --signed-tx 0x02…   # or --userop op.json
   ```
6. Send the signed payment with the request body the service expects. The service settles it through Incentiv's payment service and answers with the work; the last line names the command that proves the payment.
   ```sh
   npx -y @taifoon/incentiv pay --signed-tx 0x02… --body '{"messages":[{"role":"user","content":"hi"}]}'
   ```

Fill in: `$PAYER` your paying address on Incentiv (an EOA for incentiv-eoa-tx, a smart account for incentiv-userop).
