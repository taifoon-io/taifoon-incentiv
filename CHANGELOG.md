# Changelog

## 0.2.0

- Every verb ends with one line to share: the public link to what it found, priced, graded or proved, or the next command to run.
- `--json` prints the answer alone, for scripts and agents; the skills run their steps with it.
- `prove` says when a block is not under the Taifoon root and exits 2; `verify` and `pay` exit 2 when the payment is refused.
- `grade` shows each grade's verdict, code checks and digest; `terms` and `plan` show the price in USDC.
- The words the CLI prints live in `src/words.json`.
- The skills name the published command (`npx -y @taifoon/incentiv`) and explain where each value comes from.

## 0.1.0

- First release: `discover`, `terms`, `plan eoa|userop`, `verify`, `pay`, `grade`, `list`, `payout`, `prove`, and the library behind them.
