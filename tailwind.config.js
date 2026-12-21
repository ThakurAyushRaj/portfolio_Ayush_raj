import tailwindcssAnimate from "tailwindcss-animate"

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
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
  			brand: {
  				blue: '#3b82f6',
  				indigo: '#6366f1',
  				emerald: '#10b981',
  				cyan: '#06b6d4',
  				amber: '#f59e0b'
  			},
  			background: 'hsl(var(--background))',
  			foreground: 'hsl(var(--foreground))',
  			card: {
  				DEFAULT: 'hsl(var(--card))',
  				foreground: 'hsl(var(--card-foreground))'
  			},
  			popover: {
  				DEFAULT: 'hsl(var(--popover))',
  				foreground: 'hsl(var(--popover-foreground))'
  			},
  			primary: {
  				DEFAULT: 'hsl(var(--primary))',
  				foreground: 'hsl(var(--primary-foreground))'
  			},
  			secondary: {
  				DEFAULT: 'hsl(var(--secondary))',
  				foreground: 'hsl(var(--secondary-foreground))'
  			},
  			muted: {
  				DEFAULT: 'hsl(var(--muted))',
  				foreground: 'hsl(var(--muted-foreground))'
  			},
  			accent: {
  				DEFAULT: 'hsl(var(--accent))',
  				foreground: 'hsl(var(--accent-foreground))'
  			},
  			destructive: {
  				DEFAULT: 'hsl(var(--destructive))',
  				foreground: 'hsl(var(--destructive-foreground))'
  			},
  			border: 'hsl(var(--border))',
  			input: 'hsl(var(--input))',
  			ring: 'hsl(var(--ring))',
  			chart: {
  				'1': 'hsl(var(--chart-1))',
  				'2': 'hsl(var(--chart-2))',
  				'3': 'hsl(var(--chart-3))',
  				'4': 'hsl(var(--chart-4))',
  				'5': 'hsl(var(--chart-5))'
  			},
  			sidebar: {
  				DEFAULT: 'hsl(var(--sidebar))',
  				foreground: 'hsl(var(--sidebar-foreground))',
  				primary: 'hsl(var(--sidebar-primary))',
  				'primary-foreground': 'hsl(var(--sidebar-primary-foreground))',
  				accent: 'hsl(var(--sidebar-accent))',
  				'accent-foreground': 'hsl(var(--sidebar-accent-foreground))',
  				border: 'hsl(var(--sidebar-border))',
  				ring: 'hsl(var(--sidebar-ring))'
  			}
  		},
  		animation: {
  			'pulse-subtle': 'pulse-subtle 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
  			float: 'float 6s ease-in-out infinite'
  		},
  		keyframes: {
  			'pulse-subtle': {
  				'0%, 100%': {
  					opacity: 1
  				},
  				'50%': {
  					opacity: 0.6
  				}
  			},
  			float: {
  				'0%, 100%': {
  					transform: 'translateY(0px)'
  				},
  				'50%': {
  					transform: 'translateY(-8px)'
  				}
  			}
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
  plugins: [tailwindcssAnimate],
}
