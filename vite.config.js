import { defineConfig } from 'vite';
import { cpSync } from 'node:fs';
import { resolve } from 'node:path';

// Multi-page static site: index.html (landing) + app.html (workspace).
// The scripts in js/ are plain (non-module) scripts, so Vite does not bundle
// them. This plugin copies them, and the README linked from the footer, into the build.
function copyStaticFiles() {
  let root;
  let outDir;
  return {
    name: 'copy-static-files',
    apply: 'build',
    configResolved(config) {
      root = config.root;
      outDir = resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      for (const path of ['js', 'README.md']) {
        cpSync(resolve(root, path), resolve(outDir, path), { recursive: true });
      }
    }
  };
}

export default defineConfig({
  appType: 'mpa',
  plugins: [copyStaticFiles()],
  build: {
    rollupOptions: {
      input: {
        main: 'index.html',
        app: 'app.html'
      }
    }
  },
  server: {
    host: '0.0.0.0',
    port: 5173,
    open: false
  },
  preview: {
    host: '0.0.0.0',
    port: 5173
  }
});
