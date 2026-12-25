import { defineConfig } from 'vite';

// `vite build --mode single` folds the whole review into one HTML file that opens straight from disk.
const oneFile = () => ({
  name: 'one-file', enforce: 'post',
  generateBundle(_, bundle) {
    const page = Object.values(bundle).find((f) => f.fileName.endsWith('.html')), files = Object.values(bundle).filter((f) => f !== page);
    const css = files.filter((f) => f.fileName.endsWith('.css')).map((f) => f.source).join('\n'), js = files.filter((f) => f.type === 'chunk');
    if (js.length !== 1) this.error(`expected one script, got ${js.length}`);
    // Vite marks lazy imports for preloading and fills the mark in later. With one file there is nothing to preload.
    const code = js[0].code.replace(/__VITE_PRELOAD__\w*/g, 'void 0').replaceAll('</script', '<\\/script');
    page.source = String(page.source).replace(/\s*<(script|link)[^>]*(\.js|\.css)"[^>]*>(<\/script>)?/g, '')
      .replace('</head>', () => `<style>${css}</style>\n</head>`).replace('</body>', () => `<script type="module">${code}</script>\n</body>`);
    files.forEach((f) => delete bundle[f.fileName]);
  }
});

// The review page is one entry; each direction is a lazily loaded module.
export default defineConfig(({ mode }) => {
  const single = mode === 'single';
  return {
    base: './',
    plugins: single ? [oneFile()] : [],
    build: { target: 'es2022', chunkSizeWarningLimit: 6000, assetsInlineLimit: single ? 1e8 : 0, cssCodeSplit: !single, outDir: single ? 'dist-single' : 'dist', ...(single && { rolldownOptions: { output: { codeSplitting: false } } }) },
    server: { hmr: { overlay: false } }
  };
});
