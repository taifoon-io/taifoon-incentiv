# Taifoon on Incentiv: notes for coding agents

What this repo is: the SDK (`src/`) and CLI (`bin/cli.mjs`, `taifoon-incentiv`) for paying Taifoon x402 walls on Incentiv mainnet
(`eip155:24101`) in USDC with `incentiv-eoa-tx` or `incentiv-userop`, reading grades, listing an agent, reading payouts and proving
Incentiv blocks under the Taifoon root. Nothing here holds a key: the payer signs with its own wallet, and the wall settles through
Incentiv's own facilitator.

- Try it: `node bin/cli.mjs` (the demo pays nothing). Commands: `discover`, `terms`, `plan eoa|userop`, `verify`, `pay`, `grade`,
  `list`, `payout`, `prove`. `node bin/cli.mjs help` lists them; `--json` prints the answer alone. Every word the CLI prints is in
  `src/words.json`; `bin/cli.mjs` holds no sentence.
- Tests: `npm test` (offline, every encoding held to viem's), `npm run test:live` (reads Incentiv mainnet and the public endpoints).
- Skills: `node skills/run.mjs <skill>` runs a skill's steps live; `node skills/run.mjs --render` writes each SKILL.md from its
  `steps.json`. Edit `steps.json`, never the rendered Steps section.
- Values: the network, token and facilitator come only from `coord-lang/incentiv.json` (`scripts/vendor.mjs`, checked by
  `cue vet -c cue/incentiv.cue coord-lang/incentiv.json`). Never type a network, a token or an address in `src/` or `bin/`.
- MCP: `node bin/cli.mjs mcp` (`src/mcp.mjs`) serves the partner profile `https://coord.taifoon.dev/mcp/partner/incentiv` on stdio, the skills as prompts (`examples/mcp.json`). API: `https://coord.taifoon.dev/v1/openapi.json`.

Never put a key, a signature or a secret in this repo.
