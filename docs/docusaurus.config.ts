import { themes as prismThemes } from 'prism-react-renderer'
import type { Config } from '@docusaurus/types'
import type * as Preset from '@docusaurus/preset-classic'
import infyn8SourcePlugin from './plugins/infyn8-source'

// GitHub Pages deployment. Change these to match the repository that hosts the docs.
const GITHUB_ORG = 'rohithrohith'
const GITHUB_REPO = 'infyn8'

const config: Config = {
	title: 'infyn8',
	tagline: 'Customizable, ejectable media players for React',
	favicon: 'img/light-logo.svg',

	url: `https://${GITHUB_ORG}.github.io`,
	baseUrl: `/${GITHUB_REPO}/`,
	organizationName: GITHUB_ORG,
	projectName: GITHUB_REPO,
	trailingSlash: false,

	// The root public/ folder holds the playground's test media; it is served as-is, not copied into static/.
	staticDirectories: ['static', '../public'],

	onBrokenLinks: 'throw',
	markdown: {
		hooks: {
			onBrokenMarkdownLinks: 'throw',
		},
	},

	i18n: {
		defaultLocale: 'en',
		locales: ['en'],
	},

	presets: [
		[
			'classic',
			{
				docs: {
					sidebarPath: './sidebars.ts',
					editUrl: `https://github.com/${GITHUB_ORG}/${GITHUB_REPO}/tree/main/docs/`,
				},
				blog: false,
				theme: {
					customCss: './src/css/custom.css',
				},
			} satisfies Preset.Options,
		],
	],

	plugins: [
		'docusaurus-plugin-sass',
		infyn8SourcePlugin,
		[
			'docusaurus-plugin-typedoc',
			{
				entryPoints: ['../src/index.ts', '../src/video-player/index.ts', '../src/utils/index.ts', '../src/media/index.ts'],
				tsconfig: '../tsconfig.json',
				out: 'docs/api',
				readme: 'none',
				excludePrivate: true,
				excludeProtected: true,
				sidebar: { pretty: true },
			},
		],
	],

	themeConfig: {
		colorMode: {
			respectPrefersColorScheme: true,
		},
		navbar: {
			title: 'infyn8',
			logo: { alt: 'infyn8', src: 'img/light-logo.svg', srcDark: 'img/dark-logo.svg' },
			items: [
				{ type: 'docSidebar', sidebarId: 'docs', position: 'left', label: 'Docs' },
				{ to: '/docs/api', label: 'API', position: 'left' },
				{ to: '/playground', label: 'Playground', position: 'left' },
				{ href: `https://github.com/${GITHUB_ORG}/${GITHUB_REPO}`, label: 'GitHub', position: 'right' },
			],
		},
		footer: {
			style: 'dark',
			links: [
				{
					title: 'Docs',
					items: [
						{ label: 'Introduction', to: '/docs/intro' },
						{ label: 'Quick start', to: '/docs/quick-start' },
						{ label: 'API reference', to: '/docs/api' },
					],
				},
				{
					title: 'More',
					items: [
						{ label: 'GitHub', href: `https://github.com/${GITHUB_ORG}/${GITHUB_REPO}` },
						{ label: 'npm', href: 'https://www.npmjs.com/package/@infyn8/react' },
						{ label: 'Changelog', href: `https://github.com/${GITHUB_ORG}/${GITHUB_REPO}/blob/main/CHANGELOG.md` },
					],
				},
			],
			copyright: `Copyright © ${new Date().getFullYear()} infyn8`,
		},
		prism: {
			theme: prismThemes.github,
			darkTheme: prismThemes.dracula,
		},
	} satisfies Preset.ThemeConfig,
}

export default config
