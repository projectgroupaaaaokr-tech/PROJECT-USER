import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {build, defineConfig, type Plugin} from 'vite';

function getLatestMtimeMs(targetPath: string): number {
  if (!fs.existsSync(targetPath)) return 0;
  const stat = fs.statSync(targetPath);
  if (!stat.isDirectory()) return stat.mtimeMs;
  let latest = stat.mtimeMs;
  for (const entry of fs.readdirSync(targetPath)) {
    if (entry === 'node_modules' || entry === 'dist' || entry.startsWith('.')) continue;
    const child = getLatestMtimeMs(path.join(targetPath, entry));
    if (child > latest) latest = child;
  }
  return latest;
}

function replaceOnce(source: string, needle: string, replacement: string): string {
  const idx = source.indexOf(needle);
  if (idx === -1) return source;
  return source.slice(0, idx) + replacement + source.slice(idx + needle.length);
}

async function buildStandaloneGameHtml(rootDir: string): Promise<string> {
  const result = await build({
    configFile: false,
    root: rootDir,
    logLevel: 'silent',
    resolve: {
      alias: {
        '@': path.resolve(rootDir, '.'),
      },
    },
    plugins: [react(), tailwindcss()],
    build: {
      write: false,
      copyPublicDir: false,
      minify: true,
      cssCodeSplit: false,
      assetsInlineLimit: 100 * 1024 * 1024,
      rollupOptions: {
        output: {
          format: 'iife',
          name: 'PuebloDeLosMuertosApp',
          inlineDynamicImports: true,
          entryFileNames: 'bundle.js',
          assetFileNames: 'bundle.[ext]',
        },
      },
    },
  });

  const outputs = Array.isArray(result) ? result : [result];
  let jsCode = '';
  const cssParts: string[] = [];

  for (const out of outputs) {
    if (!('output' in out)) continue;
    for (const item of out.output) {
      if (item.type === 'chunk') {
        jsCode += `${item.code}\n`;
      } else if (item.type === 'asset' && item.fileName.endsWith('.css')) {
        const cssText =
          typeof item.source === 'string'
            ? item.source
            : Buffer.from(item.source).toString('utf8');
        cssParts.push(cssText);
      }
    }
  }

  // Inline public/assets/aistudio/* references used directly by UI components so the single HTML works offline / file://
  const comicAssetPath = '/assets/aistudio/D_a_de_los_Muertos__Das_bunte_Interview_2ee04478.png';
  const comicDiskPath = path.join(
    rootDir,
    'public',
    'assets',
    'aistudio',
    'D_a_de_los_Muertos__Das_bunte_Interview_2ee04478.png'
  );
  if (fs.existsSync(comicDiskPath) && jsCode.includes(comicAssetPath)) {
    const base64 = fs.readFileSync(comicDiskPath).toString('base64');
    jsCode = jsCode.split(comicAssetPath).join(`data:image/png;base64,${base64}`);
  }

  const safeCss = cssParts.join('\n').replace(/<\/style/gi, '<\\/style');
  const safeJs = jsCode.replace(/<\/script/gi, '<\\/script');

  let html = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
  html = replaceOnce(html, '</head>', `    <style>\n${safeCss}\n    </style>\n  </head>`);
  html = replaceOnce(
    html,
    '<script type="module" src="/src/main.tsx"></script>',
    `<script>\n${safeJs}\n    </script>`
  );
  return html;
}

function wholeGameSingleFilePlugin(): Plugin {
  let rootDir = process.cwd();
  let outDir = 'dist';
  let isBuildCommand = false;
  let cached: {mtime: number; html: string} | null = null;
  let inFlight: Promise<string> | null = null;

  const getFreshHtml = async () => {
    const mtime = Math.max(
      getLatestMtimeMs(path.join(rootDir, 'src')),
      getLatestMtimeMs(path.join(rootDir, 'index.html')),
      getLatestMtimeMs(path.join(rootDir, 'public', 'assets'))
    );
    if (cached && cached.mtime === mtime) {
      return cached.html;
    }
    if (!inFlight) {
      inFlight = buildStandaloneGameHtml(rootDir)
        .then((html) => {
          cached = {mtime, html};
          return html;
        })
        .finally(() => {
          inFlight = null;
        });
    }
    return inFlight;
  };

  return {
    name: 'whole-game-singlefile-export',
    configResolved(config) {
      rootDir = config.root;
      outDir = config.build.outDir;
      isBuildCommand = config.command === 'build';
    },
    configureServer(server) {
      server.middlewares.use('/pueblo-de-los-muertos-game.html', async (req, res, next) => {
        if (req.method !== 'GET') {
          next();
          return;
        }
        try {
          const html = await getFreshHtml();
          res.statusCode = 200;
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          res.setHeader(
            'Content-Disposition',
            'attachment; filename="Pueblo_de_los_Muertos_Game.html"'
          );
          res.setHeader('Cache-Control', 'no-store');
          res.end(html);
        } catch (err) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'text/plain; charset=utf-8');
          res.end(err instanceof Error ? err.message : 'Failed to build standalone HTML');
        }
      });
    },
    async closeBundle() {
      if (!isBuildCommand) return;
      const html = await buildStandaloneGameHtml(rootDir);
      const targetOutDir = path.isAbsolute(outDir) ? outDir : path.resolve(rootDir, outDir);
      fs.mkdirSync(targetOutDir, {recursive: true});
      fs.writeFileSync(path.join(targetOutDir, 'pueblo-de-los-muertos-game.html'), html, 'utf8');
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss(), wholeGameSingleFilePlugin()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
