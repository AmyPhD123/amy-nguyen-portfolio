// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

// https://astro.build/config
export default defineConfig({
  site: 'https://amynguyen1983.github.io',
  base: '/amy-nguyen-portfolio',
  vite: {
    plugins: [tailwindcss()],
  },
});
