#!/usr/bin/env node
// taifoon-incentiv: Taifoon's x402 walls on Incentiv from a terminal. Reads and unsigned plans by default; `pay` sends only a payment
// the payer signed with its own wallet. Nothing here holds a key.
import { readFileSync } from 'node:fs';
import { RAIL, EOA, USEROP, discover, envelope, eoaPayload, grade, listAgent, pay, payout, planEoa, planUserOp, prove, terms, useropPayload, verify } from '../src/index.mjs';

const argv = process.argv.slice(2);
const flag = (name) => { const i = argv.indexOf(`--${name}`); return i >= 0 ? argv[i + 1] : undefined; };
const has = (name) => argv.includes(`--${name}`);
const pos = argv.filter((a, i) => !a.startsWith('--') && !(i > 0 && argv[i - 1].startsWith('--') && !['send'].includes(argv[i - 1].slice(2))));
const out = (o) => console.log(JSON.stringify(o, null, 2));
const isTx = (v) => /^0x[0-9a-fA-F]{64}$/.test(v ?? '');

/** the wall a command works on: the URL given, else the first class wall of the discovery document */
async function wallOf(url) {
  if (url) return { resource: url, method: flag('method') ?? 'POST' };
  const walls = await discover();
  const w = walls.find((x) => x.method === 'POST' && x.resource.includes('/v1/x402/class/')) ?? walls[0];
  if (!w) throw new Error(`no wall in the discovery document takes ${RAIL.network}`);
  return w;
}
const body = () => (flag('body') ? JSON.parse(flag('body')) : {});
async function acceptOf(url, scheme) {
  const w = await wallOf(url);
  const t = await terms(w.resource, { method: w.method, body: body() });
  const a = t.accepts.find((x) => x.scheme === scheme);
  if (!a) throw new Error(`the wall's 402 offers no ${scheme} entry (status ${t.status})`);
  return { wall: w, accept: a, resource: t.resource };
}
/** the signed payment named on the command line: --signed-tx 0x02… (an EOA) or --userop <file.json> (a smart account) */
function signed() {
  if (flag('signed-tx')) return { scheme: EOA, payload: eoaPayload(flag('signed-tx')) };
  if (flag('userop')) return { scheme: USEROP, payload: useropPayload(JSON.parse(readFileSync(flag('userop'), 'utf8'))) };
  throw new Error('name the signed payment: --signed-tx 0x02… or --userop <file.json>');
}

const commands = {
  async discover() {
    const walls = await discover();
    return { network: RAIL.network, walls: walls.length, first: walls.slice(0, 8).map((w) => ({ resource: w.resource, method: w.method, schemes: w.accepts.map((a) => a.scheme) })) };
  },
  async terms() {
    const w = await wallOf(pos[1]);
    return { wall: w.resource, ...(await terms(w.resource, { method: w.method, body: body() })) };
  },
  async plan() {
    const scheme = pos[1] === 'userop' ? USEROP : EOA;
    const who = pos[2];
    if (!who) return { usage: 'plan eoa <your-address> [wall-url] | plan userop <your-smart-account> [wall-url] [--paymaster 0x… --fee <units>]' };
    const { wall, accept } = await acceptOf(pos[3], scheme);
    const plan = scheme === EOA ? await planEoa(accept, { payer: who }) : await planUserOp(accept, { sender: who, paymaster: flag('paymaster'), fee: flag('fee') });
    return { wall: wall.resource, accept, plan, signs: scheme === EOA ? 'your wallet signs plan.tx (signTransaction); then: verify / pay --signed-tx 0x02…' : 'your account fills the gas fields and signs userOpHash; then: verify / pay --userop op.json' };
  },
  async verify() {
    const s = signed();
    const { accept, resource } = await acceptOf(pos[1], s.scheme);
    return { facilitator: RAIL.facilitator.url, ...(await verify(accept, s.payload, resource)) };
  },
  async pay() {
    const s = signed();
    const { wall, accept, resource } = await acceptOf(pos[1], s.scheme);
    return { wall: wall.resource, ...(await pay(wall.resource, envelope(accept, s.payload, resource), { method: wall.method, body: body() })) };
  },
  grade: () => grade(pos[1]),
  async list() {
    if (!pos[1]) return { usage: 'list <your-agent-card-url> [--send]   (with --send, TAIFOON_API_KEY is the key; POST /v1/register returns a free one)' };
    return listAgent({ cardUrl: pos[1], apiKey: process.env.TAIFOON_API_KEY, send: has('send') });
  },
  payout: () => payout(pos[1], { apiKey: process.env.TAIFOON_API_KEY }),
  prove: () => prove(isTx(pos[1]) ? { tx: pos[1] } : pos[1] ? { block: Number(pos[1]) } : {}),
};

const help = `taifoon-incentiv <command>   (${RAIL.network}, schemes ${RAIL.facilitator.schemes.join(' and ')})
  demo                       discover, the 402 of a wall and the proof of a block; pays nothing (the default)
  discover                   the Taifoon walls that take a payment on Incentiv
  terms [wall-url]           a wall's live 402: the ${EOA} and ${USEROP} entries, checked
  plan eoa|userop <payer> [wall-url]   the payment your own wallet signs; nothing is signed here
  verify [wall-url] --signed-tx 0x02… | --userop op.json   Incentiv's facilitator checks it; nothing settles
  pay [wall-url] --signed-tx 0x02… | --userop op.json      send your signed payment to the wall; the work comes back
  grade [decision-id]        a delivery's Jev decision; with no id, the graded jobs
  list <card-url> [--send]   list an agent by its own card (POST /v1/agents/register)
  payout [sale-id]           a sale's payout state; with no id and TAIFOON_API_KEY, your own sales as a seller
  prove [block|tx]           an Incentiv block (or transaction) proven under the Taifoon root`;

const cmd = argv[0] ?? 'demo';
if (cmd === 'help' || cmd === '--help') { console.log(help); process.exit(0); }
if (cmd !== 'demo' && !commands[cmd]) { console.log(help); process.exit(1); }
for (const name of cmd === 'demo' ? ['discover', 'terms', 'prove'] : [cmd]) {
  console.log(`# ${name}`);
  try { out(await commands[name]()); } catch (e) { console.log(`# ${name} failed: ${e.message}`); process.exitCode = 1; }
}
