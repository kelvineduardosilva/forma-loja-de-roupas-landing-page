import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  plugins: [{
    name: 'forma-html-entry',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        return html
          .replace('href="./public/favicon-forma.png"', 'href="/favicon-forma.png"')
          .replace('<!-- forma-entry -->', '<script type="module" src="/src/main.js"></script>');
      },
    },
  }],
  build: { target: 'es2022' },
});
