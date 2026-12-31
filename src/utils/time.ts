export interface FormatTimeOptions {
	/** Pad the leading unit to two digits: `mm:ss` / `hh:mm:ss`. Default `false`: `m:ss` / `h:mm:ss`. */
	pad?: boolean
	/** `'auto'` (default) shows hours only when there are any; `'always'` shows them for every value. */
	hours?: 'auto' | 'always'
}

/**
 * Formats seconds as a clock time, rounding down to the second: `formatTime( 83 )` is `1:23`,
 * `formatTime( 3723, { pad: true } )` is `01:02:03`. Negative input gets a `- ` prefix; `NaN` and `Infinity`
 * format as zero.
 */
export function formatTime ( seconds: number, { pad = false, hours: hoursMode = 'auto' }: FormatTimeOptions = {} ): string {
	const finite = Number.isFinite( seconds )
	const total = finite ? Math.floor( Math.abs( seconds ) ) : 0

	const hours = Math.floor( total / 3600 )
	const minutes = Math.floor( ( total % 3600 ) / 60 )
	const secs = String( total % 60 ).padStart( 2, '0' )
	const leadWidth = pad ? 2 : 1

	const time = hours > 0 || hoursMode === 'always'
		? `${String( hours ).padStart( leadWidth, '0' )}:${String( minutes ).padStart( 2, '0' )}:${secs}`
		: `${String( minutes ).padStart( leadWidth, '0' )}:${secs}`

	return finite && seconds < 0 ? `- ${time}` : time
}

const NUMBER = /^\d+(?:\.\d+)?$/
const CLOCK = /^(?:(\d+):)?(\d+):(\d+(?:\.\d+)?)$/
const UNITS = /^(?:(\d+(?:\.\d+)?)h)?\s*(?:(\d+(?:\.\d+)?)m)?\s*(?:(\d+(?:\.\d+)?)s)?$/i

/**
 * Parses a time in seconds from a number or a string. Accepts seconds (`90`, `"90"`, `"45.5"`), clock times
 * (`"1:30"`, `"01:02:03"`, `"1:02:03.250"`) and unit strings (`"1h2m3s"`, `"2m"`, `"30s"`). Returns `null` for
 * anything else, including negative numbers and clock times with 60 or more seconds (or minutes, when hours are
 * given). Never throws.
 */
export function parseTime ( input: string | number ): number | null {
	if ( typeof input === 'number' ) return Number.isFinite( input ) && input >= 0 ? input : null
	if ( typeof input !== 'string' ) return null

	const value = input.trim()
	if ( NUMBER.test( value ) ) return Number( value )

	const clock = CLOCK.exec( value )
	if ( clock ) {
		const [ , hours, minutes, seconds ] = clock
		if ( Number( seconds ) >= 60 || ( hours !== undefined && Number( minutes ) >= 60 ) ) return null
		return Number( hours ?? 0 ) * 3600 + Number( minutes ) * 60 + Number( seconds )
	}

	const units = value ? UNITS.exec( value ) : null
	if ( units ) {
		const [ , hours = 0, minutes = 0, seconds = 0 ] = units
		return Number( hours ) * 3600 + Number( minutes ) * 60 + Number( seconds )
	}

	return null
}
