// Taifoon on Incentiv: discover the walls, read a wall's 402, plan a payment for the payer's own wallet to sign, check it with
// Incentiv's facilitator, send it to the wall, then read the grade, the listing, the payout and the proof. Nothing here holds a key,
// signs or settles: the payer signs with its own wallet, and the wall settles through Incentiv's own facilitator.
import { readFileSync } from 'node:fs';
import { deadlineMarker, executeBatchData, getNonceData, nonceKey, randomId, transferData, userOpHash } from './abi.mjs';

export * from './abi.mjs';
/** the network, token and facilitator, vendored from the coord language (scripts/vendor.mjs) */
export const RAIL = JSON.parse(readFileSync(new URL('../coord-lang/incentiv.json', import.meta.url), 'utf8'));
export const [EOA, USEROP] = RAIL.facilitator.schemes;
export const ENTRY_POINT = RAIL.facilitator.scheme_extra[USEROP].entryPoint;
/** the longest window a payment's deadline may stand (spec 2.1) */
export const MAX_WINDOW_S = 300;

const COORD = () => process.env.TAIFOON_COORD ?? 'https://coord.taifoon.dev';
const lc = (s) => String(s ?? '').toLowerCase();
const b64json = (s) => JSON.parse(Buffer.from(s, 'base64').toString('utf8'));
const toB64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64');
const hex = (n) => `0x${BigInt(n).toString(16)}`;

async function getJson(url, init) {
  const r = await fetch(url, { ...init, signal: AbortSignal.timeout(30_000) });
  const text = await r.text();
  let body; try { body = JSON.parse(text); } catch { body = { text: text.slice(0, 500) }; }
  return { status: r.status, headers: r.headers, body };
}
export const coord = async (path, init) => (await getJson(`${COORD()}${path}`, init)).body;

/** the healthiest public RPC of the network, as the coord rotation reads it */
export async function rpcUrl() {
  if (process.env.INCENTIV_RPC) return process.env.INCENTIV_RPC;
  const d = await coord(`/v1/rpc/${RAIL.chain_id}`);
  if (!d.best) throw new Error(`no RPC for ${RAIL.network} in the coord rotation`);
  return d.best;
}
export async function rpc(method, params = []) {
  const { body } = await getJson(await rpcUrl(), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) });
  if (body.error) throw new Error(`${method}: ${body.error.message}`);
  return body.result;
}

/** The accepts entries of a 402 that pay on Incentiv, each checked against the vendored rail; `refused` names the ones that do not. */
export function incentivAccepts(accepts = []) {
  const ok = []; const refused = [];
  for (const a of accepts) {
    if (a.network !== RAIL.network) continue;
    const why = !RAIL.facilitator.schemes.includes(a.scheme) ? 'invalid_scheme'
      : lc(a.asset) !== lc(RAIL.token.address) ? 'asset_mismatch'
      : !(Number(a.maxTimeoutSeconds) > 0 && Number(a.maxTimeoutSeconds) <= MAX_WINDOW_S) ? 'invalid_payment_requirements'
      : !/^[1-9][0-9]*$/.test(String(a.amount)) ? 'invalid_payment_requirements'
      : a.scheme === USEROP && lc(a.extra?.entryPoint) !== lc(ENTRY_POINT) ? 'invalid_payment_requirements'
      : null;
    (why ? refused : ok).push(why ? { scheme: a.scheme, reason: why } : a);
  }
  return { ok, refused };
}

/** Every resource in Taifoon's x402 discovery document that takes a payment on Incentiv, with its Incentiv accepts entries. */
export async function discover() {
  const d = await coord('/.well-known/x402');
  return (d.resourceCatalog ?? []).map((r) => ({ resource: r.resource, method: r.method, description: r.description, accepts: incentivAccepts(r.accepts).ok }))
    .filter((r) => r.accepts.length);
}

