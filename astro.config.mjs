import { defineConfig } from 'astro/config';
import { validateContent } from './src/lib/content-validation.mjs';

export default defineConfig({
  output: 'static',
  integrations: [{
    name: 'histar-content',
    hooks: {
      'astro:config:setup': ({ config, command }) => {
        if (command === 'build') validateContent(config.root);
      },
    },
  }],
});
