// Offline: every encoding is held to viem's, the 402 checks to the spec's reason codes, the envelope to a round trip.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { encodeAbiParameters, encodeFunctionData, keccak256, parseAbi } from 'viem';
import { getUserOperationHash } from 'viem/account-abstraction';
import { RAIL, EOA, USEROP, ENTRY_POINT, deadlineMarker, envelope, executeBatchData, incentivAccepts, nonceKey, paymentHeader, transferData, userOpHash, useropPayload } from '../src/index.mjs';

const PAYTO = '0x1111111111111111111111111111111111111111';
const PAYMASTER = '0x2222222222222222222222222222222222222222';
const SENDER = '0x3333333333333333333333333333333333333333';
const abi = parseAbi(['function transfer(address,uint256)', 'function executeBatch(address[],uint256[],bytes[])']);
const entry = (scheme, over = {}) => ({ scheme, network: RAIL.network, amount: '800', asset: RAIL.token.address, payTo: PAYTO, maxTimeoutSeconds: 120,
  extra: scheme === USEROP ? { entryPoint: ENTRY_POINT } : {}, ...over });

test('the rail is the vendored one: one network, its token, both schemes', () => {
  assert.equal(RAIL.network, `eip155:${RAIL.chain_id}`);
  assert.deepEqual([EOA, USEROP], RAIL.facilitator.schemes);
  assert.match(ENTRY_POINT, /^0x[0-9a-fA-F]{40}$/);
});

test('transfer and executeBatch calldata equal viem\'s', () => {
  const t = transferData(PAYTO, 800n);
  assert.equal(t, encodeFunctionData({ abi, functionName: 'transfer', args: [PAYTO, 800n] }));
  const fee = transferData(PAYMASTER, 25n);
  for (const calls of [[{ to: RAIL.token.address, data: t }], [{ to: RAIL.token.address, data: fee }, { to: RAIL.token.address, data: t }]]) {
    const want = encodeFunctionData({ abi, functionName: 'executeBatch', args: [calls.map((c) => c.to), calls.map(() => 0n), calls.map((c) => c.data)] });
    assert.equal(executeBatchData(calls), want.toLowerCase());
  }
});

test('the deadline marker is "x402", the uint64 deadline, 8 zero bytes', () => {
  const m = deadlineMarker(1763300000);
  assert.equal(m.length, 42);
  assert.equal(m, `0x78343032${(1763300000).toString(16).padStart(16, '0')}0000000000000000`);
  assert.throws(() => deadlineMarker(2n ** 64n));
});

test('the nonce lane is the top 192 bits of keccak256(abi.encode(paymentId, validUntil))', () => {
  const id = `0x${'ab'.repeat(32)}`;
  const h = keccak256(encodeAbiParameters([{ type: 'bytes32' }, { type: 'uint64' }], [id, 1763300000n]));
  assert.equal(nonceKey(id, 1763300000), BigInt(h) >> 64n);
});

test('the user operation hash equals viem\'s (EntryPoint v0.7), with and without paymaster and factory', () => {
  const base = { sender: SENDER, nonce: (123n << 64n) | 1n, callData: executeBatchData([{ to: RAIL.token.address, data: transferData(PAYTO, 800n) }]),
    callGasLimit: 90000n, verificationGasLimit: 150000n, preVerificationGas: 50000n, maxFeePerGas: 2000000000n, maxPriorityFeePerGas: 1000000000n, signature: '0x' };
  const ops = [base, { ...base, paymaster: PAYMASTER, paymasterVerificationGasLimit: 60000n, paymasterPostOpGasLimit: 40000n, paymasterData: '0x' },
    { ...base, factory: PAYMASTER, factoryData: '0xdeadbeef' }];
  for (const op of ops) {
    const want = getUserOperationHash({ userOperation: op, entryPointAddress: ENTRY_POINT, entryPointVersion: '0.7', chainId: RAIL.chain_id });
    const asHex = Object.fromEntries(Object.entries(op).map(([k, v]) => [k, typeof v === 'bigint' ? `0x${v.toString(16)}` : v]));
    assert.equal(userOpHash(asHex, ENTRY_POINT, RAIL.chain_id), want);
    assert.equal(useropPayload({ userOperation: asHex, paymentId: `0x${'00'.repeat(32)}`, validUntil: 1 }).userOpHash, want);
  }
});

test('a 402 entry off the rail is refused with the spec\'s reason; on it, kept', () => {
  const { ok, refused } = incentivAccepts([entry(EOA), entry(USEROP), entry(EOA, { asset: PAYTO }), entry(USEROP, { extra: { entryPoint: PAYTO } }),
    entry(EOA, { maxTimeoutSeconds: 301 }), entry('exact'), { ...entry(EOA), network: 'eip155:1' }]);
  assert.deepEqual(ok.map((a) => a.scheme), [EOA, USEROP]);
  assert.deepEqual(refused.map((r) => r.reason), ['asset_mismatch', 'invalid_payment_requirements', 'invalid_payment_requirements', 'invalid_scheme']);
});

test('the payment header is the x402 v2 envelope, base64 JSON', () => {
  const env = envelope(entry(EOA), { signedTransaction: '0x02ab' }, { url: 'https://example.com/x' });
  assert.deepEqual(JSON.parse(Buffer.from(paymentHeader(env), 'base64').toString()), { x402Version: 2, resource: { url: 'https://example.com/x' }, accepted: entry(EOA), payload: { signedTransaction: '0x02ab' } });
});
