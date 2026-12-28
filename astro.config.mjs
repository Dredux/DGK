import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://dgk.he4d.net',
  output: 'static',
  build: {
    assets: '_astro',
  },
});
