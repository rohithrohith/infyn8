import { useSyncExternalStore } from 'react'
import { Playground } from '../docs/src/playground/Playground'

const DARK_QUERY = '(prefers-color-scheme: dark)'

const subscribe = ( onChange: () => void ) => {
	const query = window.matchMedia( DARK_QUERY )
	query.addEventListener( 'change', onChange )
	return () => query.removeEventListener( 'change', onChange )
}

const prefersDark = () => window.matchMedia( DARK_QUERY ).matches

// Vite host for the playground until it moves into the docs site; follows the OS colour scheme.
function App () {
	const dark = useSyncExternalStore( subscribe, prefersDark )
	return <Playground colorMode={dark ? 'dark' : 'light'} baseUrl="/" />
}

export default App
