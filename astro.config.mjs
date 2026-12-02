import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import icon from "astro-icon";
import vue from '@astrojs/vue';
import { plugin as formkitPlugin } from '@formkit/vue';
import formkitConfig from './src/formkit.config';

export default defineConfig({
  vite: {
    plugins: [tailwindcss()],
    build: {
      rollupOptions: {
        output: {
          // Apache here serves .mjs without a Content-Type, which breaks the PDF.js module worker; emit as .js
          assetFileNames: (info) =>
            info.names?.[0]?.endsWith('.mjs')
              ? '_astro/[name].[hash].js'
              : '_astro/[name].[hash][extname]',
        },
      },
    },
  },
  integrations: [
    icon(),
    vue({
      appEntrypoint: '/src/vue-app',
    })
  ],
  output: 'static',
  outDir: './dist'
});