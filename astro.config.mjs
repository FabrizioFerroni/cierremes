import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://cierremes.app',
  devToolbar: { enabled: false },
  server: { port: 4321 },
  build: {
    inlineStylesheets: 'always',
  },
});
