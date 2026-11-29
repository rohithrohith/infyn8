import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// Vitest globals are off, so Testing Library cannot register its own cleanup.
afterEach( () => cleanup() )

// jsdom lacks these; components call them on mount. Media stubs live in `./media`.
// Server-rendering tests run in the node environment, where there is no `window` to patch.
if ( typeof window !== 'undefined' && !window.matchMedia ) {
	window.matchMedia = ( query: string ): MediaQueryList => Object.assign( new EventTarget(), {
		matches: false,
		media: query,
		onchange: null,
		addListener: () => {},
		removeListener: () => {},
	} )
}

if ( typeof window !== 'undefined' && !globalThis.ResizeObserver ) {
	globalThis.ResizeObserver = class {
		observe () {}
		unobserve () {}
		disconnect () {}
	}
}
