import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';

// Writes the page's HTML into index.html, both while developing and when building
const written = (single) => { let server; return { name: 'written-page', configureServer(s) { server = s; }, transformIndexHtml: { order: 'pre', async handler(html) { const { page } = server ? await server.ssrLoadModule('/src/page.js') : await import('./src/page.js'); return html.replace('<!--page-->', () => page()).replace(single ? /\n<link rel="preload"[^>]*>/g : /$^/, ''); } } }; };

// `vite build --mode single` folds everything into one HTML file that opens straight from disk
const oneFile = () => ({
  name: 'one-file', enforce: 'post',
  generateBundle(_, bundle) {
    const page = Object.values(bundle).find((f) => f.fileName.endsWith('.html')), files = Object.values(bundle).filter((f) => f !== page);
    const css = files.filter((f) => f.fileName.endsWith('.css')).map((f) => f.source).join('\n'), js = files.filter((f) => f.type === 'chunk'), left = files.filter((f) => f.type !== 'chunk' && !f.fileName.endsWith('.css'));
    if (js.length !== 1) this.error(`expected one script, got ${js.length}`); if (left.length) this.error(`not folded in: ${left.map((f) => f.fileName).join(', ')}`);
    const code = js[0].code.replace(/__VITE_PRELOAD__\w*/g, 'void 0').replaceAll('</script', '<\\/script');
    const icon = `data:image/svg+xml,${encodeURIComponent(readFileSync('public/icon.svg', 'utf8').trim())}`;
    page.source = String(page.source).replace(/\s*<(script|link)[^>]*(\.js|\.css)"[^>]*>(<\/script>)?/g, '').replace(/href="[^"]*icon\.svg"/, () => `href="${icon}"`)
      .replace('</head>', () => `<style>${css}</style>\n</head>`).replace('</body>', () => `<script type="module">${code}</script>\n</body>`);
    files.forEach((f) => delete bundle[f.fileName]);
  }
});

export default defineConfig(({ mode }) => {
  const single = mode === 'single';
  return {
    base: './', publicDir: single ? false : 'public',
    plugins: [written(single), ...(single ? [oneFile()] : [])],
    build: { target: 'es2022', chunkSizeWarningLimit: 6000, assetsInlineLimit: single ? 1e8 : 0, cssCodeSplit: !single, outDir: single ? 'dist-single' : 'dist', ...(single && { rolldownOptions: { output: { codeSplitting: false } } }) },
    server: { hmr: { overlay: false }, watch: { ignored: ['**/shots/**', '**/stills/**', '**/design-review/**', '**/tools/**', '**/dist*/**'] } }
  };
});
