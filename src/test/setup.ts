import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// Vitest globals are off, so Testing Library cannot register its own cleanup.
afterEach( () => cleanup() )

// jsdom lacks these; components call them on mount. Media stubs live in `./media`.
if ( !window.matchMedia ) {
	window.matchMedia = ( query: string ): MediaQueryList => Object.assign( new EventTarget(), {
		matches: false,
		media: query,
		onchange: null,
		addListener: () => {},
		removeListener: () => {},
	} )
}

if ( !globalThis.ResizeObserver ) {
	globalThis.ResizeObserver = class {
		observe () {}
		unobserve () {}
		disconnect () {}
	}
}
