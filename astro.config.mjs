// @ts-check
import { defineConfig } from 'astro/config';
import node from '@astrojs/node';
import vercel from '@astrojs/vercel';
import tailwindcss from '@tailwindcss/vite';

// https://astro.build/config
export default defineConfig({
  output: 'server',
  adapter: process.env.VERCEL === '1' ? vercel() : node({ mode: 'standalone' }),
  vite: {
    plugins: [tailwindcss()],
  },
});
