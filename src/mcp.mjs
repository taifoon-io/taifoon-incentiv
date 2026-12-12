// `taifoon-incentiv mcp`: the Taifoon MCP partner profile for this package, on stdio. Every tool is the remote server's: Taifoon's
// category server of this partner, filtered to its networks, with its pilot (coord.taifoon.dev/mcp/<server>/<partner>, the path from
// coord-lang). The skills that ship in skills/ are its prompts. Nothing here holds a key: TAIFOON_API_KEY, when set, rides each call
// as X-API-Key. Every word it answers with comes from src/words.json.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { createInterface } from 'node:readline';

const ROOT = new URL('../', import.meta.url);
const W = JSON.parse(readFileSync(new URL('src/words.json', ROOT), 'utf8')).mcp;
export const PARTNER = JSON.parse(readFileSync(new URL('package.json', ROOT), 'utf8')).name.split('/').pop();
// the profile's path on coord: its category server filtered to this partner (coord-lang/incentiv.json, vendored from the coord language)
const PATH = JSON.parse(readFileSync(new URL('coord-lang/incentiv.json', ROOT), 'utf8')).mcp_path;
const COORD = () => process.env.TAIFOON_COORD ?? 'https://coord.taifoon.dev';
export const serverUrl = () => `${COORD()}${PATH}`;

/** the skills of this package as MCP prompts: name and description from each SKILL.md front matter, the whole file as the text */
export function skills(dir = new URL('skills/', ROOT)) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory() && existsSync(new URL(`${d.name}/SKILL.md`, dir))).map((d) => {
    const text = readFileSync(new URL(`${d.name}/SKILL.md`, dir), 'utf8');
    const head = /^---\n([\s\S]*?)\n---/.exec(text)?.[1] ?? '';
    const field = (k) => new RegExp(`^${k}:\\s*(.+)$`, 'm').exec(head)?.[1]?.trim() ?? '';
    return { name: field('name') || d.name, description: field('description'), text };
  }).sort((a, b) => a.name.localeCompare(b.name));
}

const rpcError = (id, code, message) => ({ jsonrpc: '2.0', id: id ?? null, error: { code, message } });

/** one JSON-RPC message: prompts from the skills here, everything else from the partner's server. null for a notification. */
export async function answer(msg, { fetchImpl = fetch, key = process.env.TAIFOON_API_KEY } = {}) {
  if (msg.method === 'prompts/list') return { jsonrpc: '2.0', id: msg.id, result: { prompts: skills().map(({ name, description }) => ({ name, description })) } };
  if (msg.method === 'prompts/get') {
    const s = skills().find((x) => x.name === msg.params?.name);
    return s ? { jsonrpc: '2.0', id: msg.id, result: { description: s.description, messages: [{ role: 'user', content: { type: 'text', text: s.text } }] } }
      : rpcError(msg.id, -32602, W.unknown_prompt);
  }
  const headers = { 'content-type': 'application/json', accept: 'application/json, text/event-stream', 'x-taifoon-ref': 'npm-cli', ...(key ? { 'x-api-key': key } : {}) };
  const r = await fetchImpl(serverUrl(), { method: 'POST', headers, body: JSON.stringify(msg) });
  if (r.status === 202 || msg.id === undefined || msg.id === null) return null;
  const body = await r.json();
  // the prompts are served here: initialize says so beside the server's tools
  if (msg.method === 'initialize' && body.result) body.result.capabilities = { ...body.result.capabilities, prompts: {} };
  return body;
}

/** serve stdin to stdout, one JSON-RPC message per line, until stdin ends */
export async function serve(input = process.stdin, output = process.stdout, opts = {}) {
  for await (const line of createInterface({ input })) {
    if (!line.trim()) continue;
    let msg;
    try { msg = JSON.parse(line); } catch { output.write(`${JSON.stringify(rpcError(null, -32700, W.parse_error))}\n`); continue; }
    const out = await answer(msg, opts).catch((e) => (msg.id === undefined || msg.id === null ? null : rpcError(msg.id, -32603, `${W.unreachable}: ${e.message}`)));
    if (out) output.write(`${JSON.stringify(out)}\n`);
  }
}
