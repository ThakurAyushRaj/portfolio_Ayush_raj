/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  // Tailwind sets some fifty variables on every single element of the page, for
  // the few classes that use them (ring, shadow, transform). Only where they are
  // used, the browser works out the page's styles in much less time.
  experimental: { optimizeUniversalDefaults: true },
  theme: {
  	extend: {
  		fontFamily: {
  			sans: [
  				'"IBM Plex Sans"',
  				'-apple-system',
  				'BlinkMacSystemFont',
  				'sans-serif'
  			],
  			display: [
  				'Newsreader',
  				'Georgia',
  				'serif'
  			],
  			mono: [
  				'"JetBrains Mono"',
  				'monospace'
  			]
  		},
  		colors: {
  			// Site palette (Ink & Signal). Values come from the --fam-* CSS
  			// variables in index.css, so they follow the light/dark theme.
  			fam: {
  				accent: 'rgba(var(--fam-accent-rgb), <alpha-value>)',
  				'accent-hi': 'var(--fam-accent-hi)',
  				bg: 'rgba(var(--fam-bg-rgb), <alpha-value>)',
  				surface: 'rgba(var(--fam-surface-rgb), <alpha-value>)',
  				'surface-2': 'rgba(var(--fam-surface-2-rgb), <alpha-value>)',
  				text: 'rgba(var(--fam-text-rgb), <alpha-value>)',
  				muted: 'rgba(var(--fam-muted-rgb), <alpha-value>)',
  				line: 'var(--fam-line)',
  				'line-strong': 'var(--fam-line-strong)',
  				'on-accent': 'var(--fam-on-accent)',
  				danger: 'var(--fam-danger)',
  				success: 'var(--fam-success)'
  			},
  		},
  		borderRadius: {
  			// Editorial, sharp corners: the larger radii are kept small.
  			xl: '8px',
  			'2xl': '10px',
  			'3xl': '14px',
  			lg: 'var(--radius)',
  			md: 'calc(var(--radius) - 2px)',
  			sm: 'calc(var(--radius) - 4px)'
  		}
  	}
  },
  plugins: [],
}
