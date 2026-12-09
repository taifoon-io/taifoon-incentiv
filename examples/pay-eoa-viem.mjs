// Pay a Taifoon wall on Incentiv from your own EOA with viem (incentiv-eoa-tx): read the 402, plan the transfer, sign it with your
// wallet, have Incentiv's facilitator check it, and only with --pay send it to the wall. Your key never leaves your process.
//   node examples/pay-eoa-viem.mjs <your-address>              the plan only
//   PAYER_KEY=0x… node examples/pay-eoa-viem.mjs               signed and checked by the facilitator (/verify settles nothing)
//   PAYER_KEY=0x… node examples/pay-eoa-viem.mjs --pay         sent to the wall, which settles it and answers with the work
import { privateKeyToAccount } from 'viem/accounts';
import { EOA, discover, envelope, eoaPayload, pay, planEoa, terms, verify } from '../src/index.mjs';

const account = process.env.PAYER_KEY ? privateKeyToAccount(process.env.PAYER_KEY) : null;
const payer = account?.address ?? process.argv.find((a) => /^0x[0-9a-fA-F]{40}$/.test(a));
if (!payer) { console.error('name your address, or set PAYER_KEY for your own wallet'); process.exit(2); }

const wall = (await discover()).find((w) => w.resource.includes('/v1/x402/class/'));
const body = { messages: [{ role: 'user', content: 'Say hello in one word.' }] };
const t = await terms(wall.resource, { method: wall.method, body });
const accept = t.accepts.find((a) => a.scheme === EOA);
const plan = await planEoa(accept, { payer });
console.log(JSON.stringify({ wall: wall.resource, accept, plan }, null, 2));
if (!account || !plan.tx.gas) process.exit(0); // nothing to sign: no wallet, or a transfer the chain refuses (plan.estimate says why)

const tx = { ...plan.tx, value: 0n, gas: BigInt(plan.tx.gas), nonce: Number(plan.tx.nonce), maxFeePerGas: BigInt(plan.tx.maxFeePerGas), maxPriorityFeePerGas: BigInt(plan.tx.maxPriorityFeePerGas) };
const payload = eoaPayload(await account.signTransaction(tx));
console.log(JSON.stringify({ verify: await verify(accept, payload, t.resource) }, null, 2));
if (process.argv.includes('--pay')) console.log(JSON.stringify(await pay(wall.resource, envelope(accept, payload, t.resource), { method: wall.method, body }), null, 2));
