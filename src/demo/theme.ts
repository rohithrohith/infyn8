import { useSyncExternalStore } from 'react'

export type PlaygroundTheme = 'system' | 'light' | 'dark'

export const NEXT_THEME: Record<PlaygroundTheme, PlaygroundTheme> = {
	system: 'light',
	light: 'dark',
	dark: 'system',
}

const DARK_QUERY = '(prefers-color-scheme: dark)'

const subscribe = ( onChange: () => void ) => {
	const query = window.matchMedia( DARK_QUERY )
	query.addEventListener( 'change', onChange )
	return () => query.removeEventListener( 'change', onChange )
}

const prefersDark = () => window.matchMedia( DARK_QUERY ).matches

/** The theme to render: 'system' follows the OS setting and updates when it changes. */
export function useResolvedTheme ( theme: PlaygroundTheme ): 'light' | 'dark' {
	const dark = useSyncExternalStore( subscribe, prefersDark )
	if ( theme !== 'system' ) return theme
	return dark ? 'dark' : 'light'
}
