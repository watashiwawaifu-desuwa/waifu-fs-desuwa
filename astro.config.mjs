// @ts-check
import { defineConfig } from 'astro/config';

import cloudflare from '@astrojs/cloudflare';
import { readBannerFolders } from './src/lib/banner-folders.mjs';

// https://astro.build/config
export default defineConfig({
  adapter: cloudflare(),
  vite: { define: { __WAIFU_BANNERS__: JSON.stringify(readBannerFolders()) } }
});