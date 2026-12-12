// `taifoon-incentiv mcp`: the partner profile on stdio. Offline: the remote server is a fake fetch.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PassThrough } from 'node:stream';
import { PARTNER, answer, serve, serverUrl, skills } from '../src/mcp.mjs';

const fake = (seen) => async (url, init) => {
  seen.push({ url, init, msg: JSON.parse(init.body) });
  const msg = JSON.parse(init.body);
  if (msg.id === undefined) return new Response(null, { status: 202 });
  const result = msg.method === 'initialize' ? { capabilities: { tools: {} }, serverInfo: { name: `taifoon-${PARTNER}` } } : { tools: [{ name: 'block' }] };
  return Response.json({ jsonrpc: '2.0', id: msg.id, result });
};

test('the profile is this package\'s partner on coord', () => {
  assert.equal(PARTNER, 'incentiv');
  assert.equal(serverUrl(), 'https://coord.taifoon.dev/mcp/partner/incentiv');
});

test('the skills are the prompts, each with its SKILL.md text', async () => {
  const s = skills();
  assert.ok(s.length >= 1 && s.every((x) => x.name && x.description && x.text.startsWith('---')));
  const list = await answer({ jsonrpc: '2.0', id: 1, method: 'prompts/list' });
  assert.deepEqual(list.result.prompts.map((p) => p.name), s.map((x) => x.name));
  const one = await answer({ jsonrpc: '2.0', id: 2, method: 'prompts/get', params: { name: s[0].name } });
  assert.equal(one.result.messages[0].content.text, s[0].text);
  assert.equal((await answer({ jsonrpc: '2.0', id: 3, method: 'prompts/get', params: { name: 'nope' } })).error.code, -32602);
});

test('every other message goes to the partner server; the key rides as X-API-Key; initialize adds prompts', async () => {
  const seen = [];
  const init = await answer({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {} }, { fetchImpl: fake(seen), key: 'tfr_x' });
  assert.deepEqual(init.result.capabilities, { tools: {}, prompts: {} });
  assert.equal(seen[0].url, serverUrl());
  assert.equal(seen[0].init.headers['x-api-key'], 'tfr_x');
  assert.equal(await answer({ jsonrpc: '2.0', method: 'notifications/initialized' }, { fetchImpl: fake(seen) }), null);
});

test('serve answers one line per request on stdout and nothing for a notification', async () => {
  const input = new PassThrough(); const output = new PassThrough(); const lines = [];
  output.on('data', (b) => lines.push(...String(b).split('\n').filter(Boolean)));
  const done = serve(input, output, { fetchImpl: fake([]) });
  input.write('{"jsonrpc":"2.0","id":1,"method":"tools/list"}\n{"jsonrpc":"2.0","method":"notifications/initialized"}\nnot json\n');
  input.end();
  await done;
  assert.equal(lines.length, 2);
  assert.deepEqual(JSON.parse(lines[0]).result.tools, [{ name: 'block' }]);
  assert.equal(JSON.parse(lines[1]).error.code, -32700);
});
