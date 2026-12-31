/**
 * jsdom has no canvas: `getContext()` returns `null` and `toBlob()` never calls back. `installCanvasStubs()`
 * replaces both on `HTMLCanvasElement.prototype`: the 2D context records each `drawImage` (with the source
 * media's `currentTime` at that moment), `getImageData` returns the pixels `setPixels` gives for the last drawn
 * frame (black by default), and `toBlob` calls back on the next task with an empty Blob of the requested type.
 * `OffscreenCanvas` stays undefined unless a test defines it.
 *
 * Call it in `beforeEach` and its `restore` in `afterEach`.
 */

export interface CanvasDraw {
	x: number
	y: number
	width: number
	height: number
	/** The source media's `currentTime` when the frame was drawn. */
	time: number
}

export interface CanvasStubs {
	draws: CanvasDraw[]
	/** `toBlob` throws `error` from now on, as it does for a tainted canvas. */
	failEncodingWith: ( error: unknown ) => void
	/** `getImageData` from now on returns the RGB colour `colorAt` picks for each pixel of the drawn frame's time. */
	setPixels: ( colorAt: ( time: number, pixel: number ) => [r: number, g: number, b: number] ) => void
	restore: () => void
}

export const installCanvasStubs = (): CanvasStubs => {
	const proto = HTMLCanvasElement.prototype
	const originals = new Map( ( ['getContext', 'toBlob'] as const ).map( ( name ) => [name, Object.getOwnPropertyDescriptor( proto, name )] ) )
	const draws: CanvasDraw[] = []
	let encodeError: unknown = null
	let colorAt: ( time: number, pixel: number ) => [number, number, number] = () => [0, 0, 0]

	Object.defineProperties( proto, {
		getContext: {
			configurable: true,
			writable: true,
			value: ( kind: string ) => {
				if ( kind !== '2d' ) return null
				let drawnTime = NaN
				return {
					drawImage: ( source: CanvasImageSource, x: number, y: number, width: number, height: number ) => {
						drawnTime = source instanceof HTMLMediaElement ? source.currentTime : NaN
						draws.push( { x, y, width, height, time: drawnTime } )
					},
					getImageData: ( _x: number, _y: number, width: number, height: number ) => {
						const data = new Uint8ClampedArray( width * height * 4 )
						for ( let i = 0; i < data.length; i += 4 ) data.set( [...colorAt( drawnTime, i / 4 ), 255], i )
						return { width, height, data }
					},
				}
			},
		},
		toBlob: {
			configurable: true,
			writable: true,
			value: ( callback: BlobCallback, type = 'image/png' ) => {
				if ( encodeError ) throw encodeError
				setTimeout( () => callback( new Blob( [], { type } ) ) )
			},
		},
	} )

	return {
		draws,
		failEncodingWith: ( error ) => { encodeError = error },
		setPixels: ( pick ) => { colorAt = pick },
		restore: () => {
			for ( const [name, descriptor] of originals ) {
				if ( descriptor ) Object.defineProperty( proto, name, descriptor )
				else Reflect.deleteProperty( proto, name )
			}
		},
	}
}
