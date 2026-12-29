import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://dgk-mc.pages.dev',
  output: 'static',
  build: {
    assets: '_astro',
  },
});
