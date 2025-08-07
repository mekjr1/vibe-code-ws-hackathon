// @ts-check
import { defineConfig, passthroughImageService } from 'astro/config';
import starlight from '@astrojs/starlight';
import starlightImageZoom from 'starlight-image-zoom';

// https://astro.build/config
export default defineConfig({
	image: {
		service: passthroughImageService()
	},
	integrations: [
		starlight({
			plugins: [starlightImageZoom()],
			customCss: [
				// Relative path to your @font-face CSS file.
				'./src/fonts/font-face.css',
				// Relative path to your custom CSS file
				'./src/styles/custom.css',
			  ],
			favicon: './src/assets/favicon.ico',
			title: 'GenAI Developer Workshop',
			tableOfContents: { minHeadingLevel: 2, maxHeadingLevel: 3 },
			logo: {
				dark: './src/assets/logo_pace_white.webp',
				light: './src/assets/logo_pace_black.webp',
				replacesTitle: true,
			},
			sidebar: [
				{
					label: 'Start Here',
					items: [
						// Each item here is one entry in the navigation menu.
						{ label: 'Getting Started', slug: 'intro/getting-started' },
						{ label: 'Select your use case', slug: 'intro/use-case-selection' },
						{ label: 'Deployment', slug: 'intro/deployment' },
					],
				},
				{
					label: 'Guides',
					items: [
						{ label: 'Customization', slug: 'guides/customization-guide' },
					]
				},
				{
					label: 'Applications',
					items: [
						{ label: 'CDK Infrastructure Project', slug: 'applications/cdk-infra-guide' },
						{ label: 'ReactJS UI Project', slug: 'applications/reactjs-ui-guide' },
					]
				},
				{
					label: 'Testing',
					items: [
						{ label: 'Sample API Testing', slug: 'guides/api-testing-guide' },
					]
				},
				{
					label: 'Cleanup',
					items: [
						{ label: 'Removing the Asset', slug: 'guides/cleanup-guide' },
					]
				},
				{
					label: 'FAQ',
					autogenerate: { directory: 'faq' },
				},
			],
		}),
	],
	vite: {
		ssr: {
			noExternal: ['entities']
		}
	}
});
