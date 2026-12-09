# Contributing

Small, checked changes are welcome.

- `npm test` must pass offline, and `npm run test:live` against Incentiv mainnet. Every encoding is held to viem's.
- `node skills/run.mjs --check`: each SKILL.md is its `steps.json`.
- The network, token and facilitator come from `coord-lang/incentiv.json` only. Do not type a network, a token, an address or a price.
- Never add a key, a signature or an address of an account that signs.
- Open an issue before a large change.
