#!/usr/bin/env node
// Writes coord-lang/incentiv.json from the coord language's generated exports. That file is the only place this repo gets its
// network, token and facilitator values from; nothing in src/ or bin/ types one.
//   COORD_GEN=<coord checkout>/lang/gen node scripts/vendor.mjs          write the file
//   COORD_GEN=<coord checkout>/lang/gen node scripts/vendor.mjs --check  fail when the committed file differs
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'coord-lang', 'incentiv.json');
const GEN = process.env.COORD_GEN;
if (!GEN) { process.stderr.write('vendor: set COORD_GEN to the lang/gen folder of a coord checkout\n'); process.exit(2); }
const J = (f) => JSON.parse(readFileSync(join(GEN, f), 'utf8'));

const payIn = J('pay-in.json');
const settle = J('settle-rule.json');
// the facilitator row whose schemes are not `exact` and whose one network it settles is the Incentiv network
const rows = Object.entries(payIn.facilitators).filter(([, f]) => Object.values(f.schemes ?? {}).flat().length && !Object.values(f.schemes).flat().includes('exact'));
if (rows.length !== 1) throw new Error(`vendor: expected one non-exact facilitator row, found ${rows.map(([id]) => id).join(', ') || 'none'}`);
const [id, f] = rows[0];
const [network, schemes] = Object.entries(f.schemes)[0];
const token = settle.pay_tokens[network];
if (!token) throw new Error(`vendor: the settle rule names no pay token on ${network}`);
const door = (payIn.doors ?? []).find((d) => d.network === network) ?? {};

// the MCP partner profile of this package (lang/cue/mcp-servers.cue profiles): the path `mcp` serves on stdio
const profile = J('mcp-servers.json').profiles?.['incentiv'];
if (!profile?.path) throw new Error('vendor: mcp-servers.json names no incentiv profile');

const doc = {
  generated_from: 'coord lang/gen/pay-in.json (facilitators) and lang/gen/settle-rule.json (pay_tokens), and lang/gen/mcp-servers.json (profiles: the MCP path), by scripts/vendor.mjs; never edit by hand',
  mcp_path: profile.path,
  network,
  chain_id: Number(network.split(':')[1]),
  token: { symbol: token.symbol, address: token.address, decimals: token.decimals },
  facilitator: { id, url: f.url, docs: f.terms, x402_version: 2, schemes, scheme_extra: f.scheme_extra ?? {} },
  gas: door.gas ? door.gas.replace(/\s*\([^)]*read [^)]*\)/, '') : null,
};
const text = `${JSON.stringify(doc, null, 2)}\n`;
if (process.argv.includes('--check')) {
  const now = readFileSync(OUT, 'utf8');
  if (now !== text) { process.stderr.write('vendor: coord-lang/incentiv.json differs from the coord language (node scripts/vendor.mjs)\n'); process.exit(1); }
  process.stdout.write('vendor: coord-lang/incentiv.json is current\n');
} else { writeFileSync(OUT, text); process.stdout.write(`vendor: wrote ${OUT}\n`); }
