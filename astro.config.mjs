// @ts-check
import { defineConfig } from 'astro/config';
import { satteri } from '@astrojs/markdown-satteri';
import mdx from '@astrojs/mdx';
import { noindexSitemap } from './src/integrations/noindex-sitemap.mjs';

// https://astro.build/config
export default defineConfig({
	site: 'https://mager.co',
	// Optimize the edition's selected photos; leave legacy Markdown images untouched.
	image: {
		remotePatterns: [
			{ protocol: 'https', hostname: 'sdld3v8bpzf3snqo.public.blob.vercel-storage.com', pathname: '/blog/2026-09-19-jev-decision-model/hero.jpg' },
			{ protocol: 'https', hostname: 'sdld3v8bpzf3snqo.public.blob.vercel-storage.com', pathname: '/blog/2026-09-12-instinct/hero.jpg' },
			{ protocol: 'https', hostname: 'sdld3v8bpzf3snqo.public.blob.vercel-storage.com', pathname: '/blog/2026-06-06-euglena-yogo-parfait/hero.jpg' },
			{ protocol: 'https', hostname: 'sdld3v8bpzf3snqo.public.blob.vercel-storage.com', pathname: '/blog/2026-08-07-cherry-tomato-pasta/hero.jpg' },
			{ protocol: 'https', hostname: 'lh3.googleusercontent.com', pathname: '/pw/AP1GczMXnudm2XjUjkec0fmixxvHO5BLNpsmIaz_v5FUktoj04gaQEcaxRaIasv9SScrlKHRX1av0nR4fc-2_d_eURa0XT9zbiPDl8D24X-STzyIu0qmYWNYHSKHFaU2I_GB1iuOhu-O9-zvTCugGKLY12qVSQ=w2030-h1522-s-no-gm' },
			{ protocol: 'https', hostname: 'sdld3v8bpzf3snqo.public.blob.vercel-storage.com', pathname: '/blog/2026-05-30-japanese-spaghetti/hero-v2.jpg' },
		],
	},
	// Preserve the publication's existing spacing between inline elements.
	compressHTML: true,
	integrations: [mdx(), ...noindexSitemap()],
	redirects: {
		'/blog/2026-03-01-one-pot-chicken-rice': '/blog/2026-03-01-golden-chicken/',
		'/blog/2026-12-18-low-perplexity': '/blog/2026-12-22-low-perplexity/',
		'/blog/2026-04-26-longman-eagle-werp-greens-dressing': '/blog/2026-12-22-longman-eagle-simple-greens-salad',
		'/blog/2026-11-07-detroit-style-pizza': '/blog/2026-11-15-detroit-style-pizza-with-store-bought-dough/#homemade-dough-option',
		'/blog/2026-10-25-dutch-oven-pork-carnitas': '/blog/2026-11-01-dutch-oven-pork-carnitas',
		'/blog/2026-10-22-gymkhana-chicken-tikka-masala': '/blog/2026-10-22-chicken-tikka-masala',
		'/notes/2026-10-01-diving-into-impeccable': '/blog/2026-10-04-diving-into-impeccable',
		'/blog/2026-03-21-kotsu-the-knack-of-japanese': '/blog/2026-03-21-kotsu-the-knack-for-japanese',
		'/notes/2026-06-04-openclaw-mac-mini-harness': '/blog/2026-06-04-an-openclaw-setup-for-dad',
		'/blog/2026-06-17-claude-voice-agent': '/blog/2026-06-25-claude-voice-agent',
		'/blog/2026-07-18-mager-bench-free-models': '/notes/2026-07-18-mager-bench-free-models',
		'/blog/2026-07-29-cherry-tomato-sauce': '/blog/2026-08-07-cherry-tomato-pasta',
		'/blog/2026-07-29-cherry-tomato-pasta': '/blog/2026-08-07-cherry-tomato-pasta',
	},
	markdown: {
		processor: satteri({
			features: { smartPunctuation: false },
			hastPlugins: [{
				name: 'keyboard-accessible-tables',
				element: {
					filter: ['table'],
					visit(node, ctx) {
						// Tables scroll horizontally on small screens, including without JS.
						ctx.wrapNode(node, {
							type: 'element', tagName: 'div',
							properties: { className: ['table-scroll'], tabIndex: 0, role: 'region', 'aria-label': 'Scrollable table' },
							children: [],
						});
					},
				},
			}],
		}),
		shikiConfig: {
			themes: { light: 'github-light', dark: 'github-dark' },
			defaultColor: 'dark',
		},
	},
});
