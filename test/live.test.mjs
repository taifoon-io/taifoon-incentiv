// Live, against Incentiv mainnet and Taifoon's public endpoints (LIVE=1). Reads only: nothing is signed, sent or paid.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { concat, encodeFunctionData, pad, parseAbi, toHex } from 'viem';
import { RAIL, EOA, USEROP, ENTRY_POINT, discover, executeBatchData, nonceKey, prove, rpc, terms, transferData, userOpHash } from '../src/index.mjs';

const live = { skip: process.env.LIVE !== '1' && 'set LIVE=1 to read the live endpoints' };
const PAYTO = '0x1111111111111111111111111111111111111111';

test('the EntryPoint on chain hashes an operation as userOpHash does', live, async () => {
  const op = { sender: PAYTO, nonce: `0x${((nonceKey(`0x${'cd'.repeat(32)}`, 1763300000) << 64n) | 0n).toString(16)}`,
    callData: executeBatchData([{ to: RAIL.token.address, data: transferData(PAYTO, 800n) }]), callGasLimit: '0x15f90', verificationGasLimit: '0x249f0',
    preVerificationGas: '0xc350', maxFeePerGas: '0x77359400', maxPriorityFeePerGas: '0x3b9aca00' };
  const packed = { sender: op.sender, nonce: BigInt(op.nonce), initCode: '0x', callData: op.callData,
    accountGasLimits: concat([pad(toHex(BigInt(op.verificationGasLimit)), { size: 16 }), pad(toHex(BigInt(op.callGasLimit)), { size: 16 })]),
    preVerificationGas: BigInt(op.preVerificationGas), gasFees: concat([pad(toHex(BigInt(op.maxPriorityFeePerGas)), { size: 16 }), pad(toHex(BigInt(op.maxFeePerGas)), { size: 16 })]),
    paymasterAndData: '0x', signature: '0x' };
  const abi = parseAbi(['struct P { address sender; uint256 nonce; bytes initCode; bytes callData; bytes32 accountGasLimits; uint256 preVerificationGas; bytes32 gasFees; bytes paymasterAndData; bytes signature; }', 'function getUserOpHash(P userOp) view returns (bytes32)']);
  const onChain = await rpc('eth_call', [{ to: ENTRY_POINT, data: encodeFunctionData({ abi, functionName: 'getUserOpHash', args: [packed] }) }, 'latest']);
  assert.equal(userOpHash(op, ENTRY_POINT, RAIL.chain_id), onChain);
});

test('the discovery document lists walls that take Incentiv, and a wall answers 402 with both schemes', live, async () => {
  const walls = await discover();
  assert.ok(walls.length > 0);
  const w = walls.find((x) => x.method === 'POST' && x.resource.includes('/v1/x402/class/')) ?? walls[0];
  const t = await terms(w.resource, { method: w.method });
  assert.equal(t.status, 402);
  assert.deepEqual(t.accepts.map((a) => a.scheme).sort(), [EOA, USEROP].sort());
});

test('an Incentiv block is proven under the Taifoon root', live, async () => {
  const p = await prove();
  assert.equal(p.network, RAIL.network);
  assert.match(p.block.hash, /^0x[0-9a-f]{64}$/);
  assert.ok(p.block.siblings_to_root > 0);
});
