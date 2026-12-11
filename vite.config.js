import { defineConfig } from 'vite';
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
export default defineConfig({
  plugins: [{
    name: 'comprarradar-offline-assets',
    apply: 'build',
    closeBundle() {
      const assets = readdirSync('dist/assets').map(name => `/assets/${name}`);
      const shell = ['/', '/index.html', '/manifest.webmanifest', '/icon-192.png', '/icon-512.png', '/images/redmi-buds.svg', '/images/tapo-c200.svg', '/images/guide.svg', ...assets.filter(path => !path.includes('/admin-'))];
      const source = readFileSync('dist/sw.js', 'utf8');
      writeFileSync('dist/sw.js', source.replace(/cache\.addAll\(\[[^\]]*\]\)/, `cache.addAll(${JSON.stringify(shell)})`));
    }
  }]
});
