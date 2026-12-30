// @ts-check

import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import clerk from '@clerk/astro';
import vercel from '@astrojs/vercel';
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, fontProviders } from 'astro/config';

// https://astro.build/config
export default defineConfig({
	site: 'https://keplixai.vercel.app' // TODO: change to custom domain after purchase; canonical/sitemap/OG update automatically
	,
	output: 'server',
	adapter: vercel(),
	integrations: [mdx(), sitemap({ filter: (page) => !page.includes('/dashboard') && !page.includes('/blog') && !page.includes('/rss') }), clerk()],
    vite: {
        plugins: [tailwindcss()],
    },
	fonts: [
		{
			// Geist Sans/Mono — same fonts as Kundan's portfolio
			provider: fontProviders.google(),
			name: 'Geist',
			cssVariable: '--font-geist-sans',
			fallbacks: ['ui-sans-serif', 'system-ui', 'sans-serif'],
		},
		{
			provider: fontProviders.google(),
			name: 'Geist Mono',
			cssVariable: '--font-geist-mono',
			fallbacks: ['ui-monospace', 'SFMono-Regular', 'monospace'],
		},
	],
});
