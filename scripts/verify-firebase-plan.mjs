// Uses the Firebase MCP server installed in the project-local npm cache.
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { readdirSync, existsSync } from 'node:fs';
const cache = resolve('.npm-cache/_npx');
const entry = readdirSync(cache).map(name => resolve(cache, name, 'node_modules')).find(path => existsSync(resolve(path, 'firebase-tools/lib/bin/firebase.js')) && existsSync(resolve(path, '@modelcontextprotocol/sdk/dist/esm/client/index.js')));
if (!entry) throw new Error('Primero ejecutá npx --cache .npm-cache -y firebase-tools@latest --version');
const { Client } = await import(pathToFileURL(resolve(entry, '@modelcontextprotocol/sdk/dist/esm/client/index.js')));
const { StdioClientTransport } = await import(pathToFileURL(resolve(entry, '@modelcontextprotocol/sdk/dist/esm/client/stdio.js')));
const client = new Client({ name: 'comprarradar-plan-check', version: '1.0.0' });
try {
  await client.connect(new StdioClientTransport({ command: process.execPath, args: [resolve(entry, 'firebase-tools/lib/bin/firebase.js'), 'mcp', '--dir', process.cwd(), '--only', 'core'], stderr: 'inherit' }));
  const result = await client.callTool({ name: 'firebase_get_environment', arguments: {} });
  for (const content of result.content || []) if (content.type === 'text') console.log(content.text);
} finally { await client.close(); }