/** A wall's live 402: called with no payment, its PAYMENT-REQUIRED terms decoded and its Incentiv entries checked. */
export async function terms(url, { method = 'POST', body = {} } = {}) {
  const init = { method, headers: { 'content-type': 'application/json' }, ...(method === 'GET' ? {} : { body: JSON.stringify(body) }) };
  const r = await getJson(url, init);
  const header = r.headers.get('payment-required');
  const req = header ? b64json(header) : r.body?.x402 ?? r.body;
  const { ok, refused } = incentivAccepts(req?.accepts);
  return { status: r.status, x402Version: req?.x402Version ?? null, resource: req?.resource ?? { url }, accepts: ok, refused };
}

const windowOf = (accept) => Math.min(Number(accept.maxTimeoutSeconds), MAX_WINDOW_S);

/**
 * incentiv-eoa-tx: the type-2 transaction the payer's own wallet signs (viem `signTransaction`, ethers `signTransaction`), read
 * against the chain: the payer's next confirmed nonce, the fees and the gas of the transfer (the chain's estimate and a quarter more;
 * the facilitator refuses a transfer naming more gas than the spec allows). A transfer the chain refuses to estimate has no gas:
 * `estimate.refused` says why (most often the payer's balance). Nothing is signed or sent here.
 */
export async function planEoa(accept, { payer, nowS = Math.floor(Date.now() / 1000) } = {}) {
  if (accept.scheme !== EOA) throw new Error(`planEoa takes a ${EOA} entry`);
  if (!/^0x[0-9a-fA-F]{40}$/.test(payer ?? '')) throw new Error('name the paying address');
  const validUntil = nowS + windowOf(accept);
  const data = transferData(accept.payTo, accept.amount);
  const [latest, pending, block, tip] = await Promise.all([rpc('eth_getTransactionCount', [payer, 'latest']), rpc('eth_getTransactionCount', [payer, 'pending']),
    rpc('eth_getBlockByNumber', ['latest', false]), rpc('eth_maxPriorityFeePerGas').catch(() => '0x0')]);
  let gas = null; let estimate;
  try { const e = BigInt(await rpc('eth_estimateGas', [{ from: payer, to: accept.asset, data }])); estimate = hex(e); gas = hex((e * 5n) / 4n); }
  catch (e) { estimate = { refused: e.message }; }
  const base = BigInt(block.baseFeePerGas ?? (await rpc('eth_gasPrice')));
  const prio = BigInt(tip);
  return {
    scheme: EOA, payer, validUntil,
    waits_on_pending: BigInt(pending) > BigInt(latest),
    estimate,
    tx: { type: 'eip1559', chainId: RAIL.chain_id, to: accept.asset, value: '0x0', data, gas, nonce: hex(latest),
      maxPriorityFeePerGas: hex(prio), maxFeePerGas: hex(base * 2n + prio), accessList: [{ address: deadlineMarker(validUntil), storageKeys: [] }] },
  };
}
/** the incentiv-eoa-tx payload of a signed transaction */
export const eoaPayload = (signedTransaction) => {
  if (!/^0x02[0-9a-fA-F]+$/.test(signedTransaction ?? '')) throw new Error('a signed type-2 transaction starts with 0x02');
  return { signedTransaction };
};

/**
 * incentiv-userop: the calls, the nonce lane and the nonce of a smart account's payment. The payer's own account tooling fills the gas
 * fields, signs `userOpHash` (EIP-191) and hands back the operation; `useropPayload` wraps it. Nothing is signed or sent here.
 * With `paymaster` and `fee` the paymaster form is used (the fee transfer first); without, the account pays gas in CENT.
 */
export async function planUserOp(accept, { sender, paymaster, fee, paymentId = randomId(), nowS = Math.floor(Date.now() / 1000) } = {}) {
  if (accept.scheme !== USEROP) throw new Error(`planUserOp takes a ${USEROP} entry`);
  if (!/^0x[0-9a-fA-F]{40}$/.test(sender ?? '')) throw new Error('name the paying smart account');
  const validUntil = nowS + windowOf(accept);
  const key = nonceKey(paymentId, validUntil);
  const calls = [...(paymaster ? [{ to: accept.asset, data: transferData(paymaster, fee) }] : []), { to: accept.asset, data: transferData(accept.payTo, accept.amount) }];
  const nonce = await rpc('eth_call', [{ to: ENTRY_POINT, data: getNonceData(sender, key) }, 'latest']);
  return { scheme: USEROP, sender, entryPoint: ENTRY_POINT, chainId: RAIL.chain_id, paymentId, validUntil, nonceKey: hex(key), nonce: hex(BigInt(nonce)),
    callData: executeBatchData(calls), form: paymaster ? 'paymaster' : 'cent' };
}
/** the incentiv-userop payload of a signed operation; its hash is recomputed so a wrong one is refused here, before any facilitator */
export function useropPayload({ userOperation, paymentId, validUntil }) {
  const hash = userOpHash(userOperation, ENTRY_POINT, RAIL.chain_id);
  return { userOperation, userOpHash: hash, paymentId, validUntil };
}

