import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  plugins: [{
    name: 'forma-html-entry',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        return html
          .replace('href="./public/favicon.svg"', 'href="/favicon.svg"')
          .replace('<!-- forma-entry -->', '<script type="module" src="/src/main.js"></script>');
      },
    },
  }],
  build: { target: 'es2022' },
});
