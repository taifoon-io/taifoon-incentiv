// The encodings an Incentiv x402 payment needs: canonical ABI words, the ERC-20 transfer, the smart account's executeBatch, the
// deadline marker of incentiv-eoa-tx, the nonce lane of incentiv-userop and the ERC-4337 v0.7 user operation hash.
// Spec: https://github.com/IncentivNetwork/incentiv-x402-public/blob/main/docs/SPEC.md (sections 3.3 and 4.3). Pure functions.
import { keccak_256 } from '@noble/hashes/sha3';

const HEX = /^0x[0-9a-fA-F]*$/;
export const strip = (h) => {
  if (typeof h !== 'string' || !HEX.test(h)) throw new TypeError(`not hex: ${String(h).slice(0, 80)}`);
  return h.slice(2).toLowerCase();
};
const bytesOf = (h) => {
  const s = strip(h);
  if (s.length % 2) throw new TypeError('odd-length hex');
  return Uint8Array.from(s.match(/../g) ?? [], (b) => parseInt(b, 16));
};
const hexOf = (u8) => `0x${Array.from(u8, (b) => b.toString(16).padStart(2, '0')).join('')}`;

/** keccak256 of hex bytes (`0x…`) or of a UTF-8 string */
export const keccak = (v) => hexOf(keccak_256(typeof v === 'string' && v.startsWith('0x') ? bytesOf(v) : new TextEncoder().encode(v)));
export const selector = (signature) => keccak(signature).slice(0, 10);

/** one 32-byte word: an unsigned integer, or an address / bytes32 left-padded */
export function word(v) {
  if (typeof v === 'bigint' || typeof v === 'number') {
    const n = BigInt(v);
    if (n < 0n || n >= 1n << 256n) throw new RangeError('uint256 out of range');
    return n.toString(16).padStart(64, '0');
  }
  const s = strip(v);
  if (s.length > 64) throw new RangeError('more than 32 bytes');
  return s.padStart(64, '0');
}
const address = (a) => {
  if (!/^0x[0-9a-fA-F]{40}$/.test(a)) throw new TypeError(`not an address: ${a}`);
  return word(a);
};

const TRANSFER = selector('transfer(address,uint256)');
const EXECUTE_BATCH = selector('executeBatch(address[],uint256[],bytes[])');
const GET_NONCE = selector('getNonce(address,uint192)');

/** `transfer(to, amount)` calldata, canonical */
export const transferData = (to, amount) => `${TRANSFER}${address(to)}${word(BigInt(amount))}`;

/** `executeBatch(dest[], value[], func[])` calldata, canonical, every value 0 */
export function executeBatchData(calls) {
  const n = calls.length;
  const dests = `${word(n)}${calls.map((c) => address(c.to)).join('')}`;
  const values = `${word(n)}${calls.map(() => word(0n)).join('')}`;
  const bodies = calls.map((c) => { const d = strip(c.data); const pad = d.padEnd(Math.ceil(d.length / 64) * 64, '0'); return `${word(d.length / 2)}${pad}`; });
  let off = n * 32; const heads = [];
  for (const b of bodies) { heads.push(word(off)); off += b.length / 2; }
  const funcs = `${word(n)}${heads.join('')}${bodies.join('')}`;
  const o1 = 3 * 32; const o2 = o1 + dests.length / 2; const o3 = o2 + values.length / 2;
  return `${EXECUTE_BATCH}${word(o1)}${word(o2)}${word(o3)}${dests}${values}${funcs}`;
}

/** incentiv-eoa-tx: the access-list address that carries the deadline: "x402", validUntil as a big-endian uint64, 8 zero bytes */
export function deadlineMarker(validUntil) {
  const v = BigInt(validUntil);
  if (v < 0n || v >= 1n << 64n) throw new RangeError('validUntil is not a uint64');
  return `0x78343032${v.toString(16).padStart(16, '0')}${'0'.repeat(16)}`;
}

/** incentiv-userop: the nonce key, the top 192 bits of keccak256(abi.encode(bytes32 paymentId, uint64 validUntil)) */
export function nonceKey(paymentId, validUntil) {
  if (!/^0x[0-9a-fA-F]{64}$/.test(paymentId)) throw new TypeError('paymentId is not 32 bytes');
  return BigInt(keccak(`0x${word(paymentId)}${word(BigInt(validUntil))}`)) >> 64n;
}

/** EntryPoint.getNonce(sender, key) calldata */
export const getNonceData = (sender, key) => `${GET_NONCE}${address(sender)}${word(BigInt(key))}`;

const u128 = (v) => BigInt(v ?? 0).toString(16).padStart(32, '0');
const dyn = (h) => (h == null ? '' : strip(h));

/** The ERC-4337 v0.7 hash of an unpacked user operation (hex fields, as the payload carries them) for an EntryPoint on a chain */
export function userOpHash(op, entryPoint, chainId) {
  const initCode = op.factory ? `0x${strip(op.factory)}${dyn(op.factoryData)}` : '0x';
  const paymasterAndData = op.paymaster
    ? `0x${strip(op.paymaster)}${u128(op.paymasterVerificationGasLimit)}${u128(op.paymasterPostOpGasLimit)}${dyn(op.paymasterData)}` : '0x';
  const packed = [
    address(op.sender), word(BigInt(op.nonce)), keccak(initCode).slice(2), keccak(op.callData).slice(2),
    `${u128(op.verificationGasLimit)}${u128(op.callGasLimit)}`, word(BigInt(op.preVerificationGas)),
    `${u128(op.maxPriorityFeePerGas)}${u128(op.maxFeePerGas)}`, keccak(paymasterAndData).slice(2),
  ].join('');
  return keccak(`0x${keccak(`0x${packed}`).slice(2)}${address(entryPoint)}${word(BigInt(chainId))}`);
}

/** 32 random bytes, a fresh paymentId */
export const randomId = () => hexOf(globalThis.crypto.getRandomValues(new Uint8Array(32)));