/** the x402 v2 payment envelope of an accepts entry and its payload */
export const envelope = (accept, payload, resource) => ({ x402Version: 2, ...(resource ? { resource } : {}), accepted: accept, payload });
export const paymentHeader = (env) => toB64(env);

/** Incentiv's facilitator /verify of a payment: read-only, it changes no state and settles nothing */
export async function verify(accept, payload, resource) {
  const { status, body } = await getJson(`${RAIL.facilitator.url}/verify`, { method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ x402Version: 2, paymentPayload: envelope(accept, payload, resource), paymentRequirements: accept }) });
  return { status, ...body };
}

/** Send a signed payment to the wall; the wall settles it through Incentiv's facilitator and answers with the work */
export async function pay(url, env, { method = 'POST', body = {} } = {}) {
  const r = await getJson(url, { method, headers: { 'content-type': 'application/json', 'payment-signature': paymentHeader(env) }, ...(method === 'GET' ? {} : { body: JSON.stringify(body) }) });
  const pr = r.headers.get('payment-response');
  return { status: r.status, settlement: pr ? b64json(pr) : null, body: r.body };
}

/** a grade: the Jev decision a delivery got; with no id, the graded jobs across the layer */
export const grade = (decisionId) => coord(decisionId ? `/v1/judge/decisions/${encodeURIComponent(decisionId)}` : '/v1/jev/jobs');

/** List an agent by the URL of its own card. Returns the request; with `send` and a key it is posted. */
export async function listAgent({ cardUrl, apiKey, send = false }) {
  const request = { method: 'POST', url: `${COORD()}/v1/agents/register`, body: { card_url: cardUrl } };
  if (!send) return { request };
  if (!apiKey) throw new Error('a key is needed to list: POST /v1/register returns a free one');
  const { status, body } = await getJson(request.url, { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': apiKey }, body: JSON.stringify(request.body) });
  return { request, status, answer: body };
}

/** the payout state of a sale: what the buyer paid, the grade and the seller's leg; with no id and a seller's key, its own sales */
export const payout = (saleId, { apiKey } = {}) => coord(saleId ? `/v1/resale/sales/${encodeURIComponent(saleId)}` : `/v1/resale/sales${apiKey ? '?mine=1' : ''}`,
  apiKey ? { headers: { 'x-api-key': apiKey } } : undefined);

/** An Incentiv block (the newest under the root by default) and its proof under the Taifoon root; with a tx, the tx's proof too */
export async function prove({ block, tx } = {}) {
  const clock = await coord(`/v1/clock/${RAIL.chain_id}`);
  const txProof = tx ? await coord(`/v1/proof/tx/${RAIL.chain_id}/${tx}`) : null;
  const b = block ?? txProof?.block_number ?? clock.ours;
  const p = await coord(`/v1/root/proof/${RAIL.chain_id}/${b}`);
  return {
    network: RAIL.network, clock: { status: clock.status, ours: clock.ours, tip: clock.tip, block_time_s: clock.block_time_s },
    proven: p.proven !== false && (p.block_siblings?.length ?? 0) > 0,
    block: { number: p.block_number, hash: p.block_hash, siblings_to_root: p.block_siblings?.length ?? 0, twig_root: p.twig_root, mini_mmr_root: p.mini_mmr_root },
    ...(txProof ? { tx: { hash: tx, ok: txProof.ok, proven: txProof.proven, proof_state: txProof.proof_state, checks: txProof.checks } } : {}),
    read: `${COORD()}/v1/root/proof/${RAIL.chain_id}/${b}`,
  };
}
