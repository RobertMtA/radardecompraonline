import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { readdirSync, existsSync, writeFileSync, readFileSync } from 'node:fs';
const cache = resolve('.npm-cache/_npx');
const entry = readdirSync(cache).map(name => resolve(cache, name, 'node_modules')).find(path => existsSync(resolve(path, 'firebase-tools/lib/bin/firebase.js')) && existsSync(resolve(path, '@modelcontextprotocol/sdk/dist/esm/client/index.js')));
if (!entry) throw new Error('Primero ejecutá npx -y firebase-tools@latest --version');
const { Client } = await import(pathToFileURL(resolve(entry, '@modelcontextprotocol/sdk/dist/esm/client/index.js')));
const { StdioClientTransport } = await import(pathToFileURL(resolve(entry, '@modelcontextprotocol/sdk/dist/esm/client/stdio.js')));
const client = new Client({ name: 'comprarradar-setup', version: '2.0.0' });
const [name = 'list', raw = '{}', output] = process.argv.slice(2);
try {
  await client.connect(new StdioClientTransport({ command: process.execPath, args: [resolve(entry, 'firebase-tools/lib/bin/firebase.js'), 'mcp', '--dir', process.cwd(), '--only', 'core,firestore'], stderr: 'inherit' }));
  const result = name === 'list' ? await client.listTools() : await client.callTool({ name, arguments: JSON.parse(raw.startsWith('@') ? readFileSync(raw.slice(1), 'utf8') : raw) }, undefined, { timeout: 120000 });
  const content = JSON.stringify(result, null, 2);
  if (output) { writeFileSync(output, content); console.log(`Resultado guardado en ${output}`); }
  else console.log(content);
} finally { await client.close(); }
