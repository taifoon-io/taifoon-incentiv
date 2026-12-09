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

```sh
npm install          # in this repo, or use npx @taifoon/incentiv for each command below
```

1. Find the walls that take a payment on Incentiv (Taifoon's x402 discovery document, filtered to the Incentiv network).
   ```sh
   node bin/cli.mjs discover | sed 1d
   ```
2. Read a wall's live 402. Both entries are checked against the Incentiv rail: the token, the window and, for a user operation, the EntryPoint.
   ```sh
   node bin/cli.mjs terms | sed 1d
   ```
3. An EOA: plan the signed USDC transfer (type 2, the deadline in its access list). Your wallet signs `plan.tx` (`signTransaction`); nothing is signed here.
   ```sh
   node bin/cli.mjs plan eoa $PAYER | sed 1d
   ```
4. A smart account: plan the user operation (its `executeBatch` call data, its nonce lane and nonce). Your account fills the gas fields and signs `userOpHash`.
   ```sh
   node bin/cli.mjs plan userop $PAYER | sed 1d
   ```
5. Have Incentiv's facilitator check the signed payment. `/verify` changes no state and settles nothing.
   ```sh
   node bin/cli.mjs verify --signed-tx 0x02…   # or --userop op.json
   ```
6. Send the signed payment to the wall. The wall settles it through Incentiv's facilitator and answers with the work and a PAYMENT-RESPONSE.
   ```sh
   node bin/cli.mjs pay --signed-tx 0x02… --body '{"messages":[{"role":"user","content":"hi"}]}'
   ```

Fill in: `$PAYER` your paying address on Incentiv (an EOA for incentiv-eoa-tx, a smart account for incentiv-userop).
