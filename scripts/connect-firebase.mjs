import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
const project = 'compraradar-20168';
function cli(args) {
  const output = execFileSync(process.platform === 'win32' ? 'npx.cmd' : 'npx', ['-y', 'firebase-tools@latest', ...args, '--project', project, '--json', '--non-interactive'], { encoding: 'utf8', shell: process.platform === 'win32', stdio: ['inherit', 'pipe', 'inherit'] });
  const result = JSON.parse(output);
  if (result.status !== 'success') throw new Error(JSON.stringify(result));
  return result.result;
}
try {
  const result = cli(['apps:list', 'WEB']);
  const apps = Array.isArray(result) ? result : result.apps || [];
  let app = apps.find(app => app.displayName === 'comprarradar');
  if (!app) app = cli(['apps:create', 'WEB', 'comprarradar']);
  const resultConfig = cli(['apps:sdkconfig', 'WEB', app.appId]);
  const config = resultConfig.sdkConfig || resultConfig;
  if (config.projectId !== project || !config.apiKey || !config.appId) throw new Error('La CLI no devolvió una configuración web válida.');
  writeFileSync('public/firebase-config.json', JSON.stringify(config, null, 2) + '\n');
  console.log(`App web vinculada a ${project}. Configuración guardada en public/firebase-config.json.`);
} catch (error) {
  console.error('No se pudo vincular Firebase. Ejecutá npx -y firebase-tools@latest login y volvé a intentar.');
  console.error(error.message); process.exitCode = 1;
}
